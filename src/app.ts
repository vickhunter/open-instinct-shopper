import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { searchAllagioOffers } from "./connectors/allagio.js";
import { BrowserAgentManager } from "./connectors/browser-agent.js";
import { searchShopifyStores } from "./connectors/shopify.js";
import {
  buildSlackApprovalBlocks,
  formatSlackSearchSummary,
  notifySlackProposal,
} from "./connectors/slack.js";
import { createStripePaymentExecutor } from "./connectors/stripe.js";
import {
  buildTelegramApprovalKeyboard,
  formatTelegramSearchText,
  notifyTelegramProposal,
  sendTelegramMessage,
} from "./connectors/telegram.js";
import { ProposalService, type PaymentExecutor } from "./domain/proposals.js";
import { rankProducts } from "./domain/ranking.js";
import {
  DomainError,
  type Channel,
  type ProductSource,
  type SearchRequest,
  type SearchResponse,
} from "./domain/types.js";
import { CardVault } from "./domain/vault.js";
import { handleMcpRpc } from "./mcp/server.js";
import { renderLandingHtml } from "./ui/landing.js";
import { renderStorefrontHtml } from "./ui/store.js";
import { renderWorkspaceHtml } from "./ui/workspace.js";

export interface AppConfig {
  publicBaseUrl: string;
  internalBaseUrl?: string;
  maxOrderEur: number;
  dailyBudgetEur: number;
  stripeSecretKey?: string;
  slackWebhookUrl?: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  allagioMcpUrl?: string;
  enableBrowserVm?: boolean;
  paymentExecutorOverride?: PaymentExecutor;
}

