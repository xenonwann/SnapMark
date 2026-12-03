import { NextResponse } from 'next/server';
import { ANSWER_SHEETS_BUCKET, getSupabaseConfig } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  const { configured } = getSupabaseConfig();
  if (!configured) {
    return NextResponse.json({
      configured: false,
      connected: false,
      hasUser: false,
      bucket: ANSWER_SHEETS_BUCKET
    });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error
    } = await supabase.auth.getUser();

    if (error && error.message !== 'Auth session missing!') {
      return NextResponse.json({
        configured: true,
        connected: true,
        hasUser: false,
        bucket: ANSWER_SHEETS_BUCKET,
        error: error.message
      });
    }

    return NextResponse.json({
      configured: true,
      connected: true,
      hasUser: Boolean(user),
      bucket: ANSWER_SHEETS_BUCKET
    });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        connected: false,
        hasUser: false,
        bucket: ANSWER_SHEETS_BUCKET,
        error: err?.message || 'Supabase health check failed.'
      },
      { status: 500 }
    );
  }
}
