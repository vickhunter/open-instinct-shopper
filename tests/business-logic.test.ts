import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { ALLAGIO_SAMPLE_OFFERS, OFFLINE_CATALOG } from "../src/domain/catalog-fallback.js";
import { ProposalService } from "../src/domain/proposals.js";
import { rankProducts } from "../src/domain/ranking.js";
import { DomainError } from "../src/domain/types.js";

function makeTestApp() {
  return createApp({
    publicBaseUrl: "http://localhost:8787",
    maxOrderEur: 25,
    dailyBudgetEur: 40,
    enableBrowserVm: false,
  });
}

describe("BL-1: Human-in-the-Loop Purchase Approval", () => {
  it("never executes payment at proposal creation and requires a valid approval_token", async () => {
    const svc = new ProposalService({ max_order_eur: 25, daily_budget_eur: 50 });
    const prop = svc.createProposal({
      product_id: "hfarm-espresso-01",
      title: "H-FARM Espresso",
      merchant: "Treviso Roasters",
      price_eur: 14.5,
      channel: "web",
    });

    expect(prop.status).toBe("pending_approval");
    expect(prop.receipt_id).toBeUndefined();

    let charges = 0;
    const executor = async () => {
      charges++;
      return { payment_mode: "sandbox_demo" as const, receipt_id: `rcpt_${charges}` };
    };

    await expect(
      svc.approveProposal(prop.id, "wrong_token", "human", executor)
    ).rejects.toThrow(DomainError);
    expect(charges).toBe(0);

    const completed = await svc.approveProposal(
      prop.id,
      prop.approval_token,
      "victor",
      executor
    );
    expect(completed.status).toBe("completed");
    expect(charges).toBe(1);

    // Idempotency: re-approving must NOT charge a second time
    const again = await svc.approveProposal(
      prop.id,
      prop.approval_token,
      "victor",
      executor
    );
    expect(again.receipt_id).toBe("rcpt_1");
    expect(charges).toBe(1);
  });
});

describe("BL-2: Hard Spend-Cap Enforcement", () => {
  it("rejects proposals above max_order_eur or remaining daily_budget_eur", async () => {
    const svc = new ProposalService({ max_order_eur: 25, daily_budget_eur: 30 });

    expect(() =>
      svc.createProposal({
        product_id: "shoes-1",
        title: "Allbirds",
        merchant: "Allbirds",
        price_eur: 118,
        channel: "web",
      })
    ).toThrow(/exceeds per-order cap/i);

    const p1 = svc.createProposal({
      product_id: "coffee-1",
      title: "Coffee 1",
      merchant: "Roaster",
      price_eur: 20,
      channel: "web",
    });
    const p2 = svc.createProposal({
      product_id: "coffee-2",
      title: "Coffee 2",
      merchant: "Roaster",
      price_eur: 20,
      channel: "web",
    });

    const exec = async () => ({
      payment_mode: "sandbox_demo" as const,
      receipt_id: "rcpt_ok",
    });

    await svc.approveProposal(p1.id, p1.approval_token, "victor", exec);

    // Re-check at approval time prevents concurrent overspend (20 + 20 > 30)
    await expect(
      svc.approveProposal(p2.id, p2.approval_token, "victor", exec)
    ).rejects.toThrow(/remaining daily budget/i);
  });
});

describe("BL-3 & BL-4: Sponsored Disclosure & Deterministic Ranking", () => {
  it("excludes out-of-stock items, preserves disclosure on sponsored items, and explains every pick", () => {
    const ranked = rankProducts(
      [...OFFLINE_CATALOG, ...ALLAGIO_SAMPLE_OFFERS],
      "espresso coffee",
      25
    );

    expect(ranked.some((r) => !r.in_stock)).toBe(false);
    const sponsored = ranked.filter((r) => r.sponsored);
    expect(sponsored.length).toBeGreaterThan(0);
    for (const s of sponsored) {
      expect(s.disclosure).toBeTruthy();
      expect(s.disclosure).toContain("Sponsored");
    }
    for (const r of ranked) {
      expect(r.match_score).toBeGreaterThanOrEqual(0);
      expect(r.match_score).toBeLessThanOrEqual(100);
      expect(r.reason.length).toBeGreaterThan(0);
    }
  });
});

