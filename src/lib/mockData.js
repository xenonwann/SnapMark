export const MAX_EXAM_PAGES = 30;

export const INITIAL_FOLDERS = [
  {
    id: 'f-math',
    name: 'Mathematics',
    expanded: true,
    variants: [
      { id: 'v-p1', name: 'P1' },
      { id: 'v-p2', name: 'P2' },
      { id: 'v-m1', name: 'M1' }
    ]
  },
  {
    id: 'f-phys',
    name: 'Physics',
    expanded: true,
    variants: [
      { id: 'v-u3', name: 'U3' },
      { id: 'v-u4', name: 'U4' }
    ]
  },
  {
    id: 'f-chem',
    name: 'Chemistry',
    expanded: false,
    variants: [
      { id: 'v-u2', name: 'U2' },
      { id: 'v-u4c', name: 'U4' }
    ]
  },
  {
    id: 'f-cs',
    name: 'Computer Science',
    expanded: false,
    variants: [
      { id: 'v-cs-p1', name: 'P1' },
      { id: 'v-cs-p2', name: 'P2' }
    ]
  }
];

export const RQ_BASE = [
  {
    id: 'q1',
    n: 1,
    label: '1',
    page: 0,
    box: [0.06, 0.07, 0.88, 0.22],
    aw: 3,
    av: 3,
    st: 'correct',
    needs_review: false,
    flagWhy: '',
    title: 'Gradient of the line of best fit',
    ans: '8.00 m s⁻²',
    correct: '8.00 m s⁻²',
    why: 'Correct method and answer within tolerance.',
    topic: 'Mechanics'
  },
  {
    id: 'q2',
    n: 2,
    label: '2(a)(ii)',
    page: 0,
    box: [0.06, 0.33, 0.88, 0.2],
    aw: 0,
    av: 1,
    st: 'incorrect',
    needs_review: false,
    flagWhy: '',
    title: 'Why path difference causes destructive interference',
    ans: 'Waves cancel because frequency is opposite.',
    correct: 'A path difference of λ/2 gives a phase difference of π rad.',
    why: 'Missing the λ/2 and π rad phase condition.',
    topic: 'Waves'
  },
  {
    id: 'q3',
    n: 3,
    label: '3(b)(i)',
    page: 0,
    box: [0.06, 0.57, 0.88, 0.28],
    aw: 1,
    av: 2,
    st: 'incorrect',
    needs_review: false,
    flagWhy: '',
    title: 'Terminal velocity in glycerol',
    ans: 'Stokes’ law substituted correctly.',
    correct: 'Include the upthrust term ρ·V·g in the final step.',
    why: 'Upthrust was left out in the last step.',
    topic: 'Materials'
  },
  {
    id: 'q4',
    n: 4,
    label: '4',
    page: 1,
    box: [0.06, 0.07, 0.88, 0.25],
    aw: 4,
    av: 4,
    st: 'correct',
    needs_review: false,
    flagWhy: '',
    title: 'Energy stored in a stretched wire',
    ans: '0.42 J',
    correct: '0.42 J',
    why: 'Correct use of ½Fx.',
    topic: 'Materials'
  },
  {
    id: 'q5',
    n: 5,
    label: '5',
    page: 1,
    box: [0.06, 0.37, 0.88, 0.26],
    aw: 2,
    av: 3,
    st: 'incorrect',
    needs_review: true,
    flagWhy: 'Handwriting unclear',
    title: 'Resistance of the filament lamp',
    ans: '12 Ω (last digit unclear)',
    correct: '12.5 Ω',
    why: 'Method looks right, but the final digit is hard to read.',
    topic: 'Electricity'
  },
  {
    id: 'q6',
    n: 6,
    label: '6',
    page: 1,
    box: [0.06, 0.68, 0.88, 0.22],
    aw: 1,
    av: 2,
    st: 'incorrect',
    needs_review: true,
    flagWhy: 'Answer crossed out',
    title: 'Wavelength from the diffraction pattern',
    ans: 'Two answers, one crossed out.',
    correct: '590 nm',
    why: 'Unclear which answer is final.',
    topic: 'Waves'
  }
];

