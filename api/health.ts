import { sql } from 'drizzle-orm';
import { getDb } from '../src/db/index.js';
import { reportUnexpectedError } from '../src/services/monitoring.js';

export async function GET(): Promise<Response> {
  const startedAt = Date.now();

  try {
    const db = getDb();
    await db.execute(sql`select 1 as ok`);
    const latencyMs = Date.now() - startedAt;

    return Response.json(
      {
        ok: true,
        status: 'healthy',
        service: 'pullim-bot',
        db: 'connected',
        latencyMs,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    await reportUnexpectedError({
      source: 'health',
      error,
      meta: {
        endpoint: '/api/health',
        httpMethod: 'GET',
        latencyMs,
      },
    });

    return Response.json(
      {
        ok: false,
        status: 'unhealthy',
        service: 'pullim-bot',
        db: 'disconnected',
        latencyMs,
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }
}
