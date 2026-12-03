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
const PAGES_PER_BATCH = 4;
const MAX_BATCH_CONCURRENCY = 4;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_TOTAL_BYTES = 35 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp'
]);

function buildOverlappingBatches(preparedPages) {
  const batches = [];
  for (let i = 0; i < preparedPages.length; i += PAGES_PER_BATCH) {
    batches.push({
      ownedEntries: preparedPages.slice(i, i + PAGES_PER_BATCH),
      contextEntry: i > 0 ? preparedPages[i - 1] : null
    });
  }
  return batches;
}

function isEmptyStudentAnswer(ans) {
  const norm = String(ans || '').trim().toLowerCase();
  return (
    !norm ||
    norm === 'none' ||
    norm === 'n/a' ||
    norm === 'blank' ||
    norm === 'no response' ||
    norm === 'no response detected' ||
    norm === 'unanswered' ||
    norm === 'not answered'
  );
}

function normalizeLabelKey(label) {
  return String(label || '')
    .trim()
    .toLowerCase()
    .replace(/^q/i, '');
}

function scoreCandidateRichness(q) {
  const hasRealAns = !isEmptyStudentAnswer(q.ans);
  return (
    (hasRealAns ? 10000 : 0) +
    (Number(q.aw) || 0) * 100 +
    Math.min(500, String(q.ans || '').length) +
    Math.min(300, String(q.why || '').length)
  );
}

function mergeExtraBoxes(parent, additions = []) {
  const existing = Array.isArray(parent.extraBoxes) ? [...parent.extraBoxes] : [];
  const seenPages = new Set([parent.page, ...existing.map((e) => e.page)]);

  for (const item of additions) {
    if (!item || !Number.isInteger(item.page) || seenPages.has(item.page)) continue;
    seenPages.add(item.page);
    existing.push({ page: item.page, box: item.box });
  }

  return existing.sort((a, b) => a.page - b.page);
}

function mergeBatchQuestions(rawQuestions) {
  const sorted = [...rawQuestions].sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page;
    if (Math.abs(a.box[1] - b.box[1]) > 0.04) return a.box[1] - b.box[1];
    return a.n - b.n;
  });

  const merged = [];
  const byLabel = new Map();

  for (const rawQ of sorted) {
    const q = {
      ...rawQ,
      extraBoxes: Array.isArray(rawQ.extraBoxes) ? [...rawQ.extraBoxes] : [],
      _crossBatchMerged: false
    };
    const key = normalizeLabelKey(q.label || q.n);
    const looksGenericCont =
      !key || key === 'continued' || key === 'cont' || key.includes('cont');

    if (q.isContinuation) {
      let parent = !looksGenericCont ? byLabel.get(key) : null;
      if (!parent) {
        for (let i = merged.length - 1; i >= 0; i -= 1) {
          if (merged[i].page < q.page) {
            parent = merged[i];
            break;
          }
        }
      }

      if (parent) {
        if (!isEmptyStudentAnswer(q.ans)) {
          parent.ans = isEmptyStudentAnswer(parent.ans)
            ? q.ans
            : `${parent.ans}\n[Cont. p.${q.page + 1}] ${q.ans}`;
        }
        parent.extraBoxes = mergeExtraBoxes(parent, [
          { page: q.page, box: q.box },
          ...q.extraBoxes
        ]);
        parent._crossBatchMerged = true;
        continue;
      }
    }

    const existing = !looksGenericCont && key ? byLabel.get(key) : null;
    if (!existing) {
      merged.push(q);
      if (key && !looksGenericCont) {
        byLabel.set(key, q);
      }
      continue;
    }

    const existingBetter = scoreCandidateRichness(existing) >= scoreCandidateRichness(q);
    const winner = existingBetter ? existing : q;
    const loser = existingBetter ? q : existing;

    const extras = [...(loser.extraBoxes || [])];
    if (loser.page !== winner.page && !isEmptyStudentAnswer(loser.ans)) {
      extras.push({ page: loser.page, box: loser.box });
      if (!isEmptyStudentAnswer(winner.ans) && loser.page > winner.page) {
        winner.ans = `${winner.ans}\n[Cont. p.${loser.page + 1}] ${loser.ans}`;
        winner._crossBatchMerged = true;
      }
    }
    winner.extraBoxes = mergeExtraBoxes(winner, extras);

    if (!existingBetter) {
      const idx = merged.indexOf(existing);
      if (idx >= 0) merged[idx] = winner;
      if (key) byLabel.set(key, winner);
    }
  }

  return merged
    .sort((a, b) => {
      if (a.page !== b.page) return a.page - b.page;
      if (Math.abs(a.box[1] - b.box[1]) > 0.04) return a.box[1] - b.box[1];
      return a.n - b.n;
    })
    .map((q, idx) => ({
      ...q,
      isContinuation: false,
      id: `q-${idx + 1}`
    }));
}

