# System Architecture

## Stack
- **Runtime / Framework**: [Hono](https://hono.dev) + TypeScript
  - **Railway (recommended)**: Docker container (`Dockerfile`, `mcr.microsoft.com/playwright:v1.65.2-noble`) with Node 20+ and full Playwright Chromium browser automation.
  - **Local dev**: Node 20+ (`npm run dev`).
  - **Cloudflare Workers (lightweight, no browser VM)**: `src/worker.ts` + `wrangler.toml`.
- **LLM Agent Loop**: `src/agent/llm-shopper.ts` — OpenAI or Anthropic tool-calling loop with deterministic fallback when no LLM key is set.
- **Browser Automation**: `src/connectors/browser-agent.ts` (Playwright Chromium with SSE live frames) + optional `src/connectors/e2b-sandbox.ts` (E2B Desktop cloud VMs).
- **Pure Domain Core**: `src/domain/` has zero HTTP or framework imports so business rules are fast and deterministic to test.
- **State**: Currently in-memory (Vault, spend policy, proposals, chat history, receipt screenshots); resets on restart or redeploy.

## Directory Layout
```text
open-instinct-shopper/
├── docs/
│   ├── 01-business-logic/rules.md     # Business rules (BL-1..BL-6)
│   ├── 02-requirements/functional.md  # Functional & non-functional requirements
│   ├── 03-design-canvas/              # Early wireframe notes
│   ├── 04-architecture/system.md      # This file
│   └── 05-api/openapi.yaml            # OpenAPI 3.1 contract
├── .devin/skills/
│   └── business-logic-drift-check/    # PR review skill for BL-1..BL-6 drift
├── AGENTS.md                          # Coding agent guardrails & commands
├── BACKLOG.md                         # Extension ideas
├── Dockerfile                         # Railway container with Playwright Chromium
├── railway.json                       # Railway build/deploy config
├── src/
│   ├── agent/llm-shopper.ts           # OpenAI/Anthropic tool-calling loop
│   ├── domain/                        # Pure business logic (proposals, ranking, vault, types)
│   ├── connectors/                    # Browser VM, E2B, Shopify, Allagio, Stripe, Slack, Telegram
│   ├── mcp/                           # Inbound MCP JSON-RPC server (/mcp)
│   ├── ui/                            # Landing, Workspace, Compare, Setup, Approval, Receipt, Merchant, Store
│   ├── app.ts                         # Hono router (shared by Node/Railway/CF)
│   ├── server.ts                      # Node entrypoint
│   └── worker.ts                      # Cloudflare Workers entrypoint
└── tests/
    └── business-logic.test.ts         # Requirement-mapped tests (BL-1..BL-6)
```

## External Integrations
1. **Browser Computer (`BrowserAgentManager` & `E2BSandboxManager`)**:
   - Drives live Playwright Chromium across arbitrary HTTPS sites (`goto`, `click`, `type`, `fill_shipping`, `login`, `request_checkout_approval`).
   - Streams step logs and screenshots over SSE (`GET /api/vm/stream`).
   - Supports hosted Stripe Checkout iframes and standard HTML forms, returning a receipt only after merchant confirmation.
2. **Shopify Storefront UCP MCP (`POST https://{store}/api/ucp/mcp`)**:
   - Exposes `GET /.well-known/ucp-profile.json` at `PUBLIC_BASE_URL`.
   - Falls back to Shopify's public `/products.json` and then a curated offline catalog.
3. **Allagio MCP (`POST https://allagio.dev/v1/mcp`)**:
   - Calls `browse_offers` and falls back to clearly labeled `allagio_sample` offers if unreachable.
4. **Stripe Checkout (`POST https://api.stripe.com/v1/checkout/sessions`)**:
   - Optional Checkout Session creation when `STRIPE_SECRET_KEY` is set; defaults to `sandbox_vault` mode.
5. **Telegram & Slack**:
   - Inbound webhooks (`POST /api/webhooks/telegram`, `POST /api/webhooks/slack`) with inline Approve/Decline buttons, signed `/approve/:id` links, and rich `/receipt/:id` confirmations.