describe("BL-5 & BL-6: Offline Fallback & Multi-Channel Parity (Web, Slack, Telegram, MCP)", () => {
  it("serves offline fallback truthfully via /api/search", async () => {
    const app = makeTestApp();
    const res = await app.request("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: "espresso coffee",
        max_price_eur: 25,
        include_sponsored: true,
        offline_only: true,
      }),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { sources_used: string[]; results: unknown[] };
    expect(data.sources_used).toContain("offline_fallback");
    expect(data.sources_used).toContain("allagio_sample");
    expect(data.results.length).toBeGreaterThan(0);
  });

  it("handles Slack /shop slash command and Block Kit approval", async () => {
    const app = makeTestApp();
    const form = new URLSearchParams({ text: "shuttle bus ticket" });
    const slashRes = await app.request("/api/webhooks/slack", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    expect(slashRes.status).toBe(200);
    const slashData = (await slashRes.json()) as {
      blocks: Array<{ elements?: Array<{ value: string }> }>;
    };
    const approveValue = slashData.blocks[2].elements?.[0].value;
    expect(approveValue).toBeTruthy();

    const clickForm = new URLSearchParams({
      payload: JSON.stringify({
        user: { username: "victor" },
        actions: [{ action_id: "approve_proposal", value: approveValue }],
      }),
    });
    const clickRes = await app.request("/api/webhooks/slack", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: clickForm.toString(),
    });
    expect(clickRes.status).toBe(200);
    const clickData = (await clickRes.json()) as { text: string };
    expect(clickData.text).toContain("Approved");
  });

  it("handles Telegram /shop and inline callback approval", async () => {
    const app = makeTestApp();
    const msgRes = await app.request("/api/webhooks/telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: { chat: { id: 12345 }, from: { username: "victor" }, text: "/shop bus ticket" },
      }),
    });
    expect(msgRes.status).toBe(200);
    const msgData = (await msgRes.json()) as {
      proposal: { id: string; approval_token: string };
    };
    expect(msgData.proposal.id).toBeTruthy();

    const cbRes = await app.request("/api/webhooks/telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query: {
          id: "cb_1",
          from: { username: "victor" },
          message: { chat: { id: 12345 } },
          data: `approve:${msgData.proposal.id}:${msgData.proposal.approval_token}`,
        },
      }),
    });
    expect(cbRes.status).toBe(200);
    const cbData = (await cbRes.json()) as { action: string };
    expect(cbData.action).toBe("approved");
  });

  it("exposes MCP tools on POST /mcp enforcing BL-1 and BL-2", async () => {
    const app = makeTestApp();
    const listRes = await app.request("/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    });
    expect(listRes.status).toBe(200);
    const listData = (await listRes.json()) as { result: { tools: Array<{ name: string }> } };
    expect(listData.result.tools.map((t) => t.name)).toContain("shop_search");
    expect(listData.result.tools.map((t) => t.name)).toContain("propose_purchase");

    const proposeRes = await app.request("/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "propose_purchase",
          arguments: {
            product_id: "too-expensive",
            title: "Luxury Watch",
            merchant: "Demo",
            price_eur: 999,
          },
        },
      }),
    });
    const proposeData = (await proposeRes.json()) as {
      result: { isError: boolean; content: Array<{ text: string }> };
    };
    expect(proposeData.result.isError).toBe(true);
    expect(proposeData.result.content[0].text).toContain("exceeds per-order cap");
  });

  it("runs /api/chat and free-text Telegram messages through the shopper agent loop enforcing BL-1 & BL-6", async () => {
    const app = makeTestApp();
    const healthRes = await app.request("/api/health");
    const health = (await healthRes.json()) as {
      connectors: { llm: string; sandbox_provider: string; e2b: boolean };
    };
    expect(health.connectors.llm).toBe("deterministic");
    expect(health.connectors.sandbox_provider).toBe("local_playwright");
    expect(health.connectors.e2b).toBe(false);

    const chatRes = await app.request("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Buy me the €1.00 espresso pass", channel: "web" }),
    });
    expect(chatRes.status).toBe(200);
    const chatData = (await chatRes.json()) as {
      proposal?: { status: string; price_eur: number };
      products: Array<{ price_history?: { verdict: string } }>;
    };
    // BL-1: agent may only propose, never auto-complete payment
    expect(chatData.proposal?.status).toBe("pending_approval");
    expect(chatData.proposal?.price_eur).toBe(1.0);
    expect(chatData.products[0]?.price_history?.verdict).toBe("good_deal");

    const tgRes = await app.request("/api/webhooks/telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: { chat: { id: 999 }, from: { username: "victor" }, text: "check my budget" },
      }),
    });
    expect(tgRes.status).toBe(200);
    const tgData = (await tgRes.json()) as { ok: boolean; result: { reply: string } };
    expect(tgData.ok).toBe(true);
    expect(tgData.result.reply).toContain("per-order cap");
  });

  it("supports YOLO autonomous_cap mode with day/week/month caps and manual-approval fallback when over cap (BL-1, BL-2, FR-9, FR-10)", async () => {
    const app = makeTestApp();

    // Switch to YOLO Auto-Spend with a €15/week cap (human-only /api/policy)
    const polRes = await app.request("/api/policy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "autonomous_cap",
        period: "week",
        period_budget_eur: 15,
        max_order_eur: 25,
      }),
    });
    expect(polRes.status).toBe(200);

    // 1. Order within €15/week cap auto-completes hands-free (approved_by: autonomous_policy)
    const autoRes = await app.request("/api/proposals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: "hfarm-espresso-pass-01",
        title: "H-FARM Espresso Pass",
        merchant: "Caffè H-FARM",
        price_eur: 10,
        channel: "web",
      }),
    });
    expect(autoRes.status).toBe(201);
    const autoData = (await autoRes.json()) as {
      proposal: { status: string; approved_by?: string; receipt_id?: string };
    };
    expect(autoData.proposal.status).toBe("completed");
    expect(autoData.proposal.approved_by).toBe("autonomous_policy");
    expect(autoData.proposal.receipt_id).toBeTruthy();

    // 2. Next €10 order exceeds remaining €5/week cap -> falls back to pending_approval (no auto-charge!)
    const overRes = await app.request("/api/proposals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: "hfarm-roast-bag-01",
        title: "Treviso Roast",
        merchant: "Caffè H-FARM",
        price_eur: 10,
        channel: "web",
      }),
    });
    expect(overRes.status).toBe(201);
    const overData = (await overRes.json()) as {
      proposal: { id: string; approval_token: string; status: string; fallback_reason?: string };
    };
    expect(overData.proposal.status).toBe("pending_approval");
    expect(overData.proposal.fallback_reason).toContain("paused for manual human approval");

    // 3. Explicit human approval overrides the fallback and completes the order
    const approveRes = await app.request(`/api/proposals/${overData.proposal.id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        approval_token: overData.proposal.approval_token,
        approved_by: "victor",
      }),
    });
    expect(approveRes.status).toBe(200);
    const approved = (await approveRes.json()) as { proposal: { status: string; approved_by: string } };
    expect(approved.proposal.status).toBe("completed");
    expect(approved.proposal.approved_by).toBe("victor");
  });

  it("stores Shipping Address in Vault without leaking PAN/CVC and supports direct Telegram text approval (BL-1, BL-6)", async () => {
    const app = makeTestApp();

    const vRes = await app.request("/api/vault", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        holder_name: "Victor M.",
        card_number: "5123 4567 8901 9876",
        street: "Via Sile 41",
        city: "Treviso",
        postal_code: "31056",
        country: "Italy",
      }),
    });
    expect(vRes.status).toBe(200);
    const vData = (await vRes.json()) as {
      last4: string;
      mode: string;
      shipping: { city: string };
      card_number?: string;
      cvc?: string;
    };
    expect(vData.last4).toBe("9876");
    expect(vData.mode).toBe("live_disposable_card");
    expect(vData.shipping.city).toBe("Treviso");
    expect(vData.card_number).toBeUndefined();
    expect(vData.cvc).toBeUndefined();

    // Create pending proposal then approve via Telegram natural-language "I approve it"
    const pRes = await app.request("/api/proposals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: "hfarm-espresso-pass-01",
        title: "H-FARM Espresso Pass",
        merchant: "Caffè H-FARM",
        price_eur: 1,
        channel: "telegram",
      }),
    });
    expect(pRes.status).toBe(201);

    const tgApprove = await app.request("/api/webhooks/telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: { chat: { id: 777 }, from: { username: "victor" }, text: "I approve it" },
      }),
    });
    expect(tgApprove.status).toBe(200);
    const tgJson = (await tgApprove.json()) as { action?: string; proposal?: { status: string } };
    expect(tgJson.action).toBe("approved");
    expect(tgJson.proposal?.status).toBe("completed");

    const loginRes = await app.request("/api/vault/logins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "https://www.vibesales.tech/login", email: "pip@example.com", password: "s3cret-pass" }),
    });
    expect(loginRes.status).toBe(200);
    const loginText = await loginRes.text();
    expect(loginText).not.toContain("s3cret-pass");
    expect(JSON.parse(loginText).site_logins).toEqual([{ domain: "vibesales.tech", email: "pip@example.com" }]);

    // FR-12: Viewable HTML receipt page renders masked card and never exposes PAN/CVC or saved passwords
    const completedId = (tgJson.proposal as { id?: string } | undefined)?.id;
    expect(completedId).toBeTruthy();
    const receiptRes = await app.request(`/receipt/${completedId}`);
    expect(receiptRes.status).toBe(200);
    const receiptHtml = await receiptRes.text();
    expect(receiptHtml).toContain("CONFIRMED RECEIPT");
    expect(receiptHtml).toContain("•••• 9876");
    expect(receiptHtml).toContain("Treviso");
    expect(receiptHtml).not.toContain("Via Roma 10");
    expect(receiptHtml).not.toContain("4111111111119876");
    expect(receiptHtml).not.toContain("s3cret-pass");
  });
});
