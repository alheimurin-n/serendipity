import { DB } from '../services/db';
import { sendMessage } from '../telegram';

export async function onHistory(env: any, chatId: number, tgId: number) {
  const user = await DB.getOrCreateUser(env, tgId);
  const rows = await DB.lastHistory(env, user.id, 5);

  if (!rows || rows.length === 0) {
    await sendMessage(env.BOT_TOKEN, chatId, 'Пока пусто. Запроси /quest');
    return;
  }

  const lines = rows
    .map((r: any, i: number) => `#${i + 1} — ${new Date(r.ts).toLocaleString('uk-UA')}`)
    .join('\n');

  await sendMessage(env.BOT_TOKEN, chatId, lines);
}
