export const IDENTIFY_PAPER_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'found',
    'exam_board',
    'subject',
    'year',
    'term',
    'paper_code',
    'variant',
    'candidate_name',
    'confidence',
    'notes'
  ],
  properties: {
    found: {
      type: 'boolean',
      description: 'True if exam metadata (paper code or subject) could be read from the script'
    },
    exam_board: {
      type: 'string',
      description: 'Detected board e.g. CIE IGCSE, Edexcel IAL, CIE IAL, Edexcel IGCSE (O-Level), CIE O-Level'
    },
    subject: {
      type: 'string',
      description: 'Subject name e.g. Computer Science, Physics, Mathematics, Chemistry'
    },
    year: {
      type: ['integer', 'null'],
      description: '4-digit exam year if visible, e.g. 2026'
    },
    term: {
      type: 'string',
      description: 'Session/term normalized to Jan, May, or Oct (May/June -> May, Oct/Nov -> Oct)'
    },
    paper_code: {
      type: 'string',
      description: 'Official paper code e.g. 0478/21, WPH13, WMA01, WCH12'
    },
    variant: {
      type: 'string',
      description: 'Unit or paper variant e.g. P2, 21, U3, P1'
    },
    candidate_name: {
      type: 'string',
      description: 'Candidate full name if printed or written on the cover/header, else empty string'
    },
    confidence: {
      type: 'number',
      description: 'Confidence score between 0 and 1'
    },
    notes: {
      type: 'string',
      description: 'Brief note on what was read from the page'
    }
  }
};

export const GRADE_PAPER_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'candidate_name',
    'paper_code',
    'subject',
    'summary_notes',
    'questions'
  ],
  properties: {
    candidate_name: {
      type: 'string',
      description: 'Detected candidate name from script if visible, else empty string'
    },
    paper_code: { type: 'string' },
    subject: { type: 'string' },
    summary_notes: {
      type: 'string',
      description: 'Brief 1-2 sentence overall examiner summary of performance'
    },
    questions: {
      type: 'array',
      description: 'Per-question grading breakdown with Gemini native [ymin, xmin, ymax, xmax] box_2d coordinates on 0-1000 scale',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'question_number',
          'question_label',
          'page_index',
          'box_2d',
          'is_continuation',
          'continuation_pages',
          'title',
          'topic',
          'student_answer',
          'model_answer',
          'explanation',
          'awarded_marks',
          'available_marks',
          'status',
          'needs_review',
          'flag_reason'
        ],
        properties: {
          question_number: { type: 'integer' },
          question_label: {
            type: 'string',
            description: 'Question label such as 1, 5(a), 9(a)(ii), 12'
          },
          page_index: {
            type: 'integer',
            description: 'Exact 0-based page_index integer matching the PAGE_INDEX header where this answer starts or appears'
          },
          box_2d: {
            type: 'array',
            items: { type: 'integer' },
            description: 'Tight 2D bounding box [ymin, xmin, ymax, xmax] normalized to 0-1000 integers around ONLY the question label and student answer area on page_index (0=top/left, 1000=bottom/right)'
          },
          is_continuation: {
            type: 'boolean',
            description: 'True when this entry is unlabelled continuation handwriting of an essay/question started on an earlier page'
          },
          continuation_pages: {
            type: 'array',
            description: 'Additional pages within this batch where this same answer/essay continues without a new question number',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['page_index', 'box_2d'],
              properties: {
                page_index: { type: 'integer' },
                box_2d: {
                  type: 'array',
                  items: { type: 'integer' },
                  description: 'Tight 2D bounding box [ymin, xmin, ymax, xmax] normalized to 0-1000 integers covering the continued answer lines on this page'
                }
              }
            }
          },
          title: { type: 'string' },
          topic: { type: 'string' },
          student_answer: { type: 'string' },
          model_answer: { type: 'string' },
          explanation: { type: 'string' },
          awarded_marks: { type: 'integer' },
          available_marks: { type: 'integer' },
          status: { type: 'string', enum: ['correct', 'partial', 'incorrect'] },
          needs_review: {
            type: 'boolean',
            description: 'True when handwriting/crossing-out/diagram or marking confidence is uncertain'
          },
          flag_reason: {
            type: 'string',
            description: 'Short reason when needs_review is true, else empty string'
          }
        }
      }
    }
  }
};

