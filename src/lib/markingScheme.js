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
