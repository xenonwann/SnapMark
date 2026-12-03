export const ANSWER_SHEETS_BUCKET = 'answer-sheets';

export function getSupabaseConfig() {
  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const url = rawUrl.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const configured = Boolean(url && anonKey && url.startsWith('http'));

  return {
    url,
    anonKey,
    configured
  };
}
