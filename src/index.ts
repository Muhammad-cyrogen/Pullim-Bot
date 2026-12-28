import { createBot } from './bot/index.js';
import { closeDb } from './db/index.js';

async function main() {
  const bot = createBot();

  const shutdown = async (signal: string) => {
    console.log(`${signal} qabul qilindi, bot to'xtatilmoqda...`);
    bot.stop();
    await closeDb();
    process.exit(0);
  };

  process.once('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.once('SIGTERM', () => {
    void shutdown('SIGTERM');
  });

  await bot.start({
    onStart: (botInfo) => {
      console.log(`Pullim (@${botInfo.username}) long-polling rejimida ishga tushdi.`);
    },
  });
}

main().catch(async (error) => {
  console.error("Ishga tushirishda xatolik:", error);
  await closeDb();
  process.exit(1);
});
