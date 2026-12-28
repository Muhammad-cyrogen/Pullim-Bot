# SPRINT 3 — auth

**Maqsad:** Har bir Telegram foydalanuvchisi `/start` orqali o'z byudjetini sozlasin, shaxsiy yozuvlar to'liq ajratilsin va Admin roli faqat ruxsat etilgan umumiy amallarni bajara olsin.

**Savol:** Kim kirdi?

## Tasklar

- [ ] `/start` tezkor qadamli sozlash (onboarding) oqimini yaratish: oylik byudjet summasi, asosiy valyuta (`UZS` yoki `USD`), byudjet boshlanish kuni (1–28) va kunlik eslatma soati
- [ ] Sozlamalar (`⚙️ Sozlamalar`) menyusida oylik byudjet, valyuta, boshlanish kuni va eslatma vaqtini keyinroq o'zgartirish imkonini qo'shish
- [ ] Barcha baza so'rovlarini `telegram_id` bo'yicha qat'iy izolyatsiya qilish — bir foydalanuvchi boshqasining yozuvini ko'ra olmasligi va o'chira olmasligini ta'minlash
- [ ] Admin roli himoyasini (`.env`dagi `ADMIN_IDS` orqali) va `/admin` buyrug'ini yaratish: faqat jami va haftalik faol foydalanuvchilar sonini ko'rish hamda barchaga e'lon yuborish tayyorligi (shaxsiy xarajatlar umuman ko'rinmaydi)
- [ ] `Yordam / Aloqa` tugmasini (admin Telegram akkauntiga havola) va `/delete` buyrug'ini (ikki bosqichli tasdiq bilan foydalanuvchining barcha yozuvlarini kaskad o'chirish) qo'shish

## Qabul mezoni

- Yangi Telegram akkaunt `/start` bosganda 4 qadamda oylik byudjet va eslatma sozlanadi, ikki xil akkaunt kiritgan xarajatlar bir-biriga aralashmaydi
- Oddiy foydalanuvchi `/admin` yozganda ruxsat berilmaydi; admin yozganda faqat umumiy foydalanuvchilar soni ko'rinadi
- Foydalanuvchi `/delete` bosib tasdiqlaganda uning barcha xarajat, byudjet va maqsadlari bazadan to'liq o'chadi

## Hisobot

<!-- reporter to'ldiradi -->

## Handoff

<!-- reporter to'ldiradi -->

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
