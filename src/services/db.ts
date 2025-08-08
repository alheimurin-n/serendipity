export interface Env { SUPABASE_URL: string; SUPABASE_ANON_KEY: string }

async function sbFetch(env: Env, path: string, init: RequestInit = {}) {
  const url = `${env.SUPABASE_URL}/rest/v1/${path}`;
  const headers = {
    apikey: env.SUPABASE_ANON_KEY,
    Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation'
  };
  init.headers = { ...(init.headers||{}), ...headers };
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`Supabase ${path} ${res.status}`);
  return res.json<any>();
}

export const DB = {
  getOrCreateUser: async (env: Env, tg_id: number) => {
    const found = await sbFetch(env, `users?tg_id=eq.${tg_id}`);
    if (found.length) return found[0];
    const created = await sbFetch(env, `users`, { method:'POST', body: JSON.stringify({ tg_id }) });
    return created[0];
  },
  updateUser: (env: Env, id: number, patch: any) => sbFetch(env, `users?id=eq.${id}`, { method:'PATCH', body: JSON.stringify(patch) }),
  insertHistory: (env: Env, user_id: number, quest_id: number) => sbFetch(env, `user_history`, { method:'POST', body: JSON.stringify({ user_id, quest_id }) }),
  lastHistory: (env: Env, user_id: number, limit=5) => sbFetch(env, `user_history?user_id=eq.${user_id}&order=ts.desc&limit=${limit}`)
};