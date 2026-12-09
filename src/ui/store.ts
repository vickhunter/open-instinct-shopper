export function renderStorefrontHtml(options: {
  sku?: string;
  price?: string;
}): string {
  const isBag = options.sku === "roast-250g";
  const title = isBag
    ? "Treviso Specialty Espresso Roast — 250g"
    : "H-FARM Meetup Espresso Pass";
  const subtitle = isBag
    ? "Small-batch washed Ethiopian & Brazilian blend roasted in Treviso."
    : "Single-origin Italian espresso voucher redeemable at the H-FARM bar.";
  const price = options.price && /^\d+(\.\d{1,2})?$/.test(options.price)
    ? Number(options.price).toFixed(2)
    : isBag
      ? "14.50"
      : "1.00";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — Caffè H-FARM Roastery</title>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Inter', -apple-system, sans-serif;
      background: #FAF8F5;
      color: #161616;
      min-height: 100vh;
    }
    .nav {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 18px 36px;
      border-bottom: 1px solid #E7E2D9;
      background: #FFFFFF;
    }
    .brand {
      font-weight: 700;
      font-size: 16px;
      letter-spacing: -0.02em;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-dot {
      width: 10px; height: 10px; border-radius: 50%; background: #B86B2B;
    }
    .nav-tag {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      color: #6B655D;
      background: #F3EFE8;
      padding: 5px 10px;
      border-radius: 999px;
    }
    .wrap {
      max-width: 960px;
      margin: 36px auto;
      padding: 0 24px;
      display: grid;
      grid-template-columns: 1.05fr 1fr;
      gap: 32px;
      align-items: start;
    }
    .product-card {
      background: #FFFFFF;
      border: 1px solid #E7E2D9;
      border-radius: 14px;
      overflow: hidden;
    }
    .hero-visual {
      height: 220px;
      background: linear-gradient(135deg, #1E1814 0%, #3A2618 60%, #6A4123 100%);
      color: #FAF8F5;
      padding: 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .hero-badge {
      align-self: flex-start;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(255,255,255,0.14);
      border: 1px solid rgba(255,255,255,0.2);
    }
    .hero-visual h2 {
      margin: 0;
      font-size: 26px;
      letter-spacing: -0.02em;
    }
    .product-body { padding: 24px; }
    .price-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 12px;
    }
    .price-big {
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.03em;
    }
    .stock {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 11px;
      color: #0E7A4B;
      background: #EAF8F1;
      padding: 4px 9px;
      border-radius: 999px;
    }
    .desc { color: #5C564E; font-size: 14px; line-height: 1.6; margin: 0 0 18px; }
    .specs {
      border-top: 1px solid #EFECE6;
      padding-top: 14px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      font-size: 12px;
      color: #6B655D;
    }
    .checkout-card {
      background: #FFFFFF;
      border: 1px solid #E7E2D9;
      border-radius: 14px;
      padding: 24px;
      box-shadow: 0 8px 30px rgba(22,22,22,0.04);
    }
    .checkout-title {
      font-size: 18px;
      font-weight: 700;
      margin: 0 0 4px;
    }
    .checkout-sub {
      font-size: 13px;
      color: #6B655D;
      margin: 0 0 18px;
    }
    label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: #3A3631;
      margin: 12px 0 5px;
    }
    input {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #DBD5CB;
      border-radius: 8px;
      font-family: inherit;
      font-size: 14px;
      background: #FCFBF9;
      color: #161616;
    }
    input:focus {
      outline: none;
      border-color: #317CFF;
      background: #FFFFFF;
    }
    .row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .btn {
      width: 100%;
      margin-top: 18px;
      padding: 13px 16px;
      border: none;
      border-radius: 9px;
      font-family: inherit;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-dark { background: #161616; color: #FFFFFF; }
    .btn-pay { background: #317CFF; color: #FFFFFF; }
    .hidden { display: none; }
    .confirmed {
      text-align: center;
      padding: 20px 8px;
    }
    .check-circle {
      width: 56px; height: 56px; border-radius: 50%;
      background: #EAF8F1; color: #0E7A4B;
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 26px; font-weight: 700; margin-bottom: 12px;
    }
    .order-code {
      font-family: 'IBM Plex Mono', monospace;
      font-size: 13px;
      background: #F3EFE8;
      padding: 8px 12px;
      border-radius: 8px;
      display: inline-block;
      margin-top: 10px;
    }
  </style>
</head>
<body>
  <div class="nav">
    <div class="brand"><span class="brand-dot"></span> Caffè H-FARM Roastery</div>
    <div class="nav-tag">TREVISO · SANDBOX DEMO CHECKOUT</div>
  </div>

  <div class="wrap">
    <div class="product-card">
      <div class="hero-visual">
        <span class="hero-badge">SINGLE ORIGIN · TREVISO</span>
        <div>
          <h2>${title}</h2>
        </div>
      </div>
      <div class="product-body">
        <div class="price-row">
          <div class="price-big" id="product-price">€${price}</div>
          <span class="stock">IN STOCK · INSTANT DELIVERY</span>
        </div>
        <p class="desc">${subtitle}</p>
        <div class="specs">
          <div><strong>Origin:</strong> Sidamo & Mogiana</div>
          <div><strong>Fulfillment:</strong> Instant digital pass</div>
          <div><strong>Tax:</strong> VAT included</div>
          <div><strong>Protocol:</strong> UCP / Stripe ready</div>
        </div>
        <button id="start-checkout-btn" class="btn btn-dark" type="button">Proceed to Checkout · €${price}</button>
      </div>
    </div>

    <div class="checkout-card">
      <div id="step-checkout">
        <h3 class="checkout-title">Express Checkout</h3>
        <p class="checkout-sub">Sandbox demo checkout · Test cards only (no real charge)</p>

        <form id="checkout-form">
          <label for="buyer-name">Full Name</label>
          <input id="buyer-name" name="name" placeholder="Victor Motricala" required />

          <label for="buyer-email">Receipt Email</label>
          <input id="buyer-email" name="email" type="email" placeholder="victor@hfarm-meetup.dev" required />

          <label for="card-number">Debit / Credit Card</label>
          <input id="card-number" name="card" placeholder="4242 4242 4242 4242" required />

          <div class="row-2">
            <div>
              <label for="card-expiry">Expiry</label>
              <input id="card-expiry" name="expiry" placeholder="09/28" required />
            </div>
            <div>
              <label for="card-cvc">CVC</label>
              <input id="card-cvc" name="cvc" placeholder="424" required />
            </div>
          </div>

          <button id="pay-btn" type="submit" class="btn btn-pay">Pay €${price} Now</button>
        </form>
      </div>

      <div id="order-confirmed" class="confirmed hidden">
        <div class="check-circle">✓</div>
        <h3 class="checkout-title">Payment Confirmed</h3>
        <p class="checkout-sub">Your ${title} (€${price}) has been issued.</p>
        <div class="order-code" id="order-code">ORDER #HF-2026-1012</div>
        <p style="font-size:12px;color:#6B655D;margin-top:16px">Receipt sent to <span id="receipt-email"></span></p>
      </div>
    </div>
  </div>

  <script>
    document.getElementById('start-checkout-btn').addEventListener('click', () => {
      document.getElementById('buyer-name').focus();
    });
    document.getElementById('checkout-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('buyer-email').value || 'victor@hfarm-meetup.dev';
      const masked = email.includes('@') ? email.slice(0, 1) + '***@' + email.split('@')[1] : 'masked';
      const code = 'ORDER #HF-' + Math.floor(100000 + Math.random() * 900000);
      document.getElementById('order-code').textContent = code;
      document.getElementById('receipt-email').textContent = masked;
      document.getElementById('step-checkout').classList.add('hidden');
      document.getElementById('order-confirmed').classList.remove('hidden');
    });
  </script>
</body>
</html>`;
}
