# STACK — Pullim (@pullimbot)

Bu stack loyihaning grill javoblariga qarab tavsiya qilingan va 2026-12-26da tasdiqlangan.
O'zgartirish kerak bo'lsa — avval `DECISIONS.md`'ga sababi bilan yozing.

## Loyiha talablari (stackni nima belgiladi)

- **Platforma** — faqat Telegram ichida ishlaydigan bot (Blok 6).
- **Quruvchi tajribasi** — muallifning dasturlash tajribasi bor, AI bilan tezroq quradi (Blok 6).
- **Yuklama** — birinchi yilda 50–200 ta foydalanuvchi (Blok 6).
- **Byudjet** — imkon qadar bepul, 0 dollar (Blok 6).
- **Tezlik** — Telegram chatida 3 soniyada xarajat yozish, uxlab qoladigan server mos emas (Blok 1).
- **Ma'lumot tabiati** — byudjet, xarajat, daromad va jamg'arma o'tkazmalari bog'langan moliyaviy yozuvlar, tranzaksiyali relyatsion baza va muntazam zaxira nusxa (backup) kerak (Blok 3, Blok 4, Blok 5).
- **Tashqi bog'lanishlar** — faqat Telegram; rasm grafik ichki yaratiladi, kunlik eslatma va oylik o'tish fon vazifalari bor (Blok 3, Blok 4, Blok 6).

## Stack

| Qatlam | Texnologiya | Nega aynan shu |
|--------|-------------|----------------|
| Bot va backend | TypeScript + Node.js (`grammY`) | Kuchli tiplash moliyaviy hisob-kitoblarda xatoni kamaytiradi; `grammY` webhook rejimi va `/start` qadamli sozlash uchun yengil; kelajakda v2 Mini App qo'shilsa bitta tilda davom etiladi |
| Ma'lumotlar bazasi | PostgreSQL (`Supabase`) | Byudjet, xarajat va jamg'arma o'tkazmalari uchun ACID tranzaksiyali relyatsion baza; 50–200 foydalanuvchi uchun bepul tarif va zaxira nusxa olish imkoni (tarif limitlari deploy oldidan tekshiriladi) |
| Ma'lumot bilan ishlash (ORM) | `Drizzle ORM` | TypeScript bilan to'liq uyg'un, migratsiyalar aniq, serverless muhitda minimal yuklama bilan tez ishga tushadi |
| Ichki rasm grafik | SVG + `@resvg/resvg-js` | Blok 3 va 6 talabi: tashqi grafik API ishlatmasdan kodda SVG diagramma yig'ib, Telegram uchun PNG rasmga o'giradi |
| Fon vazifalari (eslatma) | `Supabase pg_cron` | Blok 2 va 4: foydalanuvchi tanlagan soatda kunlik eslatma va belgilangan kunda yangi oyga o'tish webhook'ini muntazam ishga tushirish |
| Hosting va deploy | `Vercel` (Webhook rejimi) | Blok 1 va 6: bepul tarifda uxlab qolish kechikishisiz tezkor webhook javobi va avtomatik qayta tiklanish (tarif limitlari deploy oldidan tekshiriladi) |
| CI/CD | `GitHub Actions` | Avtomatik tur/test tekshiruvi va baza zaxira nusxasini (backup) jadval bo'yicha saqlash uchun bepul |

## Arxitektura

**Bitta ilova (monolit Telegram bot backend)** — v1'da faqat bitta mijoz (Telegram bot) mavjud, shuning uchun alohida frontend va ko'p servisli tizim ortiqcha. Amaliy qoida: barcha hisob-kitob, parser va jamg'arma qoidalari Telegram handlerlaridan ajratilgan servis qatlamida yoziladi — shunda v2'da Telegram Mini App qo'shilganda o'sha servislar API orqali qayta ishlatiladi.

## Ko'rib chiqilgan muqobillar

| Muqobil | Nega tanlanmadi |
|---------|-----------------|
| Python (`aiogram 3` + `matplotlib`) | Bot va grafik uchun qulay, lekin 0 dollarlik doimiy ishlaydigan bepul hostingda uxlab qolish muammosi bor; v2'da Mini App qo'shilganda ikkinchi til talab qilinadi |
| SQLite (fayl bazasi) | Serverless muhitda lokal fayl saqlanib qolmaydi va muntazam avtomatik backup qo'shimcha infratuzilma talab qiladi |
| Tashqi grafik API (`QuickChart`) | Blok 6'da Telegramdan boshqa tashqi xizmat ishlatmaslik tanlangan |

## Nima QO'SHILMAYDI (v1)

- Redis / alohida kesh — 50–200 foydalanuvchida PostgreSQL yetarli.
- Xabar navbati (RabbitMQ, Kafka) — kichik yuklamada ortiqcha murakkablik.
- Mikroservislar va Docker/Kubernetes — bitta serverless bot ilovasi yetarli.
- AI SDK / LLM provayderlari — v1'da oddiy qoidaga asoslangan matn parseri tanlangan.
- To'lov shlyuzlari (Click, Payme) — v1 100% bepul.

## Ishga tushirish (lokal)

Talab qilinadiganlar: `Node.js` (LTS), `npm`, `Git`, Telegram bot tokeni (`@BotFather`) va `Supabase` PostgreSQL ulanish manzili.

```bash
# 1. Paketlarni o'rnatish
npm install

# 2. Muhit o'zgaruvchilarini sozlash (.env.example asosida)
cp .env.example .env
# .env ichiga BOT_TOKEN va DATABASE_URL qiymatlarini kiriting

# 3. Bazaga jadvalni tushirish va 4 ta namuna yozuvni qo'shish
npm run db:push
npm run db:seed

# 4. Tekshiruv va lokal botni long-polling rejimida ishga tushirish
npm run typecheck
npm test
npm run dev
```

---

*Pullim · projectbuilder plugin bilan yaratilgan*
