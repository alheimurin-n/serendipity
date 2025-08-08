export async function sendMessage(token: string, chatId: number, text: string, replyMarkup?: any) {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const body = { chat_id: chatId, text, parse_mode: 'HTML', reply_markup: replyMarkup };
  const res = await fetch(url, { method: 'POST', headers: { 'content-type':'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Telegram sendMessage failed: ${res.status}`);
  return res.json();
}

export function kbInline(buttons: {text:string; data:string}[][]) {
  return { inline_keyboard: buttons.map(row => row.map(b => ({ text: b.text, callback_data: b.data }))) };
}

export async function answerCallbackQuery(token: string, callbackQueryId: string, text?: string, showAlert = false) {
  const url = `https://api.telegram.org/bot${token}/answerCallbackQuery`;
  const body: any = { callback_query_id: callbackQueryId };
  if (text && text.trim()) {
    body.text = text;
    body.show_alert = showAlert;
  }
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) {
    const errTxt = await res.text().catch(() => '');
    console.error('answerCallbackQuery fail', res.status, errTxt);
    return { ok: false, status: res.status };
  }
  return res.json();
}

export async function editMessageReplyMarkup(token: string, chatId: number, messageId: number, replyMarkup: any) {
  const url = `https://api.telegram.org/bot${token}/editMessageReplyMarkup`;
  const body = { chat_id: chatId, message_id: messageId, reply_markup: replyMarkup };
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) {
    // Часто приходит 400 "Bad Request: message is not modified" — игнорируем
    const txt = await res.text().catch(() => '');
    console.warn('editMessageReplyMarkup warn', res.status, txt);
    return { ok: false, status: res.status, text: txt };
  }
  return res.json();
}

