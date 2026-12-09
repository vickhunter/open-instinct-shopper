import { serve } from "@hono/node-server";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 8787);
const railwayDomain = process.env.RAILWAY_PUBLIC_DOMAIN
  ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
  : undefined;
const publicBaseUrl =
  process.env.PUBLIC_BASE_URL ?? railwayDomain ?? `http://localhost:${port}`;

const app = createApp({
  publicBaseUrl,
  internalBaseUrl: `http://127.0.0.1:${port}`,
  maxOrderEur: Number(process.env.MAX_ORDER_EUR ?? 25),
  dailyBudgetEur: Number(process.env.DAILY_BUDGET_EUR ?? 50),
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  slackWebhookUrl: process.env.SLACK_WEBHOOK_URL,
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
  telegramChatId: process.env.TELEGRAM_CHAT_ID,
  allagioMcpUrl: process.env.ALLAGIO_MCP_URL,
  e2bApiKey: process.env.E2B_API_KEY,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  openaiApiKey: process.env.OPENAI_API_KEY,
  openrouterApiKey: process.env.OPENROUTER_API_KEY,
  llmModel: process.env.LLM_MODEL,
  enableBrowserVm: true,
});

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Open Instinct Shopper listening on http://localhost:${info.port} (public: ${publicBaseUrl})`);

  // Auto-register Telegram webhook when deployed on HTTPS with TELEGRAM_BOT_TOKEN
  if (process.env.TELEGRAM_BOT_TOKEN && publicBaseUrl.startsWith("https://")) {
    const webhookUrl = `${publicBaseUrl.replace(/\/$/, "")}/api/webhooks/telegram`;
    fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: webhookUrl }),
    })
      .then((r) => r.json())
      .then((data) => console.log("Telegram webhook registered:", webhookUrl, data))
      .catch((err) => console.error("Telegram webhook registration failed:", err));
  }
});
