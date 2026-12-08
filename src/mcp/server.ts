import type { ProposalService, PaymentExecutor } from "../domain/proposals.js";
import type { SearchRequest, SearchResponse } from "../domain/types.js";

export interface McpDeps {
  search: (req: SearchRequest) => Promise<SearchResponse>;
  proposals: ProposalService;
  paymentExecutor: PaymentExecutor;
}

const MCP_TOOLS = [
  {
    name: "shop_search",
    description:
      "Search products across Shopify UCP MCP stores and Allagio sponsored offers with deterministic ranking and transparent disclosures.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What to shop for (e.g. 'espresso coffee')" },
        max_price_eur: { type: "number", description: "Optional max budget in EUR" },
        include_sponsored: { type: "boolean", default: true },
        offline_only: { type: "boolean", default: false },
      },
      required: ["query"],
    },
  },
  {
    name: "propose_purchase",
    description:
      "Create a pending human-in-the-loop purchase proposal (BL-1, BL-2). Never charges without explicit approval.",
    inputSchema: {
      type: "object",
      properties: {
        product_id: { type: "string" },
        title: { type: "string" },
        merchant: { type: "string" },
        price_eur: { type: "number" },
        product_url: { type: "string" },
        sponsored: { type: "boolean", default: false },
        disclosure: { type: "string" },
      },
      required: ["product_id", "title", "merchant", "price_eur"],
    },
  },
  {
    name: "approve_purchase",
    description:
      "Approve a pending purchase proposal using its approval_token to trigger Stripe Checkout or sandbox receipt (BL-1).",
    inputSchema: {
      type: "object",
      properties: {
        proposal_id: { type: "string" },
        approval_token: { type: "string" },
        approved_by: { type: "string", default: "mcp-human" },
      },
      required: ["proposal_id", "approval_token"],
    },
  },
  {
    name: "get_budget_status",
    description: "Check per-order cap, daily budget, and remaining spend for today (BL-2).",
    inputSchema: { type: "object", properties: {} },
  },
];

export async function handleMcpRpc(
  body: { jsonrpc?: string; id?: unknown; method?: string; params?: Record<string, unknown> },
  deps: McpDeps
): Promise<Record<string, unknown>> {
  const id = body.id ?? null;

  if (body.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        serverInfo: { name: "open-instinct-shopper", version: "1.0.0" },
        capabilities: { tools: {} },
      },
    };
  }

  if (body.method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
  }

  if (body.method === "tools/call") {
    const params = body.params ?? {};
    const name = String(params.name ?? "");
    const args = (params.arguments ?? {}) as Record<string, unknown>;

    try {
      let data: unknown;
      if (name === "shop_search") {
        data = await deps.search({
          query: String(args.query ?? ""),
          max_price_eur:
            typeof args.max_price_eur === "number" ? args.max_price_eur : undefined,
          include_sponsored: args.include_sponsored !== false,
          offline_only: Boolean(args.offline_only),
        });
      } else if (name === "propose_purchase") {
        data = deps.proposals.createProposal({
          product_id: String(args.product_id ?? ""),
          title: String(args.title ?? ""),
          merchant: String(args.merchant ?? ""),
          price_eur: Number(args.price_eur),
          product_url: typeof args.product_url === "string" ? args.product_url : undefined,
          sponsored: Boolean(args.sponsored),
          disclosure: typeof args.disclosure === "string" ? args.disclosure : undefined,
          channel: "mcp",
        });
      } else if (name === "approve_purchase") {
        data = await deps.proposals.approveProposal(
          String(args.proposal_id ?? ""),
          String(args.approval_token ?? ""),
          String(args.approved_by ?? "mcp-human"),
          deps.paymentExecutor
        );
      } else if (name === "get_budget_status") {
        data = deps.proposals.getBudgetStatus();
      } else {
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Unknown tool: ${name}` },
        };
      }

      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          isError: false,
        },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: err instanceof Error ? err.message : String(err),
            },
          ],
          isError: true,
        },
      };
    }
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Unsupported method: ${String(body.method)}` },
  };
}
