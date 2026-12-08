export function renderLandingHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Open Instinct — Your Open-Source Personal Shopper</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #FAFAF8;
      --surface: #FFFFFF;
      --ink: #111111;
      --muted: #5A5A56;
      --border: #E6E4DE;
      --accent: #317CFF;
      --accent-dark: #1E63E0;
      --dark: #111317;
      --green: #0E8A55;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: var(--bg);
      color: var(--ink);
      -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; text-decoration: none; }
    .container { max-width: 1140px; margin: 0 auto; padding: 0 24px; }
    nav {
      position: sticky; top: 0; z-index: 30;
      background: rgba(250, 250, 248, 0.88);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
    }
    .nav-inner {
      height: 68px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .logo {
      display: flex; align-items: center; gap: 10px;
      font-weight: 700; font-size: 16px; letter-spacing: -0.02em;
    }
    .logo-mark {
      width: 26px; height: 26px; border-radius: 7px;
      background: var(--dark);
      color: #fff;
      display: grid; place-items: center;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12px; font-weight: 600;
    }
    .nav-links {
      display: flex; align-items: center; gap: 28px;
      font-size: 14px; color: var(--muted);
    }
    .nav-links a:hover { color: var(--ink); }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 10px 18px; border-radius: 9px;
      font-size: 14px; font-weight: 600;
      transition: all 0.15s ease;
      cursor: pointer; border: 1px solid transparent;
    }
    .btn-dark { background: var(--ink); color: #fff; }
    .btn-dark:hover { background: #262626; }
    .btn-accent { background: var(--accent); color: #fff; }
    .btn-accent:hover { background: var(--accent-dark); }
    .btn-outline { background: var(--surface); color: var(--ink); border-color: var(--border); }
    .btn-outline:hover { border-color: #BDBAB2; }
    .btn-lg { padding: 14px 24px; font-size: 15px; border-radius: 10px; }

    /* Hero */
    .hero { padding: 84px 0 64px; text-align: center; }
    .eyebrow {
      display: inline-flex; align-items: center; gap: 8px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12px; color: var(--muted);
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 6px 14px; border-radius: 999px;
      margin-bottom: 24px;
    }
    .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--green); }
    .hero h1 {
      font-size: clamp(40px, 6vw, 68px);
      line-height: 1.04;
      letter-spacing: -0.035em;
      font-weight: 800;
      max-width: 860px;
      margin: 0 auto 20px;
    }
    .hero p {
      font-size: 19px; line-height: 1.55;
      color: var(--muted);
      max-width: 640px;
      margin: 0 auto 34px;
    }
    .hero-cta {
      display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;
      margin-bottom: 22px;
    }
    .install-cmd {
      display: inline-flex; align-items: center; gap: 12px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12px; color: #3D3D3A;
      background: #F1EFEA;
      border: 1px solid var(--border);
      padding: 9px 16px; border-radius: 8px;
    }

    /* Product Preview Window */
    .preview-shell {
      margin-top: 52px;
      background: var(--dark);
      border-radius: 16px;
      padding: 14px;
      box-shadow: 0 30px 80px rgba(17, 19, 23, 0.16);
      text-align: left;
      color: #ECEEF2;
    }
    .preview-bar {
      display: flex; align-items: center; justify-content: space-between;
      padding: 4px 10px 12px;
      border-bottom: 1px solid rgba(255,255,255,0.08);
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px; color: #9BA3B4;
    }
    .dots { display: flex; gap: 6px; }
    .dots span { width: 10px; height: 10px; border-radius: 50%; background: #2D323E; }
    .preview-grid {
      display: grid;
      grid-template-columns: 1fr 1.35fr 0.9fr;
      gap: 12px;
      margin-top: 12px;
    }
    @media (max-width: 880px) {
      .preview-grid { grid-template-columns: 1fr; }
      .nav-links { display: none; }
    }
    .pane {
      background: #171A21;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 10px;
      padding: 16px;
    }
    .pane-label {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10px; letter-spacing: 0.08em;
      text-transform: uppercase; color: #7C8598;
      margin-bottom: 12px;
      display: flex; justify-content: space-between;
    }
    .msg {
      padding: 10px 12px; border-radius: 9px; font-size: 13px; line-height: 1.45;
      margin-bottom: 10px;
    }
    .msg-user { background: #262C38; color: #fff; margin-left: 18px; }
    .msg-agent { background: #1E2430; color: #D7DCE6; border: 1px solid rgba(255,255,255,0.06); }
    .vm-mock {
      background: #FAF8F5; color: #161616;
      border-radius: 8px; padding: 16px;
      min-height: 196px;
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .vm-url {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px; color: #6B655D;
      background: #EEECE7; padding: 6px 10px; border-radius: 6px;
      margin-bottom: 12px;
    }
    .vault-card {
      background: linear-gradient(135deg, #1E2433 0%, #0E1117 100%);
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: 10px;
      padding: 16px;
      margin-bottom: 12px;
    }
    .vault-num {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 15px; letter-spacing: 0.12em;
      margin: 16px 0 12px;
    }
    .badge-live {
      display: inline-flex; align-items: center; gap: 6px;
      font-family: 'IBM Plex Mono', monospace; font-size: 10px;
      padding: 3px 8px; border-radius: 999px;
      background: rgba(49, 124, 255, 0.18); color: #8AB4FF;
    }

    /* Protocols strip */
    .strip {
      padding: 36px 0;
      border-top: 1px solid var(--border);
      border-bottom: 1px solid var(--border);
      margin-top: 40px;
    }
    .strip-inner {
      display: flex; justify-content: space-between; align-items: center;
      gap: 20px; flex-wrap: wrap;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12px; color: var(--muted);
    }

    /* Bento Features */
    .section { padding: 80px 0; }
    .section-head { max-width: 640px; margin-bottom: 40px; }
    .section-head h2 {
      font-size: 36px; letter-spacing: -0.03em; margin: 0 0 12px;
    }
    .section-head p { font-size: 16px; color: var(--muted); margin: 0; line-height: 1.6; }
    .bento {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 18px;
    }
    @media (max-width: 820px) { .bento { grid-template-columns: 1fr; } }
    .bento-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 26px;
    }
    .bento-num {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12px; color: var(--accent); margin-bottom: 14px;
    }
    .bento-card h3 { font-size: 19px; margin: 0 0 10px; letter-spacing: -0.02em; }
    .bento-card p { font-size: 14px; color: var(--muted); line-height: 1.6; margin: 0; }

    /* Footer */
    footer {
      border-top: 1px solid var(--border);
      padding: 36px 0 48px;
      font-size: 13px; color: var(--muted);
    }
    .footer-inner {
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;
    }
  </style>
</head>
<body>
  <nav>
    <div class="container nav-inner">
      <a href="/" class="logo">
        <span class="logo-mark">OI</span>
        <span>Open Instinct</span>
      </a>
      <div class="nav-links">
        <a href="#features">How it works</a>
        <a href="/store/espresso-pass">€1.00 Live Store</a>
        <a href="/api/health">API &amp; MCP</a>
      </div>
      <div style="display:flex;gap:10px;align-items:center">
        <a href="/app" class="btn btn-dark">Launch Workspace →</a>
      </div>
    </div>
  </nav>

  <main>
    <section class="hero">
      <div class="container">
        <div class="eyebrow">
          <span class="dot"></span>
          <span>Open-source personal shopper · Shopify UCP MCP · Allagio · Stripe</span>
        </div>
        <h1>Your personal shopper.<br/>Running on its own computer.</h1>
        <p>
          Text it on Slack, Telegram, or Web. It searches real agent-native stores, opens a live browser VM,
          fills checkout, pauses for your approval, and pays with your vaulted card under hard spend caps.
        </p>
        <div class="hero-cta">
          <a href="/app" class="btn btn-accent btn-lg">Open Live Agent Workspace →</a>
          <a href="/store/espresso-pass" class="btn btn-outline btn-lg">Preview €1.00 Espresso Store</a>
        </div>
        <div class="install-cmd">
          <span>$</span>
          <code>git clone open-instinct-shopper &amp;&amp; npm install &amp;&amp; npm run dev</code>
        </div>

        <div class="preview-shell">
          <div class="preview-bar">
            <div class="dots"><span></span><span></span><span></span></div>
            <div>open-instinct · isolated chromium vm + encrypted card vault</div>
            <div class="badge-live">● LIVE BROWSER READY</div>
          </div>
          <div class="preview-grid">
            <div class="pane">
              <div class="pane-label"><span>SLACK / TELEGRAM / WEB</span><span>CHANNEL</span></div>
              <div class="msg msg-user">Buy me the €1.00 H-FARM Espresso Pass</div>
              <div class="msg msg-agent">
                Found <strong>H-FARM Meetup Espresso Pass (€1.00)</strong>. Checked Vault spend cap (€25/order).
                Opened browser VM and filled checkout — <strong>tap Approve to unlock card •••• 4242.</strong>
              </div>
              <div style="display:flex;gap:8px;margin-top:12px">
                <a href="/app" class="btn btn-accent" style="padding:7px 12px;font-size:12px;flex:1">Try Live in Workspace →</a>
              </div>
            </div>

            <div class="pane">
              <div class="pane-label"><span>LIVE AGENT COMPUTER (PLAYWRIGHT)</span><span>1120×720</span></div>
              <div class="vm-mock">
                <div>
                  <div class="vm-url">https://caffe-hfarm.local/store/espresso-pass</div>
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <strong>H-FARM Meetup Espresso Pass</strong>
                    <span style="font-weight:700;font-size:18px">€1.00</span>
                  </div>
                  <p style="font-size:12px;color:#5C564E;margin:6px 0 12px">
                    Agent filled buyer details and paused right before clicking Pay (BL-1).
                  </p>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid #E5E2DC;font-family:'IBM Plex Mono',monospace;font-size:11px;color:#0E8A55">
                  <span>● PAUSED · AWAITING HUMAN APPROVAL</span>
                  <span>BL-1 · BL-2</span>
                </div>
              </div>
            </div>

            <div class="pane">
              <div class="pane-label"><span>CARD VAULT</span><span>LOCKED</span></div>
              <div class="vault-card">
                <div style="display:flex;justify-content:space-between;font-size:11px;color:#8D96A8">
                  <span>VIRTUAL DEBIT</span><span>VISA</span>
                </div>
                <div class="vault-num">•••• •••• •••• 4242</div>
                <div style="display:flex;justify-content:space-between;font-size:11px;color:#8D96A8">
                  <span>VICTOR MOTRICALA</span><span>09/28</span>
                </div>
              </div>
              <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:#9BA3B4;display:grid;gap:6px">
                <div>Per-order cap: <strong style="color:#fff">€25.00</strong></div>
                <div>Daily budget: <strong style="color:#fff">€50.00</strong></div>
                <div>Auto-charge: <strong style="color:#fff">Disabled (BL-1)</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="strip">
      <div class="container strip-inner">
        <span>SHOPIFY UCP MCP (/api/ucp/mcp)</span>
        <span>ALLAGIO ORP SPONSORED OFFERS</span>
        <span>STRIPE CHECKOUT</span>
        <span>PLAYWRIGHT CHROMIUM VM</span>
        <span>SLACK &amp; TELEGRAM</span>
        <span>INBOUND MCP SERVER (/mcp)</span>
      </div>
    </section>

    <section class="section" id="features">
      <div class="container">
        <div class="section-head">
          <h2>Built like production software — not a throwaway prompt.</h2>
          <p>
            Every invariant is defined in layered Markdown specs before a single line of code,
            enforced by automated tests, and audited on every pull request by a Devin drift-check skill.
          </p>
        </div>
        <div class="bento">
          <div class="bento-card">
            <div class="bento-num">01 · ISOLATED BROWSER VM</div>
            <h3>Watch every click live</h3>
            <p>
              Instead of a black box, your agent runs a real Chromium browser, navigates real merchant pages,
              verifies price and stock, and streams live frames straight to your workspace.
            </p>
          </div>
          <div class="bento-card">
            <div class="bento-num">02 · ENCRYPTED CARD VAULT</div>
            <h3>You stay in control of the card</h3>
            <p>
              Your prepaid debit card stays locked in the vault under strict per-order and daily spend caps.
              The browser pauses at checkout until you explicitly approve via Web, Slack, or Telegram.
            </p>
          </div>
          <div class="bento-card">
            <div class="bento-num">03 · AGENT-NATIVE COMMERCE</div>
            <h3>Shopify UCP + Allagio + MCP</h3>
            <p>
              Queries live Shopify catalogs via <code>/api/ucp/mcp</code>, surfaces clearly disclosed Allagio
              partner offers, and exposes itself as an MCP server so Devin or Claude can shop through it.
            </p>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer>
    <div class="container footer-inner">
      <div><strong>Open Instinct Shopper</strong> — Built with Devin for the H-FARM AI Meetup (10 Dec 2026).</div>
      <div style="display:flex;gap:18px">
        <a href="/app">Workspace</a>
        <a href="/store/espresso-pass">€1.00 Store</a>
        <a href="/.well-known/ucp-profile.json">UCP Profile</a>
      </div>
    </div>
  </footer>
</body>
</html>`;
}
