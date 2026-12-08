import type { PurchaseProposal, RankedProduct } from "../domain/types.js";

/**
 * Builds Slack Block Kit blocks for a pending approval card (BL-1, BL-3).
 */
export function buildSlackApprovalBlocks(proposal: PurchaseProposal) {
  const disclosureLine = proposal.sponsored
    ? `\n_${proposal.disclosure}_`
    : "";

  return [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Purchase Approval Needed* (${proposal.id})\n*${proposal.title}*\nMerchant: ${proposal.merchant} · *€${proposal.price_eur.toFixed(2)}*${disclosureLine}`,
      },
    },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          style: "primary",
          text: { type: "plain_text", text: "Approve & Pay" },
          action_id: "approve_proposal",
          value: JSON.stringify({
            id: proposal.id,
            token: proposal.approval_token,
          }),
        },
        {
          type: "button",
          style: "danger",
          text: { type: "plain_text", text: "Reject" },
          action_id: "reject_proposal",
          value: JSON.stringify({ id: proposal.id }),
        },
      ],
    },
  ];
}

export function formatSlackSearchSummary(
  query: string,
  results: RankedProduct[]
): string {
  if (results.length === 0) {
    return `No in-stock matches found for *${query}*.`;
  }
  const lines = results.slice(0, 3).map((r, i) => {
    const tag = r.sponsored ? ` [${r.disclosure}]` : "";
    return `${i + 1}. *${r.title}* — €${r.price_eur.toFixed(2)} (${r.merchant}, score ${r.match_score})${tag}\n   _${r.reason}_`;
  });
  return `Top picks for *${query}*:\n${lines.join("\n")}`;
}

export async function notifySlackProposal(
  webhookUrl: string | undefined,
  proposal: PurchaseProposal
): Promise<void> {
  if (!webhookUrl?.trim()) return;
  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `Approval requested: ${proposal.title} (€${proposal.price_eur.toFixed(2)})`,
        blocks: buildSlackApprovalBlocks(proposal),
      }),
    });
  } catch {
    // Non-blocking notification
  }
}
