import type { PurchaseProposal } from "../domain/types.js";
import { renderAvatarClientScript } from "./avatar.js";
import { DESIGN_FONTS_LINK, SHARED_TOKENS_CSS } from "./theme.js";

/**
 * 05 — Mobile / Cross-Channel Approval Sheet (Frame BhZT5TrvFs)
 * Deep-linkable signed approval surface for Slack & Telegram notifications.
 * Enforces single-consumer idempotent payment lock (BL-1).
 */
export function renderMobileApprovalHtml(proposal: PurchaseProposal | null, token: string): string {
  const safeId = proposal?.id ?? "";
  const safeTitle = proposal?.title ?? "Order not found";
  const safeMerchant = proposal?.merchant ?? "Merchant";
  const safePrice = proposal ? `€${proposal.price_eur.toFixed(2)}` : "€0.00";
  const safeStatus = proposal?.status ?? "missing";
  const safeReceipt = proposal?.receipt_id ?? "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Open Instinct — Signed Approval Sheet</title>
  ${DESIGN_FONTS_LINK}
  <style>
    ${SHARED_TOKENS_CSS}
    .mob-wrap {
      max-width: 1120px;
      margin: 0 auto;
      padding: 28px 20px 48px;
      display: grid;
      grid-template-columns: minmax(0, 420px) minmax(0, 1fr);
      gap: 32px;
      align-items: start;
    }
    .phone-frame {
      background: #141210;
      border-radius: 34px;
      padding: 12px;
      box-shadow: 0 24px 56px rgba(20,18,16,0.2);
    }
    .phone-screen {
      background: var(--paper);
      border-radius: 24px;
      padding: 20px 18px 24px;
    }
    .sheet-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 14px;
      margin: 14px 0;
    }
    .kv { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px solid var(--border); font-size: 13px; }
    .kv:last-child { border-bottom: 0; }
    .token-box {
      background: #141210;
      color: #FFFFFF;
      border-radius: 16px;
      padding: 16px;
      margin-bottom: 18px;
    }
    .hold-circle {
      width: 112px;
      height: 112px;
      border-radius: 999px;
      border: 0;
      background: var(--terracotta);
      color: #FFFFFF;
      font-size: 14px;
      font-weight: 700;
      line-height: 1.25;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      margin: 0 auto;
      box-shadow: 0 12px 28px rgba(232, 86, 42, 0.32);
      transition: transform 0.12s ease;
    }
    .hold-circle:active { transform: scale(0.96); }
    .state-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 14px 16px;
      margin-bottom: 12px;
    }
    .state-card.mint { background: var(--mint); border-color: var(--mint-border); }
    .state-card.butter { background: var(--butter); border-color: var(--butter-border); }

    @media (max-width: 860px) {
      .mob-wrap { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header class="oi-nav">
    <a class="oi-brand" href="/">
      <span class="oi-brand-mark" id="nav-pip"></span>
      <span>Open Instinct</span>
    </a>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <span class="oi-pill mint">single approval consumer</span>
      <span class="oi-pill butter">idempotent lock</span>
    </div>
    <a href="/app" class="oi-btn oi-btn-dark oi-btn-sm">Open workspace</a>
  </header>

  <main class="mob-wrap">
    <div class="phone-frame">
      <div class="phone-screen">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="mono-label" style="color:var(--terracotta)">APPROVAL SHEET</span>
          <span class="mono-label" id="sheet-status">${safeStatus.toUpperCase()}</span>
        </div>
        <h1 class="serif" style="font-size:28px;line-height:1.08;margin:10px 0 4px">Buy ${safeTitle}?</h1>
        <div style="font-size:12.5px;color:var(--muted)">${safeMerchant} · verified merchant</div>

        <div class="sheet-card">
          <div class="kv"><span>Subtotal</span><strong>${safePrice}</strong></div>
          <div class="kv"><span>Tax / fees</span><strong>€0.00</strong></div>
          <div class="kv"><span>PII shared</span><strong>name + email</strong></div>
          <div class="kv"><strong>Final total</strong><strong style="font-size:17px">${safePrice}</strong></div>
        </div>

        <div class="token-box">
          <div class="mono-label" style="color:#9B9389">SCOPED PAYMENT TOKEN</div>
          <div style="font-family:'IBM Plex Mono',monospace;font-size:17px;letter-spacing:0.06em;margin:8px 0">vault •••• 4242</div>
          <div style="font-size:11.5px;color:#B4ACA2;line-height:1.45">
            Merchant-locked · amount-locked · burns after use. Neither the LLM nor the browser VM sees raw card data.
          </div>
        </div>

        <div id="sheet-actions" style="text-align:center">
          ${
            safeStatus === "pending_approval"
              ? `<button type="button" class="hold-circle" id="mob-approve-btn" onclick="approveMobile()">Hold / tap<br/>to approve</button>
                 <div style="margin-top:12px"><button type="button" class="oi-btn oi-btn-paper oi-btn-sm" onclick="declineMobile()">Decline payment</button></div>`
              : safeStatus === "completed"
              ? `<div class="oi-pill mint" style="font-size:12px">Signed receipt: ${safeReceipt || "CONFIRMED"}</div>`
              : `<div class="oi-pill" style="font-size:12px">Proposal status: ${safeStatus}</div>`
          }
        </div>
      </div>
    </div>

    <div>
      <h2 class="serif" style="font-size:38px;line-height:1.02;margin:0 0 10px">Approval follows you.<br />Control stays singular.</h2>
      <p style="font-size:14.5px;color:var(--muted);line-height:1.55;margin:0 0 22px">
        Slack and Telegram are not separate agents. They are signed approval surfaces for the exact same run, backed by one idempotent payment lock.
      </p>

      <div class="state-card mint">
        <div style="display:flex;justify-content:space-between"><strong>01 · Delivered across channels</strong><span class="mono-label" style="color:var(--mint-ink)">SYNCED</span></div>
        <p style="font-size:12.5px;color:var(--mint-ink);margin:6px 0 0">Telegram &amp; Slack pings include merchant domain, final total, and deep link to this sheet.</p>
      </div>
      <div class="state-card">
        <div style="display:flex;justify-content:space-between"><strong>02 · One consumer, zero double-charge</strong><span class="mono-label">IDEMPOTENT</span></div>
        <p style="font-size:12.5px;color:var(--muted);margin:6px 0 0">Approving here immediately locks the proposal across Web, Slack, and Telegram.</p>
      </div>
      <div class="state-card butter">
        <div style="display:flex;justify-content:space-between"><strong>03 · Signed receipt returns everywhere</strong><span class="mono-label" style="color:var(--butter-ink)">AUDIT TRAIL</span></div>
        <p style="font-size:12.5px;color:var(--butter-ink);margin:6px 0 0">Every channel receives the immutable receipt ID and approver record (<code>human</code> or <code>autonomous_policy</code>).</p>
      </div>
    </div>
  </main>

  <script>
    ${renderAvatarClientScript()}
    document.getElementById('nav-pip').innerHTML = renderAvatarSvg(loadAvatarConfig(), 'awaiting_approval', 24);

    const PROP_ID = ${JSON.stringify(safeId)};
    const PROP_TOKEN = ${JSON.stringify(token)};

    window.approveMobile = async () => {
      if (!PROP_ID) return;
      const btn = document.getElementById('mob-approve-btn');
      if (btn) btn.innerHTML = 'Signing...';
      const res = await fetch('/api/proposals/' + encodeURIComponent(PROP_ID) + '/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approval_token: PROP_TOKEN, approved_by: 'mobile-sheet' })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Approval failed');
        if (btn) btn.innerHTML = 'Hold / tap<br/>to approve';
        return;
      }
      document.getElementById('sheet-status').textContent = 'COMPLETED';
      document.getElementById('sheet-actions').innerHTML =
        '<div class="oi-pill mint" style="font-size:12px">Signed receipt: ' + (data.proposal.receipt_id || 'CONFIRMED') + '</div>';
    };

    window.declineMobile = async () => {
      if (!PROP_ID) return;
      await fetch('/api/proposals/' + encodeURIComponent(PROP_ID) + '/reject', { method: 'POST' });
      document.getElementById('sheet-status').textContent = 'REJECTED';
      document.getElementById('sheet-actions').innerHTML =
        '<div class="oi-pill" style="font-size:12px">Payment declined · card remained locked</div>';
    };
  </script>
</body>
</html>`;
}