function finalizeQuestionsForClient(questions) {
  return questions.map(({ _crossBatchMerged, ...rest }) => rest);
}

async function runWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;

  async function runNext() {
    while (nextIdx < items.length) {
      const curIdx = nextIdx;
      nextIdx += 1;
      results[curIdx] = await worker(items[curIdx], curIdx);
    }
  }

  const slots = Math.min(concurrency, Math.max(1, items.length));
  await Promise.all(Array.from({ length: slots }, () => runNext()));
  return results;
}

async function gradePageBatch({
  batch,
  totalPages,
  isSinglePdf,
  metadata,
  schemeContext,
  isChunked
}) {
  const { ownedEntries, contextEntry } = batch;
  const inputParts = [];
  const ownedIndices = ownedEntries.map((entry) => entry.pageIndex);

  if (contextEntry) {
    inputParts.push({
      type: 'text',
      text: `=== PREVIOUS PAGE CONTEXT ONLY (PAGE_INDEX=${contextEntry.pageIndex}, Page ${contextEntry.pageIndex + 1}) — DO NOT re-grade standalone questions that finished on this page; ONLY use it to see if an essay or long answer continues unlabelled onto PAGE_INDEX=${ownedEntries[0].pageIndex} ===`
    });
    inputParts.push(
      contextEntry.mimeType === 'application/pdf'
        ? { type: 'document', data: contextEntry.base64Data, mime_type: 'application/pdf' }
        : { type: 'image', data: contextEntry.base64Data, mime_type: contextEntry.mimeType }
    );
  }

  for (const entry of ownedEntries) {
    const { pageIndex, name, mimeType, base64Data } = entry;
    inputParts.push({
      type: 'text',
      text: `=== PAGE_INDEX=${pageIndex} (Page ${pageIndex + 1} of ${totalPages}, file: ${name}) ===`
    });
    inputParts.push(
      mimeType === 'application/pdf'
        ? { type: 'document', data: base64Data, mime_type: 'application/pdf' }
        : { type: 'image', data: base64Data, mime_type: mimeType }
    );
  }

  const scopeInstruction = isChunked
    ? `ONLY grade content appearing on the owned pages (valid page_index values: ${ownedIndices.join(', ')}). Never output entries for the PREVIOUS PAGE CONTEXT ONLY page.`
    : 'Inspect every uploaded page carefully. Skip blank cover/instruction pages that have no questions, except to read candidate_name if visible on page 1.';

  const gradingInstructions = [
    'You are SnapMark, an expert CIE & Edexcel past-paper examiner with precision visual localization.',
    `Paper Metadata: board="${metadata.examBoard || 'Edexcel IAL'}", subject="${metadata.subject || ''}", year="${metadata.year || ''}", term="${metadata.term || ''}", paper_code="${metadata.paperCode || ''}", candidate_hint="${metadata.candidateName || ''}".`,
    '',
    schemeContext,
    '',
    'INSTRUCTIONS FOR GRADING & EXACT VISUAL LOCALIZATION:',
    `1. ${scopeInstruction}`,
    isSinglePdf
      ? '   (For a multi-page PDF document, page_index is the 0-based page number inside the PDF where the student answer appears.)'
      : '   (For each owned page image above, page_index MUST equal the exact integer in its === PAGE_INDEX=N === label.)',
    '2. Grade EVERY question/sub-question answered on these pages (award whole integer marks only, positively, applying follow-through where appropriate).',
    '3. ESSAY & MULTI-PAGE CONTINUATION RULES (VERY IMPORTANT FOR ENGLISH / EFL / LONG-ANSWER PAPERS):',
    '   - NEVER skip a page containing handwritten or typed essay/paragraph writing simply because no question number is printed on that page.',
    '   - If a student response/essay starts on one page in this batch and continues onto subsequent pages in this batch, evaluate the COMPLETE multi-page essay holistically as ONE question entry at its starting page_index, and list all subsequent pages + their [ymin, xmin, ymax, xmax] bounding boxes inside `continuation_pages` (with `is_continuation: false`).',
    contextEntry
      ? `   - If PAGE_INDEX=${ownedEntries[0].pageIndex} opens with unlabelled continuation paragraphs extending an essay/answer from the PREVIOUS PAGE CONTEXT ONLY page (PAGE_INDEX=${contextEntry.pageIndex}), emit an entry for PAGE_INDEX=${ownedEntries[0].pageIndex} with \`is_continuation: true\`, the parent question's exact \`question_label\` (e.g. "1" or "Question 2"), \`continuation_pages: []\`, and tight \`box_2d\` covering the continued writing on PAGE_INDEX=${ownedEntries[0].pageIndex}.`
      : '   - Set `is_continuation: false` unless this entry is an unlabelled continuation from an earlier page not graded in this batch.',
    '4. For each question/sub-question, output:',
    '   - question_number (sequential integer), question_label (exact e.g. "1", "5(a)", "9(a)(ii)", "12")',
    '   - page_index (exact 0-based integer from PAGE_INDEX)',
    '   - box_2d: [ymin, xmin, ymax, xmax] normalized to 0-1000 integers ON THAT SPECIFIC PAGE IMAGE ONLY (0=top/left edge, 1000=bottom/right edge).',
    '     CRITICAL box_2d RULES:',
    '     * Measure coordinates visually on that page from top=0 to bottom=1000 and left=0 to right=1000.',
    '     * Tightly enclose ONLY that question/sub-question prompt label and the student handwritten/worked answer lines.',
    '     * NEVER place boxes on the copyright/barcode footer at the bottom unless the student wrote there.',
    '     * Distinct questions on the same page MUST have distinct, non-overlapping vertical [ymin, ymax] regions.',
    '   - is_continuation (boolean) and continuation_pages (array of { page_index, box_2d })',
    '   - student_answer (concise transcription of what the student wrote)',
    '   - model_answer (concise official marking scheme answer)',
    '   - explanation (clear, encouraging examiner feedback referencing marking points earned/missed)',
    '   - awarded_marks and available_marks (integers)',
    '   - status: "correct" if awarded_marks == available_marks, "partial" if 0 < awarded_marks < available_marks, else "incorrect"',
    '5. LOW-CONFIDENCE FLAGGING: Set needs_review: true and provide a short flag_reason whenever handwriting/crossed-out working/diagram is unclear or marks are borderline.'
  ].join('\n');

  inputParts.push({ type: 'text', text: gradingInstructions });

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
    totalPages
  );
  const effectiveTotalPages = isSinglePdf ? Math.max(2, maxObservedPage) : totalPages;

  const questions = normalizeGradedQuestions(
    rawQuestions,
    effectiveTotalPages,
    isSinglePdf ? null : ownedIndices
  );

  return {
    model,
    ownedCount: ownedEntries.length,
    candidateName: String(raw.candidate_name || '').trim(),
    paperCode: String(raw.paper_code || '').trim(),
    subject: String(raw.subject || '').trim(),
    summaryNotes: String(raw.summary_notes || '').trim(),
    totalPages: effectiveTotalPages,
    questions
  };
}

