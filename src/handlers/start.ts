import { sendMessage, kbInline } from '../telegram';
import { DB } from '../services/db';
import { t } from '../services/i18n';

function categoriesKeyboard(tr: any, selected: string[]) {
  const is = (c: string) => selected.includes(c);
  return kbInline([
    [{ text: 'UA', data: 'lang:ua' }, { text: 'RU', data: 'lang:ru' }, { text: 'EN', data: 'lang:en' }],
    [
      { text: (is('creative') ? '✅ ' : '') + tr.categories.creative, data: 'cat:creative' },
      { text: (is('practical') ? '✅ ' : '') + tr.categories.practical, data: 'cat:practical' }
    ],
    [
      { text: (is('knowledge') ? '✅ ' : '') + tr.categories.knowledge, data: 'cat:knowledge' },
      { text: (is('fun') ? '✅ ' : '') + tr.categories.fun, data: 'cat:fun' }
    ],
    [
      { text: (is('anomaly') ? '✅ ' : '') + tr.categories.anomaly, data: 'cat:anomaly' },
      { text: (is('mix') ? '✅ ' : '') + tr.categories.mix, data: 'cat:mix' }
    ],
    [{ text: '✅ Получить квесты на сегодня', data: 'cmd:get_today' }]
  ]);
}

export async function onStart(env: any, chatId: number, tgId: number) {
  const user = await DB.getOrCreateUser(env, tgId);
  const lang = user.lang || 'ru';
  const tr = t(lang);
  const cats = user.selected_categories || ['mix'];

  const text = `${tr.welcome}\n${tr.choose_language}\n${tr.choose_categories}`;
  const kb = categoriesKeyboard(tr, cats);
  await sendMessage(env.BOT_TOKEN, chatId, text, kb);
}
