import {
  DomainError,
  type BudgetConfig,
  type BudgetPeriod,
  type BudgetStatus,
  type Channel,
  type PurchaseProposal,
  type SpendMode,
  type SpendPolicy,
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
  payment_mode: "stripe_live" | "stripe_test" | "sandbox_demo" | "merchant_checkout";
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
 * Supports two spend policies:
 *   - approval_required (default safe harness)
 *   - autonomous_cap (opt-in YOLO mode with rolling day/week/month cap + manual-approval fallback)
 */
export class ProposalService {
  private readonly proposals = new Map<string, PurchaseProposal>();
  private policy: SpendPolicy;

  constructor(budget: BudgetConfig) {
    this.policy = {
      mode: budget.mode ?? "approval_required",
      period: budget.period ?? "day",
      max_order_eur: budget.max_order_eur,
      period_budget_eur: budget.period_budget_eur ?? budget.daily_budget_eur,
    };
  }

  getPolicy(): SpendPolicy {
    return { ...this.policy };
  }

  updatePolicy(patch: Partial<SpendPolicy>): SpendPolicy {
    if (patch.mode !== undefined) {
      if (patch.mode !== "approval_required" && patch.mode !== "autonomous_cap") {
        throw new DomainError("INVALID_INPUT", "Invalid spend mode.", 400);
      }
      this.policy.mode = patch.mode;
    }
    if (patch.period !== undefined) {
      if (patch.period !== "day" && patch.period !== "week" && patch.period !== "month") {
        throw new DomainError("INVALID_INPUT", "Invalid budget period.", 400);
      }
      this.policy.period = patch.period;
    }
    if (patch.max_order_eur !== undefined) {
      if (!Number.isFinite(patch.max_order_eur) || patch.max_order_eur <= 0) {
        throw new DomainError("INVALID_INPUT", "max_order_eur must be > 0.", 400);
      }
      this.policy.max_order_eur = Math.round(patch.max_order_eur * 100) / 100;
    }
    if (patch.period_budget_eur !== undefined) {
      if (!Number.isFinite(patch.period_budget_eur) || patch.period_budget_eur <= 0) {
        throw new DomainError("INVALID_INPUT", "period_budget_eur must be > 0.", 400);
      }
      this.policy.period_budget_eur = Math.round(patch.period_budget_eur * 100) / 100;
    }
    return this.getPolicy();
  }

  private utcDay(iso: string): string {
    return iso.slice(0, 10);
  }

  private isInPeriod(iso: string, now: Date, period: BudgetPeriod): boolean {
    if (period === "day") {
      return this.utcDay(iso) === this.utcDay(now.toISOString());
    }
    const ts = Date.parse(iso);
    if (Number.isNaN(ts)) return false;
    const windowMs = (period === "week" ? 7 : 30) * 24 * 60 * 60 * 1000;
    return now.getTime() - ts <= windowMs && ts <= now.getTime() + 60_000;
  }

  private spentInPeriodEur(now: Date, period: BudgetPeriod): number {
    let total = 0;
    for (const p of this.proposals.values()) {
      if (
        (p.status === "approved" || p.status === "completed") &&
        this.isInPeriod(p.decided_at ?? p.created_at, now, period)
      ) {
        total += p.price_eur;
      }
    }
    return Math.round(total * 100) / 100;
  }

  getBudgetStatus(now: Date = new Date()): BudgetStatus {
    const spentInPeriod = this.spentInPeriodEur(now, this.policy.period);
    const remainingInPeriod = Math.max(
      0,
      Math.round((this.policy.period_budget_eur - spentInPeriod) * 100) / 100
    );
    const spentToday = this.spentInPeriodEur(now, "day");
    const remainingToday = Math.max(
      0,
      Math.round((this.policy.period_budget_eur - spentToday) * 100) / 100
    );
    let pending = 0;
    let completed = 0;
    for (const p of this.proposals.values()) {
      if (p.status === "pending_approval") pending++;
      if (p.status === "completed") completed++;
    }
    return {
      mode: this.policy.mode,
      period: this.policy.period,
      max_order_eur: this.policy.max_order_eur,
      daily_budget_eur: this.policy.period_budget_eur,
      period_budget_eur: this.policy.period_budget_eur,
      spent_in_period_eur: spentInPeriod,
      remaining_in_period_eur: remainingInPeriod,
      spent_today_eur: spentToday,
      remaining_today_eur: remainingToday,
      pending_count: pending,
      completed_count: completed,
    };
  }

  private assertValidInput(input: CreateProposalInput): void {
    if (!Number.isFinite(input.price_eur) || input.price_eur <= 0) {
      throw new DomainError("INVALID_INPUT", "price_eur must be greater than 0", 400);
    }
    const sponsored = Boolean(input.sponsored);
    if (sponsored && !input.disclosure?.trim()) {
      throw new DomainError(
        "DISCLOSURE_REQUIRED",
        "Sponsored proposals must include a non-empty disclosure (BL-3).",
        422
      );
    }
  }

  private assertWithinBudget(priceEur: number, now: Date): void {
    if (!Number.isFinite(priceEur) || priceEur <= 0) {
      throw new DomainError("INVALID_INPUT", "price_eur must be greater than 0", 400);
    }
    if (priceEur > this.policy.max_order_eur) {
      throw new DomainError(
        "BUDGET_EXCEEDED",
        `Order total €${priceEur.toFixed(2)} exceeds per-order cap of €${this.policy.max_order_eur.toFixed(2)} (BL-2).`,
        422,
        {
          price_eur: priceEur,
          max_order_eur: this.policy.max_order_eur,
        }
      );
    }
    const status = this.getBudgetStatus(now);
    const periodAdj =
      this.policy.period === "day"
        ? "daily"
        : this.policy.period === "week"
        ? "weekly"
        : "monthly";
    if (priceEur > status.remaining_in_period_eur) {
      throw new DomainError(
        "BUDGET_EXCEEDED",
        `Order total €${priceEur.toFixed(2)} exceeds remaining ${periodAdj} budget of €${status.remaining_in_period_eur.toFixed(2)} (BL-2).`,
        422,
        {
          price_eur: priceEur,
          period: this.policy.period,
          remaining_in_period_eur: status.remaining_in_period_eur,
          period_budget_eur: this.policy.period_budget_eur,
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
    this.assertValidInput(input);
    this.assertWithinBudget(input.price_eur, now);
    return this.storePendingProposal(input, now);
  }

  private storePendingProposal(
    input: CreateProposalInput,
    now: Date,
    fallbackReason?: string
  ): PurchaseProposal {
    const sponsored = Boolean(input.sponsored);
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
      fallback_reason: fallbackReason,
      created_at: now.toISOString(),
    };

    this.proposals.set(proposal.id, proposal);
    return proposal;
  }

  /**
   * Policy-aware purchase entry point (BL-1 + BL-2):
   * - approval_required: strictly enforces budget & pauses in pending_approval.
   * - autonomous_cap (YOLO): if within per-order + rolling period cap, auto-executes;
   *   if over cap, falls back to pending_approval with a clear fallback_reason for manual human review.
   */
  async submitPurchase(
    input: CreateProposalInput,
    executor: PaymentExecutor,
    now: Date = new Date()
  ): Promise<PurchaseProposal> {
    this.assertValidInput(input);

    if (this.policy.mode === "approval_required") {
      return this.createProposal(input, now);
    }

    const status = this.getBudgetStatus(now);
    const overOrderCap = input.price_eur > this.policy.max_order_eur;
    const overPeriodCap = input.price_eur > status.remaining_in_period_eur;

    if (overOrderCap || overPeriodCap) {
      const reason = overOrderCap
        ? `Exceeds autonomous per-order cap (€${this.policy.max_order_eur.toFixed(2)}) — paused for manual human approval (BL-1).`
        : `Exceeds remaining autonomous ${this.policy.period} cap (€${status.remaining_in_period_eur.toFixed(2)} left of €${this.policy.period_budget_eur.toFixed(2)}) — paused for manual human approval (BL-1).`;
      return this.storePendingProposal(input, now, reason);
    }

    const proposal = this.storePendingProposal(input, now);
    const payment = await executor(proposal);
    proposal.status = "completed";
    proposal.decided_at = now.toISOString();
    proposal.approved_by = "autonomous_policy";
    proposal.payment_mode = payment.payment_mode;
    proposal.checkout_url = payment.checkout_url;
    proposal.receipt_id = payment.receipt_id;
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
   * BL-1 & BL-2: Requires valid approval_token, re-checks budget (unless explicit
   * human override on a YOLO over-cap fallback), executes payment, and is idempotent.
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

    // BL-2: Re-verify budget at approval time unless this is an explicit human override of a YOLO fallback
    if (!proposal.fallback_reason) {
      this.assertWithinBudget(proposal.price_eur, now);
    }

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
