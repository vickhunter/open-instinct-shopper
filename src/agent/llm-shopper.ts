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

export interface AgentToolContext {
  channel: Channel;
  searchProducts: (query: string, maxPriceEur?: number) => Promise<SearchResponse>;
  getBudget: () => BudgetStatus;
  browseInSandbox: (url: string) => Promise<{ url: string; title: string; provider: string }>;
  proposePurchase: (
    product: RankedProduct,
    channel: Channel,
    launchBrowserVm: boolean
  ) => Promise<PurchaseProposal>;
}

export interface AgentChatResult {
  reply: string;
  mode: "anthropic" | "openai" | "openrouter" | "deterministic";
  products: RankedProduct[];
  proposal?: PurchaseProposal;
  tool_calls: Array<{ name: string; summary: string }>;
}

const SYSTEM_PROMPT = `You are Open Instinct, a helpful, concise personal shopping agent running on your own isolated browser sandbox.
Follow these strict rules (BL-1 through BL-6):
1. ALWAYS call search_products FIRST before recommending or buying any item. NEVER invent or guess URLs (such as https://h-farm.com/...).
2. BUYING FLOW (CRITICAL): Whenever the user asks to buy, order, purchase, or checkout an item (for example "Buy me the €1.00 H-FARM Espresso Pass"), you MUST:
   - Step A: Call search_products to find the real product_id in the catalog.
   - Step B: Call propose_purchase(product_id, launch_browser_vm: true) in the same conversation. That tool opens the real checkout page in the live browser sandbox, fills buyer details, and pauses right before card entry (BL-1).
   - NEVER call browse_url_in_sandbox for a purchase request. Only call browse_url_in_sandbox when the user explicitly asks to browse/visit a website URL (e.g. vibesales.tech or allbirds.com).
3. BL-1 (Human-in-the-Loop): NEVER claim a payment is complete on your own. After calling propose_purchase, tell the user the live browser is paused before card entry and ask them to click "Approve & Pay".
4. BL-2 (Hard Spend Caps): Respect the user's per-order and daily budget caps.
5. BL-3 (Sponsored Disclosure): Whenever recommending a sponsored Allagio offer, explicitly state it is sponsored.
6. Price Intelligence: Mention the 90-day historical price verdict (Good deal / Fair / Overpriced vs CamelCamelCamel) when present.
7. Be concise and reply in the same language the user wrote in (Italian or English).`;

const OPENAI_TOOLS = [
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
      description: "Check the user's per-order cap, daily budget, and remaining budget today.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "browse_url_in_sandbox",
      description: "Open a store or product URL live inside the isolated agent browser sandbox.",
      parameters: {
        type: "object",
        properties: {
          url: { type: "string", description: "Full https:// URL or /store/espresso-pass" },
        },
        required: ["url"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_purchase",
      description:
        "Create a pending human-approval purchase proposal and open checkout in the live browser sandbox (pauses before card entry per BL-1).",
      parameters: {
        type: "object",
        properties: {
          product_id: {
            type: "string",
            description: "ID of a product returned by search_products",
          },
          launch_browser_vm: {
            type: "boolean",
            description: "Whether to open checkout live in the browser sandbox (default true)",
          },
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

async function executeTool(
  name: string,
  args: Record<string, unknown>,
  ctx: AgentToolContext,
  state: { products: RankedProduct[]; proposal?: PurchaseProposal; tool_calls: Array<{ name: string; summary: string }> }
): Promise<string> {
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
    state.tool_calls.push({ name, summary: `Remaining €${b.remaining_today_eur.toFixed(2)}` });
    return JSON.stringify(b);
  }

  if (name === "browse_url_in_sandbox") {
    const url = String(args.url ?? "https://vibesales.tech");
    if (url.includes("h-farm.com")) {
      return JSON.stringify({
        error:
          "Do not invent h-farm.com URLs. Call search_products(query='espresso pass') and then propose_purchase(product_id='hfarm-espresso-pass-01', launch_browser_vm=true).",
      });
    }
    const out = await ctx.browseInSandbox(url);
    state.tool_calls.push({ name, summary: `Opened ${out.url} (${out.provider})` });
    return JSON.stringify(out);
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
      const isAutoDone = proposal.status === "completed";
      state.tool_calls.push({
        name,
        summary: isAutoDone
          ? `Auto-completed ${proposal.title} (€${proposal.price_eur.toFixed(2)}) via YOLO policy`
          : `Paused checkout for ${proposal.title} (€${proposal.price_eur.toFixed(2)})`,
      });
      return JSON.stringify({
        proposal_id: proposal.id,
        status: proposal.status,
        title: proposal.title,
        price_eur: proposal.price_eur,
        approved_by: proposal.approved_by,
        receipt_id: proposal.receipt_id,
        fallback_reason: proposal.fallback_reason,
        note: isAutoDone
          ? `YOLO autonomous spend cap allowed this order. Payment completed automatically (Receipt: ${proposal.receipt_id}).`
          : proposal.fallback_reason
          ? `${proposal.fallback_reason} Ask the user to click Approve & Pay.`
          : "Browser sandbox paused before card entry (BL-1). Ask the user to click Approve & Pay.",
      });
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

  const state: { products: RankedProduct[]; proposal?: PurchaseProposal; tool_calls: Array<{ name: string; summary: string }> } = {
    products: [],
    tool_calls: [],
  };

  const messages: Array<Record<string, unknown>> = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: message },
  ];

  for (let turn = 0; turn < 4; turn++) {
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
    reply: "I checked the catalog and prepared your options.",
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
  const state: { products: RankedProduct[]; proposal?: PurchaseProposal; tool_calls: Array<{ name: string; summary: string }> } = {
    products: [],
    tool_calls: [],
  };

  const messages: Array<Record<string, unknown>> = [{ role: "user", content: message }];

  for (let turn = 0; turn < 4; turn++) {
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
    reply: "I checked the catalog and prepared your options.",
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
    state.tool_calls.push({ name: "get_budget_status", summary: `Remaining €${b.remaining_today_eur.toFixed(2)}` });
    return {
      reply: `Your per-order cap is €${b.max_order_eur.toFixed(2)} and you have €${b.remaining_today_eur.toFixed(2)} remaining out of €${b.daily_budget_eur.toFixed(2)} today.`,
      mode: "deterministic",
      products: [],
      tool_calls: state.tool_calls,
    };
  }

  if (lower.includes("allbirds") && lower.includes("browse")) {
    const out = await ctx.browseInSandbox("https://www.allbirds.com");
    state.tool_calls.push({ name: "browse_url_in_sandbox", summary: `Opened ${out.url} (${out.provider})` });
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
      summary: `Paused checkout for ${proposal.title} (€${proposal.price_eur.toFixed(2)})`,
    });
    return {
      reply: `Found ${proposal.title} (€${proposal.price_eur.toFixed(2)}). Browser sandbox paused before card entry (BL-1). Click Approve to unlock card •••• 4242.`,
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
