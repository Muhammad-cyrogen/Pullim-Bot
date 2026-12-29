import { asc, eq } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import { categories, type Category } from '../db/schema.js';

export interface DefaultCategorySeed {
  slug: string;
  name: string;
  emoji: string;
  color: string;
  sortOrder: number;
  keywords: string[];
}

export const DEFAULT_CATEGORY_SLUG = 'boshqa';

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  {
    slug: 'ovqat',
    name: 'Ovqat',
    emoji: '🍽',
    color: '#F97316',
    sortOrder: 1,
    keywords: [
      'osh',
      'lavash',
      'burger',
      'kofe',
      'choy',
      'non',
      'suv',
      'tushlik',
      'kechki',
      'nonushta',
      'kafe',
      'fastfud',
      'shashlik',
      'somsa',
      "do'kon",
      'dokon',
      'market',
      'korzinka',
      'havas',
      'ovqat',
      'shokolad',
      'pitsa',
      'hotdog',
      'pishiriq',
      'salat',
      'lagmon',
      "lag'mon",
      'manti',
      'choyxona',
      'makro',
      'magazin',
    ],
  },
  {
    slug: 'yolkira',
    name: "Yo'lkira",
    emoji: '🚕',
    color: '#3B82F6',
    sortOrder: 2,
    keywords: [
      'taksi',
      'taxi',
      'yandex',
      'metro',
      'avtobus',
      'marshrutka',
      "yo'lkira",
      'yolkira',
      'benzin',
      'poyezd',
      'samolyot',
      'transport',
      'proyezd',
      'atto',
      'moshina',
    ],
  },
  {
    slug: 'ijara',
    name: 'Ijara',
    emoji: '🏠',
    color: '#8B5CF6',
    sortOrder: 3,
    keywords: [
      'ijara',
      'kvartira',
      'yotoqxona',
      'kommunal',
      'elektr',
      'gaz',
      'suv puli',
      'internet',
      'wifi',
      'telefon',
      'balans',
      'paynet',
      'svet',
      'dom',
      'uy',
    ],
  },
  {
    slug: 'oqish',
    name: "O'qish",
    emoji: '📚',
    color: '#10B981',
    sortOrder: 4,
    keywords: [
      'kitob',
      'daftar',
      'ruchka',
      'kurs',
      'kontrakt',
      'repetitor',
      'nusxa',
      'kserokopiya',
      'bosma',
      'print',
      "o'qish",
      'oqish',
      'kanselyariya',
      'qalam',
      'univer',
      'dars',
    ],
  },
  {
    slug: 'kongilochar',
    name: "Ko'ngilochar",
    emoji: '🎬',
    color: '#EC4899',
    sortOrder: 5,
    keywords: [
      'kino',
      "o'yin",
      'oyin',
      'pubg',
      'playstation',
      'ps',
      "bog'",
      'sayr',
      "sovg'a",
      'sovga',
      'konsert',
      'bilyard',
      'bouling',
      'podpiska',
      'spotify',
      'youtube',
      'teatr',
      'park',
    ],
  },
  {
    slug: 'sogliq',
    name: "Sog'liq",
    emoji: '💊',
    color: '#EF4444',
    sortOrder: 6,
    keywords: [
      'dori',
      'apteka',
      'shifokor',
      'klinika',
      'tish',
      'stomatolog',
      'sport',
      'zal',
      'fitnes',
      'tahlil',
      'analiz',
      'vitamin',
      'vrach',
      'kasalxona',
      'poliklinika',
    ],
  },
  {
    slug: DEFAULT_CATEGORY_SLUG,
    name: 'Boshqa',
    emoji: '📦',
    color: '#64748B',
    sortOrder: 7,
    keywords: [],
  },
];

const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'x',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sh',
  ъ: "'",
  ы: 'i',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ў: "o'",
  қ: 'q',
  ғ: "g'",
  ҳ: 'h',
};

export function normalizeForMatching(raw: string): string {
  const lowered = raw
    .toLowerCase()
    .replace(/[‘’`ʻʼ]/g, "'")
    .replace(/[\u0400-\u04FF]/g, (ch) => CYRILLIC_TO_LATIN[ch] ?? ch);

  return lowered
    .replace(/[^a-z0-9'\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface CategoryMatchable {
  slug: string;
  keywords: string[];
}

export function detectCategoryFromList<T extends CategoryMatchable>(
  title: string,
  categoryList: T[],
): T | undefined {
  const normalizedTitle = normalizeForMatching(title);
  const words = normalizedTitle ? normalizedTitle.split(' ') : [];

  let bestMatch: { category: T; score: number } | undefined;

  for (const category of categoryList) {
    for (const rawKeyword of category.keywords) {
      const keyword = normalizeForMatching(rawKeyword);
      if (!keyword) {
        continue;
      }

      const isMultiWord = keyword.includes(' ');
      let matched = false;
      let score = 0;

      if (isMultiWord) {
        if (` ${normalizedTitle} `.includes(` ${keyword} `)) {
          matched = true;
          score = 100 + keyword.length;
        }
      } else {
        for (const word of words) {
          if (word === keyword) {
            matched = true;
            score = Math.max(score, 50 + keyword.length);
          } else if (keyword.length >= 4 && word.startsWith(keyword)) {
            matched = true;
            score = Math.max(score, 20 + keyword.length);
          }
        }
      }

      if (matched && (!bestMatch || score > bestMatch.score)) {
        bestMatch = { category, score };
      }
    }
  }

  if (bestMatch) {
    return bestMatch.category;
  }

  return categoryList.find((cat) => cat.slug === DEFAULT_CATEGORY_SLUG) ?? categoryList[0];
}

let cachedCategories: Category[] | null = null;

export function clearCategoriesCache(): void {
  cachedCategories = null;
}

export async function listCategories(forceRefresh = false): Promise<Category[]> {
  if (cachedCategories && !forceRefresh) {
    return cachedCategories;
  }

  const db = getDb();
  const rows = await db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id));
  cachedCategories = rows;
  return rows;
}

export async function getCategoryById(id: number): Promise<Category | undefined> {
  const list = await listCategories();
  const fromCache = list.find((cat) => cat.id === id);
  if (fromCache) {
    return fromCache;
  }

  const db = getDb();
  const [row] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  return row;
}

export async function getCategoryBySlug(slug: string): Promise<Category | undefined> {
  const list = await listCategories();
  return list.find((cat) => cat.slug === slug);
}

export async function detectCategory(title: string): Promise<Category | undefined> {
  const list = await listCategories();
  return detectCategoryFromList(title, list);
}

export function formatCategoryLabel(category?: Pick<Category, 'emoji' | 'name'> | null): string {
  if (!category) {
    return '📦 Boshqa';
  }
  return `${category.emoji} ${category.name}`;
}
