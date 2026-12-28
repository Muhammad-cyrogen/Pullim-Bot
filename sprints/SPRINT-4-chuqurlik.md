# SPRINT 4 — chuqurlik

**Maqsad:** Dinamik kunlik limit, limit ogohlantirishlari, qo'shimcha daromad, ko'p maqsadli jamg'arma va chegaraviy holatlar real hayotdagi barcha ssenariylarda xatosiz ishlashini ta'minlash.

**Savol:** Haqiqiy hayotda chidaydimi?

## Tasklar

- [ ] Dinamik kunlik limit servisini yozish (`qolgan oylik byudjet / davr oxirigacha qolgan kunlar`) va har bir xarajat javobida yangilangan kunlik qoldiqni ko'rsatish
- [ ] Kunlik limitning 80% va 100% chegarasidan oshganda darhol ogohlantirish xabarini chiqarish (xarajat yozish to'xtatilmaydi, minus balans to'g'ri ko'rsatiladi)
- [ ] Qo'shimcha daromad (`+150000 stipendiya` yoki `💰 Daromad` tugmasi) kiritish va joriy oylik byudjet hamda kunlik limitni darhol qayta hisoblash
- [ ] Ko'p maqsadli jamg'arma (`🎯 Maqsadlar`) oqimini to'liq qurish: maqsad yaratish, oylik qoldiqdan pul ajratish, progress ko'rsatish, 100% da `Yakunlandi`ga o'tkazish, pulni qaytarib olish va maqsadni bekor qilish (balansga qaytarish yoki qaytarilmasdan yopish tanlovi bilan)
- [ ] Yangi oylik byudjet davriga o'tish mantig'ini yozish: eski davrni yopish, yangi davr ochish va ortib qolgan musbat summani tanlangan maqsadga o'tkazish tugmasini tayyorlash
- [ ] Chegaraviy holatlar va birlik testlarini (unit tests) yozish: noto'g'ri matn formati, 0 yoki manfiy summa, 29–31 sanalardagi oy almashishi, bo'sh hisobot va maqsadga qoldiqdan ko'p pul ajratish

## Qabul mezoni

- 900 000 so'm oylik byudjetda xarajat kiritilganda kunlik limit dinamik qayta hisoblanadi; 80% va 100% dan oshganda ogohlantirish chiqadi, lekin yangi xarajat yozish davom etadi
- Maqsadga pul ajratilganda oylik qoldiq kamayadi, maqsad 100% ga yetganda `Yakunlandi` bo'ladi; maqsad bekor qilinganda pulni balansga qaytarish yoki qaytarilmasdan yopish ishlaydi
- Noto'g'ri matn (`salom`), manfiy summa (`kofe -5000`) va bo'sh hisobot holatlarida bot xato bermasdan tushunarli yo'riqnoma qaytaradi

## Hisobot

<!-- reporter to'ldiradi -->

## Handoff

<!-- reporter to'ldiradi -->

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
