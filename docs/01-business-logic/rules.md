# Business Logic — Source of Truth

> **Layer 1 (Pure Behavior).** This document describes **what the system guarantees**, completely independent of UI layout, colors, frameworks, databases, or hosting. Every Pull Request and AI agent MUST comply with these rules.

---

## BL-1: Human-in-the-Loop Purchase Approval
- The personal shopper **must never** execute a payment or charge a card autonomously.
- Every purchase must pass through two explicit states:
  1. `pending_approval` — created when a buyer (or agent) proposes an item.
  2. `approved` → `completed` (or `rejected` / `expired`) — only after an explicit human approval action carrying the matching `proposal_id` and `approval_token`.
- Re-approving an already `completed` or `rejected` proposal must be idempotent and must not create a second charge.

## BL-2: Hard Spend-Cap Enforcement
- Every purchase proposal is validated against two limits:
  - `max_order_eur` (default: `25.00 EUR`) — maximum allowed price for a single order.
  - `daily_budget_eur` (default: `50.00 EUR`) — maximum cumulative approved spend in the current UTC day.
- If an item's total exceeds `max_order_eur` or `remaining_daily_budget_eur`, the system **must reject** proposal creation with a structured `BUDGET_EXCEEDED` error and explain the remaining budget.
- Budget checks must run both at **proposal creation** and again at **approval time** (to prevent race conditions).

## BL-3: Mandatory Sponsored Disclosure (FTC / EU Compliance)
- Any recommendation sourced from an affiliate or sponsored network (such as Allagio) **must** carry:
  - `sponsored: true`
  - `disclosure`: a non-empty human-readable label (e.g., `"Sponsored · Allagio — tracked affiliate link"`).
- Organic results from merchant catalogs (e.g., Shopify stores) must carry `sponsored: false`.
- Sponsored results must never disguise themselves as organic results and must never outrank a better-matching organic item solely because they are sponsored.

## BL-4: Transparent, Deterministic Ranking
- Every recommended item must include:
  - `match_score` (integer `0–100`)
  - `reason` (short plain-language explanation of why it matched query, price, and availability)
  - `source` (`shopify_ucp_mcp`, `shopify_storefront`, `allagio_mcp`, `allagio_sample`, or `offline_fallback`).
- Unavailable (out-of-stock) items must be excluded from top recommendations unless explicitly requested.
- Items exceeding the user's requested query budget must be penalized or filtered out when a query budget is specified.

## BL-5: Graceful Live-to-Offline Fallback
- The shopper queries live external commerce endpoints first (Shopify `/api/ucp/mcp`, Allagio `/v1/mcp`).
- If an external endpoint is unreachable, times out, or returns zero public items (e.g., unseeded feed), the system must fall back cleanly to curated sample data and **truthfully report** the actual data source (`offline_fallback` or `allagio_sample`).
- The system must never fabricate a `live` label for fallback data.

## BL-6: Multi-Channel Parity
- Web UI, Slack, Telegram, and the MCP server (`/mcp`) are **thin adapters** over the exact same domain rules (`BL-1` through `BL-5`).
- No channel may bypass spend caps, approval tokens, or sponsored disclosures.