async function reconcileCrossBatchEssays({
  mergedQuestions,
  preparedPages,
  totalPages,
  metadata,
  schemeContext
}) {
  const candidates = mergedQuestions.filter((q) => q._crossBatchMerged);
  if (candidates.length === 0) {
    return mergedQuestions;
  }

  const updatedById = new Map();

  await runWithConcurrency(candidates, MAX_BATCH_CONCURRENCY, async (q) => {
    try {
      const spanPageNums = Array.from(
        new Set([q.page, ...(q.extraBoxes || []).map((eb) => eb.page)])
      )
        .filter((p) => Number.isInteger(p) && preparedPages[p])
        .sort((a, b) => a - b)
        .slice(0, 6);

      if (spanPageNums.length < 2) return;

      const inputParts = [];
      for (const pIdx of spanPageNums) {
        const entry = preparedPages[pIdx];
        inputParts.push({
          type: 'text',
          text: `=== PAGE_INDEX=${entry.pageIndex} (Page ${entry.pageIndex + 1} of ${totalPages}) ===`
        });
        inputParts.push(
          entry.mimeType === 'application/pdf'
            ? { type: 'document', data: entry.base64Data, mime_type: 'application/pdf' }
            : { type: 'image', data: entry.base64Data, mime_type: entry.mimeType }
        );
      }

      inputParts.push({
        type: 'text',
        text: [
          `This student response for Question Q${q.label || q.n} ("${q.title}") spans across pages ${spanPageNums.map((p) => p + 1).join(', ')}.`,
          `Paper Metadata: board="${metadata.examBoard || 'Edexcel IAL'}", subject="${metadata.subject || ''}", paper_code="${metadata.paperCode || ''}".`,
          schemeContext,
          '',
          'Evaluate the ENTIRE multi-page answer holistically from start to finish as ONE single question entry.',
          `Return exactly ONE question in \`questions\` with \`question_number: ${q.n}\`, \`question_label: "${q.label}"\`, \`page_index: ${q.page}\`, \`is_continuation: false\`, complete holistic \`awarded_marks\`, \`available_marks\`, \`student_answer\`, \`model_answer\`, \`explanation\`, \`needs_review\`, \`flag_reason\`, tight \`box_2d\` on PAGE_INDEX=${q.page}, and \`continuation_pages\` for the remaining pages.`
        ].join('\n')
      });

      const { interaction } = await createInteractionWithFallback({
        input: inputParts,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: GRADE_PAPER_JSON_SCHEMA
        },
        store: false
      });

      const raw = extractJsonFromInteraction(interaction);
      const normalized = normalizeGradedQuestions(
        Array.isArray(raw.questions) ? raw.questions.slice(0, 1) : [],
        totalPages,
        spanPageNums
      );

      if (normalized[0]) {
        const next = normalized[0];
        const combinedExtras = mergeExtraBoxes(
          { page: q.page, extraBoxes: q.extraBoxes },
          next.extraBoxes
        );
        updatedById.set(q.id, {
          ...q,
          aw: next.aw,
          av: next.av,
          st: next.st,
          ans: next.ans || q.ans,
          correct: next.correct || q.correct,
          why: next.why || q.why,
          needs_review: next.needs_review,
          flagWhy: next.flagWhy,
          extraBoxes: combinedExtras
        });
      }
    } catch {
      // Non-blocking: keep batch-merged essay if holistic pass fails.
    }
  });

  return mergedQuestions.map((q) => updatedById.get(q.id) || q);
}

