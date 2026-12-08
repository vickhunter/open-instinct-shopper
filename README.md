# Open Instinct Shopper

An open-source personal shopping agent built for the **Devin AI Meetup at H-FARM (10 December 2026)** — demonstrating **how to build software that lasts** using layered documentation, Spec-Driven Development, and Devin Bots.

## Quick Start (2 Commands, Zero Secrets Needed)

```bash
npm install
npm run dev
```

Open `http://localhost:8787`. Every feature (search, Allagio sponsored offers, spend-cap guardrails, human-in-the-loop approval, Slack/Telegram webhooks, and `POST /mcp`) works out of the box with zero API keys.

## Deploy in 1 Command (Cloudflare Workers)

```bash
npx wrangler deploy
```

Set optional secrets for live stage mode:
- `STRIPE_SECRET_KEY` (`sk_test_...` or `sk_live_...`) — enables real Stripe Checkout sessions on approval
- `SLACK_WEBHOOK_URL` — posts Block Kit approval cards to Slack
- `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` — enables Telegram `/shop`, `/budget`, and inline approval buttons

## The Layered-Docs Blueprint Inside This Repo

| Layer | File | Purpose |
|-------|------|---------|
| **1. Business Logic** | `docs/01-business-logic/rules.md` | Pure system behavior (`BL-1`..`BL-6`) — zero tech-stack coupling |
| **2. Requirements** | `docs/02-requirements/functional.md` | Functional/non-functional specs + Mermaid use case diagram |
| **3. Design Canvas** | `docs/03-design-canvas/` | Throwaway wireframe learnings that refined requirements |
| **4. Architecture** | `docs/04-architecture/system.md` | Tech stack & external protocols (Shopify UCP MCP, Allagio, Stripe) |
| **5. API Contract** | `docs/05-api/openapi.yaml` | OpenAPI 3.1 spec kept in sync with routes |
| **Agent Guardrails** | `AGENTS.md` + `.devin/skills/business-logic-drift-check/SKILL.md` | Catches business-logic drift on every PR via Devin Review / Devin Bot |
| **Live Demo Backlog** | `BACKLOG.md` | 1–2 minute visual tweaks ready to delegate to a Devin Bot on stage |

## Tests (Mapped to Business Logic Rules)

```bash
npm test
npm run typecheck
```
