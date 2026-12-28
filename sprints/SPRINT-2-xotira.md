# SPRINT 2 — xotira

**Maqsad:** To'liq ma'lumot modelini yaratish, kategoriya lug'ati va tugmalar menyusini qo'shish hamda Bugun/Hafta/Oy hisobotlarini matn va PNG grafik ko'rinishida chiqarish.

**Savol:** Eslab qoladimi?

## Tasklar

- [ ] PRD'dagi to'liq ma'lumot modelini (`users`, `budget_periods`, `categories`, `transactions`, `savings_goals`) `Drizzle ORM` migratsiyasi bilan kengaytirish (S1'dagi mavjud yozuvlar saqlanib qolsin)
- [ ] Boshlang'ich tayyor kategoriyalar (ovqat, yo'lkira, ijara, o'qish, ko'ngilochar, sog'liq, boshqa) va kalit so'zlar lug'atini seed qilish hamda avtomatik kategoriya aniqlash parserini ulash
- [ ] Pastki tugmalar menyusini (`➕ Xarajat`, `💰 Daromad`, `📊 Hisobot`, `🎯 Maqsadlar`, `⚙️ Sozlamalar`) va tugma orqali xarajat kiritish oqimini yaratish
- [ ] Har bir saqlangan xarajat javobi ostiga `Kategoriya`, `Tahrirlash`, `O'chirish` inline tugmalarini qo'shish (oxirgi yozuvni darhol tuzatish/o'chirish)
- [ ] `Bugun / Shu hafta / Shu oy` kesimida kategoriyalar bo'yicha matnli hisobot servisini yozish
- [ ] SVG + `@resvg/resvg-js` yordamida kategoriyalar ulushini ko'rsatuvchi ichki PNG diagramma generatorini yaratib hisobot xabariga biriktirish

## Qabul mezoni

- Chatga `taksi 15000` yozilganda avtomatik `Yo'lkira` kategoriyasiga tushadi; `Kategoriya` tugmasi bosilib boshqasiga o'zgartirilganda va `O'chirish` bosilganda bazada darhol yangilanadi
- Pastki tugmalar menyusi orqali ham yangi xarajat kiritish mumkin
- `📊 Hisobot` -> `Shu oy` bosilganda kategoriyalar kesimidagi matnli hisobot va ichki yaratilgan PNG grafik rasm birga keladi

## Hisobot

<!-- reporter to'ldiradi -->

## Handoff

<!-- reporter to'ldiradi -->

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
