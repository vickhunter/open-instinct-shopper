import type { RawProduct } from "./types.js";

/**
 * Curated catalog with ZERO placeholder example.com URLs.
 * Every URL points either to a real live merchant store or our own interactive
 * €1.00 H-FARM Roastery storefront (/store/espresso-pass) for live browser-VM checkout.
 */
export const OFFLINE_CATALOG: RawProduct[] = [
  {
    id: "hfarm-espresso-pass-01",
    title: "H-FARM Meetup Espresso Pass (Digital Voucher)",
    merchant: "Caffè H-FARM Roastery",
    price_eur: 1.0,
    currency: "EUR",
    in_stock: true,
    product_url: "/store/espresso-pass",
    category: "coffee",
    description:
      "€1.00 single-origin espresso voucher redeemable at the meetup, ready for live browser checkout.",
    source: "offline_fallback",
    sponsored: false,
    price_history: {
      avg_90d_eur: 1.5,
      lowest_eur: 1.0,
      delta_pct: -33,
      verdict: "good_deal",
      tracker_url: "https://it.camelcamelcamel.com/search?sq=espresso+coffee+beans",
      source_label: "90d avg €1.50 (Good deal)",
    },
  },
  {
    id: "hfarm-roast-bag-01",
    title: "Treviso Specialty Espresso Roast (250g Whole Bean)",
    merchant: "Caffè H-FARM Roastery",
    price_eur: 14.5,
    currency: "EUR",
    in_stock: true,
    product_url: "/store/espresso-pass?sku=roast-250g&price=14.50",
    category: "coffee",
    description:
      "Small-batch Italian espresso blend roasted near Treviso, ready for live browser-VM checkout.",
    source: "offline_fallback",
    sponsored: false,
    price_history: {
      avg_90d_eur: 15.2,
      lowest_eur: 13.9,
      delta_pct: -5,
      verdict: "fair",
      tracker_url: "https://it.camelcamelcamel.com/search?sq=specialty+espresso+whole+bean+250g",
      source_label: "90d avg €15.20 (Fair price)",
    },
  },
  {
    id: "dwc-dark-roast-01",
    title: "Death Wish Coffee Dark Roast Ground (1 lb)",
    merchant: "Death Wish Coffee",
    price_eur: 19.99,
    currency: "EUR",
    in_stock: true,
    product_url: "https://www.deathwishcoffee.com/products/death-wish-coffee",
    category: "coffee",
    description: "Organic fair-trade dark roast coffee beans with bold chocolate notes.",
    source: "offline_fallback",
    sponsored: false,
    price_history: {
      avg_90d_eur: 16.9,
      lowest_eur: 15.4,
      delta_pct: 18,
      verdict: "overpriced",
      tracker_url: "https://it.camelcamelcamel.com/search?sq=death+wish+coffee+dark+roast",
      source_label: "+18% vs 90d avg €16.90 (Overpriced)",
    },
  },
  {
    id: "allbirds-runner-01",
    title: "Allbirds Tree Runner Go — Natural Black",
    merchant: "Allbirds",
    price_eur: 118.0,
    currency: "EUR",
    in_stock: true,
    product_url: "https://www.allbirds.com/products/mens-tree-runner-go",
    category: "shoes",
    description: "Breathable eucalyptus fiber everyday running shoes.",
    source: "offline_fallback",
    sponsored: false,
  },
  {
    id: "brooklinen-pillow-01",
    title: "Brooklinen Washed Linen Pillowcase Set",
    merchant: "Brooklinen",
    price_eur: 54.0,
    currency: "EUR",
    in_stock: true,
    product_url: "https://www.brooklinen.com/products/washed-linen-pillowcases",
    category: "home",
    description: "European flax linen pillowcase pair, breathable and garment-washed.",
    source: "offline_fallback",
    sponsored: false,
  },
  {
    id: "sold-out-mug-01",
    title: "Limited Ceramic Pour-Over Dripper (Sold Out)",
    merchant: "Studio Ceramica",
    price_eur: 22.0,
    currency: "EUR",
    in_stock: false,
    product_url: "/store/espresso-pass",
    category: "coffee",
    description: "Out of stock item used to verify BL-4 filtering.",
    source: "offline_fallback",
    sponsored: false,
  },
];

/**
 * BL-3 & BL-5: Sample Allagio sponsored offers used when https://allagio.dev/v1/mcp
 * `browse_offers` returns an empty public feed or is unreachable.
 */
export const ALLAGIO_SAMPLE_OFFERS: RawProduct[] = [
  {
    id: "allagio-offer-coffee-01",
    title: "Specialty Single-Origin Tasting Flight (3 × 100g)",
    merchant: "Partner Roastery via Allagio",
    price_eur: 18.0,
    currency: "EUR",
    in_stock: true,
    product_url: "https://allagio.dev/",
    tracked_url: "https://allagio.dev/",
    category: "coffee",
    description:
      "Curated espresso & filter tasting box — sample Allagio ORP partner offer (30% publisher rev-share).",
    source: "allagio_sample",
    sponsored: true,
    disclosure: "Sponsored · Allagio (sample offer) — tracked affiliate link",
  },
  {
    id: "allagio-offer-gear-01",
    title: "Merino Travel Running Socks (3-Pack)",
    merchant: "TrailCraft via Allagio",
    price_eur: 24.0,
    currency: "EUR",
    in_stock: true,
    product_url: "https://allagio.dev/",
    tracked_url: "https://allagio.dev/",
    category: "shoes",
    description: "Cushioned merino socks for everyday runners — sample Allagio ORP partner offer.",
    source: "allagio_sample",
    sponsored: true,
    disclosure: "Sponsored · Allagio (sample offer) — tracked affiliate link",
  },
];
