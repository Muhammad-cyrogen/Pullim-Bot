# SPRINT 1 — kesim

**Maqsad:** Motor amalni (chatga qisqa matn bilan xarajat kiritish) boshidan oxirigacha bitta vertikal kesimda ishlatib ko'rish — Telegram xabari → mantiq → PostgreSQL saqlash → tasdiq javobi.

**Savol:** Ishlaydimi?

## Tasklar

- [x] TypeScript + Node.js (`grammY`) va `Drizzle ORM` loyiha skeletini sozlash, `.env` namuna fayli bilan lokal long-polling rejimida botni ishga tushirish
- [x] `Supabase` PostgreSQL ulanishini sozlash va minimal `transactions` jadvalini yaratish (faqat kesim uchun yetarli maydonlar) + 4 ta namuna seed yozuv qo'shish
- [x] Minimal matn parserini yozish: `kofe 18000` yoki `18000 kofe` ko'rinishidagi xabardan nom va summani ajratib olish
- [x] Motor amal handlerini ulash: xabar kelganda xarajatni bazaga yozish va chatga darhol qisqa tasdiq javobini (`✅ Saqlandi: kofe — 18 000`) qaytarish
- [x] `/list` sinov buyrug'i bilan bazada saqlangan oxirgi xarajatlar ro'yxatini (seed + yangi yozilganlar) chatda ko'rsatish

## Qabul mezoni

- Lokal ishga tushirilgan Telegram botga `kofe 18000` yuborilganda 1–2 soniyada `✅` tasdiq javobi qaytadi
- Bot qayta ishga tushirilgandan keyin `/list` bosilganda 4 ta seed yozuv va yangi yozilgan `kofe 18000` yozuvi PostgreSQL bazasidan ko'rinadi

## Hisobot

<!-- reporter to'ldiradi -->
- 2026-12-28: S1 kesim to'liq yakunlandi — grammY + Drizzle skeleti, Supabase transactions jadvali, 4 ta seed, matn parseri (6/6 test), motor amal va /list jonli tekshiruvdan o'tdi (src/db/schema.ts, src/services/expense-parser.ts, src/bot/handlers/expense.ts, src/bot/handlers/list.ts)

## Handoff

Keyingi: SPRINT 2 — xotira boshida DECISIONS.md'dagi boshlang'ich kategoriyalar va kalit so'zlar lug'ati tarkibini tasdiqlash kerak.
Ulanish: Supabase bepul tarifida IPv6 cheklovi sabab .env'da Transaction pooler (6543-port) hamda src/db/index.ts'da prepare: false va ssl: 'require' saqlanishi shart.
Xavfsizlik: .env fayli .gitignore'da qoladi va GitHub'ga push qilinmaydi.

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
