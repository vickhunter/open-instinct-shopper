import {
  DomainError,
  type BudgetConfig,
  type BudgetStatus,
  type Channel,
  type PurchaseProposal,
} from "./types.js";

export interface CreateProposalInput {
  product_id: string;
  title: string;
  merchant: string;
  price_eur: number;
  currency?: string;
  product_url?: string;
  sponsored?: boolean;
  disclosure?: string;
  channel: Channel;
}

export interface PaymentExecutorResult {
  payment_mode: "stripe_live" | "stripe_test" | "sandbox_demo";
  checkout_url?: string;
  receipt_id: string;
}

export type PaymentExecutor = (
  proposal: PurchaseProposal
) => Promise<PaymentExecutorResult>;

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Pure in-memory store & business-logic engine enforcing BL-1, BL-2, BL-3, and BL-6.
 * Framework-agnostic so it runs identically on Node, Bun, Cloudflare Workers, and Vercel.
 */
export class ProposalService {
  private readonly proposals = new Map<string, PurchaseProposal>();

  constructor(private readonly budget: BudgetConfig) {}

  private utcDay(iso: string): string {
    return iso.slice(0, 10);
  }

  private spentTodayEur(nowIso: string): number {
    const today = this.utcDay(nowIso);
    let total = 0;
    for (const p of this.proposals.values()) {
      if (
        (p.status === "approved" || p.status === "completed") &&
        this.utcDay(p.decided_at ?? p.created_at) === today
      ) {
        total += p.price_eur;
      }
    }
    return Math.round(total * 100) / 100;
  }

  getBudgetStatus(now: Date = new Date()): BudgetStatus {
    const nowIso = now.toISOString();
    const spent = this.spentTodayEur(nowIso);
    const remaining = Math.max(
      0,
      Math.round((this.budget.daily_budget_eur - spent) * 100) / 100
    );
    let pending = 0;
    let completed = 0;
    for (const p of this.proposals.values()) {
      if (p.status === "pending_approval") pending++;
      if (p.status === "completed") completed++;
    }
    return {
      max_order_eur: this.budget.max_order_eur,
      daily_budget_eur: this.budget.daily_budget_eur,
      spent_today_eur: spent,
      remaining_today_eur: remaining,
      pending_count: pending,
      completed_count: completed,
    };
  }

  private assertWithinBudget(priceEur: number, now: Date): void {
    if (!Number.isFinite(priceEur) || priceEur <= 0) {
      throw new DomainError("INVALID_INPUT", "price_eur must be greater than 0", 400);
    }
    if (priceEur > this.budget.max_order_eur) {
      throw new DomainError(
        "BUDGET_EXCEEDED",
        `Order total €${priceEur.toFixed(2)} exceeds per-order cap of €${this.budget.max_order_eur.toFixed(2)} (BL-2).`,
        422,
        {
          price_eur: priceEur,
          max_order_eur: this.budget.max_order_eur,
        }
      );
    }
    const status = this.getBudgetStatus(now);
    if (priceEur > status.remaining_today_eur) {
      throw new DomainError(
        "BUDGET_EXCEEDED",
        `Order total €${priceEur.toFixed(2)} exceeds remaining daily budget of €${status.remaining_today_eur.toFixed(2)} (BL-2).`,
        422,
        {
          price_eur: priceEur,
          remaining_today_eur: status.remaining_today_eur,
          daily_budget_eur: this.budget.daily_budget_eur,
        }
      );
    }
  }

  /**
   * BL-1, BL-2, BL-3: Creates a pending_approval proposal. Never charges automatically.
   */
  createProposal(
    input: CreateProposalInput,
    now: Date = new Date()
  ): PurchaseProposal {
    this.assertWithinBudget(input.price_eur, now);

    const sponsored = Boolean(input.sponsored);
    if (sponsored && !input.disclosure?.trim()) {
      throw new DomainError(
        "DISCLOSURE_REQUIRED",
        "Sponsored proposals must include a non-empty disclosure (BL-3).",
        422
      );
    }

    const proposal: PurchaseProposal = {
      id: `prop_${randomHex(4)}`,
      approval_token: `tok_${randomHex(8)}`,
      product_id: input.product_id,
      title: input.title,
      merchant: input.merchant,
      price_eur: Math.round(input.price_eur * 100) / 100,
      currency: input.currency ?? "EUR",
      product_url: input.product_url,
      sponsored,
      disclosure: sponsored ? input.disclosure!.trim() : undefined,
      channel: input.channel,
      status: "pending_approval",
      created_at: now.toISOString(),
    };

    this.proposals.set(proposal.id, proposal);
    return proposal;
  }

  listProposals(): PurchaseProposal[] {
    return Array.from(this.proposals.values()).sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    );
  }

  getProposal(id: string): PurchaseProposal | undefined {
    return this.proposals.get(id);
  }

  /**
   * BL-1 & BL-2: Requires valid approval_token, re-checks budget at approval time,
   * executes payment via injected executor, and is idempotent if already completed/rejected.
   */
  async approveProposal(
    id: string,
    approvalToken: string,
    approvedBy: string,
    executor: PaymentExecutor,
    now: Date = new Date()
  ): Promise<PurchaseProposal> {
    const proposal = this.proposals.get(id);
    if (!proposal) {
      throw new DomainError("NOT_FOUND", `Proposal ${id} not found.`, 404);
    }
    if (proposal.approval_token !== approvalToken) {
      throw new DomainError(
        "INVALID_TOKEN",
        "Invalid approval_token; purchase blocked (BL-1).",
        403
      );
    }
    // BL-1: Idempotent on already-decided proposals (never double-charge)
    if (proposal.status === "completed" || proposal.status === "rejected") {
      return proposal;
    }

    // BL-2: Re-verify budget at approval time to prevent concurrent overspend
    this.assertWithinBudget(proposal.price_eur, now);

    const payment = await executor(proposal);
    proposal.status = "completed";
    proposal.decided_at = now.toISOString();
    proposal.approved_by = approvedBy || "human";
    proposal.payment_mode = payment.payment_mode;
    proposal.checkout_url = payment.checkout_url;
    proposal.receipt_id = payment.receipt_id;
    return proposal;
  }

  rejectProposal(id: string, now: Date = new Date()): PurchaseProposal {
    const proposal = this.proposals.get(id);
    if (!proposal) {
      throw new DomainError("NOT_FOUND", `Proposal ${id} not found.`, 404);
    }
    if (proposal.status === "completed") {
      return proposal;
    }
    proposal.status = "rejected";
    proposal.decided_at = now.toISOString();
    return proposal;
  }
}
