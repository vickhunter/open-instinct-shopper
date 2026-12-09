/**
 * Shared design tokens & typography for Open Instinct Shopper
 * Direction: Warm editorial market hall + operational control room
 * Fonts: Fraunces (display), Plus Jakarta Sans (UI/body), IBM Plex Mono (protocol/meta)
 */

export const DESIGN_FONTS_LINK =
  `<link rel="preconnect" href="https://fonts.googleapis.com" />` +
  `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />` +
  `<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;1,9..144,500&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />`;

export const SHARED_TOKENS_CSS = `
  :root {
    --paper: #F7F4EE;
    --surface: #FFFFFF;
    --surface-soft: #F1ECE3;
    --ink: #141210;
    --muted: #666057;
    --border: #E5DFD3;
    --border-strong: #D5CDBE;
    --terracotta: #E8562A;
    --terracotta-dark: #CE461E;
    --butter: #FEF7D6;
    --butter-border: #EED98B;
    --butter-ink: #6B4E08;
    --mint: #E5F6EE;
    --mint-border: #BCE4D1;
    --mint-ink: #126A45;
    --blue-soft: #E9F0FE;
    --blue-ink: #1D4ED8;
    --danger: #C9372C;
    --vm-bg: #141312;
    --vm-chrome: #1D1B19;
    --vm-border: #2F2B27;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: var(--paper);
    color: var(--ink);
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  a { color: inherit; }
  button, a, input, select { font-family: inherit; }
  :focus-visible { outline: 2px solid var(--terracotta); outline-offset: 2px; }

  .oi-nav {
    position: sticky;
    top: 0;
    z-index: 40;
    height: 60px;
    padding: 0 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    background: rgba(247, 244, 238, 0.94);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--border);
  }
  .oi-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    text-decoration: none;
    font-weight: 700;
    font-size: 15px;
    letter-spacing: -0.02em;
  }
  .oi-brand-mark {
    width: 30px;
    height: 30px;
    border-radius: 9px;
    background: var(--surface);
    border: 1px solid var(--border);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  .oi-nav-links {
    display: flex;
    align-items: center;
    gap: 20px;
    font-size: 13.5px;
    font-weight: 500;
    color: var(--muted);
  }
  .oi-nav-links a {
    text-decoration: none;
    padding: 4px 0;
    border-bottom: 2px solid transparent;
  }
  .oi-nav-links a:hover,
  .oi-nav-links a.active {
    color: var(--ink);
    border-bottom-color: var(--terracotta);
  }
  .oi-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--surface);
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    color: var(--muted);
    white-space: nowrap;
  }
  .oi-pill::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: currentColor;
  }
  .oi-pill.mint { background: var(--mint); border-color: var(--mint-border); color: var(--mint-ink); }
  .oi-pill.butter { background: var(--butter); border-color: var(--butter-border); color: var(--butter-ink); }
  .oi-pill.blue { background: var(--blue-soft); border-color: #C7D9FC; color: var(--blue-ink); }
  .oi-pill.dark { background: var(--ink); border-color: var(--ink); color: #FFFFFF; }

  .oi-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 10px 18px;
    border-radius: 999px;
    border: 1px solid transparent;
    font-size: 13.5px;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    transition: transform 0.12s ease, background 0.15s ease, border-color 0.15s ease;
  }
  .oi-btn:active { transform: translateY(1px); }
  .oi-btn-dark { background: var(--ink); color: #FFFFFF; }
  .oi-btn-dark:hover { background: #2B2724; }
  .oi-btn-orange { background: var(--terracotta); color: #FFFFFF; }
  .oi-btn-orange:hover { background: var(--terracotta-dark); }
  .oi-btn-paper { background: var(--surface); color: var(--ink); border-color: var(--border-strong); }
  .oi-btn-paper:hover { background: var(--surface-soft); }
  .oi-btn-danger { background: var(--danger); color: #FFFFFF; }
  .oi-btn-sm { padding: 7px 13px; font-size: 12.5px; }

  .mono-label {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 10.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }
  .serif {
    font-family: 'Fraunces', Georgia, serif;
    letter-spacing: -0.025em;
  }

  @media (max-width: 900px) {
    .oi-nav-links { display: none; }
    .oi-nav { padding: 0 14px; }
  }
`;
