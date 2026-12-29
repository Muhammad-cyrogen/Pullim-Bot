import postgres from 'postgres';
import { config } from '../src/config.js';

async function main() {
  const appUrl = (process.argv[2] ?? config.appUrl)?.trim().replace(/\/+$/, '');
  if (!appUrl) {
    throw new Error(
      "APP_URL topilmadi. .env ichiga APP_URL kiriting yoki argument bering: npm run db:setup-cron -- https://pullim-bot.vercel.app",
    );
  }

  const cronSecret = config.cronSecret;
  if (!cronSecret) {
    throw new Error("CRON_SECRET topilmadi. Avval .env ichida CRON_SECRET ni sozlang.");
  }

  const sql = postgres(config.databaseUrl, {
    prepare: false,
    ssl: 'require',
    max: 1,
  });

  try {
    await sql.unsafe('CREATE EXTENSION IF NOT EXISTS pg_cron;');
    await sql.unsafe('CREATE EXTENSION IF NOT EXISTS pg_net;');

    await sql`DELETE FROM vault.secrets WHERE name IN ('pullim_app_url', 'pullim_cron_secret')`;
    await sql`SELECT vault.create_secret(${appUrl}, 'pullim_app_url')`;
    await sql`SELECT vault.create_secret(${cronSecret}, 'pullim_cron_secret')`;

    await sql.unsafe(`
      SELECT cron.unschedule(jobid)
      FROM cron.job
      WHERE jobname IN ('pullim-hourly-reminders', 'pullim-daily-rollover');
    `);

    await sql.unsafe(`
      SELECT cron.schedule(
        'pullim-hourly-reminders',
        '0 * * * *',
        $$
        SELECT net.http_post(
          url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'pullim_app_url') || '/api/cron/reminders',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'pullim_cron_secret')
          ),
          body := '{}'::jsonb
        );
        $$
      );
    `);

    await sql.unsafe(`
      SELECT cron.schedule(
        'pullim-daily-rollover',
        '0 4 * * *',
        $$
        SELECT net.http_post(
          url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'pullim_app_url') || '/api/cron/rollover',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'pullim_cron_secret')
          ),
          body := '{}'::jsonb
        );
        $$
      );
    `);

    const jobs = await sql`
      SELECT jobid, jobname, schedule, active
      FROM cron.job
      WHERE jobname IN ('pullim-hourly-reminders', 'pullim-daily-rollover')
      ORDER BY jobname
    `;

    console.log('Supabase pg_cron jadvallari muvaffaqiyatli sozlandi:');
    for (const job of jobs) {
      console.log(`- [${job.jobid}] ${job.jobname} | ${job.schedule} | active=${job.active}`);
    }
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error) => {
  console.error('pg_cron sozlash xatosi:', error);
  process.exit(1);
});