export function createApp(config: AppConfig) {
  const app = new Hono();
  const proposals = new ProposalService({
    max_order_eur: config.maxOrderEur,
    daily_budget_eur: config.dailyBudgetEur,
  });

  const stripeMode = !config.stripeSecretKey
    ? "sandbox_vault"
    : config.stripeSecretKey.startsWith("sk_live_")
      ? "stripe_live"
      : "stripe_test";

  const vault = new CardVault({ mode: stripeMode });
  const browserAgent = new BrowserAgentManager();
  const vmEnabled = config.enableBrowserVm !== false;

  const basePaymentExecutor =
    config.paymentExecutorOverride ??
    createStripePaymentExecutor({
      stripeSecretKey: config.stripeSecretKey,
      publicBaseUrl: config.publicBaseUrl,
    });

  function resolveUrlForVm(rawUrl?: string): string {
    const base = (config.internalBaseUrl || config.publicBaseUrl).replace(/\/$/, "");
    if (!rawUrl) return `${base}/store/espresso-pass`;
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) return rawUrl;
    return `${base}${rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`}`;
  }

  const paymentExecutor: PaymentExecutor = async (proposal) => {
    // If Stripe secret key is configured, run real Stripe Checkout too
    const baseResult = await basePaymentExecutor(proposal);

    if (vmEnabled && proposal.product_url?.includes("/store/espresso-pass")) {
      const creds = vault.unlockForApprovedCheckout();
      const vmDone = await browserAgent.completeApprovedCheckout({
        proposal,
        credentials: creds,
        fallbackTargetUrl: resolveUrlForVm(proposal.product_url),
      });
      if (vmDone.order_code) {
        return {
          ...baseResult,
          receipt_id: vmDone.order_code,
        };
      }
    }

    return baseResult;
  };

  async function executeSearch(req: SearchRequest): Promise<SearchResponse> {
    const query = (req.query ?? "").trim();
    const includeSponsored = req.include_sponsored !== false;

    const [shopifyItems, allagioItems] = await Promise.all([
      searchShopifyStores({
        query,
        publicBaseUrl: config.publicBaseUrl,
        offlineOnly: req.offline_only,
      }),
      includeSponsored
        ? searchAllagioOffers({
            mcpUrl: config.allagioMcpUrl,
            offlineOnly: req.offline_only,
          })
        : Promise.resolve([]),
    ]);

    const combined = [...shopifyItems, ...allagioItems];
    const ranked = rankProducts(combined, query, req.max_price_eur);
    const sourcesUsed = Array.from(
      new Set(ranked.map((r) => r.source))
    ) as ProductSource[];

    return {
      query,
      max_price_eur: req.max_price_eur,
      results: ranked,
      sources_used: sourcesUsed,
      generated_at: new Date().toISOString(),
    };
  }

  // Production Landing Page (/) & Live Agent Workspace (/app)
  app.get("/", (c) => c.html(renderLandingHtml()));
  app.get("/app", (c) => c.html(renderWorkspaceHtml()));

  // Built-in €1.00 H-FARM Roastery Storefront (zero example.com links)
  app.get("/store/espresso-pass", (c) =>
    c.html(
      renderStorefrontHtml({
        sku: c.req.query("sku"),
        price: c.req.query("price"),
      })
    )
  );

  // UCP Agent Profile (enables live Shopify /api/ucp/mcp discovery when deployed over HTTPS)
  app.get("/.well-known/ucp-profile.json", (c) => {
    const base = config.publicBaseUrl.replace(/\/$/, "");
    return c.json({
      ucp: {
        version: "2026-01-11",
        services: {
          "dev.ucp.shopping": {
            version: "2026-01-11",
            spec: "https://ucp.dev/specification/overview",
          },
        },
        capabilities: [
          {
            name: "dev.ucp.shopping.catalog",
            version: "2026-01-11",
          },
        ],
      },
      agent: {
        name: "Open Instinct Shopper",
        url: base,
      },
    });
  });

  // Health & connector status
  app.get("/api/health", (c) => {
    const stripeStatus = !config.stripeSecretKey
      ? "sandbox_demo"
      : config.stripeSecretKey.startsWith("sk_live_")
        ? "stripe_live"
        : "stripe_test";

    return c.json({
      status: "ok",
      service: "open-instinct-shopper",
      connectors: {
        stripe: stripeStatus,
        slack: Boolean(config.slackWebhookUrl),
        telegram: Boolean(config.telegramBotToken),
        browser_vm: vmEnabled,
        allagio_mcp: config.allagioMcpUrl ?? "https://allagio.dev/v1/mcp",
        mcp_server: "/mcp",
      },
    });
  });

  // Card Vault (masked summary only; never returns full PAN/CVC)
  app.get("/api/vault", (c) => c.json(vault.getSummary()));
  app.post("/api/vault", async (c) => {
    const body = (await c.req.json()) as {
      holder_name?: string;
      buyer_email?: string;
      card_number?: string;
      expiry?: string;
      cvc?: string;
    };
    return c.json(vault.updateCard(body));
  });

  // Live Playwright Browser-VM state, SSE stream & manual browse trigger
  app.get("/api/vm/state", (c) => c.json(browserAgent.getState()));
  app.get("/api/vm/stream", (c) =>
    streamSSE(c, async (stream) => {
      let open = true;
      const unsub = browserAgent.subscribe((state) => {
        if (!open) return;
        void stream.writeSSE({ data: JSON.stringify(state) });
      });
      stream.onAbort(() => {
        open = false;
        unsub();
      });
      while (open) {
        await stream.sleep(15000);
        if (open) await stream.writeSSE({ event: "ping", data: "ok" });
      }
    })
  );
  app.post("/api/vm/browse", async (c) => {
    const body = (await c.req.json()) as { url?: string };
    const target = resolveUrlForVm(body.url);
    const state = await browserAgent.browseLiveUrl(target);
    return c.json(state);
  });

  // Search
  app.post("/api/search", async (c) => {
    const body = (await c.req.json()) as SearchRequest;
    const response = await executeSearch(body);
    return c.json(response);
  });

  // Budget status (BL-2)
  app.get("/api/budget", (c) => c.json(proposals.getBudgetStatus()));

  // List proposals
  app.get("/api/proposals", (c) =>
    c.json({ proposals: proposals.listProposals() })
  );

  // Create proposal (BL-1, BL-2, BL-3) + optional live Playwright checkout pause
  app.post("/api/proposals", async (c) => {
    try {
      const body = (await c.req.json()) as {
        product_id: string;
        title: string;
        merchant: string;
        price_eur: number;
        currency?: string;
        product_url?: string;
        sponsored?: boolean;
        disclosure?: string;
        channel?: Channel;
        launch_browser_vm?: boolean;
      };

      const proposal = proposals.createProposal({
        ...body,
        channel: body.channel ?? "web",
      });

      if (vmEnabled && body.launch_browser_vm) {
        const vSummary = vault.getSummary();
        await browserAgent.startCheckoutForProposal({
          proposal,
          targetUrl: resolveUrlForVm(proposal.product_url),
          buyerName: vSummary.holder_name,
          buyerEmail: vSummary.buyer_email,
        });
      }

      // Notify Slack & Telegram asynchronously if configured
      await Promise.allSettled([
        notifySlackProposal(config.slackWebhookUrl, proposal),
        notifyTelegramProposal({
          botToken: config.telegramBotToken,
          chatId: config.telegramChatId,
          proposal,
        }),
      ]);

      return c.json({ proposal }, 201);
    } catch (err) {
      if (err instanceof DomainError) {
        return c.json(
          { error: err.message, code: err.code, details: err.details },
          err.statusCode as 400 | 403 | 404 | 422
        );
      }
      throw err;
    }
  });

  // Approve proposal (BL-1, BL-2)
  app.post("/api/proposals/:id/approve", async (c) => {
    try {
      const id = c.req.param("id");
      const body = (await c.req.json()) as {
        approval_token: string;
        approved_by?: string;
      };
      const proposal = await proposals.approveProposal(
        id,
        body.approval_token,
        body.approved_by ?? "web-human",
        paymentExecutor
      );
      return c.json({ proposal });
    } catch (err) {
      if (err instanceof DomainError) {
        return c.json(
          { error: err.message, code: err.code, details: err.details },
          err.statusCode as 400 | 403 | 404 | 422
        );
      }
      throw err;
    }
  });

  // Reject proposal
  app.post("/api/proposals/:id/reject", (c) => {
    try {
      const proposal = proposals.rejectProposal(c.req.param("id"));
      return c.json({ proposal });
    } catch (err) {
      if (err instanceof DomainError) {
        return c.json({ error: err.message, code: err.code }, 404);
      }
      throw err;
    }
  });

  // Slack webhook: URL verification, slash commands (/shop), and Block Kit interactivity
  app.post("/api/webhooks/slack", async (c) => {
    const contentType = c.req.header("content-type") ?? "";

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const form = await c.req.parseBody();

      if (typeof form.payload === "string") {
        const interactive = JSON.parse(form.payload) as {
          user?: { username?: string };
          actions?: Array<{ action_id: string; value: string }>;
        };
        const action = interactive.actions?.[0];
        if (!action) return c.json({ text: "No action received." });
        const parsedVal = JSON.parse(action.value) as {
          id: string;
          token?: string;
        };

        if (action.action_id === "approve_proposal" && parsedVal.token) {
          const updated = await proposals.approveProposal(
            parsedVal.id,
            parsedVal.token,
            interactive.user?.username ?? "slack-human",
            paymentExecutor
          );
          const link = updated.checkout_url
            ? `\nCheckout: ${updated.checkout_url}`
            : `\nReceipt: ${updated.receipt_id}`;
          return c.json({
            replace_original: false,
            text: `Approved ${updated.title} (€${updated.price_eur.toFixed(2)}).${link}`,
          });
        }

        if (action.action_id === "reject_proposal") {
          proposals.rejectProposal(parsedVal.id);
          return c.json({
            replace_original: false,
            text: `Rejected proposal ${parsedVal.id}.`,
          });
        }
      }

      const query = String(form.text ?? "espresso pass").trim();
      const searchRes = await executeSearch({ query, max_price_eur: config.maxOrderEur });
      const top = searchRes.results[0];
      if (top && top.within_budget) {
        const proposal = proposals.createProposal({
          product_id: top.id,
          title: top.title,
          merchant: top.merchant,
          price_eur: top.price_eur,
          currency: top.currency,
          product_url: top.tracked_url ?? top.product_url,
          sponsored: top.sponsored,
          disclosure: top.disclosure,
          channel: "slack",
        });
        return c.json({
          response_type: "in_channel",
          text: formatSlackSearchSummary(query, searchRes.results),
          blocks: [
            {
              type: "section",
              text: {
                type: "mrkdwn",
                text: formatSlackSearchSummary(query, searchRes.results),
              },
            },
            ...buildSlackApprovalBlocks(proposal),
          ],
        });
      }

      return c.json({
        response_type: "in_channel",
        text: formatSlackSearchSummary(query, searchRes.results),
      });
    }

    const json = (await c.req.json()) as { type?: string; challenge?: string };
    if (json.type === "url_verification" && json.challenge) {
      return c.json({ challenge: json.challenge });
    }
    return c.json({ ok: true });
  });

  // Telegram Bot API webhook (/shop <query>, /budget, inline approve/reject callbacks)
  app.post("/api/webhooks/telegram", async (c) => {
    const update = (await c.req.json()) as {
      message?: { chat?: { id: number }; from?: { username?: string }; text?: string };
      callback_query?: {
        id: string;
        data?: string;
        from?: { username?: string };
        message?: { chat?: { id: number } };
      };
    };

    if (update.callback_query?.data) {
      const chatId = update.callback_query.message?.chat?.id;
      const parts = update.callback_query.data.split(":");
      const action = parts[0];
      const proposalId = parts[1];
      const token = parts[2];

      if (action === "approve" && proposalId && token) {
        try {
          const updated = await proposals.approveProposal(
            proposalId,
            token,
            update.callback_query.from?.username ?? "telegram-human",
            paymentExecutor
          );
          const reply = updated.checkout_url
            ? `Approved ${updated.title} (€${updated.price_eur.toFixed(2)})\nCheckout: ${updated.checkout_url}`
            : `Approved ${updated.title} (€${updated.price_eur.toFixed(2)})\nReceipt: ${updated.receipt_id}`;
          await sendTelegramMessage({
            botToken: config.telegramBotToken,
            chatId,
            text: reply,
          });
          return c.json({ ok: true, action: "approved", proposal: updated });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Approval failed";
          await sendTelegramMessage({ botToken: config.telegramBotToken, chatId, text: msg });
          return c.json({ ok: false, error: msg }, 422);
        }
      }

      if (action === "reject" && proposalId) {
        const updated = proposals.rejectProposal(proposalId);
        await sendTelegramMessage({
          botToken: config.telegramBotToken,
          chatId,
          text: `Rejected proposal ${proposalId}.`,
        });
        return c.json({ ok: true, action: "rejected", proposal: updated });
      }
    }

    const text = update.message?.text?.trim() ?? "";
    const chatId = update.message?.chat?.id;

    if (text.startsWith("/budget")) {
      const b = proposals.getBudgetStatus();
      const reply = `Budget status:\n• Max/order: €${b.max_order_eur.toFixed(2)}\n• Spent today: €${b.spent_today_eur.toFixed(2)}\n• Remaining: €${b.remaining_today_eur.toFixed(2)}`;
      await sendTelegramMessage({ botToken: config.telegramBotToken, chatId, text: reply });
      return c.json({ ok: true, reply });
    }

    if (text.startsWith("/shop")) {
      const query = text.replace(/^\/shop\s*/i, "").trim() || "espresso pass";
      const searchRes = await executeSearch({ query, max_price_eur: config.maxOrderEur });
      const summary = formatTelegramSearchText(query, searchRes.results);
      const top = searchRes.results[0];

      if (top && top.within_budget) {
        const proposal = proposals.createProposal({
          product_id: top.id,
          title: top.title,
          merchant: top.merchant,
          price_eur: top.price_eur,
          currency: top.currency,
          product_url: top.tracked_url ?? top.product_url,
          sponsored: top.sponsored,
          disclosure: top.disclosure,
          channel: "telegram",
        });
        await sendTelegramMessage({
          botToken: config.telegramBotToken,
          chatId,
          text: `${summary}\n\nReady to buy #1? Tap Approve below:`,
          replyMarkup: buildTelegramApprovalKeyboard(proposal),
        });
        return c.json({ ok: true, proposal, summary });
      }

      await sendTelegramMessage({ botToken: config.telegramBotToken, chatId, text: summary });
      return c.json({ ok: true, summary });
    }

    return c.json({ ok: true });
  });

  // Inbound MCP Server endpoint (FR-8, BL-6)
  app.post("/mcp", async (c) => {
    const body = (await c.req.json()) as {
      jsonrpc?: string;
      id?: unknown;
      method?: string;
      params?: Record<string, unknown>;
    };
    const result = await handleMcpRpc(body, {
      search: executeSearch,
      proposals,
      paymentExecutor,
    });
    return c.json(result);
  });

  return app;
}