export function createDemoQuestions(pageCount = 2) {
  const totalPages = Math.max(2, Math.min(MAX_EXAM_PAGES, Number(pageCount) || 2));
  return RQ_BASE.map((q, idx) => ({
    ...q,
    box: [...q.box],
    page: pageCount > 2 ? idx % totalPages : q.page
  }));
}

export const INITIAL_HISTORY = [
  {
    id: 'h1',
    paperLabel: '2026 / May / WMA01',
    subject: 'Mathematics',
    folderId: 'f-math',
    variantId: 'v-p1',
    completedDate: '14 Nov 2026',
    marks: '75/75',
    percent: 100,
    grade: 'A*',
    correct: 32,
    incorrect: 0,
    questions: []
  },
  {
    id: 'h2',
    paperLabel: '2024 / Jan / WPH13',
    subject: 'Physics',
    folderId: 'f-phys',
    variantId: 'v-u3',
    completedDate: '02 Nov 2026',
    marks: '60/60',
    percent: 100,
    grade: 'A',
    correct: 29,
    incorrect: 0,
    questions: []
  },
  {
    id: 'h3',
    paperLabel: '2023 / Oct / WCH12',
    subject: 'Chemistry',
    folderId: 'f-chem',
    variantId: 'v-u2',
    completedDate: '25 Oct 2026',
    marks: '78/80',
    percent: 98,
    grade: 'A',
    correct: 38,
    incorrect: 1,
    questions: []
  },
  {
    id: 'h4',
    paperLabel: '2025 / Oct / WMA12',
    subject: 'Mathematics',
    folderId: 'f-math',
    variantId: 'v-p2',
    completedDate: '06 Nov 2026',
    marks: '69/75',
    percent: 92,
    grade: 'A',
    correct: 29,
    incorrect: 2,
    questions: []
  },
  {
    id: 'h5',
    paperLabel: '2024 / Oct / WPH13',
    subject: 'Physics',
    folderId: 'f-phys',
    variantId: 'v-u3',
    completedDate: '18 Nov 2026',
    marks: '11/15',
    percent: 73,
    grade: 'B',
    correct: 2,
    incorrect: 4,
    questions: createDemoQuestions(2)
  },
  {
    id: 'h6',
    paperLabel: '2024 / May / WCH14',
    subject: 'Chemistry',
    folderId: 'f-chem',
    variantId: 'v-u4c',
    completedDate: '12 Nov 2026',
    marks: '85/90',
    percent: 94,
    grade: 'A*',
    correct: 41,
    incorrect: 2,
    questions: []
  }
];

export const SUBJECTS_DATA = {
  Mathematics: {
    code: 'WMA01 / WMA12',
    scores: [
      { date: 'Sep 12', pct: 74 },
      { date: 'Sep 28', pct: 79 },
      { date: 'Oct 11', pct: 83 },
      { date: 'Oct 29', pct: 88 },
      { date: 'Nov 06', pct: 92 },
      { date: 'Nov 14', pct: 100 }
    ],
    chapters: [
      { name: 'Algebra & Functions', mastery: 94 },
      { name: 'Coordinate Geometry', mastery: 88 },
      { name: 'Differentiation & Integration', mastery: 91 },
      { name: 'Trigonometric Identities', mastery: 82 }
    ]
  },
  Physics: {
    code: 'WPH13 / WPH14',
    scores: [
      { date: 'Sep 15', pct: 78 },
      { date: 'Oct 01', pct: 82 },
      { date: 'Oct 18', pct: 85 },
      { date: 'Nov 02', pct: 97 },
      { date: 'Nov 18', pct: 95 }
    ],
    chapters: [
      { name: 'Waves & Interference', mastery: 84 },
      { name: 'Fluids & Viscosity', mastery: 79 },
      { name: 'Electric Circuits', mastery: 93 },
      { name: 'Practical Skills (Unit 3)', mastery: 96 }
    ]
  },
  Chemistry: {
    code: 'WCH12 / WCH14',
    scores: [
      { date: 'Sep 20', pct: 81 },
      { date: 'Oct 05', pct: 84 },
      { date: 'Oct 25', pct: 98 },
      { date: 'Nov 12', pct: 94 }
    ],
    chapters: [
      { name: 'Energetics & Hess Cycles', mastery: 86 },
      { name: 'Redox & Electrode Potentials', mastery: 90 },
      { name: 'Transition Metal Ligands', mastery: 88 },
      { name: 'Organic Reaction Mechanisms', mastery: 92 }
    ]
  },
  'Computer Science': {
    code: '0478/21',
    scores: [
      { date: 'Sep 18', pct: 76 },
      { date: 'Oct 08', pct: 83 },
      { date: 'Oct 28', pct: 89 },
      { date: 'Nov 20', pct: 93 }
    ],
    chapters: [
      { name: 'Algorithm Design & Pseudocode', mastery: 91 },
      { name: 'Boolean Logic & Truth Tables', mastery: 95 },
      { name: 'Databases & SQL', mastery: 88 },
      { name: 'Scenario Programming (15-mark)', mastery: 84 }
    ]
  }
};

