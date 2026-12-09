# DESIGN.md — Open Instinct Shopper

## Identity & Mood
- **Product**: Open Instinct Shopper, an open-source personal shopping agent with its own browser computer and a human-approved card vault.
- **Visual inspiration**:
  - **Vellum**: Editorial serif headline presence, crisp paper-white canvas, and joyful flat-vector character sprites with bold expressive eyes.
  - **Rakazo**: Friendly rounded bot mascot silhouette, vibrant persona colors, and a high-contrast dark computer viewport that frames live agent work.
  - **Meta Muse**: Tactile squircle app icon, restrained chrome, and clear human-first language.
- **Anti-slop discipline** (`miqdadbadjuber/anti-slop`):
  - No em dashes (`—`) in UI copy.
  - No decorative eyebrow capsule above the H1.
  - No gratuitous arrows on every button.
  - No generic sparkle/lightning/orb AI icons; the bespoke customizable shopper mascot carries the brand personality.
  - No invented metrics, fake testimonials, or unverified compliance claims.
  - Every interactive control works, meets >= 44px touch targets on mobile, and preserves visible keyboard focus rings.

## Palette
- **Canvas**: `#FAF9F6` (warm archival paper)
- **Surface**: `#FFFFFF` (crisp card surface)
- **Ink**: `#141413` (primary text, high contrast)
- **Muted ink**: `#57534E` (secondary copy, >= 4.5:1 on light surfaces)
- **Border**: `#E6E2DA` (1px hairline)
- **Computer chrome**: `#101216` (deep slate-black strictly for the live Chromium VM and Card Vault)
- **Mascot palette** (used purposefully for the customizable character & persona accents):
  - Tangerine `#FF5C2B`
  - Marigold `#F5C518`
  - Emerald `#149E63`
  - Raspberry `#E83E79`
  - Cobalt `#2563EB`
  - Violet `#7C4DFF`

## Typography
- **Display**: `Instrument Serif` (editorial warmth, high-impact hero & brand mark)
- **UI & Body**: `Plus Jakarta Sans` (clean geometric legibility)
- **Data & Protocol**: `IBM Plex Mono` (prices, spend caps, order receipts, URLs)
