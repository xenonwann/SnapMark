import { NextResponse } from 'next/server';
import {
  createInteractionWithFallback,
  extractJsonFromInteraction,
  isGeminiConfigured
} from '@/lib/gemini/client';
import {
  GRADE_PAPER_JSON_SCHEMA,
  normalizeGradedQuestions
} from '@/lib/gradingSchema';
import { summarizeQuestions } from '@/lib/regression';

export const runtime = 'nodejs';
export const maxDuration = 120;

const MAX_PAGES = 30;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_TOTAL_BYTES = 35 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp'
]);

export async function POST(request) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        { ok: false, error: 'GEMINI_API_KEY is not configured on the server.' },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const pageFiles = formData
      .getAll('pages')
      .filter((f) => f && typeof f.arrayBuffer === 'function');

    if (pageFiles.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'No exam pages were uploaded for grading.' },
        { status: 400 }
      );
    }

    if (pageFiles.length > MAX_PAGES) {
      return NextResponse.json(
        { ok: false, error: `Maximum ${MAX_PAGES} pages allowed per submission.` },
        { status: 400 }
      );
    }

    let totalBytes = 0;
    for (const f of pageFiles) {
      const mimeType = f.type || (f.name?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : '');
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        return NextResponse.json(
          { ok: false, error: `Unsupported page format for ${f.name}: ${mimeType || 'unknown'}` },
          { status: 400 }
        );
      }
      if (f.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { ok: false, error: `${f.name} exceeds the 15 MB per-file limit.` },
          { status: 400 }
        );
      }
      totalBytes += f.size;
    }

    if (totalBytes > MAX_TOTAL_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Combined submission size exceeds 35 MB.' },
        { status: 400 }
      );
    }

    let markingScheme = null;
    const rawMs = formData.get('markingScheme');
    if (typeof rawMs === 'string' && rawMs.trim()) {
      try {
        markingScheme = JSON.parse(rawMs);
      } catch {
        markingScheme = null;
      }
    }

    let metadata = {};
    const rawMeta = formData.get('metadata');
    if (typeof rawMeta === 'string' && rawMeta.trim()) {
      try {
        metadata = JSON.parse(rawMeta);
      } catch {
        metadata = {};
      }
    }

    const inputParts = [];
    for (let i = 0; i < pageFiles.length; i += 1) {
      const f = pageFiles[i];
      const mimeType = f.type || (f.name?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
      const base64Data = Buffer.from(await f.arrayBuffer()).toString('base64');

      inputParts.push({
        type: 'text',
        text: `--- UPLOADED FILE INDEX ${i} (filename: ${f.name}, mime: ${mimeType}) ---`
      });
      inputParts.push(
        mimeType === 'application/pdf'
          ? { type: 'document', data: base64Data, mime_type: 'application/pdf' }
          : { type: 'image', data: base64Data, mime_type: mimeType }
      );
    }

    const schemeContext = markingScheme
      ? `OFFICIAL VERIFIED MARKING SCHEME JSON (grade strictly against this):\n${JSON.stringify(markingScheme)}`
      : 'No explicit marking scheme JSON was provided; grade accurately using official syllabus standards for the stated exam board and paper.';

    const gradingInstructions = [
      'You are SnapMark, an expert CIE & Edexcel past-paper examiner.',
      `Paper Metadata: board="${metadata.examBoard || 'Edexcel IAL'}", subject="${metadata.subject || ''}", year="${metadata.year || ''}", term="${metadata.term || ''}", paper_code="${metadata.paperCode || ''}", candidate_hint="${metadata.candidateName || ''}".`,
      '',
      schemeContext,
      '',
      'INSTRUCTIONS FOR GRADING & ANNOTATIONS:',
      '1. Inspect every uploaded page/document carefully (note: if a single multi-page PDF is provided, page_index is the 0-based page number inside the PDF where the student wrote that answer; if multiple page images are provided, page_index matches the 0-based UPLOADED FILE INDEX).',
      '2. Grade EVERY question/sub-question present in the student script (award whole integer marks only, positively, applying follow-through where appropriate).',
      '3. For each question/sub-question, output:',
      '   - question_number (1-based sequence), question_label (exact e.g. "1", "5(a)", "9(a)(ii)", "12")',
      '   - page_index (0-based integer)',
      '   - bbox_x, bbox_y, bbox_w, bbox_h: normalized [0, 1] bounding box tightly enclosing the student response area on that page (0,0 is top-left; 1,1 is bottom-right)',
      '   - student_answer (concise transcription of what the student wrote)',
      '   - model_answer (concise official marking scheme answer)',
      '   - explanation (clear, encouraging examiner feedback referencing marking points earned/missed)',
      '   - awarded_marks and available_marks (integers)',
      '   - status: "correct" if awarded_marks == available_marks, "partial" if 0 < awarded_marks < available_marks, else "incorrect"',
      '4. LOW-CONFIDENCE FLAGGING: Set needs_review: true and provide a short flag_reason (e.g. "Handwriting unclear", "Crossed-out working ambiguous", "Diagram/flowchart hard to verify") whenever you are uncertain about reading the student response or deciding a borderline mark.',
      '5. Skip blank cover/instruction pages that have no questions, except to read candidate_name if printed/written on page 1.'
    ].join('\n');

    inputParts.push({ type: 'text', text: gradingInstructions });

    const isSinglePdf =
      pageFiles.length === 1 &&
      (pageFiles[0].type === 'application/pdf' ||
        pageFiles[0].name?.toLowerCase().endsWith('.pdf'));

    const { interaction, model } = await createInteractionWithFallback({
      input: inputParts,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: GRADE_PAPER_JSON_SCHEMA
      },
      store: false
    });

    const raw = extractJsonFromInteraction(interaction);
    const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
    const maxObservedPage = rawQuestions.reduce(
      (max, q) => Math.max(max, (Number(q?.page_index) || 0) + 1),
      pageFiles.length
    );
    const effectiveTotalPages = isSinglePdf ? Math.max(2, maxObservedPage) : pageFiles.length;

    const questions = normalizeGradedQuestions(rawQuestions, effectiveTotalPages);
    const summary = summarizeQuestions(questions);

    return NextResponse.json({
      ok: true,
      model,
      candidateName: String(raw.candidate_name || metadata.candidateName || '').trim(),
      paperCode: String(raw.paper_code || metadata.paperCode || '').trim(),
      subject: String(raw.subject || metadata.subject || '').trim(),
      summaryNotes: String(raw.summary_notes || '').trim(),
      totalPages: effectiveTotalPages,
      questions,
      summary
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to grade submission.' },
      { status: 500 }
    );
  }
}
