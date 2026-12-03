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
      description: 'Per-question grading breakdown with normalized [0,1] bounding boxes',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'question_number',
          'question_label',
          'page_index',
          'bbox_x',
          'bbox_y',
          'bbox_w',
          'bbox_h',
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
            description: '0-based page index where the student answer appears'
          },
          bbox_x: { type: 'number', description: 'Normalized left coordinate in [0, 1]' },
          bbox_y: { type: 'number', description: 'Normalized top coordinate in [0, 1]' },
          bbox_w: { type: 'number', description: 'Normalized width in [0, 1]' },
          bbox_h: { type: 'number', description: 'Normalized height in [0, 1]' },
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

export function normalizeGradedQuestions(rawQuestions = [], totalPages = 1) {
  const maxPageIdx = Math.max(0, (Number(totalPages) || 1) - 1);

  return (Array.isArray(rawQuestions) ? rawQuestions : []).map((q, idx) => {
    const av = Math.max(1, Math.round(Number(q?.available_marks) || 1));
    const aw = Math.max(0, Math.min(av, Math.round(Number(q?.awarded_marks) || 0)));

    let x = clamp01(q?.bbox_x, 0.06);
    let y = clamp01(q?.bbox_y, 0.1 + ((idx % 4) * 0.2));
    let w = clamp01(q?.bbox_w, 0.88);
    let h = clamp01(q?.bbox_h, 0.18);

    w = Math.max(0.08, w);
    h = Math.max(0.06, h);
    if (x + w > 1) {
      x = Math.max(0, 1 - w);
      if (x + w > 1) w = 1 - x;
    }
    if (y + h > 1) {
      y = Math.max(0, 1 - h);
      if (y + h > 1) h = 1 - y;
    }

    const pageRaw = Math.round(Number(q?.page_index) || 0);
    const page = Math.max(0, Math.min(maxPageIdx, pageRaw));
    const label = String(q?.question_label || q?.question_number || idx + 1).trim();
    const needsReview = Boolean(q?.needs_review);

    return {
      id: `q-${idx + 1}`,
      n: Math.max(1, Math.round(Number(q?.question_number) || idx + 1)),
      label,
      page,
      box: [
        Number(x.toFixed(4)),
        Number(y.toFixed(4)),
        Number(w.toFixed(4)),
        Number(h.toFixed(4))
      ],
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
