# Open Instinct Shopper

Demo for an open-source personal shopping agent.

**Live demo:** https://shopper-production-c0f1c6a1.up.railway.app

## What's Inside

- **Interactive Browser Computer** (`src/connectors/browser-agent.ts`, `src/connectors/e2b-sandbox.ts`) — Playwright Chromium (plus optional E2B Desktop cloud sandboxes) that navigates real sites, clicks controls, fills shipping/login forms, pauses before card entry, and streams screenshots to `/app`.
- **Card, Shipping & Merchant Login Vault** (`src/domain/vault.ts`) — stores card details, shipping address, and per-domain logins server-side. Full card numbers, CVC codes, and merchant passwords are never returned over HTTP or sent to the LLM.
- **Spend Guardrails** (`src/domain/proposals.ts`) — switch between **Approval Required** (default: pauses before payment for human sign-off) and **YOLO Auto-Spend** (auto-completes within per-order and rolling `day`/`week`/`month` caps, falling back to manual approval when over cap).
- **Multi-Channel Parity** — Web Workspace (`/app`), Mobile Approval Sheet (`/approve/:id`), Viewable Receipt (`/receipt/:id`), Telegram webhook (`/api/webhooks/telegram`), Slack webhook (`/api/webhooks/slack`), and MCP JSON-RPC server (`POST /mcp`).
- **Built-in Demo Storefront** (`/store/espresso-pass`) — zero-login sandbox checkout for testing without touching an external merchant.

> **Note on state:** The Vault, spend policy, proposals, and chat history are currently stored in memory and reset on server restart or redeploy. Use a test or disposable card.

---

## Run Locally

Requirements: Node.js 20+.

```bash
git clone https://github.com/vickhunter/open-instinct-shopper.git
cd open-instinct-shopper
npm install
npm run dev
```

Open `http://localhost:8787` (workspace at `/app`). Local mode runs with zero API keys using the built-in sandbox storefront and catalog fallback.

To test browser automation locally with Playwright Chromium:

```bash
npx playwright install chromium
```

### Tests & Typecheck

```bash
npm run typecheck
npm test
```

---

## Fork & Deploy on Railway

The included `Dockerfile` bundles Playwright Chromium so the live browser computer works out of the box on Railway.

1. **Fork** this repository on GitHub.
2. In [Railway](https://railway.com), click **New Project → Deploy from GitHub repo** and select your fork.
3. Railway detects `railway.json` and `Dockerfile` automatically. Generate a public HTTPS domain under **Settings → Networking**.
4. Add environment variables under **Variables**:

| Variable | Required | Purpose |
|---|---|---|
| `PUBLIC_BASE_URL` | Recommended | Your Railway HTTPS URL (e.g. `https://your-app.up.railway.app`) for signed approval & receipt links |
| `OPENAI_API_KEY` | Optional | Enables the natural-language LLM shopping agent (or use `ANTHROPIC_API_KEY`) |
| `E2B_API_KEY` | Optional | Enables isolated E2B Desktop cloud sandboxes with live VNC |
| `TELEGRAM_BOT_TOKEN` | Optional | Connects your Telegram bot (create one via `@BotFather`) |
| `STRIPE_SECRET_KEY` | Optional | Enables Stripe Checkout session creation (`sk_test_...` or `sk_live_...`) |
| `SLACK_WEBHOOK_URL` | Optional | Sends Block Kit approval cards to Slack |

5. **Connect your Telegram webhook** (once `TELEGRAM_BOT_TOKEN` is set):

```bash
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook?url=https://<your-app>.up.railway.app/api/webhooks/telegram"
```

6. Open `https://<your-app>.up.railway.app/app` to configure your Vault (card, shipping address, merchant logins) and spend policy.

---

## Instructions for AI Agents

If you are using an AI coding agent (Devin, Claude Code, Cursor, etc.) to work on this repo:

1. Read `AGENTS.md` first for coding conventions and guardrails.
2. Keep business rules in `docs/01-business-logic/rules.md` (`BL-1`–`BL-6`) and pure domain logic under `src/domain/` (no HTTP/framework imports).
3. Keep `docs/05-api/openapi.yaml` in sync with routes in `src/app.ts`.
4. Never expose raw card numbers, CVC codes, merchant passwords, or API tokens to the LLM or HTTP responses, and never expose policy-mutation tools to the LLM or `/mcp`.
5. Run `npm run typecheck` and `npm test` after every change, and add a requirement-mapped test in `tests/business-logic.test.ts` for any rule or behavior change.

## Documentation

- `AGENTS.md` — coding rules and agent instructions
- `docs/01-business-logic/rules.md` — spend-cap, approval, disclosure, and fallback rules (`BL-1`–`BL-6`)
- `docs/02-requirements/functional.md` — functional and non-functional requirements
- `docs/04-architecture/system.md` — current stack, layout, and connectors
- `docs/05-api/openapi.yaml` — OpenAPI 3.1 contract
- `BACKLOG.md` — ideas for extending the demo
