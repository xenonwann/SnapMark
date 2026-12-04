import { DEFAULT_QUALIFICATION, DEFAULT_SYLLABUS, subjectHasMs } from './examCatalog';

export const COMBINED_BOUNDARIES = {
  'Pearson Edexcel': {
    'A Level': {
      Physics: {
        levelType: 'a_level',
        structureLabel: 'AS Level + A2 Level',
        asComponents: ['U1', 'U2', 'U3'],
        a2Components: ['U4', 'U5', 'U6'],
        asMaxMarks: 210,
        a2MaxMarks: 210,
        combinedMaxMarks: 420,
        boundaries: { 'A*': 346, A: 306, B: 266, C: 226, D: 186, E: 146 }
      },
      Mathematics: {
        levelType: 'a_level',
        structureLabel: 'AS Level + A2 Level',
        asComponents: ['P1', 'P2', 'M1'],
        a2Components: ['P3', 'P4', 'S1'],
        asMaxMarks: 225,
        a2MaxMarks: 225,
        combinedMaxMarks: 450,
        boundaries: { 'A*': 378, A: 336, B: 294, C: 252, D: 210, E: 168 }
      },
      Chemistry: {
        levelType: 'a_level',
        structureLabel: 'AS Level + A2 Level',
        asComponents: ['U1', 'U2', 'U3'],
        a2Components: ['U4', 'U5', 'U6'],
        asMaxMarks: 210,
        a2MaxMarks: 210,
        combinedMaxMarks: 420,
        boundaries: { 'A*': 340, A: 298, B: 256, C: 214, D: 172, E: 132 }
      }
    },
    'O Level': {}
  },
  Cambridge: {
    'A Level': {},
    'O Level': {}
  }
};

export function gradeFromBoundaries(score, boundaries = {}) {
  const order = ['A*', 'A', 'B', 'C', 'D', 'E'];
  for (const grade of order) {
    if (typeof boundaries[grade] === 'number' && score >= boundaries[grade]) {
      return grade;
    }
  }
  return 'U';
}

export function getCombinedBoundaryConfig(
  syllabus = DEFAULT_SYLLABUS,
  qualification = DEFAULT_QUALIFICATION,
  subject = '',
  markingSchemes = []
) {
  if (!subject) return null;
  if (!subjectHasMs(markingSchemes, { syllabus, qualification, subject })) {
    return null;
  }
  const byQual = COMBINED_BOUNDARIES[syllabus]?.[qualification] || {};
  const direct = byQual[subject];
  if (direct) return direct;
  const key = Object.keys(byQual).find((k) => k.toLowerCase() === subject.toLowerCase());
  return key ? byQual[key] : null;
}

function parseMarksPair(marksStr) {
  const m = String(marksStr || '').match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (!m) return null;
  return { aw: Number(m[1]) || 0, av: Number(m[2]) || 0 };
}

export function computeSubjectCombinedOverview({
  subject = '',
  syllabus = DEFAULT_SYLLABUS,
  qualification = DEFAULT_QUALIFICATION,
  history = [],
  markingSchemes = []
}) {
  const config = getCombinedBoundaryConfig(syllabus, qualification, subject, markingSchemes);
  if (!config) return null;

  const subjectItems = (Array.isArray(history) ? history : []).filter(
    (h) => String(h?.subject || '').trim().toLowerCase() === subject.toLowerCase()
  );

  const componentList =
    config.levelType === 'a_level'
      ? [...(config.asComponents || []), ...(config.a2Components || [])]
      : [...(config.components || ['Paper 1', 'Paper 2'])];

  const componentStats = componentList.map((compName) => {
    const match = subjectItems.find((item) => {
      const label = String(item?.paperLabel || '').toUpperCase();
      const variant = String(item?.variant || '').toUpperCase();
      const target = compName.toUpperCase();
      return variant === target || label.includes(target);
    });

    if (!match) {
      return { name: compName, awarded: null, available: null, attempted: false };
    }
    const parsed = parseMarksPair(match.marks);
    const awarded = parsed ? parsed.aw : 0;
    const available = parsed ? parsed.av : 0;
    return {
      name: compName,
      awarded,
      available,
      percent: Number(match.percent) || 0,
      attempted: true
    };
  });

  const attempted = componentStats.filter((c) => c.attempted);
  const rawAwarded = attempted.reduce((acc, c) => acc + c.awarded, 0);
  const rawAvailable = attempted.reduce((acc, c) => acc + c.available, 0);
  const combinedMax = Number(config.combinedMaxMarks) || rawAvailable || 100;
  const scaledCombined =
    rawAvailable > 0 ? Math.round((rawAwarded / rawAvailable) * combinedMax) : 0;
  const combinedPercent = rawAvailable > 0 ? Math.round((rawAwarded / rawAvailable) * 100) : 0;

  let asSubtotal = null;
  let a2Subtotal = null;
  if (config.levelType === 'a_level') {
    const asSet = new Set(config.asComponents || []);
    const a2Set = new Set(config.a2Components || []);
    const asItems = componentStats.filter((c) => asSet.has(c.name) && c.attempted);
    const a2Items = componentStats.filter((c) => a2Set.has(c.name) && c.attempted);
    asSubtotal = {
      awarded: asItems.reduce((acc, c) => acc + c.awarded, 0),
      available: asItems.reduce((acc, c) => acc + c.available, 0),
      max: config.asMaxMarks
    };
    a2Subtotal = {
      awarded: a2Items.reduce((acc, c) => acc + c.awarded, 0),
      available: a2Items.reduce((acc, c) => acc + c.available, 0),
      max: config.a2MaxMarks
    };
  }

  return {
    config,
    components: componentStats,
    attemptedCount: attempted.length,
    rawAwarded,
    rawAvailable,
    scaledCombined,
    combinedMax,
    combinedPercent,
    asSubtotal,
    a2Subtotal,
    projectedGrade: attempted.length > 0 ? gradeFromBoundaries(scaledCombined, config.boundaries) : '—'
  };
}
