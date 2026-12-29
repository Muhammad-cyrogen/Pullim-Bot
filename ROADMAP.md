# ROADMAP — Pullim (@pullimbot)

## 1. Magistral

| Sprint | Savol | Natija (shu loyihada) |
|--------|-------|------------------------|
| ✅ S1 — kesim | Ishlaydimi? | `grammY` bot skeleti lokal ishga tushadi; chatga `kofe 18000` yozilganda PostgreSQL bazasiga saqlanib darhol tasdiq qaytadi |
| ✅ S2 — xotira | Eslab qoladimi? | To'liq baza modeli, matn parseri + kategoriya lug'ati, tugmalar menyusi, oxirgi yozuvni tahrirlash/o'chirish hamda Bugun/Hafta/Oy matn + PNG grafik hisobotlari ishlaydi |
| ✅ S3 — auth | Kim kirdi? | `/start` tezkor sozlash (byudjet, valyuta, boshlanish kuni, eslatma vaqti), shaxsiy ma'lumot izolyatsiyasi, `/admin` umumiy statistika/broadcast, `Yordam / Aloqa` va `/delete` to'liq o'chirish ishlaydi |
| ✅ S4 — chuqurlik | Haqiqiy hayotda chidaydimi? | Dinamik kunlik limit, 80%/100% ogohlantirish, qo'shimcha daromad (`+summa`), ko'p maqsadli jamg'arma holat zanjiri, yangi oyga o'tish mantig'i va chegaraviy holatlar barqaror ishlaydi |
| ✅ S5 — bildirishnoma | O'zi xabar beradimi? | `Supabase pg_cron` orqali har foydalanuvchi tanlagan soatda kunlik eslatma, yangi oyda ortib qolgan pulni jamg'armaga taklif qilish va xavfsiz admin broadcast ishlaydi |
| S6 — ishga-tushirish | Odamlar foydalana oladimi? | `Vercel` webhook deploy, `GitHub Actions` CI va muntazam baza backup'i, xatolar monitoringi va birinchi 10–20 kursdosh/do'stlarga ochish bajariladi |

## 2. Tarmoqlar

- **Kalit so'zlar lug'ati va kategoriya tuzatish** — tez yozilgan so'zlar (`kofe`, `taksi`, `osh`) avtomatik kategoriyaga tushadi, xato bo'lsa bitta tugmada tuzatiladi.
  *Sabab:* Blok 3'da oddiy qoida bilan matn tushunish va darhol saqlash + `Kategoriya` tugmasi tanlangan.
- **Ichki PNG diagramma generatori** — hisobotlar matndan tashqari vizual rasm grafik bilan yuboriladi.
  *Sabab:* Blok 3'da rasm grafik so'ralgan, Blok 6'da tashqi xizmat ishlatmaslik belgilangan.
- **Yangi oyda qoldiqni jamg'armaga o'tkazish taklifi** — oy yakunida ortib qolgan pul avtomatik jamg'arma maqsadiga yo'naltirishga taklif qilinadi.
  *Sabab:* Blok 4'da yangi oy ochilganda ortib qolgan pulni jamg'armaga o'tkazishni taklif qilish qoidasi tanlangan.
- **To'liq maxfiylik va o'chirish (`/delete`)** — admin shaxsiy yozuvlarni ko'ra olmaydi, foydalanuvchi barcha yozuvini tozalay oladi.
  *Sabab:* Blok 2 va Blok 5'da shaxsiy moliyaviy yozuvlarning to'liq maxfiyligi talab qilingan.

## 3. Kelajak (v2+)

- **Telegram Mini App** — vizual grafiklar, batafsil byudjet taqsimoti va maqsad progressi uchun bot ichidagi ekran (`focus`dan qoldirilgan).
- **Umumiy hamyon** — xonadoshlar (ijarada turadigan talabalar) yoki yosh oilalar uchun birgalikdagi byudjet rejimi (`focus` va Blok 2'dan qoldirilgan).
- **AI yordamchi** — tabiiy gapda bir nechta xarajat yozish, ovozli xabar va chek rasmini skanerlash (Blok 5'dan qoldirilgan).
- **Pullik obuna (Premium) va `tolov` sprinti** — AI va Excel/PDF eksport kabi kengaytirilgan funksiyalar uchun Click/Payme/Telegram Stars (Blok 4 va Blok 5'dan qoldirilgan).
- **Kengaytirilgan auditoriya rejimlari** — oylik maoshli xodimlar va yosh oilalar uchun tayyor shablonlar (`focus`dan qoldirilgan).
- **Ikki valyutali parallel hamyon va `integratsiya` sprinti** — UZS + USD bir vaqtda yuritish va avtomatik valyuta kursi.

---

*Pullim · projectbuilder plugin bilan yaratilgan*
