import type { PurchaseProposal } from "../domain/types.js";
import type { VaultCardSummary } from "../domain/vault.js";
import { DESIGN_FONTS_LINK, SHARED_TOKENS_CSS } from "./theme.js";

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "masked";
  return `${local.slice(0, 1)}***@${domain}`;
}

export function renderReceiptPage(
  proposal: PurchaseProposal,
  vaultSummary: VaultCardSummary,
  screenshotDataUrl?: string
): string {
  const paidAt = proposal.decided_at
    ? new Date(proposal.decided_at).toUTCString()
    : new Date(proposal.created_at).toUTCString();
  const modeLabel =
    proposal.payment_mode === "merchant_checkout"
      ? "Live Merchant Checkout"
      : proposal.payment_mode === "stripe_live"
        ? "Stripe Checkout"
        : "Sandbox Demo Checkout";
  const regionLine = [
    vaultSummary.shipping.city,
    vaultSummary.shipping.country,
  ]
    .filter(Boolean)
    .join(", ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Receipt ${esc(proposal.receipt_id ?? proposal.id)} — Open Instinct Shopper</title>
  ${DESIGN_FONTS_LINK}
  <style>
    ${SHARED_TOKENS_CSS}
    body { background: var(--paper); color: var(--ink); padding: 32px 16px 64px; }
    .rc-shell { max-width: 640px; margin: 0 auto; }
    .rc-card {
      background: #FFFDF8;
      border: 1.5px solid var(--ink);
      border-radius: 16px;
      padding: 28px;
      box-shadow: 0 12px 32px rgba(24, 21, 18, 0.08);
    }
    .rc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 1.5px dashed rgba(24,21,18,.2); padding-bottom: 18px; margin-bottom: 18px; }
    .rc-badge { display: inline-block; background: #DCFCE7; color: #166534; border: 1px solid #86EFAC; font: 600 11px/1 "IBM Plex Mono", monospace; letter-spacing: .08em; padding: 6px 10px; border-radius: 999px; }
    .rc-title { font: 600 26px/1.15 "Fraunces", Georgia, serif; margin: 10px 0 4px; }
    .rc-sub { color: var(--muted); font-size: 14px; }
    .rc-total { text-align: right; }
    .rc-total-val { font: 700 30px/1 "Fraunces", Georgia, serif; }
    .rc-rows { display: grid; gap: 10px; margin: 18px 0; }
    .rc-row { display: flex; justify-content: space-between; gap: 16px; font-size: 14px; border-bottom: 1px solid rgba(24,21,18,.08); padding-bottom: 8px; }
    .rc-k { color: var(--muted); font: 500 12px/1.4 "IBM Plex Mono", monospace; text-transform: uppercase; letter-spacing: .04em; }
    .rc-v { font-weight: 500; text-align: right; word-break: break-word; }
    .rc-shot { margin-top: 20px; border-top: 1.5px dashed rgba(24,21,18,.2); padding-top: 18px; }
    .rc-shot img { width: 100%; border-radius: 10px; border: 1px solid rgba(24,21,18,.15); display: block; margin-top: 10px; }
    .rc-actions { display: flex; gap: 10px; margin-top: 22px; flex-wrap: wrap; }
    @media print { .rc-actions { display: none; } body { background: #fff; padding: 0; } .rc-card { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="rc-shell">
    <div class="rc-card">
      <div class="rc-head">
        <div>
          <span class="rc-badge">${proposal.status === "completed" ? "CONFIRMED RECEIPT" : esc(proposal.status.toUpperCase())}</span>
          <h1 class="rc-title">${esc(proposal.title)}</h1>
          <div class="rc-sub">${esc(proposal.merchant)}</div>
        </div>
        <div class="rc-total">
          <div class="rc-k">Total</div>
          <div class="rc-total-val">€${proposal.price_eur.toFixed(2)}</div>
        </div>
      </div>

      <div class="rc-rows">
        <div class="rc-row"><span class="rc-k">Order Ref</span><span class="rc-v">${esc(proposal.receipt_id ?? proposal.id)}</span></div>
        <div class="rc-row"><span class="rc-k">Proposal ID</span><span class="rc-v">${esc(proposal.id)}</span></div>
        <div class="rc-row"><span class="rc-k">Payment Method</span><span class="rc-v">${esc(vaultSummary.brand)} •••• ${esc(vaultSummary.last4)} (${esc(modeLabel)})</span></div>
        <div class="rc-row"><span class="rc-k">Approved By</span><span class="rc-v">${esc(proposal.approved_by ?? "human")}</span></div>
        <div class="rc-row"><span class="rc-k">Channel</span><span class="rc-v">${esc(proposal.channel)}</span></div>
        <div class="rc-row"><span class="rc-k">Timestamp</span><span class="rc-v">${esc(paidAt)}</span></div>
        <div class="rc-row"><span class="rc-k">Buyer</span><span class="rc-v">${esc(maskEmail(vaultSummary.buyer_email))}</span></div>
        ${regionLine ? `<div class="rc-row"><span class="rc-k">Region</span><span class="rc-v">${esc(regionLine)}</span></div>` : ""}
        ${proposal.sponsored && proposal.disclosure ? `<div class="rc-row"><span class="rc-k">Disclosure</span><span class="rc-v">${esc(proposal.disclosure)}</span></div>` : ""}
      </div>

      ${
        screenshotDataUrl
          ? `<div class="rc-shot">
               <div class="rc-k">Browser Checkout Confirmation Screenshot</div>
               <img src="${screenshotDataUrl}" alt="Checkout confirmation screenshot" />
             </div>`
          : ""
      }

      <div class="rc-actions">
        <button class="oi-btn oi-btn-primary" type="button" onclick="window.print()">Print / Save PDF</button>
        <a class="oi-btn" href="/app">Back to Workspace</a>
      </div>
    </div>
  </div>
</body>
</html>`;
}
