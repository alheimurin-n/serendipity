import { DB } from '../services/db';
import { t } from '../services/i18n';
import { answerCallbackQuery, editMessageReplyMarkup, sendMessage } from '../telegram';

const HARD_LIMIT = 3;
const ALL_CATS = ['creative','practical','knowledge','fun','anomaly','mix'] as const;
type Cat = typeof ALL_CATS[number];

function categoriesKeyboard(tr: any, selected: string[]) {
  const is = (c: string) => selected?.includes(c);
  return {
    inline_keyboard: [
      [{ text: 'UA', callback_data: 'lang:ua' }, { text: 'RU', callback_data: 'lang:ru' }, { text: 'EN', callback_data: 'lang:en' }],
      [
        { text: (is('creative') ? '✅ ' : '') + tr.categories.creative, callback_data: 'cat:creative' },
        { text: (is('practical') ? '✅ ' : '') + tr.categories.practical, callback_data: 'cat:practical' }
      ],
      [
        { text: (is('knowledge') ? '✅ ' : '') + tr.categories.knowledge, callback_data: 'cat:knowledge' },
        { text: (is('fun') ? '✅ ' : '') + tr.categories.fun, callback_data: 'cat:fun' }
      ],
      [
        { text: (is('anomaly') ? '✅ ' : '') + tr.categories.anomaly, callback_data: 'cat:anomaly' },
        { text: (is('mix') ? '✅ ' : '') + tr.categories.mix, callback_data: 'cat:mix' }
      ],
      [{ text: '✅ Получить квесты на сегодня', callback_data: 'cmd:get_today' }],
      [{ text: '🔁 /quest', callback_data: 'cmd:quest' }, { text: '📜 /history', callback_data: 'cmd:history' }, { text: '📈 /stats', callback_data: 'cmd:stats' }]
    ]
  };
}

export async function onCallback(env: any, cb: any) {
  const tgId = cb.from.id;
  const user = await DB.getOrCreateUser(env, tgId);
  const data: string = cb.data || '';
  let needRefreshKb = false;

  if (data.startsWith('lang:')) {
    const lang = data.split(':')[1];
    await DB.updateUser(env, user.id, { lang });
    await answerCallbackQuery(env.BOT_TOKEN, cb.id); // без текста — безопасно
    needRefreshKb = true;

  } else if (data.startsWith('cat:')) {
    const cat = data.split(':')[1] as Cat;
    let cats = (user.selected_categories || ['mix']) as Cat[];

    if (cat === 'mix') {
      // если включили MIX — сбрасываем остальные, остаётся только mix
      if (!cats.includes('mix') || cats.length > 1) {
        cats = ['mix'];
        await DB.updateUser(env, user.id, { selected_categories: cats });
        await answerCallbackQuery(env.BOT_TOKEN, cb.id);
        needRefreshKb = true;
      } else {
        await answerCallbackQuery(env.BOT_TOKEN, cb.id);
      }
    } else {
      // ручной режим: без mix, максимум 3
      cats = cats.filter(c => c !== 'mix');

      if (!cats.includes(cat)) {
        if (cats.length >= HARD_LIMIT) {
          await answerCallbackQuery(env.BOT_TOKEN, cb.id);
          try { await answerCallbackQuery(env.BOT_TOKEN, cb.id, `Максимум ${HARD_LIMIT} категории`); } catch {}
        } else {
          cats = [...cats, cat];
          await DB.updateUser(env, user.id, { selected_categories: cats });
          await answerCallbackQuery(env.BOT_TOKEN, cb.id);
          needRefreshKb = true;
        }
      } else {
        cats = cats.filter(c => c !== cat);
        if (cats.length === 0) cats = ['mix']; // если всё сняли — вернёмся к mix
        await DB.updateUser(env, user.id, { selected_categories: cats });
        await answerCallbackQuery(env.BOT_TOKEN, cb.id);
        needRefreshKb = true;
      }
    }

  } else if (data.startsWith('cmd:')) {
    const cmd = data.split(':')[1];
    await answerCallbackQuery(env.BOT_TOKEN, cb.id);
    return { command: cmd }; // вернёмся в index.ts и там запустим нужный хендлер
  }

  if (needRefreshKb) {
    // перечитываем свежего юзера и обновляем клавиатуру
    const freshUser = await DB.getOrCreateUser(env, tgId);
    const tr = t(freshUser.lang || 'ru');
    const kb = categoriesKeyboard(tr, freshUser.selected_categories || ['mix']);

    const res = await editMessageReplyMarkup(env.BOT_TOKEN, cb.message.chat.id, cb.message.message_id, kb);
    // если Телега сказала "message is not modified" или сообщение не редактируется — шлём новое
    if (!res || (res as any).ok === false) {
      const text = `${tr.welcome}\n${tr.choose_language}\n${tr.choose_categories}`;
      await sendMessage(env.BOT_TOKEN, cb.message.chat.id, text, kb);
    }
  }

  return { ok: true };
}
