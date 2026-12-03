import { NextResponse } from 'next/server';
import { computeChapterMastery } from '@/lib/progress';
import { summarizeQuestions } from '@/lib/regression';
import { ANSWER_SHEETS_BUCKET, getSupabaseConfig } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(val) {
  return typeof val === 'string' && UUID_REGEX.test(val);
}

function mapDbQuestion(row) {
  return {
    id: row.id,
    n: Number(row.question_number) || 1,
    label: row.question_label || String(row.question_number || 1),
    page: Number(row.page_index) || 0,
    box: [
      Number(row.bbox_x) || 0.06,
      Number(row.bbox_y) || 0.07,
      Number(row.bbox_w) || 0.88,
      Number(row.bbox_h) || 0.22
    ],
    aw: Number(row.awarded_marks) || 0,
    av: Number(row.available_marks) || 1,
    st: row.status || 'incorrect',
    needs_review: Boolean(row.needs_review),
    flagWhy: row.flag_reason || '',
    title: row.title || `Question ${row.question_label || row.question_number || 1}`,
    ans: row.student_answer || '',
    correct: row.model_answer || '',
    why: row.explanation || '',
    topic: row.topic || 'General'
  };
}

export async function GET() {
  const { configured } = getSupabaseConfig();
  if (!configured) {
    return NextResponse.json({
      ok: true,
      source: 'local',
      submissions: [],
      snapshots: []
    });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({
        ok: true,
        source: 'local',
        submissions: [],
        snapshots: []
      });
    }

    const { data: subRows, error: subErr } = await supabase
      .from('submissions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (subErr) throw subErr;
    if (!subRows || subRows.length === 0) {
      return NextResponse.json({
        ok: true,
        source: 'supabase',
        submissions: [],
        snapshots: []
      });
    }

    const subIds = subRows.map((s) => s.id);

    const [qRes, pRes, snapRes] = await Promise.all([
      supabase
        .from('question_results')
        .select('*')
        .in('submission_id', subIds)
        .order('question_number', { ascending: true }),
      supabase
        .from('submission_pages')
        .select('*')
        .in('submission_id', subIds)
        .order('page_index', { ascending: true }),
      supabase
        .from('progress_snapshots')
        .select('*')
        .eq('user_id', user.id)
        .order('recorded_at', { ascending: true })
    ]);

    if (qRes.error) throw qRes.error;
    if (pRes.error) throw pRes.error;

    const questionsBySub = new Map();
    (qRes.data || []).forEach((row) => {
      const list = questionsBySub.get(row.submission_id) || [];
      list.push(mapDbQuestion(row));
      questionsBySub.set(row.submission_id, list);
    });

    const pagesBySub = new Map();
    for (const row of pRes.data || []) {
      let signedUrl = null;
      if (row.storage_path) {
        const { data: urlData } = await supabase.storage
          .from(ANSWER_SHEETS_BUCKET)
          .createSignedUrl(row.storage_path, 3600);
        signedUrl = urlData?.signedUrl || null;
      }
      const list = pagesBySub.get(row.submission_id) || [];
      list.push({
        id: row.id,
        name: row.file_name,
        mimeType: row.mime_type,
        isImage: Boolean(row.mime_type?.startsWith('image/')),
        previewUrl: signedUrl,
        storagePath: row.storage_path
      });
      pagesBySub.set(row.submission_id, list);
    }

    const submissions = subRows.map((row) => {
      const dt = row.created_at ? new Date(row.created_at) : new Date();
      const completedDate = Number.isNaN(dt.getTime())
        ? 'Recent'
        : dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      return {
        id: row.id,
        paperLabel: row.paper_label,
        subject: row.subject,
        folderId: row.subject_folder_id || '',
        variantId: row.paper_folder_id || '',
        completedDate,
        createdAt: row.created_at,
        marks: `${Number(row.awarded_marks) || 0}/${Number(row.available_marks) || 0}`,
        percent: Math.round(Number(row.percentage) || 0),
        grade: row.grade || 'U',
        correct: Number(row.correct_count) || 0,
        incorrect: Number(row.incorrect_count) || 0,
        status: row.status || 'final',
        totalPages: Number(row.page_count) || 1,
        candidateName: row.candidate_name || '',
        questions: questionsBySub.get(row.id) || [],
        pages: pagesBySub.get(row.id) || [],
        persisted: 'supabase'
      };
    });

    return NextResponse.json({
      ok: true,
      source: 'supabase',
      submissions,
      snapshots: snapRes.data || []
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to load submissions.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const submission = body?.submission || {};
    const questions = Array.isArray(body?.questions) ? body.questions : [];
    const pages = Array.isArray(body?.pages) ? body.pages : [];

    const summary = summarizeQuestions(questions);
    const chapterMastery = computeChapterMastery(questions);
    const nowIso = new Date().toISOString();

    const snapshot = {
      subject: String(submission.subject || 'Physics').trim(),
      variant: String(submission.variant || 'General').trim(),
      percentage: summary.percent,
      chapter_mastery: chapterMastery,
      recorded_at: nowIso
    };

    const { configured } = getSupabaseConfig();
    if (configured) {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        const subInsert = {
          user_id: user.id,
          subject_folder_id: isUuid(submission.subjectFolderId) ? submission.subjectFolderId : null,
          paper_folder_id: isUuid(submission.paperFolderId) ? submission.paperFolderId : null,
          marking_scheme_id: isUuid(submission.markingSchemeId) ? submission.markingSchemeId : null,
          exam_board: String(submission.examBoard || 'Edexcel IAL'),
          subject: snapshot.subject,
          year: Number(submission.year) || null,
          term: submission.term || null,
          paper_code: String(submission.paperCode || submission.variant || 'PAPER'),
          paper_label: String(submission.paperLabel || submission.paperCode || 'Paper'),
          candidate_name: submission.candidateName || null,
          status: summary.flaggedCount > 0 ? 'provisional' : 'final',
          page_count: Math.max(1, Math.min(30, Number(submission.pageCount) || pages.length || 1)),
          awarded_marks: summary.awarded,
          available_marks: summary.available,
          percentage: summary.percent,
          grade: summary.grade,
          correct_count: summary.correctCount,
          incorrect_count: summary.incorrectCount,
          flagged_count: summary.flaggedCount
        };

        if (isUuid(submission.id)) {
          subInsert.id = submission.id;
        }

        const { data: insertedSub, error: subErr } = await supabase
          .from('submissions')
          .insert(subInsert)
          .select('*')
          .single();

        if (!subErr && insertedSub) {
          const validPages = pages
            .filter((p) => p?.storagePath)
            .slice(0, 30)
            .map((p, idx) => ({
              submission_id: insertedSub.id,
              user_id: user.id,
              page_index: Number.isFinite(Number(p.pageIndex)) ? Number(p.pageIndex) : idx,
              storage_path: p.storagePath,
              file_name: String(p.fileName || `page-${idx + 1}.jpg`),
              mime_type: String(p.mimeType || 'image/jpeg'),
              source: String(p.source || 'upload')
            }));

          if (validPages.length > 0) {
            await supabase.from('submission_pages').insert(validPages);
          }

          let mappedQuestions = questions;
          if (questions.length > 0) {
            const qRows = questions.map((q, idx) => ({
              submission_id: insertedSub.id,
              user_id: user.id,
              question_number: Number(q.n) || idx + 1,
              question_label: String(q.label || q.n || idx + 1),
              page_index: Number(q.page) || 0,
              bbox_x: Number(q.box?.[0]) || 0.06,
              bbox_y: Number(q.box?.[1]) || 0.07,
              bbox_w: Number(q.box?.[2]) || 0.88,
              bbox_h: Number(q.box?.[3]) || 0.22,
              title: String(q.title || `Question ${idx + 1}`),
              topic: String(q.topic || snapshot.subject),
              student_answer: String(q.ans || ''),
              model_answer: String(q.correct || ''),
              explanation: String(q.why || ''),
              awarded_marks: Number(q.aw) || 0,
              available_marks: Math.max(1, Number(q.av) || 1),
              status: q.st || 'incorrect',
              needs_review: Boolean(q.needs_review),
              flag_reason: q.flagWhy || null
            }));

            const { data: insertedQs, error: qErr } = await supabase
              .from('question_results')
              .insert(qRows)
              .select('*');

            if (!qErr && Array.isArray(insertedQs)) {
              mappedQuestions = insertedQs.map(mapDbQuestion);
            }
          }

          const { data: insertedSnap } = await supabase
            .from('progress_snapshots')
            .insert({
              user_id: user.id,
              submission_id: insertedSub.id,
              subject: snapshot.subject,
              variant: snapshot.variant,
              percentage: snapshot.percentage,
              chapter_mastery: snapshot.chapter_mastery,
              recorded_at: nowIso
            })
            .select('*')
            .single();

          return NextResponse.json({
            ok: true,
            persisted: 'supabase',
            submissionId: insertedSub.id,
            questions: mappedQuestions,
            summary,
            snapshot: insertedSnap || { ...snapshot, submission_id: insertedSub.id }
          });
        }
      }
    }

    const localId = submission?.id || `h-${Date.now()}`;
    return NextResponse.json({
      ok: true,
      persisted: 'local',
      submissionId: localId,
      questions,
      summary,
      snapshot: { ...snapshot, submission_id: localId }
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to save submission.' },
      { status: 500 }
    );
  }
}
