import { sendMessage } from '../telegram';
export async function onStats(env:any, chatId:number){
  await sendMessage(env.BOT_TOKEN, chatId, 'Статы скоро будут красивее: уровни, очки, стрик, скрытые навыки.');
}