function normalizeTerm(rawTerm) {
  const t = String(rawTerm || '').trim().toLowerCase();
  if (!t) return '';
  if (t.includes('jan') || t.includes('feb') || t.includes('mar')) return 'Jan';
  if (t.includes('may') || t.includes('jun')) return 'May';
  if (t.includes('oct') || t.includes('nov')) return 'Oct';
  return t[0].toUpperCase() + t.slice(1);
}

export function normalizeIdentifiedPaper(raw = {}, fallbackBoard = 'Edexcel IAL') {
  const paperCode = String(raw.paper_code || '').trim().toUpperCase();
  const subject = String(raw.subject || '').trim();
  const yearNum = Number(raw.year);
  const year = Number.isFinite(yearNum) && yearNum > 1990 ? String(Math.round(yearNum)) : '';
  const term = normalizeTerm(raw.term);
  const variant = String(raw.variant || '').trim().toUpperCase();
  const examBoard = String(raw.exam_board || fallbackBoard || 'Edexcel IAL').trim();
  const candidateName = String(raw.candidate_name || '').trim();
  const found = Boolean(raw.found && (paperCode || subject));

  return {
    found,
    exam_board: examBoard,
    subject,
    year,
    term,
    paper_code: paperCode,
    variant: variant || paperCode,
    candidate_name: candidateName,
    confidence: Math.max(0, Math.min(1, Number(raw.confidence) || 0)),
    notes: String(raw.notes || '').trim()
  };
}

function clamp01(val, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(1, num));
}

export function normalizeSingleBox2d(rawBox, fallbackIdx = 0) {
  if (Array.isArray(rawBox) && rawBox.length === 4) {
    const nums = rawBox.map((v) => Number(v));
    if (nums.every((n) => Number.isFinite(n))) {
      const isMilliScale = nums.some((n) => n > 1);
      const scale = isMilliScale ? 1000 : 1;
      const y1 = Math.max(0, Math.min(1, nums[0] / scale));
      const x1 = Math.max(0, Math.min(1, nums[1] / scale));
      const y2 = Math.max(0, Math.min(1, nums[2] / scale));
      const x2 = Math.max(0, Math.min(1, nums[3] / scale));

      const ymin = Math.min(y1, y2);
      const ymax = Math.max(y1, y2);
      const xmin = Math.min(x1, x2);
      const xmax = Math.max(x1, x2);

      let x = xmin;
      let y = ymin;
      let w = Math.max(0.08, xmax - xmin);
      let h = Math.max(0.05, ymax - ymin);

      if (x + w > 1) w = Math.max(0.08, 1 - x);
      if (y + h > 1) h = Math.max(0.05, 1 - y);
      if (x + w > 1) x = Math.max(0, 1 - w);
      if (y + h > 1) y = Math.max(0, 1 - h);
      return [
        Number(x.toFixed(4)),
        Number(y.toFixed(4)),
        Number(w.toFixed(4)),
        Number(h.toFixed(4))
      ];
    }
  }
  const fy = 0.1 + ((fallbackIdx % 4) * 0.2);
  return [0.06, Number(fy.toFixed(4)), 0.88, 0.18];
}

