import type { PurchaseProposal, RankedProduct } from "../domain/types.js";
import type { VaultCardSummary } from "../domain/vault.js";

export function formatTelegramSearchText(
  query: string,
  results: RankedProduct[]
): string {
  if (results.length === 0) {
    return `No in-stock matches found for "${query}".`;
  }
  const lines = results.slice(0, 3).map((r, i) => {
    const badge = r.sponsored ? ` [${r.disclosure}]` : "";
    return `${i + 1}. ${r.title} — €${r.price_eur.toFixed(2)} (${r.merchant}, score ${r.match_score})${badge}\n   ${r.reason}`;
  });
  return `Top picks for "${query}":\n\n${lines.join("\n\n")}`;
}

export function buildTelegramApprovalKeyboard(proposal: PurchaseProposal, publicBaseUrl?: string) {
  const rows: Array<Array<Record<string, string>>> = [
    [
      {
        text: `Approve €${proposal.price_eur.toFixed(2)}`,
        callback_data: `approve:${proposal.id}:${proposal.approval_token}`,
      },
      {
        text: "Decline",
        callback_data: `reject:${proposal.id}`,
      },
    ],
  ];
  if (publicBaseUrl && /^https:\/\//i.test(publicBaseUrl)) {
    const base = publicBaseUrl.replace(/\/$/, "");
    rows.push([
      {
        text: "Open Signed Approval Sheet",
        url: `${base}/approve/${encodeURIComponent(proposal.id)}?token=${encodeURIComponent(proposal.approval_token)}`,
      },
    ]);
  }
  return { inline_keyboard: rows };
}

export function cleanTelegramText(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1");
}

export function formatTelegramReceiptText(
  proposal: PurchaseProposal,
  vaultSummary?: VaultCardSummary
): string {
  const paidAt = (proposal.decided_at ?? proposal.created_at).replace("T", " ").slice(0, 16) + " UTC";
  const lines = [
    "Receipt Confirmed",
    `Order: ${proposal.receipt_id ?? proposal.id}`,
    `Item: ${proposal.title}`,
    `Merchant: ${proposal.merchant}`,
    `Total: €${proposal.price_eur.toFixed(2)}`,
    vaultSummary ? `Card: ${vaultSummary.brand} •••• ${vaultSummary.last4}` : undefined,
    `Approved by: ${proposal.approved_by ?? "human"}`,
    `Time: ${paidAt}`,
    proposal.checkout_url ? `Checkout: ${proposal.checkout_url}` : undefined,
  ].filter(Boolean);
  return lines.join("\n");
}

export function buildTelegramReceiptKeyboard(proposal: PurchaseProposal, publicBaseUrl?: string) {
  if (!publicBaseUrl || !/^https:\/\//i.test(publicBaseUrl)) return undefined;
  const base = publicBaseUrl.replace(/\/$/, "");
  return {
    inline_keyboard: [
      [
        {
          text: "View Full Receipt",
          url: `${base}/receipt/${encodeURIComponent(proposal.id)}`,
        },
      ],
    ],
  };
}

export async function answerTelegramCallback(options: {
  botToken?: string;
  callbackQueryId?: string;
  text?: string;
}): Promise<void> {
  if (!options.botToken?.trim() || !options.callbackQueryId) return;
  try {
    await fetch(`https://api.telegram.org/bot${options.botToken}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query_id: options.callbackQueryId,
        text: options.text,
      }),
    });
  } catch {
    // Non-blocking
  }
}

export async function sendTelegramReceipt(options: {
  botToken?: string;
  chatId?: string | number;
  proposal: PurchaseProposal;
  vaultSummary?: VaultCardSummary;
  publicBaseUrl?: string;
  screenshotDataUrl?: string;
}): Promise<void> {
  const text = formatTelegramReceiptText(options.proposal, options.vaultSummary);
  const replyMarkup = buildTelegramReceiptKeyboard(options.proposal, options.publicBaseUrl);
  if (
    options.botToken?.trim() &&
    options.chatId &&
    options.screenshotDataUrl?.startsWith("data:image/")
  ) {
    try {
      const [meta, b64] = options.screenshotDataUrl.split(",", 2);
      const mime = meta.match(/^data:([^;]+)/)?.[1] ?? "image/png";
      const bin = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
      const form = new FormData();
      form.append("chat_id", String(options.chatId));
      form.append("caption", text.slice(0, 1000));
      if (replyMarkup) form.append("reply_markup", JSON.stringify(replyMarkup));
      form.append("photo", new Blob([bin], { type: mime }), "receipt.png");
      const res = await fetch(`https://api.telegram.org/bot${options.botToken}/sendPhoto`, {
        method: "POST",
        body: form,
      });
      if (res.ok) return;
    } catch {
      // Fall back to text receipt
    }
  }
  await sendTelegramMessage({
    botToken: options.botToken,
    chatId: options.chatId,
    text,
    replyMarkup,
  });
}

export async function sendTelegramMessage(options: {
  botToken?: string;
  chatId?: string | number;
  text: string;
  replyMarkup?: Record<string, unknown>;
}): Promise<void> {
  if (!options.botToken?.trim() || !options.chatId) return;
  try {
    await fetch(
      `https://api.telegram.org/bot${options.botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: options.chatId,
          text: options.text,
          reply_markup: options.replyMarkup,
        }),
      }
    );
  } catch {
    // Non-blocking notification
  }
}

export async function notifyTelegramProposal(options: {
  botToken?: string;
  chatId?: string;
  proposal: PurchaseProposal;
}): Promise<void> {
  const { proposal } = options;
  const disclosure = proposal.sponsored ? `\n${proposal.disclosure}` : "";
  await sendTelegramMessage({
    botToken: options.botToken,
    chatId: options.chatId,
    text: `Approval needed (${proposal.id})\n${proposal.title}\nMerchant: ${proposal.merchant} · €${proposal.price_eur.toFixed(2)}${disclosure}`,
    replyMarkup: buildTelegramApprovalKeyboard(proposal),
  });
}