export const COMP_CHAPTERS = {
  P1: [
    { name: 'Algebra & Functions', mastery: 94 },
    { name: 'Coordinate Geometry', mastery: 88 },
    { name: 'Differentiation & Integration', mastery: 91 },
    { name: 'Trigonometric Identities', mastery: 82 }
  ],
  M1: [
    { name: 'Kinematics', mastery: 90 },
    { name: 'Forces & Newton’s Laws', mastery: 84 },
    { name: 'Moments', mastery: 77 },
    { name: 'Momentum', mastery: 86 }
  ],
  D1: [
    { name: 'Algorithms', mastery: 92 },
    { name: 'Graphs & Networks', mastery: 81 },
    { name: 'Linear Programming', mastery: 74 },
    { name: 'Critical Path Analysis', mastery: 88 }
  ],
  P2: [
    { name: 'Algorithm Design & Pseudocode', mastery: 91 },
    { name: 'Boolean Logic & Truth Tables', mastery: 95 },
    { name: 'Databases & SQL', mastery: 88 },
    { name: 'Scenario Programming (15-mark)', mastery: 84 }
  ]
};

export function getSubjectComponents(subject) {
  if (subject === 'Mathematics') return ['P1', 'M1', 'D1'];
  if (subject === 'Computer Science') return ['P1', 'P2'];
  return ['U1', 'U2', 'U3'];
}

export function getComponentProgress(subjectsData, subject, comp) {
  const d = subjectsData[subject];
  if (!d) return { scores: [], chapters: [] };
  const comps = getSubjectComponents(subject);
  const k = Math.max(0, comps.indexOf(comp));
  const scores = d.scores
    .slice(0, Math.max(3, d.scores.length - k))
    .map((p) => ({
      date: p.date,
      pct: Math.max(50, Math.min(100, p.pct - k * 3))
    }));
  const chapters =
    COMP_CHAPTERS[comp] ||
    d.chapters.map((_, i, arr) => arr[(i + k) % arr.length]);
  return { scores, chapters };
}

