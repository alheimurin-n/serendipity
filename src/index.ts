import { onStart } from './handlers/start';
import { onQuest } from './handlers/quest';
import { onHistory } from './handlers/history';
import { onStats } from './handlers/stats';
import { onCallback } from './handlers/settings';
import { onGetToday } from './handlers/today';

export interface Env {
  BOT_TOKEN: string;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
}

export default {
  async fetch(req: Request, env: Env) {
    try {
      // Telegram webhook = POST
      if (req.method === 'POST') {
        const update = await req.json<any>();
        const msg = update.message;
        const cb = update.callback_query;

        // Текстовые команды
        if (msg) {
          const chatId = msg.chat.id as number;
          const tgId = msg.from.id as number;
          const text = (msg.text || '').trim();

          if (text.startsWith('/start')) { await onStart(env as any, chatId, tgId); return ok(); }
          if (text.startsWith('/quest')) { await onQuest(env as any, chatId, tgId); return ok(); }
          if (text.startsWith('/history')) { await onHistory(env as any, chatId, tgId); return ok(); }
          if (text.startsWith('/stats')) { await onStats(env as any, chatId); return ok(); }
          if (text.startsWith('/settings')) { await onStart(env as any, chatId, tgId); return ok(); } // повторно показать мастер

          return ok();
        }

        // Нажатия на инлайн-кнопки
        if (cb) {
          const result = await onCallback(env as any, cb);
          if (result && result.command) {
            const chatId = cb.message.chat.id as number;
            const tgId = cb.from.id as number;
            if (result.command === 'quest') await onQuest(env as any, chatId, tgId);
            if (result.command === 'history') await onHistory(env as any, chatId, tgId);
            if (result.command === 'stats') await onStats(env as any, chatId);
            if (result.command === 'get_today') await onGetToday(env as any, chatId, tgId);
          }
          return ok();
        }

        return ok();
      }

      // healthcheck
      return new Response('ok', { status: 200 });
    } catch (e: any) {
      // логируем, но возвращаем 200, чтобы Telegram не ретраил
      console.error('Worker error:', e?.stack || e);
      return ok();
    }
  },
} satisfies ExportedHandler<Env>;

function ok() {
  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'content-type': 'application/json' },
  });
}
