import { sendMessage, kbInline } from '../telegram';
import { DB } from '../services/db';
import { pickQuestFlexible } from '../services/quests';

async function countToday(env: any, userId: number): Promise<number> {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const kyivNow = new Date(utcMs + 3 * 60 * 60000); // UTC+03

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
    `&select=id`;

  const res = await fetch(url, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
    }
  });
  if (!res.ok) throw new Error(`countToday: ${res.status}`);
  const rows = await res.json();
  return (rows?.length ?? 0);
}

export async function onGetToday(env:any, chatId:number, tgId:number) {
  const user = await DB.getOrCreateUser(env, tgId);
  const lang: 'ru'|'ua'|'en' = user.lang || 'ru';
  const cats: Array<'creative'|'practical'|'knowledge'|'fun'|'anomaly'|'mix'> = user.selected_categories || ['mix'];

  const already = await countToday(env, user.id);
  let remaining = Math.max(0, 3 - already);

  if (remaining === 0) {
    const msg = lang === 'ua'
      ? 'На сьогодні все: 3 квести вже видано 🙂'
      : lang === 'en'
      ? 'All done for today: you already got 3 quests 🙂'
      : 'На сегодня всё: 3 квеста уже выдано 🙂';
    const kb = kbInline([[{ text:'📜 /history', data:'cmd:history' }, { text:'📈 /stats', data:'cmd:stats' }]]);
    await sendMessage(env.BOT_TOKEN, chatId, msg, kb);
    return;
  }

  while (remaining > 0) {
    const picked = pickQuestFlexible(lang, cats);
    if (!picked) {
      const msg = lang === 'ua'
        ? 'Немає квестів під поточні категорії. Вибери інші в /settings.'
        : lang === 'en'
        ? 'No quests match your categories. Change them in /settings.'
        : 'Нет квестов под текущие категории. Выбери другие в /settings.';
      await sendMessage(env.BOT_TOKEN, chatId, msg);
      break;
    }
    // пишем в историю ключ (id пока null, т.к. берём из файла)
    await DB.insertHistory(env, user.id, { id: null, key: picked.key });
    await sendMessage(env.BOT_TOKEN, chatId, picked.text);
    remaining--;
  }

  const finalMsg = lang === 'ua' ? 'Готово на сьогодні.' : (lang === 'en' ? 'Done for today.' : 'Готово на сегодня.');
  const kb = kbInline([[{ text:'📜 /history', data:'cmd:history' }, { text:'📈 /stats', data:'cmd:stats' }]]);
  await sendMessage(env.BOT_TOKEN, chatId, finalMsg, kb);
}
