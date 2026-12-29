# SPRINT 4 — chuqurlik

**Maqsad:** Dinamik kunlik limit, limit ogohlantirishlari, qo'shimcha daromad, ko'p maqsadli jamg'arma va chegaraviy holatlar real hayotdagi barcha ssenariylarda xatosiz ishlashini ta'minlash.

**Savol:** Haqiqiy hayotda chidaydimi?

## Tasklar

- [x] Dinamik kunlik limit servisini yozish (`qolgan oylik byudjet / davr oxirigacha qolgan kunlar`) va har bir xarajat javobida yangilangan kunlik qoldiqni ko'rsatish
- [x] Kunlik limitning 80% va 100% chegarasidan oshganda darhol ogohlantirish xabarini chiqarish (xarajat yozish to'xtatilmaydi, minus balans to'g'ri ko'rsatiladi)
- [x] Qo'shimcha daromad (`+150000 stipendiya` yoki `💰 Daromad` tugmasi) kiritish va joriy oylik byudjet hamda kunlik limitni darhol qayta hisoblash
- [x] Ko'p maqsadli jamg'arma (`🎯 Maqsadlar`) oqimini to'liq qurish: maqsad yaratish, oylik qoldiqdan pul ajratish, progress ko'rsatish, 100% da `Yakunlandi`ga o'tkazish, pulni qaytarib olish va maqsadni bekor qilish (balansga qaytarish yoki qaytarilmasdan yopish tanlovi bilan)
- [x] Yangi oylik byudjet davriga o'tish mantig'ini yozish: eski davrni yopish, yangi davr ochish va ortib qolgan musbat summani tanlangan maqsadga o'tkazish tugmasini tayyorlash
- [x] Chegaraviy holatlar va birlik testlarini (unit tests) yozish: noto'g'ri matn formati, 0 yoki manfiy summa, 29–31 sanalardagi oy almashishi, bo'sh hisobot va maqsadga qoldiqdan ko'p pul ajratish

## Qabul mezoni

- 900 000 so'm oylik byudjetda xarajat kiritilganda kunlik limit dinamik qayta hisoblanadi; 80% va 100% dan oshganda ogohlantirish chiqadi, lekin yangi xarajat yozish davom etadi
- Maqsadga pul ajratilganda oylik qoldiq kamayadi, maqsad 100% ga yetganda `Yakunlandi` bo'ladi; maqsad bekor qilinganda pulni balansga qaytarish yoki qaytarilmasdan yopish ishlaydi
- Noto'g'ri matn (`salom`), manfiy summa (`kofe -5000`) va bo'sh hisobot holatlarida bot xato bermasdan tushunarli yo'riqnoma qaytaradi

## Hisobot

<!-- reporter to'ldiradi -->
- 2026-12-29: S4 chuqurlik yakunlandi — dinamik kunlik limit, 80%/100% ogohlantirish, qo'shimcha daromad, ko'p maqsadli jamg'arma, yangi oy rollover va 45/45 birlik testlar ulandi (src/services/budget.ts, src/services/goals.ts, src/bot/handlers/income.ts, src/bot/handlers/goals.ts, src/services/budget.test.ts, src/services/goals.test.ts)

## Handoff

Keyingi: SPRINT 5 — bildirishnoma boshida DECISIONS.md'dagi vaqt zonasi qarorini (UTC+5 standart yoki sozlanadigan) yakunlab, CRON_SECRET bilan himoyalangan eslatma endpointini yozish kerak.
Keyin: Supabase pg_cron orqali soatlik kunlik eslatma va yangi oy rollover taklifini ulash.
Oxirida: /admin broadcast mexanizmini tasdiqlash, rate-limit kechikishi va bloklagan foydalanuvchilarni o'tkazish bilan yakunlash.

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
