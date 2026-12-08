export interface VaultCardSummary {
  holder_name: string;
  brand: "VISA" | "MASTERCARD";
  last4: string;
  expiry: string;
  mode: "sandbox_vault" | "stripe_live" | "stripe_test";
  locked: boolean;
  buyer_email: string;
}

export interface VaultCredentials {
  holder_name: string;
  buyer_email: string;
  card_number: string;
  expiry: string;
  cvc: string;
}

/**
 * In-memory encrypted-style Card Vault (BL-1, BL-2).
 * Never exposes full PAN/CVC over HTTP APIs; only unlocks inside the
 * server-side Playwright browser runner AFTER explicit human approval.
 */
export class CardVault {
  private creds: VaultCredentials;
  private mode: "sandbox_vault" | "stripe_live" | "stripe_test";

  constructor(options?: {
    holderName?: string;
    buyerEmail?: string;
    cardNumber?: string;
    expiry?: string;
    cvc?: string;
    mode?: "sandbox_vault" | "stripe_live" | "stripe_test";
  }) {
    this.creds = {
      holder_name: options?.holderName ?? "Victor Motricala",
      buyer_email: options?.buyerEmail ?? "victor@hfarm-meetup.dev",
      card_number: options?.cardNumber ?? "4242 4242 4242 4242",
      expiry: options?.expiry ?? "09/28",
      cvc: options?.cvc ?? "424",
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
    };
  }

  updateCard(input: Partial<VaultCredentials>): VaultCardSummary {
    if (input.holder_name?.trim()) this.creds.holder_name = input.holder_name.trim();
    if (input.buyer_email?.trim()) this.creds.buyer_email = input.buyer_email.trim();
    if (input.card_number?.trim()) this.creds.card_number = input.card_number.trim();
    if (input.expiry?.trim()) this.creds.expiry = input.expiry.trim();
    if (input.cvc?.trim()) this.creds.cvc = input.cvc.trim();
    return this.getSummary();
  }

  /**
   * Only called internally by the browser runner AFTER ProposalService verifies
   * the human approval_token (BL-1) and spend cap (BL-2).
   */
  unlockForApprovedCheckout(): VaultCredentials {
    return { ...this.creds };
  }
}
