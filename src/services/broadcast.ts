import { defaultSleep, sendTelegramWithRetry } from './telegram-errors.js';

export const DEFAULT_BROADCAST_DELAY_MS = 40;

export interface BroadcastReport {
  total: number;
  sent: number;
  blocked: number;
  failed: number;
}

export interface SendBroadcastParams {
  recipients: readonly number[];
  messageText: string;
  sendMessage: (chatId: number, formattedText: string) => Promise<unknown>;
  delayMs?: number;
  maxRateLimitRetries?: number;
  sleepFn?: (ms: number) => Promise<void>;
}

export function formatBroadcastMessage(rawText: string): string {
  return `📢 Pullim e'loni:\n\n${rawText.trim()}`;
}

export function formatBroadcastReportText(report: BroadcastReport): string {
  const lines = [
    "✅ E'lon yuborish yakunlandi!",
    '',
    `👥 Jami qabul qiluvchilar: ${report.total} ta`,
    `📨 Yetkazildi: ${report.sent} ta`,
    `🚫 Botni bloklagan / o'chirilgan: ${report.blocked} ta`,
  ];

  if (report.failed > 0) {
    lines.push(`⚠️ Boshqa xatolar: ${report.failed} ta`);
  }

  return lines.join('\n');
}

export async function sendBroadcast(
  params: SendBroadcastParams,
): Promise<BroadcastReport> {
  const delayMs = params.delayMs ?? DEFAULT_BROADCAST_DELAY_MS;
  const sleepFn = params.sleepFn ?? defaultSleep;
  const formattedText = formatBroadcastMessage(params.messageText);

  const report: BroadcastReport = {
    total: params.recipients.length,
    sent: 0,
    blocked: 0,
    failed: 0,
  };

  for (let i = 0; i < params.recipients.length; i += 1) {
    const recipientId = params.recipients[i]!;
    const delivery = await sendTelegramWithRetry(
      () => params.sendMessage(recipientId, formattedText),
      {
        maxRateLimitRetries: params.maxRateLimitRetries,
        sleepFn,
      },
    );

    if (delivery.status === 'sent') {
      report.sent += 1;
    } else if (delivery.status === 'blocked') {
      report.blocked += 1;
    } else {
      report.failed += 1;
    }

    if (i < params.recipients.length - 1 && delayMs > 0) {
      await sleepFn(delayMs);
    }
  }

  return report;
}
