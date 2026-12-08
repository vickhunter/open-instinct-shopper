import { OFFLINE_CATALOG } from "../domain/catalog-fallback.js";
import type { RawProduct } from "../domain/types.js";

export interface ShopifyStoreConfig {
  name: string;
  domain: string;
}

export const DEFAULT_SHOPIFY_STORES: ShopifyStoreConfig[] = [
  { name: "Death Wish Coffee", domain: "https://www.deathwishcoffee.com" },
  { name: "Allbirds", domain: "https://www.allbirds.com" },
  { name: "Brooklinen", domain: "https://www.brooklinen.com" },
];

const FETCH_TIMEOUT_MS = 4000;

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function queryShopifyUcpMcp(
  store: ShopifyStoreConfig,
  query: string,
  profileUrl: string
): Promise<RawProduct[]> {
  const res = await fetchWithTimeout(`${store.domain}/api/ucp/mcp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "open-instinct-shopper/1.0",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "search_catalog",
        arguments: {
          meta: { "ucp-agent": { profile: profileUrl } },
          catalog: { query, pagination: { limit: 4 } },
        },
      },
    }),
  });

  if (!res.ok) return [];
  const data = (await res.json()) as {
    result?: { content?: Array<{ text?: string }> };
  };
  const text = data.result?.content?.[0]?.text;
  if (!text) return [];

  const parsed = JSON.parse(text) as {
    products?: Array<{
      id?: string;
      title?: string;
      url?: string;
      description?: string;
      available?: boolean;
      price_range?: { min?: { amount?: number; currency?: string } };
      images?: Array<{ url?: string }>;
    }>;
  };

  return (parsed.products ?? []).map((p, idx) => ({
    id: p.id ?? `${store.name.toLowerCase()}-${idx}`,
    title: p.title ?? "Untitled product",
    merchant: store.name,
    price_eur: Math.round(((p.price_range?.min?.amount ?? 0) / 100) * 100) / 100,
    currency: p.price_range?.min?.currency ?? "EUR",
    in_stock: p.available !== false,
    product_url: p.url ?? store.domain,
    image_url: p.images?.[0]?.url,
    description: p.description?.slice(0, 160),
    source: "shopify_ucp_mcp" as const,
    sponsored: false,
  }));
}

async function queryShopifyStorefrontJson(
  store: ShopifyStoreConfig,
  query: string
): Promise<RawProduct[]> {
  const res = await fetchWithTimeout(
    `${store.domain}/products.json?limit=8`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "open-instinct-shopper/1.0",
      },
    }
  );
  if (!res.ok) return [];
  const data = (await res.json()) as {
    products?: Array<{
      id: number;
      title: string;
      handle: string;
      product_type?: string;
      body_html?: string;
      images?: Array<{ src?: string }>;
      variants?: Array<{ price?: string; available?: boolean }>;
    }>;
  };

  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const items: RawProduct[] = [];
  for (const p of data.products ?? []) {
    const v = p.variants?.[0];
    const price = parseFloat(v?.price ?? "0");
    if (!Number.isFinite(price) || price <= 0) continue;
    const plainDesc = (p.body_html ?? "").replace(/<[^>]+>/g, " ").trim().slice(0, 140);
    const hay = `${p.title} ${p.product_type ?? ""} ${plainDesc}`.toLowerCase();
    if (terms.length > 0 && !terms.some((t) => hay.includes(t))) continue;

    items.push({
      id: `shopify-${store.name.toLowerCase().replace(/\s+/g, "-")}-${p.id}`,
      title: p.title,
      merchant: store.name,
      price_eur: Math.round(price * 100) / 100,
      currency: "EUR",
      in_stock: v?.available !== false,
      product_url: `${store.domain}/products/${p.handle}`,
      image_url: p.images?.[0]?.src,
      category: p.product_type,
      description: plainDesc,
      source: "shopify_storefront",
      sponsored: false,
    });
  }
  return items.slice(0, 3);
}

export async function searchShopifyStores(options: {
  query: string;
  publicBaseUrl: string;
  offlineOnly?: boolean;
  stores?: ShopifyStoreConfig[];
}): Promise<RawProduct[]> {
  if (options.offlineOnly) {
    return OFFLINE_CATALOG;
  }

  const stores = options.stores ?? DEFAULT_SHOPIFY_STORES;
  const isHttpsPublic =
    options.publicBaseUrl.startsWith("https://") &&
    !options.publicBaseUrl.includes("localhost");
  const profileUrl = `${options.publicBaseUrl.replace(/\/$/, "")}/.well-known/ucp-profile.json`;

  const settled = await Promise.allSettled(
    stores.map(async (store) => {
      if (isHttpsPublic) {
        const mcpItems = await queryShopifyUcpMcp(store, options.query, profileUrl);
        if (mcpItems.length > 0) return mcpItems;
      }
      return queryShopifyStorefrontJson(store, options.query);
    })
  );

  const liveProducts: RawProduct[] = [];
  for (const r of settled) {
    if (r.status === "fulfilled") {
      liveProducts.push(...r.value);
    }
  }

  // Always include our controlled low-cost H-FARM demo items + offline fallback if live returned nothing
  if (liveProducts.length === 0) {
    return OFFLINE_CATALOG;
  }

  const demoLowCost = OFFLINE_CATALOG.filter((item) => item.price_eur <= 20);
  return [...liveProducts, ...demoLowCost];
}
