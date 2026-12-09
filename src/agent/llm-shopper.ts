import type { InteractivePageSnapshot } from "../connectors/browser-agent.js";
import type {
  BudgetStatus,
  Channel,
  PurchaseProposal,
  RankedProduct,
  SearchResponse,
} from "../domain/types.js";

export interface LlmConfig {
  anthropicApiKey?: string;
  openaiApiKey?: string;
  openrouterApiKey?: string;
  model?: string;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AgentToolContext {
  channel: Channel;
  history?: ChatTurn[];
  searchProducts: (query: string, maxPriceEur?: number) => Promise<SearchResponse>;
  getBudget: () => BudgetStatus;
  browseInSandbox: (url: string) => Promise<{ url: string; title: string; provider: string }>;
  proposePurchase: (
    product: RankedProduct,
    channel: Channel,
    launchBrowserVm: boolean
  ) => Promise<PurchaseProposal>;
  // Real interactive computer-use browser tools (works on ANY live external website)
  browserGoto?: (url: string) => Promise<InteractivePageSnapshot>;
  browserClick?: (target: string) => Promise<InteractivePageSnapshot>;
  browserType?: (target: string, text: string, pressEnter?: boolean) => Promise<InteractivePageSnapshot>;
  browserFillShipping?: () => Promise<{ filled_fields: string[]; snapshot: InteractivePageSnapshot }>;
  browserLogin?: () => Promise<InteractivePageSnapshot & { logged_in_as?: string }>;
  requestExternalCheckoutApproval?: (input: {
    title: string;
    merchant: string;
    price_eur: number;
    url: string;
  }) => Promise<PurchaseProposal>;
}

export interface AgentChatResult {
  reply: string;
  mode: "anthropic" | "openai" | "openrouter" | "deterministic";
  products: RankedProduct[];
  proposal?: PurchaseProposal;
  tool_calls: Array<{ name: string; summary: string }>;
}

const SYSTEM_PROMPT = `You are Pip (Open Instinct), a real personal shopping agent with your own isolated Chromium computer and a sealed Card & Shipping Vault.

Follow these strict rules (BL-1 through BL-6):
1. TWO WAYS TO SHOP:
   - REAL WEBSITES (ANY URL or real store): When the user gives a website URL (like vibesales.tech, allbirds.com, amazon.it, etc.) or asks you to visit/buy on a real site, use your interactive browser computer tools:
     * browser_goto(url) -> opens the real page and returns visible buttons/links/inputs + text
     * browser_click(target) -> clicks buttons/links by visible text or CSS selector
     * browser_type(target, text, press_enter) -> types into search bars or forms
     * browser_fill_shipping() -> fills the user's vaulted shipping address & contact details (never touches card fields)
     * browser_login() -> on a site's login page, signs in with the account saved in the Vault for that domain (you never see the password). If a site asks you to sign in or sign up, go to its /login page and call this.
     * If a site redirects you into onboarding or tours you did not ask for, browser_goto the page the user wanted instead of completing them.
     * Call request_checkout_approval ONLY once the browser is on the actual payment page (card form visible, e.g. checkout.stripe.com), using the exact total shown there.
     * request_checkout_approval(title, merchant, price_eur) -> pauses right before card entry (BL-1) or auto-completes if YOLO mode is armed and within cap.
   - CATALOG / QUICK DEMO: When the user asks for coffee/gifts/Espresso Pass without naming an external site, call search_products FIRST, then propose_purchase(product_id, launch_browser_vm: true) when they want to buy. NEVER invent URLs like h-farm.com.
2. TRUTHFUL STATUS REPORTING (CRITICAL — NEVER HALLUCINATE):
   - Always check the actual "status" field returned by propose_purchase or request_checkout_approval!
   - If status === "completed": Tell the user clearly that the order was COMPLETED AUTOMATICALLY under their YOLO Auto-Spend cap, and include the exact receipt_id. Do NOT ask them to click Approve!
   - If status === "pending_approval": Tell the user the live browser is paused before card entry (include fallback_reason if over YOLO cap) and ask them to tap Approve (or reply "approve").
3. BL-2 & Security: Respect spend caps. You CANNOT enable YOLO mode or raise caps — only the human can in the Vault UI.
4. BL-3: Explicitly disclose sponsored Allagio offers.
5. Style: Be concise, natural, and plain-text friendly (avoid excessive **markdown** asterisks). Reply in the user's language (English or Italian).`;

const OPENAI_TOOLS = [
  {
    type: "function",
    function: {
      name: "browser_goto",
      description:
        "Navigate the live Chromium browser computer to ANY real https:// URL (or web search URL) and inspect its visible links, buttons, inputs, and text.",
      parameters: {
        type: "object",
        properties: {
          url: { type: "string", description: "Full https:// URL to open (e.g. https://vibesales.tech)" },
        },
        required: ["url"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "browser_click",
      description: "Click a visible button, link, or element on the current live browser page.",
      parameters: {
        type: "object",
        properties: {
          target: { type: "string", description: "Visible button/link text (e.g. 'Add to cart', 'Pricing') or CSS selector" },
        },
        required: ["target"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "browser_type",
      description: "Type text into a search box or input field on the current live browser page.",
      parameters: {
        type: "object",
        properties: {
          target: { type: "string", description: "Placeholder, field name, or CSS selector (e.g. 'search', 'email')" },
          text: { type: "string", description: "Text to type" },
          press_enter: { type: "boolean", description: "Press Enter after typing (default false)" },
        },
        required: ["target", "text"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "browser_fill_shipping",
      description:
        "Auto-fill the user's vaulted name, email, phone, and shipping address into the current checkout page (card remains sealed).",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "browser_login",
      description:
        "On the current site's login page, sign in with the merchant account saved in the user's Vault for this domain. The password is filled server-side and never returned.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "request_checkout_approval",
      description:
        "Pause the current external website checkout right before payment for human approval (BL-1), OR auto-fill the vaulted card and complete if YOLO mode is armed and within cap.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Item or plan title being purchased" },
          merchant: { type: "string", description: "Merchant or website name" },
          price_eur: { type: "number", description: "Final checkout total in EUR" },
        },
        required: ["title", "merchant", "price_eur"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_products",
      description:
        "Search in-stock products across Shopify UCP MCP, Allagio sponsored offers, and historical price data.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Product search query" },
          max_price_eur: { type: "number", description: "Optional maximum price in EUR" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_budget_status",
      description: "Check the user's active SpendPolicy (approval_required vs autonomous_cap), per-order cap, and remaining period budget.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_purchase",
      description:
        "Create a purchase proposal for a catalog product returned by search_products and execute or pause checkout per active SpendPolicy.",
      parameters: {
        type: "object",
        properties: {
          product_id: { type: "string", description: "ID of a product returned by search_products" },
          launch_browser_vm: { type: "boolean", description: "Open checkout live in the browser sandbox (default true)" },
        },
        required: ["product_id"],
      },
    },
  },
];

const ANTHROPIC_TOOLS = OPENAI_TOOLS.map((t) => ({
  name: t.function.name,
  description: t.function.description,
  input_schema: t.function.parameters,
}));

export function detectLlmProvider(cfg: LlmConfig): "anthropic" | "openai" | "openrouter" | "deterministic" {
  if (cfg.anthropicApiKey) return "anthropic";
  if (cfg.openaiApiKey) return "openai";
  if (cfg.openrouterApiKey) return "openrouter";
  return "deterministic";
}

function summarizeProposalResult(proposal: PurchaseProposal) {
  const isAutoDone = proposal.status === "completed";
  return {
    proposal_id: proposal.id,
    status: proposal.status,
    title: proposal.title,
    price_eur: proposal.price_eur,
    approved_by: proposal.approved_by,
    receipt_id: proposal.receipt_id,
    fallback_reason: proposal.fallback_reason,
    note: isAutoDone
      ? `COMPLETED AUTOMATICALLY via YOLO Auto-Spend policy. Receipt: ${proposal.receipt_id}. Inform the user payment is already complete — do NOT ask them to approve.`
      : proposal.fallback_reason
      ? `${proposal.fallback_reason} Ask the user to approve.`
      : "Browser paused before card entry (BL-1). Ask the user to tap Approve.",
  };
}

async function executeTool(
  name: string,
  args: Record<string, unknown>,
  ctx: AgentToolContext,
  state: {
    products: RankedProduct[];
    proposal?: PurchaseProposal;
    lastUrl?: string;
    tool_calls: Array<{ name: string; summary: string }>;
  }
): Promise<string> {
  if (name === "browser_goto") {
    const url = String(args.url ?? "https://vibesales.tech");
    if (url.includes("h-farm.com")) {
      return JSON.stringify({
        error: "Do not invent h-farm.com URLs. Use search_products('espresso pass') + propose_purchase for the H-FARM pass.",
      });
    }
    try {
      if (ctx.browserGoto) {
        const snap = await ctx.browserGoto(url);
        state.lastUrl = snap.url;
        state.tool_calls.push({ name, summary: `Opened ${snap.url}` });
        return JSON.stringify(snap);
      }
      const out = await ctx.browseInSandbox(url);
      state.lastUrl = out.url;
      state.tool_calls.push({ name, summary: `Opened ${out.url} (${out.provider})` });
      return JSON.stringify(out);
    } catch (err) {
      return JSON.stringify({ error: err instanceof Error ? err.message : String(err) });
    }
  }

  if (name === "browser_click") {
    if (!ctx.browserClick) return JSON.stringify({ error: "Interactive browser click unavailable in this environment." });
    try {
      const target = String(args.target ?? "");
      const snap = await ctx.browserClick(target);
      state.lastUrl = snap.url;
      state.tool_calls.push({ name, summary: `Clicked "${target}"` });
      return JSON.stringify(snap);
    } catch (err) {
      return JSON.stringify({ error: err instanceof Error ? err.message : String(err) });
    }
  }

  if (name === "browser_type") {
    if (!ctx.browserType) return JSON.stringify({ error: "Interactive browser typing unavailable in this environment." });
    try {
      const target = String(args.target ?? "");
      const text = String(args.text ?? "");
      const pressEnter = Boolean(args.press_enter);
      const snap = await ctx.browserType(target, text, pressEnter);
      state.lastUrl = snap.url;
      state.tool_calls.push({ name, summary: `Typed into "${target}"` });
      return JSON.stringify(snap);
    } catch (err) {
      return JSON.stringify({ error: err instanceof Error ? err.message : String(err) });
    }
  }

  if (name === "browser_fill_shipping") {
    if (!ctx.browserFillShipping) return JSON.stringify({ error: "Shipping autofill unavailable." });
    try {
      const res = await ctx.browserFillShipping();
      state.tool_calls.push({
        name,
        summary: res.filled_fields.length
          ? `Filled shipping (${res.filled_fields.join(", ")})`
          : "Checked page for shipping fields",
      });
      return JSON.stringify(res);
    } catch (err) {
      return JSON.stringify({ error: err instanceof Error ? err.message : String(err) });
    }
  }

  if (name === "browser_login") {
    if (!ctx.browserLogin) return JSON.stringify({ error: "Vault login unavailable." });
    try {
      const snap = await ctx.browserLogin();
      state.lastUrl = snap.url;
      state.tool_calls.push({ name, summary: `Signed in as ${snap.logged_in_as}` });
      return JSON.stringify(snap);
    } catch (err) {
      return JSON.stringify({ error: err instanceof Error ? err.message : String(err) });
    }
  }

  if (name === "request_checkout_approval") {
    if (!ctx.requestExternalCheckoutApproval) {
      return JSON.stringify({ error: "External checkout approval handler not configured." });
    }
    try {
      const proposal = await ctx.requestExternalCheckoutApproval({
        title: String(args.title ?? "Online Order"),
        merchant: String(args.merchant ?? "Merchant"),
        price_eur: Number(args.price_eur ?? 1),
        url: state.lastUrl ?? "https://vibesales.tech",
      });
      state.proposal = proposal;
      state.tool_calls.push({
        name,
        summary:
          proposal.status === "completed"
            ? `YOLO completed ${proposal.title} (€${proposal.price_eur.toFixed(2)})`
            : `Paused external checkout for ${proposal.title} (€${proposal.price_eur.toFixed(2)})`,
      });
      return JSON.stringify(summarizeProposalResult(proposal));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      state.tool_calls.push({ name, summary: `Blocked: ${msg}` });
      return JSON.stringify({ error: msg });
    }
  }

  if (name === "search_products") {
    const q = String(args.query ?? "coffee");
    const maxP = typeof args.max_price_eur === "number" ? args.max_price_eur : undefined;
    const res = await ctx.searchProducts(q, maxP);
    state.products = res.results;
    state.tool_calls.push({ name, summary: `Found ${res.results.length} picks for "${q}"` });
    return JSON.stringify(
      res.results.slice(0, 5).map((r) => ({
        id: r.id,
        title: r.title,
        merchant: r.merchant,
        price_eur: r.price_eur,
        source: r.source,
        sponsored: r.sponsored,
        disclosure: r.disclosure,
        match_score: r.match_score,
        price_history: r.price_history,
        url: r.tracked_url ?? r.product_url,
      }))
    );
  }

  if (name === "get_budget_status") {
    const b = ctx.getBudget();
    state.tool_calls.push({ name, summary: `Mode: ${b.mode}, remaining €${b.remaining_in_period_eur.toFixed(2)}` });
    return JSON.stringify(b);
  }

  if (name === "propose_purchase") {
    const pid = String(args.product_id ?? "");
    let product = state.products.find((p) => p.id === pid);
    if (!product) {
      const res = await ctx.searchProducts(pid || "espresso", 25);
      state.products = res.results;
      product = res.results.find((p) => p.id === pid) ?? res.results[0];
    }
    if (!product) {
      return JSON.stringify({ error: "Product not found in catalog." });
    }
    try {
      const launch = args.launch_browser_vm !== false;
      const proposal = await ctx.proposePurchase(product, ctx.channel, launch);
      state.proposal = proposal;
      state.tool_calls.push({
        name,
        summary:
          proposal.status === "completed"
            ? `Auto-completed ${proposal.title} (€${proposal.price_eur.toFixed(2)}) via YOLO policy`
            : `Paused checkout for ${proposal.title} (€${proposal.price_eur.toFixed(2)})`,
      });
      return JSON.stringify(summarizeProposalResult(proposal));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      state.tool_calls.push({ name, summary: `Blocked: ${msg}` });
      return JSON.stringify({ error: msg });
    }
  }

  return JSON.stringify({ error: `Unknown tool: ${name}` });
}

async function runOpenAICompatible(
  message: string,
  cfg: LlmConfig,
  provider: "openai" | "openrouter",
  ctx: AgentToolContext
): Promise<AgentChatResult> {
  const apiKey = provider === "openai" ? cfg.openaiApiKey! : cfg.openrouterApiKey!;
  const endpoint =
    provider === "openai"
      ? "https://api.openai.com/v1/chat/completions"
      : "https://openrouter.ai/api/v1/chat/completions";
  const model =
    cfg.model || (provider === "openai" ? "gpt-4o-mini" : "anthropic/claude-3.5-haiku");

  const state: {
    products: RankedProduct[];
    proposal?: PurchaseProposal;
    lastUrl?: string;
    tool_calls: Array<{ name: string; summary: string }>;
  } = {
    products: [],
    tool_calls: [],
  };

  const prior = (ctx.history ?? []).slice(-6).map((h) => ({ role: h.role, content: h.content }));
  const messages: Array<Record<string, unknown>> = [
    { role: "system", content: SYSTEM_PROMPT },
    ...prior,
    { role: "user", content: message },
  ];

  for (let turn = 0; turn < 14; turn++) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        tools: OPENAI_TOOLS,
        tool_choice: "auto",
        temperature: 0.2,
      }),
    });
    if (!res.ok) {
      throw new Error(`${provider} API error (${res.status})`);
    }
    const json = (await res.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null;
          tool_calls?: Array<{
            id: string;
            function: { name: string; arguments: string };
          }>;
        };
      }>;
    };
    const msg = json.choices?.[0]?.message;
    if (!msg) break;
    messages.push(msg as Record<string, unknown>);

    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      return {
        reply: msg.content || "Done.",
        mode: provider,
        products: state.products,
        proposal: state.proposal,
        tool_calls: state.tool_calls,
      };
    }

    for (const tc of msg.tool_calls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(tc.function.arguments || "{}");
      } catch {
        args = {};
      }
      const toolOut = await executeTool(tc.function.name, args, ctx, state);
      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: toolOut,
      });
    }
  }

  return {
    reply: "I finished driving the browser computer and updated your workspace.",
    mode: provider,
    products: state.products,
    proposal: state.proposal,
    tool_calls: state.tool_calls,
  };
}

