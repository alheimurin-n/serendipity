// Поддерживаем 2 формата data/quests.json:
// A) Map-формат: { creative: { ru: string[], ua: string[], en: string[] }, ... }
// B) Объект-формат: [{ key, category, i18n: {ru:{title,body},...}, skills?: string[] }, ...]
import rawData from '../../data/quests.json';

export type Lang = 'ru'|'ua'|'en';
export type FullCategory = 'creative'|'practical'|'knowledge'|'fun'|'anomaly'|'mix';
const BASE: Exclude<FullCategory,'mix'>[] = ['creative','practical','knowledge','fun','anomaly'];

type QuestObj = {
  key: string;
  category: Exclude<FullCategory,'mix'>;
  i18n: Record<Lang, { title?: string; body: string; hint?: string }>;
  difficulty?: number;
  tags?: string[];
  skills?: string[]; // новые скиллы
};

function isMapFormat(data: any): boolean {
  return data && typeof data === 'object' && !Array.isArray(data) &&
    ('creative' in data || 'practical' in data || 'knowledge' in data || 'fun' in data || 'anomaly' in data);
}

function getPoolFromMap(cat: Exclude<FullCategory,'mix'>, lang: Lang): Array<{key:string;cat:typeof cat;text:string;skills?:string[]}> {
  const block = (rawData as any)[cat];
  if (!block) return [];
  const arr: string[] = block[lang] || block['ru'] || [];
  if (!Array.isArray(arr)) return [];
  return arr.map((text, i) => ({ key: `${cat}:${lang}:${i}`, cat, text }));
}

function getPoolFromArray(cats: Exclude<FullCategory,'mix'>[], lang: Lang) {
  const arr = rawData as QuestObj[];
  const list = (Array.isArray(arr) ? arr : []).filter(q => cats.includes(q.category));
  return list.map(q => {
    const tr = q.i18n?.[lang] || q.i18n?.ru || q.i18n?.en || { body: '...' };
    const title = tr.title ? `<b>${tr.title}</b>\n` : '';
    const hint = tr.hint ? `\n\n<i>${tr.hint}</i>` : '';
    return {
      key: q.key || `${q.category}:${lang}`,
      cat: q.category,
      text: `${title}${tr.body}${hint}`,
      skills: q.skills || []
    };
  });
}

export interface PickedQuest {
  key: string;
  category: Exclude<FullCategory,'mix'>;
  text: string;
  skills: string[];
}

export function pickQuestFlexible(lang: Lang, categories: FullCategory[]): PickedQuest | null {
  const cats = categories.includes('mix')
    ? BASE
    : (categories.filter((c): c is Exclude<FullCategory,'mix'> => c !== 'mix') as Exclude<FullCategory,'mix'>[]);

  if (!cats.length) return null;

  let pool: Array<{key:string;cat:Exclude<FullCategory,'mix'>;text:string;skills?:string[]}> = [];
  if (isMapFormat(rawData)) {
    for (const c of cats) pool.push(...getPoolFromMap(c, lang));
  } else {
    pool = getPoolFromArray(cats, lang);
  }

  if (!pool.length) return null;
  const q = pool[Math.floor(Math.random() * pool.length)];
  return { key: q.key, category: q.cat, text: q.text, skills: q.skills || [] };
}
