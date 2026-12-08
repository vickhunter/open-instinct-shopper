# Design Canvas (Throwaway Prototype Notes)

> **Layer 3 (Draft → Learn → Throw Away → Build).**

Following the Blueprint, we used a quick throwaway wireframe (built like a Figma / `pen.dev` canvas) **only to discover missing requirements** before writing production code.

## What the Draft Canvas Revealed
1. **Budget visibility was missing**: In the first draft, users didn't know why a €120 shoe failed approval until after clicking "Propose". → Added `daily_budget_eur` and `max_order_eur` visibility directly to FR-4 / BL-2.
2. **Sponsored vs. organic ambiguity**: Placing an Allagio offer inline without a distinct badge looked deceptive. → Hardened BL-3 to require `sponsored: true` and an explicit `Sponsored · Allagio` disclosure on every channel (Web, Slack, Telegram, MCP).
3. **Approval safety**: A single "Buy" button felt too close to accidental auto-charging. → Split into a two-step **Propose → Human Approve** flow (`BL-1`) with a visible approval token and Stripe Checkout handoff.

## Wireframe Reference
See `wireframe.svg` in this folder for the original low-fidelity layout used during requirements discovery.
