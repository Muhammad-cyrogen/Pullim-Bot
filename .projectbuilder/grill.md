# Grill xulosasi

- **Sana:** 2026-12-26
- **Fokuslangan g'oya:** Ota-onadan keladigan yoki yarim stavka daromadga yashaydigan talabalar (va xohlovchilar) uchun pul oy o'rtasida tugab qolishi, mayda xarajatlar qayerga ketgani ko'rinmasligi va maqsadga pul yig'olmaslik muammosini hal qiladigan — chatga qisqa xabar yozish orqali xarajat kiritib, kunlik qolgan limitni, sarf tahlilini va maqsadli jamg'arma holatini avtomatik hisoblab boradigan Telegram bot.

## 1. Mahsulot mohiyati
- **Motor amal:** Xarajat kiritish — Telegram chatiga qisqa matn bilan sarfni tez qayd etish.
- **Asosiy farqi:** Alohida ilova ochmasdan Telegram chatida 3 soniyada xarajat yozish (tezlik va qulaylik).
- **Muvaffaqiyat mezoni (3 oy):** Haftasiga kamida 3 kun faol xarajat yozadigan foydalanuvchilar soni.
- **Birinchi 10-20 foydalanuvchi manbai:** Kursdoshlar, do'stlar va shaxsiy tanishlar.
- **Hozirgi holat (botsiz):** Foydalanuvchilar xarajatlarni umuman hisoblamaydi — pul tugaganda biladi.

## 2. Foydalanuvchilar va rollar
- **Rollar:** Foydalanuvchi + Admin.
- **Foydalanuvchi imkoniyatlari:** Shaxsiy byudjet sozlash, xarajat va qo'shimcha daromad kiritish, jamg'arma maqsadlarini yuritish, hisobot/grafik ko'rish, o'z ma'lumotlarini o'chirish.
- **Admin imkoniyatlari:** Faqat umumiy raqamlarni (jami va faol foydalanuvchilar soni) ko'rish va barchaga xabar (broadcast) yuborish — shaxsiy xarajatlarni ko'rmaydi.
- **Ro'yxatdan o'tish:** Telegram `/start` + tezkor 2-3 savollik sozlash (oylik byudjet, valyuta, byudjet boshlanish kuni, eslatma vaqti).
- **Profil ma'lumotlari:** Telegram ID, ism, oylik byudjet summasi, valyuta (`UZS` yoki `USD`), kunlik eslatma vaqti va byudjet boshlanish kuni.
- **Byudjet ko'lami:** V1 faqat shaxsiy byudjet (umumiy hamyon kelajak versiyada).

## 3. Asosiy oqim
- **Kiritish usuli:** Har ikkalasi ishlaydi — chatga qisqa erkin matn (`kofe 18000` / `18000 kofe`) yozish ham, pastdagi tugmalar menyusi orqali kiritish ham.
- **Matnni tushunish:** Oddiy qoida asosida (`nomi summa` yoki `summa nomi`), kalit so'z bo'yicha kategoriya avtomatik tanlanadi, topilmasa `Boshqa`ga tushadi.
- **Saqlash va tahrirlash:** Xarajat darhol saqlanadi; bot qisqa javob (kategoriya, summa, bugungi qolgan limit) va ostida `Kategoriya / Tahrirlash / O'chirish` tugmalarini chiqaradi. Oxirgi yozilgan xarajatni darhol o'chirish/tahrirlash yetarli, takroriy xabar tekshiruvi shart emas.
- **Maqsadli jamg'arma:** Bir nechta maqsad yaratish mumkin (`faol -> yakunlandi / bekor qilindi`). Foydalanuvchi xohlagan payt pul qo'shadi va bu summa joriy oylik qoldiqdan ayriladi; 100% ga yetganda `Yakunlandi` holatiga o'tadi.
- **Hisobot va tarix:** Bugun / Shu hafta / Shu oy kesimida matnli hisobot + bot ichida rasm ko'rinishidagi grafik (diagramma).

## 4. Pul va qoidalar
- **Kunlik limit:** Dinamik hisoblanadi (`qolgan byudjet / oy oxirigacha qolgan kunlar`). Bugun ko'p sarflansa ertangi limit kamayadi, kam sarflansa oshadi.
- **Limitdan oshish ogohlantirishi:** Kunlik limitning 80% va 100% dan oshganda darhol ogohlantirish chiqadi, lekin xarajat yozish to'xtatilmaydi (balans minusga ham kirishi mumkin).
- **Yangi oyga o'tish:** Belgilangan kunda yangi oylik byudjet ochiladi; o'tgan oydan ortib qolgan pulni bot "Jamg'armaga o'tkazaymi?" deb taklif qiladi.
- **Valyuta va qo'shimcha daromad:** Har bir foydalanuvchi bitta asosiy valyutada (`UZS` yoki `USD`) ishlaydi; oy davomida qo'shimcha daromad (`+summa`) istalgan payt qo'shish mumkin.
- **Maqsadni bekor qilish / qaytarish:** Maqsad bekor qilinsa yoki undan pul olinsa, summa avtomatik joriy oylik byudjet balansiga qaytib qo'shiladi (xohlasa qaytarilmasdan ham yopishi mumkin).
- **Monetizatsiya:** V1'da 100% bepul — to'lov tizimi yo'q (v2'da AI/eksport kabi Premium funksiyalar qo'shilishi mumkin).

## 5. Chegaralar va xavflar
- **V1'ga KIRMAYDI:** Pullik obuna (to'lov tizimi), umumiy hamyon (oilaviy/xonadoshlar byudjeti), AI (tabiiy gap tahlili, ovozli xabar, chek skanerlash), Telegram Mini App, bank/SMS avtomatik o'qish.
- **Eng katta xavf:** Foydalanuvchilar 1-2 haftadan keyin xarajat yozishga erinib botni tashlab ketishi.
- **Maxfiylik:** Barcha xarajat, daromad va maqsadlar to'liq maxfiy (admin ham ko'rmaydi); foydalanuvchi o'zining barcha ma'lumotlarini o'chira oladi.
- **Qo'llab-quvvatlash:** Botda `Yordam / Aloqa` tugmasi — admin Telegram akkauntiga yo'naltiradi.
- **Uzilish / zaxira:** Serverda avtomatik qayta ishga tushish (monitoring) va baza muntazam zaxira nusxasi (backup) yo'lga qo'yiladi; alohida zaxira kanal shart emas.

## 6. Platforma va sharoit
- **Foydalanish joyi:** Telegram ichida (mobil va kompyuter ilovalarida).
- **Quruvchi:** Muallifning o'zi, dasturlash tajribasi bor — AI yordamida tezroq quradi.
- **Kutilayotgan yuklama (1-yil):** Yuztagacha (50-200 ta tanish va talabalar).
- **Server va xizmatlar byudjeti:** Imkon qadar bepul (0 dollar — bepul tariflar doirasida).
- **Tashqi bog'lanishlar:** Faqat Telegram bilan bog'lanish (xabarlar, rejalashtirilgan kunlik eslatma va ichki rasm grafik); boshqa tashqi xizmat shart emas.

## Ochiq savollar (keyin hal qilamiz)
- Boshlang'ich tayyor kategoriyalar va so'z-kategoriya lug'ati aniq tarkibi (`prd` va xarajatlar sprintida aniqlashtiriladi).
- Foydalanuvchi vaqt zonasi (`UTC+5` standart yoki sozlanadigan bo'lishi — kunlik eslatma sprintida hal qilinadi).
