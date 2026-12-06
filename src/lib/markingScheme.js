export const MARKING_SCHEME_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'exam_board',
    'subject',
    'year',
    'term',
    'paper_code',
    'variant',
    'total_marks',
    'questions'
  ],
  properties: {
    exam_board: { type: 'string', description: 'Exam board, e.g. Edexcel IAL, CIE IAL, Edexcel IGCSE (O-Level), CIE O-Level' },
    subject: { type: 'string', description: 'Subject name, e.g. Physics, Mathematics, Chemistry' },
    year: { type: ['integer', 'null'], description: 'Exam year, e.g. 2024' },
    term: { type: 'string', description: 'Exam session/term, e.g. Jan, May, Oct' },
    paper_code: { type: 'string', description: 'Official paper code, e.g. WPH13, WMA01, WCH12' },
    variant: { type: 'string', description: 'Unit or variant code, e.g. U3, P1, 21' },
    total_marks: { type: 'integer', description: 'Total maximum marks across all questions' },
    questions: {
      type: 'array',
      description: 'Ordered list of questions and sub-questions in the marking scheme',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'question_number',
          'question_label',
          'title',
          'topic',
          'max_marks',
          'model_answer',
          'marking_points',
          'examiner_notes'
        ],
        properties: {
          question_number: { type: 'integer' },
          question_label: { type: 'string', description: 'Question identifier such as 1, 2(a)(ii), 3(b)(i)' },
          title: { type: 'string', description: 'Short descriptive question title' },
          topic: { type: 'string', description: 'Syllabus topic or chapter name' },
          max_marks: { type: 'integer' },
          model_answer: { type: 'string', description: 'Complete expected answer or final expression' },
          marking_points: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['code', 'description', 'marks'],
              properties: {
                code: { type: 'string', description: 'Mark code such as M1, A1, B1, C1' },
                description: { type: 'string' },
                marks: { type: 'integer' }
              }
            }
          },
          examiner_notes: { type: 'string', description: 'Accept/reject rules or examiner guidance' }
        }
      }
    }
  }
};

