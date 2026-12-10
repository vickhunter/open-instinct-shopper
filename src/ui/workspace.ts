import { renderAvatarClientScript } from "./avatar.js";
import { DESIGN_FONTS_LINK, SHARED_TOKENS_CSS } from "./theme.js";

/**
 * 02 — Live Shopping Workspace (Frame kNi_2m3yQ2)
 * Operational control room: live browser computer, evidence timeline,
 * butter-yellow payment boundary (Hold to approve / Decline), active boundaries,
 * 90-day price evidence sparkline, and Approval vs YOLO Auto-Spend policy.
 */
export function renderWorkspaceHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Open Instinct — Live Shopping Workspace</title>
  ${DESIGN_FONTS_LINK}
  <style>
    ${SHARED_TOKENS_CSS}
    body { overflow-x: hidden; }
    .ws-grid {
      display: grid;
      grid-template-columns: 340px minmax(0, 1fr) 340px;
      min-height: calc(100vh - 60px);
    }
    .rail-left, .rail-right {
      padding: 14px;
      border-right: 1px solid var(--border);
      background: var(--paper);
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
      height: calc(100vh - 60px);
    }
    .rail-left { overflow: hidden; }
    .rail-right { border-right: 0; border-left: 1px solid var(--border); }
    .center-stage {
      padding: 16px 20px;
      background: var(--paper);
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 14px;
    }
    .pip-card {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .pip-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .pip-id { display: flex; align-items: center; gap: 10px; }
    .pip-avatar-slot {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: var(--paper);
      border: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .trait-row { display: flex; flex-wrap: wrap; gap: 6px; }
    .trait {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
    }
    .trait.on { background: #FDECE6; border-color: #F6C5B5; color: var(--terracotta-dark); }

    .drawer {
      display: none;
      border-top: 1px solid var(--border);
      padding-top: 10px;
      margin-top: 4px;
    }
    .drawer.open { display: block; }
    .swatch-row { display: flex; gap: 6px; flex-wrap: wrap; margin: 6px 0 8px; }
    .swatch {
      width: 24px; height: 24px; border-radius: 999px; border: 2px solid transparent; cursor: pointer;
    }
    .swatch.active { border-color: var(--ink); }
    .mini-chip {
      padding: 4px 8px; border-radius: 7px; border: 1px solid var(--border); background: var(--surface);
      font-size: 11px; font-weight: 600; cursor: pointer; color: var(--muted);
    }
    .mini-chip.active { background: var(--ink); border-color: var(--ink); color: #FFFFFF; }

    .seg-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 3px;
    }
    .seg-3 button {
      border: 0; background: transparent; padding: 6px 4px; border-radius: 7px;
      font-size: 11.5px; font-weight: 600; color: var(--muted); cursor: pointer;
    }
    .seg-3 button.active { background: var(--ink); color: #FFFFFF; }

    .chat-box {
      display: flex;
      gap: 6px;
      margin-top: 8px;
    }
    .chat-box input {
      flex: 1;
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      padding: 8px 10px;
      font-size: 12.5px;
      background: var(--paper);
    }
    .intent-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      margin-top: 8px;
    }
    .intent-btn {
      padding: 8px 9px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface);
      font-size: 11.5px;
      font-weight: 600;
      text-align: left;
      cursor: pointer;
      color: var(--ink);
      text-decoration: none;
      display: block;
    }
    .intent-btn:hover { background: var(--surface-soft); }
    .intent-btn.primary {
      grid-column: 1 / -1;
      background: var(--ink);
      border-color: var(--ink);
      color: #FFFFFF;
    }
    .intent-btn.primary:hover { background: #2A2623; }

    .chat-panel {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      padding: 0;
      overflow: hidden;
    }
    .chat-panel-head {
      padding: 10px 12px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--surface);
    }
    .readout-feed {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
      padding: 12px;
    }
    .chat-composer-dock {
      border-top: 1px solid var(--border);
      padding: 10px 12px 12px;
      background: var(--paper);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .chip-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .chip-mini {
      padding: 4px 8px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }
    .chip-mini:hover { border-color: var(--ink); }
    .chip-mini.primary { background: var(--ink); border-color: var(--ink); color: #FFFFFF; }
    .msg-bubble {
      padding: 9px 11px;
      border-radius: 12px;
      font-size: 12.5px;
      line-height: 1.48;
      border: 1px solid var(--border);
      background: var(--surface);
      max-width: 92%;
    }
    .msg-bubble.user {
      background: var(--ink);
      border-color: var(--ink);
      color: #FFFFFF;
      align-self: flex-end;
    }
    .prod-mini {
      margin-top: 8px;
      padding: 8px;
      border-radius: 9px;
      background: var(--paper);
      border: 1px solid var(--border);
    }
    .prod-mini.sponsored { background: #FFFBF0; border-color: var(--butter-border); }

    .kv-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 5px 0;
      border-bottom: 1px solid var(--border);
      font-size: 12px;
    }
    .kv-row:last-child { border-bottom: 0; }
    .kv-row span { color: var(--muted); }
    .kv-row strong { font-family: 'IBM Plex Mono', monospace; font-size: 11.5px; }

    /* Center Stage */
    .run-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .run-head h1 {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 24px;
      font-weight: 600;
      margin: 0;
      display: inline-flex;
      align-items: baseline;
      gap: 10px;
    }
    .vm-shell {
      background: var(--vm-bg);
      border: 1px solid var(--vm-border);
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 14px 36px rgba(20,18,16,0.12);
    }
    .vm-bar {
      height: 38px;
      background: var(--vm-chrome);
      border-bottom: 1px solid var(--vm-border);
      padding: 0 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .vm-dots { display: flex; gap: 6px; }
    .vm-dots span { width: 9px; height: 9px; border-radius: 999px; background: #3D3833; }
    .vm-url {
      flex: 1;
      text-align: center;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11.5px;
      color: #B4ACA2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .vm-status-pill {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10px;
      padding: 3px 9px;
      border-radius: 999px;
      background: #2A2622;
      color: #D7D0C6;
    }
    .vm-status-pill.paused { background: var(--butter); color: var(--butter-ink); }
    .vm-status-pill.done { background: var(--mint); color: var(--mint-ink); }
    .vm-status-pill.running { background: var(--blue-soft); color: var(--blue-ink); }

    .vm-viewport {
      position: relative;
      background: #141312;
      min-height: 410px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .vm-viewport img { width: 100%; height: auto; display: block; }
    .vm-mode-switch {
      display: inline-flex;
      background: var(--paper-2);
      border: 1px solid var(--line);
      border-radius: 999px;
      padding: 2px;
      gap: 2px;
    }
    .vm-mode-btn {
      border: 0;
      background: transparent;
      color: var(--muted);
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      font-weight: 600;
      padding: 5px 10px;
      border-radius: 999px;
      cursor: pointer;
    }
    .vm-mode-btn.active {
      background: var(--ink);
      color: #FFFFFF;
    }
    .e2b-nav-bar {
      display: none;
      background: #1B1917;
      border-bottom: 1px solid #2D2A26;
      padding: 8px 12px;
      gap: 8px;
      align-items: center;
    }
    .e2b-nav-bar.show { display: flex; }
    .e2b-nav-bar input {
      flex: 1;
      background: #262320;
      border: 1px solid #3A3530;
      color: #F4EFE6;
      border-radius: 7px;
      padding: 6px 10px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11.5px;
    }
    .e2b-stage { position: relative; width: 100%; height: 520px; background: #0E0D0C; }
    .e2b-stage iframe { width: 100%; height: 100%; border: 0; display: block; }
    .e2b-shield {
      position: absolute;
      inset: 0;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: flex-end;
      justify-content: flex-end;
      padding: 12px;
    }
    .e2b-shield.hidden { display: none; }
    .e2b-shield-pill {
      background: rgba(20, 18, 16, 0.85);
      color: #F4EFE6;
      border: 1px solid #3D3833;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      padding: 6px 10px;
      border-radius: 8px;
    }
    .vm-empty {
      text-align: center;
      padding: 40px 24px;
      max-width: 440px;
      color: #D9D3C8;
    }
    .vm-empty h2 {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 22px;
      margin: 12px 0 8px;
      color: #FFFFFF;
    }
    .vm-empty p { font-size: 13px; color: #A69E93; line-height: 1.5; margin: 0 0 18px; }

    .vm-boundary-bar {
      display: none;
      background: var(--butter);
      border-top: 1px solid var(--butter-border);
      padding: 12px 16px;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .vm-boundary-bar.show { display: flex; }

    .timeline-box {
      background: var(--vm-bg);
      border: 1px solid var(--vm-border);
      border-radius: 14px;
      padding: 14px 16px;
      color: #E7E2D8;
    }
    .tl-head {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10px;
      color: #8F877D;
      letter-spacing: 0.06em;
    }
    .tl-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 155px;
      overflow-y: auto;
    }
    .tl-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      padding-bottom: 8px;
      border-bottom: 1px solid #262320;
      font-size: 12.5px;
    }
    .tl-row:last-child { border-bottom: 0; padding-bottom: 0; }
    .tl-sub { display: block; font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; color: #8F877D; margin-top: 2px; }
    .tl-state { font-family: 'IBM Plex Mono', monospace; font-size: 10px; color: #6EE7B7; white-space: nowrap; }

    /* Right Rail: Butter-Yellow Approval Receipt + Dark Vault + Spend Policy + 90d Sparkline */
    .approval-card {
      display: none;
      background: var(--butter);
      border: 1.5px solid var(--butter-border);
      border-radius: 15px;
      padding: 15px;
    }
    .approval-card.show { display: block; }
    .approval-card h3 {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 20px;
      line-height: 1.12;
      margin: 8px 0 10px;
    }
    .approval-table {
      background: rgba(255,255,255,0.88);
      border: 1px solid var(--butter-border);
      border-radius: 10px;
      padding: 8px 11px;
      margin-bottom: 8px;
    }
    .hold-btn {
      position: relative;
      overflow: hidden;
      flex: 1;
      background: var(--terracotta);
      color: #FFFFFF;
      border: 0;
      border-radius: 999px;
      padding: 10px 14px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      user-select: none;
    }
    .hold-btn .hold-fill {
      position: absolute;
      inset: 0;
      width: 0%;
      background: rgba(20, 18, 16, 0.25);
      transition: width 0.05s linear;
      pointer-events: none;
    }
    .hold-btn span { position: relative; z-index: 1; }

    .vault-card {
      background: linear-gradient(135deg, #211E1B 0%, #141210 100%);
      color: #FFFFFF;
      border-radius: 14px;
      padding: 15px;
    }
    .vault-num {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 15px;
      letter-spacing: 0.08em;
      margin: 14px 0 12px;
    }
    .vault-form { display: none; margin-top: 10px; }
    .vault-form.open { display: block; }
    .vault-form input {
      width: 100%; border: 1px solid var(--border); border-radius: 8px; padding: 7px 9px;
      font-size: 12px; margin-bottom: 6px; background: var(--surface);
    }

    .policy-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px;
    }
    .policy-card.yolo { background: #FFFBEB; border-color: #F59E0B; }
    .seg-2 {
      display: grid; grid-template-columns: 1fr 1fr; gap: 4px;
      background: var(--paper); border: 1px solid var(--border); border-radius: 9px; padding: 3px; margin-top: 8px;
    }
    .seg-2 button {
      border: 0; background: transparent; padding: 6px; border-radius: 7px; font-size: 11px; font-weight: 700; color: var(--muted); cursor: pointer;
    }
    .seg-2 button.active { background: var(--ink); color: #FFFFFF; }
    .seg-2 button.active.yolo-btn { background: #D97706; color: #FFFFFF; }
    .pol-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
    .pol-grid select, .pol-grid input {
      width: 100%; border: 1px solid var(--border); border-radius: 8px; padding: 6px 8px; font-size: 12px; background: var(--surface);
    }
    .cap-bar { height: 6px; border-radius: 999px; background: #E6E0D4; overflow: hidden; margin-top: 8px; }
    .cap-fill { height: 100%; background: var(--mint-ink); transition: width 0.25s ease; }
    .cap-fill.warn { background: #D97706; }
    .cap-fill.full { background: var(--danger); }

    .metric-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .metric-box { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 10px 12px; }
    .metric-val { font-size: 17px; font-weight: 700; margin-top: 4px; }

    .prop-item {
      background: var(--surface); border: 1px solid var(--border); border-radius: 11px; padding: 10px 11px; font-size: 12px; margin-bottom: 8px;
    }
    .prop-item.completed { border-color: var(--mint-border); background: #F5FCF8; }

    @media (max-width: 1120px) {
      .ws-grid { grid-template-columns: 1fr; }
      .rail-left, .rail-right { max-height: none; border: 0; border-bottom: 1px solid var(--border); }
    }
  </style>
</head>
<body>
  <header class="oi-nav">
    <a class="oi-brand" href="/">
      <span class="oi-brand-mark" id="nav-pip"></span>
      <span>Open Instinct</span>
    </a>
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap" id="top-pills">
      <span class="oi-pill mint">system healthy</span>
      <span class="oi-pill">loading connectors</span>
    </div>
    <div style="display:flex;align-items:center;gap:8px">
      <a href="/compare" class="oi-btn oi-btn-paper oi-btn-sm">Compare</a>
      <a href="/merchant" class="oi-btn oi-btn-paper oi-btn-sm">Merchant</a>
      <a href="/store/espresso-pass" target="_blank" rel="noopener" class="oi-btn oi-btn-paper oi-btn-sm">€1 store</a>
      <button type="button" class="oi-btn oi-btn-dark oi-btn-sm" onclick="triggerOneEuroDemo()">New run</button>
    </div>
  </header>

  <main class="ws-grid">
    <!-- LEFT RAIL -->
    <aside class="rail-left">
      <div class="card pip-card">
        <div class="pip-row">
          <div class="pip-id">
            <div class="pip-avatar-slot" id="header-avatar"></div>
            <div>
              <div style="font-weight:700;font-size:15px" id="header-name">Pip</div>
              <div class="mono-label" id="header-mood" style="font-size:10px;color:var(--mint-ink)">READY · STANDING BY</div>
            </div>
          </div>
          <button type="button" class="oi-btn oi-btn-paper oi-btn-sm" onclick="toggleAvatarDrawer()">Customize</button>
        </div>
        <div class="trait-row">
          <span class="trait on">Focused</span>
          <span class="trait">Curious</span>
          <span class="trait">Careful</span>
        </div>
        <div class="drawer" id="avatar-drawer">
          <div class="mono-label">Name</div>
          <input id="ws-name" value="Pip" style="width:100%;margin:4px 0 8px;padding:6px 8px;border:1px solid var(--border);border-radius:8px;font-size:12px" />
          <div class="mono-label">Colorway</div>
          <div class="swatch-row" id="ws-swatches"></div>
          <div class="mono-label">Silhouette</div>
          <div class="swatch-row" id="ws-shapes"></div>
          <div class="mono-label">Accessory</div>
          <div class="swatch-row" id="ws-accs"></div>
        </div>
      </div>

      <div class="seg-3">
        <button type="button" class="tab active" data-ch="web">Web</button>
        <button type="button" class="tab" data-ch="slack">Slack</button>
        <button type="button" class="tab" data-ch="telegram">Telegram</button>
      </div>

      <span id="active-task-text" style="display:none"></span>

      <div class="card chat-panel">
        <div class="chat-panel-head">
          <span class="mono-label">Chat</span>
          <span class="mono-label" style="font-size:9.5px;color:var(--muted)">Cap <strong id="ab-order" style="color:var(--ink)">€25.00</strong> · <strong id="ab-mode" style="color:var(--ink)">approval only</strong></span>
        </div>
        <div class="readout-feed" id="chat-feed"></div>
        <div class="chat-composer-dock">
          <div class="chip-strip">
            <button type="button" class="chip-mini primary qchip" data-cmd="Buy me the €1.00 H-FARM Espresso Pass">Buy €1.00 Espresso Pass</button>
            <button type="button" class="chip-mini qchip" data-cmd="Open https://vibesales.tech in the sandbox">vibesales.tech</button>
            <button type="button" class="chip-mini qchip" data-cmd="Find specialty coffee under €25">Coffee ≤ €25</button>
            <button type="button" class="chip-mini qchip" data-cmd="Check my remaining budget">Budget</button>
          </div>
          <form class="chat-box" id="chat-form" style="margin-top:0">
            <input id="chat-text" type="text" placeholder="Ask Pip to browse or buy..." autocomplete="off" />
            <button class="oi-btn oi-btn-dark oi-btn-sm" type="submit" aria-label="Send">Send</button>
          </form>
        </div>
      </div>
    </aside>

    <!-- CENTER STAGE: BROWSER COMPUTER + EVIDENCE TIMELINE -->
    <section class="center-stage">
      <div class="run-head">
        <h1>
          <span>Live shopping run</span>
          <span class="mono-label" id="run-meta">RUN LIVE · ISOLATED SANDBOX</span>
        </h1>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <div class="vm-mode-switch" role="tablist" aria-label="VM display mode">
            <button type="button" class="vm-mode-btn active" id="mode-playwright" onclick="setVmDisplayMode('playwright')">Fast Browser</button>
            <button type="button" class="vm-mode-btn" id="mode-e2b" onclick="setVmDisplayMode('e2b')">Live Cloud VM (E2B)</button>
          </div>
          <button type="button" id="take-control-btn" class="oi-btn oi-btn-paper oi-btn-sm" onclick="toggleTakeControl()">Take control</button>
          <button type="button" class="oi-btn oi-btn-danger oi-btn-sm" onclick="stopAgentRun()">Stop agent</button>
        </div>
      </div>

      <div class="vm-shell">
        <div class="vm-bar">
          <div class="vm-dots"><span></span><span></span><span></span></div>
          <div class="vm-url" id="vm-url">about:blank · isolated chromium vm</div>
          <span class="vm-status-pill" id="vm-status">IDLE</span>
        </div>
        <div class="e2b-nav-bar" id="e2b-nav-bar">
          <input id="e2b-url-input" value="https://vibesales.tech" placeholder="https://..." onkeydown="if(event.key==='Enter')openUrlInE2b()" />
          <button type="button" class="oi-btn oi-btn-orange oi-btn-sm" onclick="openUrlInE2b()">Open in VM</button>
          <a id="e2b-popout-link" href="#" target="_blank" rel="noopener" class="oi-btn oi-btn-paper oi-btn-sm" style="display:none">Pop out</a>
        </div>
        <div class="vm-viewport" id="vm-viewport">
          <div class="vm-empty">
            <div id="empty-vm-avatar" style="display:inline-flex"></div>
            <h2>Isolated Agent Browser VM</h2>
            <p>Click <strong>Buy €1.00 Espresso Pass</strong> to watch Pip open Caffè H-FARM Roastery, verify the 90-day price baseline, fill checkout details, and pause at the payment boundary.</p>
            <button type="button" class="oi-btn oi-btn-orange" onclick="triggerOneEuroDemo()">Run €1.00 live demo</button>
          </div>
        </div>
        <div class="vm-boundary-bar" id="vm-approval-bar">
          <div>
            <div style="font-size:13px;font-weight:700;color:var(--ink)" id="vm-approval-title">Checkout paused before card entry</div>
            <div class="mono-label" style="font-size:10px;color:var(--butter-ink);margin-top:2px">EXPLICIT HUMAN APPROVAL REQUIRED · PAYMENT BOUNDARY</div>
          </div>
          <div style="display:flex;gap:8px">
            <button type="button" class="oi-btn oi-btn-orange oi-btn-sm" id="vm-approve-btn">Approve &amp; Pay</button>
            <button type="button" class="oi-btn oi-btn-paper oi-btn-sm" id="vm-reject-btn">Decline</button>
          </div>
        </div>
      </div>

      <div class="timeline-box">
        <div class="tl-head">
          <span>RUN TIMELINE</span>
          <span>BROWSER · TOOLS · EVIDENCE</span>
        </div>
        <div class="tl-list" id="vm-log">
          <div class="tl-row">
            <div>Live browser sandbox connected<span class="tl-sub">system · ready for task</span></div>
            <span class="tl-state">READY</span>
          </div>
        </div>
      </div>
    </section>

    <!-- RIGHT RAIL: PAYMENT BOUNDARY + VAULT + SPEND POLICY + EVIDENCE SPARKLINE -->
    <aside class="rail-right">
      <div class="approval-card" id="right-approval-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span class="oi-pill butter" style="font-size:9.5px">APPROVAL REQUIRED</span>
          <span class="mono-label" style="font-size:9.5px;color:var(--butter-ink)">single-use payment lock</span>
        </div>
        <h3 id="ra-title">Buy the H-FARM Espresso Pass?</h3>
        <div class="approval-table">
          <div class="kv-row"><span>Final total</span><strong id="ra-total">€1.00</strong></div>
          <div class="kv-row"><span>Card</span><strong id="ra-card">vault •••• 4242</strong></div>
          <div class="kv-row"><span>Merchant</span><strong id="ra-merchant">Caffè H-FARM</strong></div>
        </div>
        <div class="mono-label" style="font-size:9.5px;color:var(--butter-ink);line-height:1.45;margin-bottom:8px" id="ra-meta">
          PII SHARED: NAME + EMAIL · SUBTOTAL €1.00 + €0.00 FEES
        </div>
        <p style="font-size:11.5px;line-height:1.4;color:var(--butter-ink);margin:0 0 10px" id="ra-note">
          Approving unlocks card •••• 4242 once for this exact checkout. Neither the LLM nor external MCP tools can self-approve.
        </p>
        <div style="display:flex;gap:8px;align-items:center">
          <button type="button" class="hold-btn" id="hold-approve-btn" title="Hold or click to approve exact payment">
            <div class="hold-fill" id="hold-fill"></div>
            <span id="hold-label">Hold to approve</span>
          </button>
          <button type="button" class="oi-btn oi-btn-paper oi-btn-sm" id="ra-decline-btn">Decline</button>
        </div>
        <div style="margin-top:8px;text-align:right">
          <a id="ra-mobile-link" href="/app" target="_blank" rel="noopener" class="mono-label" style="text-decoration:underline;color:var(--butter-ink)">Open mobile approval sheet</a>
        </div>
      </div>

      <div class="vault-card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="mono-label" style="color:#B4ACA2" id="vault-mode">SANDBOX VAULT</span>
          <span class="oi-pill butter" style="font-size:9.5px" id="vault-lock-pill">Locked</span>
        </div>
        <div class="vault-num" id="vault-pan">•••• •••• •••• 4242</div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#D7D0C6">
          <span id="vault-holder">VICTOR MOTRICALA</span>
          <span id="vault-exp">09/28</span>
          <button type="button" onclick="toggleVaultForm()" style="background:transparent;border:1px solid #3D3833;color:#E7E2D8;border-radius:6px;padding:3px 7px;font-size:10.5px;cursor:pointer">Edit</button>
        </div>
        <form class="vault-form" id="vault-form">
          <div class="mono-label" style="color:#B4ACA2;margin:4px 0 6px">Card (Sandbox or Disposable Revolut)</div>
          <input id="vf-name" placeholder="Cardholder Name" value="Victor Motricala" />
          <input id="vf-email" placeholder="Receipt Email" value="victor@hfarm-meetup.dev" />
          <input id="vf-num" placeholder="Card Number (e.g. 4242... or Revolut virtual)" value="4242 4242 4242 4242" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <input id="vf-exp" placeholder="MM/YY" value="09/28" />
            <input id="vf-cvc" placeholder="CVC" value="424" />
          </div>
          <div class="mono-label" style="color:#B4ACA2;margin:6px 0">Shipping Address</div>
          <input id="vf-street" placeholder="Street &amp; Number" value="Via Sile 41, H-FARM Campus" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <input id="vf-city" placeholder="City" value="Roncade (TV)" />
            <input id="vf-postal" placeholder="Postal Code" value="31056" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <input id="vf-country" placeholder="Country" value="Italy" />
            <input id="vf-phone" placeholder="Phone" value="+39 0422 789611" />
          </div>
          <button class="oi-btn oi-btn-orange oi-btn-sm" style="width:100%;margin-top:4px" type="submit">Save Card &amp; Address to Vault</button>
          <div class="mono-label" style="color:#B4ACA2;margin:10px 0 6px">Merchant Login (password stays server-side)</div>
          <input id="vl-domain" placeholder="Site (e.g. vibesales.tech)" />
          <input id="vl-email" placeholder="Account email" />
          <input id="vl-pass" type="password" placeholder="Account password" autocomplete="new-password" />
          <button class="oi-btn oi-btn-sm" style="width:100%;margin-top:4px" type="button" onclick="saveSiteLogin()">Save Merchant Login</button>
          <div id="vl-list" class="mono-label" style="color:#B4ACA2;margin-top:6px"></div>
        </form>
      </div>

      <!-- SPEND POLICY: APPROVAL REQUIRED vs YOLO AUTO-SPEND -->
      <div class="policy-card" id="policy-box">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="mono-label">Spend policy (BL-1 · BL-2)</span>
          <span class="mono-label" id="policy-badge" style="color:var(--mint-ink)">SAFE HARNESS</span>
        </div>
        <div class="seg-2" role="group" aria-label="Spend mode">
          <button type="button" id="mode-approval" class="active" onclick="setSpendMode('approval_required')">Approval Required</button>
          <button type="button" id="mode-yolo" onclick="setSpendMode('autonomous_cap')">YOLO Auto-Spend</button>
        </div>
        <div class="pol-grid">
          <div>
            <div class="mono-label" style="font-size:9px;margin-bottom:3px">Cap Window</div>
            <select id="pol-period">
              <option value="day">Per Day</option>
              <option value="week">Per Week</option>
              <option value="month">Per Month</option>
            </select>
          </div>
          <div>
            <div class="mono-label" style="font-size:9px;margin-bottom:3px">Hard Cap (€)</div>
            <input id="pol-limit" type="number" min="1" step="1" value="50" />
          </div>
        </div>
        <div class="cap-bar"><div class="cap-fill" id="cap-fill" style="width:0%"></div></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:7px;gap:6px">
          <span id="pol-note" style="font-size:11px;color:var(--muted)">Pauses before payment.</span>
          <button type="button" class="oi-btn oi-btn-paper oi-btn-sm" style="padding:4px 9px;font-size:11px" onclick="saveSpendPolicy()">Apply</button>
        </div>
      </div>

      <div class="metric-pair">
        <div class="metric-box">
          <div class="mono-label" style="font-size:9.5px">Per-order cap</div>
          <div class="metric-val" id="b-order">€25</div>
        </div>
        <div class="metric-box">
          <div class="mono-label" style="font-size:9.5px" id="b-rem-label">Remaining (day)</div>
          <div class="metric-val" id="b-rem">€50.00</div>
        </div>
      </div>

      <!-- 90-DAY EVIDENCE SPARKLINE -->
      <div class="card">
        <div class="mono-label" style="margin-bottom:6px">Evidence · 90-day baseline</div>
        <div style="background:var(--paper);border:1px solid var(--border);border-radius:10px;padding:10px;margin-bottom:8px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <span class="mono-label" style="font-size:9px">OBSERVED MERCHANT PRICE</span>
            <strong style="color:var(--mint-ink);font-size:14px">€1.50 avg</strong>
          </div>
          <svg viewBox="0 0 260 40" width="100%" height="36" aria-label="90-day price sparkline">
            <path d="M4,24 Q45,10 86,20 T168,14 T256,28" fill="none" stroke="#126A45" stroke-width="2.4" stroke-linecap="round" />
            <circle cx="256" cy="28" r="4" fill="#E8562A" />
          </svg>
        </div>
        <div class="kv-row"><span>Merchant protocol</span><strong style="color:var(--mint-ink)">UCP / MCP ready</strong></div>
        <div class="kv-row"><span>Stock signal</span><strong style="color:var(--mint-ink)">IN STOCK</strong></div>
        <div class="kv-row"><span>Price delta</span><strong style="color:var(--mint-ink)">-33% vs 90d avg</strong></div>
      </div>

      <div>
        <div class="mono-label" style="margin-bottom:6px">Approvals &amp; receipts</div>
        <div id="approvals-list">
          <p style="font-size:12px;color:var(--muted);margin:0">No orders yet.</p>
        </div>
      </div>
    </aside>
  </main>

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
    let chatBusy = false;
    let vmDisplayMode = 'playwright';
    let e2bStreamUrl = null;
    let e2bInteractive = false;

    const chatFeed = document.getElementById('chat-feed');
    const vmViewport = document.getElementById('vm-viewport');
    const vmUrl = document.getElementById('vm-url');
    const vmStatus = document.getElementById('vm-status');
    const vmLog = document.getElementById('vm-log');
    const vmApprovalBar = document.getElementById('vm-approval-bar');
    const rightApprovalCard = document.getElementById('right-approval-card');

    function moodLabel(mood) {
      if (mood === 'browsing') return 'DRIVING BROWSER VM';
      if (mood === 'awaiting_approval') return 'PAUSED · NEEDS YOU';
      if (mood === 'completed') return 'ORDER CONFIRMED';
      return 'READY · STANDING BY';
    }

    function syncWorkspaceAvatar() {
      document.getElementById('nav-pip').innerHTML = renderAvatarSvg(avatar, currentMood, 24);
      document.getElementById('header-avatar').innerHTML = renderAvatarSvg(avatar, currentMood, 36);
      document.getElementById('header-name').textContent = avatar.name || 'Pip';
      document.getElementById('header-mood').textContent = moodLabel(currentMood);
      const emptySlot = document.getElementById('empty-vm-avatar');
      if (emptySlot) emptySlot.innerHTML = renderAvatarSvg(avatar, currentMood, 58);
      saveAvatarConfig(avatar);
    }

    function renderAvatarDrawer() {
      document.getElementById('ws-name').value = avatar.name;
      document.getElementById('ws-swatches').innerHTML = WS_COLORS.map(hex =>
        '<button type="button" class="swatch ' + (avatar.color === hex ? 'active' : '') + '" style="background:' + hex + '" onclick="wsPickColor(\\'' + hex + '\\')"></button>'
      ).join('');
      document.getElementById('ws-shapes').innerHTML = WS_SHAPES.map(s =>
        '<button type="button" class="mini-chip ' + (avatar.shape === s ? 'active' : '') + '" onclick="wsPickShape(\\'' + s + '\\')">' + s + '</button>'
      ).join('');
      document.getElementById('ws-accs').innerHTML = WS_ACCS.map(a =>
        '<button type="button" class="mini-chip ' + (avatar.accessory === a ? 'active' : '') + '" onclick="wsPickAcc(\\'' + a + '\\')">' + a + '</button>'
      ).join('');
    }

    window.toggleAvatarDrawer = () => {
      document.getElementById('avatar-drawer').classList.toggle('open');
      renderAvatarDrawer();
    };
    window.wsPickColor = (hex) => { avatar.color = hex; syncWorkspaceAvatar(); renderAvatarDrawer(); };
    window.wsPickShape = (s) => { avatar.shape = s; syncWorkspaceAvatar(); renderAvatarDrawer(); };
    window.wsPickAcc = (a) => { avatar.accessory = a; syncWorkspaceAvatar(); renderAvatarDrawer(); };
    document.getElementById('ws-name').addEventListener('input', (e) => {
      avatar.name = e.target.value.slice(0, 18) || 'Pip';
      syncWorkspaceAvatar();
    });

    function addBubble(role, html) {
      const div = document.createElement('div');
      div.className = 'msg-bubble ' + role;
      div.innerHTML = html;
      chatFeed.appendChild(div);
      chatFeed.scrollTop = chatFeed.scrollHeight;
      return div;
    }

    function syncApprovalPanels(proposal) {
      if (proposal && proposal.status === 'pending_approval') {
        pausedProposal = proposal;
        vmApprovalBar.classList.add('show');
        rightApprovalCard.classList.add('show');
        document.getElementById('vm-approval-title').textContent =
          'Checkout paused · €' + proposal.price_eur.toFixed(2) + ' · ' + proposal.title;
        document.getElementById('ra-title').textContent = 'Buy ' + proposal.title + '?';
        document.getElementById('ra-total').textContent = '€' + proposal.price_eur.toFixed(2);
        document.getElementById('ra-merchant').textContent = proposal.merchant;
        document.getElementById('ra-meta').textContent =
          'PII SHARED: NAME + EMAIL · SUBTOTAL €' + proposal.price_eur.toFixed(2) + ' + €0.00 FEES';
        document.getElementById('ra-note').textContent = proposal.fallback_reason
          ? proposal.fallback_reason
          : 'Approving unlocks card •••• 4242 once for this exact checkout. Neither the LLM nor external MCP tools can self-approve.';
        document.getElementById('ra-mobile-link').href =
          '/approve/' + encodeURIComponent(proposal.id) + '?token=' + encodeURIComponent(proposal.approval_token);
      } else {
        vmApprovalBar.classList.remove('show');
        rightApprovalCard.classList.remove('show');
      }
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

      if (state.e2b_stream_url) {
        e2bStreamUrl = state.e2b_stream_url;
        const pop = document.getElementById('e2b-popout-link');
        if (pop) { pop.href = e2bStreamUrl; pop.style.display = 'inline-flex'; }
      }

      if (state.current_url && state.current_url !== 'about:blank') {
        vmUrl.textContent = state.current_url.replace('http://127.0.0.1:8787', window.location.origin);
      }
      vmStatus.textContent = state.status.toUpperCase().replace(/_/g, ' ');
      vmStatus.className = 'vm-status-pill ' + (
        state.status === 'awaiting_approval' ? 'paused' :
        state.status === 'completed' ? 'done' :
        state.status === 'idle' ? '' : 'running'
      );

      if (vmDisplayMode === 'e2b' && e2bStreamUrl) {
        mountE2bIframe(e2bStreamUrl);
      } else if (typeof state.frame_data_url === 'string' && state.frame_data_url.startsWith('data:image/')) {
        const e2bBtn = state.e2b_stream_url
          ? '<button type="button" onclick="setVmDisplayMode(\\'e2b\\')" style="position:absolute;top:10px;right:10px;background:#141210;color:#FFFFFF;border:1px solid #3D3833;padding:6px 10px;border-radius:8px;font-size:11px;font-weight:600;cursor:pointer">Switch to Live E2B VM</button>'
          : '';
        vmViewport.innerHTML = '<img src="' + state.frame_data_url + '" alt="Live Agent Browser VM" />' + e2bBtn;
      } else {
        renderPlaywrightEmptyState();
      }

      if (state.steps && state.steps.length) {
        vmLog.innerHTML = state.steps.map((s, idx) =>
          '<div class="tl-row"><div>' + s.detail + '<span class="tl-sub">' + s.action + ' · ' + s.ts + '</span></div><span class="tl-state">' + (idx === state.steps.length - 1 && state.status !== 'completed' ? 'NOW' : 'DONE') + '</span></div>'
        ).join('');
        vmLog.scrollTop = vmLog.scrollHeight;
      }

      if (state.status === 'awaiting_approval') {
        if (pausedProposal) syncApprovalPanels(pausedProposal);
        else refreshSidebar();
      } else if (state.status === 'completed' || state.status === 'idle') {
        syncApprovalPanels(null);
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

      const isYolo = b.mode === 'autonomous_cap';
      document.getElementById('top-pills').innerHTML = [
        { l: h.connectors.e2b ? 'E2B cloud sandbox' : 'chromium isolated', cls: 'mint' },
        { l: 'llm: ' + h.connectors.llm, cls: h.connectors.llm !== 'deterministic' ? 'mint' : '' },
        { l: isYolo ? 'yolo €' + b.period_budget_eur + '/' + b.period : 'vault sealed', cls: 'butter' },
        { l: h.connectors.telegram ? 'telegram live' : 'telegram ready', cls: h.connectors.telegram ? 'mint' : '' }
      ].map(x => '<span class="oi-pill ' + x.cls + '">' + x.l + '</span>').join('');

      document.getElementById('vault-mode').textContent = v.mode.toUpperCase().replace(/_/g, ' ');
      document.getElementById('vault-pan').textContent = '•••• •••• •••• ' + v.last4;
      document.getElementById('vault-holder').textContent = v.holder_name.toUpperCase();
      document.getElementById('vault-exp').textContent = v.expiry;
      document.getElementById('vault-lock-pill').textContent = isYolo ? 'Cap Armed' : 'Locked';
      document.getElementById('b-order').textContent = '€' + b.max_order_eur.toFixed(0);
      document.getElementById('b-rem-label').textContent = 'Remaining (' + (b.period || 'day') + ')';
      document.getElementById('b-rem').textContent = '€' + (b.remaining_in_period_eur ?? b.remaining_today_eur).toFixed(2);
      document.getElementById('ab-order').textContent = '€' + b.max_order_eur.toFixed(2);
      document.getElementById('ab-mode').textContent = isYolo ? 'YOLO €' + b.period_budget_eur + '/' + b.period : 'approval only';

      const pBox = document.getElementById('policy-box');
      pBox.className = 'policy-card' + (isYolo ? ' yolo' : '');
      document.getElementById('policy-badge').textContent = isYolo ? 'YOLO ARMED' : 'SAFE HARNESS';
      document.getElementById('policy-badge').style.color = isYolo ? '#B45309' : 'var(--mint-ink)';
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

      const latest = (p.proposals || [])[0];
      const vmWaiting = !lastVmState || lastVmState.status === 'awaiting_approval';
      if (latest && latest.status === 'pending_approval' && vmWaiting) {
        syncApprovalPanels(latest);
      } else {
        pausedProposal = null;
        syncApprovalPanels(null);
      }

      const list = document.getElementById('approvals-list');
      if (!p.proposals.length) {
        list.innerHTML = '<p style="font-size:12px;color:var(--muted);margin:0">No orders yet.</p>';
        return;
      }
      list.innerHTML = p.proposals.slice(0, 5).map(item => {
        const meta = item.status + ' · via ' + item.channel + (item.approved_by === 'autonomous_policy' ? ' · YOLO' : '');
        const footer = item.status === 'pending_approval'
          ? '<div style="display:flex;gap:6px;margin-top:7px"><button class="oi-btn oi-btn-orange oi-btn-sm" style="padding:5px 10px;font-size:11px" onclick="approveNow(\\'' + item.id + '\\', \\'' + item.approval_token + '\\')">Approve €' + item.price_eur.toFixed(2) + '</button><button class="oi-btn oi-btn-paper oi-btn-sm" style="padding:5px 10px;font-size:11px" onclick="rejectNow(\\'' + item.id + '\\')">Decline</button></div>'
          : '<div class="mono-label" style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;color:var(--mint-ink)"><span>' + (item.receipt_id ? 'Receipt: ' + item.receipt_id : item.status) + '</span>' + (item.receipt_id ? '<a href="/receipt/' + encodeURIComponent(item.id) + '" target="_blank" rel="noopener" style="color:var(--orange-ink);text-decoration:underline;font-weight:600">View receipt</a>' : '') + '</div>';
        return '<div class="prop-item ' + item.status + '">' +
          '<div style="display:flex;justify-content:space-between;gap:8px"><strong>' + item.title + '</strong><strong>€' + item.price_eur.toFixed(2) + '</strong></div>' +
          '<div class="mono-label" style="font-size:9.5px;margin-top:3px">' + meta + '</div>' +
          (item.fallback_reason ? '<div style="font-size:11px;color:#B45309;margin-top:4px">' + item.fallback_reason + '</div>' : '') +
          footer +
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
        ? '<strong>YOLO Auto-Spend enabled</strong> (€' + limit + '/' + period + '). Orders within cap complete hands-free; over-cap orders fall back to manual approval.'
        : '<strong>Approval Required enabled.</strong> Every purchase pauses before card entry.');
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
      addBubble('agent', 'Updated spend cap to <strong>€' + limit + ' / ' + period + '</strong>.');
    };

    window.toggleVaultForm = () => document.getElementById('vault-form').classList.toggle('open');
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
          cvc: document.getElementById('vf-cvc').value,
          street: document.getElementById('vf-street').value,
          city: document.getElementById('vf-city').value,
          postal_code: document.getElementById('vf-postal').value,
          country: document.getElementById('vf-country').value,
          phone: document.getElementById('vf-phone').value
        })
      });
      document.getElementById('vault-form').classList.remove('open');
      await refreshSidebar();
      addBubble('agent', 'Updated Vault card &amp; shipping address (card remains sealed until approval).');
    });

    window.saveSiteLogin = async () => {
      const res = await fetch('/api/vault/logins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: document.getElementById('vl-domain').value,
          email: document.getElementById('vl-email').value,
          password: document.getElementById('vl-pass').value
        })
      });
      const data = await res.json();
      document.getElementById('vl-pass').value = '';
      if (!res.ok) { addBubble('agent', 'Could not save login: ' + (data.error || res.status)); return; }
      document.getElementById('vl-list').textContent = (data.site_logins || []).map(l => l.domain + ' · ' + l.email).join('  |  ');
      addBubble('agent', 'Saved merchant login to the Vault. Pip can now sign in there without seeing the password.');
    };

    window.stopAgentRun = async () => {
      await fetch('/api/vm/stop', { method: 'POST' });
      pausedProposal = null;
      syncApprovalPanels(null);
      addBubble('agent', 'Stopped active browser run and sealed the Card Vault.');
    };

    window.inspectUrlInVm = async (url) => {
      addBubble('agent', 'Opening <code>' + url + '</code> in the isolated sandbox...');
      if (vmDisplayMode === 'e2b') {
        const inp = document.getElementById('e2b-url-input');
        if (inp) inp.value = url;
        await openUrlInE2b();
        return;
      }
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
        addBubble('agent', '<strong style="color:var(--danger)">Blocked by spend cap:</strong> ' + data.error);
        return;
      }
      if (data.proposal.status === 'pending_approval') {
        syncApprovalPanels(data.proposal);
        addBubble('agent', 'Paused before payment for <strong>' + data.proposal.title + '</strong> (€' + data.proposal.price_eur.toFixed(2) + '). Hold or click Approve to unlock card •••• 4242.');
      } else {
        addBubble('agent', '<strong style="color:var(--mint-ink)">YOLO order confirmed.</strong> Receipt: <code>' + data.proposal.receipt_id + '</code> · <a href="/receipt/' + encodeURIComponent(data.proposal.id) + '" target="_blank" rel="noopener" style="color:var(--orange-ink);text-decoration:underline;font-weight:600">View receipt</a>');
      }
      await refreshSidebar();
    };

    window.approveNow = async (id, token) => {
      addBubble('user', 'Approved exact payment for ' + id);
      const res = await fetch('/api/proposals/' + id + '/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approval_token: token, approved_by: activeChannel + '-human' })
      });
      const data = await res.json();
      if (!res.ok) {
        addBubble('agent', '<strong style="color:var(--danger)">Approval failed:</strong> ' + data.error);
        return;
      }
      pausedProposal = null;
      syncApprovalPanels(null);
      addBubble('agent', '<strong style="color:var(--mint-ink)">Signed receipt issued:</strong> <code>' + data.proposal.receipt_id + '</code> · <a href="/receipt/' + encodeURIComponent(data.proposal.id) + '" target="_blank" rel="noopener" style="color:var(--orange-ink);text-decoration:underline;font-weight:600">View receipt</a>');
      await refreshSidebar();
    };

    window.rejectNow = async (id) => {
      try {
        const res = await fetch('/api/proposals/' + id + '/reject', { method: 'POST' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          addBubble('agent', '<strong style="color:var(--danger)">Decline failed:</strong> ' + (data.error || ('HTTP ' + res.status)));
          await refreshSidebar();
          return;
        }
        pausedProposal = null;
        syncApprovalPanels(null);
        addBubble('agent', 'Declined payment for ' + id + '. Card remained sealed.');
        await refreshSidebar();
      } catch (err) {
        addBubble('agent', '<strong style="color:var(--danger)">Decline failed:</strong> Network error — ' + (err && err.message ? err.message : 'request blocked or offline') + '. Proposal remains pending.');
      }
    };

    // Tactile Hold-to-Approve (650ms hold OR accessible click/keyboard fallback)
    const holdBtn = document.getElementById('hold-approve-btn');
    const holdFill = document.getElementById('hold-fill');
    const holdLabel = document.getElementById('hold-label');
    let holdTimer = null;
    let holdStart = 0;
    let holdTriggered = false;

    function resetHold() {
      if (holdTimer) clearInterval(holdTimer);
      holdTimer = null;
      holdFill.style.width = '0%';
      holdLabel.textContent = 'Hold to approve';
    }
    holdBtn.addEventListener('pointerdown', () => {
      if (!pausedProposal) return;
      holdTriggered = false;
      holdStart = Date.now();
      holdLabel.textContent = 'Holding...';
      holdTimer = setInterval(() => {
        const pct = Math.min(100, Math.round(((Date.now() - holdStart) / 650) * 100));
        holdFill.style.width = pct + '%';
        if (pct >= 100) {
          holdTriggered = true;
          resetHold();
          if (pausedProposal) approveNow(pausedProposal.id, pausedProposal.approval_token);
        }
      }, 30);
    });
    holdBtn.addEventListener('pointerup', resetHold);
    holdBtn.addEventListener('pointerleave', resetHold);
    holdBtn.addEventListener('click', () => {
      // Accessibility fallback: single click also approves if quick tap
      if (!holdTriggered && pausedProposal) {
        approveNow(pausedProposal.id, pausedProposal.approval_token);
      }
    });

    document.getElementById('vm-approve-btn').addEventListener('click', () => {
      if (pausedProposal) approveNow(pausedProposal.id, pausedProposal.approval_token);
    });
    document.getElementById('vm-reject-btn').addEventListener('click', () => {
      if (pausedProposal) rejectNow(pausedProposal.id);
    });
    document.getElementById('ra-decline-btn').addEventListener('click', () => {
      if (pausedProposal) rejectNow(pausedProposal.id);
    });

    async function handleChatCommand(text) {
      if (chatBusy) return;
      chatBusy = true;
      document.getElementById('active-task-text').textContent = text;
      addBubble('user', text);
      const pending = addBubble('agent', '<span style="color:var(--muted)">Thinking &amp; driving sandbox...</span>');
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, channel: activeChannel })
        });
        const data = await res.json();
        pending.remove();

        if (data.proposal) {
          if (data.proposal.status === 'pending_approval') {
            syncApprovalPanels(data.proposal);
          }
          await refreshSidebar();
        }

        const cardsHtml = (data.products || []).slice(0, 3).map((item, idx) => {
          const enc = encodeURIComponent(JSON.stringify(item));
          const href = item.tracked_url || item.product_url;
          const ph = item.price_history;
          const badge = idx === 0 ? 'Best fit' : 'Runner up';
          return '<div class="prod-mini ' + (item.sponsored ? 'sponsored' : '') + '">' +
            '<div style="display:flex;justify-content:space-between;gap:6px"><strong>' + item.title + '</strong><strong>€' + item.price_eur.toFixed(2) + '</strong></div>' +
            '<div style="font-size:11px;color:var(--muted);margin-top:2px">' + item.merchant + ' · ' + badge + (ph ? ' · ' + ph.source_label : '') + '</div>' +
            (item.sponsored ? '<div style="font-size:10.5px;color:#9A6300;margin-top:3px">' + item.disclosure + '</div>' : '') +
            '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">' +
              '<button type="button" class="oi-btn oi-btn-orange oi-btn-sm" style="padding:4px 9px;font-size:11px" onclick="startAgentCheckout(\\'' + enc + '\\')">Prepare checkout</button>' +
              '<button type="button" class="oi-btn oi-btn-paper oi-btn-sm" style="padding:4px 9px;font-size:11px" onclick="inspectUrlInVm(\\'' + href + '\\')">Open in VM</button>' +
              (ph ? '<a class="oi-btn oi-btn-paper oi-btn-sm" style="padding:4px 9px;font-size:11px" href="' + ph.tracker_url + '" target="_blank" rel="noopener">Price history</a>' : '') +
            '</div>' +
          '</div>';
        }).join('');

        addBubble('agent', (data.reply || 'Done.').replace(/\\n/g, '<br/>') + (data.proposal ? '' : cardsHtml));
      } catch {
        pending.remove();
        addBubble('agent', '<span style="color:var(--danger)">Request failed. Please try again.</span>');
      } finally {
        chatBusy = false;
      }
    }

    function mountE2bIframe(url) {
      const existing = document.getElementById('e2b-live-iframe');
      if (existing && existing.getAttribute('data-url') === url) {
        const shield = document.getElementById('e2b-shield');
        if (shield) shield.classList.toggle('hidden', e2bInteractive);
        return;
      }
      vmViewport.innerHTML =
        '<div class="e2b-stage">' +
          '<iframe id="e2b-live-iframe" data-url="' + url + '" src="' + url + '" allow="clipboard-read; clipboard-write" title="Live E2B Cloud Desktop VM"></iframe>' +
          '<div id="e2b-shield" class="e2b-shield ' + (e2bInteractive ? 'hidden' : '') + '" onclick="toggleTakeControl()">' +
            '<span class="e2b-shield-pill">LIVE E2B LINUX VM · Click or press "Take control" to interact</span>' +
          '</div>' +
        '</div>';
    }

    function syncTakeControlBtn() {
      const btn = document.getElementById('take-control-btn');
      if (!btn) return;
      if (vmDisplayMode === 'e2b') {
        btn.textContent = e2bInteractive ? 'Release control' : 'Take control';
        btn.className = 'oi-btn oi-btn-sm ' + (e2bInteractive ? 'oi-btn-orange' : 'oi-btn-paper');
      } else {
        btn.textContent = 'Take control';
        btn.className = 'oi-btn oi-btn-paper oi-btn-sm';
      }
      const shield = document.getElementById('e2b-shield');
      if (shield) shield.classList.toggle('hidden', e2bInteractive);
    }

    window.toggleTakeControl = () => {
      if (vmDisplayMode === 'e2b') {
        e2bInteractive = !e2bInteractive;
        syncTakeControlBtn();
        addBubble('agent', e2bInteractive
          ? '<strong>You have live mouse &amp; keyboard control</strong> inside the E2B Desktop VM.'
          : 'Control returned to watch mode.');
      } else {
        window.open('/store/espresso-pass', '_blank', 'noopener');
      }
    };

    function renderPlaywrightEmptyState() {
      vmViewport.innerHTML =
        '<div class="vm-empty">' +
          '<div id="empty-vm-avatar" style="margin-bottom:14px">' + renderAvatarSvg(avatar, currentMood, 58) + '</div>' +
          '<h2>Fast Browser Ready</h2>' +
          '<p>Click <strong>Buy €1.00 Espresso Pass</strong> or ask Pip to browse any store. Pip navigates live, fills shipping info, and pauses before card entry.</p>' +
          '<button type="button" class="oi-btn oi-btn-orange" onclick="triggerOneEuroDemo()">Run €1.00 live demo</button>' +
        '</div>';
    }

    window.setVmDisplayMode = async (mode) => {
      vmDisplayMode = mode;
      document.getElementById('mode-playwright').classList.toggle('active', mode === 'playwright');
      document.getElementById('mode-e2b').classList.toggle('active', mode === 'e2b');
      document.getElementById('e2b-nav-bar').classList.toggle('show', mode === 'e2b');
      document.getElementById('run-meta').textContent = mode === 'e2b'
        ? 'LIVE E2B CLOUD DESKTOP · REAL VNC STREAM'
        : 'RUN LIVE · FAST PLAYWRIGHT FALLBACK';
      syncTakeControlBtn();

      if (mode === 'e2b') {
        vmViewport.innerHTML = '<div class="vm-empty"><h2>Booting isolated E2B Linux Desktop...</h2><p>Starting a real cloud VM with live VNC video stream (~4s). Your Fast Browser fallback remains one click away.</p></div>';
        try {
          const res = await fetch('/api/vm/e2b/start', { method: 'POST' });
          const data = await res.json();
          if (!res.ok || !data.stream_url) {
            throw new Error(data.error || 'E2B sandbox unavailable');
          }
          e2bStreamUrl = data.stream_url;
          const pop = document.getElementById('e2b-popout-link');
          if (pop) { pop.href = e2bStreamUrl; pop.style.display = 'inline-flex'; }
          vmUrl.textContent = 'e2b://' + data.sandbox_id + ' · live cloud desktop';
          mountE2bIframe(e2bStreamUrl);
        } catch (err) {
          addBubble('agent', 'E2B Desktop unavailable (' + (err.message || err) + '). Staying on Fast Browser fallback.');
          setVmDisplayMode('playwright');
        }
      } else if (lastVmState && lastVmState.frame_data_url) {
        renderVmState(lastVmState);
      } else {
        vmUrl.textContent = window.location.origin + '/store/espresso-pass';
        renderPlaywrightEmptyState();
      }
    };

    window.openUrlInE2b = async () => {
      const inp = document.getElementById('e2b-url-input');
      const url = (inp && inp.value.trim()) || 'https://vibesales.tech';
      try {
        const res = await fetch('/api/vm/e2b/open', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        });
        const data = await res.json();
        if (data.stream_url) {
          e2bStreamUrl = data.stream_url;
          mountE2bIframe(e2bStreamUrl);
          vmUrl.textContent = data.url || url;
        }
      } catch {
        addBubble('agent', 'Could not open URL in E2B VM.');
      }
    };

    window.triggerOneEuroDemo = () => {
      if (vmDisplayMode === 'e2b') setVmDisplayMode('playwright');
      return handleChatCommand('Buy me the €1.00 H-FARM Espresso Pass');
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

    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeChannel = tab.dataset.ch;
        addBubble('agent', 'Switched channel view to <strong>' + tab.textContent + '</strong>. Shared BL-1..BL-6 policy applies.');
      });
    });

    syncWorkspaceAvatar();
    addBubble('agent', '<strong>' + (avatar.name || 'Pip') + '</strong> is standing by. Browser computer is isolated and card vault is sealed until you approve.');
    refreshSidebar().then(() => {
      const params = new URLSearchParams(window.location.search);
      const initialPrompt = params.get('prompt');
      if (params.get('vm') === 'e2b') {
        setVmDisplayMode('e2b');
      } else if (params.get('autostart') === 'espresso') {
        triggerOneEuroDemo();
      } else if (initialPrompt) {
        const inp = document.getElementById('chat-text');
        if (inp) inp.value = '';
        handleChatCommand(initialPrompt);
      }
    });
  </script>
</body>
</html>`;
}
