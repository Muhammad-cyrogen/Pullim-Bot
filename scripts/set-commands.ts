import { Api } from 'grammy';
import { config } from '../src/config.js';

export const BOT_COMMANDS = [
  { command: 'start', description: 'Botni ishga tushirish va oylik byudjetni sozlash' },
  { command: 'report', description: 'Bugun / Shu hafta / Shu oy hisoboti va grafik' },
  { command: 'goals', description: "Jamg'arma maqsadlarini yaratish va boshqarish" },
  { command: 'settings', description: 'Byudjet, valyuta, boshlanish kuni va eslatma' },
  { command: 'help', description: "Qisqa qo'llanma va yordam / aloqa" },
  { command: 'delete', description: "Barcha shaxsiy ma'lumotlarni o'chirish" },
] as const;

export const BOT_DESCRIPTION = [
  "Pullim — talabalar va kundalik byudjetini nazorat qilmoqchi bo'lganlar uchun tezkor xarajat va jamg'arma boti.",
  '',
  '💬 Chatga qisqa yozing: "kofe 18000", "taksi 15k" yoki "+150000 stipendiya"',
  '📊 Dinamik kunlik limit (qolgan byudjet / qolgan kunlar)',
  '📈 Bugun / Shu hafta / Shu oy matnli va grafik hisobot',
  "🎯 Maqsadli jamg'arma (noutbuk, telefon, kurs)",
  "⏰ Kunlik eslatma va yangi oy qoldig'ini jamg'armaga o'tkazish",
  '',
  'Boshlash uchun /start bosing!',
].join('\n');

export const BOT_SHORT_DESCRIPTION =
  "Chatda 3 soniyada xarajat yozib, kunlik limit, grafik hisobot va jamg'arma maqsadlarini nazorat qiling.";

async function main() {
  const api = new Api(config.botToken);
  await api.setMyCommands([...BOT_COMMANDS]);
  await api.setMyDescription(BOT_DESCRIPTION);
  await api.setMyShortDescription(BOT_SHORT_DESCRIPTION);

  console.log(`Telegram bot buyruqlari yangilandi (${BOT_COMMANDS.length} ta):`);
  for (const item of BOT_COMMANDS) {
    console.log(`- /${item.command} — ${item.description}`);
  }
  console.log('Bot tavsifi (Description va About) ham yangilandi.');
}

main().catch((error) => {
  console.error('Bot buyruqlarini yangilashda xatolik:', error);
  process.exit(1);
});
