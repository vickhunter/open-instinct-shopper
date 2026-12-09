export type ProductSource =
  | "shopify_ucp_mcp"
  | "shopify_storefront"
  | "allagio_mcp"
  | "allagio_sample"
  | "offline_fallback";

export type Channel = "web" | "slack" | "telegram" | "mcp";

export interface PriceHistorySignal {
  avg_90d_eur: number;
  lowest_eur: number;
  delta_pct: number;
  verdict: "good_deal" | "fair" | "overpriced";
  tracker_url: string;
  source_label: string;
}

export interface RawProduct {
  id: string;
  title: string;
  merchant: string;
  price_eur: number;
  currency: string;
  in_stock: boolean;
  product_url: string;
  image_url?: string;
  category?: string;
  description?: string;
  source: ProductSource;
  sponsored: boolean;
  disclosure?: string;
  tracked_url?: string;
  price_history?: PriceHistorySignal;
}

export interface RankedProduct extends RawProduct {
  match_score: number;
  reason: string;
  within_budget: boolean;
}

export interface SearchRequest {
  query: string;
  max_price_eur?: number;
  include_sponsored?: boolean;
  offline_only?: boolean;
}

export interface SearchResponse {
  query: string;
  max_price_eur?: number;
  results: RankedProduct[];
  sources_used: ProductSource[];
  generated_at: string;
}

export type ProposalStatus =
  | "pending_approval"
  | "approved"
  | "completed"
  | "rejected";

export type SpendMode = "approval_required" | "autonomous_cap";
export type BudgetPeriod = "day" | "week" | "month";

export interface PurchaseProposal {
  id: string;
  approval_token: string;
  product_id: string;
  title: string;
  merchant: string;
  price_eur: number;
  currency: string;
  product_url?: string;
  sponsored: boolean;
  disclosure?: string;
  channel: Channel;
  status: ProposalStatus;
  created_at: string;
  decided_at?: string;
  approved_by?: string;
  fallback_reason?: string;
  payment_mode?: "stripe_live" | "stripe_test" | "sandbox_demo" | "merchant_checkout";
  checkout_url?: string;
  receipt_id?: string;
}

export interface BudgetConfig {
  max_order_eur: number;
  daily_budget_eur: number;
  mode?: SpendMode;
  period?: BudgetPeriod;
  period_budget_eur?: number;
}

export interface SpendPolicy {
  mode: SpendMode;
  period: BudgetPeriod;
  max_order_eur: number;
  period_budget_eur: number;
}

export interface BudgetStatus extends BudgetConfig {
  mode: SpendMode;
  period: BudgetPeriod;
  period_budget_eur: number;
  spent_in_period_eur: number;
  remaining_in_period_eur: number;
  spent_today_eur: number;
  remaining_today_eur: number;
  pending_count: number;
  completed_count: number;
}

export class DomainError extends Error {
  constructor(
    public readonly code:
      | "BUDGET_EXCEEDED"
      | "INVALID_TOKEN"
      | "NOT_FOUND"
      | "DISCLOSURE_REQUIRED"
      | "INVALID_INPUT"
      | "CHECKOUT_FAILED",
    message: string,
    public readonly statusCode: number = 422,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "DomainError";
  }
}
