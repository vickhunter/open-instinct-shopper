# Functional & Non-Functional Requirements

## 1. Overview
**Open Instinct Shopper** is a demo for an open-source personal shopping agent that anyone can fork, run locally, deploy to Railway, and connect to Web, Telegram, Slack, and MCP.

## 2. Use Case Diagram

```mermaid
flowchart LR
    Buyer((Buyer))
    Agent((External AI Agent))
    Shopify[(Shopify UCP MCP)]
    Allagio[(Allagio MCP)]
    Merchant[(External Merchant / Stripe)]

    subgraph System["Open Instinct Shopper"]
        UC1[Search & Compare Products]
        UC2[Browse Real Sites in Browser VM]
        UC3[Propose Purchase]
        UC4[Approve / Reject Purchase]
        UC5[View Receipt & Spend Policy]
    end

    Buyer -->|Web / Slack / Telegram| UC1
    Buyer -->|Web / Slack / Telegram| UC2
    Buyer -->|Web / Slack / Telegram| UC3
    Buyer -->|Web / Slack / Telegram| UC4
    Buyer -->|Web / Slack / Telegram| UC5
    Agent -->|POST /mcp| UC1
    Agent -->|POST /mcp| UC3
    UC1 --> Shopify
    UC1 --> Allagio
    UC2 --> Merchant
    UC4 --> Merchant
```

## 3. Functional Requirements

| ID | Requirement | Linked Rule |
|----|-------------|-------------|
| **FR-1** | Search products across configured Shopify stores via UCP MCP (`/api/ucp/mcp`) with live storefront and offline fallbacks. | BL-4, BL-5 |
| **FR-2** | Fetch relevant sponsored offers from Allagio (`/v1/mcp` `browse_offers`) and render mandatory disclosure labels. | BL-3, BL-5 |
| **FR-3** | Rank results deterministically by query relevance, budget fit, and availability, returning a human-readable explanation for every pick. | BL-4 |
| **FR-4** | Create a pending purchase proposal with an expiry and single-use approval token, enforcing `max_order_eur` and `period_budget_eur`. | BL-1, BL-2 |
| **FR-5** | Approve or reject a proposal via Web UI, Mobile Approval Sheet (`/approve/:id`), Slack button, Telegram button/text, or MCP tool (requiring the human-issued `approval_token`). | BL-1, BL-2, BL-6 |
| **FR-6** | Expose a Slack webhook (`/api/webhooks/slack`) supporting `/shop <query>`, mentions, and Block Kit approval buttons. | BL-6 |
| **FR-7** | Expose a Telegram webhook (`/api/webhooks/telegram`) supporting natural-language shopping, `/shop`, `/budget`, inline approval buttons, and direct text approval. | BL-6 |
| **FR-8** | Expose an MCP JSON-RPC server (`POST /mcp`) for `shop_search`, `propose_purchase`, `get_budget_status`, and token-gated `approve_purchase`. | BL-1, BL-6 |
| **FR-9** | Provide human-only Spend Policy controls (`GET/POST /api/policy` + Vault UI) to switch between `approval_required` and `autonomous_cap` (YOLO) and configure a rolling `day`, `week`, or `month` spend limit. | BL-1, BL-2 |
| **FR-10** | Record an explicit audit trail (`approved_by: "human:..."` vs `"autonomous_policy"`, plus `fallback_reason` when YOLO falls back to manual approval). | BL-1, BL-2 |
| **FR-11** | Provide interactive browser-use tools (`browser_goto`, `browser_click`, `browser_type`, `browser_fill_shipping`, `browser_login`, `request_checkout_approval`) backed by a Vault holding card, shipping, and per-domain login credentials server-side. | BL-1, BL-6 |
| **FR-12** | Render a viewable receipt page (`GET /receipt/:id`) and send structured receipt details + confirmation screenshot (when captured) upon completion in Telegram. | BL-1, BL-6 |

## 4. Non-Functional Requirements

| ID | Requirement | Target |
|----|-------------|--------|
| **NFR-1** | **Zero-secret local startup**: App boots and runs end-to-end without any API keys using the sandbox storefront and catalog fallback. | `npm install && npm run dev` |
| **NFR-2** | **Container & edge deployment**: Runs on Railway via `Dockerfile` (with Playwright Chromium) and supports Cloudflare Workers (`src/worker.ts`) for the lightweight API. | Single Hono app |
| **NFR-3** | **Resilience**: External store timeouts capped at `4s` so searches fall back cleanly when an upstream store is unreachable. | `< 5s` p95 |
| **NFR-4** | **Traceability**: Every business logic rule (`BL-1`–`BL-6`) has automated test coverage in `tests/business-logic.test.ts`. | 100% rule coverage |
