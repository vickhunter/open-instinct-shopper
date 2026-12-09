import { renderAvatarClientScript } from "./avatar.js";
import { DESIGN_FONTS_LINK, SHARED_TOKENS_CSS } from "./theme.js";

/**
 * 01 — Landing (Frame FMB9CeycU3)
 * Warm editorial market hall + operational control room.
 * Core promise: "Your agent can shop. You still sign the receipt."
 */
export function renderLandingHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Open Instinct — Your agent can shop. You still sign the receipt.</title>
  ${DESIGN_FONTS_LINK}
  <style>
    ${SHARED_TOKENS_CSS}
    body {
      background-image: linear-gradient(to right, rgba(20,18,16,0.03) 1px, transparent 1px);
      background-size: 96px 100%;
    }
    .hero-wrap {
      max-width: 1280px;
      margin: 0 auto;
      padding: 52px 24px 64px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
      gap: 44px;
      align-items: center;
    }
    .kicker {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--terracotta);
      margin-bottom: 18px;
    }
    .kicker::before {
      content: '';
      width: 24px;
      height: 1.5px;
      background: var(--terracotta);
    }
    h1 {
      font-family: 'Fraunces', Georgia, serif;
      font-weight: 600;
      font-size: clamp(44px, 5.2vw, 68px);
      line-height: 0.98;
      letter-spacing: -0.03em;
      margin: 0 0 22px;
      color: var(--ink);
    }
    h1 em {
      font-style: italic;
      color: var(--terracotta);
    }
    .hero-sub {
      font-size: 16.5px;
      line-height: 1.58;
      color: var(--muted);
      max-width: 470px;
      margin: 0 0 28px;
    }
    .hero-sub strong { color: var(--ink); }
    .cta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 18px;
    }
    .clone-box {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 9px 14px;
      border-radius: 10px;
      background: var(--surface-soft);
      border: 1px solid var(--border);
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12px;
      color: var(--muted);
    }

    /* Right Hero: Browser VM + Peeking Pip + Butter-Yellow Approval Lock */
    .stage-wrap {
      position: relative;
      padding-top: 28px;
      padding-bottom: 44px;
    }
    .peeking-pip {
      position: absolute;
      top: 0;
      left: 58px;
      z-index: 6;
      width: 68px;
      height: 68px;
      filter: drop-shadow(0 8px 14px rgba(20,18,16,0.16));
    }
    .vm-frame {
      background: var(--vm-bg);
      border: 1px solid var(--vm-border);
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 24px 56px rgba(20,18,16,0.16);
    }
    .vm-top {
      height: 38px;
      background: var(--vm-chrome);
      border-bottom: 1px solid var(--vm-border);
      padding: 0 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .vm-dots { display: flex; gap: 6px; }
    .vm-dots span { width: 9px; height: 9px; border-radius: 999px; background: #3D3833; }
    .vm-url {
      flex: 1;
      text-align: center;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      color: #A8A095;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .vm-badge {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10px;
      color: #6EE7B7;
      letter-spacing: 0.06em;
    }
    .vm-body {
      display: grid;
      grid-template-columns: 1.2fr 0.85fr;
      min-height: 330px;
    }
    .vm-store {
      background: #FAF8F4;
      padding: 18px;
      border-right: 1px solid var(--vm-border);
    }
    .vm-store-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10px;
      margin-bottom: 12px;
    }
    .vm-hero-card {
      border-radius: 12px;
      padding: 18px;
      background: linear-gradient(135deg, #2D2118 0%, #523926 100%);
      color: #FFFFFF;
      margin-bottom: 14px;
    }
    .vm-hero-card h3 {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 21px;
      line-height: 1.1;
      margin: 8px 0 12px;
      font-weight: 500;
    }
    .vm-meta-row {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      padding: 6px 0;
      border-bottom: 1px solid var(--border);
      color: var(--muted);
    }
    .vm-meta-row strong { color: var(--ink); font-family: 'IBM Plex Mono', monospace; }
    .vm-rail {
      background: #171514;
      color: #E7E2D8;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .vm-step {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 8px;
      padding-bottom: 10px;
      border-bottom: 1px solid #2A2622;
      font-size: 12px;
    }
    .vm-step small { display: block; color: #8F877D; font-family: 'IBM Plex Mono', monospace; font-size: 10px; margin-top: 2px; }
    .vm-step-done { font-family: 'IBM Plex Mono', monospace; font-size: 10px; color: #6EE7B7; }

    /* Floating Butter-Yellow Payment Lock */
    .lock-card {
      position: absolute;
      right: 14px;
      bottom: 0;
      width: 320px;
      background: var(--butter);
      border: 1.5px solid var(--butter-border);
      border-radius: 16px;
      padding: 16px 18px;
      box-shadow: 0 18px 40px rgba(20,18,16,0.22);
      transform: rotate(-1.2deg);
    }
    .lock-card h4 {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 20px;
      line-height: 1.1;
      margin: 6px 0 12px;
    }
    .lock-receipt {
      background: rgba(255,255,255,0.85);
      border: 1px solid var(--butter-border);
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 12px;
      margin-bottom: 10px;
    }
    .lock-row {
      display: flex;
      justify-content: space-between;
      padding: 3px 0;
    }
    .lock-row strong { font-family: 'IBM Plex Mono', monospace; }
    .lock-note {
      font-size: 11.5px;
      color: var(--butter-ink);
      line-height: 1.4;
      margin-bottom: 12px;
    }

    /* Bottom 4-pillar strip */
    .pillars-wrap {
      border-top: 1px solid var(--border);
      background: rgba(247, 244, 238, 0.72);
    }
    .pillars {
      max-width: 1280px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: 1.25fr repeat(4, 1fr);
    }
    .pillar {
      padding: 26px 22px;
      border-right: 1px solid var(--border);
    }
    .pillar:last-child { border-right: 0; }
    .pillar h3 {
      font-size: 15px;
      font-weight: 700;
      margin: 10px 0 6px;
      letter-spacing: -0.015em;
    }
    .pillar p {
      font-size: 13px;
      line-height: 1.5;
      color: var(--muted);
      margin: 0;
    }
    .pillar-icon {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: var(--surface);
      border: 1px solid var(--border);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12px;
      font-weight: 600;
      color: var(--ink);
    }

    @media (max-width: 980px) {
      .hero-wrap { grid-template-columns: 1fr; padding-top: 28px; }
      .vm-body { grid-template-columns: 1fr; }
      .lock-card { position: static; width: 100%; transform: none; margin-top: 14px; }
      .pillars { grid-template-columns: 1fr 1fr; }
      .pillar { border-bottom: 1px solid var(--border); }
    }
    @media (max-width: 600px) {
      .pillars { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header class="oi-nav">
    <a class="oi-brand" href="/">
      <span class="oi-brand-mark" id="nav-pip"></span>
      <span>Open Instinct</span>
    </a>
    <nav class="oi-nav-links" aria-label="Primary">
      <a href="/app" class="active">Live computer</a>
      <a href="/compare">Compare picks</a>
      <a href="/merchant">Merchant protocol</a>
      <a href="/store/espresso-pass">€1 demo</a>
      <a href="/api/health">API health</a>
    </nav>
    <div style="display:flex;align-items:center;gap:10px">
      <a href="/app" class="oi-btn oi-btn-paper oi-btn-sm">Open workspace</a>
      <a href="/setup" class="oi-btn oi-btn-dark oi-btn-sm">Create your shopper</a>
    </div>
  </header>

  <main class="hero-wrap">
    <div>
      <div class="kicker">Open-source personal shopper</div>
      <h1>Your agent can shop.<br /><em>You still sign</em><br />the receipt.</h1>
      <p class="hero-sub">
        Open Instinct gives your shopping agent its own browser computer. It compares live prices, shows every action, fills checkout, then <strong>stops for explicit approval before money moves</strong> — or runs inside a strict rolling spend cap you control.
      </p>
      <div class="cta-row">
        <a href="/setup" class="oi-btn oi-btn-orange">Create your shopper</a>
        <a href="/app?autostart=espresso" class="oi-btn oi-btn-paper">Watch the €1 demo</a>
      </div>
      <div class="clone-box">
        <span>$ git clone open-instinct-shopper &amp;&amp; npm install &amp;&amp; npm run dev</span>
      </div>
    </div>

    <div class="stage-wrap">
      <div class="peeking-pip" id="peeking-pip"></div>
      <div class="vm-frame">
        <div class="vm-top">
          <div class="vm-dots"><span></span><span></span><span></span></div>
          <div class="vm-url">chromium.vm /store/espresso-pass</div>
          <div class="vm-badge">LIVE SANDBOX</div>
        </div>
        <div class="vm-body">
          <div class="vm-store">
            <div class="vm-store-head">
              <strong style="letter-spacing:0.06em">CAFFÈ H-FARM ROASTERY</strong>
              <span style="color:var(--mint-ink)">merchant verified</span>
            </div>
            <div class="vm-hero-card">
              <div class="mono-label" style="color:#E7C8A6">Single origin · Treviso</div>
              <h3>H-FARM Meetup Espresso Pass</h3>
              <div style="display:flex;align-items:center;gap:10px">
                <strong style="font-size:24px">€1.00</strong>
                <span class="oi-pill mint" style="font-size:10px">33% below avg</span>
              </div>
            </div>
            <div class="vm-meta-row"><span>90-day average</span><strong>€1.50</strong></div>
            <div class="vm-meta-row" style="border-bottom:0"><span>Fulfillment</span><strong>instant pickup</strong></div>
          </div>
          <div class="vm-rail">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div style="display:flex;align-items:center;gap:8px">
                <span id="rail-pip" style="width:28px;height:28px;display:inline-flex"></span>
                <div>
                  <div style="font-size:12.5px;font-weight:700" id="rail-pip-name">Pip</div>
                  <div class="mono-label" style="font-size:9px;color:#9B9389">SHOPPING RUN 04</div>
                </div>
              </div>
              <span class="oi-pill dark" style="font-size:9.5px;border-color:#3A3530">recording</span>
            </div>
            <div class="vm-step">
              <div>Opened merchant storefront<small>browser · /store/espresso-pass</small></div>
              <span class="vm-step-done">DONE</span>
            </div>
            <div class="vm-step">
              <div>Checked 90-day price history<small>camelcamelcamel · €1.50 avg</small></div>
              <span class="vm-step-done">DONE</span>
            </div>
            <div class="vm-step" style="border-bottom:0">
              <div>Filled buyer details<small>paused before card entry</small></div>
              <span class="vm-step-done">DONE</span>
            </div>
          </div>
        </div>
      </div>

      <div class="lock-card" aria-label="Payment approval boundary preview">
        <div class="mono-label" style="color:var(--butter-ink)">single-use payment lock</div>
        <h4>Buy the H-FARM Espresso Pass?</h4>
        <div class="lock-receipt">
          <div class="lock-row"><span>Final total</span><strong>€1.00</strong></div>
          <div class="lock-row"><span>Card</span><strong>vault •••• 4242</strong></div>
          <div class="lock-row"><span>Merchant</span><strong>Caffè H-FARM</strong></div>
        </div>
        <div class="lock-note">
          Pip prepared checkout but cannot unlock the card until you approve this exact payment.
        </div>
        <div style="display:flex;gap:8px">
          <a href="/app?autostart=espresso" class="oi-btn oi-btn-orange oi-btn-sm" style="flex:1">Hold to approve</a>
          <a href="/compare" class="oi-btn oi-btn-paper oi-btn-sm">Compare</a>
        </div>
      </div>
    </div>
  </main>

  <section class="pillars-wrap">
    <div class="pillars">
      <div class="pillar">
        <div class="mono-label" style="color:var(--terracotta)">Why it feels different</div>
        <h3 style="font-size:16px">Not another chat window.</h3>
        <p>The product surface is the agent's work: browser computer, evidence, constraints, and receipt-level control.</p>
      </div>
      <div class="pillar">
        <span class="pillar-icon">VM</span>
        <h3>Visible computer-use</h3>
        <p>Watch the isolated Chromium or E2B sandbox live, interrupt it, or take control.</p>
      </div>
      <div class="pillar">
        <span class="pillar-icon">EV</span>
        <h3>Receipt audit trail</h3>
        <p>Every action, 90-day price check, and approval is inspectable across Web, Slack, and Telegram.</p>
      </div>
      <div class="pillar">
        <span class="pillar-icon">BL</span>
        <h3>Pause or cap spend</h3>
        <p>Default human approval boundary, or opt-in YOLO mode bounded by a day, week, or month cap.</p>
      </div>
      <div class="pillar">
        <span class="pillar-icon">MCP</span>
        <h3>Agent-native commerce</h3>
        <p>Shopify UCP/MCP discovery, Allagio sponsored disclosures, and a <a href="/merchant" style="text-decoration:underline">merchant control plane</a>.</p>
      </div>
    </div>
  </section>

  <script>
    ${renderAvatarClientScript()}
    const av = loadAvatarConfig();
    document.getElementById('nav-pip').innerHTML = renderAvatarSvg(av, 'idle', 24);
    document.getElementById('peeking-pip').innerHTML = renderAvatarSvg(av, 'idle', 64);
    document.getElementById('rail-pip').innerHTML = renderAvatarSvg(av, 'browsing', 26);
    document.getElementById('rail-pip-name').textContent = av.name || 'Pip';
  </script>
</body>
</html>`;
}
