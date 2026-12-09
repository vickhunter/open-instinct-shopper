# Extension Ideas

Ideas for extending this personal shopping agent demo:

- **Persistent Storage**: Persist Vault metadata, spend policy, proposals, receipts, and Telegram chat history in SQLite (Railway volume) or Postgres so state survives redeploys.
- **Auth on Policy & Vault Endpoints**: Protect `/api/policy` and `/api/vault*` behind session auth or an admin token before running a multi-user deployment.
- **Email Receipts**: Optionally send HTML order receipts via Resend or Cloudflare Email Sending when a purchase completes.
- **Live Amazon Price History**: Connect `it.camelcamelcamel.com` (or Keepa) to fetch live 90-day / all-time price signals before recommending Amazon items.
- **Additional Verticals**: Add travel or booking connectors using the same `BL-1`–`BL-6` approval and spend-cap rules.
- **Price-Drop Alerts**: Add a scheduled check on wishlist items that notifies Telegram or Slack when a target price is reached.
