import { NextResponse } from 'next/server';
import { computeChapterMastery } from '@/lib/progress';
import { summarizeQuestions } from '@/lib/regression';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(val) {
  return typeof val === 'string' && UUID_REGEX.test(val);
}

export async function POST(request, context) {
  try {
    const { id: submissionId } = await context.params;
    const body = await request.json();
    const { questionId, questionNumber, verdict } = body || {};

    if (verdict !== 'correct' && verdict !== 'incorrect') {
      return NextResponse.json(
        { ok: false, error: 'Verdict must be "correct" or "incorrect".' },
        { status: 400 }
      );
    }

    const { configured } = getSupabaseConfig();
    if (!configured || !isUuid(submissionId)) {
      return NextResponse.json({
        ok: true,
        persisted: 'local',
        submissionId,
        verdict
      });
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({
        ok: true,
        persisted: 'local',
        submissionId,
        verdict
      });
    }

    let query = supabase
      .from('question_results')
      .select('id, available_marks')
      .eq('submission_id', submissionId)
      .eq('user_id', user.id);

    if (isUuid(questionId)) {
      query = query.eq('id', questionId);
    } else if (Number.isFinite(Number(questionNumber))) {
      query = query.eq('question_number', Number(questionNumber));
    } else {
      return NextResponse.json(
        { ok: false, error: 'Missing question identifier.' },
        { status: 400 }
      );
    }

    const { data: targetRow, error: findErr } = await query.maybeSingle();
    if (findErr) throw findErr;
    if (!targetRow) {
      return NextResponse.json(
        { ok: false, error: 'Question result not found.' },
        { status: 404 }
      );
    }

    const newAwarded = verdict === 'correct' ? Number(targetRow.available_marks) || 1 : 0;
    const { error: updQErr } = await supabase
      .from('question_results')
      .update({
        needs_review: false,
        reviewed_verdict: verdict,
        reviewed_at: new Date().toISOString(),
        status: verdict,
        awarded_marks: newAwarded
      })
      .eq('id', targetRow.id)
      .eq('user_id', user.id);

    if (updQErr) throw updQErr;

    const { data: allRows, error: listErr } = await supabase
      .from('question_results')
      .select('awarded_marks, available_marks, needs_review, topic')
      .eq('submission_id', submissionId)
      .eq('user_id', user.id);

    if (listErr) throw listErr;

    const mapped = (allRows || []).map((r) => ({
      aw: Number(r.awarded_marks) || 0,
      av: Number(r.available_marks) || 1,
      needs_review: Boolean(r.needs_review),
      topic: r.topic || 'General'
    }));

    const summary = summarizeQuestions(mapped);
    const chapterMastery = computeChapterMastery(mapped);

    await supabase
      .from('submissions')
      .update({
        awarded_marks: summary.awarded,
        available_marks: summary.available,
        percentage: summary.percent,
        grade: summary.grade,
        correct_count: summary.correctCount,
        incorrect_count: summary.incorrectCount,
        flagged_count: summary.flaggedCount,
        status: summary.flaggedCount > 0 ? 'provisional' : 'final'
      })
      .eq('id', submissionId)
      .eq('user_id', user.id);

    await supabase
      .from('progress_snapshots')
      .update({
        percentage: summary.percent,
        chapter_mastery: chapterMastery
      })
      .eq('submission_id', submissionId)
      .eq('user_id', user.id);

    return NextResponse.json({
      ok: true,
      persisted: 'supabase',
      submissionId,
      summary,
      chapterMastery
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to resolve flagged question.' },
      { status: 500 }
    );
  }
}
