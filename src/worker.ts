import { createApp } from "./app.js";

export interface WorkerEnv {
  PUBLIC_BASE_URL?: string;
  MAX_ORDER_EUR?: string;
  DAILY_BUDGET_EUR?: string;
  STRIPE_SECRET_KEY?: string;
  SLACK_WEBHOOK_URL?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  ALLAGIO_MCP_URL?: string;
}

export default {
  fetch(request: Request, env: WorkerEnv) {
    const url = new URL(request.url);
    const app = createApp({
      publicBaseUrl: env.PUBLIC_BASE_URL || `${url.protocol}//${url.host}`,
      maxOrderEur: Number(env.MAX_ORDER_EUR ?? 25),
      dailyBudgetEur: Number(env.DAILY_BUDGET_EUR ?? 50),
      stripeSecretKey: env.STRIPE_SECRET_KEY,
      slackWebhookUrl: env.SLACK_WEBHOOK_URL,
      telegramBotToken: env.TELEGRAM_BOT_TOKEN,
      telegramChatId: env.TELEGRAM_CHAT_ID,
      allagioMcpUrl: env.ALLAGIO_MCP_URL,
      enableBrowserVm: false,
    });
    return app.fetch(request);
  },
};
