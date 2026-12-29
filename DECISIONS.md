# DECISIONS — Pullim (@pullimbot)

Qarorlar jurnali (`sana · qaror · sabab`). Muhim mahsulot yoki texnik o'zgarish kiritilganda shu faylga qo'shiladi.

## Qabul qilingan qarorlar

- **2026-12-26 · Loyiha nomi: `ByudjetBot`** · Eski g'oya (`Split-bill`) o'rniga oylik byudjet va maqsadli jamg'arma Telegram boti uchun aniq nom tanlandi.
- **2026-12-26 · Stack tanlovi: TypeScript + Node.js (`grammY`), PostgreSQL (`Supabase`), `Drizzle ORM`, SVG + `@resvg/resvg-js`, `Supabase pg_cron`, `Vercel` (webhook), `GitHub Actions`** · 0 dollar byudjet, 3 soniyali tezkor javob (uxlab qolmaydigan hosting), relyatsion moliyaviy baza, tashqi API'siz ichki rasm grafik va AI bilan tez qurish talablariga mos (`STACK.md`'ga qarang).
- **2026-12-26 · Arxitektura: Bitta ilova (monolit bot backend, ajratilgan servis qatlami bilan)** · V1'da faqat bitta mijoz (Telegram bot) bor; servis qatlami v2'da Mini App qo'shilganda kodni qayta ishlatish imkonini beradi.
- **2026-12-26 · S5 va S6 sprintlari: `S5 — bildirishnoma`, `S6 — ishga-tushirish`** · Kunlik eslatma va oylik o'tish fon vazifalari hamda deploy, monitoring va baza backup'i alohida sprint talab qiladi; ixcham admin funksiyasi S3/S5 ichida hal qilinadi.
- **2026-12-26 · Motor amal: Xarajat kiritish (`kofe 18000`)** · Botni har kuni ochishga va faollikni saqlashga olib keladigan eng asosiy harakat — 3 soniyada xarajat yozish.
- **2026-12-26 · V1 chegaralari (nima kirmaydi): pullik obuna, umumiy hamyon, AI (tabiiy til/ovoz/chek), Telegram Mini App, bank/SMS o'qish** · V1'ni tez ishga tushirish va asosiy xavf (foydalanuvchi erinib tashlab ketishi) ustida fokuslanish uchun.
- **2026-12-26 · Rollar va maxfiylik: Foydalanuvchi + Admin; shaxsiy yozuvlar to'liq maxfiy** · Admin faqat umumiy statistika va broadcast'ga ruxsat oladi, shaxsiy xarajatlarni ko'rmaydi; foydalanuvchi barcha ma'lumotini o'chira oladi.
- **2026-12-26 · Xarajat kiritish oqimi: erkin qisqa matn + tugmalar menyusi, oddiy qoida parseri, darhol saqlash** · Tasdiq qadamisiz tezlik saqlanadi; xato bo'lsa oxirgi yozuv javobidagi `Kategoriya / Tahrirlash / O'chirish` tugmalari bilan tuzatiladi.
- **2026-12-26 · Dinamik kunlik limit (`qolgan byudjet / qolgan kunlar`) va 80%/100% ogohlantirish** · Talabaga oy oxirigacha pul yetishi uchun real kunlik me'yorni ko'rsatadi; minus balansga kirganda ham yozish to'xtatilmaydi.
- **2026-12-26 · Valyuta va daromad: bitta asosiy valyuta (`UZS` yoki `USD`) + qo'shimcha daromad (`+summa`)** · Hisob-kitobni sodda saqlaydi, lekin oy o'rtasida tushadigan stipendiya yoki yarim stavka daromadni qamrab oladi.
- **2026-12-26 · Maqsadli jamg'arma va yangi oy qoidasi: bir nechta maqsad (oylik qoldiqdan ayriladi), bekor qilinsa balansga qaytishi mumkin; yangi oyda qoldiqni jamg'armaga o'tkazish taklif qilinadi** · Oylik byudjet va jamg'arma o'rtasida aniq mantiqiy bog'liqlik yaratadi.
- **2026-12-26 · V1 monetizatsiya: 100% bepul** · Birinchi 50–200 foydalanuvchini jalb qilish va haftalik faollikni tekshirishda to'siq qo'ymaslik uchun.
- **2026-12-26 · Loyiha maqsadi: foydali/ijtimoiy mahsulot (tijorat bosimisiz)** · Critic Raund 2'da muallif loyihani ko'proq odamlarga foyda keltirish uchun qurayotganini tasdiqladi.
- **2026-12-26 · Parserga qisqartma son formatlari (`15k`, `25 ming`) qo'shiladi** · Critic Raund 1'da talabalar tez yozish odatiga moslashish uchun qabul qilindi (S2'da amalga oshiriladi).
- **2026-12-26 · Takroriy xarajatlar uchun tezkor kiritish (doimiy 5 000 yo'lkira kabi)** · Critic Raund 1'da UX advokati e'tirozini yopish va kunlik erinish xavfini kamaytirish uchun qabul qilindi.
- **2026-12-26 · 20->100 foydalanuvchi o'sish kanali: Instagram Reels** · Critic Raund 1'da tanishlardan keyingi organik o'sish kanali sifatida tanlandi.
- **2026-12-26 · Loyiha nomi `Pullim` (`@pullimbot`)ga o'zgartirildi** · `ByudjetBot` rasmiy va quruq eshitilgani sababli talabalar uchun qisqa, esda qoladigan va Telegram'da username'i bo'sh bo'lgan `Pullim` (`@pullimbot`) nomi tanlandi. GitHub repozitoriy: `https://github.com/Muhammad-cyrogen/Pullim-Bot`.
- **2026-12-28 · Supabase ulanishi: Transaction pooler (6543-port), `prepare: false` va `ssl: 'require'`** · Supabase bepul tarifida direct ulanish faqat IPv6 bo'lgani uchun IPv4 muhitlarda barqaror va xavfsiz ulanish ta'minlandi.
- **2026-12-29 · Boshlang'ich kategoriyalar va kalit so'zlar lug'ati: 7 ta tizim kategoriyasi (`Ovqat`, `Yo'lkira`, `Ijara`, `O'qish`, `Ko'ngilochar`, `Sog'liq`, `Boshqa`)** · Talabalar kundalik xarajatlari qamrab olindi, avtomatik aniqlash (`src/services/categories.ts`) va seed (`src/db/seed.ts`) bilan bazaga ulandi.
- **2026-12-29 · Vaqt zonasi: `UTC+5` (`Asia/Tashkent`) standart** · Asosiy auditoriya O'zbekiston talabalari bo'lgani, barcha hisobot va byudjet davrlari `UTC+5` da hisoblangani va v1 sozlash oqimini sodda saqlash uchun `UTC+5` standart qabul qilindi; bazadagi `users.timezone` ustuni kelajakda ko'p vaqt zonali kengaytirish uchun saqlanadi.
- **2026-12-29 · Serverless bosqichli holat: PostgreSQL `user_states` jadvali (`drizzle/0003_s6_user_states.sql`)** · Vercel serverless muhitida cold-start yoki alohida instansiyalar orasida onboarding, tahrirlash va maqsad kiritish holatlari yo'qolmasligi uchun xotiradagi holat bazaga ko'chirildi.

## OCHIQ SAVOLLAR

Hozircha ochiq savollar yo'q — v1 bo'yicha barcha rejalashtirilgan qarorlar qabul qilindi.

---

*Pullim · projectbuilder plugin bilan yaratilgan*
