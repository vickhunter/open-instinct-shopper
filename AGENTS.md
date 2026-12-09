# AGENTS.md — Open Instinct Shopper

## Source of Truth (Read Before Writing Any Code)
1. **Business Logic**: `docs/01-business-logic/rules.md` (`BL-1` through `BL-6`).
   - If a request conflicts with `BL-1`–`BL-6`, flag the conflict explicitly rather than silently bypassing a rule.
2. **Requirements**: `docs/02-requirements/functional.md`.
3. **Architecture**: `docs/04-architecture/system.md`.
4. **API Contract**: `docs/05-api/openapi.yaml`. Keep handlers and spec in sync.

## Coding Patterns & Security Guardrails
- Keep all business rules in pure TypeScript under `src/domain/` with **zero framework or HTTP imports**.
- All channels (Web UI, Slack, Telegram, `/mcp`) must call `src/domain/` — never duplicate budget, approval, or disclosure logic in a connector.
- Never expose full card numbers, CVC codes, merchant passwords, or API tokens (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `E2B_API_KEY`, `STRIPE_SECRET_KEY`, `SLACK_BOT_TOKEN`, `TELEGRAM_BOT_TOKEN`) in HTTP responses, logs, or LLM tool outputs.
- Never expose spend-policy mutation (`POST /api/policy`) to the LLM or `/mcp`; only the human Vault UI or environment config may enable YOLO mode or raise caps.
- Every new feature or rule change must include a requirement-mapped test in `tests/business-logic.test.ts` citing the `BL-*` or `FR-*` ID.

## Commands
- `npm run dev` — start local server on `http://localhost:8787`
- `npm test` — run all unit & integration tests
- `npm run typecheck` — TypeScript strict check
- `npm run deploy:cf` — deploy lightweight Worker version (`wrangler deploy`)
- Railway deployment uses `Dockerfile` + `railway.json` (includes Playwright Chromium)
