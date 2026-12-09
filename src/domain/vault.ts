export interface ShippingAddress {
  street: string;
  city: string;
  postal_code: string;
  country: string;
  phone: string;
}

export interface VaultCardSummary {
  holder_name: string;
  brand: "VISA" | "MASTERCARD";
  last4: string;
  expiry: string;
  mode: "sandbox_vault" | "stripe_live" | "stripe_test" | "live_disposable_card";
  locked: boolean;
  buyer_email: string;
  shipping: ShippingAddress;
  site_logins: Array<{ domain: string; email: string }>;
}

export interface SiteLogin {
  email: string;
  password: string;
}

export function normalizeDomain(input: string): string {
  const raw = input.trim().toLowerCase();
  try {
    return new URL(/^https?:\/\//.test(raw) ? raw : `https://${raw}`).hostname.replace(/^www\./, "");
  } catch {
    return raw.replace(/^www\./, "");
  }
}

export interface VaultCredentials {
  holder_name: string;
  buyer_email: string;
  card_number: string;
  expiry: string;
  cvc: string;
  shipping: ShippingAddress;
}

/**
 * In-memory encrypted-style Card & Shipping Vault (BL-1, BL-2).
 * Never exposes full PAN/CVC over HTTP APIs; only unlocks inside the
 * server-side Playwright browser runner AFTER explicit human approval
 * (or within an active YOLO SpendPolicy cap).
 */
export class CardVault {
  private creds: VaultCredentials;
  private siteLogins = new Map<string, SiteLogin>();
  private mode: "sandbox_vault" | "stripe_live" | "stripe_test" | "live_disposable_card";

  constructor(options?: {
    holderName?: string;
    buyerEmail?: string;
    cardNumber?: string;
    expiry?: string;
    cvc?: string;
    shipping?: Partial<ShippingAddress>;
    mode?: "sandbox_vault" | "stripe_live" | "stripe_test" | "live_disposable_card";
  }) {
    this.creds = {
      holder_name: options?.holderName ?? "Victor Motricala",
      buyer_email: options?.buyerEmail ?? "victor@hfarm-meetup.dev",
      card_number: options?.cardNumber ?? "4242 4242 4242 4242",
      expiry: options?.expiry ?? "09/28",
      cvc: options?.cvc ?? "424",
      shipping: {
        street: options?.shipping?.street ?? "Via Sile 41, H-FARM Campus",
        city: options?.shipping?.city ?? "Roncade (TV)",
        postal_code: options?.shipping?.postal_code ?? "31056",
        country: options?.shipping?.country ?? "Italy",
        phone: options?.shipping?.phone ?? "+39 0422 789611",
      },
    };
    this.mode = options?.mode ?? "sandbox_vault";
  }

  getSummary(): VaultCardSummary {
    const digits = this.creds.card_number.replace(/\D/g, "");
    const last4 = digits.slice(-4) || "4242";
    const brand = digits.startsWith("5") ? "MASTERCARD" : "VISA";
    return {
      holder_name: this.creds.holder_name,
      brand,
      last4,
      expiry: this.creds.expiry,
      mode: this.mode,
      locked: true,
      buyer_email: this.creds.buyer_email,
      shipping: { ...this.creds.shipping },
      site_logins: [...this.siteLogins.entries()].map(([domain, l]) => ({ domain, email: l.email })),
    };
  }

  /** Stores a merchant account login. The password never leaves the server-side browser runner. */
  setSiteLogin(domain: string, email: string, password: string): VaultCardSummary {
    const d = normalizeDomain(domain);
    if (!d || !email.trim() || !password) throw new Error("domain, email and password are required");
    this.siteLogins.set(d, { email: email.trim(), password });
    return this.getSummary();
  }

  getSiteLoginFor(urlOrHost: string): SiteLogin | undefined {
    const host = normalizeDomain(urlOrHost);
    for (const [d, login] of this.siteLogins) {
      if (host === d || host.endsWith(`.${d}`)) return { ...login };
    }
    return undefined;
  }

  getShippingProfile(): { holder_name: string; buyer_email: string; shipping: ShippingAddress } {
    return {
      holder_name: this.creds.holder_name,
      buyer_email: this.creds.buyer_email,
      shipping: { ...this.creds.shipping },
    };
  }

  updateCard(
    input: Partial<Omit<VaultCredentials, "shipping">> & {
      shipping?: Partial<ShippingAddress>;
      street?: string;
      city?: string;
      postal_code?: string;
      country?: string;
      phone?: string;
    }
  ): VaultCardSummary {
    if (input.holder_name?.trim()) this.creds.holder_name = input.holder_name.trim();
    if (input.buyer_email?.trim()) this.creds.buyer_email = input.buyer_email.trim();
    if (input.card_number?.trim()) {
      this.creds.card_number = input.card_number.trim();
      const digits = this.creds.card_number.replace(/\D/g, "");
      if (digits.length >= 13 && !digits.startsWith("42424242")) {
        this.mode = "live_disposable_card";
      }
    }
    if (input.expiry?.trim()) this.creds.expiry = input.expiry.trim();
    if (input.cvc?.trim()) this.creds.cvc = input.cvc.trim();

    const s = input.shipping ?? {};
    const street = s.street ?? input.street;
    const city = s.city ?? input.city;
    const postal = s.postal_code ?? input.postal_code;
    const country = s.country ?? input.country;
    const phone = s.phone ?? input.phone;
    if (street?.trim()) this.creds.shipping.street = street.trim();
    if (city?.trim()) this.creds.shipping.city = city.trim();
    if (postal?.trim()) this.creds.shipping.postal_code = postal.trim();
    if (country?.trim()) this.creds.shipping.country = country.trim();
    if (phone?.trim()) this.creds.shipping.phone = phone.trim();

    return this.getSummary();
  }

  /**
   * Only called internally by the browser runner AFTER ProposalService verifies
   * the human approval_token (BL-1) and spend cap (BL-2).
   */
  unlockForApprovedCheckout(): VaultCredentials {
    return {
      ...this.creds,
      shipping: { ...this.creds.shipping },
    };
  }
}
