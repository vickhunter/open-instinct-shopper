import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { detectLlmProvider, runShopperAgent, type AgentToolContext, type ChatTurn } from "./agent/llm-shopper.js";
import { searchAllagioOffers } from "./connectors/allagio.js";
import { BrowserAgentManager } from "./connectors/browser-agent.js";
import { E2BSandboxManager } from "./connectors/e2b-sandbox.js";
import { searchShopifyStores } from "./connectors/shopify.js";
import {
  buildSlackApprovalBlocks,
  formatSlackSearchSummary,
  notifySlackProposal,
} from "./connectors/slack.js";
import { createStripePaymentExecutor } from "./connectors/stripe.js";
import {
  answerTelegramCallback,
  buildTelegramApprovalKeyboard,
  cleanTelegramText,
  formatTelegramSearchText,
  notifyTelegramProposal,
  sendTelegramMessage,
  sendTelegramReceipt,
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
import { renderComparisonHtml } from "./ui/comparison.js";
import { renderLandingHtml } from "./ui/landing.js";
import { renderMerchantHtml } from "./ui/merchant.js";
import { renderMobileApprovalHtml } from "./ui/mobile-approval.js";
import { renderOnboardingHtml } from "./ui/onboarding.js";
import { renderReceiptPage } from "./ui/receipt.js";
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
  e2bApiKey?: string;
  anthropicApiKey?: string;
  openaiApiKey?: string;
  openrouterApiKey?: string;
  llmModel?: string;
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
  const receiptScreenshots = new Map<string, string>();
  const e2bSandbox = new E2BSandboxManager(config.e2bApiKey);
  const browserAgent = new BrowserAgentManager({
    cdpUrlProvider: () => e2bSandbox.getActiveCdpWsUrl(),
  });
  const vmEnabled = config.enableBrowserVm !== false;
  const llmConfig = {
    anthropicApiKey: config.anthropicApiKey,
    openaiApiKey: config.openaiApiKey,
    openrouterApiKey: config.openrouterApiKey,
    model: config.llmModel,
  };
  const llmProvider = detectLlmProvider(llmConfig);

  const basePaymentExecutor =
    config.paymentExecutorOverride ??
    createStripePaymentExecutor({
      stripeSecretKey: config.stripeSecretKey,
      publicBaseUrl: config.publicBaseUrl,
    });

  function resolveUrlForVm(rawUrl?: string): string {
    const publicIsReachable =
      Boolean(config.publicBaseUrl) &&
      !config.publicBaseUrl.includes("localhost") &&
      !config.publicBaseUrl.includes("127.0.0.1");
    const base = (
      e2bSandbox.getSession() && publicIsReachable
        ? config.publicBaseUrl
        : config.internalBaseUrl || config.publicBaseUrl
    ).replace(/\/$/, "");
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
        if (vmDone.state.frame_data_url) {
          receiptScreenshots.set(proposal.id, vmDone.state.frame_data_url);
        }
        return {
          ...baseResult,
          receipt_id: vmDone.order_code,
        };
      }
    }

    // External merchant checkout: only report success when the merchant page confirmed it.
    if (vmEnabled && proposal.product_id.startsWith("ext_")) {
      const creds = vault.unlockForApprovedCheckout();
      const vmDone = await browserAgent.completeApprovedCheckout({
        proposal,
        credentials: creds,
        fallbackTargetUrl: proposal.product_url ?? "about:blank",
      });
      if (!vmDone.order_code) {
        throw new DomainError(
          "CHECKOUT_FAILED",
          vmDone.state.error ?? "Merchant checkout was not confirmed.",
          502
        );
      }
      if (vmDone.state.frame_data_url) {
        receiptScreenshots.set(proposal.id, vmDone.state.frame_data_url);
      }
      return { ...baseResult, payment_mode: "merchant_checkout", receipt_id: vmDone.order_code };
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

  // All 6 Design Screens: Landing (/), Workspace (/app), Comparison (/compare),
  // Onboarding (/setup), Mobile Approval Sheet (/approve/:id), Merchant Control Plane (/merchant)
  app.get("/", (c) => c.html(renderLandingHtml()));
  app.get("/app", (c) => c.html(renderWorkspaceHtml()));
  app.get("/compare", (c) => c.html(renderComparisonHtml()));
  app.get("/setup", (c) => c.html(renderOnboardingHtml()));
  app.get("/approve/:id", (c) => {
    const id = c.req.param("id");
    const proposal = proposals.getProposal(id) ?? null;
    const token = c.req.query("token") ?? proposal?.approval_token ?? "";
    return c.html(renderMobileApprovalHtml(proposal, token));
  });
  app.get("/receipt/:id", (c) => {
    const proposal = proposals.getProposal(c.req.param("id"));
    if (!proposal) {
      return c.html("<h1>Receipt not found</h1><p><a href=\"/app\">Back to workspace</a></p>", 404);
    }
    return c.html(renderReceiptPage(proposal, vault.getSummary(), receiptScreenshots.get(proposal.id)));
  });
  app.get("/merchant", (c) => c.html(renderMerchantHtml()));

  // Escape hatch: Stop active browser agent run immediately
  app.post("/api/vm/stop", async (c) => {
    const state = await browserAgent.stopActiveRun();
    return c.json({ ok: true, state });
  });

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
        sandbox_provider: e2bSandbox.isConfigured() ? "e2b_desktop" : "local_playwright",
        e2b: e2bSandbox.isConfigured(),
        llm: llmProvider,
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
      street?: string;
      city?: string;
      postal_code?: string;
      country?: string;
      phone?: string;
    };
    return c.json(vault.updateCard(body));
  });
  // Merchant account logins (human-only; passwords stay server-side, summary shows domain + email)
  app.post("/api/vault/logins", async (c) => {
    const body = (await c.req.json()) as { domain?: string; email?: string; password?: string };
    try {
      return c.json(vault.setSiteLogin(body.domain ?? "", body.email ?? "", body.password ?? ""));
    } catch (err) {
      return c.json({ error: err instanceof Error ? err.message : String(err) }, 400);
    }
  });

  // Serve a crisp inline Pip SVG favicon so browsers never log /favicon.ico 404
  app.get("/favicon.ico", (c) => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#FF5C2B"/><circle cx="11.5" cy="14" r="2.2" fill="#141210"/><circle cx="20.5" cy="14" r="2.2" fill="#141210"/><path d="M11 20c1.5 2 8.5 2 10 0" stroke="#141210" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>';
    return c.body(svg, 200, {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    });
  });

  // Live Playwright Browser-VM state, SSE stream & manual browse trigger
  app.get("/api/vm/state", (c) => c.json(browserAgent.getState()));
  app.get("/api/vm/stream", (c) => {
    c.header("Cache-Control", "no-cache, no-transform");
    c.header("X-Accel-Buffering", "no");
    return streamSSE(c, async (stream) => {
      let open = true;
      const safeWrite = async (payload: { data: string; event?: string }) => {
        if (!open) return;
        try {
          await stream.writeSSE(payload);
        } catch {
          open = false;
          unsub();
        }
      };
      const unsub = browserAgent.subscribe((state) => {
        void safeWrite({ data: JSON.stringify(state) });
      });
      stream.onAbort(() => {
        open = false;
        unsub();
      });
      while (open) {
        await stream.sleep(15000);
        await safeWrite({ event: "ping", data: "ok" });
      }
    });
  });
  async function browseWithBestSandbox(rawUrl: string) {
    const target = resolveUrlForVm(rawUrl);
    const isLocalTarget = target.includes("127.0.0.1") || target.includes("localhost");

    if (e2bSandbox.isConfigured() && !isLocalTarget) {
      browserAgent.pushExternalState(
        {
          sandbox_provider: "e2b_desktop",
          status: "navigating",
          current_url: target,
        },
        { action: "E2B_BOOT", detail: `Launching isolated E2B Desktop Sandbox for ${target}...` }
      );
      const out = await e2bSandbox.openUrlAndCapture(target);
      return browserAgent.pushExternalState(
        {
          sandbox_provider: "e2b_desktop",
          e2b_sandbox_id: out.sandbox_id,
          e2b_stream_url: out.stream_url,
          status: "completed",
          current_url: target,
          page_title: `E2B Sandbox (${out.sandbox_id})`,
          frame_data_url: out.frame_data_url,
        },
        { action: "E2B_LIVE", detail: `Opened ${target} inside isolated E2B sandbox ${out.sandbox_id}` }
      );
    }

    return browserAgent.browseLiveUrl(target);
  }

  app.post("/api/vm/e2b/start", async (c) => {
    if (!e2bSandbox.isConfigured()) {
      return c.json({ error: "E2B_API_KEY is not configured; using local Playwright VM." }, 400);
    }
    const sess = await e2bSandbox.ensureSandbox();
    await browserAgent.resetInteractiveHandle();
    browserAgent.pushExternalState(
      {
        sandbox_provider: "e2b_desktop",
        e2b_sandbox_id: sess.sandbox_id,
        e2b_stream_url: sess.stream_url,
        status: "idle",
      },
      { action: "E2B_READY", detail: `Isolated E2B Desktop sandbox ${sess.sandbox_id} is live (Chrome CDP ready).` }
    );
    return c.json(sess);
  });

  app.post("/api/vm/e2b/open", async (c) => {
    if (!e2bSandbox.isConfigured()) {
      return c.json({ error: "E2B_API_KEY is not configured." }, 400);
    }
    const body = (await c.req.json()) as { url?: string };
    const raw = (body.url ?? "https://vibesales.tech").trim();
    const target = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const sess = await e2bSandbox.openUrl(target);
    browserAgent.pushExternalState(
      {
        sandbox_provider: "e2b_desktop",
        e2b_sandbox_id: sess.sandbox_id,
        e2b_stream_url: sess.stream_url,
        status: "navigating",
        current_url: target,
        page_title: `E2B Desktop (${sess.sandbox_id})`,
      },
      { action: "E2B_OPEN", detail: `Opened ${target} live inside E2B Desktop VM ${sess.sandbox_id}` }
    );
    return c.json({ ...sess, url: target });
  });

  app.post("/api/vm/browse", async (c) => {
    const body = (await c.req.json()) as { url?: string };
    const state = await browseWithBestSandbox(body.url ?? "https://www.allbirds.com");
    return c.json(state);
  });

  // Per-session conversation history (Web + Telegram) so follow-ups ("let's buy it") remember context
  const chatHistories = new Map<string, ChatTurn[]>();
  function pushHistory(key: string, userMsg: string, assistantMsg: string) {
    const prev = chatHistories.get(key) ?? [];
    prev.push({ role: "user", content: userMsg }, { role: "assistant", content: assistantMsg });
    chatHistories.set(key, prev.slice(-10));
  }

  function buildAgentToolContext(channel: Channel, historyKey: string): AgentToolContext {
    return {
      channel,
      history: chatHistories.get(historyKey) ?? [],
      searchProducts: (query, maxPriceEur) =>
        executeSearch({ query, max_price_eur: maxPriceEur, include_sponsored: true }),
      getBudget: () => proposals.getBudgetStatus(),
      browseInSandbox: async (url) => {
        const st = await browseWithBestSandbox(url);
        return {
          url: st.current_url,
          title: st.page_title,
          provider: st.sandbox_provider ?? "local_playwright",
        };
      },
      proposePurchase: async (product, ch, launchVm) =>
        submitPolicyAwarePurchase(
          {
            product_id: product.id,
            title: product.title,
            merchant: product.merchant,
            price_eur: product.price_eur,
            currency: product.currency,
            product_url: product.tracked_url ?? product.product_url,
            sponsored: product.sponsored,
            disclosure: product.disclosure,
            channel: ch,
          },
          launchVm
        ),
      browserGoto: vmEnabled ? (url) => browserAgent.interactiveGoto(url) : undefined,
      browserClick: vmEnabled ? (target) => browserAgent.interactiveClick(target) : undefined,
      browserType: vmEnabled
        ? (target, text, pressEnter) => browserAgent.interactiveType(target, text, pressEnter)
        : undefined,
      browserFillShipping: vmEnabled
        ? () => browserAgent.interactiveFillShipping(vault.getShippingProfile())
        : undefined,
      browserLogin: vmEnabled
        ? () => browserAgent.interactiveLogin((url) => vault.getSiteLoginFor(url))
        : undefined,
      requestExternalCheckoutApproval: async ({ title, merchant, price_eur, url }) => {
        let checkoutUrl = url;
        if (vmEnabled) {
          const page = await browserAgent.readCheckoutTotals();
          checkoutUrl = page.url;
          if (page.amounts.length && !page.amounts.some((a) => Math.abs(a - price_eur) < 0.01)) {
            throw new DomainError(
              "INVALID_INPUT",
              `Price mismatch: you proposed ${price_eur.toFixed(2)} but the current page (${page.url}) shows ${page.amounts.map((a) => a.toFixed(2)).join(", ")}. Use the total shown on the payment page.`,
              422
            );
          }
        }
        const proposal = await proposals.submitPurchase(
          {
            product_id: `ext_${Date.now()}`,
            title,
            merchant,
            price_eur,
            currency: "EUR",
            product_url: checkoutUrl,
            channel,
          },
          paymentExecutor
        );
        if (proposal.status === "pending_approval" && vmEnabled) {
          await browserAgent.pauseInteractiveForApproval(proposal);
        }
        return proposal;
      },
    };
  }

  // Conversational LLM Personal Shopper endpoint (Web, Slack, Telegram parity)
  app.post("/api/chat", async (c) => {
    const body = (await c.req.json()) as { message?: string; channel?: Channel; session_id?: string };
    const text = (body.message ?? "").trim();
    if (!text) return c.json({ error: "message is required" }, 400);
    const channel: Channel = body.channel ?? "web";
    const histKey = `${channel}:${body.session_id ?? "default"}`;

    const result = await runShopperAgent(text, llmConfig, buildAgentToolContext(channel, histKey));
    pushHistory(histKey, text, result.reply);
    return c.json(result);
  });

  // One-click Telegram webhook registration helper
  app.post("/api/telegram/register-webhook", async (c) => {
    if (!config.telegramBotToken) {
      return c.json({ error: "TELEGRAM_BOT_TOKEN is not configured" }, 400);
    }
    const webhookUrl = `${config.publicBaseUrl.replace(/\/$/, "")}/api/webhooks/telegram`;
    const res = await fetch(
      `https://api.telegram.org/bot${config.telegramBotToken}/setWebhook`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: webhookUrl }),
      }
    );
    const data = await res.json();
    return c.json({ webhook_url: webhookUrl, telegram_response: data });
  });

  // Search
  app.post("/api/search", async (c) => {
    const body = (await c.req.json()) as SearchRequest;
    const response = await executeSearch(body);
    return c.json(response);
  });

  // Budget status & Spend Policy (BL-1, BL-2, FR-9 — human Vault UI only, never exposed to LLM/MCP)
  app.get("/api/budget", (c) => c.json(proposals.getBudgetStatus()));
  app.get("/api/policy", (c) =>
    c.json({
      policy: proposals.getPolicy(),
      budget: proposals.getBudgetStatus(),
    })
  );
  app.post("/api/policy", async (c) => {
    try {
      const body = (await c.req.json()) as {
        mode?: "approval_required" | "autonomous_cap";
        period?: "day" | "week" | "month";
        max_order_eur?: number;
        period_budget_eur?: number;
      };
      const policy = proposals.updatePolicy(body);
      return c.json({ policy, budget: proposals.getBudgetStatus() });
    } catch (err) {
      if (err instanceof DomainError) {
        return c.json({ error: err.message, code: err.code }, err.statusCode as 400 | 422);
      }
      throw err;
    }
  });

  async function submitPolicyAwarePurchase(
    input: {
      product_id: string;
      title: string;
      merchant: string;
      price_eur: number;
      currency?: string;
      product_url?: string;
      sponsored?: boolean;
      disclosure?: string;
      channel: Channel;
    },
    launchBrowserVm: boolean
  ) {
    const proposal = await proposals.submitPurchase(input, paymentExecutor);

    if (proposal.status === "pending_approval" && vmEnabled && launchBrowserVm) {
      const vSummary = vault.getSummary();
      await browserAgent.startCheckoutForProposal({
        proposal,
        targetUrl: resolveUrlForVm(proposal.product_url),
        buyerName: vSummary.holder_name,
        buyerEmail: vSummary.buyer_email,
      });
    }

    return proposal;
  }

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

      const proposal = await submitPolicyAwarePurchase(
        {
          ...body,
          channel: body.channel ?? "web",
        },
        Boolean(body.launch_browser_vm)
      );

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
      browserAgent.pushExternalState(
        { status: "idle" },
        { action: "DECLINED", detail: `Declined ${proposal.title} (€${proposal.price_eur.toFixed(2)}). Card remained sealed.` }
      );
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
          await answerTelegramCallback({
            botToken: config.telegramBotToken,
            callbackQueryId: update.callback_query.id,
            text: "Approving & completing checkout...",
          });
          const updated = await proposals.approveProposal(
            proposalId,
            token,
            update.callback_query.from?.username ?? "telegram-human",
            paymentExecutor
          );
          await sendTelegramReceipt({
            botToken: config.telegramBotToken,
            chatId,
            proposal: updated,
            vaultSummary: vault.getSummary(),
            publicBaseUrl: config.publicBaseUrl,
            screenshotDataUrl: receiptScreenshots.get(updated.id),
          });
          return c.json({ ok: true, action: "approved", proposal: updated });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Approval failed";
          await sendTelegramMessage({ botToken: config.telegramBotToken, chatId, text: msg });
          return c.json({ ok: false, error: msg }, 422);
        }
      }

      if (action === "reject" && proposalId) {
        await answerTelegramCallback({
          botToken: config.telegramBotToken,
          callbackQueryId: update.callback_query.id,
          text: "Proposal declined.",
        });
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
          replyMarkup: buildTelegramApprovalKeyboard(proposal, config.publicBaseUrl),
        });
        return c.json({ ok: true, proposal, summary });
      }

      await sendTelegramMessage({ botToken: config.telegramBotToken, chatId, text: summary });
      return c.json({ ok: true, summary });
    }

    // Free-text natural-language shopping chat via Telegram (with conversation memory + direct text approval)
    if (text && chatId) {
      const lower = text.toLowerCase();
      // If user explicitly replies "I approve it" / "approve" / "approva" while a pending proposal exists, approve it directly!
      if (/^(i\s+approve(\s+it)?|approve(\s+it)?|yes\s+approve|approva|ok\s+approve)\b/.test(lower)) {
        const pending = proposals.listProposals().find((p) => p.status === "pending_approval");
        if (pending) {
          const updated = await proposals.approveProposal(
            pending.id,
            pending.approval_token,
            `telegram:${update.message?.from?.username ?? chatId}`,
            paymentExecutor
          );
          await sendTelegramReceipt({
            botToken: config.telegramBotToken,
            chatId,
            proposal: updated,
            vaultSummary: vault.getSummary(),
            publicBaseUrl: config.publicBaseUrl,
            screenshotDataUrl: receiptScreenshots.get(updated.id),
          });
          return c.json({ ok: true, action: "approved", proposal: updated });
        }
      }

      const histKey = `telegram:${chatId}`;
      const result = await runShopperAgent(text, llmConfig, buildAgentToolContext("telegram", histKey));
      pushHistory(histKey, text, result.reply);

      if (result.proposal?.status === "completed") {
        await sendTelegramReceipt({
          botToken: config.telegramBotToken,
          chatId,
          proposal: result.proposal,
          vaultSummary: vault.getSummary(),
          publicBaseUrl: config.publicBaseUrl,
          screenshotDataUrl: receiptScreenshots.get(result.proposal.id),
        });
      } else {
        await sendTelegramMessage({
          botToken: config.telegramBotToken,
          chatId,
          text: cleanTelegramText(result.reply),
          replyMarkup:
            result.proposal && result.proposal.status === "pending_approval"
              ? buildTelegramApprovalKeyboard(result.proposal, config.publicBaseUrl)
              : undefined,
        });
      }
      return c.json({ ok: true, result });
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
