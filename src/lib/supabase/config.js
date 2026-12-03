export const ANSWER_SHEETS_BUCKET = 'answer-sheets';

export function getSupabaseConfig() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const configured = Boolean(url && anonKey && url.startsWith('http'));

  return {
    url,
    anonKey,
    configured
  };
}
