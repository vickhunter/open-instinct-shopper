export interface AvatarConfig {
  name: string;
  shape: "tote" | "scallop" | "squircle" | "cloud";
  color: string;
  eyes: "curious" | "shades" | "happy" | "focused";
  accessory: "bag" | "espresso" | "tag" | "beret" | "none";
}

export const DEFAULT_AVATAR: AvatarConfig = {
  name: "Pip",
  shape: "tote",
  color: "#FF5C2B",
  eyes: "curious",
  accessory: "tag",
};

export const AVATAR_PALETTE = [
  { id: "tangerine", label: "Tangerine", hex: "#FF5C2B" },
  { id: "marigold", label: "Marigold", hex: "#F5C518" },
  { id: "emerald", label: "Emerald", hex: "#149E63" },
  { id: "raspberry", label: "Raspberry", hex: "#E83E79" },
  { id: "cobalt", label: "Cobalt", hex: "#2563EB" },
  { id: "violet", label: "Violet", hex: "#7C4DFF" },
] as const;

/**
 * Shared browser-side SVG renderer injected into both Landing and Workspace
 * so users can customize their Personal Shopper mascot live with zero extra dependencies.
 */
export function renderAvatarClientScript(): string {
  return `
    const AVATAR_STORAGE_KEY = 'open_instinct_avatar_v1';
    const DEFAULT_AVATAR = {
      name: 'Pip',
      shape: 'tote',
      color: '#FF5C2B',
      eyes: 'curious',
      accessory: 'tag'
    };

    const AVATAR_PRESETS = [
      { name: 'Pip', shape: 'tote', color: '#FF5C2B', eyes: 'curious', accessory: 'tag' },
      { name: 'Moka', shape: 'scallop', color: '#149E63', eyes: 'happy', accessory: 'espresso' },
      { name: 'Borsa', shape: 'squircle', color: '#2563EB', eyes: 'shades', accessory: 'bag' },
      { name: 'Lira', shape: 'cloud', color: '#E83E79', eyes: 'focused', accessory: 'beret' },
      { name: 'Sole', shape: 'scallop', color: '#F5C518', eyes: 'shades', accessory: 'tag' },
      { name: 'Vela', shape: 'tote', color: '#7C4DFF', eyes: 'curious', accessory: 'bag' }
    ];

    function loadAvatarConfig() {
      try {
        const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
        if (!raw) return { ...DEFAULT_AVATAR };
        return { ...DEFAULT_AVATAR, ...JSON.parse(raw) };
      } catch {
        return { ...DEFAULT_AVATAR };
      }
    }

    function saveAvatarConfig(cfg) {
      try {
        localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(cfg));
      } catch {}
    }

    function renderAvatarSvg(cfg, mood, size) {
      return renderShopperSvg(cfg, { mood: mood || 'idle', size: size || 64 });
    }

    function renderShopperSvg(cfg, opts = {}) {
      const size = opts.size || 64;
      const mood = opts.mood || 'idle';
      const c = cfg.color || '#FF5C2B';
      const shape = cfg.shape || 'tote';
      const eyes = mood === 'completed' ? 'happy' : mood === 'browsing' ? 'focused' : (cfg.eyes || 'curious');
      const acc = cfg.accessory || 'tag';

      // Body silhouette (Vellum playful flat shapes + Rakazo friendly buddy)
      let body = '';
      if (shape === 'tote') {
        body =
          '<path d="M36 28 C36 16 64 16 64 28" fill="none" stroke="' + c + '" stroke-width="6.5" stroke-linecap="round"/>' +
          '<rect x="18" y="26" width="64" height="58" rx="22" fill="' + c + '"/>';
      } else if (shape === 'scallop') {
        body =
          '<path d="M50 14 C58 14 63 20 70 22 C77 24 84 29 84 37 C84 44 88 50 86 58 C84 65 80 73 73 78 C66 83 58 86 50 86 C42 86 34 83 27 78 C20 73 16 65 14 58 C12 50 16 44 16 37 C16 29 23 24 30 22 C37 20 42 14 50 14 Z" fill="' + c + '"/>';
      } else if (shape === 'squircle') {
        body =
          '<rect x="16" y="18" width="68" height="68" rx="24" fill="' + c + '"/>';
      } else {
        body =
          '<path d="M28 78 C16 78 12 66 16 56 C12 46 18 34 28 32 C32 20 46 16 56 22 C66 16 80 24 78 36 C88 40 90 54 84 64 C86 74 78 80 68 80 Z" fill="' + c + '"/>';
      }

      // Expressive eyes
      let eyesSvg = '';
      if (eyes === 'shades') {
        eyesSvg =
          '<rect x="27" y="42" width="20" height="14" rx="5" fill="#141413"/>' +
          '<rect x="53" y="42" width="20" height="14" rx="5" fill="#141413"/>' +
          '<rect x="46" y="46" width="8" height="3.5" fill="#141413"/>' +
          '<path d="M31 46 L37 46" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.7"/>' +
          '<path d="M57 46 L63 46" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.7"/>';
      } else if (eyes === 'happy') {
        eyesSvg =
          '<path d="M32 51 Q38 42 44 51" fill="none" stroke="#141413" stroke-width="4.2" stroke-linecap="round"/>' +
          '<path d="M56 51 Q62 42 68 51" fill="none" stroke="#141413" stroke-width="4.2" stroke-linecap="round"/>' +
          '<circle cx="30" cy="58" r="3.5" fill="#FFFFFF" opacity="0.45"/>' +
          '<circle cx="70" cy="58" r="3.5" fill="#FFFFFF" opacity="0.45"/>';
      } else if (eyes === 'focused') {
        eyesSvg =
          '<ellipse cx="39" cy="49" rx="6.5" ry="9" fill="#FFFFFF"/>' +
          '<ellipse cx="61" cy="49" rx="6.5" ry="9" fill="#FFFFFF"/>' +
          '<circle cx="41" cy="49" r="3.6" fill="#141413"/>' +
          '<circle cx="63" cy="49" r="3.6" fill="#141413"/>' +
          '<path d="M32 39 L45 42" stroke="#141413" stroke-width="2.8" stroke-linecap="round"/>' +
          '<path d="M68 39 L55 42" stroke="#141413" stroke-width="2.8" stroke-linecap="round"/>';
      } else {
        eyesSvg =
          '<ellipse cx="39" cy="49" rx="7" ry="10" fill="#FFFFFF"/>' +
          '<ellipse cx="61" cy="49" rx="7" ry="10" fill="#FFFFFF"/>' +
          '<ellipse cx="40.5" cy="49" rx="3.4" ry="5.5" fill="#141413"/>' +
          '<ellipse cx="62.5" cy="49" rx="3.4" ry="5.5" fill="#141413"/>';
      }

      // Mood mouth
      let mouthSvg = '';
      if (mood === 'awaiting_approval') {
        mouthSvg = '<circle cx="50" cy="66" r="4" fill="#141413"/>';
      } else if (mood === 'completed') {
        mouthSvg = '<path d="M41 62 Q50 72 59 62" fill="none" stroke="#141413" stroke-width="3.6" stroke-linecap="round"/>';
      } else {
        mouthSvg = '<path d="M44 64 Q50 69 56 64" fill="none" stroke="#141413" stroke-width="3.2" stroke-linecap="round"/>';
      }

      // Shopper accessory
      let accSvg = '';
      if (acc === 'tag') {
        accSvg =
          '<g transform="translate(68, 62) rotate(-14)">' +
          '<rect x="0" y="0" width="22" height="14" rx="4" fill="#FAF9F6" stroke="#141413" stroke-width="2.4"/>' +
          '<circle cx="5.5" cy="7" r="2" fill="#141413"/>' +
          '<text x="10" y="10.2" font-family="IBM Plex Mono, monospace" font-size="8.5" font-weight="700" fill="#141413">€</text>' +
          '</g>';
      } else if (acc === 'espresso') {
        accSvg =
          '<g transform="translate(69, 60)">' +
          '<rect x="2" y="6" width="16" height="15" rx="4" fill="#FAF9F6" stroke="#141413" stroke-width="2.3"/>' +
          '<path d="M18 9 C23 9 23 16 18 16" fill="none" stroke="#141413" stroke-width="2.3"/>' +
          '<path d="M7 2 Q8 -1 10 2 M12 2 Q13 -1 15 2" fill="none" stroke="#141413" stroke-width="1.8" stroke-linecap="round"/>' +
          '</g>';
      } else if (acc === 'bag') {
        accSvg =
          '<g transform="translate(68, 59)">' +
          '<path d="M6 7 C6 1 16 1 16 7" fill="none" stroke="#141413" stroke-width="2.2"/>' +
          '<rect x="2" y="7" width="18" height="16" rx="4" fill="#FAF9F6" stroke="#141413" stroke-width="2.3"/>' +
          '</g>';
      } else if (acc === 'beret') {
        accSvg =
          '<path d="M26 24 C30 11 66 9 74 22 C66 26 36 26 26 24 Z" fill="#141413"/>' +
          '<path d="M49 12 L52 7" stroke="#141413" stroke-width="2.6" stroke-linecap="round"/>';
      }

      return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 100 100" role="img" aria-label="' + (cfg.name || 'Personal Shopper') + ' avatar" xmlns="http://www.w3.org/2000/svg">' +
        body + eyesSvg + mouthSvg + accSvg +
      '</svg>';
    }
  `;
}
