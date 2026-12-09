# Business Logic — Source of Truth

> **Layer 1 (Pure Behavior).** This document describes **what the system guarantees**, completely independent of UI layout, colors, frameworks, databases, or hosting. Every Pull Request and AI agent MUST comply with these rules.

---

## BL-1: Policy-Gated Purchase Approval (Safe Harness vs Autonomous YOLO Mode)
- The Vault supports two explicit spend modes configured **only by the human** (via Vault UI or environment config):
  1. **`approval_required` (Default — Safe Harness):** The agent must never execute a payment autonomously. Every purchase pauses at `pending_approval` and transitions to `completed` only after an explicit human approval carrying the matching `proposal_id` and `approval_token`.
  2. **`autonomous_cap` (Opt-in — YOLO Auto-Spend):** Within the human's configured `max_order_eur` and rolling `period_budget_eur` (`day` / `week` / `month`), the agent may automatically unlock the Vault and complete checkout (`approved_by: "autonomous_policy"`).
  3. **Automatic Fallback When Over Autonomous Cap:** If a purchase exceeds the remaining `period_budget_eur` (or `max_order_eur` in YOLO mode while still valid for manual override), the agent **must not auto-charge**; instead, it falls back to `pending_approval` with a `fallback_reason` explaining why manual human approval is required.
- **Security Invariant:** Neither the LLM agent nor `/mcp` external agents may switch the Vault into `autonomous_cap` mode or raise spend limits.
- Re-approving an already `completed` or `rejected` proposal must be idempotent and must not create a second charge.

## BL-2: Hard Spend-Cap Enforcement (Per-Order & Rolling Day / Week / Month)
- Every purchase proposal is validated against:
  - `max_order_eur` (default: `25.00 EUR`) — maximum allowed price for a single order.
  - `period_budget_eur` (default: `50.00 EUR`) over a configurable rolling window `period`: `"day"` (24h / UTC day), `"week"` (7 days), or `"month"` (30 days).
- In `approval_required` mode, if an item exceeds `max_order_eur` or remaining period budget, the system **must reject** proposal creation with a structured `BUDGET_EXCEEDED` error.
- In `autonomous_cap` mode, orders within both caps auto-execute; orders exceeding the autonomous cap **fall back to `pending_approval`** for explicit human review (while still recording the over-cap reason).
- Budget checks must run both at **proposal creation** and again at **approval/execution time** (to prevent race conditions).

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
