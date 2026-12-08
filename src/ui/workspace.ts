export function renderWorkspaceHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Workspace — Open Instinct Shopper</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #F6F5F2;
      --surface: #FFFFFF;
      --ink: #121212;
      --muted: #5C5B57;
      --border: #E5E3DD;
      --accent: #317CFF;
      --accent-soft: #EBF2FF;
      --dark: #111317;
      --dark-panel: #181C24;
      --green: #0E8A55;
      --red: #C83232;
      --amber: #A66000;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Inter', -apple-system, sans-serif;
      background: var(--bg);
      color: var(--ink);
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    /* Top Bar */
    .topbar {
      height: 56px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 0 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-shrink: 0;
    }
    .brand {
      display: flex; align-items: center; gap: 10px;
      font-weight: 700; font-size: 15px; text-decoration: none; color: var(--ink);
    }
    .brand-mark {
      width: 24px; height: 24px; border-radius: 6px;
      background: var(--dark); color: #fff;
      display: grid; place-items: center;
      font-family: 'IBM Plex Mono', monospace; font-size: 11px;
    }
    .status-pills { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .pill {
      font-family: 'IBM Plex Mono', monospace; font-size: 11px;
      padding: 4px 10px; border-radius: 999px;
      background: var(--bg); border: 1px solid var(--border); color: var(--muted);
    }
    .pill.live { background: #EAF8F1; border-color: #B4E6CE; color: var(--green); }

    /* 3-Pane Workspace */
    .workspace {
      flex: 1;
      display: grid;
      grid-template-columns: 380px 1fr 330px;
      min-height: 0;
    }
    @media (max-width: 1120px) {
      body { height: auto; overflow: auto; }
      .workspace { grid-template-columns: 1fr; }
    }
    .pane-left, .pane-right {
      background: var(--surface);
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .pane-left { border-right: 1px solid var(--border); }
    .pane-right { border-left: 1px solid var(--border); overflow-y: auto; padding: 16px; }

    /* Left Pane: Chat */
    .channel-tabs {
      display: flex;
      border-bottom: 1px solid var(--border);
      padding: 8px 12px;
      gap: 6px;
      background: #FAF9F6;
    }
    .tab {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      padding: 6px 10px;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted);
      cursor: pointer;
    }
    .tab.active {
      background: var(--surface);
      border-color: var(--border);
      color: var(--ink);
      font-weight: 500;
    }
    .chat-feed {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .bubble {
      padding: 11px 13px;
      border-radius: 11px;
      font-size: 13.5px;
      line-height: 1.48;
      max-width: 96%;
    }
    .bubble.user {
      align-self: flex-end;
      background: var(--dark);
      color: #fff;
      border-bottom-right-radius: 3px;
    }
    .bubble.agent {
      align-self: flex-start;
      background: var(--bg);
      border: 1px solid var(--border);
      border-bottom-left-radius: 3px;
    }
    .prod-card {
      margin-top: 10px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 12px;
    }
    .prod-card.sponsored {
      border-color: #F0CFA0;
      background: #FFFBF4;
    }
    .prod-head {
      display: flex; justify-content: space-between; gap: 8px; align-items: flex-start;
    }
    .prod-title { font-weight: 600; font-size: 13.5px; }
    .prod-price { font-family: 'IBM Plex Mono', monospace; font-weight: 600; font-size: 14px; white-space: nowrap; }
    .prod-meta {
      display: flex; gap: 6px; flex-wrap: wrap; margin: 6px 0;
      font-family: 'IBM Plex Mono', monospace; font-size: 10px;
    }
    .tag {
      padding: 2px 7px; border-radius: 4px; background: #EFECE6; color: var(--muted);
    }
    .tag.score { background: var(--accent-soft); color: var(--accent); }
    .tag.sponsored { background: #FFF2DC; color: var(--amber); }
    .prod-actions {
      display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px;
    }
    .btn {
      font-family: 'Inter', sans-serif;
      font-size: 12px; font-weight: 600;
      padding: 7px 11px; border-radius: 7px;
      border: 1px solid transparent; cursor: pointer;
    }
    .btn-primary { background: var(--accent); color: #fff; }
    .btn-dark { background: var(--dark); color: #fff; }
    .btn-ghost { background: var(--bg); color: var(--ink); border-color: var(--border); }
    .btn-danger { background: #FDF0F0; color: var(--red); border-color: #F1C2C2; }

    .quick-prompts {
      padding: 8px 12px;
      border-top: 1px solid var(--border);
      display: flex; gap: 6px; flex-wrap: wrap;
      background: #FAF9F6;
    }
    .qchip {
      font-size: 11.5px; padding: 5px 9px; border-radius: 999px;
      background: var(--surface); border: 1px solid var(--border);
      color: var(--ink); cursor: pointer;
    }
    .qchip:hover { border-color: var(--accent); color: var(--accent); }
    .chat-input {
      padding: 12px;
      border-top: 1px solid var(--border);
      display: flex; gap: 8px;
    }
    .chat-input input {
      flex: 1; padding: 10px 12px; border-radius: 8px;
      border: 1px solid var(--border); font-family: inherit; font-size: 13.5px;
      background: var(--bg);
    }

    /* Center Pane: Live Agent Computer (Playwright VM) */
    .pane-center {
      background: var(--dark);
      color: #E7EAF0;
      display: flex;
      flex-direction: column;
      min-height: 0;
      padding: 14px;
      gap: 12px;
    }
    .vm-chrome {
      background: var(--dark-panel);
      border: 1px solid rgba(255,255,255,0.09);
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }
    .vm-toolbar {
      display: flex; align-items: center; gap: 10px;
      padding: 10px 14px;
      border-bottom: 1px solid rgba(255,255,255,0.08);
      background: #14171E;
    }
    .vm-dots { display: flex; gap: 6px; }
    .vm-dots span { width: 10px; height: 10px; border-radius: 50%; background: #2D323E; }
    .vm-url-bar {
      flex: 1;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11.5px;
      color: #A7B0C2;
      background: #0D1016;
      border: 1px solid rgba(255,255,255,0.07);
      border-radius: 6px;
      padding: 6px 10px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .vm-status {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      padding: 4px 9px;
      border-radius: 999px;
      background: rgba(255,255,255,0.08);
      color: #B4BDD0;
      white-space: nowrap;
    }
    .vm-status.running { background: rgba(49,124,255,0.22); color: #8FB8FF; }
    .vm-status.paused { background: rgba(245,158,11,0.22); color: #FCD34D; }
    .vm-status.done { background: rgba(14,138,85,0.25); color: #6EE7B7; }
    .vm-viewport {
      flex: 1;
      position: relative;
      background: #0C0E13;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      min-height: 300px;
    }
    .vm-viewport img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .vm-empty {
      text-align: center;
      max-width: 380px;
      padding: 24px;
      color: #8B95A8;
    }
    .vm-empty h3 { color: #fff; margin: 0 0 8px; font-size: 17px; }
    .vm-empty p { margin: 0 0 16px; font-size: 13px; line-height: 1.55; }
    .vm-approval-bar {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      background: #1F293D;
      border-top: 1px solid #317CFF;
    }
    .vm-approval-bar.show { display: flex; }
    .vm-log {
      height: 126px;
      background: #0D1016;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 10px;
      padding: 10px 14px;
      overflow-y: auto;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11.5px;
      color: #9AA4B8;
    }
    .log-line { margin-bottom: 5px; }
    .log-act { color: #7AAEFF; font-weight: 500; }

    /* Right Pane: Vault & Approvals */
    .sec-title {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
      margin: 0 0 10px;
    }
    .card-visual {
      background: linear-gradient(135deg, #191D26 0%, #0D1016 100%);
      color: #fff;
      border-radius: 12px;
      padding: 18px;
      margin-bottom: 14px;
      box-shadow: 0 10px 24px rgba(17,19,23,0.16);
    }
    .card-top {
      display: flex; justify-content: space-between; align-items: center;
      font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; color: #9BA3B4;
    }
    .card-pan {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 16px; letter-spacing: 0.12em;
      margin: 18px 0 14px;
    }
    .card-bot {
      display: flex; justify-content: space-between;
      font-size: 11px; color: #B4BCCB;
    }
    .vault-stats {
      display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px;
    }
    .vstat {
      background: var(--bg); border: 1px solid var(--border);
      border-radius: 8px; padding: 10px;
    }
    .vstat-l { font-family: 'IBM Plex Mono', monospace; font-size: 10px; color: var(--muted); }
    .vstat-v { font-size: 18px; font-weight: 700; margin-top: 3px; }
    .prop-box {
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 12px;
      margin-bottom: 10px;
      background: var(--bg);
      font-size: 12.5px;
    }
    .prop-box.completed { background: #F1FBF6; border-color: #B4E6CE; }
    .vault-form {
      display: none;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 12px;
      margin-bottom: 14px;
    }
    .vault-form.open { display: block; }
    .vault-form input {
      width: 100%; padding: 7px 9px; margin: 4px 0 8px;
      border: 1px solid var(--border); border-radius: 6px; font-size: 12.5px;
    }
  </style>
</head>
<body>
  <div class="topbar">
    <a href="/" class="brand">
      <span class="brand-mark">OI</span>
      <span>Open Instinct</span>
    </a>
    <div class="status-pills" id="top-pills">
      <span class="pill live">Chromium VM Ready</span>
      <span class="pill">Loading connectors...</span>
    </div>
    <div style="display:flex;gap:8px;align-items:center">
      <a href="/store/espresso-pass" target="_blank" class="btn btn-ghost">€1.00 Storefront ↗</a>
      <a href="/" class="btn btn-ghost">Landing</a>
    </div>
  </div>

  <div class="workspace">
    <!-- LEFT: Chat & Channels -->
    <section class="pane-left">
      <div class="channel-tabs">
        <button class="tab active" data-ch="web">Web Chat</button>
        <button class="tab" data-ch="slack">Slack #shopping</button>
        <button class="tab" data-ch="telegram">Telegram Bot</button>
      </div>
      <div class="chat-feed" id="chat-feed">
        <div class="bubble agent">
          <strong>Open Instinct Agent</strong> ready.<br/>
          Ask me to find a product or buy the <strong>€1.00 H-FARM Espresso Pass</strong> — you'll watch me drive the real browser VM and pause for your approval before unlocking your card.
        </div>
      </div>
      <div class="quick-prompts">
        <button class="qchip" data-cmd="Buy me the €1.00 H-FARM Espresso Pass">⚡ Buy €1.00 Espresso Pass</button>
        <button class="qchip" data-cmd="Find specialty coffee under €25">☕ Coffee ≤ €25</button>
        <button class="qchip" data-cmd="Browse Allbirds live">👟 Browse Allbirds VM</button>
      </div>
      <form class="chat-input" id="chat-form">
        <input id="chat-text" type="text" placeholder="Message your personal shopper..." autocomplete="off" />
        <button class="btn btn-dark" type="submit">Send</button>
      </form>
    </section>

    <!-- CENTER: Live Agent Computer (Real Playwright Chromium VM) -->
    <section class="pane-center">
      <div class="vm-chrome">
        <div class="vm-toolbar">
          <div class="vm-dots"><span></span><span></span><span></span></div>
          <div class="vm-url-bar" id="vm-url">about:blank — Isolated Chromium VM</div>
          <div class="vm-status" id="vm-status">IDLE</div>
        </div>
        <div class="vm-viewport" id="vm-viewport">
          <div class="vm-empty">
            <h3>Isolated Agent Browser VM</h3>
            <p>
              Click <strong>"Buy €1.00 Espresso Pass"</strong> on the left to watch Playwright Chromium open the storefront, fill checkout, and pause for your Vault approval in real time.
            </p>
            <button class="btn btn-primary" onclick="triggerOneEuroDemo()">▶ Run €1.00 Live Browser Checkout</button>
          </div>
        </div>
        <div class="vm-approval-bar" id="vm-approval-bar">
          <div>
            <div style="font-size:13px;font-weight:600;color:#fff" id="vm-approval-title">Awaiting Human Approval</div>
            <div style="font-size:11.5px;color:#A8B6CE" id="vm-approval-sub">Unlock card •••• 4242 to complete payment in the live browser</div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" id="vm-approve-btn">Approve &amp; Pay</button>
            <button class="btn btn-danger" id="vm-reject-btn">Reject</button>
          </div>
        </div>
      </div>

      <div class="vm-log" id="vm-log">
        <div class="log-line"><span class="log-act">[SYSTEM]</span> Live Chromium VM stream connected. Waiting for task...</div>
      </div>
    </section>

    <!-- RIGHT: Encrypted Card Vault & Approvals -->
    <aside class="pane-right">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <div class="sec-title" style="margin:0">Card Vault (BL-1 · BL-2)</div>
        <button class="btn btn-ghost" style="padding:4px 8px;font-size:11px" onclick="toggleVaultForm()">Edit Card</button>
      </div>

      <div class="card-visual">
        <div class="card-top">
          <span id="vault-mode">SANDBOX VAULT</span>
          <span id="vault-brand">VISA</span>
        </div>
        <div class="card-pan" id="vault-pan">•••• •••• •••• 4242</div>
        <div class="card-bot">
          <span id="vault-holder">VICTOR MOTRICALA</span>
          <span id="vault-exp">09/28</span>
        </div>
      </div>

      <form class="vault-form" id="vault-form">
        <div class="sec-title">Store Prepaid / Test Card in Vault</div>
        <input id="vf-name" placeholder="Cardholder name" value="Victor Motricala" />
        <input id="vf-email" placeholder="Receipt email" value="victor@hfarm-meetup.dev" />
        <input id="vf-num" placeholder="Card number" value="4242 4242 4242 4242" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          <input id="vf-exp" placeholder="MM/YY" value="09/28" />
          <input id="vf-cvc" placeholder="CVC" value="424" />
        </div>
        <button class="btn btn-dark" type="submit" style="width:100%">Save to Vault</button>
      </form>

      <div class="vault-stats">
        <div class="vstat">
          <div class="vstat-l">PER-ORDER CAP</div>
          <div class="vstat-v" id="b-order">€25</div>
        </div>
        <div class="vstat">
          <div class="vstat-l">REMAINING TODAY</div>
          <div class="vstat-v" id="b-rem">€50.00</div>
        </div>
      </div>

      <div class="sec-title">Approvals &amp; Order Receipts</div>
      <div id="approvals-list">
        <p style="font-size:12px;color:var(--muted)">No proposals yet.</p>
      </div>
    </aside>
  </div>

  <script>
    let activeChannel = 'web';
    let pausedProposal = null;
    let lastVmState = null;
    const chatFeed = document.getElementById('chat-feed');
    const vmViewport = document.getElementById('vm-viewport');
    const vmUrl = document.getElementById('vm-url');
    const vmStatus = document.getElementById('vm-status');
    const vmLog = document.getElementById('vm-log');
    const vmApprovalBar = document.getElementById('vm-approval-bar');

    function addBubble(kind, html) {
      const div = document.createElement('div');
      div.className = 'bubble ' + kind;
      div.innerHTML = html;
      chatFeed.appendChild(div);
      chatFeed.scrollTop = chatFeed.scrollHeight;
      return div;
    }

    function renderVmState(state) {
      if (!state) return;
      lastVmState = state;
      if (state.current_url && state.current_url !== 'about:blank') {
        vmUrl.textContent = state.current_url;
      }
      vmStatus.textContent = state.status.toUpperCase().replace(/_/g, ' ');
      vmStatus.className = 'vm-status ' + (
        state.status === 'awaiting_approval' ? 'paused' :
        state.status === 'completed' ? 'done' :
        state.status === 'idle' ? '' : 'running'
      );
      if (state.frame_data_url) {
        vmViewport.innerHTML = '<img src="' + state.frame_data_url + '" alt="Live Agent Browser VM" />';
      }
      if (state.steps && state.steps.length) {
        vmLog.innerHTML = state.steps.map(s =>
          '<div class="log-line"><span style="color:#636D82">[' + s.ts + ']</span> <span class="log-act">' + s.action + '</span> ' + s.detail + '</div>'
        ).join('');
        vmLog.scrollTop = vmLog.scrollHeight;
      }
      if (state.status === 'awaiting_approval' && pausedProposal) {
        vmApprovalBar.classList.add('show');
        document.getElementById('vm-approval-title').textContent =
          'Approve €' + pausedProposal.price_eur.toFixed(2) + ' · ' + pausedProposal.title;
      } else {
        vmApprovalBar.classList.remove('show');
      }
    }

    // Subscribe to real-time SSE frames from Playwright Chromium VM
    const sse = new EventSource('/api/vm/stream');
    sse.onmessage = (ev) => {
      try { renderVmState(JSON.parse(ev.data)); } catch {}
    };

    async function refreshSidebar() {
      const [hRes, vRes, bRes, pRes] = await Promise.all([
        fetch('/api/health'), fetch('/api/vault'), fetch('/api/budget'), fetch('/api/proposals')
      ]);
      const h = await hRes.json();
      const v = await vRes.json();
      const b = await bRes.json();
      const p = await pRes.json();

      document.getElementById('top-pills').innerHTML = [
        { l: 'Chromium VM', on: true },
        { l: 'Stripe: ' + h.connectors.stripe, on: h.connectors.stripe !== 'sandbox_demo' },
        { l: 'Slack', on: h.connectors.slack },
        { l: 'Telegram', on: h.connectors.telegram },
        { l: 'MCP /mcp', on: true }
      ].map(x => '<span class="pill ' + (x.on ? 'live' : '') + '">' + x.l + '</span>').join('');

      document.getElementById('vault-mode').textContent = v.mode.toUpperCase().replace(/_/g, ' ');
      document.getElementById('vault-brand').textContent = v.brand;
      document.getElementById('vault-pan').textContent = '•••• •••• •••• ' + v.last4;
      document.getElementById('vault-holder').textContent = v.holder_name.toUpperCase();
      document.getElementById('vault-exp').textContent = v.expiry;
      document.getElementById('b-order').textContent = '€' + b.max_order_eur.toFixed(0);
      document.getElementById('b-rem').textContent = '€' + b.remaining_today_eur.toFixed(2);

      const list = document.getElementById('approvals-list');
      if (!p.proposals.length) {
        list.innerHTML = '<p style="font-size:12px;color:var(--muted)">No proposals yet.</p>';
        return;
      }
      list.innerHTML = p.proposals.map(item => {
        const btns = item.status === 'pending_approval'
          ? '<div style="display:flex;gap:6px;margin-top:8px">' +
              '<button class="btn btn-primary" onclick="approveNow(\\'' + item.id + '\\', \\'' + item.approval_token + '\\')">Approve €' + item.price_eur.toFixed(2) + '</button>' +
              '<button class="btn btn-danger" onclick="rejectNow(\\'' + item.id + '\\')">Reject</button>' +
            '</div>'
          : '<div style="margin-top:6px;font-family:IBM Plex Mono,monospace;font-size:11px;color:var(--green)">' +
              (item.receipt_id ? 'Receipt: ' + item.receipt_id : item.status) +
            '</div>';
        return '<div class="prop-box ' + item.status + '">' +
          '<div style="display:flex;justify-content:space-between;gap:8px"><strong>' + item.title + '</strong><span>€' + item.price_eur.toFixed(2) + '</span></div>' +
          '<div style="font-family:IBM Plex Mono,monospace;font-size:10px;color:var(--muted);margin-top:4px">' + item.status + ' · via ' + item.channel + '</div>' +
          btns +
        '</div>';
      }).join('');
    }

    window.toggleVaultForm = () => {
      document.getElementById('vault-form').classList.toggle('open');
    };

    document.getElementById('vault-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await fetch('/api/vault', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          holder_name: document.getElementById('vf-name').value,
          buyer_email: document.getElementById('vf-email').value,
          card_number: document.getElementById('vf-num').value,
          expiry: document.getElementById('vf-exp').value,
          cvc: document.getElementById('vf-cvc').value
        })
      });
      document.getElementById('vault-form').classList.remove('open');
      await refreshSidebar();
      addBubble('agent', 'Updated encrypted Card Vault credentials.');
    });

    window.inspectUrlInVm = async (url) => {
      addBubble('agent', 'Opening <code>' + url + '</code> in the isolated Chromium VM...');
      await fetch('/api/vm/browse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
    };

    window.startAgentCheckout = async (encoded) => {
      const item = JSON.parse(decodeURIComponent(encoded));
      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: item.id,
          title: item.title,
          merchant: item.merchant,
          price_eur: item.price_eur,
          currency: item.currency || 'EUR',
          product_url: item.tracked_url || item.product_url,
          sponsored: item.sponsored,
          disclosure: item.disclosure,
          channel: activeChannel,
          launch_browser_vm: true
        })
      });
      const data = await res.json();
      if (!res.ok) {
        addBubble('agent', '<strong style="color:var(--red)">Blocked by Spend Cap (BL-2):</strong> ' + data.error);
        return;
      }
      pausedProposal = data.proposal;
      if (lastVmState) {
        renderVmState(lastVmState);
      }
      if (data.proposal.status === 'pending_approval') {
        vmApprovalBar.classList.add('show');
        document.getElementById('vm-approval-title').textContent =
          'Approve €' + data.proposal.price_eur.toFixed(2) + ' · ' + data.proposal.title;
      }
      addBubble('agent',
        '<strong>Browser VM paused at checkout (BL-1).</strong><br/>' +
        'Proposal <code>' + data.proposal.id + '</code> for <strong>' + item.title + ' (€' + item.price_eur.toFixed(2) + ')</strong> is waiting for your approval.'
      );
      await refreshSidebar();
    };

    window.approveNow = async (id, token) => {
      vmApprovalBar.classList.remove('show');
      addBubble('user', 'Approved ' + id + ' via ' + activeChannel);
      const res = await fetch('/api/proposals/' + id + '/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approval_token: token, approved_by: activeChannel + '-human' })
      });
      const data = await res.json();
      pausedProposal = null;
      if (!res.ok) {
        addBubble('agent', '<strong style="color:var(--red)">Approval failed:</strong> ' + data.error);
      } else {
        addBubble('agent',
          '<strong style="color:var(--green)">✓ Payment Completed!</strong><br/>' +
          'Receipt: <code>' + data.proposal.receipt_id + '</code> (' + data.proposal.payment_mode + ')' +
          (data.proposal.checkout_url ? '<br/><a href="' + data.proposal.checkout_url + '" target="_blank">Open Stripe Checkout →</a>' : '')
        );
      }
      await refreshSidebar();
    };

    window.rejectNow = async (id) => {
      vmApprovalBar.classList.remove('show');
      await fetch('/api/proposals/' + id + '/reject', { method: 'POST' });
      pausedProposal = null;
      addBubble('agent', 'Rejected proposal <code>' + id + '</code>. Card stayed locked.');
      await refreshSidebar();
    };

    document.getElementById('vm-approve-btn').addEventListener('click', () => {
      if (pausedProposal) approveNow(pausedProposal.id, pausedProposal.approval_token);
    });
    document.getElementById('vm-reject-btn').addEventListener('click', () => {
      if (pausedProposal) rejectNow(pausedProposal.id);
    });

    async function handleChatCommand(text) {
      addBubble('user', text);
      const lower = text.toLowerCase();

      if (lower.includes('allbirds') && lower.includes('browse')) {
        await inspectUrlInVm('https://www.allbirds.com');
        return;
      }

      const budgetMatch = text.match(/€\s*(\d+)/);
      const maxPrice = budgetMatch ? Number(budgetMatch[1]) : (lower.includes('1.00') || lower.includes('1 euro') ? 5 : 25);

      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text, max_price_eur: maxPrice, include_sponsored: true })
      });
      const data = await res.json();

      if (!data.results.length) {
        addBubble('agent', 'No matching in-stock items found.');
        return;
      }

      // If user explicitly asked to buy the €1 espresso pass, auto-launch the live VM checkout!
      if ((lower.includes('buy') || lower.includes('compra')) && lower.includes('espresso')) {
        const pass = data.results.find(r => r.id === 'hfarm-espresso-pass-01') || data.results[0];
        addBubble('agent', 'Found <strong>' + pass.title + ' (€' + pass.price_eur.toFixed(2) + ')</strong>. Launching isolated Chromium VM to prepare checkout...');
        await startAgentCheckout(encodeURIComponent(JSON.stringify(pass)));
        return;
      }

      const cardsHtml = data.results.slice(0, 3).map(item => {
        const enc = encodeURIComponent(JSON.stringify(item));
        const href = item.tracked_url || item.product_url;
        return '<div class="prod-card ' + (item.sponsored ? 'sponsored' : '') + '">' +
          '<div class="prod-head"><span class="prod-title">' + item.title + '</span><span class="prod-price">€' + item.price_eur.toFixed(2) + '</span></div>' +
          '<div style="font-size:11.5px;color:var(--muted);margin-top:2px">' + item.merchant + '</div>' +
          '<div class="prod-meta">' +
            '<span class="tag score">Score ' + item.match_score + '</span>' +
            '<span class="tag">' + item.source + '</span>' +
            (item.sponsored ? '<span class="tag sponsored">' + item.disclosure + '</span>' : '') +
          '</div>' +
          '<div class="prod-actions">' +
            '<button class="btn btn-primary" onclick="startAgentCheckout(\\'' + enc + '\\')">Watch Agent Checkout</button>' +
            '<button class="btn btn-ghost" onclick="inspectUrlInVm(\\'' + href + '\\')">Open in VM</button>' +
            '<a class="btn btn-ghost" href="' + href + '" target="_blank" rel="noopener">Store ↗</a>' +
          '</div>' +
        '</div>';
      }).join('');

      addBubble('agent', 'Top ranked picks (Shopify UCP MCP + Allagio):' + cardsHtml);
    }

    window.triggerOneEuroDemo = () => {
      handleChatCommand('Buy me the €1.00 H-FARM Espresso Pass');
    };

    document.getElementById('chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('chat-text');
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      handleChatCommand(val);
    });

    document.querySelectorAll('.qchip').forEach(btn => {
      btn.addEventListener('click', () => handleChatCommand(btn.dataset.cmd));
    });

    document.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeChannel = btn.dataset.ch;
        addBubble('agent', 'Switched active channel to <strong>' + activeChannel.toUpperCase() + '</strong> — same Vault & spend caps apply (BL-6).');
      });
    });

    refreshSidebar();
  </script>
</body>
</html>`;
}