function buildPayload({ batchResults, questions, pageFilesLength, metadata }) {
  const summary = summarizeQuestions(questions);
  const firstNonEmpty = (selector) =>
    batchResults.map(selector).find((v) => typeof v === 'string' && v.trim()) || '';

  const effectiveTotalPages = Math.max(
    pageFilesLength,
    ...batchResults.map((r) => r.totalPages || 0)
  );

  return {
    ok: true,
    model: batchResults.find((r) => r?.model)?.model || '',
    candidateName:
      firstNonEmpty((r) => r.candidateName) || String(metadata.candidateName || '').trim(),
    paperCode: firstNonEmpty((r) => r.paperCode) || String(metadata.paperCode || '').trim(),
    subject: firstNonEmpty((r) => r.subject) || String(metadata.subject || '').trim(),
    summaryNotes:
      batchResults
        .map((r) => r.summaryNotes)
        .filter(Boolean)
        .slice(0, 2)
        .join(' ') || '',
    totalPages: effectiveTotalPages,
    questions,
    summary
  };
}

export async function POST(request) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        { ok: false, error: 'GEMINI_API_KEY is not configured on the server.' },
        { status: 500 }
      );
    }

    const wantsStream = new URL(request.url).searchParams.get('stream') === '1';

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

    const preparedPages = await Promise.all(
      pageFiles.map(async (f, idx) => {
        const mimeType =
          f.type || (f.name?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
        const base64Data = Buffer.from(await f.arrayBuffer()).toString('base64');
        return {
          pageIndex: idx,
          name: f.name,
          mimeType,
          base64Data
        };
      })
    );

    const schemeContext = markingScheme
      ? `OFFICIAL VERIFIED MARKING SCHEME JSON (grade strictly against this):\n${JSON.stringify(markingScheme)}`
      : 'No explicit marking scheme JSON was provided; grade accurately using official syllabus standards for the stated exam board and paper.';

    const isSinglePdf =
      pageFiles.length === 1 &&
      (pageFiles[0].type === 'application/pdf' ||
        pageFiles[0].name?.toLowerCase().endsWith('.pdf'));

    const batches =
      isSinglePdf || preparedPages.length <= PAGES_PER_BATCH
        ? [{ ownedEntries: preparedPages, contextEntry: null }]
        : buildOverlappingBatches(preparedPages);

    if (!wantsStream) {
      const batchResults = await runWithConcurrency(
        batches,
        MAX_BATCH_CONCURRENCY,
        (batch) =>
          gradePageBatch({
            batch,
            totalPages: pageFiles.length,
            isSinglePdf,
            metadata,
            schemeContext,
            isChunked: batches.length > 1
          })
      );

      let merged = mergeBatchQuestions(batchResults.flatMap((r) => r.questions));
      merged = await reconcileCrossBatchEssays({
        mergedQuestions: merged,
        preparedPages,
        totalPages: pageFiles.length,
        metadata,
        schemeContext
      });

      const finalQuestions = finalizeQuestionsForClient(merged);
      return NextResponse.json(
        buildPayload({
          batchResults,
          questions: finalQuestions,
          pageFilesLength: pageFiles.length,
          metadata
        })
      );
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const emit = (obj) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
        };

        try {
          const completedResults = [];
          let completedPages = 0;

          const batchResults = await runWithConcurrency(
            batches,
            MAX_BATCH_CONCURRENCY,
            async (batch) => {
              const res = await gradePageBatch({
                batch,
                totalPages: pageFiles.length,
                isSinglePdf,
                metadata,
                schemeContext,
                isChunked: batches.length > 1
              });

              completedResults.push(res);
              completedPages = Math.min(pageFiles.length, completedPages + res.ownedCount);

              const partialMerged = finalizeQuestionsForClient(
                mergeBatchQuestions(completedResults.flatMap((r) => r.questions))
              );
              const partialPayload = buildPayload({
                batchResults: completedResults,
                questions: partialMerged,
                pageFilesLength: pageFiles.length,
                metadata
              });

              emit({
                type: 'progress',
                completedBatches: completedResults.length,
                totalBatches: batches.length,
                completedPages,
                ...partialPayload
              });

              return res;
            }
          );

          let merged = mergeBatchQuestions(batchResults.flatMap((r) => r.questions));
          if (merged.some((q) => q._crossBatchMerged)) {
            emit({
              type: 'status',
              message: 'Combining multi-page essay answers across pages...'
            });
            merged = await reconcileCrossBatchEssays({
              mergedQuestions: merged,
              preparedPages,
              totalPages: pageFiles.length,
              metadata,
              schemeContext
            });
          }

          const finalQuestions = finalizeQuestionsForClient(merged);
          const finalPayload = buildPayload({
            batchResults,
            questions: finalQuestions,
            pageFilesLength: pageFiles.length,
            metadata
          });

          emit({
            type: 'done',
            ...finalPayload
          });
          controller.close();
        } catch (err) {
          emit({
            type: 'error',
            ok: false,
            error: err?.message || 'Failed to grade submission.'
          });
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform'
      }
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to grade submission.' },
      { status: 500 }
    );
  }
}
