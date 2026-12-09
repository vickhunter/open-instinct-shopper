# Functional & Non-Functional Requirements

> **Layer 2 (Specification).** Structured following Ian Sommerville (*Software Engineering*) and Spec-Driven Development (`specdriven.ai`).

## 1. Problem Statement ("Start with Why")
AI agents are rapidly moving from answering questions to taking real-world actions (shopping, booking, paying). Closed personal assistants lock users into one vendor and one black-box workflow.

**Open Instinct Shopper** is a minimal, open-source personal shopping agent that anyone can fork, deploy in two commands, connect to Slack/Telegram/MCP, and extend with Devin — while proving that **requirements-first engineering** prevents AI-built software from breaking.

## 2. Use Case Diagram

```mermaid
flowchart LR
    Buyer((Buyer))
    Agent((External AI Agent))
    Shopify[(Shopify UCP MCP)]
    Allagio[(Allagio MCP)]
    Stripe[(Stripe Checkout)]

    subgraph System["Open Instinct Shopper"]
        UC1[Search & Compare Products]
        UC2[Receive Sponsored Offer]
        UC3[Propose Purchase]
        UC4[Approve / Reject Purchase]
        UC5[Check Spend Cap & History]
    end

    Buyer -->|Web / Slack / Telegram| UC1
    Buyer -->|Web / Slack / Telegram| UC3
    Buyer -->|Web / Slack / Telegram| UC4
    Buyer -->|Web / Slack / Telegram| UC5
    Agent -->|POST /mcp| UC1
    Agent -->|POST /mcp| UC3
    UC1 --> Shopify
    UC2 --> Allagio
    UC1 --> UC2
    UC4 --> Stripe
```

## 3. Functional Requirements

| ID | Requirement | Linked Rule |
|----|-------------|-------------|
| **FR-1** | Search products across configured Shopify stores via UCP MCP (`/api/ucp/mcp`) with live storefront and offline fallbacks. | BL-4, BL-5 |
| **FR-2** | Fetch relevant sponsored offers from Allagio (`/v1/mcp` `browse_offers`) and render mandatory disclosure labels. | BL-3, BL-5 |
| **FR-3** | Rank results deterministically by query relevance, budget fit, and availability, returning a human-readable explanation for every pick. | BL-4 |
| **FR-4** | Create a pending purchase proposal with an expiry and single-use approval token, enforcing `max_order_eur` and `daily_budget_eur`. | BL-1, BL-2 |
| **FR-5** | Approve or reject a proposal via Web UI, Slack interactive button, Telegram command/button, or MCP tool (which strictly requires the out-of-band human-issued `approval_token` so external agents cannot self-approve). Approval executes in the live sandbox Browser-VM vault (or creates a Stripe Checkout session when `STRIPE_SECRET_KEY` is configured). | BL-1, BL-2, BL-6 |
| **FR-6** | Expose a Slack webhook (`/api/webhooks/slack`) supporting `/shop <query>`, mentions, and Block Kit approval buttons. | BL-6 |
| **FR-7** | Expose a Telegram webhook (`/api/webhooks/telegram`) supporting `/shop <query>`, `/budget`, and inline keyboard approval buttons. | BL-6 |
| **FR-8** | Expose an MCP JSON-RPC server (`POST /mcp`) so external agents (Devin, Claude, etc.) can invoke `shop_search`, `propose_purchase`, `get_budget_status`, and human-token-gated `approve_purchase`. | BL-1, BL-6 |
| **FR-9** | Provide human-only Spend Policy controls (`GET/POST /api/policy` + Vault UI) to switch between `approval_required` and `autonomous_cap` (YOLO) and configure a rolling `day`, `week`, or `month` spend limit. | BL-1, BL-2 |
| **FR-10** | Record an explicit audit trail (`approved_by: "human:..."` vs `"autonomous_policy"`, plus `fallback_reason` when YOLO falls back to manual approval). | BL-1, BL-2 |

## 4. Non-Functional Requirements

| ID | Requirement | Target |
|----|-------------|--------|
| **NFR-1** | **Zero-secret local startup**: App must boot and run end-to-end without any API keys (using live public catalogs + sandbox payment mode). | `2 commands` |
| **NFR-2** | **Portable deployment**: Same TypeScript codebase runs locally (Node/Bun), on Cloudflare Workers, and on Vercel. | Single Hono app |
| **NFR-3** | **Resilience**: External store timeouts capped at `4s` so the shopper always responds even on flaky event Wi-Fi. | `< 5s` p95 |
| **NFR-4** | **Traceability**: Every business logic rule (`BL-1`..`BL-6`) has at least one dedicated automated test. | 100% rule coverage |
