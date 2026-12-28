import 'dotenv/config';

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Muhit o'zgaruvchisi topilmadi: ${name}. .env faylini tekshiring.`);
  }
  return value;
}

export const config = {
  get botToken(): string {
    return requireEnv('BOT_TOKEN');
  },
  get databaseUrl(): string {
    return requireEnv('DATABASE_URL');
  },
};
