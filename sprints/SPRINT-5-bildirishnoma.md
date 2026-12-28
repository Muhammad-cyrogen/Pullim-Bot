# SPRINT 5 — bildirishnoma

**Maqsad:** Bot foydalanuvchilar bilan o'zi bog'lansin — tanlangan soatda kunlik eslatma yuborsin, yangi oy kunida qoldiqni jamg'armaga taklif qilsin va admin e'lonlarini xavfsiz tarqatsin.

**Savol:** O'zi xabar beradimi?

## Tasklar

- [ ] Vaqt zonasi qarorini (`UTC+5` standart yoki sozlanadigan) yakunlab, `DECISIONS.md`'ga yozish va eslatma tekshiruv endpointini (`CRON_SECRET` bilan himoyalangan) yaratish
- [ ] `Supabase pg_cron` jadvalini sozlash — har soatda rejalashtirilgan endpointni chaqirib, shu soatga eslatma qo'ygan foydalanuvchilarga kunlik xarajat eslatmasini yuborish (o'sha kuni allaqachon xarajat yozganlarni bezovta qilmaslik yoki qisqa kun yakuni berish)
- [ ] Har kuni foydalanuvchining byudjet boshlanish kunini tekshiruvchi fon vazifasini ulash: yangi oy ochib, o'tgan oydan ortib qolgan pul bo'lsa "Jamg'armaga o'tkazaymi?" inline tugmali xabarini yuborish
- [ ] Admin broadcast (`/admin` -> `E'lon yuborish`) mexanizmini yaratish: tasdiqlash bosqichi, Telegram rate-limit'ga mos kechikish, botni bloklagan foydalanuvchilarni xatosiz o'tkazib yuborish va yakuniy yetkazish hisoboti (nechta yetdi / nechta bloklagan)

## Qabul mezoni

- Eslatma soati kelganda foydalanuvchiga avtomatik kunlik eslatma keladi va qayta ishga tushganda bitta kunda ikki marta takrorlanmaydi
- Yangi oy boshlanish kunida bot yangi byudjet davrini ochadi va ortib qolgan musbat qoldiqni bitta tugma bilan jamg'armaga o'tkazishni taklif qiladi
- Admin broadcast yuborganda barcha faol foydalanuvchilar xabarni oladi va botni bloklagan akkauntlar sabab jarayon to'xtab qolmaydi

## Hisobot

<!-- reporter to'ldiradi -->

## Handoff

<!-- reporter to'ldiradi -->

---

*ByudjetBot · projectbuilder plugin bilan yaratilgan*
