export function renderShopperHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Open Instinct Shopper — H-FARM Devin AI Meetup</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&family=Inter:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #F7F6F5;
      --surface: #FFFFFF;
      --surface-muted: #ECEAE6;
      --ink: #191919;
      --ink-muted: #5A5A5A;
      --accent: #317CFF;
      --accent-soft: #EBF2FF;
      --border: #E0DDD7;
      --success: #0E7A4B;
      --danger: #C23030;
      --sponsored: #7A4B00;
      --sponsored-bg: #FFF6E5;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
    }
    .accent-rail {
      position: fixed;
      top: 0; left: 0; bottom: 0;
      width: 8px;
      background: var(--accent);
      z-index: 20;
    }
    .shell {
      max-width: 1240px;
      margin: 0 auto;
      padding: 28px 28px 64px 36px;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 20px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .kicker {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent);
      margin-bottom: 6px;
    }
    h1 {
      font-family: 'Inter', sans-serif;
      font-size: 32px;
      margin: 0;
      letter-spacing: -0.02em;
    }
    .subtitle {
      margin: 6px 0 0;
      color: var(--ink-muted);
      font-size: 15px;
    }
    .status-strip {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .pill {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      padding: 5px 10px;
      border-radius: 4px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--ink-muted);
    }
    .pill.live {
      border-color: #B7E4CE;
      background: #EEFBF4;
      color: var(--success);
    }
    .grid {
      display: grid;
      grid-template-columns: 1.55fr 1fr;
      gap: 24px;
      margin-top: 24px;
      align-items: start;
    }
    @media (max-width: 920px) {
      .grid { grid-template-columns: 1fr; }
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 20px;
    }
    .card + .card { margin-top: 16px; }
    .search-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    input[type="text"], input[type="number"] {
      font-family: inherit;
      font-size: 15px;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--bg);
      color: var(--ink);
    }
    input[type="text"] { flex: 1; min-width: 220px; }
    input[type="number"] { width: 116px; }
    button {
      font-family: 'Inter', sans-serif;
      font-size: 14px;
      font-weight: 600;
      padding: 10px 16px;
      border-radius: 6px;
      border: 1px solid transparent;
      cursor: pointer;
      transition: opacity 0.15s;
    }
    button:hover { opacity: 0.9; }
    .btn-primary { background: var(--accent); color: #fff; }
    .btn-secondary { background: var(--surface-muted); color: var(--ink); border-color: var(--border); }
    .btn-danger { background: #FDF0F0; color: var(--danger); border-color: #F2C4C4; }
    .btn-sm { padding: 7px 12px; font-size: 13px; }
    .presets {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 12px;
      align-items: center;
    }
    .chip {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      background: var(--surface-muted);
      color: var(--ink);
      border: none;
      padding: 6px 10px;
      border-radius: 4px;
      cursor: pointer;
    }
    .chip:hover { background: var(--accent-soft); color: var(--accent); }
    .toggles {
      display: flex;
      gap: 16px;
      margin-top: 12px;
      font-size: 13px;
      color: var(--ink-muted);
    }
    .result-item {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
      margin-top: 12px;
      background: var(--surface);
    }
    .result-item.sponsored {
      border-color: #F2D29B;
      background: #FFFCF6;
    }
    .result-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }
    .result-title {
      font-family: 'Inter', sans-serif;
      font-size: 16px;
      font-weight: 600;
      margin: 0;
    }
    .price {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 18px;
      font-weight: 500;
      white-space: nowrap;
    }
    .meta-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 8px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
    }
    .badge {
      padding: 3px 8px;
      border-radius: 4px;
      background: var(--surface-muted);
      color: var(--ink-muted);
    }
    .badge.score { background: var(--accent-soft); color: var(--accent); }
    .badge.sponsored { background: var(--sponsored-bg); color: var(--sponsored); border: 1px solid #F2D29B; }
    .badge.over { background: #FDF0F0; color: var(--danger); }
    .reason {
      font-size: 13px;
      color: var(--ink-muted);
      margin: 10px 0 12px;
    }
    .actions {
      display: flex;
      gap: 10px;
      align-items: center;
      flex-wrap: wrap;
    }
    .actions a {
      font-size: 13px;
      color: var(--accent);
      text-decoration: none;
    }
    .budget-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-top: 12px;
    }
    .stat {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 10px;
    }
    .stat-label {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10px;
      text-transform: uppercase;
      color: var(--ink-muted);
    }
    .stat-value {
      font-family: 'Inter', sans-serif;
      font-size: 20px;
      font-weight: 700;
      margin-top: 4px;
    }
    .proposal {
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 14px;
      margin-top: 12px;
      background: var(--bg);
    }
    .proposal.completed { border-color: #B7E4CE; background: #F4FBF7; }
    .proposal.rejected { opacity: 0.65; }
    .toast {
      margin-top: 12px;
      padding: 10px 12px;
      border-radius: 6px;
      font-size: 13px;
      display: none;
    }
    .toast.error { display: block; background: #FDF0F0; color: var(--danger); border: 1px solid #F2C4C4; }
    .toast.ok { display: block; background: #EEFBF4; color: var(--success); border: 1px solid #B7E4CE; }
    .section-title {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--ink-muted);
      margin: 0 0 8px;
    }
    .mono { font-family: 'IBM Plex Mono', monospace; font-size: 12px; }
  </style>
</head>
<body>
  <div class="accent-rail"></div>
  <div class="shell">
    <header>
      <div>
        <div class="kicker">Devin AI Meetup · H-FARM · 10 Dec 2026</div>
        <h1>Open Instinct Shopper</h1>
        <p class="subtitle">Open-source personal shopper built with the Layered-Docs Blueprint — Shopify UCP MCP, Allagio sponsored offers, and human-approved Stripe Checkout.</p>
      </div>
      <div class="status-strip" id="status-strip">
        <span class="pill">Loading connectors...</span>
      </div>
    </header>

    <div class="grid">
      <section>
        <div class="card">
          <div class="section-title">1. Search Across Agent-Native Stores</div>
          <form id="search-form" class="search-row">
            <input id="query-input" type="text" value="espresso coffee" placeholder="What should your agent find?" />
            <input id="budget-input" type="number" step="1" min="1" value="25" title="Max budget (EUR)" />
            <button type="submit" class="btn-primary">Search</button>
          </form>
          <div class="presets">
            <span class="mono" style="color:var(--ink-muted)">Presets:</span>
            <button type="button" class="chip" data-q="espresso coffee" data-b="25">Espresso ≤ €25</button>
            <button type="button" class="chip" data-q="shuttle bus ticket" data-b="10">H-FARM Bus ≤ €10</button>
            <button type="button" class="chip" data-q="running shoes" data-b="130">Running Shoes ≤ €130</button>
            <button type="button" class="chip" data-q="linen pillowcase" data-b="60">Linen Pillow ≤ €60</button>
          </div>
          <div class="toggles">
            <label><input type="checkbox" id="include-sponsored" checked /> Include Allagio sponsored offers (BL-3)</label>
            <label><input type="checkbox" id="offline-only" /> Force offline fallback (BL-5)</label>
          </div>
          <div id="search-toast" class="toast"></div>
        </div>

        <div id="results-container"></div>
      </section>

      <aside>
        <div class="card">
          <div class="section-title">2. Hard Spend-Cap Guardrails (BL-2)</div>
          <div class="budget-grid" id="budget-grid">
            <div class="stat"><div class="stat-label">Max / Order</div><div class="stat-value" id="stat-order">€25</div></div>
            <div class="stat"><div class="stat-label">Spent Today</div><div class="stat-value" id="stat-spent">€0</div></div>
            <div class="stat"><div class="stat-label">Remaining</div><div class="stat-value" id="stat-remaining">€50</div></div>
          </div>
        </div>

        <div class="card">
          <div class="section-title">3. Human-in-the-Loop Approval Gate (BL-1)</div>
          <p style="margin:0;font-size:13px;color:var(--ink-muted)">
            Proposals created from Web, Slack, Telegram, or <span class="mono">POST /mcp</span> pause here until explicitly approved with their token.
          </p>
          <div id="proposals-container"></div>
        </div>

        <div class="card">
          <div class="section-title">Blueprint & Live Bot Endpoints</div>
          <div class="mono" style="display:grid;gap:6px;color:var(--ink-muted)">
            <div>MCP Server: <strong>POST /mcp</strong></div>
            <div>UCP Profile: <strong>GET /.well-known/ucp-profile.json</strong></div>
            <div>Slack Webhook: <strong>POST /api/webhooks/slack</strong></div>
            <div>Telegram Webhook: <strong>POST /api/webhooks/telegram</strong></div>
            <div>Source of Truth: <strong>docs/01-business-logic/rules.md</strong></div>
          </div>
        </div>
      </aside>
    </div>
  </div>

  <script>
    const resultsEl = document.getElementById('results-container');
    const proposalsEl = document.getElementById('proposals-container');
    const toastEl = document.getElementById('search-toast');
    const statusStrip = document.getElementById('status-strip');

    function showToast(msg, kind) {
      toastEl.textContent = msg;
      toastEl.className = 'toast ' + kind;
    }

    async function loadHealth() {
      const res = await fetch('/api/health');
      const data = await res.json();
      const pills = [
        { label: 'MCP Server', on: true },
        { label: 'Stripe: ' + data.connectors.stripe, on: data.connectors.stripe !== 'sandbox_demo' },
        { label: 'Slack', on: data.connectors.slack },
        { label: 'Telegram', on: data.connectors.telegram },
        { label: 'Allagio MCP', on: true }
      ];
      statusStrip.innerHTML = pills.map(p =>
        '<span class="pill ' + (p.on ? 'live' : '') + '">' + p.label + '</span>'
      ).join('');
    }

    async function loadBudgetAndProposals() {
      const [bRes, pRes] = await Promise.all([fetch('/api/budget'), fetch('/api/proposals')]);
      const b = await bRes.json();
      const p = await pRes.json();
      document.getElementById('stat-order').textContent = '€' + b.max_order_eur.toFixed(0);
      document.getElementById('stat-spent').textContent = '€' + b.spent_today_eur.toFixed(2);
      document.getElementById('stat-remaining').textContent = '€' + b.remaining_today_eur.toFixed(2);

      if (!p.proposals.length) {
        proposalsEl.innerHTML = '<p class="mono" style="color:var(--ink-muted);margin-top:12px;">No pending proposals yet. Pick a product to test BL-1.</p>';
        return;
      }
      proposalsEl.innerHTML = p.proposals.map(item => {
        const actions = item.status === 'pending_approval'
          ? '<div class="actions" style="margin-top:10px">' +
              '<button class="btn-primary btn-sm" onclick="approveProposal(\\'' + item.id + '\\', \\'' + item.approval_token + '\\')">Approve & Pay</button>' +
              '<button class="btn-danger btn-sm" onclick="rejectProposal(\\'' + item.id + '\\')">Reject</button>' +
            '</div>'
          : (item.checkout_url
              ? '<div style="margin-top:8px"><a href="' + item.checkout_url + '" target="_blank" rel="noopener">Open Stripe Checkout →</a></div>'
              : '<div class="mono" style="margin-top:8px;color:var(--success)">Receipt: ' + (item.receipt_id || item.status) + ' (' + (item.payment_mode || '') + ')</div>');

        return '<div class="proposal ' + item.status + '">' +
          '<div class="result-top"><strong>' + item.title + '</strong><span class="mono">€' + item.price_eur.toFixed(2) + '</span></div>' +
          '<div class="meta-row"><span class="badge">' + item.status + '</span><span class="badge">via ' + item.channel + '</span><span class="badge">' + item.id + '</span></div>' +
          (item.sponsored && item.disclosure ? '<div class="meta-row"><span class="badge sponsored">' + item.disclosure + '</span></div>' : '') +
          actions +
        '</div>';
      }).join('');
    }

    async function runSearch() {
      toastEl.className = 'toast';
      const query = document.getElementById('query-input').value.trim();
      const maxPrice = parseFloat(document.getElementById('budget-input').value);
      const includeSponsored = document.getElementById('include-sponsored').checked;
      const offlineOnly = document.getElementById('offline-only').checked;

      resultsEl.innerHTML = '<div class="card" style="margin-top:12px">Querying Shopify UCP MCP & Allagio...</div>';
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          max_price_eur: Number.isFinite(maxPrice) ? maxPrice : undefined,
          include_sponsored: includeSponsored,
          offline_only: offlineOnly
        })
      });
      const data = await res.json();
      if (!data.results.length) {
        resultsEl.innerHTML = '<div class="card" style="margin-top:12px">No matching in-stock items found.</div>';
        return;
      }

      resultsEl.innerHTML = data.results.map((item, idx) => {
        const payload = encodeURIComponent(JSON.stringify(item));
        return '<div class="result-item ' + (item.sponsored ? 'sponsored' : '') + '">' +
          '<div class="result-top">' +
            '<div><h3 class="result-title">' + item.title + '</h3><div style="font-size:13px;color:var(--ink-muted)">' + item.merchant + '</div></div>' +
            '<div class="price">€' + item.price_eur.toFixed(2) + '</div>' +
          '</div>' +
          '<div class="meta-row">' +
            '<span class="badge score">Match ' + item.match_score + '/100</span>' +
            '<span class="badge">' + item.source + '</span>' +
            (!item.within_budget ? '<span class="badge over">Over query budget</span>' : '') +
            (item.sponsored ? '<span class="badge sponsored">' + item.disclosure + '</span>' : '') +
          '</div>' +
          '<p class="reason">' + item.reason + '</p>' +
          '<div class="actions">' +
            '<button class="btn-primary btn-sm" onclick="proposeItem(\\'' + payload + '\\')">Propose Purchase</button>' +
            '<a href="' + (item.tracked_url || item.product_url) + '" target="_blank" rel="noopener">View source →</a>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    window.proposeItem = async function(encoded) {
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
          channel: 'web'
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Proposal rejected by business logic.', 'error');
      } else {
        showToast('Proposal ' + data.proposal.id + ' created — awaiting human approval (BL-1).', 'ok');
      }
      await loadBudgetAndProposals();
    };

    window.approveProposal = async function(id, token) {
      const res = await fetch('/api/proposals/' + id + '/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approval_token: token, approved_by: 'web-human' })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Approval failed.', 'error');
      } else {
        showToast('Approved ' + id + ' (' + data.proposal.payment_mode + ').', 'ok');
      }
      await loadBudgetAndProposals();
    };

    window.rejectProposal = async function(id) {
      await fetch('/api/proposals/' + id + '/reject', { method: 'POST' });
      showToast('Rejected proposal ' + id + '.', 'ok');
      await loadBudgetAndProposals();
    };

    document.getElementById('search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      runSearch();
    });

    document.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('query-input').value = btn.dataset.q;
        document.getElementById('budget-input').value = btn.dataset.b;
        runSearch();
      });
    });

    loadHealth();
    loadBudgetAndProposals();
    runSearch();
  </script>
</body>
</html>`;
}