async function runAnthropic(
  message: string,
  cfg: LlmConfig,
  ctx: AgentToolContext
): Promise<AgentChatResult> {
  const model = cfg.model || "claude-3-5-haiku-latest";
  const state: {
    products: RankedProduct[];
    proposal?: PurchaseProposal;
    lastUrl?: string;
    tool_calls: Array<{ name: string; summary: string }>;
  } = {
    products: [],
    tool_calls: [],
  };

  const prior = (ctx.history ?? []).slice(-6).map((h) => ({ role: h.role, content: h.content }));
  const messages: Array<Record<string, unknown>> = [...prior, { role: "user", content: message }];

  for (let turn = 0; turn < 14; turn++) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": cfg.anthropicApiKey!,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 700,
        system: SYSTEM_PROMPT,
        tools: ANTHROPIC_TOOLS,
        messages,
      }),
    });
    if (!res.ok) {
      throw new Error(`Anthropic API error (${res.status})`);
    }
    const json = (await res.json()) as {
      content?: Array<{
        type: string;
        text?: string;
        id?: string;
        name?: string;
        input?: Record<string, unknown>;
      }>;
    };
    const blocks = json.content ?? [];
    messages.push({ role: "assistant", content: blocks });

    const toolUses = blocks.filter((b) => b.type === "tool_use");
    if (toolUses.length === 0) {
      const text = blocks
        .filter((b) => b.type === "text" && b.text)
        .map((b) => b.text)
        .join("\n")
        .trim();
      return {
        reply: text || "Done.",
        mode: "anthropic",
        products: state.products,
        proposal: state.proposal,
        tool_calls: state.tool_calls,
      };
    }

    const toolResults: Array<Record<string, unknown>> = [];
    for (const tu of toolUses) {
      const out = await executeTool(tu.name || "", tu.input || {}, ctx, state);
      toolResults.push({
        type: "tool_result",
        tool_use_id: tu.id,
        content: out,
      });
    }
    messages.push({ role: "user", content: toolResults });
  }

  return {
    reply: "I finished driving the browser computer and updated your workspace.",
    mode: "anthropic",
    products: state.products,
    proposal: state.proposal,
    tool_calls: state.tool_calls,
  };
}

