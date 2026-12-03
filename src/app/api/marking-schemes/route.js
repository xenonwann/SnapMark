import { NextResponse } from 'next/server';
import {
  PREVERIFIED_SCHEMES,
  mapDbRowToScheme,
  normalizeParsedScheme,
  validateMarkingScheme
} from '@/lib/markingScheme';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  const { configured } = getSupabaseConfig();
  if (!configured) {
    return NextResponse.json({
      ok: true,
      schemes: PREVERIFIED_SCHEMES,
      source: 'defaults'
    });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('marking_schemes')
      .select(
        'id, owner_id, exam_board, subject, year, term, paper_code, variant, total_marks, is_verified, scheme_json, created_at'
      )
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({
        ok: true,
        schemes: PREVERIFIED_SCHEMES,
        source: 'defaults',
        warning: error.message
      });
    }

    const dbSchemes = (data || []).map(mapDbRowToScheme);
    const seen = new Set(
      dbSchemes.map((s) => `${s.paper_code}::${s.year || ''}::${s.term || ''}`.toUpperCase())
    );
    const merged = [
      ...dbSchemes,
      ...PREVERIFIED_SCHEMES.filter(
        (s) => !seen.has(`${s.paper_code}::${s.year || ''}::${s.term || ''}`.toUpperCase())
      )
    ];

    return NextResponse.json({
      ok: true,
      schemes: merged,
      source: 'supabase+defaults'
    });
  } catch (err) {
    return NextResponse.json({
      ok: true,
      schemes: PREVERIFIED_SCHEMES,
      source: 'defaults',
      warning: err?.message
    });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const normalized = normalizeParsedScheme(body?.scheme || {}, {
      is_verified: true,
      source_type: 'custom_parsed'
    });
    const validation = validateMarkingScheme(normalized);

    if (!validation.valid) {
      return NextResponse.json(
        { ok: false, error: validation.errors.join(' ') },
        { status: 400 }
      );
    }

    normalized.total_marks = validation.totalMarks;
    normalized.is_verified = true;

    const { configured } = getSupabaseConfig();
    if (configured) {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        const { data, error } = await supabase
          .from('marking_schemes')
          .insert({
            owner_id: user.id,
            exam_board: normalized.exam_board,
            subject: normalized.subject,
            year: normalized.year,
            term: normalized.term || null,
            paper_code: normalized.paper_code,
            variant: normalized.variant || null,
            total_marks: normalized.total_marks,
            is_verified: true,
            scheme_json: normalized
          })
          .select(
            'id, owner_id, exam_board, subject, year, term, paper_code, variant, total_marks, is_verified, scheme_json, created_at'
          )
          .single();

        if (!error && data) {
          return NextResponse.json({
            ok: true,
            persisted: 'supabase',
            scheme: mapDbRowToScheme(data)
          });
        }
      }
    }

    return NextResponse.json({
      ok: true,
      persisted: 'local',
      scheme: {
        ...normalized,
        id: normalized.id || `ms-local-${Date.now()}`
      }
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to save verified marking scheme.' },
      { status: 500 }
    );
  }
}
