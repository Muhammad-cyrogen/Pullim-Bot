# SPRINT 3 — auth

**Maqsad:** Har bir Telegram foydalanuvchisi `/start` orqali o'z byudjetini sozlasin, shaxsiy yozuvlar to'liq ajratilsin va Admin roli faqat ruxsat etilgan umumiy amallarni bajara olsin.

**Savol:** Kim kirdi?

## Tasklar

- [x] `/start` tezkor qadamli sozlash (onboarding) oqimini yaratish: oylik byudjet summasi, asosiy valyuta (`UZS` yoki `USD`), byudjet boshlanish kuni (1–28) va kunlik eslatma soati
- [x] Sozlamalar (`⚙️ Sozlamalar`) menyusida oylik byudjet, valyuta, boshlanish kuni va eslatma vaqtini keyinroq o'zgartirish imkonini qo'shish
- [x] Barcha baza so'rovlarini `telegram_id` bo'yicha qat'iy izolyatsiya qilish — bir foydalanuvchi boshqasining yozuvini ko'ra olmasligi va o'chira olmasligini ta'minlash
- [x] Admin roli himoyasini (`.env`dagi `ADMIN_IDS` orqali) va `/admin` buyrug'ini yaratish: faqat jami va haftalik faol foydalanuvchilar sonini ko'rish hamda barchaga e'lon yuborish tayyorligi (shaxsiy xarajatlar umuman ko'rinmaydi)
- [x] `Yordam / Aloqa` tugmasini (admin Telegram akkauntiga havola) va `/delete` buyrug'ini (ikki bosqichli tasdiq bilan foydalanuvchining barcha yozuvlarini kaskad o'chirish) qo'shish

## Qabul mezoni

- Yangi Telegram akkaunt `/start` bosganda 4 qadamda oylik byudjet va eslatma sozlanadi, ikki xil akkaunt kiritgan xarajatlar bir-biriga aralashmaydi
- Oddiy foydalanuvchi `/admin` yozganda ruxsat berilmaydi; admin yozganda faqat umumiy foydalanuvchilar soni ko'rinadi
- Foydalanuvchi `/delete` bosib tasdiqlaganda uning barcha xarajat, byudjet va maqsadlari bazadan to'liq o'chadi

## Hisobot

<!-- reporter to'ldiradi -->
- 2026-12-29: S3 auth yakunlandi — /start 4 qadamli onboarding, Sozlamalar, telegram_id izolyatsiya, ADMIN_IDS /admin va broadcast, Yordam/Aloqa hamda /delete kaskad o'chirish ulandi (src/services/users.ts, src/services/admin.ts, src/bot/handlers/onboarding.ts, src/bot/handlers/settings.ts, src/bot/handlers/admin.ts, src/bot/handlers/delete.ts)

## Handoff

Keyingi: SPRINT 4 — chuqurlik boshida dinamik kunlik limit va 80%/100% ogohlantirish servisini yozish kerak.
Keyin: qo'shimcha daromad (+summa), ko'p maqsadli jamg'arma oqimi va yangi oylik davrga o'tish mantig'ini ulash.
Oxirida: chegaraviy holatlar (noto'g'ri matn, 0/manfiy summa, 29-31 oy almashishi, bo'sh hisobot) uchun birlik testlarini qo'shish.

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