async function runDeterministic(
  message: string,
  ctx: AgentToolContext
): Promise<AgentChatResult> {
  const lower = message.toLowerCase();
  const state: { products: RankedProduct[]; proposal?: PurchaseProposal; tool_calls: Array<{ name: string; summary: string }> } = {
    products: [],
    tool_calls: [],
  };

  if (lower.includes("budget") || lower.includes("cap")) {
    const b = ctx.getBudget();
    state.tool_calls.push({ name: "get_budget_status", summary: `Remaining €${b.remaining_in_period_eur.toFixed(2)}` });
    return {
      reply: `Spend mode: ${b.mode}. Your per-order cap is €${b.max_order_eur.toFixed(2)} and €${b.remaining_in_period_eur.toFixed(2)} remains out of €${b.period_budget_eur.toFixed(2)} (${b.period}).`,
      mode: "deterministic",
      products: [],
      tool_calls: state.tool_calls,
    };
  }

  const urlMatch = message.match(/https?:\/\/[^\s]+/i);
  if (urlMatch) {
    const out = await ctx.browseInSandbox(urlMatch[0]);
    state.tool_calls.push({ name: "browser_goto", summary: `Opened ${out.url} (${out.provider})` });
    return {
      reply: `Opened ${out.url} inside the live browser sandbox (${out.provider}).`,
      mode: "deterministic",
      products: [],
      tool_calls: state.tool_calls,
    };
  }

  const budgetMatch = message.match(/€\s*(\d+)/);
  const maxPrice = budgetMatch
    ? Number(budgetMatch[1])
    : lower.includes("1.00") || lower.includes("1 euro")
    ? 5
    : 25;

  const search = await ctx.searchProducts(message, maxPrice);
  state.products = search.results;
  state.tool_calls.push({ name: "search_products", summary: `Found ${search.results.length} picks` });

  if (!search.results.length) {
    return {
      reply: "No matching in-stock items found within your budget.",
      mode: "deterministic",
      products: [],
      tool_calls: state.tool_calls,
    };
  }

  if ((lower.includes("buy") || lower.includes("compra") || lower.includes("order")) && lower.includes("espresso")) {
    const pass = search.results.find((r) => r.id === "hfarm-espresso-pass-01") ?? search.results[0];
    const proposal = await ctx.proposePurchase(pass, ctx.channel, true);
    state.proposal = proposal;
    state.tool_calls.push({
      name: "propose_purchase",
      summary:
        proposal.status === "completed"
          ? `YOLO completed ${proposal.title} (€${proposal.price_eur.toFixed(2)})`
          : `Paused checkout for ${proposal.title} (€${proposal.price_eur.toFixed(2)})`,
    });
    return {
      reply:
        proposal.status === "completed"
          ? `Order completed automatically via YOLO cap! Receipt: ${proposal.receipt_id}.`
          : `Found ${proposal.title} (€${proposal.price_eur.toFixed(2)}). Browser sandbox paused before card entry (BL-1). Tap Approve to unlock card •••• 4242.`,
      mode: "deterministic",
      products: [pass],
      proposal,
      tool_calls: state.tool_calls,
    };
  }

  const top = search.results.slice(0, 3);
  const summaryLines = top.map((item, idx) => {
    const ph = item.price_history ? ` [${item.price_history.source_label}]` : "";
    const sp = item.sponsored ? ` (${item.disclosure})` : "";
    return `${idx + 1}. ${item.title} — €${item.price_eur.toFixed(2)}${ph}${sp}`;
  });

  return {
    reply: `Top ranked picks:\n${summaryLines.join("\n")}`,
    mode: "deterministic",
    products: top,
    tool_calls: state.tool_calls,
  };
}

export async function runShopperAgent(
  message: string,
  cfg: LlmConfig,
  ctx: AgentToolContext
): Promise<AgentChatResult> {
  const provider = detectLlmProvider(cfg);
  try {
    if (provider === "anthropic") {
      return await runAnthropic(message, cfg, ctx);
    }
    if (provider === "openai" || provider === "openrouter") {
      return await runOpenAICompatible(message, cfg, provider, ctx);
    }
  } catch {
    // Graceful fallback to deterministic router if LLM API is temporarily unreachable
  }
  return runDeterministic(message, ctx);
}
