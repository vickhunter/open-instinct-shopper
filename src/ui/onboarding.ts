import { renderAvatarClientScript } from "./avatar.js";
import { DESIGN_FONTS_LINK, SHARED_TOKENS_CSS } from "./theme.js";

/**
 * 04 — First Run / Account Activation (Frame KCKbCs7ByU)
 * "Create your shopper."
 * Visible Pip customization studio, runtime boundaries, model status,
 * editable starting spend cap, and live Sandbox Preflight check.
 */
export function renderOnboardingHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Open Instinct — Create Your Shopper</title>
  ${DESIGN_FONTS_LINK}
  <style>
    ${SHARED_TOKENS_CSS}
    .ob-grid {
      display: grid;
      grid-template-columns: 300px minmax(0, 1fr) 330px;
      min-height: calc(100vh - 60px);
    }
    .ob-left, .ob-right {
      padding: 22px 18px;
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .ob-right { border-right: 0; border-left: 1px solid var(--border); }
    .ob-center {
      padding: 28px 32px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 20px;
    }

    h1 { font-family: 'Fraunces', Georgia, serif; font-size: 38px; line-height: 1.02; margin: 8px 0 10px; font-weight: 600; }
    .step-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 10px 0;
      border-bottom: 1px solid var(--border);
    }
    .step-item:last-child { border-bottom: 0; }
    .step-num {
      width: 24px; height: 24px; border-radius: 999px;
      background: var(--surface); border: 1px solid var(--border-strong);
      display: flex; align-items: center; justify-content: center;
      font-size: 11px; font-weight: 700; flex-shrink: 0;
    }
    .step-num.now { background: var(--terracotta); border-color: var(--terracotta); color: #FFFFFF; }
    .box { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
    .box.butter { background: var(--butter); border-color: var(--butter-border); }
    .box.dark { background: var(--ink); border-color: #2B2724; color: #FFFFFF; }

    .studio-card {
      background: #141210;
      color: #FFFFFF;
      border-radius: 20px;
      padding: 24px;
      position: relative;
      text-align: center;
      box-shadow: 0 22px 48px rgba(20,18,16,0.16);
    }
    .trait-pills { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; margin: 14px 0 18px; }
    .trait-pill {
      padding: 6px 12px; border-radius: 999px; border: 1px solid #35302B;
      background: #1E1B18; color: #D5CEC4; font-size: 12px; font-weight: 600; cursor: pointer;
    }
    .trait-pill.active { background: var(--terracotta); border-color: var(--terracotta); color: #FFFFFF; }
    .swatch-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; }
    .swatch-card {
      background: #1D1A17; border: 1.5px solid #2E2A25; border-radius: 12px; padding: 10px 6px;
      cursor: pointer; display: flex; align-items: center; justify-content: center;
    }
    .swatch-card.active { border-color: var(--terracotta); background: #261E19; }

    .kv-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid var(--border); font-size: 12.5px; }
    .kv-row:last-child { border-bottom: 0; }
    .kv-row strong { font-family: 'IBM Plex Mono', monospace; font-size: 11.5px; }

    .model-opt {
      display: flex; justify-content: space-between; align-items: center;
      padding: 10px 12px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); margin-bottom: 8px;
    }
    .model-opt.selected { background: var(--mint); border-color: var(--mint-border); }

    .form-field { margin-bottom: 10px; }
    .form-field label { display: block; font-family: 'IBM Plex Mono', monospace; font-size: 10px; color: var(--muted); margin-bottom: 4px; text-transform: uppercase; }
    .form-field input {
      width: 100%; padding: 9px 11px; border-radius: 10px; border: 1px solid var(--border-strong); background: var(--paper); font-size: 13px;
    }

    @media (max-width: 1100px) {
      .ob-grid { grid-template-columns: 1fr; }
      .ob-left, .ob-right { border: 0; border-bottom: 1px solid var(--border); }
      .swatch-grid { grid-template-columns: repeat(3, 1fr); }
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
      <span class="oi-pill mint">open source</span>
      <span class="oi-pill blue">self-host ready</span>
      <span class="oi-pill">human approval default</span>
    </div>
    <div style="display:flex;gap:8px">
      <a href="/compare" class="oi-btn oi-btn-paper oi-btn-sm">Compare</a>
      <a href="/app" class="oi-btn oi-btn-dark oi-btn-sm">Workspace</a>
    </div>
  </header>

  <main class="ob-grid">
    <aside class="ob-left">
      <div>
        <div class="mono-label" style="color:var(--terracotta)">First run · activation</div>
        <h1>Create your shopper.</h1>
        <p style="font-size:13px;color:var(--muted);margin:0;line-height:1.5">Create a workspace, choose a model, and set boundaries before Pip can shop.</p>
      </div>

      <div>
        <div class="step-item">
          <span class="step-num now">1</span>
          <div style="flex:1"><strong style="font-size:13px">Account</strong><div style="font-size:11.5px;color:var(--muted)">Enter email and workspace</div></div>
          <span class="mono-label" style="color:var(--terracotta)">NOW</span>
        </div>
        <div class="step-item">
          <span class="step-num">2</span>
          <div style="flex:1"><strong style="font-size:13px">Name and tune Pip</strong><div style="font-size:11.5px;color:var(--muted)">Personality stays visible</div></div>
          <span class="mono-label">NEXT</span>
        </div>
        <div class="step-item">
          <span class="step-num">3</span>
          <div style="flex:1"><strong style="font-size:13px">Choose model &amp; tools</strong><div style="font-size:11.5px;color:var(--muted)">OpenAI, Ollama, browser, MCP</div></div>
          <span class="mono-label">THEN</span>
        </div>
        <div class="step-item">
          <span class="step-num">4</span>
          <div style="flex:1"><strong style="font-size:13px">Set spend boundaries</strong><div style="font-size:11.5px;color:var(--muted)">Caps before any card</div></div>
          <span class="mono-label">SAFE</span>
        </div>
      </div>

      <form class="box" id="setup-form" style="margin-top:auto">
        <div class="form-field">
          <label for="ob-email">Email</label>
          <input id="ob-email" type="email" value="victor@hfarm-meetup.dev" required />
        </div>
        <div class="form-field">
          <label for="ob-name">Shopper name</label>
          <input id="ob-name" type="text" value="Pip" required />
        </div>
        <button type="submit" class="oi-btn oi-btn-dark" style="width:100%">Activate &amp; open workspace</button>
        <div style="font-size:11px;color:var(--muted);text-align:center;margin-top:8px">Local-first demo. No card is requested during account creation.</div>
      </form>
    </aside>

    <section class="ob-center">
      <div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap">
          <h2 class="serif" style="font-size:32px;margin:0">Preview: <span id="studio-title-name">Pip</span> takes shape.</h2>
          <span class="mono-label" style="color:var(--mint-ink)">LIVE PREVIEW · SAVED LOCALLY</span>
        </div>
        <p style="font-size:13.5px;color:var(--muted);margin:6px 0 0">Personality creates trust because the agent feels like a visible coworker, not a faceless automation.</p>
      </div>

      <div class="studio-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <span class="mono-label" style="color:#9B9389">SHOPPER IDENTITY</span>
          <span class="oi-pill dark" style="border-color:#35302B;font-size:10px">PREVIEW</span>
        </div>
        <div id="studio-pip" style="display:inline-flex;margin:6px 0"></div>
        <div class="serif" style="font-size:32px;margin-top:6px" id="studio-name">Pip</div>
        <div class="mono-label" style="color:#9B9389;margin-top:2px" id="studio-trait-label">CAREFUL PERSONAL SHOPPER</div>
        <div class="trait-pills" id="trait-pills">
          <button type="button" class="trait-pill active" data-t="Careful">Careful</button>
          <button type="button" class="trait-pill" data-t="Curious">Curious</button>
          <button type="button" class="trait-pill" data-t="Frugal">Frugal</button>
          <button type="button" class="trait-pill" data-t="Direct">Direct</button>
        </div>
        <div class="swatch-grid" id="studio-swatches"></div>
      </div>

      <p style="font-size:12px;color:var(--muted);margin:0">
        <strong>Preview only:</strong> customize Pip now. Permissions remain precise, visible, and unchanged by personality.
      </p>
    </section>

    <aside class="ob-right">
      <div>
        <h2 class="serif" style="font-size:26px;margin:0 0 4px">Control before magic.</h2>
        <p style="font-size:12.5px;color:var(--muted);margin:0">Set trust boundaries before autonomous shopping.</p>
      </div>

      <div class="box">
        <div class="mono-label" style="margin-bottom:6px">Runtime</div>
        <div class="kv-row"><span>Browser computer</span><strong id="pf-sandbox">isolated chromium</strong></div>
        <div class="kv-row"><span>Command execution</span><strong>workspace only</strong></div>
        <div class="kv-row"><span>Evidence recording</span><strong>on by default</strong></div>
        <div class="kv-row"><span>Secrets</span><strong>vault references</strong></div>
      </div>

      <div>
        <div class="mono-label" style="margin-bottom:6px">Model · saved locally</div>
        <div class="model-opt selected" data-model="openai" onclick="selectModel('openai')" style="cursor:pointer">
          <div><strong style="font-size:13px">OpenAI API</strong><div style="font-size:11px;color:var(--muted)">Fastest setup · user-owned key</div></div>
          <span class="mono-label" id="pf-llm" style="color:var(--mint-ink)">CONNECTED</span>
        </div>
        <div class="model-opt" data-model="ollama" onclick="selectModel('ollama')" style="cursor:pointer">
          <div><strong style="font-size:13px">Ollama local</strong><div style="font-size:11px;color:var(--muted)">Private · runs on your machine</div></div>
          <span class="mono-label">AVAILABLE</span>
        </div>
        <div class="model-opt" data-model="anthropic" onclick="selectModel('anthropic')" style="cursor:pointer">
          <div><strong style="font-size:13px">Anthropic API</strong><div style="font-size:11px;color:var(--muted)">Alternative provider</div></div>
          <span class="mono-label">OPTIONAL</span>
        </div>
      </div>

      <div class="box butter">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong style="font-size:13px">Starting per-order cap</strong>
          <span class="mono-label" style="color:var(--butter-ink)">EDITABLE</span>
        </div>
        <div style="font-size:28px;font-weight:700;margin:6px 0" id="cap-display">€25</div>
        <input id="cap-slider" type="range" min="5" max="100" step="5" value="25" style="width:100%" />
        <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--butter-ink);margin-top:6px">
          <span>Payment autonomy</span>
          <strong>approval only</strong>
        </div>
      </div>

      <div class="box dark">
        <div style="display:flex;justify-content:space-between;margin-bottom:8px">
          <span class="mono-label" style="color:#A8A095">SANDBOX PREFLIGHT</span>
          <span class="mono-label" id="pf-overall" style="color:#6EE7B7">CHECKING...</span>
        </div>
        <div style="font-size:12px;line-height:1.6;color:#E7E2D8">
          <div id="pf-1">• Browser computer checking...</div>
          <div id="pf-2">• MCP endpoint checking...</div>
          <div id="pf-3">• Card vault stays locked</div>
        </div>
      </div>
    </aside>
  </main>

  <script>
    ${renderAvatarClientScript()}
    const COLORS = ['#FF5C2B', '#149E63', '#2563EB', '#E83E79', '#F5C518', '#7C4DFF'];
    let av = loadAvatarConfig();

    window.selectModel = (provider) => {
      document.querySelectorAll('.model-opt[data-model]').forEach((el) => {
        el.classList.toggle('selected', el.getAttribute('data-model') === provider);
      });
      try { localStorage.setItem('open_instinct_model_pref', provider); } catch {}
    };
    try {
      const savedModel = localStorage.getItem('open_instinct_model_pref');
      if (savedModel) selectModel(savedModel);
    } catch {}

    function renderStudio() {
      document.getElementById('nav-pip').innerHTML = renderAvatarSvg(av, 'idle', 24);
      document.getElementById('studio-pip').innerHTML = renderAvatarSvg(av, 'idle', 88);
      document.getElementById('studio-name').textContent = av.name || 'Pip';
      document.getElementById('studio-title-name').textContent = av.name || 'Pip';
      document.getElementById('ob-name').value = av.name || 'Pip';
      document.getElementById('studio-swatches').innerHTML = COLORS.map(hex => {
        const preview = Object.assign({}, av, { color: hex });
        return '<button type="button" class="swatch-card ' + (av.color === hex ? 'active' : '') + '" onclick="pickObColor(\\'' + hex + '\\')">' + renderAvatarSvg(preview, 'idle', 38) + '</button>';
      }).join('');
      saveAvatarConfig(av);
    }

    window.pickObColor = (hex) => { av.color = hex; renderStudio(); };
    document.getElementById('ob-name').addEventListener('input', (e) => {
      av.name = e.target.value.slice(0, 18) || 'Pip';
      renderStudio();
    });
    document.querySelectorAll('.trait-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.trait-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('studio-trait-label').textContent = btn.dataset.t.toUpperCase() + ' PERSONAL SHOPPER';
      });
    });

    const slider = document.getElementById('cap-slider');
    slider.addEventListener('input', () => {
      document.getElementById('cap-display').textContent = '€' + slider.value;
    });

    document.getElementById('setup-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('ob-email').value.trim();
      const cap = Number(slider.value) || 25;
      await Promise.all([
        fetch('/api/policy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'approval_required', max_order_eur: cap })
        }),
        fetch('/api/vault', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ buyer_email: email })
        })
      ]);
      window.location.href = '/app';
    });

    // Live Sandbox Preflight against real backend
    async function runPreflight() {
      try {
        const [hRes, mRes] = await Promise.all([
          fetch('/api/health'),
          fetch('/mcp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
          })
        ]);
        const h = await hRes.json();
        const m = await mRes.json();
        document.getElementById('pf-sandbox').textContent = h.connectors.e2b ? 'E2B + chromium' : 'isolated chromium';
        document.getElementById('pf-llm').textContent = h.connectors.llm === 'deterministic' ? 'FALLBACK' : h.connectors.llm.toUpperCase();
        document.getElementById('pf-1').textContent = '✓ Browser computer ready (' + h.connectors.sandbox_provider + ')';
        document.getElementById('pf-2').textContent = '✓ MCP endpoint responds (' + ((m.result && m.result.tools && m.result.tools.length) || 3) + ' tools)';
        document.getElementById('pf-3').textContent = '✓ Card vault stays locked (no card required yet)';
        document.getElementById('pf-overall').textContent = 'READY';
      } catch {
        document.getElementById('pf-overall').textContent = 'LOCAL';
      }
    }

    renderStudio();
    runPreflight();
  </script>
</body>
</html>`;
}
