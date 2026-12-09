import { renderAvatarClientScript } from "./avatar.js";

export function renderLandingHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Open Instinct · Your Personal Shopper</title>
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
      --chrome: #101216;
      --accent: #FF5C2B;
      --blue: #2563EB;
      --green: #149E63;
      --radius: 14px;
    }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; text-decoration: none; }
    :focus-visible {
      outline: 2px solid var(--blue);
      outline-offset: 2px;
    }

    /* Top bar */
    .nav {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(250, 249, 246, 0.94);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border);
    }
    .nav-inner {
      max-width: 1180px;
      margin: 0 auto;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-weight: 700;
      font-size: 16px;
      letter-spacing: -0.02em;
    }
    .brand-squircle {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: var(--surface);
      border: 1px solid var(--border);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 6px rgba(20, 20, 19, 0.06);
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 24px;
      font-size: 14px;
      font-weight: 500;
      color: var(--muted);
    }
    .nav-links a:hover { color: var(--ink); }
    .nav-cta {
      min-height: 44px;
      padding: 0 18px;
      border-radius: 10px;
      background: var(--ink);
      color: #FFFFFF;
      font-size: 14px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.12s ease, opacity 0.12s ease;
    }
    .nav-cta:hover { transform: translateY(-1px); opacity: 0.92; }

    /* Asymmetric Editorial Hero (Vellum serif + Interactive Character Studio) */
    .hero {
      max-width: 1180px;
      margin: 0 auto;
      padding: 56px 24px 44px;
      display: grid;
      grid-template-columns: 1.08fr 0.92fr;
      gap: 44px;
      align-items: center;
    }
    .hero h1 {
      font-family: 'Instrument Serif', Georgia, serif;
      font-weight: 400;
      font-size: clamp(50px, 6.2vw, 78px);
      line-height: 0.98;
      letter-spacing: -0.02em;
      margin: 0 0 20px;
    }
    .hero h1 em {
      font-style: italic;
      color: var(--accent);
    }
    .hero-sub {
      font-size: 17px;
      line-height: 1.62;
      color: var(--muted);
      max-width: 500px;
      margin: 0 0 28px;
    }
    .cta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 22px;
    }
    .btn {
      min-height: 46px;
      padding: 0 22px;
      border-radius: 10px;
      font-family: inherit;
      font-size: 14.5px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid transparent;
      transition: transform 0.12s ease, background 0.12s ease;
    }
    .btn-primary {
      background: var(--ink);
      color: #FFFFFF;
    }
    .btn-primary:hover { transform: translateY(-1px); background: #262624; }
    .btn-secondary {
      background: var(--surface);
      color: var(--ink);
      border-color: var(--border);
    }
    .btn-secondary:hover { border-color: #B8B2A6; }
    .cmd-box {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      background: #F1EFEA;
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 9px 14px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12.5px;
      color: #3A3733;
      max-width: 100%;
      overflow-x: auto;
    }

    /* Interactive Mascot Customizer Card (Vellum sprites + Rakazo buddy + Muse squircle) */
    .studio {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 22px;
      box-shadow: 0 18px 44px rgba(20, 20, 19, 0.06);
    }
    .studio-stage {
      background: #F4F1EA;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 16px;
      position: relative;
      overflow: hidden;
    }
    .studio-mascot {
      width: 112px;
      height: 112px;
      border-radius: 26px;
      background: var(--surface);
      border: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 8px 20px rgba(20, 20, 19, 0.07);
      transition: transform 0.18s ease;
    }
    .studio-mascot:hover { transform: rotate(-3deg) scale(1.03); }
    .studio-meta { flex: 1; min-width: 0; }
    .studio-name-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }
    .studio-name-input {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 18px;
      font-weight: 700;
      color: var(--ink);
      background: transparent;
      border: none;
      border-bottom: 1.5px dashed #C7C2B8;
      padding: 2px 0;
      width: 130px;
    }
    .studio-name-input:focus {
      outline: none;
      border-bottom-color: var(--ink);
    }
    .studio-caption {
      font-size: 13px;
      line-height: 1.45;
      color: var(--muted);
      margin: 0;
    }
    .ctrl-group {
      margin-bottom: 12px;
    }
    .ctrl-label {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-bottom: 7px;
      display: block;
    }
    .swatches {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .swatch {
      width: 32px;
      height: 32px;
      border-radius: 999px;
      border: 2px solid transparent;
      cursor: pointer;
      padding: 0;
    }
    .swatch.active {
      border-color: var(--ink);
      transform: scale(1.08);
    }
    .chip-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .chip {
      min-height: 34px;
      padding: 0 11px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--ink);
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .chip.active {
      background: var(--ink);
      color: #FFFFFF;
      border-color: var(--ink);
    }
    .studio-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-top: 12px;
      border-top: 1px solid var(--border);
      margin-top: 14px;
    }
    .buddy-strip {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .buddy-dot {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--bg);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
    }
    .buddy-dot:hover { border-color: var(--ink); }

    /* Live Computer Showcase (Rakazo-inspired dark computer frame) */
    .showcase-wrap {
      max-width: 1180px;
      margin: 8px auto 72px;
      padding: 0 24px;
    }
    .computer-frame {
      background: var(--chrome);
      border-radius: 18px;
      border: 1px solid #242934;
      overflow: hidden;
      box-shadow: 0 24px 60px rgba(16, 18, 22, 0.16);
      color: #F4F5F7;
    }
    .computer-bar {
      padding: 12px 16px;
      border-bottom: 1px solid #1F2430;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11.5px;
      color: #9CA3B4;
    }
    .bar-dots { display: flex; gap: 6px; }
    .bar-dots span { width: 10px; height: 10px; border-radius: 50%; background: #2D3342; }
    .computer-grid {
      display: grid;
      grid-template-columns: 290px 1fr 270px;
      min-height: 360px;
    }
    .c-pane {
      padding: 18px;
      border-right: 1px solid #1F2430;
    }
    .c-pane:last-child { border-right: none; }
    .c-head {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      color: #8892A6;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
    }
    .c-msg {
      background: #171B24;
      border: 1px solid #252B3B;
      border-radius: 10px;
      padding: 11px 12px;
      font-size: 12.5px;
      line-height: 1.5;
      margin-bottom: 10px;
      color: #E5E8F0;
    }
    .c-msg.user {
      background: #1B2945;
      border-color: #2B4270;
    }
    .c-browser {
      background: #FAF9F6;
      color: var(--ink);
      border-radius: 10px;
      padding: 16px;
    }
    .c-browser-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      color: var(--muted);
      padding-bottom: 10px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 12px;
    }
    .c-item-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 12px;
    }
    .c-price-tag {
      display: inline-block;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      background: #E9F7F0;
      color: #0E7A4B;
      padding: 3px 8px;
      border-radius: 6px;
      margin-top: 6px;
    }
    .c-pause {
      background: #FFF7E6;
      border: 1px solid #F2D399;
      color: #7A4B00;
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 12px;
      line-height: 1.45;
    }
    .c-vault {
      background: #1A1F2B;
      border: 1px solid #2B3244;
      border-radius: 12px;
      padding: 15px;
      margin-bottom: 12px;
    }
    .c-vault-pan {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 14px;
      letter-spacing: 0.08em;
      margin: 14px 0 12px;
    }

    /* Asymmetric Architecture & Protocol Section (No 3-column copy-paste grid) */
    .details {
      max-width: 1180px;
      margin: 0 auto 80px;
      padding: 0 24px;
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 24px;
    }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 28px;
    }
    .panel h2 {
      font-family: 'Instrument Serif', Georgia, serif;
      font-weight: 400;
      font-size: 32px;
      line-height: 1.1;
      margin: 0 0 12px;
    }
    .panel p {
      font-size: 14.5px;
      line-height: 1.6;
      color: var(--muted);
      margin: 0 0 16px;
    }
    .rule-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: 10px;
    }
    .rule-list li {
      padding: 12px 14px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 13.5px;
      line-height: 1.5;
    }
    .rule-code {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--ink);
      margin-right: 6px;
    }
    .proto-links {
      display: grid;
      gap: 8px;
    }
    .proto-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 11px 14px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--bg);
      font-size: 13.5px;
    }
    .proto-row code {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11.5px;
      color: var(--muted);
    }

    footer {
      border-top: 1px solid var(--border);
      padding: 28px 24px;
      max-width: 1180px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      font-size: 13px;
      color: var(--muted);
    }
    .foot-links {
      display: flex;
      flex-wrap: wrap;
      gap: 18px;
    }
    .foot-links a:hover { color: var(--ink); }

    @media (max-width: 960px) {
      .hero, .details, .computer-grid { grid-template-columns: 1fr; }
      .nav-links { display: none; }
      .c-pane { border-right: none; border-bottom: 1px solid #1F2430; }
      .c-pane:last-child { border-bottom: none; }
    }
  </style>
</head>
<body>
  <header class="nav">
    <div class="nav-inner">
      <a href="/" class="brand">
        <span class="brand-squircle" id="nav-avatar"></span>
        <span>Open Instinct</span>
      </a>
      <nav class="nav-links" aria-label="Primary">
        <a href="#computer">Live computer</a>
        <a href="#architecture">Rules &amp; protocols</a>
        <a href="/store/espresso-pass">€1.00 store</a>
        <a href="/api/health">API health</a>
      </nav>
      <a href="/app" class="nav-cta">Open workspace</a>
    </div>
  </header>

  <main>
    <section class="hero">
      <div>
        <h1>Meet your <em>personal</em> shopper.</h1>
        <p class="hero-sub">
          An open-source shopping agent that runs on its own Playwright Chromium computer, checks historical prices against CamelCamelCamel, pauses before payment for your approval, and works across Web, Slack, Telegram, and MCP.
        </p>
        <div class="cta-row">
          <a href="/app" class="btn btn-primary">Open live workspace</a>
          <a href="/store/espresso-pass" class="btn btn-secondary">Preview €1.00 store</a>
        </div>
        <div class="cmd-box" role="region" aria-label="Local setup command">
          <span>$ git clone open-instinct-shopper &amp;&amp; npm install &amp;&amp; npm run dev</span>
        </div>
      </div>

      <aside class="studio" aria-label="Customize your personal shopper mascot">
        <div class="studio-stage">
          <div class="studio-mascot" id="studio-avatar"></div>
          <div class="studio-meta">
            <div class="studio-name-row">
              <input id="avatar-name" class="studio-name-input" value="Pip" maxlength="16" aria-label="Shopper name" />
            </div>
            <p class="studio-caption">
              Customize your shopper buddy here. Your choices carry straight into the live workspace and react as the browser VM runs.
            </p>
          </div>
        </div>

        <div class="ctrl-group">
          <span class="ctrl-label">Colorway</span>
          <div class="swatches" id="swatch-row"></div>
        </div>

        <div class="ctrl-group">
          <span class="ctrl-label">Silhouette</span>
          <div class="chip-row" id="shape-row"></div>
        </div>

        <div class="ctrl-group">
          <span class="ctrl-label">Expression</span>
          <div class="chip-row" id="eyes-row"></div>
        </div>

        <div class="ctrl-group">
          <span class="ctrl-label">Accessory</span>
          <div class="chip-row" id="acc-row"></div>
        </div>

        <div class="studio-foot">
          <div class="buddy-strip" id="preset-strip" aria-label="Quick presets"></div>
          <button type="button" class="chip" id="shuffle-btn">Shuffle</button>
        </div>
      </aside>
    </section>

    <section class="showcase-wrap" id="computer">
      <div class="computer-frame">
        <div class="computer-bar">
          <div class="bar-dots"><span></span><span></span><span></span></div>
          <div>open-instinct · isolated chromium vm + sandbox card vault</div>
          <div id="preview-buddy-label">PIP · READY</div>
        </div>
        <div class="computer-grid">
          <div class="c-pane">
            <div class="c-head"><span>Channels</span><span>Web · Slack · Telegram</span></div>
            <div class="c-msg user">Buy the €1.00 H-FARM Espresso Pass if it is a fair price.</div>
            <div class="c-msg" style="display:flex;gap:10px;align-items:flex-start">
              <span id="preview-mini-avatar" style="flex-shrink:0"></span>
              <span>Found Caffè H-FARM Espresso Pass at €1.00 (below €1.50 90d avg). Booting Chromium VM and pausing before card entry.</span>
            </div>
          </div>

          <div class="c-pane">
            <div class="c-head"><span>Live Agent Computer</span><span>Playwright 1120×720</span></div>
            <div class="c-browser">
              <div class="c-browser-top">
                <span>/store/espresso-pass</span>
                <span>SANDBOX DEMO</span>
              </div>
              <div class="c-item-row">
                <div>
                  <div style="font-weight:700;font-size:15px">H-FARM Meetup Espresso Pass</div>
                  <div style="font-size:12px;color:#57534E;margin-top:2px">Caffè H-FARM Roastery, Treviso</div>
                  <span class="c-price-tag">90d avg €1.50 (Good deal)</span>
                </div>
                <div style="font-size:20px;font-weight:700">€1.00</div>
              </div>
              <div class="c-pause">
                <strong>Paused at checkout (BL-1):</strong> Buyer details filled. Waiting for explicit human approval before unlocking vaulted card •••• 4242.
              </div>
            </div>
          </div>

          <div class="c-pane">
            <div class="c-head"><span>Card Vault</span><span>Locked</span></div>
            <div class="c-vault">
              <div style="display:flex;justify-content:space-between;font-family:'IBM Plex Mono',monospace;font-size:10px;color:#8E99AD">
                <span>SANDBOX VAULT</span>
                <span>VISA</span>
              </div>
              <div class="c-vault-pan">•••• •••• •••• 4242</div>
              <div style="display:flex;justify-content:space-between;font-size:11px;color:#B2BCCD">
                <span>VICTOR MOTRICALA</span>
                <span>09/28</span>
              </div>
            </div>
            <div style="font-family:'IBM Plex Mono',monospace;font-size:11.5px;color:#9CA3B4;line-height:1.6">
              Per-order cap: €25.00<br/>
              Daily budget: €50.00
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="details" id="architecture">
      <div class="panel">
        <h2>Built from requirements first</h2>
        <p>
          Every shopping channel calls the same pure TypeScript domain layer under <code>src/domain/</code>. Business rules live in <code>docs/01-business-logic/rules.md</code> and are enforced by tests and a Devin PR drift-check skill.
        </p>
        <ul class="rule-list">
          <li><span class="rule-code">BL-1</span> No autonomous payment. Every purchase stops at a single-use human approval gate before the vault unlocks.</li>
          <li><span class="rule-code">BL-2</span> Hard per-order (€25) and daily (€50) spend caps are checked at proposal time and rechecked at approval time.</li>
          <li><span class="rule-code">BL-3 / BL-5</span> Allagio sponsored offers carry explicit disclosure labels, and offline fallbacks are always labeled truthfully.</li>
        </ul>
      </div>

      <div class="panel">
        <h2>Open commerce endpoints</h2>
        <p>
          Fork once and run locally in two commands with zero API keys, or deploy the same Hono app to Cloudflare Workers or Vercel.
        </p>
        <div class="proto-links">
          <a class="proto-row" href="/app">
            <span>Live Browser-VM Workspace</span>
            <code>GET /app</code>
          </a>
          <a class="proto-row" href="/store/espresso-pass">
            <span>€1.00 Sandbox Storefront</span>
            <code>GET /store/espresso-pass</code>
          </a>
          <a class="proto-row" href="/.well-known/ucp-profile.json">
            <span>Shopify UCP Agent Profile</span>
            <code>/.well-known/ucp-profile.json</code>
          </a>
          <a class="proto-row" href="/api/health">
            <span>Health &amp; Connector Status</span>
            <code>GET /api/health</code>
          </a>
          <a class="proto-row" href="https://it.camelcamelcamel.com/" target="_blank" rel="noopener">
            <span>Historical Price Reference</span>
            <code>it.camelcamelcamel.com</code>
          </a>
        </div>
      </div>
    </section>
  </main>

  <footer>
    <span>Open Instinct Shopper · H-FARM Devin AI Meetup (10 Dec 2026)</span>
    <div class="foot-links">
      <a href="/app">Workspace</a>
      <a href="/store/espresso-pass">€1.00 Store</a>
      <a href="/api/health">Health</a>
      <a href="/.well-known/ucp-profile.json">UCP Profile</a>
    </div>
  </footer>

  <script>
    ${renderAvatarClientScript()}

    const COLORS = ['#FF5C2B', '#F5C518', '#149E63', '#E83E79', '#2563EB', '#7C4DFF'];
    const SHAPES = [
      { id: 'tote', label: 'Tote' },
      { id: 'scallop', label: 'Scallop' },
      { id: 'squircle', label: 'Squircle' },
      { id: 'cloud', label: 'Cloud' }
    ];
    const EYES = [
      { id: 'curious', label: 'Curious' },
      { id: 'shades', label: 'Shades' },
      { id: 'happy', label: 'Happy' },
      { id: 'focused', label: 'Focused' }
    ];
    const ACCS = [
      { id: 'tag', label: 'Price Tag' },
      { id: 'espresso', label: 'Espresso' },
      { id: 'bag', label: 'Mini Tote' },
      { id: 'beret', label: 'Beret' },
      { id: 'none', label: 'None' }
    ];

    let avatar = loadAvatarConfig();

    function syncAvatarUI() {
      saveAvatarConfig(avatar);
      document.documentElement.style.setProperty('--accent', avatar.color);
      document.getElementById('nav-avatar').innerHTML = renderShopperSvg(avatar, { size: 26 });
      document.getElementById('studio-avatar').innerHTML = renderShopperSvg(avatar, { size: 92 });
      document.getElementById('preview-mini-avatar').innerHTML = renderShopperSvg(avatar, { size: 30 });
      document.getElementById('preview-buddy-label').textContent = (avatar.name || 'PIP').toUpperCase() + ' · READY';
      document.getElementById('avatar-name').value = avatar.name || 'Pip';

      document.getElementById('swatch-row').innerHTML = COLORS.map(hex =>
        '<button type="button" class="swatch ' + (avatar.color === hex ? 'active' : '') + '" style="background:' + hex + '" aria-label="Color ' + hex + '" onclick="setAv(\\'color\\',\\'' + hex + '\\')"></button>'
      ).join('');

      document.getElementById('shape-row').innerHTML = SHAPES.map(x =>
        '<button type="button" class="chip ' + (avatar.shape === x.id ? 'active' : '') + '" onclick="setAv(\\'shape\\',\\'' + x.id + '\\')">' + x.label + '</button>'
      ).join('');

      document.getElementById('eyes-row').innerHTML = EYES.map(x =>
        '<button type="button" class="chip ' + (avatar.eyes === x.id ? 'active' : '') + '" onclick="setAv(\\'eyes\\',\\'' + x.id + '\\')">' + x.label + '</button>'
      ).join('');

      document.getElementById('acc-row').innerHTML = ACCS.map(x =>
        '<button type="button" class="chip ' + (avatar.accessory === x.id ? 'active' : '') + '" onclick="setAv(\\'accessory\\',\\'' + x.id + '\\')">' + x.label + '</button>'
      ).join('');

      document.getElementById('preset-strip').innerHTML = AVATAR_PRESETS.map((p, idx) =>
        '<button type="button" class="buddy-dot" title="' + p.name + '" aria-label="Preset ' + p.name + '" onclick="applyPreset(' + idx + ')">' + renderShopperSvg(p, { size: 26 }) + '</button>'
      ).join('');
    }

    window.setAv = (key, val) => {
      avatar[key] = val;
      syncAvatarUI();
    };

    window.applyPreset = (idx) => {
      avatar = { ...AVATAR_PRESETS[idx] };
      syncAvatarUI();
    };

    document.getElementById('avatar-name').addEventListener('input', (e) => {
      avatar.name = e.target.value.trim() || 'Pip';
      saveAvatarConfig(avatar);
      document.getElementById('preview-buddy-label').textContent = avatar.name.toUpperCase() + ' · READY';
    });

    document.getElementById('shuffle-btn').addEventListener('click', () => {
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      avatar = {
        name: pick(['Pip', 'Moka', 'Borsa', 'Lira', 'Sole', 'Vela']),
        color: pick(COLORS),
        shape: pick(SHAPES).id,
        eyes: pick(EYES).id,
        accessory: pick(ACCS).id
      };
      syncAvatarUI();
    });

    syncAvatarUI();
  </script>
</body>
</html>`;
}
