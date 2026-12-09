import type { PurchaseProposal, RankedProduct } from "../domain/types.js";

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
