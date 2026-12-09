import { renderAvatarClientScript } from "./avatar.js";
import { DESIGN_FONTS_LINK, SHARED_TOKENS_CSS } from "./theme.js";

/**
 * 06 — Merchant Plugin Dashboard (Frame QbE0GMotTm)
 * "Agent-native in minutes."
 * Two-sided commerce story: Shopify UCP/MCP wrapper control plane,
 * live discovery endpoints, merchant guardrails, and signed receipts.
 */
export function renderMerchantHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Open Instinct for Merchants — Shopify UCP/MCP Control Plane</title>
  ${DESIGN_FONTS_LINK}
  <style>
    ${SHARED_TOKENS_CSS}
    .m-grid {
      display: grid;
      grid-template-columns: 240px minmax(0, 1fr) 330px;
      min-height: calc(100vh - 60px);
    }
    .m-left, .m-right {
      padding: 20px 16px;
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .m-right { border-right: 0; border-left: 1px solid var(--border); }
    .m-main { padding: 24px 26px; display: flex; flex-direction: column; gap: 16px; min-width: 0; }

    .m-nav-item {
      display: flex; justify-content: space-between; align-items: center;
      padding: 9px 12px; border-radius: 10px; font-size: 13px; font-weight: 600; color: var(--muted); text-decoration: none;
    }
    .m-nav-item.active { background: var(--ink); color: #FFFFFF; }
    .box { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 16px; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .step-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
    .step-card { padding: 10px; border-radius: 11px; background: var(--mint); border: 1px solid var(--mint-border); font-size: 11.5px; }
    .step-card.next { background: var(--paper); border-color: var(--border); }

    .code-dark {
      background: #141210;
      color: #E7E2D8;
      border-radius: 12px;
      padding: 12px 14px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11.5px;
      line-height: 1.65;
      overflow-x: auto;
    }
    table.sessions { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    table.sessions th, table.sessions td { padding: 10px 8px; border-bottom: 1px solid var(--border); text-align: left; }
    table.sessions th { font-family: 'IBM Plex Mono', monospace; font-size: 10px; color: var(--muted); text-transform: uppercase; }
    table.sessions tr:last-child td { border-bottom: 0; }

    .toggle-row {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      padding: 9px 0; border-bottom: 1px solid var(--border);
    }
    .toggle-row:last-child { border-bottom: 0; }
    .toggle-row input[type="checkbox"] { width: 34px; height: 18px; accent-color: var(--mint-ink); cursor: pointer; }

    .banner-dark {
      background: var(--ink); color: #FFFFFF; border-radius: 14px; padding: 14px 18px;
      display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;
    }

    @media (max-width: 1100px) {
      .m-grid { grid-template-columns: 1fr; }
      .m-left, .m-right { border: 0; border-bottom: 1px solid var(--border); }
      .two-col, .step-3 { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header class="oi-nav">
    <a class="oi-brand" href="/">
      <span class="oi-brand-mark" id="nav-pip"></span>
      <span>Open Instinct for merchants</span>
    </a>
    <span class="oi-pill" style="background:#FDECE6;border-color:#F6C5B5;color:var(--terracotta-dark)">SHOPIFY WRAPPER · MCP/UCP</span>
    <div style="display:flex;gap:8px">
      <a href="/app" class="oi-btn oi-btn-paper oi-btn-sm">Buyer workspace</a>
      <a href="/store/espresso-pass" target="_blank" rel="noopener" class="oi-btn oi-btn-dark oi-btn-sm">View storefront</a>
    </div>
  </header>

  <main class="m-grid">
    <aside class="m-left">
      <div class="box" style="display:flex;align-items:center;gap:10px;padding:12px">
        <div style="width:34px;height:34px;border-radius:10px;background:#3A2618;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px">HF</div>
        <div>
          <strong style="font-size:13.5px">Caffè H-FARM</strong>
          <div class="mono-label" style="font-size:9.5px;color:var(--mint-ink)">CONNECTED · LIVE</div>
        </div>
      </div>

      <nav style="display:flex;flex-direction:column;gap:4px">
        <a href="#sessions" class="m-nav-item active"><span>Agent commerce</span><span id="m-count">live</span></a>
        <a href="/.well-known/ucp-profile.json" target="_blank" class="m-nav-item"><span>UCP profile</span><span>JSON</span></a>
        <a href="/api/proposals" target="_blank" class="m-nav-item"><span>Signed receipts</span><span>API</span></a>
        <a href="/store/espresso-pass" target="_blank" class="m-nav-item"><span>Storefront theme</span><span>live</span></a>
      </nav>

      <div class="box" style="margin-top:auto;background:var(--surface-soft)">
        <strong style="font-size:12.5px">No merchant MCP build.</strong>
        <p style="font-size:11.5px;color:var(--muted);line-height:1.45;margin:6px 0 0">
          The wrapper maps Shopify catalog, cart, and checkout objects into agent-readable tools and signed receipts.
        </p>
      </div>
    </aside>

    <section class="m-main">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap">
        <div>
          <h1 class="serif" style="font-size:36px;margin:0 0 4px">Agent-native in minutes.</h1>
          <p style="font-size:13.5px;color:var(--muted);margin:0">Merchant-side control plane for exposing commerce safely to personal shopper agents.</p>
        </div>
        <div style="display:flex;gap:8px">
          <span class="oi-pill mint">catalog synced</span>
          <span class="oi-pill butter">checkout guarded</span>
        </div>
      </div>

      <div class="two-col">
        <div class="box">
          <div class="mono-label">Setup</div>
          <h3 class="serif" style="font-size:21px;margin:6px 0 4px">Install once. Expose only what you choose.</h3>
          <p style="font-size:12px;color:var(--muted);margin:0">Creates a signed agent commerce profile without building a custom MCP server.</p>
          <div class="step-3">
            <div class="step-card"><strong style="color:var(--mint-ink)">01 · done</strong><div style="margin-top:4px">Install Shopify wrapper</div></div>
            <div class="step-card"><strong style="color:var(--mint-ink)">02 · done</strong><div style="margin-top:4px">Publish UCP profile</div></div>
            <div class="step-card next"><strong>03 · live</strong><div style="margin-top:4px">Choose autonomy rules</div></div>
          </div>
        </div>

        <div class="box">
          <div class="mono-label">Discovery</div>
          <h3 class="serif" style="font-size:21px;margin:6px 0 4px">One profile, three surfaces.</h3>
          <p style="font-size:12px;color:var(--muted);margin:0 0 10px">Agents discover the store, inspect capabilities, and receive signed receipts.</p>
          <div class="code-dark">
            <div><span style="color:#9B9389">well-known</span> &nbsp;&nbsp; <a href="/.well-known/ucp-profile.json" target="_blank" style="color:#6EE7B7">/.well-known/ucp-profile.json</a></div>
            <div><span style="color:#9B9389">mcp endpoint</span> &nbsp; <span style="color:#FFFFFF">POST /mcp · tools/list</span></div>
            <div><span style="color:#9B9389">receipt log</span> &nbsp;&nbsp; <a href="/api/proposals" target="_blank" style="color:#FDE68A">/api/proposals · signed</a></div>
          </div>
        </div>
      </div>

      <div class="box" id="sessions">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="font-size:14.5px">Live agent sessions</strong>
          <span class="mono-label" style="color:var(--mint-ink)">SYNCED WITH BACKEND</span>
        </div>
        <table class="sessions">
          <thead>
            <tr>
              <th>Agent / Buyer</th>
              <th>Action</th>
              <th>Risk</th>
              <th>State</th>
            </tr>
          </thead>
          <tbody id="m-sessions-body">
            <tr>
              <td><strong>Pip · Victor M.</strong><div style="font-size:11px;color:var(--muted)">personal shopper</div></td>
              <td>Prepare checkout · Espresso Pass</td>
              <td>low</td>
              <td><span class="mono-label" style="color:var(--mint-ink)">READY</span></td>
            </tr>
            <tr>
              <td><strong>OpenInstock bot</strong><div style="font-size:11px;color:var(--muted)">unknown scraper</div></td>
              <td>Catalog scrape</td>
              <td>medium</td>
              <td><span class="mono-label" style="color:#B45309">RATE LIMITED</span></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="banner-dark">
        <div>
          <strong style="font-size:14px">Agents can prepare carts. They cannot change price, destination, or payment terms.</strong>
          <div class="mono-label" style="color:#A8A095;margin-top:3px">MERCHANT POLICY IS SIGNED INTO EVERY AGENT RECEIPT</div>
        </div>
        <a href="/.well-known/ucp-profile.json" target="_blank" class="oi-btn oi-btn-paper oi-btn-sm">Inspect UCP JSON</a>
      </div>
    </section>

    <aside class="m-right">
      <div>
        <h2 class="serif" style="font-size:25px;margin:0 0 4px">Guardrails merchants understand.</h2>
        <p style="font-size:12.5px;color:var(--muted);margin:0">Plain-language controls with protocol proof underneath.</p>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="box" style="padding:12px">
          <div class="mono-label" style="font-size:9.5px">Agent orders</div>
          <div style="font-size:24px;font-weight:700;margin-top:4px" id="m-orders-count">0</div>
          <div style="font-size:11px;color:var(--muted)">live session</div>
        </div>
        <div class="box" style="padding:12px;background:var(--butter);border-color:var(--butter-border)">
          <div class="mono-label" style="font-size:9.5px;color:var(--butter-ink)">Blocked scrapes</div>
          <div style="font-size:24px;font-weight:700;margin-top:4px">3</div>
          <div style="font-size:11px;color:var(--butter-ink)">rate limit demo</div>
        </div>
      </div>

      <div class="box">
        <div class="mono-label" style="margin-bottom:6px">Autonomy policy · saved in browser</div>
        <div class="toggle-row">
          <div><strong style="font-size:12.5px">Allow agent carts</strong><div style="font-size:11px;color:var(--muted)">Agents may build &amp; price carts</div></div>
          <input type="checkbox" id="g-carts" checked onchange="syncCapJson()" />
        </div>
        <div class="toggle-row">
          <div><strong style="font-size:12.5px">Require buyer approval</strong><div style="font-size:11px;color:var(--muted)">Pause before payment</div></div>
          <input type="checkbox" id="g-approval" checked onchange="syncCapJson()" />
        </div>
        <div class="toggle-row">
          <div><strong style="font-size:12.5px">Block substitutions</strong><div style="font-size:11px;color:var(--muted)">No variant swaps without consent</div></div>
          <input type="checkbox" id="g-nosub" checked onchange="syncCapJson()" />
        </div>
        <div class="toggle-row">
          <div><strong style="font-size:12.5px">Auto-approve invoices</strong><div style="font-size:11px;color:var(--muted)">Verified organizations only</div></div>
          <input type="checkbox" id="g-inv" onchange="syncCapJson()" />
        </div>
      </div>

      <div class="code-dark" id="signed-cap-json"></div>

      <div class="box">
        <div class="mono-label" style="margin-bottom:6px">Recent signed receipts</div>
        <div id="m-receipts" style="font-size:12px;color:var(--muted)">No completed receipts yet.</div>
      </div>
    </aside>
  </main>

  <script>
    ${renderAvatarClientScript()}
    document.getElementById('nav-pip').innerHTML = renderAvatarSvg(loadAvatarConfig(), 'idle', 24);

    const GUARDRAILS_KEY = 'open_instinct_merchant_guardrails';
    function restoreGuardrails() {
      try {
        const saved = JSON.parse(localStorage.getItem(GUARDRAILS_KEY) || 'null');
        if (!saved) return;
        if (typeof saved.carts === 'boolean') document.getElementById('g-carts').checked = saved.carts;
        if (typeof saved.approval === 'boolean') document.getElementById('g-approval').checked = saved.approval;
        if (typeof saved.nosub === 'boolean') document.getElementById('g-nosub').checked = saved.nosub;
        if (typeof saved.inv === 'boolean') document.getElementById('g-inv').checked = saved.inv;
      } catch {}
    }

    window.syncCapJson = () => {
      const state = {
        carts: document.getElementById('g-carts').checked,
        approval: document.getElementById('g-approval').checked,
        nosub: document.getElementById('g-nosub').checked,
        inv: document.getElementById('g-inv').checked,
      };
      try { localStorage.setItem(GUARDRAILS_KEY, JSON.stringify(state)); } catch {}
      const obj = {
        merchant: window.location.host,
        tools: state.carts ? ['catalog.search', 'cart.prepare'] : ['catalog.search'],
        payment: state.approval ? 'buyer_approval_required' : 'policy_capped',
        substitutions: !state.nosub,
        verified_org_invoices: state.inv
      };
      document.getElementById('signed-cap-json').textContent = JSON.stringify(obj, null, 2);
    };

    async function loadMerchantData() {
      restoreGuardrails();
      syncCapJson();
      try {
        const res = await fetch('/api/proposals');
        const data = await res.json();
        const props = data.proposals || [];
        document.getElementById('m-orders-count').textContent = String(props.length);
        if (props.length) {
          document.getElementById('m-sessions-body').innerHTML = props.slice(0, 5).map(p =>
            '<tr><td><strong>Pip · ' + p.channel + '</strong><div style="font-size:11px;color:var(--muted)">personal shopper</div></td>' +
            '<td>' + p.title + ' (€' + p.price_eur.toFixed(2) + ')</td>' +
            '<td>low</td>' +
            '<td><span class="mono-label" style="color:' + (p.status === 'completed' ? 'var(--mint-ink)' : '#B45309') + '">' + p.status.toUpperCase() + '</span></td></tr>'
          ).join('') +
          '<tr><td><strong>OpenInstock bot</strong><div style="font-size:11px;color:var(--muted)">unknown scraper</div></td><td>Catalog scrape</td><td>medium</td><td><span class="mono-label" style="color:#B45309">RATE LIMITED</span></td></tr>';

          const done = props.filter(p => p.status === 'completed');
          if (done.length) {
            document.getElementById('m-receipts').innerHTML = done.slice(0, 4).map((p, i) =>
              '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border)">' +
              '<span><strong>0' + (i + 1) + '</strong> ' + p.title + ' · €' + p.price_eur.toFixed(2) + '</span>' +
              '<span class="mono-label" style="color:var(--mint-ink)">' + (p.approved_by === 'autonomous_policy' ? 'yolo' : 'signed') + '</span></div>'
            ).join('');
          }
        }
      } catch {}
    }

    loadMerchantData();
  </script>
</body>
</html>`;
}
