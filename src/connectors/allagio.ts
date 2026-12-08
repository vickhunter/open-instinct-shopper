import { ALLAGIO_SAMPLE_OFFERS } from "../domain/catalog-fallback.js";
import type { RawProduct } from "../domain/types.js";

const DEFAULT_ALLAGIO_MCP_URL = "https://allagio.dev/v1/mcp";
const FETCH_TIMEOUT_MS = 4000;

/**
 * BL-3 & BL-5: Calls Allagio's unauthenticated `browse_offers` MCP tool.
 * Falls back transparently to clearly labeled `allagio_sample` offers when the
 * public feed is empty or unreachable.
 */
export async function searchAllagioOffers(options: {
  mcpUrl?: string;
  offlineOnly?: boolean;
}): Promise<RawProduct[]> {
  if (options.offlineOnly) {
    return ALLAGIO_SAMPLE_OFFERS;
  }

  const url = options.mcpUrl || DEFAULT_ALLAGIO_MCP_URL;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "open-instinct-shopper/1.0",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "browse_offers", arguments: {} },
      }),
      signal: controller.signal,
    });

    if (!res.ok) return ALLAGIO_SAMPLE_OFFERS;

    const payload = (await res.json()) as {
      result?: { content?: Array<{ text?: string }> };
    };
    const text = payload.result?.content?.[0]?.text;
    if (!text) return ALLAGIO_SAMPLE_OFFERS;

    const parsed = JSON.parse(text) as {
      offers?: Array<{
        id?: string;
        title?: string;
        product_name?: string;
        merchant_name?: string;
        price_cents?: number;
        currency?: string;
        tracked_url?: string;
        landing_url?: string;
        description?: string;
      }>;
    };

    const liveOffers = parsed.offers ?? [];
    if (liveOffers.length === 0) {
      return ALLAGIO_SAMPLE_OFFERS;
    }

    return liveOffers.map((o, idx) => {
      const link = o.tracked_url || o.landing_url || "https://allagio.dev";
      return {
        id: o.id ?? `allagio-live-${idx}`,
        title: o.title || o.product_name || "Allagio Partner Offer",
        merchant: o.merchant_name || "Allagio Partner",
        price_eur: o.price_cents ? Math.round((o.price_cents / 100) * 100) / 100 : 19.0,
        currency: o.currency ?? "EUR",
        in_stock: true,
        product_url: link,
        tracked_url: link,
        description: o.description ?? "Verified partner offer on the Allagio ORP network.",
        source: "allagio_mcp" as const,
        sponsored: true,
        disclosure: "Sponsored · Allagio — tracked affiliate link",
      };
    });
  } catch {
    return ALLAGIO_SAMPLE_OFFERS;
  } finally {
    clearTimeout(timer);
  }
}
