import { renderAvatarClientScript } from "./avatar.js";

export function renderWorkspaceHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Workspace · Open Instinct</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #FAF9F6;
      --surface: #FFFFFF;
      --ink: #141413;
      --muted: #57534E;
      --border: #E6E2DA;
      --blue: #2563EB;
      --green: #149E63;
      --amber: #A16207;
      --red: #C82333;
      --chrome: #101216;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    a { color: inherit; text-decoration: none; }
    :focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }

    /* Top bar */
    .topbar {
      height: 56px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 0 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-shrink: 0;
      gap: 12px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      font-weight: 700;
      font-size: 15px;
      letter-spacing: -0.02em;
    }
    .brand-squircle {
      width: 30px;
      height: 30px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--bg);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .status-pills {
      display: flex;
      gap: 7px;
      align-items: center;
      flex-wrap: wrap;
    }
    .pill {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      padding: 4px 9px;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--muted);
    }
    .pill.live {
      background: #E9F7F0;
      border-color: #B4E6CE;
      color: #0E7A4B;
    }

    /* 3-pane workspace */
    .workspace {
      flex: 1;
      display: grid;
      grid-template-columns: 376px 1fr 316px;
      min-height: 0;
    }

    /* Left: Agent persona + Chat & Channels */
    .pane-left {
      background: var(--surface);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .agent-header {
      padding: 12px 14px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: #FCFBF8;
    }
    .agent-id {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .agent-avatar-box {
      width: 44px;
      height: 44px;
      border-radius: 13px;
      background: var(--surface);
      border: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .agent-name {
      font-size: 14.5px;
      font-weight: 700;
      line-height: 1.2;
    }
    .agent-mood {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      color: var(--muted);
      margin-top: 2px;
    }
    .avatar-drawer {
      display: none;
      padding: 12px 14px;
      border-bottom: 1px solid var(--border);
      background: #F4F1EA;
    }
    .avatar-drawer.open { display: block; }
    .drawer-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
      margin-bottom: 8px;
    }
    .swatch {
      width: 24px;
      height: 24px;
      border-radius: 999px;
      border: 2px solid transparent;
      cursor: pointer;
      padding: 0;
    }
    .swatch.active { border-color: var(--ink); }
    .mini-chip {
      padding: 4px 8px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface);
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .mini-chip.active {
      background: var(--ink);
      color: #FFFFFF;
      border-color: var(--ink);
    }

    .channel-tabs {
      display: flex;
      border-bottom: 1px solid var(--border);
      padding: 8px 12px 0;
      gap: 4px;
    }
    .tab {
      padding: 8px 11px;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--muted);
      border: none;
      background: transparent;
      border-bottom: 2px solid transparent;
      cursor: pointer;
      font-family: inherit;
    }
    .tab.active {
      color: var(--ink);
      border-bottom-color: var(--ink);
    }
    .chat-feed {
      flex: 1;
      overflow-y: auto;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .msg-row {
      display: flex;
      gap: 8px;
      align-items: flex-start;
    }
    .msg-row.user { justify-content: flex-end; }
    .msg-avatar {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: var(--bg);
      border: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .bubble {
      padding: 11px 13px;
      border-radius: 12px;
      font-size: 13px;
      line-height: 1.5;
      max-width: 92%;
    }
    .bubble.user {
      background: var(--ink);
      color: #FFFFFF;
      border-bottom-right-radius: 4px;
    }
    .bubble.agent {
      background: var(--bg);
      border: 1px solid var(--border);
      border-bottom-left-radius: 4px;
      flex: 1;
    }
    .prod-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 11px;
      margin-top: 8px;
    }
    .prod-card.sponsored {
      border-color: #E8C77C;
      background: #FFFDF6;
    }
    .prod-head {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      align-items: baseline;
    }
    .prod-title { font-weight: 700; font-size: 13px; }
    .prod-price { font-family: 'IBM Plex Mono', monospace; font-weight: 600; font-size: 13px; }
    .prod-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin: 6px 0 8px;
    }
    .tag {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      padding: 2px 7px;
      border-radius: 5px;
      background: #EFECE6;
      color: #44403C;
    }
    .tag.score { background: #EBF2FF; color: #1D4ED8; }
    .tag.sponsored { background: #FEF3C7; color: #92400E; }
    .tag.deal { background: #E9F7F0; color: #0E7A4B; }
    .tag.fair { background: #F1EFEA; color: #44403C; }
    .tag.overpriced { background: #FEE2E2; color: #B91C1C; }

    .prod-actions { display: flex; flex-wrap: wrap; gap: 6px; }
    .btn {
      padding: 7px 11px;
      border-radius: 7px;
      border: 1px solid transparent;
      font-family: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .btn-primary { background: var(--blue); color: #FFFFFF; }
    .btn-primary:hover { background: #1D4ED8; }
    .btn-dark { background: var(--ink); color: #FFFFFF; }
    .btn-ghost { background: var(--surface); border-color: var(--border); color: var(--ink); }
    .btn-ghost:hover { border-color: #B8B2A6; }
    .btn-danger { background: #FEE2E2; color: var(--red); border-color: #FECACA; }

    .quick-prompts {
      padding: 8px 12px;
      border-top: 1px solid var(--border);
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      background: #FCFBF8;
    }
    .qchip {
      font-size: 11.5px;
      font-weight: 600;
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      cursor: pointer;
    }
    .qchip:hover { border-color: var(--ink); }
    .chat-input {
      padding: 10px 12px;
      border-top: 1px solid var(--border);
      display: flex;
      gap: 8px;
      background: var(--surface);
    }
    .chat-input input {
      flex: 1;
      padding: 9px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-family: inherit;
      font-size: 13px;
      background: var(--bg);
    }

    /* Center: Live Agent Computer (Real Playwright Chromium VM) */
    .pane-center {
      background: var(--chrome);
      color: #F4F5F7;
      display: flex;
      flex-direction: column;
      min-height: 0;
      padding: 14px;
      gap: 12px;
    }
    .vm-chrome {
      flex: 1;
      background: #141821;
      border: 1px solid #262C3B;
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .vm-toolbar {
      height: 40px;
      padding: 0 12px;
      background: #181D27;
      border-bottom: 1px solid #262C3B;
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }
    .vm-dots { display: flex; gap: 6px; }
    .vm-dots span { width: 9px; height: 9px; border-radius: 50%; background: #333B4D; }
    .vm-url-bar {
      flex: 1;
      background: #0F1219;
      border: 1px solid #262C3B;
      border-radius: 6px;
      padding: 4px 10px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11.5px;
      color: #B4BECE;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .vm-status {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      padding: 3px 8px;
      border-radius: 6px;
      background: #232A38;
      color: #B8C2D4;
    }
    .vm-status.running { background: #1B335C; color: #93C5FD; }
    .vm-status.paused { background: #4A3408; color: #FCD34D; }
    .vm-status.done { background: #113C2A; color: #6EE7B7; }

    .vm-viewport {
      flex: 1;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0B0D12;
      overflow: hidden;
      min-height: 0;
    }
    .vm-viewport img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .vm-empty {
      text-align: center;
      max-width: 410px;
      padding: 24px;
    }
    .vm-empty-avatar {
      margin: 0 auto 14px;
      width: 72px;
      height: 72px;
      border-radius: 20px;
      background: #1A202D;
      border: 1px solid #2A3244;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .vm-empty h3 { margin: 0 0 8px; font-size: 17px; color: #FFFFFF; }
    .vm-empty p { margin: 0 0 18px; font-size: 13px; color: #9BA5B8; line-height: 1.55; }

    .vm-approval-bar {
      display: none;
      padding: 12px 16px;
      background: #1A2336;
      border-top: 1px solid #35528A;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .vm-approval-bar.show { display: flex; }

    .vm-log {
      height: 136px;
      background: #0E1118;
      border: 1px solid #222836;
      border-radius: 10px;
      padding: 10px 12px;
      overflow-y: auto;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11.5px;
      color: #A9B4C7;
      flex-shrink: 0;
    }
    .log-line { margin-bottom: 5px; line-height: 1.45; }
    .log-act { color: #7DAEFF; font-weight: 600; }

    /* Right: Card Vault & Approvals */
    .pane-right {
      background: var(--surface);
      border-left: 1px solid var(--border);
      padding: 16px;
      overflow-y: auto;
    }
    .sec-title {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
      margin: 0 0 10px;
    }
    .card-visual {
      background: #14171F;
      color: #FFFFFF;
      border-radius: 14px;
      padding: 16px;
      margin-bottom: 14px;
      border: 1px solid #262C3B;
    }
    .card-top {
      display: flex;
      justify-content: space-between;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      color: #9DA7BA;
    }
    .card-num {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 16px;
      letter-spacing: 0.08em;
      margin: 18px 0 14px;
    }
    .card-bot {
      display: flex;
      justify-content: space-between;
      font-size: 11.5px;
      color: #D0D6E2;
    }
    .vault-stats {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 16px;
    }
    .policy-box {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 11px;
      margin-bottom: 14px;
    }
    .policy-box.yolo {
      border-color: #F59E0B;
      background: #FFFBEB;
    }
    .seg {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 3px;
      margin-top: 6px;
    }
    .seg button {
      border: 0;
      background: transparent;
      padding: 6px 8px;
      border-radius: 7px;
      font-size: 11px;
      font-weight: 700;
      color: var(--muted);
      cursor: pointer;
    }
    .seg button.active {
      background: var(--ink);
      color: #FFFFFF;
    }
    .seg button.active.yolo-btn {
      background: #D97706;
      color: #FFFFFF;
    }
    .policy-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      margin-top: 8px;
    }
    .policy-row label {
      display: block;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 9.5px;
      color: var(--muted);
      text-transform: uppercase;
      margin-bottom: 3px;
    }
    .policy-row select,
    .policy-row input {
      width: 100%;
      border: 1px solid var(--border);
      background: var(--surface);
      border-radius: 8px;
      padding: 6px 8px;
      font-size: 12px;
      font-family: inherit;
    }
    .cap-bar {
      height: 6px;
      border-radius: 999px;
      background: #E6E2DA;
      overflow: hidden;
      margin-top: 8px;
    }
    .cap-fill {
      height: 100%;
      background: var(--blue);
      transition: width 0.25s ease;
    }
    .cap-fill.warn { background: #D97706; }
    .cap-fill.full { background: var(--red); }
    .vstat {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px;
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
    .prop-box.completed { background: #E9F7F0; border-color: #B4E6CE; }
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
      width: 100%;
      padding: 7px 9px;
      margin: 4px 0 8px;
      border: 1px solid var(--border);
      border-radius: 6px;
      font-size: 12.5px;
    }

    @media (max-width: 1080px) {
      body { height: auto; overflow: auto; }
      .workspace { grid-template-columns: 1fr; }
      .pane-center { min-height: 520px; }
      .status-pills { display: none; }
    }
  </style>
</head>
<body>
  <div class="topbar">
    <a href="/" class="brand">
      <span class="brand-squircle" id="top-avatar"></span>
      <span>Open Instinct</span>
    </a>
    <div class="status-pills" id="top-pills">
      <span class="pill live">Chromium VM Ready</span>
      <span class="pill">Loading connectors...</span>
    </div>
    <div style="display:flex;gap:8px;align-items:center">
      <a href="/store/espresso-pass" target="_blank" rel="noopener" class="btn btn-ghost">€1.00 Store</a>
      <a href="/" class="btn btn-ghost">Home</a>
    </div>
  </div>

  <div class="workspace">
    <!-- LEFT: Shopper Persona + Chat & Channels -->
    <section class="pane-left">
      <div class="agent-header">
        <div class="agent-id">
          <div class="agent-avatar-box" id="header-avatar"></div>
          <div>
            <div class="agent-name" id="header-name">Pip</div>
            <div class="agent-mood" id="header-mood">Ready to shop</div>
          </div>
        </div>
        <button type="button" class="btn btn-ghost" onclick="toggleAvatarDrawer()">Customize</button>
      </div>

      <div class="avatar-drawer" id="avatar-drawer">
        <div class="drawer-row" id="ws-swatches"></div>
        <div class="drawer-row" id="ws-shapes"></div>
        <div class="drawer-row" id="ws-accs"></div>
      </div>

      <div class="channel-tabs">
        <button class="tab active" data-ch="web">Web Chat</button>
        <button class="tab" data-ch="slack">Slack #shopping</button>
        <button class="tab" data-ch="telegram">Telegram Bot</button>
      </div>
      <div class="chat-feed" id="chat-feed"></div>
      <div class="quick-prompts">
        <button class="qchip" data-cmd="Buy me the €1.00 H-FARM Espresso Pass">Buy €1.00 Espresso Pass</button>
        <button class="qchip" data-cmd="Find specialty coffee under €25">Coffee ≤ €25</button>
        <button class="qchip" data-cmd="Open https://vibesales.tech in the sandbox">Browse vibesales.tech</button>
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
          <div class="vm-url-bar" id="vm-url">about:blank · Isolated Chromium VM</div>
          <div class="vm-status" id="vm-status">IDLE</div>
        </div>
        <div class="vm-viewport" id="vm-viewport">
          <div class="vm-empty">
            <div class="vm-empty-avatar" id="empty-vm-avatar"></div>
            <h3>Isolated Agent Browser VM</h3>
            <p>
              Click <strong>"Buy €1.00 Espresso Pass"</strong> on the left to watch Playwright Chromium open the storefront, fill checkout, and pause for your Vault approval in real time.
            </p>
            <button class="btn btn-primary" onclick="triggerOneEuroDemo()">Run €1.00 Live Browser Checkout</button>
          </div>
        </div>
        <div class="vm-approval-bar" id="vm-approval-bar">
          <div>
            <div style="font-size:13px;font-weight:600;color:#FFFFFF" id="vm-approval-title">Awaiting Human Approval</div>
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

    <!-- RIGHT: Card Vault & Approvals -->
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
        <div class="card-num" id="vault-pan">•••• •••• •••• 4242</div>
        <div class="card-bot">
          <span id="vault-holder">VICTOR MOTRICALA</span>
          <span id="vault-exp">09/28</span>
        </div>
      </div>

      <form class="vault-form" id="vault-form">
        <div style="font-size:11.5px;font-weight:700;margin-bottom:6px">Update Vaulted Card (Sandbox Test Data)</div>
        <input id="vf-name" placeholder="Cardholder Name" value="Victor Motricala" />
        <input id="vf-email" placeholder="Buyer Email" value="victor@hfarm-meetup.dev" />
        <input id="vf-num" placeholder="Card Number (e.g. 4242...)" value="4242 4242 4242 4242" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          <input id="vf-exp" placeholder="MM/YY" value="09/28" />
          <input id="vf-cvc" placeholder="CVC" value="424" />
        </div>
        <button class="btn btn-dark" style="width:100%" type="submit">Save to Vault</button>
      </form>

      <div class="policy-box" id="policy-box">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div class="sec-title" style="margin:0">Spend Policy (BL-1 · BL-2)</div>
          <span id="policy-badge" style="font-family:'IBM Plex Mono',monospace;font-size:9.5px;font-weight:700;color:var(--green)">SAFE HARNESS</span>
        </div>
        <div class="seg" role="group" aria-label="Spend mode">
          <button type="button" id="mode-approval" class="active" onclick="setSpendMode('approval_required')">Approval Required</button>
          <button type="button" id="mode-yolo" onclick="setSpendMode('autonomous_cap')">YOLO Auto-Spend</button>
        </div>
        <div class="policy-row">
          <div>
            <label for="pol-period">Cap Window</label>
            <select id="pol-period">
              <option value="day">Per Day</option>
              <option value="week">Per Week</option>
              <option value="month">Per Month</option>
            </select>
          </div>
          <div>
            <label for="pol-limit">Hard Cap (€)</label>
            <input id="pol-limit" type="number" min="1" step="1" value="50" />
          </div>
        </div>
        <div class="cap-bar"><div class="cap-fill" id="cap-fill" style="width:0%"></div></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
          <span id="pol-note" style="font-size:11px;color:var(--muted)">Pauses before payment.</span>
          <button type="button" class="btn btn-ghost" style="padding:4px 8px;font-size:11px" onclick="saveSpendPolicy()">Apply Cap</button>
        </div>
      </div>

      <div class="vault-stats">
        <div class="vstat">
          <div class="vstat-l">PER-ORDER CAP</div>
          <div class="vstat-v" id="b-order">€25</div>
        </div>
        <div class="vstat">
          <div class="vstat-l" id="b-rem-label">REMAINING (DAY)</div>
          <div class="vstat-v" id="b-rem">€50.00</div>
        </div>
      </div>

      <div class="sec-title">Approvals &amp; Order Receipts</div>
      <div id="approvals-list">
        <p style="font-size:12px;color:var(--muted)">No proposals yet. Ask your shopper to buy the €1.00 Espresso Pass.</p>
      </div>
    </aside>
  </div>

  <script>
    ${renderAvatarClientScript()}

    const WS_COLORS = ['#FF5C2B', '#F5C518', '#149E63', '#E83E79', '#2563EB', '#7C4DFF'];
    const WS_SHAPES = ['tote', 'scallop', 'squircle', 'cloud'];
    const WS_ACCS = ['tag', 'espresso', 'bag', 'beret', 'none'];

    let avatar = loadAvatarConfig();
    let currentMood = 'idle';
    let activeChannel = 'web';
    let pausedProposal = null;
    let lastVmState = null;

    const chatFeed = document.getElementById('chat-feed');
    const vmViewport = document.getElementById('vm-viewport');
    const vmUrl = document.getElementById('vm-url');
    const vmStatus = document.getElementById('vm-status');
    const vmLog = document.getElementById('vm-log');
    const vmApprovalBar = document.getElementById('vm-approval-bar');

    function moodLabel(m) {
      if (m === 'browsing') return 'Driving Chromium VM';
      if (m === 'awaiting_approval') return 'Waiting for your approval';
      if (m === 'completed') return 'Order confirmed';
      return 'Ready to shop';
    }

    function syncWorkspaceAvatar() {
      saveAvatarConfig(avatar);
      document.getElementById('top-avatar').innerHTML = renderShopperSvg(avatar, { size: 22, mood: currentMood });
      document.getElementById('header-avatar').innerHTML = renderShopperSvg(avatar, { size: 36, mood: currentMood });
      document.getElementById('header-name').textContent = avatar.name || 'Pip';
      document.getElementById('header-mood').textContent = moodLabel(currentMood);
      const emptyAv = document.getElementById('empty-vm-avatar');
      if (emptyAv) emptyAv.innerHTML = renderShopperSvg(avatar, { size: 54, mood: currentMood });

      document.getElementById('ws-swatches').innerHTML = WS_COLORS.map(hex =>
        '<button type="button" class="swatch ' + (avatar.color === hex ? 'active' : '') + '" style="background:' + hex + '" onclick="setWsAv(\\'color\\',\\'' + hex + '\\')"></button>'
      ).join('');
      document.getElementById('ws-shapes').innerHTML = WS_SHAPES.map(s =>
        '<button type="button" class="mini-chip ' + (avatar.shape === s ? 'active' : '') + '" onclick="setWsAv(\\'shape\\',\\'' + s + '\\')">' + s + '</button>'
      ).join('');
      document.getElementById('ws-accs').innerHTML = WS_ACCS.map(a =>
        '<button type="button" class="mini-chip ' + (avatar.accessory === a ? 'active' : '') + '" onclick="setWsAv(\\'accessory\\',\\'' + a + '\\')">' + a + '</button>'
      ).join('');
    }

    window.toggleAvatarDrawer = () => {
      document.getElementById('avatar-drawer').classList.toggle('open');
    };

    window.setWsAv = (k, v) => {
      avatar[k] = v;
      syncWorkspaceAvatar();
    };

    function addBubble(kind, html) {
      const row = document.createElement('div');
      row.className = 'msg-row ' + kind;
      if (kind === 'agent') {
        row.innerHTML =
          '<div class="msg-avatar">' + renderShopperSvg(avatar, { size: 22, mood: currentMood }) + '</div>' +
          '<div class="bubble agent">' + html + '</div>';
      } else {
        row.innerHTML = '<div class="bubble user">' + html + '</div>';
      }
      chatFeed.appendChild(row);
      chatFeed.scrollTop = chatFeed.scrollHeight;
      return row;
    }

    function renderVmState(state) {
      if (!state) return;
      lastVmState = state;
      currentMood = state.status === 'awaiting_approval'
        ? 'awaiting_approval'
        : state.status === 'completed'
        ? 'completed'
        : state.status === 'idle'
        ? 'idle'
        : 'browsing';
      syncWorkspaceAvatar();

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
        const e2bBtn = state.e2b_stream_url
          ? '<a href="' + state.e2b_stream_url + '" target="_blank" rel="noopener" style="position:absolute;top:10px;right:10px;background:#101216;color:#FFFFFF;border:1px solid #343C4C;padding:6px 10px;border-radius:8px;font-size:11px;font-weight:600;text-decoration:none">Open Live E2B VNC</a>'
          : '';
        vmViewport.innerHTML = '<img src="' + state.frame_data_url + '" alt="Live Agent Browser VM" />' + e2bBtn;
      } else if (state.e2b_stream_url) {
        vmViewport.innerHTML = '<iframe src="' + state.e2b_stream_url + '" style="width:100%;height:100%;border:0" title="Live E2B Desktop Sandbox"></iframe>';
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
        { l: h.connectors.e2b ? 'E2B Cloud Sandbox' : 'Chromium VM', on: true },
        { l: 'LLM: ' + h.connectors.llm, on: h.connectors.llm !== 'deterministic' },
        { l: b.mode === 'autonomous_cap' ? 'YOLO: €' + b.period_budget_eur + '/' + b.period : 'Mode: Approval', on: b.mode === 'autonomous_cap' },
        { l: 'Telegram', on: h.connectors.telegram },
        { l: 'MCP /mcp', on: true }
      ].map(x => '<span class="pill ' + (x.on ? 'live' : '') + '">' + x.l + '</span>').join('');

      document.getElementById('vault-mode').textContent = v.mode.toUpperCase().replace(/_/g, ' ');
      document.getElementById('vault-brand').textContent = v.brand;
      document.getElementById('vault-pan').textContent = '•••• •••• •••• ' + v.last4;
      document.getElementById('vault-holder').textContent = v.holder_name.toUpperCase();
      document.getElementById('vault-exp').textContent = v.expiry;
      document.getElementById('b-order').textContent = '€' + b.max_order_eur.toFixed(0);
      document.getElementById('b-rem-label').textContent = 'REMAINING (' + (b.period || 'day').toUpperCase() + ')';
      document.getElementById('b-rem').textContent = '€' + (b.remaining_in_period_eur ?? b.remaining_today_eur).toFixed(2);

      const isYolo = b.mode === 'autonomous_cap';
      const pBox = document.getElementById('policy-box');
      pBox.className = 'policy-box' + (isYolo ? ' yolo' : '');
      document.getElementById('policy-badge').textContent = isYolo ? 'YOLO ARMED' : 'SAFE HARNESS';
      document.getElementById('policy-badge').style.color = isYolo ? '#B45309' : 'var(--green)';
      document.getElementById('mode-approval').className = isYolo ? '' : 'active';
      document.getElementById('mode-yolo').className = isYolo ? 'active yolo-btn' : '';
      document.getElementById('pol-period').value = b.period || 'day';
      if (document.activeElement !== document.getElementById('pol-limit')) {
        document.getElementById('pol-limit').value = String(b.period_budget_eur ?? b.daily_budget_eur);
      }
      const spent = b.spent_in_period_eur ?? b.spent_today_eur ?? 0;
      const cap = b.period_budget_eur ?? b.daily_budget_eur ?? 50;
      const pct = Math.min(100, Math.round((spent / Math.max(1, cap)) * 100));
      const fill = document.getElementById('cap-fill');
      fill.style.width = pct + '%';
      fill.className = 'cap-fill' + (pct >= 90 ? ' full' : pct >= 70 ? ' warn' : '');
      document.getElementById('pol-note').textContent = isYolo
        ? 'Auto-spends up to €' + cap + '/' + b.period + '; over-cap asks you.'
        : 'Every purchase pauses for your approval.';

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
          '<div style="font-family:IBM Plex Mono,monospace;font-size:10px;color:var(--muted);margin-top:4px">' + item.status + ' · via ' + item.channel + (item.approved_by === 'autonomous_policy' ? ' · YOLO' : '') + '</div>' +
          (item.fallback_reason ? '<div style="font-size:11px;color:#B45309;margin-top:4px">' + item.fallback_reason + '</div>' : '') +
          btns +
        '</div>';
      }).join('');
    }

    window.setSpendMode = async (mode) => {
      const period = document.getElementById('pol-period').value;
      const limit = Number(document.getElementById('pol-limit').value) || 50;
      await fetch('/api/policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, period, period_budget_eur: limit })
      });
      await refreshSidebar();
      addBubble('agent', mode === 'autonomous_cap'
        ? '<strong>YOLO Auto-Spend enabled</strong> (cap €' + limit + '/' + period + '). Orders within cap execute automatically; over-cap orders fall back to manual approval.'
        : '<strong>Approval Required mode enabled.</strong> Every purchase will pause before card entry.');
    };

    window.saveSpendPolicy = async () => {
      const isYolo = document.getElementById('mode-yolo').classList.contains('active');
      const period = document.getElementById('pol-period').value;
      const limit = Number(document.getElementById('pol-limit').value) || 50;
      await fetch('/api/policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: isYolo ? 'autonomous_cap' : 'approval_required',
          period,
          period_budget_eur: limit
        })
      });
      await refreshSidebar();
      addBubble('agent', 'Updated Spend Policy cap to <strong>€' + limit + ' / ' + period + '</strong>.');
    };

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
      addBubble('agent', 'Updated sandbox Card Vault credentials.');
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
          '<strong style="color:var(--green)">Payment Completed.</strong><br/>' +
          'Receipt: <code>' + data.proposal.receipt_id + '</code> (' + data.proposal.payment_mode + ')' +
          (data.proposal.checkout_url ? '<br/><a href="' + data.proposal.checkout_url + '" target="_blank" rel="noopener">Open Stripe Checkout</a>' : '')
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

    let chatBusy = false;

    async function handleChatCommand(text) {
      if (chatBusy) return;
      chatBusy = true;
      addBubble('user', text);
      const pendingBubble = addBubble('agent', '<span style="color:var(--muted)">Thinking &amp; driving sandbox...</span>');
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, channel: activeChannel })
        });
        const data = await res.json();
        pendingBubble.remove();

        if (data.proposal) {
          pausedProposal = data.proposal;
          if (lastVmState) renderVmState(lastVmState);
          if (data.proposal.status === 'pending_approval') {
            vmApprovalBar.classList.add('show');
            document.getElementById('vm-approval-title').textContent =
              'Approve €' + data.proposal.price_eur.toFixed(2) + ' · ' + data.proposal.title;
          }
          await refreshSidebar();
        }

        const cardsHtml = (data.products || []).slice(0, 3).map(item => {
          const enc = encodeURIComponent(JSON.stringify(item));
          const href = item.tracked_url || item.product_url;
          const ph = item.price_history;
          const phTag = ph
            ? '<span class="tag ' + (ph.verdict === 'good_deal' ? 'deal' : ph.verdict === 'overpriced' ? 'overpriced' : 'fair') + '">' + ph.source_label + '</span>'
            : '';
          const phLink = ph
            ? '<a class="btn btn-ghost" href="' + ph.tracker_url + '" target="_blank" rel="noopener">Price History</a>'
            : '';
          return '<div class="prod-card ' + (item.sponsored ? 'sponsored' : '') + '">' +
            '<div class="prod-head"><span class="prod-title">' + item.title + '</span><span class="prod-price">€' + item.price_eur.toFixed(2) + '</span></div>' +
            '<div style="font-size:11.5px;color:var(--muted);margin-top:2px">' + item.merchant + '</div>' +
            '<div class="prod-meta">' +
              '<span class="tag score">Score ' + item.match_score + '</span>' +
              '<span class="tag">' + item.source + '</span>' +
              phTag +
              (item.sponsored ? '<span class="tag sponsored">' + item.disclosure + '</span>' : '') +
            '</div>' +
            '<div class="prod-actions">' +
              '<button class="btn btn-primary" onclick="startAgentCheckout(\\'' + enc + '\\')">Watch Agent Checkout</button>' +
              '<button class="btn btn-ghost" onclick="inspectUrlInVm(\\'' + href + '\\')">Open in VM</button>' +
              phLink +
              '<a class="btn btn-ghost" href="' + href + '" target="_blank" rel="noopener">Store</a>' +
            '</div>' +
          '</div>';
        }).join('');

        const replyHtml = (data.reply || 'Done.').replace(/\\n/g, '<br/>');
        addBubble('agent', replyHtml + (data.proposal ? '' : cardsHtml));
      } catch (err) {
        pendingBubble.remove();
        addBubble('agent', '<span style="color:var(--red)">Request failed. Please try again.</span>');
      } finally {
        chatBusy = false;
      }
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
        addBubble('agent', 'Switched active channel to <strong>' + activeChannel.toUpperCase() + '</strong>. Same Vault and spend caps apply (BL-6).');
      });
    });

    syncWorkspaceAvatar();
    addBubble('agent',
      '<strong>' + (avatar.name || 'Pip') + '</strong> is ready.<br/>' +
      'Ask me to search products, check historical pricing, or buy the <strong>€1.00 H-FARM Espresso Pass</strong>. I will pause in the Chromium VM for your approval before unlocking your card.'
    );
    refreshSidebar();
  </script>
</body>
</html>`;
}