export const CLASS_STUDENTS = [
  {
    id: 's1',
    name: 'Kaung Sett Hein',
    avg: '96%',
    papersCompleted: 15,
    subjects: {
      Mathematics: {
        avg: '95%',
        trend: '+4.8%',
        scores: [
          { date: 'Sep 12', pct: 84 },
          { date: 'Oct 03', pct: 90 },
          { date: 'Oct 24', pct: 95 },
          { date: 'Nov 14', pct: 100 }
        ],
        chapters: [
          { name: 'Algebra & Functions', mastery: 96 },
          { name: 'Differentiation & Integration', mastery: 94 },
          { name: 'Trigonometric Identities', mastery: 91 }
        ]
      },
      Physics: {
        avg: '97%',
        trend: '+3.9%',
        scores: [
          { date: 'Sep 18', pct: 88 },
          { date: 'Oct 10', pct: 94 },
          { date: 'Nov 02', pct: 100 },
          { date: 'Nov 18', pct: 97 }
        ],
        chapters: [
          { name: 'Waves & Interference', mastery: 95 },
          { name: 'Fluids & Viscosity', mastery: 92 },
          { name: 'Electric Circuits', mastery: 98 }
        ]
      },
      Chemistry: {
        avg: '96%',
        trend: '+4.1%',
        scores: [
          { date: 'Sep 22', pct: 89 },
          { date: 'Oct 15', pct: 95 },
          { date: 'Oct 25', pct: 98 },
          { date: 'Nov 12', pct: 97 }
        ],
        chapters: [
          { name: 'Energetics & Hess Cycles', mastery: 94 },
          { name: 'Redox & Electrode Potentials', mastery: 96 },
          { name: 'Organic Reaction Mechanisms', mastery: 95 }
        ]
      }
    }
  },
  {
    id: 's2',
    name: 'Mg Soe',
    avg: '78%',
    papersCompleted: 11,
    subjects: {
      Mathematics: {
        avg: '76%',
        trend: '+2.4%',
        scores: [
          { date: 'Sep 14', pct: 68 },
          { date: 'Oct 05', pct: 74 },
          { date: 'Oct 26', pct: 78 },
          { date: 'Nov 15', pct: 82 }
        ],
        chapters: [
          { name: 'Algebra & Functions', mastery: 81 },
          { name: 'Differentiation & Integration', mastery: 74 },
          { name: 'Trigonometric Identities', mastery: 70 }
        ]
      },
      Physics: {
        avg: '80%',
        trend: '+3.1%',
        scores: [
          { date: 'Sep 19', pct: 72 },
          { date: 'Oct 11', pct: 77 },
          { date: 'Nov 03', pct: 83 },
          { date: 'Nov 19', pct: 85 }
        ],
        chapters: [
          { name: 'Waves & Interference', mastery: 78 },
          { name: 'Fluids & Viscosity', mastery: 75 },
          { name: 'Electric Circuits', mastery: 84 }
        ]
      },
      Chemistry: {
        avg: '77%',
        trend: '+1.9%',
        scores: [
          { date: 'Sep 24', pct: 71 },
          { date: 'Oct 16', pct: 76 },
          { date: 'Nov 08', pct: 80 }
        ],
        chapters: [
          { name: 'Energetics & Hess Cycles', mastery: 76 },
          { name: 'Redox & Electrode Potentials', mastery: 79 },
          { name: 'Organic Reaction Mechanisms', mastery: 74 }
        ]
      }
    }
  },
  {
    id: 's3',
    name: 'Htet Myat',
    avg: '88%',
    papersCompleted: 13,
    subjects: {
      Mathematics: {
        avg: '89%',
        trend: '+3.5%',
        scores: [
          { date: 'Sep 13', pct: 80 },
          { date: 'Oct 04', pct: 86 },
          { date: 'Oct 25', pct: 91 },
          { date: 'Nov 14', pct: 93 }
        ],
        chapters: [
          { name: 'Algebra & Functions', mastery: 91 },
          { name: 'Differentiation & Integration', mastery: 88 },
          { name: 'Trigonometric Identities', mastery: 85 }
        ]
      },
      Physics: {
        avg: '87%',
        trend: '+2.8%',
        scores: [
          { date: 'Sep 20', pct: 79 },
          { date: 'Oct 12', pct: 85 },
          { date: 'Nov 04', pct: 89 },
          { date: 'Nov 20', pct: 91 }
        ],
        chapters: [
          { name: 'Waves & Interference', mastery: 86 },
          { name: 'Fluids & Viscosity', mastery: 83 },
          { name: 'Electric Circuits', mastery: 90 }
        ]
      },
      Chemistry: {
        avg: '88%',
        trend: '+3.2%',
        scores: [
          { date: 'Sep 25', pct: 81 },
          { date: 'Oct 18', pct: 87 },
          { date: 'Nov 10', pct: 92 }
        ],
        chapters: [
          { name: 'Energetics & Hess Cycles', mastery: 87 },
          { name: 'Redox & Electrode Potentials', mastery: 89 },
          { name: 'Organic Reaction Mechanisms', mastery: 88 }
        ]
      }
    }
  },
  {
    id: 's4',
    name: 'Lin Thant',
    avg: '75%',
    papersCompleted: 10,
    subjects: {
      Mathematics: {
        avg: '74%',
        trend: '+1.8%',
        scores: [
          { date: 'Sep 15', pct: 69 },
          { date: 'Oct 07', pct: 72 },
          { date: 'Oct 28', pct: 76 },
          { date: 'Nov 16', pct: 78 }
        ],
        chapters: [
          { name: 'Algebra & Functions', mastery: 78 },
          { name: 'Differentiation & Integration', mastery: 71 },
          { name: 'Trigonometric Identities', mastery: 69 }
        ]
      },
      Physics: {
        avg: '76%',
        trend: '+2.2%',
        scores: [
          { date: 'Sep 21', pct: 70 },
          { date: 'Oct 14', pct: 74 },
          { date: 'Nov 05', pct: 79 },
          { date: 'Nov 21', pct: 81 }
        ],
        chapters: [
          { name: 'Waves & Interference', mastery: 74 },
          { name: 'Fluids & Viscosity', mastery: 72 },
          { name: 'Electric Circuits', mastery: 80 }
        ]
      },
      Chemistry: {
        avg: '75%',
        trend: '+1.5%',
        scores: [
          { date: 'Sep 26', pct: 71 },
          { date: 'Oct 19', pct: 75 },
          { date: 'Nov 11', pct: 78 }
        ],
        chapters: [
          { name: 'Energetics & Hess Cycles', mastery: 73 },
          { name: 'Redox & Electrode Potentials', mastery: 77 },
          { name: 'Organic Reaction Mechanisms', mastery: 74 }
        ]
      }
    }
  },
  {
    id: 's5',
    name: 'Wan',
    avg: '89%',
    papersCompleted: 14,
    subjects: {
      Mathematics: {
        avg: '90%',
        trend: '+3.7%',
        scores: [
          { date: 'Sep 12', pct: 82 },
          { date: 'Oct 02', pct: 87 },
          { date: 'Oct 23', pct: 92 },
          { date: 'Nov 13', pct: 95 }
        ],
        chapters: [
          { name: 'Algebra & Functions', mastery: 92 },
          { name: 'Differentiation & Integration', mastery: 89 },
          { name: 'Trigonometric Identities', mastery: 87 }
        ]
      },
      Physics: {
        avg: '88%',
        trend: '+3.0%',
        scores: [
          { date: 'Sep 17', pct: 81 },
          { date: 'Oct 09', pct: 86 },
          { date: 'Nov 01', pct: 90 },
          { date: 'Nov 17', pct: 92 }
        ],
        chapters: [
          { name: 'Waves & Interference', mastery: 87 },
          { name: 'Fluids & Viscosity', mastery: 85 },
          { name: 'Electric Circuits', mastery: 91 }
        ]
      },
      Chemistry: {
        avg: '89%',
        trend: '+3.4%',
        scores: [
          { date: 'Sep 23', pct: 83 },
          { date: 'Oct 15', pct: 88 },
          { date: 'Nov 09', pct: 93 }
        ],
        chapters: [
          { name: 'Energetics & Hess Cycles', mastery: 88 },
          { name: 'Redox & Electrode Potentials', mastery: 90 },
          { name: 'Organic Reaction Mechanisms', mastery: 89 }
        ]
      }
    }
  }
];