function extractNormalizedBox(q, idx) {
  if (Array.isArray(q?.box_2d) && q.box_2d.length === 4) {
    return normalizeSingleBox2d(q.box_2d, idx);
  }

  const rawCoords = [q?.bbox_x, q?.bbox_y, q?.bbox_w, q?.bbox_h].map((v) => Number(v));
  const useMilli = rawCoords.some((n) => Number.isFinite(n) && n > 1);
  const div = useMilli ? 1000 : 1;

  let x = clamp01(Number.isFinite(rawCoords[0]) ? rawCoords[0] / div : NaN, 0.06);
  let y = clamp01(Number.isFinite(rawCoords[1]) ? rawCoords[1] / div : NaN, 0.1 + ((idx % 4) * 0.2));
  let w = clamp01(Number.isFinite(rawCoords[2]) ? rawCoords[2] / div : NaN, 0.88);
  let h = clamp01(Number.isFinite(rawCoords[3]) ? rawCoords[3] / div : NaN, 0.18);

  w = Math.max(0.08, w);
  h = Math.max(0.05, h);
  if (x + w > 1) {
    x = Math.max(0, 1 - w);
    if (x + w > 1) w = 1 - x;
  }
  if (y + h > 1) {
    y = Math.max(0, 1 - h);
    if (y + h > 1) h = 1 - y;
  }
  return [
    Number(x.toFixed(4)),
    Number(y.toFixed(4)),
    Number(w.toFixed(4)),
    Number(h.toFixed(4))
  ];
}

function resolveAllowedPageIndex(rawPageIdx, maxPageIdx, allowedPageIndices, allowedSet) {
  let page = Math.max(0, Math.min(maxPageIdx, Math.round(Number(rawPageIdx) || 0)));
  if (allowedSet && !allowedSet.has(page)) {
    const localOffset = allowedPageIndices[page];
    page = Number.isInteger(localOffset) ? localOffset : allowedPageIndices[0];
  }
  return page;
}

export function normalizeGradedQuestions(
  rawQuestions = [],
  totalPages = 1,
  allowedPageIndices = null
) {
  const maxPageIdx = Math.max(0, (Number(totalPages) || 1) - 1);
  const allowedSet =
    Array.isArray(allowedPageIndices) && allowedPageIndices.length > 0
      ? new Set(allowedPageIndices)
      : null;

  return (Array.isArray(rawQuestions) ? rawQuestions : []).map((q, idx) => {
    const av = Math.max(1, Math.round(Number(q?.available_marks) || 1));
    const aw = Math.max(0, Math.min(av, Math.round(Number(q?.awarded_marks) || 0)));

    const box = extractNormalizedBox(q, idx);
    const page = resolveAllowedPageIndex(
      q?.page_index,
      maxPageIdx,
      allowedPageIndices,
      allowedSet
    );

    const extraBoxes = [];
    const seenExtraPages = new Set([page]);
    if (Array.isArray(q?.continuation_pages)) {
      for (const cp of q.continuation_pages) {
        if (!cp || cp.page_index === undefined || cp.page_index === null) continue;
        const cpPage = Math.round(Number(cp.page_index));
        if (!Number.isFinite(cpPage) || cpPage < 0 || cpPage > maxPageIdx) continue;
        if (allowedSet && !allowedSet.has(cpPage)) continue;
        if (seenExtraPages.has(cpPage)) continue;
        seenExtraPages.add(cpPage);
        extraBoxes.push({
          page: cpPage,
          box: normalizeSingleBox2d(cp.box_2d, 0)
        });
      }
    }

    const label = String(q?.question_label || q?.question_number || idx + 1).trim();
    const needsReview = Boolean(q?.needs_review);

    return {
      id: `q-${idx + 1}`,
      n: Math.max(1, Math.round(Number(q?.question_number) || idx + 1)),
      label,
      page,
      box,
      extraBoxes,
      isContinuation: Boolean(q?.is_continuation),
      aw,
      av,
      st: aw === av ? 'correct' : aw > 0 ? 'partial' : 'incorrect',
      needs_review: needsReview,
      flagWhy: needsReview
        ? String(q?.flag_reason || 'Low AI confidence — please verify').trim()
        : '',
      title: String(q?.title || `Question ${label}`).trim(),
      ans: String(q?.student_answer || 'No response detected').trim(),
      correct: String(q?.model_answer || '').trim(),
      why: String(q?.explanation || '').trim(),
      topic: String(q?.topic || 'General').trim()
    };
  });
}