export const PREVERIFIED_SCHEMES = [
  {
    id: 'ms-wph13-2024-oct',
    exam_board: 'Edexcel IAL',
    subject: 'Physics',
    year: 2024,
    term: 'Oct',
    paper_code: 'WPH13',
    variant: 'U3',
    total_marks: 15,
    is_verified: true,
    source_type: 'preverified',
    questions: [
      {
        question_number: 1,
        question_label: '1',
        title: 'Gradient of the line of best fit',
        topic: 'Mechanics',
        max_marks: 3,
        model_answer: '8.00 m s⁻² (accepted range 7.80–8.20 m s⁻²)',
        marking_points: [
          { code: 'M1', description: 'Use of large triangle (>= half of plotted line)', marks: 1 },
          { code: 'M1', description: 'Correct substitution of Δy / Δx coordinates', marks: 1 },
          { code: 'A1', description: '8.00 m s⁻² with correct unit and 3 s.f.', marks: 1 }
        ],
        examiner_notes: 'Reject values computed using tabulated data points not on the best-fit line.'
      },
      {
        question_number: 2,
        question_label: '2(a)(ii)',
        title: 'Why path difference causes destructive interference',
        topic: 'Waves',
        max_marks: 1,
        model_answer: 'Path difference = (n + ½)λ so waves arrive π rad (180°) out of phase and superpose destructively.',
        marking_points: [
          { code: 'B1', description: 'Path difference of λ/2 (or (n+½)λ) producing π rad / 180° phase difference', marks: 1 }
        ],
        examiner_notes: 'Must reference phase difference or path difference in terms of λ.'
      },
      {
        question_number: 3,
        question_label: '3(b)(i)',
        title: 'Terminal velocity in glycerol',
        topic: 'Materials',
        max_marks: 2,
        model_answer: 'W − U = 6πηrv ⇒ v = (W − U) / (6πηr) = 0.34 m s⁻¹',
        marking_points: [
          { code: 'M1', description: 'Equate drag + upthrust to weight: 6πηrv + ρVg = mg', marks: 1 },
          { code: 'A1', description: 'Correct terminal velocity 0.34 m s⁻¹', marks: 1 }
        ],
        examiner_notes: 'Award M1 only if upthrust term is explicitly subtracted from weight.'
      },
      {
        question_number: 4,
        question_label: '4',
        title: 'Energy stored in a stretched wire',
        topic: 'Materials',
        max_marks: 4,
        model_answer: 'E = ½Fx = 0.42 J',
        marking_points: [
          { code: 'M1', description: 'Recall elastic strain energy E = ½Fx', marks: 1 },
          { code: 'M1', description: 'Convert extension from mm to m correctly', marks: 1 },
          { code: 'A1', description: 'Correct substitution of F and x', marks: 1 },
          { code: 'A1', description: '0.42 J', marks: 1 }
        ],
        examiner_notes: 'Allow area under force-extension graph.'
      },
      {
        question_number: 5,
        question_label: '5',
        title: 'Resistance of the filament lamp',
        topic: 'Electricity',
        max_marks: 3,
        model_answer: 'R = V / I = 12.5 Ω',
        marking_points: [
          { code: 'M1', description: 'Read V and I accurately from I-V characteristic', marks: 1 },
          { code: 'M1', description: 'Apply R = V / I (not 1 / gradient)', marks: 1 },
          { code: 'A1', description: '12.5 Ω', marks: 1 }
        ],
        examiner_notes: 'Reject tangent gradient method for non-ohmic resistance.'
      },
      {
        question_number: 6,
        question_label: '6',
        title: 'Wavelength from the diffraction pattern',
        topic: 'Waves',
        max_marks: 2,
        model_answer: 'd sinθ = nλ ⇒ λ = 590 nm',
        marking_points: [
          { code: 'M1', description: 'Use d sinθ = nλ with correct slit spacing d', marks: 1 },
          { code: 'A1', description: '590 nm (5.9 × 10⁻⁷ m)', marks: 1 }
        ],
        examiner_notes: 'Accept answer in nm or m.'
      }
    ]
  },
  {
    id: 'ms-wma01-2026-may',
    exam_board: 'Edexcel IAL',
    subject: 'Mathematics',
    year: 2026,
    term: 'May',
    paper_code: 'WMA01',
    variant: 'P1',
    total_marks: 20,
    is_verified: true,
    source_type: 'preverified',
    questions: [
      {
        question_number: 1,
        question_label: '1(a)',
        title: 'Completing the square and vertex coordinates',
        topic: 'Algebra & Functions',
        max_marks: 4,
        model_answer: '2(x − 3)² − 7; vertex (3, −7)',
        marking_points: [
          { code: 'B1', description: 'Factor a = 2 correctly', marks: 1 },
          { code: 'M1', description: 'Attempt (x − 3)² form', marks: 1 },
          { code: 'A1', description: '2(x − 3)² − 7', marks: 1 },
          { code: 'B1', description: 'Minimum point (3, −7)', marks: 1 }
        ],
        examiner_notes: 'Follow through vertex from candidate completed square form.'
      },
      {
        question_number: 2,
        question_label: '2(b)',
        title: 'Perpendicular bisector equation',
        topic: 'Coordinate Geometry',
        max_marks: 5,
        model_answer: '3x + 2y − 11 = 0',
        marking_points: [
          { code: 'B1', description: 'Midpoint (3, 1)', marks: 1 },
          { code: 'M1', description: 'Gradient m₁ = 2/3', marks: 1 },
          { code: 'M1', description: 'Perpendicular gradient m₂ = −3/2', marks: 1 },
          { code: 'M1', description: 'Use y − y₁ = m₂(x − x₁)', marks: 1 },
          { code: 'A1', description: '3x + 2y − 11 = 0', marks: 1 }
        ],
        examiner_notes: 'Must be in integer form ax + by + c = 0.'
      },
      {
        question_number: 3,
        question_label: '3',
        title: 'Stationary points via differentiation',
        topic: 'Differentiation & Integration',
        max_marks: 6,
        model_answer: 'x = 2 (minimum) and x = −1 (maximum)',
        marking_points: [
          { code: 'M1', description: 'Differentiate polynomial terms accurately', marks: 2 },
          { code: 'M1', description: 'Set dy/dx = 0 and solve quadratic', marks: 2 },
          { code: 'A1', description: 'Use d²y/dx² to classify both stationary points', marks: 2 }
        ],
        examiner_notes: 'Accept sign-change test around dy/dx = 0.'
      },
      {
        question_number: 4,
        question_label: '4',
        title: 'Solving trigonometric equation on [0°, 360°)',
        topic: 'Trigonometric Identities',
        max_marks: 5,
        model_answer: 'θ = 30°, 150°, 210°, 330°',
        marking_points: [
          { code: 'M1', description: 'Reduce equation to sin²θ = 1/4', marks: 2 },
          { code: 'A1', description: 'Principal values 30°, 150°', marks: 1 },
          { code: 'A1', description: 'Include negative root solutions 210°, 330°', marks: 2 }
        ],
        examiner_notes: 'Deduct A1 if extra solutions lie outside interval.'
      }
    ]
  },
  {
    id: 'ms-wch12-2023-oct',
    exam_board: 'Edexcel IAL',
    subject: 'Chemistry',
    year: 2023,
    term: 'Oct',
    paper_code: 'WCH12',
    variant: 'U2',
    total_marks: 18,
    is_verified: true,
    source_type: 'preverified',
    questions: [
      {
        question_number: 1,
        question_label: '1(a)',
        title: 'Hess cycle enthalpy of formation',
        topic: 'Energetics & Hess Cycles',
        max_marks: 4,
        model_answer: 'ΔH = −142 kJ mol⁻¹',
        marking_points: [
          { code: 'M1', description: 'Correct Hess cycle direction arrows', marks: 1 },
          { code: 'M1', description: 'Sum combustion enthalpies with stoichiometric multipliers', marks: 2 },
          { code: 'A1', description: '−142 kJ mol⁻¹ with correct negative sign', marks: 1 }
        ],
        examiner_notes: 'Sign error loses final A1.'
      },
      {
        question_number: 2,
        question_label: '2(b)',
        title: 'Nucleophilic substitution mechanism (SN2)',
        topic: 'Organic Reaction Mechanisms',
        max_marks: 5,
        model_answer: 'Curly arrow from OH⁻ lone pair to δ+ C; arrow from C–Br bond to Br.',
        marking_points: [
          { code: 'B1', description: 'Partial charges δ+ on C and δ− on Br', marks: 1 },
          { code: 'M1', description: 'Curly arrow from OH⁻ lone pair to C', marks: 2 },
          { code: 'M1', description: 'Curly arrow from C–Br bond to Br atom', marks: 2 }
        ],
        examiner_notes: 'Arrows must start precisely on lone pair / bond.'
      },
      {
        question_number: 3,
        question_label: '3',
        title: 'Standard cell potential calculation',
        topic: 'Redox & Electrode Potentials',
        max_marks: 4,
        model_answer: 'E°cell = +1.10 V',
        marking_points: [
          { code: 'M1', description: 'Identify reduction half-cell (+0.34 V) and oxidation (−0.76 V)', marks: 2 },
          { code: 'A1', description: 'E°cell = +0.34 − (−0.76) = +1.10 V', marks: 2 }
        ],
        examiner_notes: 'Require + sign or explicit magnitude.'
      },
      {
        question_number: 4,
        question_label: '4',
        title: 'Ligand exchange colour change in [Cu(H₂O)₆]²⁺',
        topic: 'Transition Metal Ligands',
        max_marks: 5,
        model_answer: 'Pale blue solution forms deep blue [Cu(NH₃)₄(H₂O)₂]²⁺ with excess NH₃(aq).',
        marking_points: [
          { code: 'B1', description: 'Initial pale blue precipitate of Cu(OH)₂ with limited NH₃', marks: 2 },
          { code: 'B1', description: 'Deep blue solution in excess NH₃', marks: 1 },
          { code: 'A1', description: 'Balanced equation forming [Cu(NH₃)₄(H₂O)₂]²⁺', marks: 2 }
        ],
        examiner_notes: 'Ignore spectator ions.'
      }
    ]
  },
  {
    id: 'ms-0478-21-2026-may',
    exam_board: 'CIE IGCSE',
    subject: 'Computer Science',
    year: 2026,
    term: 'May',
    paper_code: '0478/21',
    variant: 'P2',
    total_marks: 75,
    is_verified: true,
    source_type: 'preverified',
    questions: [
      {
        question_number: 1,
        question_label: '1',
        title: 'Validation check for range between two set values',
        topic: 'Validation & Testing',
        max_marks: 1,
        model_answer: 'D (range check)',
        marking_points: [{ code: 'B1', description: 'D (range check)', marks: 1 }],
        examiner_notes: ''
      },
      {
        question_number: 2,
        question_label: '2',
        title: 'Identify four non-arithmetic operators',
        topic: 'Algorithms & Operators',
        max_marks: 4,
        model_answer: '>, <=, AND, NOT',
        marking_points: [
          { code: 'B1', description: '>', marks: 1 },
          { code: 'B1', description: '<=', marks: 1 },
          { code: 'B1', description: 'AND', marks: 1 },
          { code: 'B1', description: 'NOT', marks: 1 }
        ],
        examiner_notes: 'Order not important.'
      },
      {
        question_number: 3,
        question_label: '3',
        title: 'Appropriate data types for Age, TelephoneNumber, Teenager',
        topic: 'Data Types',
        max_marks: 3,
        model_answer: 'Age: integer; TelephoneNumber: string; Teenager: Boolean',
        marking_points: [
          { code: 'B1', description: 'Age -> integer', marks: 1 },
          { code: 'B1', description: 'TelephoneNumber -> string', marks: 1 },
          { code: 'B1', description: 'Teenager -> Boolean', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 4,
        question_label: '4',
        title: 'Complete bubble sort pseudocode algorithm',
        topic: 'Algorithm Design & Pseudocode',
        max_marks: 4,
        model_answer: 'Last <- 50; Swap <- FALSE; FOR Index <- 1 TO Last - 1; UNTIL NOT Swap OR Last = 1',
        marking_points: [
          { code: 'B1', description: '50', marks: 1 },
          { code: 'B1', description: 'FALSE', marks: 1 },
          { code: 'B1', description: 'Index', marks: 1 },
          { code: 'B1', description: 'NOT // False =', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 5,
        question_label: '5(a)',
        title: 'Generate random whole number 1..1000',
        topic: 'Algorithm Design & Pseudocode',
        max_marks: 2,
        model_answer: 'GeneratedNumber <- RANDOM() * 999 + 1',
        marking_points: [
          { code: 'M1', description: 'Correct use of RANDOM() * 999 + 1', marks: 1 },
          { code: 'A1', description: 'Assignment to GeneratedNumber', marks: 1 }
        ],
        examiner_notes: 'Ignore use of ROUND unless used to produce the correct answer.'
      },
      {
        question_number: 6,
        question_label: '5(b)',
        title: 'Extract first two letters of LastName and convert to uppercase',
        topic: 'String Manipulation',
        max_marks: 3,
        model_answer: 'Temp <- UCASE(SUBSTRING(LastName, 1, 2))',
        marking_points: [
          { code: 'B1', description: 'Correct use of UCASE', marks: 1 },
          { code: 'B1', description: 'Correct use of SUBSTRING(LastName, 1, 2)', marks: 1 },
          { code: 'B1', description: 'Assignment to Temp', marks: 1 }
        ],
        examiner_notes: 'Allow first character of string to start at 0.'
      },
      {
        question_number: 7,
        question_label: '5(c)',
        title: 'Write NewUsername to file Username.txt',
        topic: 'File Handling',
        max_marks: 3,
        model_answer: 'OPENFILE "Username.txt" FOR WRITE / WRITEFILE "Username.txt", NewUsername / CLOSEFILE "Username.txt"',
        marking_points: [
          { code: 'B1', description: 'Correct opening of file', marks: 1 },
          { code: 'B1', description: 'Correct writing to file', marks: 1 },
          { code: 'B1', description: 'Correct closing of file', marks: 1 }
        ],
        examiner_notes: 'If missing quotation marks from file or Username.txt not used, penalise once and FT.'
      },
      {
        question_number: 8,
        question_label: '5(d)',
        title: 'Verification checks for first and last name inputs',
        topic: 'Validation & Testing',
        max_marks: 4,
        model_answer: 'Double entry (enter data twice and check identical) and Visual check (user visually inspects entered data)',
        marking_points: [
          { code: 'B1', description: 'Double entry (1) + description (1)', marks: 2 },
          { code: 'B1', description: 'Visual check (1) + description (1)', marks: 2 }
        ],
        examiner_notes: 'Verification checks only (do not credit validation checks such as presence/type check).'
      },
      {
        question_number: 9,
        question_label: '6',
        title: 'Count-controlled loop and post-condition loop examples & descriptions',
        topic: 'Iteration & Control Flow',
        max_marks: 4,
        model_answer: 'FOR...NEXT (iterates a pre-determined number of times); REPEAT...UNTIL (checks condition at end of loop / always iterates at least once)',
        marking_points: [
          { code: 'B1', description: 'FOR loop example (1) + iterates pre-determined number of times (1)', marks: 2 },
          { code: 'B1', description: 'REPEAT...UNTIL example (1) + post-condition / at least once (1)', marks: 2 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 10,
        question_label: '7',
        title: 'Identify and correct four pseudocode errors',
        topic: 'Debugging & Pseudocode',
        max_marks: 4,
        model_answer: 'Line 3: DECLARE Average : REAL; Line 9: WHILE Number <> -1 AND Counter <= 100 DO; Line 11: Total <- Total + Number; Line 16: Average <- Total / Counter',
        marking_points: [
          { code: 'B1', description: 'Line 3 -> DECLARE Average : REAL', marks: 1 },
          { code: 'B1', description: 'Line 9 -> WHILE Number <> -1 AND Counter <= 100 DO', marks: 1 },
          { code: 'B1', description: 'Line 11 -> Total <- Total + Number', marks: 1 },
          { code: 'B1', description: 'Line 16 -> Average <- Total / Counter', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 11,
        question_label: '8(a)',
        title: 'Logic expression for given logic circuit',
        topic: 'Boolean Logic & Truth Tables',
        max_marks: 3,
        model_answer: 'X = (A XOR B) OR (B AND NOT C)',
        marking_points: [
          { code: 'B1', description: 'A XOR B', marks: 1 },
          { code: 'B1', description: 'B AND NOT C', marks: 1 },
          { code: 'B1', description: 'Combined with OR and assigned to X', marks: 1 }
        ],
        examiner_notes: 'Allow FT if either MP1 or MP2 incorrect for MP3.'
      },
      {
        question_number: 12,
        question_label: '8(b)',
        title: 'Truth table for logic circuit',
        topic: 'Boolean Logic & Truth Tables',
        max_marks: 4,
        model_answer: 'X column top to bottom: 0, 0, 1, 1, 1, 1, 1, 0',
        marking_points: [
          { code: 'B4', description: '4 marks for 8 correct outputs; 3 for 6/7; 2 for 4/5; 1 for 2/3', marks: 4 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 13,
        question_label: '9(a)(i)',
        title: 'Why MemberName is unsuitable as primary key',
        topic: 'Databases & SQL',
        max_marks: 1,
        model_answer: 'MemberName may be repeated / not unique.',
        marking_points: [{ code: 'B1', description: 'Not unique / duplicates possible', marks: 1 }],
        examiner_notes: ''
      },
      {
        question_number: 14,
        question_label: '9(a)(ii)',
        title: 'Most appropriate primary key field',
        topic: 'Databases & SQL',
        max_marks: 1,
        model_answer: 'MemberID',
        marking_points: [{ code: 'B1', description: 'MemberID', marks: 1 }],
        examiner_notes: ''
      },
      {
        question_number: 15,
        question_label: '9(b)',
        title: 'Database field data types (Distance, Date, MemberID)',
        topic: 'Databases & SQL',
        max_marks: 2,
        model_answer: 'Distance: Integer/Real; Date: Date/Time; MemberID: Text',
        marking_points: [
          { code: 'B1', description: 'Two correct distinct data types', marks: 1 },
          { code: 'B1', description: 'All three correct distinct data types', marks: 1 }
        ],
        examiner_notes: 'Each data type must be different. Ignore minor spelling errors.'
      },
      {
        question_number: 16,
        question_label: '9(c)',
        title: 'SQL query for swimmers with Distance >= 1500',
        topic: 'Databases & SQL',
        max_marks: 3,
        model_answer: 'SELECT MemberName FROM SWIMMERS WHERE Distance >= 1500;',
        marking_points: [
          { code: 'B1', description: 'SELECT MemberName', marks: 1 },
          { code: 'B1', description: 'FROM SWIMMERS', marks: 1 },
          { code: 'B1', description: 'WHERE Distance >= 1500;', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 17,
        question_label: '10(a)',
        title: 'Flowchart to input six whole numbers and output highest',
        topic: 'Flowcharts',
        max_marks: 6,
        model_answer: 'Initialise Max=0, Count=0; loop 6 inputs; update Max if Number > Max; output Max; Stop.',
        marking_points: [
          { code: 'M1', description: 'Initialising Max and/or Count', marks: 1 },
          { code: 'M1', description: 'Input of number', marks: 1 },
          { code: 'M1', description: 'Checking if Number > Max and updating Max', marks: 1 },
          { code: 'M1', description: 'Looping/checking Count = 6', marks: 1 },
          { code: 'A1', description: 'Outputting correct Max value', marks: 1 },
          { code: 'B1', description: 'Complete flow lines with arrows terminating at STOP', marks: 1 }
        ],
        examiner_notes: 'Must use correct flowchart symbols.'
      },
      {
        question_number: 18,
        question_label: '10(b)',
        title: 'Modify flowchart to validate positive whole numbers',
        topic: 'Flowcharts & Validation',
        max_marks: 3,
        model_answer: 'Add decision box IS Number > 0? after INPUT Number, looping back before INPUT Number when false.',
        marking_points: [
          { code: 'B1', description: 'Decision box IS Number > 0?', marks: 1 },
          { code: 'B1', description: 'Placed after INPUT Number', marks: 1 },
          { code: 'B1', description: 'Loops back before INPUT Number', marks: 1 }
        ],
        examiner_notes: 'Positive means > 0 (not >= 0).'
      },
      {
        question_number: 19,
        question_label: '11',
        title: 'Pseudocode function Power(FirstNumber, SecondNumber) and call',
        topic: 'Procedures & Functions',
        max_marks: 5,
        model_answer: 'FUNCTION Power(FirstNumber : INTEGER, SecondNumber : INTEGER) RETURNS INTEGER ... RETURN FirstNumber ^ SecondNumber ... ENDFUNCTION; Value <- Power(A, B)',
        marking_points: [
          { code: 'B1', description: 'FUNCTION Power ... ENDFUNCTION and RETURNS INTEGER/REAL', marks: 1 },
          { code: 'B1', description: 'Parameters FirstNumber, SecondNumber defined correctly', marks: 1 },
          { code: 'B1', description: 'Correct power calculation', marks: 1 },
          { code: 'B1', description: 'RETURN calculated value', marks: 1 },
          { code: 'B1', description: 'Call Value <- Power(A, B)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 20,
        question_label: '12',
        title: 'Weather station sunshine program using Sunshine[] and MonthDays[]',
        topic: 'Scenario Programming (15-mark)',
        max_marks: 15,
        model_answer: 'Validates year/leap-year Feb=29, month selection, daily sunshine 0..1440 in Sunshine[], computes total in hours/mins, highest daily sunshine, outputs with messages and comments.',
        marking_points: [
          { code: 'AO2', description: 'Appropriate programming techniques and data structures Sunshine[], MonthDays[] (max 9)', marks: 9 },
          { code: 'AO3', description: 'Comments, meaningful identifiers, logical order, accurate completion of R1-R3 (max 6)', marks: 6 }
        ],
        examiner_notes: 'Award AO2 (0-9) and AO3 (0-6) best-fit bands.'
      }
    ]
  },
  {
  "id": "ms-wma11-01-2019-may",
  "exam_board": "Edexcel IAL",
  "subject": "Mathematics",
  "year": 2019,
  "term": "May",
  "paper_code": "WMA11/01",
  "variant": "P1",
  "total_marks": 75,
  "is_verified": true,
  "source_type": "preverified",
  "questions": [
    {
      "question_number": 1,
      "question_label": "1(a)",
      "title": "Differentiate y = (1/8)x^3 - 24/sqrt(x) + 1",
      "topic": "Differentiation",
      "max_marks": 3,
      "model_answer": "dy/dx = (3/8)x^2 + 12x^(-3/2)",
      "marking_points": [
        { "code": "M1", "description": "Rewrite -24/sqrt(x) as -24x^(-1/2) and attempt differentiation (x^n -> x^(n-1))", "marks": 1 },
        { "code": "A1", "description": "Either (3/8)x^2 or +12x^(-3/2) correct", "marks": 1 },
        { "code": "A1", "description": "Fully correct simplified expression (3/8)x^2 + 12x^(-3/2)", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 2,
      "question_label": "1(b)",
      "title": "Find the equation of the tangent to C at P(4, -3)",
      "topic": "Differentiation",
      "max_marks": 3,
      "model_answer": "y = (15/2)x - 33",
      "marking_points": [
        { "code": "M1", "description": "Substitute x = 4 into dy/dx to find gradient m = 15/2", "marks": 1 },
        { "code": "M1", "description": "Use y - (-3) = m(x - 4) with numerical gradient", "marks": 1 },
        { "code": "A1", "description": "y = (15/2)x - 33 (m = 15/2, c = -33)", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 3,
      "question_label": "2(a)",
      "title": "Rationalise the denominator of 1 / (4 - 2*sqrt(2))",
      "topic": "Surds & Indices",
      "max_marks": 2,
      "model_answer": "1/2 + (1/4)sqrt(2)",
      "marking_points": [
        { "code": "M1", "description": "Multiply numerator and denominator by (4 + 2*sqrt(2))", "marks": 1 },
        { "code": "A1", "description": "Simplify to 1/2 + (1/4)sqrt(2)", "marks": 1 }
      ],
      "examiner_notes": "Must show each stage of working."
    },
    {
      "question_number": 4,
      "question_label": "2(b)",
      "title": "Solve 4x = 2*sqrt(2)x + 20*sqrt(2)",
      "topic": "Surds & Indices",
      "max_marks": 3,
      "model_answer": "x = 10 + 10*sqrt(2)",
      "marking_points": [
        { "code": "M1", "description": "Collect x terms: x(4 - 2*sqrt(2)) = 20*sqrt(2)", "marks": 1 },
        { "code": "M1", "description": "Use part (a) or rationalise: x = 20*sqrt(2) * (1/2 + (1/4)sqrt(2))", "marks": 1 },
        { "code": "A1", "description": "x = 10 + 10*sqrt(2)", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 5,
      "question_label": "3(a)",
      "title": "Show that x > 1.5 given perimeter of garden > 29 m",
      "topic": "Inequalities",
      "max_marks": 3,
      "model_answer": "2(5x) + 2(6x - 2) > 29 => 22x - 4 > 29 => 22x > 33 => x > 1.5",
      "marking_points": [
        { "code": "M1", "description": "Expression for perimeter summing all six edges: 2(5x) + 2(6x - 2)", "marks": 1 },
        { "code": "A1", "description": "Correct simplified inequality 22x - 4 > 29", "marks": 1 },
        { "code": "A1", "description": "Show x > 1.5 with no errors", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 6,
      "question_label": "3(b)",
      "title": "Form and solve a quadratic inequality given area < 72 m^2",
      "topic": "Inequalities",
      "max_marks": 5,
      "model_answer": "22x^2 - 8x < 72 => 11x^2 - 4x - 36 < 0 => (11x + 18)(x - 2) < 0 => -18/11 < x < 2",
      "marking_points": [
        { "code": "M1", "description": "Form expression for area: 3x(6x - 2) + 2x(2x - 1) or equivalent", "marks": 1 },
        { "code": "A1", "description": "Correct quadratic inequality 11x^2 - 4x - 36 < 0 (or 22x^2 - 8x - 72 < 0)", "marks": 1 },
        { "code": "M1", "description": "Attempt to solve quadratic equation to find critical values", "marks": 1 },
        { "code": "A1", "description": "Critical values x = -18/11 and x = 2", "marks": 1 },
        { "code": "A1", "description": "Correct region -18/11 < x < 2", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 7,
      "question_label": "3(c)",
      "title": "State the range of possible values of x",
      "topic": "Inequalities",
      "max_marks": 1,
      "model_answer": "1.5 < x < 2",
      "marking_points": [
        { "code": "B1", "description": "1.5 < x < 2", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 8,
      "question_label": "4",
      "title": "Find the indefinite integral of (4x^2 + 1) / (2*sqrt(x))",
      "topic": "Integration",
      "max_marks": 5,
      "model_answer": "(4/5)x^(5/2) + x^(1/2) + c",
      "marking_points": [
        { "code": "M1", "description": "Split fraction into powers of x: 2x^(3/2) + (1/2)x^(-1/2)", "marks": 1 },
        { "code": "A1", "description": "Both terms correct before integration", "marks": 1 },
        { "code": "M1", "description": "Attempt to integrate (increase powers by 1)", "marks": 1 },
        { "code": "A1", "description": "One integrated term correct", "marks": 1 },
        { "code": "A1", "description": "Fully correct answer (4/5)x^(5/2) + sqrt(x) + c including + c", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 9,
      "question_label": "5(a)",
      "title": "Find all real solutions of 2x^3 + 3x^2 - 35x = 0",
      "topic": "Algebra & Quadratics",
      "max_marks": 3,
      "model_answer": "x = 0, x = 7/2, x = -5",
      "marking_points": [
        { "code": "M1", "description": "Factor out x: x(2x^2 + 3x - 35) = 0", "marks": 1 },
        { "code": "M1", "description": "Factorise quadratic: x(2x - 7)(x + 5) = 0", "marks": 1 },
        { "code": "A1", "description": "x = 0, 7/2, -5", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 10,
      "question_label": "5(b)",
      "title": "Find all real solutions of 2(y - 5)^6 + 3(y - 5)^4 - 35(y - 5)^2 = 0",
      "topic": "Algebra & Quadratics",
      "max_marks": 4,
      "model_answer": "y = 5, y = 5 + sqrt(7/2), y = 5 - sqrt(7/2)",
      "marking_points": [
        { "code": "M1", "description": "Recognise substitution x = (y - 5)^2", "marks": 1 },
        { "code": "B1", "description": "(y - 5)^2 = 0 => y = 5", "marks": 1 },
        { "code": "M1", "description": "(y - 5)^2 = 7/2 => y = 5 +/- sqrt(7/2)", "marks": 1 },
        { "code": "A1", "description": "All three real solutions y = 5, 5 + sqrt(7/2), 5 - sqrt(7/2) and rejecting (y - 5)^2 = -5", "marks": 1 }
      ],
      "examiner_notes": "Reject (y - 5)^2 = -5 as there are no real solutions."
    },
    {
      "question_number": 11,
      "question_label": "6(a)",
      "title": "Find c such that y = 4x + c meets y = x(x - 3) at only one point",
      "topic": "Quadratics & Discriminant",
      "max_marks": 4,
      "model_answer": "c = -49/4",
      "marking_points": [
        { "code": "M1", "description": "Equate line and curve: x(x - 3) = 4x + c", "marks": 1 },
        { "code": "A1", "description": "Form quadratic x^2 - 7x - c = 0", "marks": 1 },
        { "code": "M1", "description": "Set discriminant b^2 - 4ac = 0: (-7)^2 - 4(1)(-c) = 0", "marks": 1 },
        { "code": "A1", "description": "c = -49/4", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 12,
      "question_label": "6(b)",
      "title": "Find the coordinates of the point of intersection",
      "topic": "Quadratics & Discriminant",
      "max_marks": 3,
      "model_answer": "(7/2, 7/4)",
      "marking_points": [
        { "code": "M1", "description": "Substitute c = -49/4 into quadratic and solve: (2x - 7)^2 = 0", "marks": 1 },
        { "code": "A1", "description": "x = 7/2", "marks": 1 },
        { "code": "A1", "description": "y = 7/4, giving coordinates (7/2, 7/4)", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 13,
      "question_label": "7(a)",
      "title": "Find the area of the sector ABCOA to 1 decimal place",
      "topic": "Radian Measure",
      "max_marks": 3,
      "model_answer": "100.5 cm^2",
      "marking_points": [
        { "code": "M1", "description": "Find reflex angle 2*pi - 0.7 or subtract minor sector (1/2)(6^2)(0.7) from 36*pi", "marks": 1 },
        { "code": "M1", "description": "Calculate area = 36*pi - 12.6", "marks": 1 },
        { "code": "A1", "description": "100.5 cm^2", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 14,
      "question_label": "7(b)",
      "title": "Find the obtuse angle ADO to 3 decimal places",
      "topic": "Trigonometry",
      "max_marks": 3,
      "model_answer": "2.258 rad",
      "marking_points": [
        { "code": "M1", "description": "Apply sine rule: sin(ADO)/6 = sin(0.7)/5", "marks": 1 },
        { "code": "M1", "description": "Find acute angle arcsin(6*sin(0.7)/5) = 0.88365... and subtract from pi", "marks": 1 },
        { "code": "A1", "description": "2.258 radians", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 15,
      "question_label": "7(c)",
      "title": "Find the perimeter of shape ABCDA to 1 decimal place",
      "topic": "Radian Measure & Trigonometry",
      "max_marks": 4,
      "model_answer": "43.1 cm",
      "marking_points": [
        { "code": "B1", "description": "Arc length ABC = 6(2*pi - 0.7) = 33.499... cm", "marks": 1 },
        { "code": "M1", "description": "Find angle OAD = pi - 0.7 - 2.258 = 0.1836 rad and use sine/cosine rule for OD = 1.417 cm", "marks": 1 },
        { "code": "M1", "description": "Find CD = 6 - 1.417 = 4.583 cm and sum arc ABC + CD + AD", "marks": 1 },
        { "code": "A1", "description": "43.1 cm", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 16,
      "question_label": "8(a)",
      "title": "Find the equation of the normal to C at P(4, 1) in the form ax + by + c = 0",
      "topic": "Differentiation",
      "max_marks": 4,
      "model_answer": "6x + 35y - 59 = 0",
      "marking_points": [
        { "code": "M1", "description": "Substitute x = 4 into f'(x) to find tangent gradient 35/6", "marks": 1 },
        { "code": "M1", "description": "Use negative reciprocal for normal gradient: m_normal = -6/35", "marks": 1 },
        { "code": "M1", "description": "Form line equation y - 1 = (-6/35)(x - 4)", "marks": 1 },
        { "code": "A1", "description": "6x + 35y - 59 = 0 (a = 6, b = 35, c = -59)", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 17,
      "question_label": "8(b)",
      "title": "Find f(x) given f'(x) and P(4, 1)",
      "topic": "Integration",
      "max_marks": 5,
      "model_answer": "f(x) = (8/3)x^(3/2) - 2x + 8/(3x) - 13",
      "marking_points": [
        { "code": "M1", "description": "Attempt to integrate f'(x) = 4x^(1/2) - 2 - (8/3)x^(-2)", "marks": 1 },
        { "code": "A1", "description": "Two terms integrated correctly", "marks": 1 },
        { "code": "A1", "description": "All three terms integrated correctly: (8/3)x^(3/2) - 2x + (8/3)x^(-1) + c", "marks": 1 },
        { "code": "M1", "description": "Substitute (4, 1) to find constant c", "marks": 1 },
        { "code": "A1", "description": "f(x) = (8/3)x^(3/2) - 2x + 8/(3x) - 13", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 18,
      "question_label": "9(a)",
      "title": "State coordinates of minimum point on y = 4*sin(theta) for 0 <= theta <= 360",
      "topic": "Trigonometric Graphs & Transformations",
      "max_marks": 2,
      "model_answer": "(270°, -4)",
      "marking_points": [
        { "code": "B1", "description": "theta = 270°", "marks": 1 },
        { "code": "B1", "description": "y = -4", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 19,
      "question_label": "9(b)",
      "title": "Sketch and label y = 1 + sin(theta) and y = tan(theta) for 0 <= theta <= 360",
      "topic": "Trigonometric Graphs & Transformations",
      "max_marks": 2,
      "model_answer": "y = 1 + sin(theta) translated 1 unit up through (0,1), (90,2), (180,1), (270,0), (360,1); y = tan(theta) with asymptotes at 90° and 270° passing through (0,0), (180,0), (360,0)",
      "marking_points": [
        { "code": "B1", "description": "Correct sketch and label of y = 1 + sin(theta)", "marks": 1 },
        { "code": "B1", "description": "Correct sketch and label of y = tan(theta)", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 20,
      "question_label": "9(c)",
      "title": "Find number of solutions to tan(theta) = 1 + sin(theta) in given intervals",
      "topic": "Trigonometric Graphs & Transformations",
      "max_marks": 3,
      "model_answer": "(i) 12 solutions; (ii) 11 solutions",
      "marking_points": [
        { "code": "B1", "description": "(i) 12 solutions (2 solutions per 360° cycle x 6 cycles)", "marks": 1 },
        { "code": "M1", "description": "(ii) Attempt 5 cycles x 2 + 1 solution in [1800°, 1980°]", "marks": 1 },
        { "code": "A1", "description": "(ii) 11 solutions", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 21,
      "question_label": "10(a)",
      "title": "State coordinates of point P where y = (x - 4)(2x + 1)^2 touches the x-axis",
      "topic": "Curve Sketching",
      "max_marks": 1,
      "model_answer": "(-1/2, 0)",
      "marking_points": [
        { "code": "B1", "description": "P(-1/2, 0)", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 22,
      "question_label": "10(b)",
      "title": "Find f'(x) for f(x) = (x - 4)(2x + 1)^2",
      "topic": "Differentiation",
      "max_marks": 4,
      "model_answer": "f'(x) = 12x^2 - 24x - 15",
      "marking_points": [
        { "code": "M1", "description": "Expand (x - 4)(4x^2 + 4x + 1)", "marks": 1 },
        { "code": "A1", "description": "Correct cubic 4x^3 - 12x^2 - 15x - 4", "marks": 1 },
        { "code": "M1", "description": "Differentiate term by term", "marks": 1 },
        { "code": "A1", "description": "f'(x) = 12x^2 - 24x - 15", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 23,
      "question_label": "10(c)",
      "title": "Show that the tangent at x = 5/2 has equation y = k and find k",
      "topic": "Differentiation",
      "max_marks": 3,
      "model_answer": "f'(5/2) = 0; y = -54 (k = -54)",
      "marking_points": [
        { "code": "M1", "description": "Substitute x = 5/2 into f'(x) and show f'(5/2) = 0", "marks": 1 },
        { "code": "M1", "description": "Substitute x = 5/2 into f(x): (5/2 - 4)(2(5/2) + 1)^2", "marks": 1 },
        { "code": "A1", "description": "y = -54", "marks": 1 }
      ],
      "examiner_notes": ""
    },
    {
      "question_number": 24,
      "question_label": "10(d)",
      "title": "State possible values of a if y = f(x + a) passes through the origin",
      "topic": "Graph Transformations",
      "max_marks": 2,
      "model_answer": "a = -1/2, a = 4",
      "marking_points": [
        { "code": "B1", "description": "a = -1/2", "marks": 1 },
        { "code": "B1", "description": "a = 4", "marks": 1 }
      ],
      "examiner_notes": "f(0 + a) = 0 gives the x-intercepts of y = f(x)."
      }
    ]
  },

  {
    id: 'ms-0450-12-2022-mar',
    exam_board: 'CIE IGCSE',
    subject: 'Business Studies',
    year: 2022,
    term: 'March',
    paper_code: '0450/12',
    variant: 'P1',
    total_marks: 80,
    is_verified: true,
    source_type: 'preverified',
    questions: [
      {
        question_number: 1,
        question_label: '1(a)',
        title: 'Identify two reasons for globalisation',
        topic: 'Globalisation',
        max_marks: 2,
        model_answer: 'Any two from: Free trade agreements / reduction in trade barriers; improved/cheaper transport links; improved communication networks/technology; expanding emerging markets; change in government economic policy; increased labour migration.',
        marking_points: [
          { code: 'K1', description: 'First valid reason for globalisation', marks: 1 },
          { code: 'K1', description: 'Second valid reason for globalisation', marks: 1 }
        ],
        examiner_notes: 'Only award the first two responses given.'
      },
      {
        question_number: 2,
        question_label: '1(b)',
        title: 'Define depreciation of an exchange rate',
        topic: 'Exchange Rates',
        max_marks: 2,
        model_answer: 'When the value of a currency falls against another currency (so it buys less of another currency than before).',
        marking_points: [
          { code: 'K2', description: 'Full definition: currency value falls with respect to another currency (1 mark for partial definition e.g. currency is weaker/falling)', marks: 2 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 3,
        question_label: '1(c)',
        title: 'Outline one possible objective for Government and Employees of CXN',
        topic: 'Stakeholders',
        max_marks: 4,
        model_answer: 'Government: Increase tax revenue [k] from the manufacture of bottles [app]. Employees: Increase pay/wages [k] for its 130 employees [app] or better/safe working conditions [k] when using flow production [app].',
        marking_points: [
          { code: 'K1', description: 'Relevant objective for Government (e.g. tax revenue, jobs, stay within law)', marks: 1 },
          { code: 'App1', description: 'Relevant reference to CXN for Government (e.g. glass/bottles, 130 employees, 39 countries, flow production)', marks: 1 },
          { code: 'K1', description: 'Relevant objective for Employees (e.g. pay, safe conditions, training, job security)', marks: 1 },
          { code: 'App1', description: 'Relevant reference to CXN for Employees', marks: 1 }
        ],
        examiner_notes: 'Application words from stem must make sense in relation to the point made.'
      },
      {
        question_number: 4,
        question_label: '1(d)',
        title: 'Explain one advantage and one disadvantage to CXN of using flow production',
        topic: 'Methods of Production',
        max_marks: 6,
        model_answer: 'Advantage: High output / fast production [k] of bottles [app] so able to meet orders on time [an]. Disadvantage: Inflexible if demand changes [k] especially as they export to 39 countries [app] leading to high wastage [an].',
        marking_points: [
          { code: 'K1', description: 'Identify one advantage (e.g. high output, economies of scale, 24h continuous production, capital intensive)', marks: 1 },
          { code: 'App1', description: 'Application to CXN for advantage', marks: 1 },
          { code: 'An1', description: 'Explanation/analysis of advantage', marks: 1 },
          { code: 'K1', description: 'Identify one disadvantage (e.g. inflexible, lower motivation, whole line stops if breakdown, high set-up costs)', marks: 1 },
          { code: 'App1', description: 'Application to CXN for disadvantage', marks: 1 },
          { code: 'An1', description: 'Explanation/analysis of disadvantage', marks: 1 }
        ],
        examiner_notes: 'Do not award vague points such as faster/cheaper on their own.'
      },
      {
        question_number: 5,
        question_label: '1(e)',
        title: 'Evaluate whether renewable energy is the best way for a manufacturing business to contribute to sustainable development',
        topic: 'Environmental & Ethical Issues',
        max_marks: 6,
        model_answer: 'Renewable energy has low energy bills [k] reducing expenses [an], but can be unreliable [k] causing production delays [an]. Developing environmentally friendly products [k] attracts new customers [eval] and encourages others to be greener [eval].',
        marking_points: [
          { code: 'K2', description: 'Up to 2 marks for identification of relevant points (renewable energy pros/cons or alternative methods)', marks: 2 },
          { code: 'An2', description: 'Up to 2 marks for relevant development/analysis of points', marks: 2 },
          { code: 'Eval2', description: 'Up to 2 marks for a justified decision', marks: 2 }
        ],
        examiner_notes: 'General question (no application marks). Do not award generic points like less pollution or lower carbon footprint.'
      },
      {
        question_number: 6,
        question_label: '2(a)',
        title: 'Identify X and Y on a break-even chart',
        topic: 'Break-even Analysis',
        max_marks: 2,
        model_answer: 'X: (Total) revenue / total value of sales; Y: Margin of safety',
        marking_points: [
          { code: 'K1', description: 'X: (Total) revenue / total value of sales', marks: 1 },
          { code: 'K1', description: 'Y: Margin of safety', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 7,
        question_label: '2(b)',
        title: 'Define total cost',
        topic: 'Costs & Scale of Production',
        max_marks: 2,
        model_answer: 'Fixed costs + (total) variable costs (all the variable and fixed costs of producing the total output).',
        marking_points: [
          { code: 'K2', description: 'Full definition: fixed costs and variable costs combined (1 mark for partial e.g. all costs added together)', marks: 2 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 8,
        question_label: '2(c)',
        title: 'Identify four factors a service business should consider when deciding on a suitable location',
        topic: 'Location Decisions',
        max_marks: 4,
        model_answer: 'Any four from: Demand / market potential; accessibility for customers / parking / transport; availability/size of premises; rent/taxes/cost of site; nearness to competitors/other shops; availability/cost of labour; security; legal controls; infrastructure; owner preference.',
        marking_points: [
          { code: 'K1', description: 'First relevant factor', marks: 1 },
          { code: 'K1', description: 'Second relevant factor', marks: 1 },
          { code: 'K1', description: 'Third relevant factor', marks: 1 },
          { code: 'K1', description: 'Fourth relevant factor', marks: 1 }
        ],
        examiner_notes: 'Only award first four responses. Do not award access to raw materials.'
      },
      {
        question_number: 9,
        question_label: '2(d)',
        title: 'Explain two ways having a business plan could help Nancy',
        topic: 'Enterprise & Business Plans',
        max_marks: 6,
        model_answer: '1. Help get a bank loan/finance [k] for her book shop [app] as lender can see business can repay [an]. 2. Provide targets/direction [k] for her new business [app] so she knows what to do to achieve aims [an].',
        marking_points: [
          { code: 'K2', description: 'Identify two relevant ways (1 mark each)', marks: 2 },
          { code: 'App2', description: 'Two relevant references to Nancy\'s book shop / start-up / e-commerce / break-even (1 mark each)', marks: 2 },
          { code: 'An2', description: 'Two relevant explanations (1 mark each)', marks: 2 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 10,
        question_label: '2(e)',
        title: 'Evaluate whether the threats of e-commerce are greater than the opportunities for a new business',
        topic: 'E-commerce & Marketing',
        max_marks: 6,
        model_answer: 'Threat: Increased competition [k] forcing lower prices [an]. Opportunity: Larger potential global market [k] leading to higher revenue [an]. Opportunities are greater as wider market generates sales needed for a successful start [eval].',
        marking_points: [
          { code: 'K2', description: 'Up to 2 marks for identification of threats/opportunities', marks: 2 },
          { code: 'An2', description: 'Up to 2 marks for development of points', marks: 2 },
          { code: 'Eval2', description: 'Up to 2 marks for a justified decision', marks: 2 }
        ],
        examiner_notes: 'General question (no application marks). Points must focus on impact on the business, not customers.'
      },
      {
        question_number: 11,
        question_label: '3(a)',
        title: 'State two stages of the business cycle',
        topic: 'Economic Issues',
        max_marks: 2,
        model_answer: 'Any two from: Recession, Growth, Boom, Slump.',
        marking_points: [
          { code: 'K1', description: 'First valid stage', marks: 1 },
          { code: 'K1', description: 'Second valid stage', marks: 1 }
        ],
        examiner_notes: 'Only award first two responses given.'
      },
      {
        question_number: 12,
        question_label: '3(b)',
        title: 'Calculate D2G\'s gross profit margin',
        topic: 'Analysis of Accounts',
        max_marks: 2,
        model_answer: '(12 000 / 20 000) * 100 = 60%',
        marking_points: [
          { code: 'M1', description: 'Correct method: (Gross profit / Revenue) * 100 or 12 000 / 20 000 * 100', marks: 1 },
          { code: 'A1', description: 'Correct final answer: 60% (must include % sign)', marks: 1 }
        ],
        examiner_notes: 'Award 2 marks if 60% given with no working.'
      },
      {
        question_number: 13,
        question_label: '3(c)',
        title: 'Outline, with reference to D2G, the difference between profit and cash',
        topic: 'Cash Flow & Profit',
        max_marks: 4,
        model_answer: 'Cash is needed to pay day-to-day costs [k] such as fuel for the car [app], whereas profit is necessary for long-term survival [k] of his driving school [app].',
        marking_points: [
          { code: 'K1', description: 'Relevant knowledge of profit and/or cash', marks: 1 },
          { code: 'K1', description: 'Clear understanding of the difference between profit and cash', marks: 1 },
          { code: 'App2', description: 'Two relevant references to D2G (e.g. driving school, fuel, $2000 profit, $20000 revenue)', marks: 2 }
        ],
        examiner_notes: 'Must include a clear reference to the difference between cash and profit for 4 marks.'
      },
      {
        question_number: 14,
        question_label: '3(d)',
        title: 'Explain two ways D2G might respond to an increase in competition',
        topic: 'Marketing Strategy',
        max_marks: 6,
        model_answer: '1. Decrease prices [k] making it more affordable for customers [an] of his driving school [app]. 2. Improve customer relationships [k] to ensure loyalty [an] and maintain profit of $2000 [app].',
        marking_points: [
          { code: 'K2', description: 'Identify two ways (e.g. lower prices, increase advertising, improve customer relationships, new services, new markets)', marks: 2 },
          { code: 'App2', description: 'Two relevant references to D2G (1 mark each)', marks: 2 },
          { code: 'An2', description: 'Two relevant explanations (1 mark each)', marks: 2 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 15,
        question_label: '3(e)',
        title: 'Evaluate whether leasing is the best source of finance for a small business to use for a new vehicle',
        topic: 'Sources of Finance',
        max_marks: 6,
        model_answer: 'Leasing avoids a large initial cash outlay [k] so vehicle is obtained quickly [an], whereas a bank loan incurs interest [k][an]. Leasing is best as a small business may struggle to get a bank loan [eval] and needs the vehicle to operate [eval].',
        marking_points: [
          { code: 'K2', description: 'Up to 2 marks for identification of points on leasing and/or other options (bank loan, retained profit)', marks: 2 },
          { code: 'An2', description: 'Up to 2 marks for development of points', marks: 2 },
          { code: 'Eval2', description: 'Up to 2 marks for justified decision', marks: 2 }
        ],
        examiner_notes: 'General question (no application marks).'
      },
      {
        question_number: 16,
        question_label: '4(a)',
        title: 'Define delegation',
        topic: 'Organisation & Management',
        max_marks: 2,
        model_answer: 'Giving a subordinate the authority to perform particular tasks (although the manager retains ultimate responsibility).',
        marking_points: [
          { code: 'K2', description: 'Full definition including authority to subordinate (1 mark for partial e.g. manager gives task to employee)', marks: 2 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 17,
        question_label: '4(b)',
        title: 'Identify two motivational theories',
        topic: 'Motivating Employees',
        max_marks: 2,
        model_answer: 'Any two from: Taylor\'s (scientific management), Maslow\'s (Hierarchy of Needs), Herzberg\'s (two-factor theory).',
        marking_points: [
          { code: 'K1', description: 'First valid motivational theory', marks: 1 },
          { code: 'K1', description: 'Second valid motivational theory', marks: 1 }
        ],
        examiner_notes: 'Only award first two responses given.'
      },
      {
        question_number: 18,
        question_label: '4(c)',
        title: 'Outline two benefits to WTB of having part-time employees',
        topic: 'Recruitment & Human Resources',
        max_marks: 4,
        model_answer: '1. Reduces labour costs when not working [k] to make breakfast cereal [app]. 2. More flexible hours of work [k] in the factory [app].',
        marking_points: [
          { code: 'K2', description: 'Identify two benefits (e.g. lower labour costs, flexible hours, cover busy times, wider skills, retain experienced staff)', marks: 2 },
          { code: 'App2', description: 'Two relevant references to WTB (e.g. factory, 600 employees, breakfast cereal, expanding)', marks: 2 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 19,
        question_label: '4(d)',
        title: 'Explain two reasons why training might be important to WTB',
        topic: 'Training',
        max_marks: 6,
        model_answer: '1. Improve efficiency/output [k] lowering average cost [an] in the factory [app]. 2. Fewer mistakes / better quality [k] from its 600 employees [app] lowering rework costs [an].',
        marking_points: [
          { code: 'K2', description: 'Identify two reasons (e.g. efficiency, skilled/flexible staff, fewer mistakes, motivation, fewer complaints, less supervision)', marks: 2 },
          { code: 'App2', description: 'Two relevant references to WTB (1 mark each)', marks: 2 },
          { code: 'An2', description: 'Two relevant explanations (1 mark each)', marks: 2 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 20,
        question_label: '4(e)',
        title: 'Evaluate whether a public limited company is a better form of business organisation for a growing business than a private limited company',
        topic: 'Types of Business Organisation',
        max_marks: 6,
        model_answer: 'PLC has access to very large capital [k] to finance expansion [an], whereas Ltd controls who buys shares [k] reducing takeover risk [an]. PLC is better as a growing business needs large funds to avoid delaying expansion plans [eval].',
        marking_points: [
          { code: 'K2', description: 'Up to 2 marks for identification of points on PLC and/or Ltd', marks: 2 },
          { code: 'An2', description: 'Up to 2 marks for development of points', marks: 2 },
          { code: 'Eval2', description: 'Up to 2 marks for justified decision', marks: 2 }
        ],
        examiner_notes: 'General question. Do not credit features shared by both (limited liability, shareholders, incorporated, dividends, published accounts).'
      }
    ]
  },

  {
    id: 'ms-0452-21-2025-may',
    exam_board: 'CIE IGCSE',
    subject: 'Accounting',
    year: 2025,
    term: 'May',
    paper_code: '0452/21',
    variant: 'P2',
    total_marks: 100,
    is_verified: true,
    source_type: 'preverified',
    questions: [
      {
        question_number: 1,
        question_label: '1(a)',
        title: 'Prepare opening Journal entry for Anika on 1 March 2025',
        topic: 'Books of Prime Entry (Journal)',
        max_marks: 4,
        model_answer: 'Dr Premises $90 000, Motor vehicles $14 500, Inventory $3 625, Trade receivables - Kofi $3 000, Davia $2 140, Petty cash $86 (Total Dr $113 351). Cr Bank $1 080, Trade payables - Ado $1 925, Sam $210, Capital $110 136 (Total Cr $113 351). Narrative: Assets, liabilities and capital at this date.',
        marking_points: [
          { code: 'B1', description: 'All six asset debit entries correct', marks: 1 },
          { code: 'B1', description: 'All three liability credit entries correct', marks: 1 },
          { code: 'B1', description: 'Capital credit entry $110 136', marks: 1 },
          { code: 'B1', description: 'Correct narrative (Assets, liabilities and capital at this date)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 2,
        question_label: '1(b)',
        title: 'Prepare Anika\'s Petty Cash Book for March 2025',
        topic: 'Petty Cash Book',
        max_marks: 11,
        model_answer: 'Receipts: Mar 1 Bal b/d $86, Bank $64 (Total $150). Payments: Mar 6 Petrol $30 (Motor), Mar 10 Computer paper $12 (Office), Mar 17 Sam $48 (Ledger), Mar 21 Postage $6 (Office), Mar 28 Car cleaning $8 (Motor). Totals: Paid $104, Motor $38, Office $18, Ledger $48. Mar 31 Bal c/d $46. Apr 1 Bal b/d $46, Bank $104.',
        marking_points: [
          { code: 'B1', description: 'Mar 1 Balance b/d $86', marks: 1 },
          { code: 'B1', description: 'Mar 1 Bank $64 (imprest restoration)', marks: 1 },
          { code: 'B1', description: 'Mar 6 Petrol $30 in Total paid & Motor expenses', marks: 1 },
          { code: 'B1', description: 'Mar 10 Computer paper $12 in Total paid & Office expenses', marks: 1 },
          { code: 'B1', description: 'Mar 17 Sam $48 in Total paid & Ledger accounts', marks: 1 },
          { code: 'B1', description: 'Mar 21 Postage $6 in Total paid & Office expenses', marks: 1 },
          { code: 'B1', description: 'Mar 28 Car cleaning $8 in Total paid & Motor expenses', marks: 1 },
          { code: 'B1', description: 'Correct dates throughout', marks: 1 },
          { code: 'B1', description: 'OF totalling of analysis columns ($38, $18, $48)', marks: 1 },
          { code: 'B1', description: 'Apr 1 Balance b/d $46 (OF)', marks: 1 },
          { code: 'B1', description: 'Apr 1 Bank $104 (OF)', marks: 1 }
        ],
        examiner_notes: 'Own figure (OF) rule applies to totals, balance b/d, and imprest restoration.'
      },
      {
        question_number: 3,
        question_label: '1(c)',
        title: 'Prepare Sam\'s account in Anika\'s ledger for March 2025',
        topic: 'Ledger Accounts',
        max_marks: 5,
        model_answer: 'Dr: Mar 17 Petty cash $48, Mar 25 Purchases returns $57, Mar 31 Bal c/d $219 (Total $324). Cr: Mar 1 Bal b/d $210, Mar 21 Purchases $114 (Total $324). Apr 1 Cr Bal b/d $219.',
        marking_points: [
          { code: 'B1', description: 'Cr Mar 1 Balance b/d $210', marks: 1 },
          { code: 'B1', description: 'Dr Mar 17 Petty cash $48', marks: 1 },
          { code: 'B1', description: 'Cr Mar 21 Purchases $114', marks: 1 },
          { code: 'B1', description: 'Dr Mar 25 Purchases returns $57 (OF)', marks: 1 },
          { code: 'B1', description: 'Cr Apr 1 Balance b/d $219 (OF)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 4,
        question_label: '2(a)',
        title: 'Calculate total depreciation on delivery vehicle (reducing balance 20%)',
        topic: 'Depreciation of Non-Current Assets',
        max_marks: 3,
        model_answer: '2021: $2 000; 2022: $1 600; 2023: $1 280. Total depreciation = 2 000 + 1 600 + 1 280 = $4 880.',
        marking_points: [
          { code: 'B1', description: '2021 ($2 000) and 2022 ($1 600) depreciation', marks: 1 },
          { code: 'B1', description: '2023 depreciation ($1 280)', marks: 1 },
          { code: 'B1', description: 'Total depreciation $4 880 (OF)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 5,
        question_label: '2(b)',
        title: 'Prepare Mo\'s Disposal of motor vehicles account',
        topic: 'Disposal of Non-Current Assets',
        max_marks: 4,
        model_answer: 'Dr: Mar 31 Motor vehicles $10 000. Cr: Mar 31 Provision for depreciation $4 880, Bank $2 900, Dec 31 Income statement $2 220 (Total $10 000).',
        marking_points: [
          { code: 'B1', description: 'Dr Mar 31 Motor vehicles $10 000', marks: 1 },
          { code: 'B1', description: 'Cr Mar 31 Provision for depreciation $4 880 (OF)', marks: 1 },
          { code: 'B1', description: 'Cr Mar 31 Bank $2 900', marks: 1 },
          { code: 'B1', description: 'Cr Dec 31 Income statement $2 220 (OF)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 6,
        question_label: '2(c)',
        title: 'Calculate capital expenditure cost of new vehicle',
        topic: 'Capital & Revenue Expenditure',
        max_marks: 2,
        model_answer: 'Cost of vehicle $12 500 + Number plates $215 = $12 715.',
        marking_points: [
          { code: 'B1', description: 'Include number plates $215 with $12 500', marks: 1 },
          { code: 'B1', description: 'Total $12 715 (OF)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 7,
        question_label: '2(d)',
        title: 'Advise Mo on whether to open a shop (advantages, disadvantages, recommendation)',
        topic: 'Decision Making',
        max_marks: 5,
        model_answer: 'Advantages: No motor/delivery costs; more time for other business aspects; may increase sales/profits; can sell vehicle. Disadvantages: Conversion costs; running costs; customers may prefer delivery; new van just purchased. Clear recommendation.',
        marking_points: [
          { code: 'B4', description: 'Advantages (max 3) and Disadvantages (max 3) combined up to max 4 marks', marks: 4 },
          { code: 'B1', description: 'Clear recommendation', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 8,
        question_label: '2(e)',
        title: 'Prepare Mo\'s Rental income account for 2024',
        topic: 'Other Payables & Receivables',
        max_marks: 4,
        model_answer: 'Dr: Jan 1 Bal b/d $160, Dec 31 Income statement $960 (Total $1 120). Cr: Mar 1 Bank $320, Sep 1 Bank $720, Dec 31 Bal c/d $80 (Total $1 120). 2025 Jan 1 Dr Bal b/d $80.',
        marking_points: [
          { code: 'B1', description: 'Dr Jan 1 Balance b/d $160', marks: 1 },
          { code: 'B1', description: 'Dr Dec 31 Income statement $960 (12 x $80)', marks: 1 },
          { code: 'B1', description: 'Cr Mar 1 Bank $320 and Sep 1 Bank $720', marks: 1 },
          { code: 'B1', description: 'Dr 2025 Jan 1 Balance b/d $80 (OF)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 9,
        question_label: '2(f)(i)',
        title: 'State one reason why Mo\'s gross profit margin is higher than Barry\'s',
        topic: 'Accounting Ratios',
        max_marks: 1,
        model_answer: 'Any one: Sell different types of produce; Mo has a higher selling price; Mo\'s cost of sales is lower.',
        marking_points: [
          { code: 'B1', description: 'One valid reason', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 10,
        question_label: '2(f)(ii)',
        title: 'State one reason why Mo\'s profit margin is higher than Barry\'s',
        topic: 'Accounting Ratios',
        max_marks: 1,
        model_answer: 'Any one: Barry pays rent whereas Mo does not; Mo controls expenses better; different accounting/depreciation methods.',
        marking_points: [
          { code: 'B1', description: 'One valid reason', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 11,
        question_label: '3(a)',
        title: 'Prepare journal entries to correct five accounting errors',
        topic: 'Correction of Errors',
        max_marks: 11,
        model_answer: '1. Dr Discount allowed $38, Cr Suspense $38. 2. Dr Suspense $100, Cr Sales $100. 3. Dr Purchases $170, Cr Bank $170. 4. Dr Bank $90, Cr Bank charges $90. 5. Dr Insurance $210, Dr Suspense $210, Cr Bank $420.',
        marking_points: [
          { code: 'B2', description: 'Dr Discount allowed $38 (1), Cr Suspense $38 (1)', marks: 2 },
          { code: 'B2', description: 'Dr Suspense $100 (1), Cr Sales $100 (1)', marks: 2 },
          { code: 'B2', description: 'Dr Purchases $170 (1), Cr Bank $170 (1)', marks: 2 },
          { code: 'B2', description: 'Dr Bank $90 (1), Cr Bank charges $90 (1)', marks: 2 },
          { code: 'B3', description: 'Dr Insurance $210 (1), Dr Suspense $210 (1), Cr Bank $420 (1)', marks: 3 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 12,
        question_label: '3(b)',
        title: 'Prepare Nabil\'s Suspense account',
        topic: 'Suspense Accounts',
        max_marks: 4,
        model_answer: 'Dr: Apr 30 Sales $100, Bank $210 (Total $310). Cr: Apr 30 Difference on trial balance $272, Discount allowed $38 (Total $310).',
        marking_points: [
          { code: 'B1', description: 'Dr Sales $100', marks: 1 },
          { code: 'B1', description: 'Dr Bank $210', marks: 1 },
          { code: 'B1', description: 'Cr Discount allowed $38', marks: 1 },
          { code: 'B1', description: 'Cr Difference on trial balance $272', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 13,
        question_label: '3(c)',
        title: 'Calculate corrected cash at bank balance',
        topic: 'Cash Book & Correction of Errors',
        max_marks: 4,
        model_answer: 'Original $935 + Bank charges $90 = $1 025; Less Purchases $170 and Insurance $420 ($590) = Corrected balance $435.',
        marking_points: [
          { code: 'B1', description: 'Add Bank charges $90', marks: 1 },
          { code: 'B1', description: 'Less Purchases $170', marks: 1 },
          { code: 'B1', description: 'Less Insurance $420', marks: 1 },
          { code: 'B1', description: 'Corrected cash at bank balance $435 (OF)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 14,
        question_label: '3(d)',
        title: 'State one purpose of a bank statement / bank reconciliation',
        topic: 'Bank Reconciliation',
        max_marks: 1,
        model_answer: 'Any one: Compare customer records against bank records; check cash book bank balance; identify differences; discover errors/omissions; prepare bank reconciliation statement.',
        marking_points: [
          { code: 'B1', description: 'One valid purpose', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 15,
        question_label: '4(a)',
        title: 'Prepare H Limited\'s Statement of Changes in Equity for year ended 30 April 2025',
        topic: 'Limited Companies',
        max_marks: 4,
        model_answer: 'Opening: Share cap $120 000, Gen res $20 000, Ret earn $33 635, Total $173 635. Profit +$26 700. Transfer to gen res: +$5 000 / ($5 000). Dividends paid: ($5 340). Closing: Share cap $120 000, Gen res $25 000, Ret earn $49 995, Total $194 995.',
        marking_points: [
          { code: 'B1', description: 'Profit for the year row ($26 700)', marks: 1 },
          { code: 'B1', description: 'Transfer to general reserve row (+$5 000 / -$5 000)', marks: 1 },
          { code: 'B1', description: 'Dividends paid row (-$5 340)', marks: 1 },
          { code: 'B1', description: 'Closing balances row on 30 April 2025 ($120 000, $25 000, $49 995, $194 995) (OF)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 16,
        question_label: '4(b)',
        title: 'Prepare H Limited\'s Statement of Financial Position as at 30 April 2025',
        topic: 'Limited Companies',
        max_marks: 7,
        model_answer: 'Non-current assets: Fixtures $155 000 + Motor vehicles $16 875 = $171 875. Current assets: Inventory $28 120 + Net trade receivables $32 010 ($33 000 - $990) = $60 130. Total assets $232 005. Equity: $194 995. Non-current liabilities: 5% Debentures $5 000. Current liabilities: Trade payables $26 815 + Bank overdraft $5 195 = $32 010. Total Equity & Liabilities $232 005.',
        marking_points: [
          { code: 'B1', description: 'Total Non-current assets $171 875', marks: 1 },
          { code: 'B1', description: 'Net Trade receivables $32 010 ($33 000 - $990)', marks: 1 },
          { code: 'B1', description: 'Total Current assets $60 130 (OF)', marks: 1 },
          { code: 'B1', description: 'Equity and Reserves section totalling $194 995 (OF)', marks: 1 },
          { code: 'B1', description: 'Non-current liabilities: 5% Debentures $5 000', marks: 1 },
          { code: 'B1', description: 'Current liabilities: Trade payables $26 815', marks: 1 },
          { code: 'B1', description: 'Current liabilities: Bank overdraft $5 195', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 17,
        question_label: '4(c)',
        title: 'Explain what is meant by equity',
        topic: 'Limited Companies',
        max_marks: 1,
        model_answer: 'Total funds provided by the owners of a business / difference between assets and liabilities of a business.',
        marking_points: [
          { code: 'B1', description: 'Valid definition of equity', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 18,
        question_label: '4(d)',
        title: 'Calculate Return on Capital Employed (ROCE) for H Limited',
        topic: 'Accounting Ratios',
        max_marks: 3,
        model_answer: '((26 700 + 250) / (194 995 + 5 000)) * 100 = (26 950 / 199 995) * 100 = 13.48%',
        marking_points: [
          { code: 'B1', description: 'Numerator: Profit before interest $26 950 ($26 700 + $250 debenture interest)', marks: 1 },
          { code: 'B1', description: 'Denominator: Capital employed $199 995 ($194 995 OF + $5 000)', marks: 1 },
          { code: 'B1', description: 'Final answer 13.48% (OF)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 19,
        question_label: '4(e)',
        title: 'Advise H Limited on whether to issue debentures',
        topic: 'Limited Companies & Finance',
        max_marks: 5,
        model_answer: 'For: No liability once repaid; no dilution of shareholders\' control/voting; low existing loans; funds obtained quickly. Against: Fixed annual interest reduces profit and must be paid even in loss; may be secured on assets; must be repaid; existing debenture commitment. Recommendation.',
        marking_points: [
          { code: 'B4', description: 'Points for (max 2) and Points against (max 2) combined up to max 4 marks', marks: 4 },
          { code: 'B1', description: 'Clear recommendation', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 20,
        question_label: '5(a)',
        title: 'Prepare Grace\'s Manufacturing Account for year ended 31 March 2025',
        topic: 'Manufacturing Accounts',
        max_marks: 10,
        model_answer: 'Cost of material consumed $72 335 + Direct wages $29 175 = Prime cost $101 510. Factory overheads: Supervisor $26 000, Power $15 435, Rent & ins $7 800, Depn $23 040 (Total $72 275) => $173 785. Add opening WIP $13 820, Less closing WIP $14 390 => Cost of production $173 215.',
        marking_points: [
          { code: 'B1', description: 'Cost of material consumed $72 335', marks: 1 },
          { code: 'B1', description: 'Direct wages $29 175', marks: 1 },
          { code: 'B1', description: 'Prime cost $101 510 (OF)', marks: 1 },
          { code: 'B1', description: 'Wages of factory supervisor $26 000 ($24 000 + $2 000)', marks: 1 },
          { code: 'B1', description: 'Factory power $15 435 ($14 120 + $1 315)', marks: 1 },
          { code: 'B1', description: 'Rent and insurance $7 800 ($12 000 x 65%)', marks: 1 },
          { code: 'B1', description: 'Depreciation of factory equipment $23 040 (($180 000 - $64 800) x 20%)', marks: 1 },
          { code: 'B1', description: 'Subtotal before WIP $173 785 (OF)', marks: 1 },
          { code: 'B1', description: 'Both opening ($13 820) and closing ($14 390) work-in-progress adjusted correctly', marks: 1 },
          { code: 'B1', description: 'Cost of production $173 215 (OF)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 21,
        question_label: '5(b)',
        title: 'Calculate value of closing inventory of finished goods',
        topic: 'Valuation of Inventory',
        max_marks: 4,
        model_answer: '237 units x $14 (cost) = $3 318; 3 units x $13 (NRV) = $39; 15 units x $14 (cost < NRV $25.60) = $210. Total = $3 567.',
        marking_points: [
          { code: 'B1', description: '237 x $14 = $3 318', marks: 1 },
          { code: 'B1', description: '3 x $13 = $39', marks: 1 },
          { code: 'B1', description: '15 x $14 = $210', marks: 1 },
          { code: 'B1', description: 'Total inventory value $3 567 (OF)', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 22,
        question_label: '5(c)',
        title: 'Explain the historic cost principle',
        topic: 'Accounting Principles',
        max_marks: 1,
        model_answer: 'All assets and expenses are recorded at their actual/original cost.',
        marking_points: [
          { code: 'B1', description: 'Valid explanation of historic cost principle', marks: 1 }
        ],
        examiner_notes: ''
      },
      {
        question_number: 23,
        question_label: '5(d)',
        title: 'Advise Grace on whether to produce handbags herself',
        topic: 'Decision Making',
        max_marks: 5,
        model_answer: 'For: Not dependent on suppliers for price, quality, or reliability; potential for higher sales/profit. Against: New equipment needed; may be cheaper to buy; inferior quality risk; may not meet demand; extra space/staff/costs needed. Recommendation.',
        marking_points: [
          { code: 'B4', description: 'Points for (max 3) and Points against (max 3) combined up to max 4 marks', marks: 4 },
          { code: 'B1', description: 'Clear recommendation', marks: 1 }
        ],
        examiner_notes: ''
        }
      ]
    },

    {
    id: 'ms-0625-22-2026-may',
    exam_board: 'CIE IGCSE',
    subject: 'Physics',
    year: 2026,
    term: 'May',
    paper_code: '0625/22',
    variant: 'P2',
    total_marks: 40,
    is_verified: true,
    source_type: 'preverified',
    questions: [
      { question_number: 1, question_label: '1', title: 'Multiple Choice Question 1', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: 'Answers will either be letters circled or marked on a MCQ answer sheet. For all questions' },
      { question_number: 2, question_label: '2', title: 'Multiple Choice Question 2', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 3, question_label: '3', title: 'Multiple Choice Question 3', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 4, question_label: '4', title: 'Multiple Choice Question 4', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 5, question_label: '5', title: 'Multiple Choice Question 5', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 6, question_label: '6', title: 'Multiple Choice Question 6', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 7, question_label: '7', title: 'Multiple Choice Question 7', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 8, question_label: '8', title: 'Multiple Choice Question 8', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 9, question_label: '9', title: 'Multiple Choice Question 9', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 10, question_label: '10', title: 'Multiple Choice Question 10', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 11, question_label: '11', title: 'Multiple Choice Question 11', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 12, question_label: '12', title: 'Multiple Choice Question 12', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 13, question_label: '13', title: 'Multiple Choice Question 13', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 14, question_label: '14', title: 'Multiple Choice Question 14', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 15, question_label: '15', title: 'Multiple Choice Question 15', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 16, question_label: '16', title: 'Multiple Choice Question 16', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 17, question_label: '17', title: 'Multiple Choice Question 17', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 18, question_label: '18', title: 'Multiple Choice Question 18', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 19, question_label: '19', title: 'Multiple Choice Question 19', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 20, question_label: '20', title: 'Multiple Choice Question 20', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 21, question_label: '21', title: 'Multiple Choice Question 21', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 22, question_label: '22', title: 'Multiple Choice Question 22', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 23, question_label: '23', title: 'Multiple Choice Question 23', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 24, question_label: '24', title: 'Multiple Choice Question 24', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 25, question_label: '25', title: 'Multiple Choice Question 25', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 26, question_label: '26', title: 'Multiple Choice Question 26', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 27, question_label: '27', title: 'Multiple Choice Question 27', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 28, question_label: '28', title: 'Multiple Choice Question 28', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 29, question_label: '29', title: 'Multiple Choice Question 29', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 30, question_label: '30', title: 'Multiple Choice Question 30', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 31, question_label: '31', title: 'Multiple Choice Question 31', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 32, question_label: '32', title: 'Multiple Choice Question 32', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 33, question_label: '33', title: 'Multiple Choice Question 33', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 34, question_label: '34', title: 'Multiple Choice Question 34', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 35, question_label: '35', title: 'Multiple Choice Question 35', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 36, question_label: '36', title: 'Multiple Choice Question 36', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 37, question_label: '37', title: 'Multiple Choice Question 37', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 38, question_label: '38', title: 'Multiple Choice Question 38', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 39, question_label: '39', title: 'Multiple Choice Question 39', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 40, question_label: '40', title: 'Multiple Choice Question 40', topic: 'Multiple Choice (Extended)', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' }
    ]
  },
  
  {
    id: 'ms-0452-12-2026-may',
    exam_board: 'CIE IGCSE',
    subject: 'Accounting',
    year: 2026,
    term: 'May',
    paper_code: '0452/12',
    variant: 'P1',
    total_marks: 35,
    is_verified: true,
    source_type: 'preverified',
    questions: [
      { question_number: 1, question_label: '1', title: 'Multiple Choice Question 1', topic: 'Multiple Choice', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: 'Answers will either be letters circled or marked on a MCQ answer sheet. For all questions.' },
      { question_number: 2, question_label: '2', title: 'Multiple Choice Question 2', topic: 'Multiple Choice', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 3, question_label: '3', title: 'Multiple Choice Question 3', topic: 'Multiple Choice', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 4, question_label: '4', title: 'Multiple Choice Question 4', topic: 'Multiple Choice', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 5, question_label: '5', title: 'Multiple Choice Question 5', topic: 'Multiple Choice', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 6, question_label: '6', title: 'Multiple Choice Question 6', topic: 'Multiple Choice', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 7, question_label: '7', title: 'Multiple Choice Question 7', topic: 'Multiple Choice', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 8, question_label: '8', title: 'Multiple Choice Question 8', topic: 'Multiple Choice', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 9, question_label: '9', title: 'Multiple Choice Question 9', topic: 'Multiple Choice', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 10, question_label: '10', title: 'Multiple Choice Question 10', topic: 'Multiple Choice', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 11, question_label: '11', title: 'Multiple Choice Question 11', topic: 'Multiple Choice', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 12, question_label: '12', title: 'Multiple Choice Question 12', topic: 'Multiple Choice', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 13, question_label: '13', title: 'Multiple Choice Question 13', topic: 'Multiple Choice', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 14, question_label: '14', title: 'Multiple Choice Question 14', topic: 'Multiple Choice', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 15, question_label: '15', title: 'Multiple Choice Question 15', topic: 'Multiple Choice', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 16, question_label: '16', title: 'Multiple Choice Question 16', topic: 'Multiple Choice', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 17, question_label: '17', title: 'Multiple Choice Question 17', topic: 'Multiple Choice', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 18, question_label: '18', title: 'Multiple Choice Question 18', topic: 'Multiple Choice', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 19, question_label: '19', title: 'Multiple Choice Question 19', topic: 'Multiple Choice', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 20, question_label: '20', title: 'Multiple Choice Question 20', topic: 'Multiple Choice', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 21, question_label: '21', title: 'Multiple Choice Question 21', topic: 'Multiple Choice', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 22, question_label: '22', title: 'Multiple Choice Question 22', topic: 'Multiple Choice', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 23, question_label: '23', title: 'Multiple Choice Question 23', topic: 'Multiple Choice', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 24, question_label: '24', title: 'Multiple Choice Question 24', topic: 'Multiple Choice', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 25, question_label: '25', title: 'Multiple Choice Question 25', topic: 'Multiple Choice', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 26, question_label: '26', title: 'Multiple Choice Question 26', topic: 'Multiple Choice', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 27, question_label: '27', title: 'Multiple Choice Question 27', topic: 'Multiple Choice', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 28, question_label: '28', title: 'Multiple Choice Question 28', topic: 'Multiple Choice', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 29, question_label: '29', title: 'Multiple Choice Question 29', topic: 'Multiple Choice', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 30, question_label: '30', title: 'Multiple Choice Question 30', topic: 'Multiple Choice', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' },
      { question_number: 31, question_label: '31', title: 'Multiple Choice Question 31', topic: 'Multiple Choice', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 32, question_label: '32', title: 'Multiple Choice Question 32', topic: 'Multiple Choice', max_marks: 1, model_answer: 'D', marking_points: [{ code: 'B1', description: 'D', marks: 1 }], examiner_notes: '' },
      { question_number: 33, question_label: '33', title: 'Multiple Choice Question 33', topic: 'Multiple Choice', max_marks: 1, model_answer: 'A', marking_points: [{ code: 'B1', description: 'A', marks: 1 }], examiner_notes: '' },
      { question_number: 34, question_label: '34', title: 'Multiple Choice Question 34', topic: 'Multiple Choice', max_marks: 1, model_answer: 'B', marking_points: [{ code: 'B1', description: 'B', marks: 1 }], examiner_notes: '' },
      { question_number: 35, question_label: '35', title: 'Multiple Choice Question 35', topic: 'Multiple Choice', max_marks: 1, model_answer: 'C', marking_points: [{ code: 'B1', description: 'C', marks: 1 }], examiner_notes: '' }
    ]
  }

  {
    id: 'ms-wma01-2026-may',
    exam_board: 'Edexcel IAL',
    subject: 'Mathematics',
    year: 2026,
    term: 'May',
    paper_code: 'WMA01',
    variant: 'P1',
    total_marks: 20,
    is_verified: true,
    source_type: 'preverified',
    questions: [
      {
        question_number: 1,
        question_label: '1(a)',
        title: 'Completing the square and vertex coordinates',
        topic: 'Algebra & Functions',
        max_marks: 4,
        model_answer: '2(x − 3)² − 7; vertex (3, −7)',
        marking_points: [
          { code: 'B1', description: 'Factor a = 2 correctly', marks: 1 },
          { code: 'M1', description: 'Attempt (x − 3)² form', marks: 1 },
          { code: 'A1', description: '2(x − 3)² − 7', marks: 1 },
          { code: 'B1', description: 'Minimum point (3, −7)', marks: 1 }
        ],
        examiner_notes: 'Follow through vertex from candidate completed square form.'
      },
      {
        question_number: 2,
        question_label: '2(b)',
        title: 'Perpendicular bisector equation',
        topic: 'Coordinate Geometry',
        max_marks: 5,
        model_answer: '3x + 2y − 11 = 0',
        marking_points: [
          { code: 'B1', description: 'Midpoint (3, 1)', marks: 1 },
          { code: 'M1', description: 'Gradient m₁ = 2/3', marks: 1 },
          { code: 'M1', description: 'Perpendicular gradient m₂ = −3/2', marks: 1 },
          { code: 'M1', description: 'Use y − y₁ = m₂(x − x₁)', marks: 1 },
          { code: 'A1', description: '3x + 2y − 11 = 0', marks: 1 }
        ],
        examiner_notes: 'Must be in integer form ax + by + c = 0.'
      },
      {
        question_number: 3,
        question_label: '3',
        title: 'Stationary points via differentiation',
        topic: 'Differentiation & Integration',
        max_marks: 6,
        model_answer: 'x = 2 (minimum) and x = −1 (maximum)',
        marking_points: [
          { code: 'M1', description: 'Differentiate polynomial terms accurately', marks: 2 },
          { code: 'M1', description: 'Set dy/dx = 0 and solve quadratic', marks: 2 },
          { code: 'A1', description: 'Use d²y/dx² to classify both stationary points', marks: 2 }
        ],
        examiner_notes: 'Accept sign-change test around dy/dx = 0.'
      },
      {
        question_number: 4,
        question_label: '4',
        title: 'Solving trigonometric equation on [0°, 360°)',
        topic: 'Trigonometric Identities',
        max_marks: 5,
        model_answer: 'θ = 30°, 150°, 210°, 330°',
        marking_points: [
          { code: 'M1', description: 'Reduce equation to sin²θ = 1/4', marks: 2 },
          { code: 'A1', description: 'Principal values 30°, 150°', marks: 1 },
          { code: 'A1', description: 'Include negative root solutions 210°, 330°', marks: 2 }
        ],
        examiner_notes: 'Deduct A1 if extra solutions lie outside interval.'
      }
    ]
  },
  {
    id: 'ms-mock-Hackathon',
    exam_board: 'Edtech Hackathon',
    subject: 'Fun Test',
    year: 2026,
    term: 'Dec',
    paper_code: '22',
    variant: 'Testing Paper',
    total_marks: 6,
    is_verified: true,
    source_type: 'preverified',
    questions: [
      {
        question_number: 1,
        question_label: '1.',
        title: 'Are you gay?(No offense ><)',
        topic: 'Your gender',
        max_marks: 1,
        model_answer: 'No, you sigma',
        marking_points: [
          { code: 'M1', description: 'Accept any answer words of the same effect', marks: 1 },
        ],
        examiner_notes: ''
      },
      {
        question_number: 2,
        question_label: '2.',
        title: 'What is 1+66? ',
        topic: 'Simple Mathematics',
        max_marks: 1,
        model_answer: '67',
        marking_points: [
          { code: 'M1', description: 'Accept any innotation e.g. 67!', marks: 1 },
        ],
        examiner_notes: ''
      },
      {
        question_number: 3,
        question_label: '3.',
        title: 'Choose the thing human breathe?',
        topic: 'Biology',
        max_marks: 1,
        model_answer: 'A',
        marking_points: [
          { code: 'M1', description: 'Only accept letters A,B,C,D', marks: 1 },
        ],
        examiner_notes: ''
      },
      {
        question_number: 4,
        question_label: '4.',
        title: 'Write the worst handwriting ever?',
        topic: 'English',
        max_marks: 1,
        model_answer: '',
        marking_points: [
          { code: 'M1', description: 'Accept any answer', marks: 1 },
        ],
        examiner_notes: 'Be espiecally accurate when scanning this. OCR test.'
      },
      {
        question_number: 5,
        question_label: '5.',
        title: 'Are you excited for "Avenger: Doomsdays"?',
        topic: 'Marvel',
        max_marks: 1,
        model_answer: 'D',
        marking_points: [
          { code: 'M1', description: 'Only accept letters A,B,C,D', marks: 1 },
        ],
        examiner_notes: ''
      },
      {
        question_number: 6,
        question_label: '6.',
        title: 'Predict the winner.',
        topic: 'Guessing',
        max_marks: 1,
        model_answer: 'Our team',
        marking_points: [
          { code: 'M1', description: 'Accept any answer', marks: 1 },
        ],
        examiner_notes: ''
      }
    ]
  }
];

function toInt(val, fallback = 0) {
  const num = Number(val);
  return Number.isFinite(num) ? Math.round(num) : fallback;
}

export function normalizeParsedScheme(raw = {}, fallback = {}) {
  const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
  const questions = rawQuestions.map((q, idx) => {
    const rawPoints = Array.isArray(q.marking_points) ? q.marking_points : [];
    const marking_points = rawPoints.map((pt, pIdx) => ({
      code: String(pt?.code || `M${pIdx + 1}`).trim(),
      description: String(pt?.description || '').trim(),
      marks: Math.max(0, toInt(pt?.marks, 1))
    }));

    const pointsSum = marking_points.reduce((acc, p) => acc + p.marks, 0);
    const maxMarks = Math.max(1, toInt(q?.max_marks, pointsSum || 1));

    return {
      question_number: Math.max(1, toInt(q?.question_number, idx + 1)),
      question_label: String(q?.question_label || idx + 1).trim(),
      title: String(q?.title || `Question ${idx + 1}`).trim(),
      topic: String(q?.topic || fallback.subject || 'General').trim(),
      max_marks: maxMarks,
      model_answer: String(q?.model_answer || '').trim(),
      marking_points,
      examiner_notes: String(q?.examiner_notes || '').trim()
    };
  });

  const computedTotal = questions.reduce((acc, q) => acc + q.max_marks, 0);
  const yearVal = raw.year ?? fallback.year ?? null;
  const parsedYear = yearVal ? toInt(yearVal, null) : null;

  return {
    id: raw.id || fallback.id || undefined,
    exam_board: String(raw.exam_board || fallback.exam_board || 'Edexcel IAL').trim(),
    subject: String(raw.subject || fallback.subject || 'Physics').trim(),
    year: parsedYear,
    term: String(raw.term || fallback.term || '').trim(),
    paper_code: String(raw.paper_code || fallback.paper_code || '')
      .trim()
      .toUpperCase(),
    variant: String(raw.variant || fallback.variant || '').trim(),
    total_marks: computedTotal > 0 ? computedTotal : Math.max(0, toInt(raw.total_marks, 0)),
    is_verified: Boolean(raw.is_verified),
    source_type: raw.source_type || 'custom_parsed',
    questions
  };
}

export function validateMarkingScheme(scheme) {
  const errors = [];
  if (!scheme) {
    return { valid: false, errors: ['Marking scheme is empty.'], totalMarks: 0 };
  }
  if (!String(scheme.paper_code || '').trim()) {
    errors.push('Paper code is required (e.g. WPH13).');
  }
  if (!String(scheme.subject || '').trim()) {
    errors.push('Subject name is required.');
  }
  if (!Array.isArray(scheme.questions) || scheme.questions.length === 0) {
    errors.push('At least one question is required.');
  } else {
    scheme.questions.forEach((q, idx) => {
      if (!Number.isFinite(Number(q.max_marks)) || Number(q.max_marks) <= 0) {
        errors.push(`Question ${q.question_label || idx + 1} must have max_marks > 0.`);
      }
    });
  }

  const totalMarks = (scheme.questions || []).reduce(
    (acc, q) => acc + Math.max(0, Number(q.max_marks) || 0),
    0
  );

  return {
    valid: errors.length === 0,
    errors,
    totalMarks
  };
}

export function findMatchingScheme(
  schemes = [],
  { paperCode = '', subject = '', year = '', term = '', examBoard = '' } = {}
) {
  if (!schemes.length) return null;
  const codeNorm = String(paperCode || '').trim().toUpperCase();
  const subjNorm = String(subject || '').trim().toLowerCase();
  const yearNum = Number(year) || null;
  const termNorm = String(term || '').trim().toLowerCase();
  const boardNorm = String(examBoard || '').trim().toLowerCase();

  let best = null;
  let bestScore = -1;

  for (const s of schemes) {
    let score = 0;
    const sCode = String(s.paper_code || '').trim().toUpperCase();
    const sSubj = String(s.subject || '').trim().toLowerCase();
    const sTerm = String(s.term || '').trim().toLowerCase();
    const sBoard = String(s.exam_board || '').trim().toLowerCase();

    if (codeNorm && sCode === codeNorm) score += 50;
    else if (codeNorm && sCode && (sCode.includes(codeNorm) || codeNorm.includes(sCode))) score += 20;

    if (subjNorm && sSubj === subjNorm) score += 15;
    if (yearNum && Number(s.year) === yearNum) score += 10;
    if (termNorm && sTerm === termNorm) score += 5;
    if (boardNorm && sBoard === boardNorm) score += 5;
    if (s.is_verified) score += 2;

    if (score > bestScore && score >= 15) {
      bestScore = score;
      best = s;
    }
  }

  return best;
}

export function mapDbRowToScheme(row) {
  const json = row?.scheme_json && typeof row.scheme_json === 'object' ? row.scheme_json : {};
  return normalizeParsedScheme(
    {
      ...json,
      id: row.id,
      exam_board: row.exam_board || json.exam_board,
      subject: row.subject || json.subject,
      year: row.year ?? json.year,
      term: row.term ?? json.term,
      paper_code: row.paper_code || json.paper_code,
      variant: row.variant ?? json.variant,
      total_marks: row.total_marks || json.total_marks,
      is_verified: Boolean(row.is_verified),
      source_type: row.owner_id ? 'custom_parsed' : 'preverified'
    },
    {}
  );
}
