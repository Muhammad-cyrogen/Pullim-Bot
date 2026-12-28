# PRD — Pullim (@pullimbot)

## 1. G'oya bir jumlada

Ota-onadan keladigan yoki yarim stavka daromadga yashaydigan talabalar uchun pul oy o'rtasida tugab qolishi, mayda xarajatlar qayerga ketgani ko'rinmasligi va maqsadga pul yig'olmaslik muammosini hal qiladigan — chatga qisqa xabar yozish orqali xarajat kiritib, kunlik qolgan limitni, sarf tahlilini va maqsadli jamg'arma holatini avtomatik hisoblab boradigan Telegram bot.

## 2. Muammo va auditoriya

- **Asosiy auditoriya:** Ota-onadan keladigan pul yoki yarim stavka daromadga yashaydigan talabalar (texnik jihatdan istalgan boshqa foydalanuvchi ham cheklovsiz foydalana oladi).
- **Og'riq:**
  - Pul oy o'rtasida tugab qoladi, kuniga qancha ishlatish mumkinligi noma'lum.
  - Mayda xarajatlar (kofe, fastfud, yo'lkira) qayerga ketgani ko'rinmaydi — foydalanuvchilar hozir umuman hisoblamaydi va pul tugaganda biladi.
  - Noutbuk, telefon yoki kurs kabi katta maqsadlarga pul yig'ish qiyin.
- **Asosiy farq:** Alohida ilova ochmasdan, kundalik ishlatiladigan Telegram chatida 3 soniyada xarajat yozish.
- **Birinchi 10–20 foydalanuvchi manbai:** Kursdoshlar, do'stlar va shaxsiy tanishlar.
- **Muvaffaqiyat mezoni (3 oy):** Haftasiga kamida 3 kun faol xarajat yozadigan foydalanuvchilar soni.

## 3. Motor amal

**Kiritish (xarajat kiritish)** — foydalanuvchi Telegram chatiga qisqa matn (`kofe 18000`) yuborib, bir necha soniyada xarajatini qayd etadi va darhol yangilangan kunlik limitini ko'radi.

## 4. Rollar va huquqlar

| Rol | Ko'radi | Qila oladi |
|-----|---------|------------|
| Foydalanuvchi | Faqat o'zining shaxsiy byudjeti, xarajatlari, qo'shimcha daromadlari, jamg'arma maqsadlari, kunlik limiti va hisobot/grafiklari | `/start` orqali sozlash, matn yoki tugmalar bilan xarajat/daromad kiritish, oxirgi xarajatni tahrirlash/o'chirish, jamg'arma maqsadlarini yaratish/to'ldirish/bekor qilish, hisobot olish, `Yordam / Aloqa` orqali adminga yozish, o'zining barcha ma'lumotlarini o'chirish |
| Admin | Faqat umumiy raqamlar: jami va faol foydalanuvchilar soni (shaxsiy xarajat, daromad va maqsadlarni ko'rmaydi) | `/admin` orqali umumiy statistikani ko'rish va barcha foydalanuvchilarga e'lon xabari (broadcast) yuborish |

## 5. Asosiy oqim

1. Foydalanuvchi botda `/start` bosadi va 2–3 qadamli tezkor sozlashdan o'tadi: oylik byudjet summasi, asosiy valyuta (`UZS` yoki `USD`), byudjet boshlanish kuni va kunlik eslatma vaqti.
2. Foydalanuvchi har kuni xarajat qilganda chatga qisqa matn (`kofe 18000` yoki `18000 kofe`) yozadi yoki pastdagi tugmalar menyusidan foydalanadi.
3. Bot oddiy qoida va kalit so'zlar asosida kategoriyani aniqlaydi (topilmasa `Boshqa`ga qo'yadi), xarajatni darhol saqlaydi va qisqa javob qaytaradi: kategoriya, summa, yangilangan dinamik kunlik limit hamda ostida `Kategoriya / Tahrirlash / O'chirish` tugmalari.
4. Agar kunlik sarf limitning 80% yoki 100% dan oshsa, bot darhol ogohlantirish ko'rsatadi (yozishni to'xtatmaydi).
5. Foydalanuvchi istalgan payt qo'shimcha daromad (`+summa`) kiritishi, bir nechta jamg'arma maqsadi yaratib unga pul ajratishi (summa oylik qoldiqdan ayriladi) va `Bugun / Shu hafta / Shu oy` kesimida matn + rasm grafik hisobot olishi mumkin.
6. Belgilangan kunlik eslatma soatida bot foydalanuvchiga xarajat yozishni eslatadi; yangi oy boshlanish kunida esa yangi byudjet ochilib, o'tgan oydan ortib qolgan pulni jamg'armaga o'tkazish taklif qilinadi.

## 6. Funksiyalar (v1)

