import { Api } from 'grammy';
import { config } from '../src/config.js';
import {
  buildWebhookEndpointUrl,
  isValidTelegramSecretToken,
} from '../src/services/webhook-auth.js';

async function main() {
  const rawUrl = process.argv[2] ?? config.appUrl;
  if (!rawUrl) {
    throw new Error(
      "Webhook uchun APP_URL muhit o'zgaruvchisini yoki argumentni bering. Masalan: npm run bot:set-webhook -- https://pullim-bot.vercel.app",
    );
  }

  const secret = config.webhookSecret;
  if (!secret || !isValidTelegramSecretToken(secret)) {
    throw new Error(
      "WEBHOOK_SECRET muhit o'zgaruvchisi to'g'ri sozlanmagan (A-Z, a-z, 0-9, _, -, 1–256 belgi).",
    );
  }

  const webhookUrl = buildWebhookEndpointUrl(rawUrl);
  const api = new Api(config.botToken);

  await api.setWebhook(webhookUrl, {
    secret_token: secret,
    allowed_updates: ['message', 'callback_query'],
    drop_pending_updates: false,
  });

  const info = await api.getWebhookInfo();
  console.log('Telegram webhook muvaffaqiyatli sozlandi:');
  console.log(`- URL: ${info.url}`);
  console.log(`- Kutilayotgan update'lar: ${info.pending_update_count}`);
  if (info.last_error_message) {
    console.log(`- Oxirgi xato: ${info.last_error_message}`);
  }
}

main().catch((error) => {
  console.error('Webhook sozlash xatosi:', error);
  process.exit(1);
});
