-- Pullim (@pullimbot) — Supabase pg_cron + pg_net fon vazifalari sozlamasi
-- Vaqt zonasi qarori: UTC+5 (Asia/Tashkent) standart (DECISIONS.md).
--
-- Qo'llash tartibi (Supabase Dashboard -> SQL Editor):
-- 1. Quyidagi 'https://YOUR-VERCEL-APP.vercel.app' va 'YOUR-CRON-SECRET' qiymatlarini
--    haqiqiy Vercel deployment manzili va CRON_SECRET bilan almashtiring.
-- 2. Skriptni bir marta ishga tushiring (qayta ishga tushirish xavfsiz — eski joblar yangilanadi).

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- 1) Maxfiy qiymatlarni Supabase Vault'da saqlash (tavsiya etiladi)
-- Agar avval yaratilgan bo'lsa, eski yozuvni yangilash uchun avval o'chiring:
-- DELETE FROM vault.secrets WHERE name IN ('pullim_app_url', 'pullim_cron_secret');
SELECT vault.create_secret('https://YOUR-VERCEL-APP.vercel.app', 'pullim_app_url');
SELECT vault.create_secret('YOUR-CRON-SECRET', 'pullim_cron_secret');

-- 2) Eski jadvallarni tozalash (idempotent qayta sozlash uchun)
SELECT cron.unschedule(jobid)
FROM cron.job
WHERE jobname IN ('pullim-hourly-reminders', 'pullim-daily-rollover');

-- 3) Har soat boshida (0 * * * * UTC = har soat :00 da Toshkentda) kunlik eslatma tekshiruvi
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

-- 4) Har kuni soat 09:00 Toshkent vaqtida (04:00 UTC) yangi oy byudjet davri va rollover taklifi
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

-- Tekshirish uchun:
-- SELECT jobid, jobname, schedule, active FROM cron.job;
-- SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