1. **Tezkor xarajat/daromad kiritish va dinamik kunlik limit:** Qisqa matn (`nomi summa` / `summa nomi`) va tugmalar menyusi orqali darhol saqlash, kalit so'z bilan kategoriya taxmin qilish, oxirgi yozuvni tahrirlash/o'chirish, qo'shimcha daromad (`+summa`) qo'shish, dinamik kunlik limit (`qolgan byudjet / qolgan kunlar`) va 80%/100% ogohlantirishlar.
2. **Maqsadli jamg'arma boshqaruvi:** Bir nechta jamg'arma maqsadi yaratish, oylik qoldiqdan pul ajratish, 100% da yakunlash, maqsaddan pul qaytarib olish yoki bekor qilish (summa balansga qaytishi yoki qaytarilmasdan yopilishi), yangi oyda ortib qolgan pulni jamg'armaga o'tkazish taklifi.
3. **Hisobotlar, rasm grafik va kunlik eslatmalar:** `Bugun / Shu hafta / Shu oy` matnli tahlil va bot ichida yaratiladigan rasm diagramma, foydalanuvchi tanlagan soatda kunlik eslatma, `/admin` umumiy statistika va broadcast, `Yordam / Aloqa` hamda barcha shaxsiy ma'lumotlarni o'chirish.

## 7. Ma'lumot modeli

- **users** — foydalanuvchi profili, roli, tanlangan valyutasi, oylik byudjet summasi, boshlanish kuni va eslatma sozlamalari.
- **budget_periods** — har bir foydalanuvchining oylik byudjet davrlari, boshlang'ich byudjeti va yopilish holati.
- **categories** — tizimning boshlang'ich xarajat kategoriyalari va avtomatik aniqlash uchun kalit so'zlari.
- **transactions** — barcha xarajat va qo'shimcha daromad yozuvlari (shuningdek jamg'armaga o'tkazma/qaytarish harakatlari).
- **savings_goals** — foydalanuvchining maqsadli jamg'armalari, maqsad summasi, yig'ilgan miqdori va holati.

## 8. Qoidalar

- **Dinamik kunlik limit:** `qolgan byudjet / joriy byudjet davri oxirigacha qolgan kunlar`. Bugun ko'p sarflansa ertangi limit avtomatik kamayadi, kam sarflansa oshadi.
- **Limitdan oshish:** Kunlik limitning 80% va 100% dan oshganda darhol ogohlantirish chiqadi, lekin xarajat kiritish cheklanmaydi (balans minusga kirishi mumkin).
- **Valyuta va qo'shimcha daromad:** Har bir foydalanuvchi bitta asosiy valyutada (`UZS` yoki `USD`) ishlaydi; oy davomida qo'shimcha daromad (`+summa`) kiritilganda joriy oy byudjeti va kunlik limit qayta hisoblanadi.
- **Yangi oyga o'tish:** Foydalanuvchi belgilagan oylik boshlanish kunida yangi davr ochiladi; o'tgan oydan musbat qoldiq qolgan bo'lsa, bot uni jamg'armaga o'tkazishni taklif qiladi.
- **Maqsadlar holat zanjiri:** `faol -> yakunlandi` (100% ga yetganda) yoki `faol -> bekor qilindi`.
- **Maqsadni bekor qilish / pul qaytarish:** Maqsaddan pul olinsa yoki maqsad bekor qilinsa, summa joriy oylik byudjet balansiga qaytib qo'shiladi (foydalanuvchi xohlasa qaytarilmasdan ham yopishi mumkin).
- **Xato kiritish:** Oxirgi yozilgan xarajat javobidagi tugmalar orqali kategoriya o'zgartiriladi, tahrirlanadi yoki o'chiriladi; takroriy xabar tekshiruvi v1'da qo'llanmaydi.
- **Maxfiylik va ma'lumot o'chirish:** Barcha moliyaviy yozuvlar qat'iy shaxsiy (admin ham ko'rmaydi); foydalanuvchi istagan payt o'zining barcha ma'lumotlarini butunlay o'chira oladi.
- **Monetizatsiya:** V1 100% bepul, to'lov tizimi yo'q.

## 9. Platforma va sharoit

- **Foydalanish joyi:** Telegram ichida (mobil va kompyuter ilovalarida).
- **Quruvchi:** Muallifning o'zi (dasturlash tajribasi bor, AI yordamida quradi).
- **Kutilgan yuklama (1-yil):** 50–200 ta foydalanuvchi (yuztagacha).
- **Oylik byudjet:** Imkon qadar bepul (0 dollar — bepul tariflar doirasida).
- **Tashqi bog'lanishlar:** Faqat Telegram Bot API (xabarlar, kunlik eslatma va ichki rasm grafik); boshqa tashqi xizmat yo'q.
- **Barqarorlik:** Avtomatik qayta ishga tushish (monitoring) va muntazam baza zaxira nusxasi (backup); `Yordam / Aloqa` tugmasi admin Telegram akkauntiga yo'naltiradi.

## 10. Ochiq savollar

- **Boshlang'ich tayyor kategoriyalar va kalit so'zlar lug'ati tarkibi** — S2 (`xotira`) sprintida aniq ro'yxat tasdiqlanadi.
- **Foydalanuvchi vaqt zonasi** — `UTC+5` (Toshkent) standart bo'lishi yoki sozlanishi S5 (`bildirishnoma`) sprintida hal qilinadi.

## 11. V1'ga kirmaydiganlar

- Pullik obuna va onlayn to'lov tizimlari (Click, Payme, Telegram Stars)
- Umumiy hamyon (xonadoshlar yoki oila bilan birgalikdagi byudjet)
- AI funksiyalari (tabiiy gap tahlili, ovozli xabar, chek rasmini skanerlash)
- Telegram Mini App va alohida veb-sayt
- Bank kartasi yoki SMS orqali avtomatik xarajat o'qish
- Excel/PDF hisobot eksporti va ikki valyutali parallel hamyon

---

*Pullim · projectbuilder plugin bilan yaratilgan*
