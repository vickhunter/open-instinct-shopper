# System Architecture

> **Layer 4 (Technical Decisions & Stack).** Deliberately separated from `docs/01-business-logic/rules.md` so the tech stack can change without rewriting business rules.

## Stack
- **Runtime / Framework**: [Hono](https://hono.dev) + TypeScript — identical Web-Standard `fetch` handler runs on:
  - Local dev (Node 20+ / Bun)
  - **Cloudflare Workers** (`wrangler deploy`)
  - **Vercel** (`vercel deploy`)
- **Spec-First API**: `docs/05-api/openapi.yaml` defines every HTTP endpoint.
- **Zero-Dependency Core**: Domain logic (`src/domain/`) uses pure TypeScript with zero framework imports, making unit tests fast and deterministic.

## Directory Layout
```text
open-instinct-shopper/
├── docs/
│   ├── 01-business-logic/rules.md     # Pure behavior (source of truth)
│   ├── 02-requirements/functional.md  # FR/NFR + Mermaid use case diagram
│   ├── 03-design-canvas/              # Throwaway canvas learnings
│   ├── 04-architecture/system.md      # This file
│   └── 05-api/openapi.yaml            # OpenAPI 3.1 contract
├── .devin/skills/
│   └── business-logic-drift-check/    # Devin Review / Bot skill for PRs
├── AGENTS.md                          # Agent guardrails & patterns
├── BACKLOG.md                         # 1-2 min live demo tweaks for Devin Bot
├── src/
│   ├── domain/                        # Pure business logic (ranking, budget, proposals)
│   ├── connectors/                    # Shopify UCP MCP, Allagio MCP, Stripe, Slack, Telegram
│   ├── mcp/                           # Inbound MCP JSON-RPC server (/mcp)
│   ├── ui/                            # Swiss editorial Web UI
│   ├── app.ts                         # Hono router (shared by Node/CF/Vercel)
│   ├── server.ts                      # Local Node/Bun entrypoint
│   └── worker.ts                      # Cloudflare Workers entrypoint
└── tests/                             # Requirement-driven tests (BL-1..BL-6)
```

## External Protocol Integrations
1. **Shopify Storefront UCP MCP (`POST https://{store}/api/ucp/mcp`)**:
   - Exposes `GET /.well-known/ucp-profile.json` at `PUBLIC_BASE_URL` so Shopify validates our UCP agent profile when deployed.
   - Falls back to Shopify's public `/products.json` (works even from localhost) and finally to a curated offline catalog if Wi-Fi drops.
2. **Allagio MCP (`POST https://allagio.dev/v1/mcp`)**:
   - Calls `browse_offers` (unauthenticated public supply feed).
   - Falls back to clearly-labeled `allagio_sample` offers if the public feed is empty or unreachable.
3. **Stripe Checkout (`POST https://api.stripe.com/v1/checkout/sessions`)**:
   - Uses `STRIPE_SECRET_KEY` (`sk_test_...` or `sk_live_...`) on human approval to create a real Checkout Session URL (no raw card handling on our server; PCI-safe, avoids 3DS/CAPTCHA surprises on stage).
   - Runs in `sandbox_demo` mode if `STRIPE_SECRET_KEY` is unset.
4. **Slack & Telegram**:
   - Inbound webhooks (`POST /api/webhooks/slack`, `POST /api/webhooks/telegram`) plus optional outbound notifications (`SLACK_WEBHOOK_URL`, `TELEGRAM_BOT_TOKEN`).
