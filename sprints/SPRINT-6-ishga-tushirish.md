# SPRINT 6 — ishga-tushirish

**Maqsad:** `ByudjetBot`ni bepul production muhitga chiqarish, zaxira nusxa va monitoringni yo'lga qo'yish hamda birinchi 10–20 ta real foydalanuvchiga ochish.

**Savol:** Odamlar foydalana oladimi?

## Tasklar

- [ ] `Vercel` serverless webhook endpointini (Telegram secret token tekshiruvi bilan) sozlash va production muhitga deploy qilish
- [x] `GitHub Actions` CI ish oqimini sozlash: har pushda TypeScript tur tekshiruvi va unit testlar ishlashi
- [ ] `GitHub Actions` jadvali orqali `Supabase` PostgreSQL bazasining muntazam zaxira nusxasini (backup) olish va tekshirish
- [x] Healthcheck endpoint, xatolar logi va kutilmagan xato bo'lganda adminga Telegram orqali tezkor ogohlantirish yuborish monitoringini ulash
- [ ] `@BotFather`da bot tavsifi, buyruqlar ro'yxati (`/start`, `/report`, `/goals`, `/settings`, `/help`, `/delete`) va profil rasmini sozlash
- [ ] Birinchi 10–20 kursdosh va do'stlarga botni ulashish, ilk 3–7 kunlik real foydalanishda chiqqan xatolarni tuzatish va dastlabki faollikni tekshirish

## Qabul mezoni

- `ByudjetBot` `Vercel` webhook orqali 24/7 ishlaydi, `kofe 18000` yuborilganda 1–2 soniya ichida javob qaytadi
- Baza backup'i avtomatik ishlaydi va bir marta tiklash (restore) sinovidan o'tadi
- Kamida 10 ta real foydalanuvchi `/start`dan o'tib xarajat va jamg'arma maqsadini kiritgan, kritik xato kuzatilmaydi

## Hisobot

<!-- reporter to'ldiradi -->
- 2026-12-29: S6 kod bazasi tayyorlandi — Vercel webhook va PostgreSQL user_states, CI, DB backup/restore workflow, healthcheck + admin monitoring hamda bot buyruq/tavsifi ulandi (api/webhook.ts, api/health.ts, src/bot/state.ts, src/services/monitoring.ts, .github/workflows/ci.yml, .github/workflows/db-backup.yml)

## Handoff

Keyingi: Vercel'ga deploy qilib, production URL bilan Telegram webhook va Supabase pg_cron jadvallarini jonli ulash kerak.
Keyin: GitHub Secrets'ga DATABASE_URL qo'shib db-backup.yml ni jonli sinash va @BotFather'da profil rasmini yuklash kerak.
Oxirida: botni 10–20 kursdosh va do'stlarga ulashib, 3–7 kunlik real foydalanishdagi xatolarni kuzatish kerak.

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
