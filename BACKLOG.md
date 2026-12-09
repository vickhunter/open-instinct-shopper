# Live Demo Backlog (1–2 Minute Devin Bot Tweaks)

> Designed for the **H-FARM Devin AI Meetup** live stage moment: hand any card below to a Devin Bot and watch it open a PR (and get verified by `.devin/skills/business-logic-drift-check/SKILL.md`) in ~1–2 minutes.

## Ready for Live Stage (High Visual Impact, Tiny Scope)

| ID | Task | Visual "Wow" Effect | Est. Bot Time |
|----|------|---------------------|---------------|
| **TWEAK-1** ★ | **Spend-Cap Progress Bar (Recommended Stage Tweak)** — Add a visual horizontal progress meter in the Budget header showing `% of daily_budget_eur used` (blue `< 70%`, amber `70–90%`, red `> 90%`). Zero BL-1..BL-6 drift risk. | Instant visual feedback when approving a purchase on stage. | ~60s |
| **TWEAK-2** | **IT / EN Language Switcher** — Add a top-right `EN / IT` toggle in the Web UI translating labels, buttons, and sponsored disclosure text for the H-FARM audience. | Crowds love seeing the UI flip to Italian live. | ~90s |
| **TWEAK-3** | **Price-per-Store Comparison Strip** — Add a compact comparison summary above results showing cheapest organic pick, highest match score, and whether an Allagio sponsored offer is active. | Sharpens the two-sided marketplace story. | ~75s |
| **TWEAK-4** | **Custom Shopify Store Input** — Allow typing any `*.myshopify.com` or custom Shopify store domain in the search bar to query its `/api/ucp/mcp` live on stage. | Lets an audience member shout out a store name! | ~90s |
| **TWEAK-5** | **Quick Coffee Preset (€3.50 Cappuccino)** — Add a one-click "Buy Victor a Cappuccino (€3.50)" demo button wired to the sandbox Vault approval flow (no real charge). | Memorable live transaction hook. | ~60s |

## Post-Meetup Ideas (For Attendees Forking the Repo)
- **EXT-1**: Connect a Cloudflare KV or D1 database to persist proposals across worker restarts.
- **EXT-2**: Add a travel connector (flights/hotels) using the same `BL-1`..`BL-6` rules.
- **EXT-3**: Wire a scheduled Devin Automation to check price drops on a wishlist and ping Slack/Telegram.
- **EXT-4**: Add a live `it.camelcamelcamel.com` Amazon.it historical price connector so the shopper checks 90-day / all-time lows before recommending or proposing any Amazon purchase.
