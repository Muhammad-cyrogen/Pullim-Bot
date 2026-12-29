import { verifyCronRequest } from '../../src/services/cron-auth.js';
import { reportUnexpectedError } from '../../src/services/monitoring.js';
import { runHourlyReminders } from '../../src/services/notifications.js';

async function handleCronReminders(request: Request): Promise<Response> {
  const auth = verifyCronRequest(request);
  if (!auth.ok) {
    return Response.json({ ok: false, error: auth.error }, { status: auth.status });
  }

  try {
    const report = await runHourlyReminders();
    return Response.json({ ok: true, report }, { status: 200 });
  } catch (error) {
    await reportUnexpectedError({
      source: 'cron:reminders',
      error,
      meta: {
        endpoint: '/api/cron/reminders',
        httpMethod: request.method,
      },
    });
    return Response.json(
      { ok: false, error: "Kunlik eslatmalarni yuborishda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return handleCronReminders(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleCronReminders(request);
}
