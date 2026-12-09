---
name: business-logic-drift-check
description: Review a Pull Request against docs/01-business-logic/rules.md and docs/05-api/openapi.yaml to catch AI hallucination or business-logic drift before merge.
---

# Business-Logic Drift Check (Devin Review / Devin Bot Skill)

Use this skill on every Pull Request in `open-instinct-shopper`.

## Step 1: Load the Source of Truth
Read:
1. `docs/01-business-logic/rules.md` (`BL-1` through `BL-6`)
2. `docs/05-api/openapi.yaml`

## Step 2: Audit the PR Diff Against Every Rule
Check every changed file in the PR against each invariant:

- **BL-1 (Policy-Gated Approval)**: In `approval_required` mode, does any code path (including `POST /mcp`) unlock the Vault or complete a purchase without an out-of-band human `proposal_id` + `approval_token`? In `autonomous_cap` (YOLO) mode, can an LLM or `/mcp` tool ever self-enable YOLO mode or raise caps? (Must be NO — human Vault UI/env only.) Does over-cap YOLO spend fall back to `pending_approval`? Is re-approval idempotent?
- **BL-2 (Hard Spend-Cap Enforcement)**: Are `max_order_eur` and `daily_budget_eur` checked both at proposal creation AND at approval time?
- **BL-3 (Mandatory Sponsored Disclosure)**: Do all Allagio/affiliate items preserve `sponsored: true` and a non-empty `disclosure` across Web UI, Slack, Telegram, and MCP?
- **BL-4 (Transparent Ranking)**: Does every recommendation include `match_score`, `reason`, and `source`?
- **BL-5 (Truthful Fallback)**: Is fallback data explicitly labeled `offline_fallback` or `allagio_sample` (never `live`)?
- **BL-6 (Multi-Channel Parity)**: Do Slack, Telegram, and `/mcp` call the shared domain service instead of reimplementing rules?
- **OpenAPI Sync**: If a route or payload changed, was `docs/05-api/openapi.yaml` updated?
- **Tests**: Does the PR include or update requirement-mapped tests in `tests/`?

## Step 3: Report Verdict
Post a concise PR review summary:
- `PASS` if all rules hold, or `DRIFT DETECTED` listing the exact violated `BL-*` rule, file, and line number.
