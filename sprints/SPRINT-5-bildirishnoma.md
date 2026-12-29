# SPRINT 5 — bildirishnoma

**Maqsad:** Bot foydalanuvchilar bilan o'zi bog'lansin — tanlangan soatda kunlik eslatma yuborsin, yangi oy kunida qoldiqni jamg'armaga taklif qilsin va admin e'lonlarini xavfsiz tarqatsin.

**Savol:** O'zi xabar beradimi?

## Tasklar

- [x] Vaqt zonasi qarorini (`UTC+5` standart yoki sozlanadigan) yakunlab, `DECISIONS.md`'ga yozish va eslatma tekshiruv endpointini (`CRON_SECRET` bilan himoyalangan) yaratish
- [x] `Supabase pg_cron` jadvalini sozlash — har soatda rejalashtirilgan endpointni chaqirib, shu soatga eslatma qo'ygan foydalanuvchilarga kunlik xarajat eslatmasini yuborish (o'sha kuni allaqachon xarajat yozganlarni bezovta qilmaslik yoki qisqa kun yakuni berish)
- [x] Har kuni foydalanuvchining byudjet boshlanish kunini tekshiruvchi fon vazifasini ulash: yangi oy ochib, o'tgan oydan ortib qolgan pul bo'lsa "Jamg'armaga o'tkazaymi?" inline tugmali xabarini yuborish
- [x] Admin broadcast (`/admin` -> `E'lon yuborish`) mexanizmini yaratish: tasdiqlash bosqichi, Telegram rate-limit'ga mos kechikish, botni bloklagan foydalanuvchilarni xatosiz o'tkazib yuborish va yakuniy yetkazish hisoboti (nechta yetdi / nechta bloklagan)

## Qabul mezoni

- Eslatma soati kelganda foydalanuvchiga avtomatik kunlik eslatma keladi va qayta ishga tushganda bitta kunda ikki marta takrorlanmaydi
- Yangi oy boshlanish kunida bot yangi byudjet davrini ochadi va ortib qolgan musbat qoldiqni bitta tugma bilan jamg'armaga o'tkazishni taklif qiladi
- Admin broadcast yuborganda barcha faol foydalanuvchilar xabarni oladi va botni bloklagan akkauntlar sabab jarayon to'xtab qolmaydi

## Hisobot

<!-- reporter to'ldiradi -->
- 2026-12-29: S5 bildirishnoma yakunlandi — UTC+5 qarori, CRON_SECRET cron endpointlari, pg_cron soatlik eslatma va yangi oy rollover hamda rate-limitli admin broadcast ulandi (api/cron/reminders.ts, api/cron/rollover.ts, src/services/notifications.ts, src/services/broadcast.ts, drizzle/0002_s5_notifications.sql, drizzle/pg_cron_setup.sql)

## Handoff

Keyingi: SPRINT 6 — ishga-tushirish boshida Vercel webhook endpointini (Telegram secret token bilan) deploy qilib, production URL va CRON_SECRET bilan drizzle/pg_cron_setup.sql ni Supabase'da ishga tushirish kerak.
Keyin: GitHub Actions CI (typecheck + test) hamda muntazam Supabase baza backup'i va admin xato monitoringini ulash.
Oxirida: @BotFather sozlamalarini yakunlab, birinchi 10–20 kursdosh va do'stlarga botni ochish.

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
