import type {
  PaymentExecutor,
  PaymentExecutorResult,
} from "../domain/proposals.js";
import type { PurchaseProposal } from "../domain/types.js";

/**
 * Creates a real Stripe Checkout Session via REST API (compatible with both Node
 * and Cloudflare Workers) when STRIPE_SECRET_KEY is set, or returns a clean
 * sandbox receipt when running with zero secrets.
 */
export function createStripePaymentExecutor(options: {
  stripeSecretKey?: string;
  publicBaseUrl: string;
}): PaymentExecutor {
  return async (proposal: PurchaseProposal): Promise<PaymentExecutorResult> => {
    const key = options.stripeSecretKey?.trim();
    if (!key) {
      return {
        payment_mode: "sandbox_demo",
        receipt_id: `rcpt_sandbox_${proposal.id}`,
        checkout_url: undefined,
      };
    }

    const mode: "stripe_live" | "stripe_test" = key.startsWith("sk_live_")
      ? "stripe_live"
      : "stripe_test";

    const amountMinor = Math.round(proposal.price_eur * 100);
    const base = options.publicBaseUrl.replace(/\/$/, "");

    const body = new URLSearchParams({
      mode: "payment",
      success_url: `${base}/?paid=${encodeURIComponent(proposal.id)}`,
      cancel_url: `${base}/?canceled=${encodeURIComponent(proposal.id)}`,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": proposal.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(amountMinor),
      "line_items[0][price_data][product_data][name]": proposal.title,
      "line_items[0][price_data][product_data][description]": `Approved via Open Instinct Shopper (${proposal.merchant})`,
      "metadata[proposal_id]": proposal.id,
      "metadata[channel]": proposal.channel,
    });

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Stripe Checkout error (${res.status}): ${errText.slice(0, 200)}`);
    }

    const session = (await res.json()) as { id: string; url?: string };
    return {
      payment_mode: mode,
      receipt_id: session.id,
      checkout_url: session.url,
    };
  };
}
