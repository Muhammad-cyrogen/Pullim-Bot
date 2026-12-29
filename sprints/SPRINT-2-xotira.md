# SPRINT 2 — xotira

**Maqsad:** To'liq ma'lumot modelini yaratish, kategoriya lug'ati va tugmalar menyusini qo'shish hamda Bugun/Hafta/Oy hisobotlarini matn va PNG grafik ko'rinishida chiqarish.

**Savol:** Eslab qoladimi?

## Tasklar

- [x] PRD'dagi to'liq ma'lumot modelini (`users`, `budget_periods`, `categories`, `transactions`, `savings_goals`) `Drizzle ORM` migratsiyasi bilan kengaytirish (S1'dagi mavjud yozuvlar saqlanib qolsin)
- [x] Boshlang'ich tayyor kategoriyalar (ovqat, yo'lkira, ijara, o'qish, ko'ngilochar, sog'liq, boshqa) va kalit so'zlar lug'atini seed qilish hamda avtomatik kategoriya aniqlash parserini ulash
- [x] Pastki tugmalar menyusini (`➕ Xarajat`, `💰 Daromad`, `📊 Hisobot`, `🎯 Maqsadlar`, `⚙️ Sozlamalar`) va tugma orqali xarajat kiritish oqimini yaratish
- [x] Har bir saqlangan xarajat javobi ostiga `Kategoriya`, `Tahrirlash`, `O'chirish` inline tugmalarini qo'shish (oxirgi yozuvni darhol tuzatish/o'chirish)
- [x] `Bugun / Shu hafta / Shu oy` kesimida kategoriyalar bo'yicha matnli hisobot servisini yozish
- [x] SVG + `@resvg/resvg-js` yordamida kategoriyalar ulushini ko'rsatuvchi ichki PNG diagramma generatorini yaratib hisobot xabariga biriktirish

## Qabul mezoni

- Chatga `taksi 15000` yozilganda avtomatik `Yo'lkira` kategoriyasiga tushadi; `Kategoriya` tugmasi bosilib boshqasiga o'zgartirilganda va `O'chirish` bosilganda bazada darhol yangilanadi
- Pastki tugmalar menyusi orqali ham yangi xarajat kiritish mumkin
- `📊 Hisobot` -> `Shu oy` bosilganda kategoriyalar kesimidagi matnli hisobot va ichki yaratilgan PNG grafik rasm birga keladi

## Hisobot

<!-- reporter to'ldiradi -->
- 2026-12-29: S2 xotira yakunlandi — to'liq Drizzle modeli (RLS), 7 kategoriya lug'ati va qisqartma parser, pastki menyu, inline amallar, Bugun/Hafta/Oy matn va SVG/PNG grafik hisobot ulandi (drizzle/0001_s2_full_model.sql, src/db/seed.ts, src/services/categories.ts, src/services/reports.ts, src/services/chart.ts)

## Handoff

Keyingi: SPRINT 3 — auth boshida /start 4 qadamli onboarding oqimi va Sozlamalar menyusini qurish kerak.
Keyin: barcha baza so'rovlarini telegram_id bo'yicha qat'iy izolyatsiya qilish, ADMIN_IDS /admin himoyasi hamda Yordam/Aloqa va /delete kaskad o'chirishni ulash.
Eslatma: 7 ta tizim kategoriyasi va S1/S2 yozuvlari Supabase'da tayyor; .env va Transaction pooler (6543-port) sozlamasi saqlanadi.

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
