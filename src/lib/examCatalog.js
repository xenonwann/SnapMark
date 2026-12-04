export const DEFAULT_SYLLABUS = 'Pearson Edexcel';
export const DEFAULT_QUALIFICATION = 'O Level';

export const SYLLABUSES = ['Pearson Edexcel', 'Cambridge'];

export const QUALIFICATIONS_BY_SYLLABUS = {
  'Pearson Edexcel': ['O Level', 'A Level'],
  Cambridge: ['O Level', 'A Level']
};

export const EXAM_YEARS = ['2026', '2025', '2024', '2023', '2022', '2021'];
export const EXAM_SESSIONS = ['Jan', 'May/June', 'Oct/Nov'];

function naturalSort(a, b) {
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

export const EXAM_CATALOG = {
  'Pearson Edexcel': {
    'O Level': {
      Accounting: ['Paper 1', 'Paper 2'],
      'Additional Mathematics': ['Paper 1', 'Paper 2'],
      Biology: ['Paper 1', 'Paper 2'],
      Business: ['Paper 1', 'Paper 2'],
      Chemistry: ['Paper 1', 'Paper 2'],
      'Computer Science': ['Paper 1', 'Paper 2'],
      Economics: ['Paper 1', 'Paper 2'],
      English: ['Paper 1', 'Paper 2'],
      'Further Pure Mathematics': ['Paper 1', 'Paper 2'],
      Mathematics: ['Paper 1', 'Paper 2'],
      Physics: ['Paper 1', 'Paper 2']
    },
    'A Level': {
      Accounting: ['U1', 'U2'],
      Biology: ['U1', 'U2', 'U3', 'U4', 'U5', 'U6'],
      Business: ['U1', 'U2', 'U3', 'U4'],
      Chemistry: ['U1', 'U2', 'U3', 'U4', 'U5', 'U6'],
      'Computer Science': ['U1', 'U2'],
      Economics: ['U1', 'U2', 'U3', 'U4'],
      English: ['U1', 'U2', 'U3', 'U4'],
      'Further Pure Mathematics': ['F1', 'F2', 'F3'],
      Mathematics: ['D1', 'M1', 'M2', 'P1', 'P2', 'P3', 'P4', 'S1', 'S2'],
      Physics: ['U1', 'U2', 'U3', 'U4', 'U5', 'U6']
    }
  },
  Cambridge: {
    'O Level': {
      Accounting: ['Paper 1', 'Paper 2'],
      'Additional Mathematics': ['Paper 1', 'Paper 2'],
      Biology: ['Paper 1', 'Paper 2', 'Paper 3', 'Paper 4'],
      'Business Studies': ['Paper 1', 'Paper 2'],
      Chemistry: ['Paper 1', 'Paper 2', 'Paper 3', 'Paper 4'],
      'Computer Science': ['Paper 1', 'Paper 2'],
      Economics: ['Paper 1', 'Paper 2'],
      English: ['Paper 1', 'Paper 2'],
      Mathematics: ['Paper 1', 'Paper 2'],
      Physics: ['Paper 1', 'Paper 2', 'Paper 3', 'Paper 4']
    },
    'A Level': {
      Accounting: ['P1', 'P2', 'P3', 'P4'],
      Biology: ['P1', 'P2', 'P3', 'P4', 'P5'],
      Business: ['P1', 'P2', 'P3', 'P4'],
      Chemistry: ['P1', 'P2', 'P3', 'P4', 'P5'],
      'Computer Science': ['P1', 'P2', 'P3', 'P4'],
      Economics: ['P1', 'P2', 'P3', 'P4'],
      English: ['P1', 'P2', 'P3', 'P4'],
      'Further Mathematics': ['P1', 'P2', 'P3', 'P4'],
      Mathematics: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'],
      Physics: ['P1', 'P2', 'P3', 'P4', 'P5']
    }
  }
};

export function normalizeSessionTerm(term) {
  const raw = String(term || '').trim().toLowerCase();
  if (!raw) return '';
  if (raw.startsWith('jan')) return 'Jan';
  if (raw.startsWith('may') || raw.startsWith('jun')) return 'May';
  if (raw.startsWith('oct') || raw.startsWith('nov')) return 'Oct';
  return String(term).trim();
}

export function formatBoardFromSelection(
  syllabus = DEFAULT_SYLLABUS,
  qualification = DEFAULT_QUALIFICATION
) {
  if (syllabus === 'Cambridge') {
    return qualification === 'A Level' ? 'CIE IAL' : 'CIE O-Level';
  }
  return qualification === 'A Level' ? 'Edexcel IAL' : 'Edexcel IGCSE (O-Level)';
}

export function parseBoardToSelection(board = '') {
  const raw = String(board || '').trim().toLowerCase();
  if (!raw) {
    return { syllabus: DEFAULT_SYLLABUS, qualification: DEFAULT_QUALIFICATION };
  }
  if (raw.includes('cie') || raw.includes('cambridge')) {
    if (raw.includes('ial') || raw.includes('a level') || raw.includes('a-level')) {
      return { syllabus: 'Cambridge', qualification: 'A Level' };
    }
    return { syllabus: 'Cambridge', qualification: 'O Level' };
  }
  if (raw.includes('ial') || raw.includes('a level') || raw.includes('a-level')) {
    return { syllabus: 'Pearson Edexcel', qualification: 'A Level' };
  }
  return { syllabus: 'Pearson Edexcel', qualification: 'O Level' };
}

export function getSubjectsFor(
  syllabus = DEFAULT_SYLLABUS,
  qualification = DEFAULT_QUALIFICATION
) {
  const map =
    EXAM_CATALOG[syllabus]?.[qualification] ||
    EXAM_CATALOG[DEFAULT_SYLLABUS][DEFAULT_QUALIFICATION];
  return Object.keys(map).sort(naturalSort);
}

export function getPapersFor(
  syllabus = DEFAULT_SYLLABUS,
  qualification = DEFAULT_QUALIFICATION,
  subject = ''
) {
  const qualMap = EXAM_CATALOG[syllabus]?.[qualification] || {};
  const direct = qualMap[subject];
  if (Array.isArray(direct) && direct.length > 0) {
    return [...direct].sort(naturalSort);
  }
  const needle = String(subject || '').trim().toLowerCase();
  const matchedKey = Object.keys(qualMap).find((k) => k.toLowerCase() === needle);
  if (matchedKey) {
    return [...qualMap[matchedKey]].sort(naturalSort);
  }
  return qualification === 'O Level' ? ['Paper 1', 'Paper 2'] : ['P1', 'P2'];
}

export function getAllCatalogSubjects(
  syllabus = DEFAULT_SYLLABUS,
  qualification = DEFAULT_QUALIFICATION
) {
  const merged = new Set(getSubjectsFor(syllabus, qualification));
  Object.values(EXAM_CATALOG).forEach((qualObj) => {
    Object.values(qualObj).forEach((subjObj) => {
      Object.keys(subjObj).forEach((subj) => merged.add(subj));
    });
  });
  return Array.from(merged).sort(naturalSort);
}

export function isCatalogSubject(subjectName = '') {
  const needle = String(subjectName || '').trim().toLowerCase();
  if (!needle) return false;
  return getAllCatalogSubjects().some((s) => s.toLowerCase() === needle);
}

export function getPapersForFolderSubject(
  subject,
  syllabus = DEFAULT_SYLLABUS,
  qualification = DEFAULT_QUALIFICATION
) {
  const qualMap = EXAM_CATALOG[syllabus]?.[qualification];
  if (qualMap && qualMap[subject]) {
    return [...qualMap[subject]].sort(naturalSort);
  }
  const merged = new Set();
  const needle = String(subject || '').trim().toLowerCase();
  Object.values(EXAM_CATALOG).forEach((qualObj) => {
    Object.values(qualObj).forEach((subjObj) => {
      Object.entries(subjObj).forEach(([subj, papers]) => {
        if (subj.toLowerCase() === needle) {
          papers.forEach((p) => merged.add(p));
        }
      });
    });
  });
  if (merged.size === 0) {
    return ['D1', 'M1', 'P1', 'P2', 'Paper 1', 'Paper 2', 'S1', 'U1', 'U2', 'U3', 'U4'].sort(
      naturalSort
    );
  }
  return Array.from(merged).sort(naturalSort);
}

function paperTokensMatch(scheme, paper) {
  const target = String(paper || '').trim().toLowerCase();
  if (!target) return false;
  const variant = String(scheme?.variant || '').trim().toLowerCase();
  const code = String(scheme?.paper_code || '').trim().toLowerCase();
  const compactTarget = target.replace(/paper\s*/i, 'p').replace(/\s+/g, '');
  const compactVariant = variant.replace(/paper\s*/i, 'p').replace(/\s+/g, '');
  const compactCode = code.replace(/\s+/g, '');

  if (variant === target || code === target || compactVariant === compactTarget) {
    return true;
  }
  if (target.startsWith('paper ')) {
    const num = target.replace('paper ', '').trim();
    if (
      variant === `p${num}` ||
      variant === `paper ${num}` ||
      code.endsWith(`/${num}`) ||
      code.endsWith(`/${num}1`)
    ) {
      return true;
    }
    return false;
  }
  if (/^p\d$/i.test(target)) {
    const num = target.slice(1);
    if (
      code.endsWith(`/${num}`) ||
      code.endsWith(`/${num}1`) ||
      code.endsWith(`0${num}`) ||
      code.endsWith(`1${num}`)
    ) {
      return true;
    }
  }
  if (/^u\d$/i.test(target)) {
    const num = target.slice(1);
    if (code.endsWith(`1${num}`) || code.endsWith(`0${num}`)) {
      return true;
    }
  }
  return compactCode.includes(compactTarget);
}

function subjectTokensMatch(scheme, subject) {
  const sSubj = String(scheme?.subject || '').trim().toLowerCase();
  const target = String(subject || '').trim().toLowerCase();
  if (!sSubj || !target) return false;
  if (sSubj === target) return true;
  if (target === 'english' && sSubj.includes('english')) return true;
  if (target === 'business' && sSubj.includes('business')) return true;
  if (target === 'business studies' && sSubj.includes('business')) return true;
  return false;
}

function boardCompatible(scheme, syllabus) {
  const sb = String(scheme?.exam_board || '').trim().toLowerCase();
  if (!sb || !syllabus) return true;
  if (syllabus === 'Cambridge') return sb.includes('cie') || sb.includes('cambridge');
  if (syllabus === 'Pearson Edexcel') return sb.includes('edexcel') || sb.includes('pearson');
  return true;
}

function qualificationCompatible(scheme, qualification) {
  const sb = String(scheme?.exam_board || '').trim().toLowerCase();
  if (!sb || !qualification) return true;
  if (qualification === 'O Level') {
    // Only match schemes explicitly tagged for O-Level (not IAL/IGCSE/A-Level)
    return sb.includes('o-level') || sb.includes('o level');
  }
  if (qualification === 'A Level') {
    return sb.includes('ial') || sb.includes('a-level') || sb.includes('a level');
  }
  return true;
}

export function findMatchingSchemeForSelection(
  schemes = [],
  { syllabus = DEFAULT_SYLLABUS, qualification = DEFAULT_QUALIFICATION, year = '', term = '', subject = '', paper = '' } = {}
) {
  if (!Array.isArray(schemes) || schemes.length === 0) return null;
  const normTerm = normalizeSessionTerm(term);

  let best = null;
  let bestScore = 0;

  for (const s of schemes) {
    if (!subjectTokensMatch(s, subject)) continue;
    if (!qualificationCompatible(s, qualification)) continue;
    if (paper && !paperTokensMatch(s, paper)) continue;

    let score = 20;
    if (boardCompatible(s, syllabus)) score += 10;
    if (year && String(s.year || '') === String(year)) score += 6;
    if (normTerm && normalizeSessionTerm(s.term) === normTerm) score += 4;
    if (s.source_type !== 'preverified') score += 1;

    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }

  return best;
}

export function subjectHasMs(
  schemes = [],
  { syllabus = DEFAULT_SYLLABUS, qualification = DEFAULT_QUALIFICATION, subject = '' } = {}
) {
  return schemes.some(
    (s) =>
      subjectTokensMatch(s, subject) &&
      boardCompatible(s, syllabus) &&
      qualificationCompatible(s, qualification)
  );
}

export function paperHasMs(
  schemes = [],
  { syllabus = DEFAULT_SYLLABUS, qualification = DEFAULT_QUALIFICATION, subject = '', paper = '' } = {}
) {
  return schemes.some(
    (s) =>
      subjectTokensMatch(s, subject) &&
      boardCompatible(s, syllabus) &&
      qualificationCompatible(s, qualification) &&
      paperTokensMatch(s, paper)
  );
}