export const COMBO_OPTIONS = {
  subject: ['Physics', 'Mathematics', 'Chemistry', 'Computer Science', 'Further Pure Maths', 'Biology'],
  year: ['2026', '2025', '2024', '2023', '2022'],
  term: ['Jan', 'May', 'Oct'],
  paper: ['U1', 'U2', 'U3', 'P1', 'P2', 'WMA01', 'WPH13', 'WCH12', '0478/21']
};

export const EXAM_BOARDS = [
  { value: 'Edexcel IAL', label: 'Edexcel International A-Level (IAL)' },
  { value: 'CIE IAL', label: 'Cambridge International A-Level (CIE IAL)' },
  { value: 'CIE IGCSE', label: 'Cambridge IGCSE (CIE)' },
  { value: 'Edexcel IGCSE (O-Level)', label: 'Edexcel IGCSE (O-Level)' },
  { value: 'CIE O-Level', label: 'Cambridge O-Level' }
];

export function createDemoPaperFile() {
  const demoB64 =
    '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAH/AP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAT8Af//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQIBAT8Af//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQMBAT8Af//Z';
  const bytes = Uint8Array.from(atob(demoB64), (c) => c.charCodeAt(0));
  return new File([bytes], 'WPH13_2024_Oct_Demo.jpg', { type: 'image/jpeg' });
}
