import type { RankedProduct, RawProduct } from "./types.js";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "for",
  "in",
  "me",
  "my",
  "of",
  "on",
  "the",
  "to",
  "under",
  "with",
  "buy",
  "find",
  "eur",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

/**
 * BL-3 & BL-4: Deterministic, transparent product ranking.
 * - Filters out-of-stock items.
 * - Enforces mandatory disclosure on sponsored items.
 * - Never lets a sponsored item outrank a better-matching organic item solely for being sponsored.
 */
export function rankProducts(
  products: RawProduct[],
  query: string,
  maxPriceEur?: number
): RankedProduct[] {
  const queryTokens = tokenize(query);
  const queryLower = query.trim().toLowerCase();

  const ranked: RankedProduct[] = [];

  for (const item of products) {
    // BL-4: Exclude unavailable items
    if (!item.in_stock) continue;

    // BL-3: Enforce disclosure invariant on sponsored results
    const sponsored = Boolean(item.sponsored);
    const disclosure = sponsored
      ? item.disclosure?.trim() || "Sponsored · Allagio — tracked affiliate link"
      : undefined;

    const haystack = `${item.title} ${item.merchant} ${item.category ?? ""} ${item.description ?? ""}`.toLowerCase();
    const matchedTokens = queryTokens.filter((t) => haystack.includes(t));

    let score = 20;
    const reasons: string[] = [];

    if (queryLower && haystack.includes(queryLower)) {
      score += 45;
      reasons.push("exact phrase match");
    } else if (queryTokens.length > 0) {
      const ratio = matchedTokens.length / queryTokens.length;
      score += Math.round(ratio * 55);
      if (matchedTokens.length > 0) {
        reasons.push(`matches ${matchedTokens.join(", ")}`);
      }
    }

    const withinBudget =
      maxPriceEur === undefined || item.price_eur <= maxPriceEur;

    if (maxPriceEur !== undefined) {
      if (withinBudget) {
        score += 20;
        reasons.push(`within €${maxPriceEur.toFixed(0)} budget`);
      } else {
        score -= 35;
        reasons.push(
          `€${(item.price_eur - maxPriceEur).toFixed(2)} over €${maxPriceEur.toFixed(0)} budget`
        );
      }
    } else {
      score += 10;
    }

    if (item.source === "shopify_ucp_mcp" || item.source === "allagio_mcp") {
      score += 5;
      reasons.push("live MCP catalog");
    }

    const clamped = Math.max(0, Math.min(100, score));
    const finalReason =
      reasons.length > 0
        ? reasons.join(" · ")
        : `available from ${item.merchant}`;

    ranked.push({
      ...item,
      sponsored,
      disclosure,
      match_score: clamped,
      reason: finalReason,
      within_budget: withinBudget,
    });
  }

  // Sort deterministically: within_budget first, then match_score desc, organic before sponsored on tie, then price asc
  ranked.sort((a, b) => {
    if (a.within_budget !== b.within_budget) return a.within_budget ? -1 : 1;
    if (b.match_score !== a.match_score) return b.match_score - a.match_score;
    if (a.sponsored !== b.sponsored) return a.sponsored ? 1 : -1;
    return a.price_eur - b.price_eur;
  });

  return ranked;
}
