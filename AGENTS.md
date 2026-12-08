# AGENTS.md — Open Instinct Shopper

## Source of Truth (Read Before Writing Any Code)
1. **Business Logic**: `docs/01-business-logic/rules.md` (`BL-1` through `BL-6`).
   - If any request conflicts with `BL-1`..`BL-6`, **stop and flag the conflict** rather than silently bypassing a rule.
2. **Requirements**: `docs/02-requirements/functional.md`.
3. **API Contract**: `docs/05-api/openapi.yaml`. Keep handlers and spec in sync.

> Tip for multi-repo teams: In production, move `docs/` into a dedicated documentation repository and point `AGENTS.md` in every service repo to that single source of truth via Git/CLI/MCP.

## Coding Patterns & Quality Guardrails
- Keep all business rules in pure TypeScript under `src/domain/` with **zero framework or HTTP imports**.
- All channels (Web UI, Slack, Telegram, `/mcp`) must call `src/domain/` — never duplicate budget, approval, or disclosure logic in a connector.
- Never hardcode secrets or log API tokens (`STRIPE_SECRET_KEY`, `SLACK_BOT_TOKEN`, `TELEGRAM_BOT_TOKEN`).
- Every new feature or rule change must include a requirement-mapped test in `tests/` citing the `BL-*` or `FR-*` ID.

## Commands
- `npm run dev` — start local server on `http://localhost:8787`
- `npm test` — run all requirement-driven unit & integration tests
- `npm run typecheck` — TypeScript strict check
- `npm run deploy:cf` — deploy to Cloudflare Workers (`wrangler deploy`)
