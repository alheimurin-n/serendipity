import { sendMessage, kbInline } from '../telegram';
import { DB } from '../services/db';
import { pickQuestFromFile, renderPickedQuestText } from '../services/quests';

function tLimit(lang: string) {
  if (lang === 'ua') return 'Сьогодні ліміт — 3 квести. Повертайся завтра або глянь /history 🙂';
  if (lang === 'en') return 'Daily limit is 3 quests. Come back tomorrow or check /history 🙂';
  return 'Сегодня лимит — 3 квеста. Возвращайся завтра или загляни в /history 🙂';
}

function tEmptyPool(lang: string) {
  if (lang === 'ua') return 'Немає квестів для обраних категорій. Вибери інші в /settings або спробуй 🔀 Мікс.';
  if (lang === 'en') return 'No quests match your categories. Change them in /settings or try 🔀 Mix.';
  return 'Нет квестов под выбранные категории. Измени их в /settings или попробуй 🔀 Микс.';
}

// считаем, сколько уже запросили сегодня (по Киеву, UTC+03:00)
async function countToday(env: any, userId: number): Promise<number> {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const kyivNow = new Date(utcMs + 3 * 60 * 60000); // UTC+03:00

  const yyyy = kyivNow.getUTCFullYear();
  const mm = String(kyivNow.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(kyivNow.getUTCDate()).padStart(2, '0');
  const day = `${yyyy}-${mm}-${dd}`;

  const start = `${day}T00:00:00+03:00`;
  const end = `${day}T23:59:59.999+03:00`;

  const url =
    `${env.SUPABASE_URL}/rest/v1/user_history` +
    `?user_id=eq.${userId}` +
    `&ts=gte.${encodeURIComponent(start)}` +
    `&ts=lt.${encodeURIComponent(end)}` +
    `&select=id&limit=4`;

  const res = await fetch(url, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json'
    }
  });
  if (!res.ok) throw new Error(`Supabase countToday error: ${res.status}`);
  const rows = (await res.json()) as Array<{ id: number }>;
  return rows.length;
}

export async function onQuest(env: any, chatId: number, tgId: number) {
  const user = await DB.getOrCreateUser(env, tgId);
  const lang = (user.lang || 'ru') as 'ru' | 'ua' | 'en';
  const cats = (user.selected_categories || ['mix']) as ('creative'|'practical'|'knowledge'|'fun'|'anomaly'|'mix')[];

  // 1) Лимит 3 в сутки
  const todayCount = await countToday(env, user.id);
  if (todayCount >= 3) {
    const kb = kbInline([
      [{ text: '📜 /history', data: 'cmd:history' }, { text: '📈 /stats', data: 'cmd:stats' }]
    ]);
    await sendMessage(env.BOT_TOKEN, chatId, tLimit(lang), kb);
    return;
  }

  // 2) Выбираем квест из файла (твой формат)
  const picked = pickQuestFromFile(lang, cats);
  if (!picked) {
    const kb = kbInline([
      [{ text: '⚙️ /settings', data: 'cmd:settings' }, { text: '🔀 /quest', data: 'cmd:quest' }]
    ]);
    await sendMessage(env.BOT_TOKEN, chatId, tEmptyPool(lang), kb);
    return;
  }

  const text = renderPickedQuestText(picked.category, lang, picked.text);

  const kb = kbInline([
    [
      { text: '🔁 /quest', data: 'cmd:quest' },
      { text: '📜 /history', data: 'cmd:history' },
      { text: '📈 /stats', data: 'cmd:stats' }
    ]
  ]);

  // 3) Пишем в историю: quest_key = "<category>:<lang>:<index>"
  await DB.insertHistory(env, user.id, { id: null, key: picked.key });

  // 4) Отправляем
  await sendMessage(env.BOT_TOKEN, chatId, text, kb);
}
