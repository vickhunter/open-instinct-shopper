import { serve } from "@hono/node-server";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 8787);
const publicBaseUrl = process.env.PUBLIC_BASE_URL ?? `http://localhost:${port}`;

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
  enableBrowserVm: true,
});

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Open Instinct Shopper listening on http://localhost:${info.port}`);
});
