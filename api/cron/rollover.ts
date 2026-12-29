import { verifyCronRequest } from '../../src/services/cron-auth.js';
import { reportUnexpectedError } from '../../src/services/monitoring.js';
import { runDailyRolloverNotifications } from '../../src/services/notifications.js';

async function handleCronRollover(request: Request): Promise<Response> {
  const auth = verifyCronRequest(request);
  if (!auth.ok) {
    return Response.json({ ok: false, error: auth.error }, { status: auth.status });
  }

  try {
    const report = await runDailyRolloverNotifications();
    return Response.json({ ok: true, report }, { status: 200 });
  } catch (error) {
    await reportUnexpectedError({
      source: 'cron:rollover',
      error,
      meta: {
        endpoint: '/api/cron/rollover',
        httpMethod: request.method,
      },
    });
    return Response.json(
      { ok: false, error: "Yangi oy rollover vazifasida xatolik yuz berdi." },
      { status: 500 },
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return handleCronRollover(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleCronRollover(request);
}
