# CRITIC — ByudjetBot

## Raund: 2026-12-26

**Panel:** 6 doimiy ekspert + 🎭 UX advokati (eng katta xavf — talabalar 1–2 haftada erinib tashlab ketishi bo'lgani uchun real foydalanuvchi odatlarini tekshirishga chaqirildi)

### Yopilgan e'tirozlar
- Kechqurun eslatma kelganda kunlik mayda xarajatlarni qayta eslash va yozish erintirishi (UX advokati) -> Doimiy takrorlanadigan xarajatlarni (masalan 5 000 so'm yo'lkira) bitta bosishda qo'shish imkoni qo'shiladi.
- 20-odamdan 100-odamgacha o'sish kanali (O'sish marketologi) -> Instagram Reels orqali organik jalb qilish tanlandi.
- Qisqartma yozuvlar (`15k`, `25 ming`) parserda ishlamasligi (Advokat dyavola, qisman) -> Parserga qisqartma son formatlarini qo'llab-quvvatlash kiritiladi.
- Loyiha yo'nalishi — biznesmi yoki ijtimoiy foydami (VC tanqidchi, aniqlashtirildi) -> Muallif loyihani foyda keltirish va ko'proq odamga yordam berish maqsadida qurmoqda.

### Ochiq xavflar
- Bank ilovasida avtomatik tarix bor talabani nega qo'lda `kofe 18000` yozishga undashi hali tasdiqlanmagan — kod yozishdan oldin 5–10 talaba bilan jonli suhbatda tekshiriladi.
- Reels ommalashib 2 000+ foydalanuvchi kirsa bepul tarif limitlari (`Supabase`, `Vercel`) va shaxsiy Telegramga tushadigan yordam xabarlari oqimi rejasi yo'q — S6 (`ishga-tushirish`) sprintida limit ogohlantirishi va `/help` FAQ qo'shiladi.
- Backup fayllari shifrlanmasa "admin ham ko'rmaydi" degan maxfiylik va'dasi texnik jihatdan kafolatlanmaydi — S3 va S6 sprintlarida shifrlangan/xususiy backup va aniq maxfiylik matni bilan yopiladi.
- V1 bepul va daromad modeli yo'q — foydalanuvchi soni bepul limitdan oshganda server xarajatini qoplash masalasi v2 bosqichida hal qilinadi.

### Ovozlar
| Ekspert | Ovoz | Sabab |
|---|---|---|
| 🔍 Bozor tahlilchisi | ⚠️ SHARTLI | Bank ilovasidan ustunligi (naqd pul + kunlik limit) 5–10 talaba bilan jonli tekshirilishi kerak |
| 💰 VC tanqidchi | ❌ NO-GO | Daromad modeli yo'q — tijorat biznesi emas, ijtimoiy/foydali loyiha; server pullik bo'lganda qoplash rejasi yo'q |
| 😈 Advokat dyavola | ⚠️ SHARTLI | `15k` va `25 ming` formatlari hamda keng kategoriya lug'ati S2'da test bilan tasdiqlanishi shart |
| 📣 O'sish marketologi | ✅ GO | Birinchi 10–20 tanish + Instagram Reels kanali talaba auditoriyasiga mos va 0 dollar bilan ishlaydi |
| ⚙️ Operatsion direktor | ⚠️ SHARTLI | Bepul tarif limitlari monitoringi va `/help` FAQ S6 oldidan qo'shilishi kerak |
| ⚖️ Yurist-riskchi | ⚠️ SHARTLI | "Ko'rmayman" texnik kafolat emas — backup'ni shifrlash va maxfiylik va'dasini aniq yozish shart |
| 🎭 UX advokati | ✅ GO | Takroriy xarajatlarni bitta bosishda kiritish g'oyasi kunlik erinish xavfini keskin kamaytiradi |

### Qaror
**SHARTLI GO** (GO 2 · SHARTLI 4 · NO-GO 1) — quyidagi 4 shart bajarilsa yo'lga chiqing:
1. Kod yozishdan oldin 5–10 talabadan naqd/karta xarajatlarini qanday yuritishi va kunlik limit ularga haqiqatan kerakligini jonli so'rab tekshirish.
2. S2'da parserga `15k`, `25 ming`, `25.000` formatlarini va takroriy xarajatlar uchun tezkor tugmalarni kiritish.
3. S3/S6'da maxfiylik matnini halol yozish ("admin panelida shaxsiy yozuvlar ko'rsatilmaydi") va backup fayllarini parol bilan shifrlash.
4. S6'da `/help` ichida ko'p so'raladigan savollar (FAQ) va bepul tarif limitiga yaqinlashganda adminga xabar beruvchi ogohlantirish qo'shish.

### Keyingi qadamlar
1. 5–10 nafar kursdosh/talaba bilan 10 daqiqalik jonli suhbat — "Karta tarixingiz bor-ku, kunlik limit va naqd sarfni botda yozarmidingiz?" degan savolni tekshirish (S1 oldidan).
2. `SPRINT-2-xotira.md` ichida parser qoidalariga `15k` / `25 ming` formatlari va doimiy takroriy xarajat tugmalarini hisobga olish — S2'da.
3. `SPRINT-3-auth.md` va `SPRINT-6-ishga-tushirish.md` da maxfiylik tavsifini aniqlashtirish va baza backup'ini shifrlangan holda saqlash — S3 va S6'da.
4. `SPRINT-6-ishga-tushirish.md` da `/help` FAQ va bepul limitlar monitoringini qo'shish — S6'da.

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
