import { renderAvatarClientScript } from "./avatar.js";
import { DESIGN_FONTS_LINK, SHARED_TOKENS_CSS } from "./theme.js";

/**
 * 03 — Recommendation Comparison (Frame q18CN7HDoh)
 * "Three good answers. One obvious pick."
 * Buyer's memo with transparent tradeoffs, rejected paths, evidence discipline,
 * and decision rule (no fake numeric confidence scores).
 */
export function renderComparisonHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Open Instinct — Compare Picks &amp; Evidence</title>
  ${DESIGN_FONTS_LINK}
  <style>
    ${SHARED_TOKENS_CSS}
    .cmp-grid {
      display: grid;
      grid-template-columns: 280px minmax(0, 1fr) 310px;
      min-height: calc(100vh - 60px);
    }
    .cmp-left, .cmp-right {
      padding: 20px 18px;
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .cmp-right { border-right: 0; border-left: 1px solid var(--border); }
    .cmp-main { padding: 24px 28px 36px; min-width: 0; }

    .box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 14px;
    }
    .box.mint { background: var(--mint); border-color: var(--mint-border); }
    .box.butter { background: var(--butter); border-color: var(--butter-border); }
    .tag-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .tag {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10.5px;
      padding: 4px 8px;
      border-radius: 999px;
      background: var(--paper);
      border: 1px solid var(--border);
      color: var(--muted);
    }
    .tag.accent { background: #FDECE6; border-color: #F6C5B5; color: var(--terracotta-dark); }

    h1 {
      font-family: 'Fraunces', Georgia, serif;
      font-size: clamp(32px, 3.6vw, 44px);
      line-height: 1.02;
      margin: 0 0 8px;
      font-weight: 600;
    }
    .cards-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin: 22px 0;
    }
    .pcard {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .pcard.best {
      border: 2px solid var(--mint-ink);
      box-shadow: 0 12px 28px rgba(18, 106, 69, 0.1);
    }
    .pcard-art {
      height: 148px;
      padding: 12px;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      position: relative;
    }
    .art-beans { background: linear-gradient(135deg, #9C7148 0%, #5B3C22 100%); }
    .art-pass { background: linear-gradient(135deg, #2B1F16 0%, #64452C 100%); }
    .art-cup { background: linear-gradient(135deg, #C7B9A6 0%, #8E7B64 100%); }
    .pcard-body { padding: 14px; flex: 1; display: flex; flex-direction: column; }
    .pcard-body h3 {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 20px;
      line-height: 1.15;
      margin: 6px 0 8px;
    }
    .pcard-body p { font-size: 12.5px; line-height: 1.45; color: var(--muted); margin: 0 0 14px; flex: 1; }
    .price-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
    .price-big { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }

    .matrix {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      overflow: hidden;
      margin-bottom: 18px;
    }
    .matrix table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .matrix th, .matrix td { padding: 11px 14px; text-align: left; border-bottom: 1px solid var(--border); }
    .matrix tr:last-child td { border-bottom: 0; }
    .matrix th {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 10px;
      color: var(--muted);
      text-transform: uppercase;
      background: var(--paper);
    }
    .dot { display: inline-block; width: 7px; height: 7px; border-radius: 999px; margin-right: 6px; }
    .dot.g { background: var(--mint-ink); }
    .dot.a { background: #B45309; }
    .dot.r { background: var(--danger); }

    .action-bar {
      background: var(--ink);
      color: #FFFFFF;
      border-radius: 14px;
      padding: 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
    }
    .ev-item { display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--border); font-size: 12.5px; }
    .ev-item:last-child { border-bottom: 0; }
    .ev-num { font-family: 'IBM Plex Mono', monospace; font-size: 11px; font-weight: 600; color: var(--mint-ink); }

    @media (max-width: 1100px) {
      .cmp-grid { grid-template-columns: 1fr; }
      .cmp-left, .cmp-right { border: 0; border-bottom: 1px solid var(--border); }
      .cards-3 { grid-template-columns: 1fr; }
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
      <span class="oi-pill mint">comparison ready</span>
      <span class="oi-pill blue">browser evidence</span>
      <span class="oi-pill">no payment yet</span>
    </div>
    <div style="display:flex;gap:8px">
      <a href="/setup" class="oi-btn oi-btn-paper oi-btn-sm">Setup</a>
      <a href="/app" class="oi-btn oi-btn-dark oi-btn-sm">Open run</a>
    </div>
  </header>

  <main class="cmp-grid">
    <aside class="cmp-left">
      <div class="box">
        <div class="mono-label">Shopping brief</div>
        <p style="font-size:13px;line-height:1.5;margin:8px 0 0">
          Find a small coffee gift for the H-FARM meetup. It should feel local, cost less than €25, and be usable immediately.
        </p>
        <div class="tag-row">
          <span class="tag accent">≤ €25</span>
          <span class="tag">Treviso pickup</span>
          <span class="tag">coffee</span>
          <span class="tag">instant preferred</span>
          <span class="tag">no subscriptions</span>
        </div>
      </div>

      <div class="box">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
          <span id="cmp-pip" style="width:28px;height:28px;display:inline-flex"></span>
          <div>
            <div style="font-size:12.5px;font-weight:700">Pip ranked three options</div>
            <div class="mono-label" style="font-size:9px">WEB CHAT · EVIDENCE-BACKED</div>
          </div>
        </div>
        <p style="font-size:12.5px;line-height:1.5;color:var(--muted);margin:0">
          The Espresso Pass wins because it is instant, local, and 33% below its 90-day baseline. Beans are better value per gram, but less useful during the meetup.
        </p>
      </div>

      <div class="box">
        <div class="mono-label" style="margin-bottom:6px">Rejected paths</div>
        <div style="font-size:12px;color:var(--muted);line-height:1.65">
          Amazon gift card — too generic.<br />
          Subscription coffee — recurring charge.<br />
          Chocolate bundle — outside brief.
        </div>
      </div>

      <div class="box mint">
        <div class="mono-label" style="color:var(--mint-ink);margin-bottom:6px">Evidence discipline</div>
        <p style="font-size:12px;line-height:1.45;color:var(--mint-ink);margin:0">
          Every claim carries a source, observation time, and collection method. Checkout cannot begin while required evidence is missing.
        </p>
      </div>
    </aside>

    <section class="cmp-main">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap">
        <div>
          <h1>Three good answers.<br />One obvious pick.</h1>
          <p style="font-size:14px;color:var(--muted);margin:0">Every option is backed by a live browser session, merchant evidence, and an explicit reason for the match.</p>
        </div>
        <span class="oi-pill mint">TRANSPARENT TRADEOFFS</span>
      </div>

      <div class="cards-3">
        <article class="pcard">
          <div class="pcard-art art-beans">
            <span class="oi-pill dark" style="font-size:9.5px">RUNNER UP</span>
          </div>
          <div class="pcard-body">
            <div class="mono-label" style="color:var(--terracotta)">Caffè H-FARM Roastery</div>
            <h3>Single-origin beans, 250g</h3>
            <p>Better value per gram and a giftable physical bag, but cannot be used immediately at the meetup.</p>
            <div class="price-row">
              <span class="price-big">€14.50</span>
              <span class="mono-label" style="color:var(--mint-ink)">in stock · pickup</span>
            </div>
          </div>
        </article>

        <article class="pcard best">
          <div class="pcard-art art-pass">
            <span class="oi-pill mint" style="font-size:9.5px">BEST FIT</span>
          </div>
          <div class="pcard-body">
            <div class="mono-label" style="color:var(--terracotta)">Caffè H-FARM Roastery</div>
            <h3>H-FARM Meetup Espresso Pass</h3>
            <p>Instantly redeemable at the venue, verifiably local, and 33% below its 90-day average price.</p>
            <div class="price-row">
              <span class="price-big">€1.00</span>
              <span class="mono-label" style="color:var(--mint-ink)">€1.50 avg · instant</span>
            </div>
          </div>
        </article>

        <article class="pcard">
          <div class="pcard-art art-cup">
            <span class="oi-pill dark" style="font-size:9.5px">PREMIUM</span>
          </div>
          <div class="pcard-body">
            <div class="mono-label" style="color:var(--terracotta)">Casa Treviso Ceramics</div>
            <h3>Handmade espresso cup</h3>
            <p>A memorable object from a nearby maker, but delivery timing and price make it weaker for this brief.</p>
            <div class="price-row">
              <span class="price-big">€22.00</span>
              <span class="mono-label" style="color:var(--muted)">2 left · ships Fri</span>
            </div>
          </div>
        </article>
      </div>

      <div class="matrix">
        <table>
          <thead>
            <tr>
              <th>Tradeoff</th>
              <th>Beans</th>
              <th>Pass (Best Fit)</th>
              <th>Cup</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="mono-label">Immediate use</td>
              <td><span class="dot a"></span>after pickup</td>
              <td><strong style="color:var(--mint-ink)"><span class="dot g"></span>instant</strong></td>
              <td><span class="dot r"></span>ships Friday</td>
            </tr>
            <tr>
              <td class="mono-label">Local fit</td>
              <td><span class="dot g"></span>roasted nearby</td>
              <td><strong style="color:var(--mint-ink)"><span class="dot g"></span>venue itself</strong></td>
              <td><span class="dot g"></span>local maker</td>
            </tr>
            <tr>
              <td class="mono-label">Budget fit</td>
              <td><span class="dot g"></span>58% of cap</td>
              <td><strong style="color:var(--mint-ink)"><span class="dot g"></span>4% of cap</strong></td>
              <td><span class="dot a"></span>88% of cap</td>
            </tr>
            <tr>
              <td class="mono-label">Evidence quality</td>
              <td><span class="dot g"></span>stock + reviews</td>
              <td><strong style="color:var(--mint-ink)"><span class="dot g"></span>90d price history</strong></td>
              <td><span class="dot a"></span>limited stock only</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="action-bar">
        <div>
          <div style="font-weight:700;font-size:14.5px">Pip is ready to prepare checkout for the Espresso Pass.</div>
          <div class="mono-label" style="color:#A8A095;margin-top:3px">NO CARD ACCESS UNTIL YOU APPROVE IN THE LIVE RUN VIEW</div>
        </div>
        <div style="display:flex;gap:8px">
          <a href="/app?prompt=Search%20coffee%20options%20and%20explain%20why%20the%20%E2%82%AC1.00%20H-FARM%20Espresso%20Pass%20ranks%20%231%20over%20the%20other%20options%20on%20price%20and%20value" class="oi-btn oi-btn-paper oi-btn-sm">Ask why</a>
          <a href="/app?autostart=espresso" class="oi-btn oi-btn-orange oi-btn-sm">Select Espresso Pass</a>
        </div>
      </div>
    </section>

    <aside class="cmp-right">
      <div>
        <h2 class="serif" style="font-size:26px;margin:0 0 6px">Why this pick?</h2>
        <p style="font-size:12.5px;color:var(--muted);margin:0">The recommendation reads like a buyer's memo, not a chatbot answer.</p>
      </div>

      <div class="box mint" style="text-align:center">
        <div class="mono-label" style="color:var(--mint-ink)">Decision rule</div>
        <div class="serif" style="font-size:22px;color:var(--mint-ink);margin:8px 0">If attending today, choose the pass.</div>
        <p style="font-size:12px;color:var(--mint-ink);margin:0;line-height:1.45">Otherwise choose the beans. The cup only wins when the gift must feel physical and durable.</p>
      </div>

      <div class="box">
        <div class="mono-label" style="margin-bottom:6px">Evidence stack</div>
        <div class="ev-item"><span class="ev-num">01</span><div><strong>Price below baseline</strong><div style="color:var(--muted);margin-top:2px">€1.00 against a verified 90-day average of €1.50.</div></div></div>
        <div class="ev-item"><span class="ev-num">02</span><div><strong>Merchant identity verified</strong><div style="color:var(--muted);margin-top:2px">Signed UCP profile found; pickup stock confirmed in isolated browser.</div></div></div>
        <div class="ev-item"><span class="ev-num">03</span><div><strong>Fits the moment</strong><div style="color:var(--muted);margin-top:2px">Usable at the event; zero shipping, sizing, or subscription risk.</div></div></div>
        <div class="ev-item"><span class="ev-num">04</span><div><strong>Downside is capped</strong><div style="color:var(--muted);margin-top:2px">Worst-case loss is €1.00, well inside your spend boundary.</div></div></div>
      </div>

      <div class="box butter">
        <div class="mono-label" style="color:var(--butter-ink);margin-bottom:4px">Watch-out</div>
        <p style="font-size:12px;color:var(--butter-ink);margin:0;line-height:1.45">The pass is only useful if you attend the meetup before the redemption window closes.</p>
      </div>
    </aside>
  </main>

  <script>
    ${renderAvatarClientScript()}
    const av = loadAvatarConfig();
    document.getElementById('nav-pip').innerHTML = renderAvatarSvg(av, 'idle', 24);
    document.getElementById('cmp-pip').innerHTML = renderAvatarSvg(av, 'browsing', 26);
  </script>
</body>
</html>`;
}
