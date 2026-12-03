-- SnapMark Phase 2 Idempotent Supabase Setup Script
-- Paste into Supabase Dashboard -> SQL Editor and click "Run".

create extension if not exists pgcrypto;

-- 1. Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Student',
  email text,
  exam_board text not null default 'Edexcel IAL',
  role_demo text not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subject_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.paper_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_folder_id uuid not null references public.subject_folders(id) on delete cascade,
  name text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.marking_schemes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  exam_board text not null,
  subject text not null,
  year int,
  term text,
  paper_code text not null,
  variant text,
  total_marks int not null default 0,
  is_verified boolean not null default false,
  source_file_path text,
  scheme_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_folder_id uuid references public.subject_folders(id) on delete set null,
  paper_folder_id uuid references public.paper_folders(id) on delete set null,
  marking_scheme_id uuid references public.marking_schemes(id) on delete set null,
  exam_board text not null default 'Edexcel IAL',
  subject text not null,
  year int,
  term text,
  paper_code text not null,
  paper_label text not null,
  candidate_name text,
  status text not null default 'pending',
  page_count int not null default 1 check (page_count >= 1 and page_count <= 30),
  awarded_marks numeric(6,2) not null default 0,
  available_marks numeric(6,2) not null default 0,
  percentage numeric(5,2) not null default 0,
  grade text not null default 'U',
  correct_count int not null default 0,
  incorrect_count int not null default 0,
  flagged_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.submission_pages (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  page_index int not null check (page_index >= 0 and page_index < 30),
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  source text not null default 'upload',
  created_at timestamptz not null default now(),
  unique (submission_id, page_index)
);

create table if not exists public.question_results (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  question_number int not null,
  question_label text,
  page_index int not null default 0,
  bbox_x numeric(6,4) not null default 0.06,
  bbox_y numeric(6,4) not null default 0.07,
  bbox_w numeric(6,4) not null default 0.88,
  bbox_h numeric(6,4) not null default 0.22,
  title text not null,
  topic text,
  student_answer text,
  model_answer text,
  explanation text,
  awarded_marks numeric(5,2) not null default 0,
  available_marks numeric(5,2) not null default 1,
  status text not null default 'incorrect',
  needs_review boolean not null default false,
  flag_reason text,
  reviewed_verdict text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.progress_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  submission_id uuid references public.submissions(id) on delete cascade,
  subject text not null,
  variant text not null default 'General',
  percentage numeric(5,2) not null,
  chapter_mastery jsonb not null default '[]'::jsonb,
  recorded_at timestamptz default now()
);

-- 3. Updated_at triggers
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_marking_schemes_updated_at on public.marking_schemes;
create trigger trg_marking_schemes_updated_at
  before update on public.marking_schemes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_submissions_updated_at on public.submissions;
create trigger trg_submissions_updated_at
  before update on public.submissions
  for each row execute function public.set_updated_at();

-- 4. Indexes
create index if not exists idx_subject_folders_user_id on public.subject_folders(user_id);
create index if not exists idx_paper_folders_user_id on public.paper_folders(user_id);
create index if not exists idx_paper_folders_subject_id on public.paper_folders(subject_folder_id);
create index if not exists idx_marking_schemes_lookup on public.marking_schemes(exam_board, paper_code);
create index if not exists idx_submissions_user_id on public.submissions(user_id);
create index if not exists idx_submission_pages_submission_id on public.submission_pages(submission_id);
create index if not exists idx_question_results_submission_id on public.question_results(submission_id);
create index if not exists idx_progress_snapshots_user_id on public.progress_snapshots(user_id);

-- 5. Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.subject_folders enable row level security;
alter table public.paper_folders enable row level security;
alter table public.marking_schemes enable row level security;
alter table public.submissions enable row level security;
alter table public.submission_pages enable row level security;
alter table public.question_results enable row level security;
alter table public.progress_snapshots enable row level security;

-- 6. RLS Policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- subject_folders
drop policy if exists "subject_folders_select_own" on public.subject_folders;
create policy "subject_folders_select_own" on public.subject_folders
  for select using (auth.uid() = user_id);
drop policy if exists "subject_folders_insert_own" on public.subject_folders;
create policy "subject_folders_insert_own" on public.subject_folders
  for insert with check (auth.uid() = user_id);
drop policy if exists "subject_folders_update_own" on public.subject_folders;
create policy "subject_folders_update_own" on public.subject_folders
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "subject_folders_delete_own" on public.subject_folders;
create policy "subject_folders_delete_own" on public.subject_folders
  for delete using (auth.uid() = user_id);

-- paper_folders
drop policy if exists "paper_folders_select_own" on public.paper_folders;
create policy "paper_folders_select_own" on public.paper_folders
  for select using (auth.uid() = user_id);
drop policy if exists "paper_folders_insert_own" on public.paper_folders;
create policy "paper_folders_insert_own" on public.paper_folders
  for insert with check (auth.uid() = user_id);
drop policy if exists "paper_folders_update_own" on public.paper_folders;
create policy "paper_folders_update_own" on public.paper_folders
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "paper_folders_delete_own" on public.paper_folders;
create policy "paper_folders_delete_own" on public.paper_folders
  for delete using (auth.uid() = user_id);

-- marking_schemes (verified schemes readable by any signed-in or anon user; custom ones owner-only)
drop policy if exists "marking_schemes_select" on public.marking_schemes;
create policy "marking_schemes_select" on public.marking_schemes
  for select using (is_verified = true or auth.uid() = owner_id);
drop policy if exists "marking_schemes_insert_own" on public.marking_schemes;
create policy "marking_schemes_insert_own" on public.marking_schemes
  for insert with check (auth.uid() = owner_id);
drop policy if exists "marking_schemes_update_own" on public.marking_schemes;
create policy "marking_schemes_update_own" on public.marking_schemes
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "marking_schemes_delete_own" on public.marking_schemes;
create policy "marking_schemes_delete_own" on public.marking_schemes
  for delete using (auth.uid() = owner_id);

-- submissions
drop policy if exists "submissions_select_own" on public.submissions;
create policy "submissions_select_own" on public.submissions
  for select using (auth.uid() = user_id);
drop policy if exists "submissions_insert_own" on public.submissions;
create policy "submissions_insert_own" on public.submissions
  for insert with check (auth.uid() = user_id);
drop policy if exists "submissions_update_own" on public.submissions;
create policy "submissions_update_own" on public.submissions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "submissions_delete_own" on public.submissions;
create policy "submissions_delete_own" on public.submissions
  for delete using (auth.uid() = user_id);

-- submission_pages
drop policy if exists "submission_pages_select_own" on public.submission_pages;
create policy "submission_pages_select_own" on public.submission_pages
  for select using (auth.uid() = user_id);
drop policy if exists "submission_pages_insert_own" on public.submission_pages;
create policy "submission_pages_insert_own" on public.submission_pages
  for insert with check (auth.uid() = user_id);
drop policy if exists "submission_pages_update_own" on public.submission_pages;
create policy "submission_pages_update_own" on public.submission_pages
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "submission_pages_delete_own" on public.submission_pages;
create policy "submission_pages_delete_own" on public.submission_pages
  for delete using (auth.uid() = user_id);

-- question_results
drop policy if exists "question_results_select_own" on public.question_results;
create policy "question_results_select_own" on public.question_results
  for select using (auth.uid() = user_id);
drop policy if exists "question_results_insert_own" on public.question_results;
create policy "question_results_insert_own" on public.question_results
  for insert with check (auth.uid() = user_id);
drop policy if exists "question_results_update_own" on public.question_results;
create policy "question_results_update_own" on public.question_results
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "question_results_delete_own" on public.question_results;
create policy "question_results_delete_own" on public.question_results
  for delete using (auth.uid() = user_id);

-- progress_snapshots
drop policy if exists "progress_snapshots_select_own" on public.progress_snapshots;
create policy "progress_snapshots_select_own" on public.progress_snapshots
  for select using (auth.uid() = user_id);
drop policy if exists "progress_snapshots_insert_own" on public.progress_snapshots;
create policy "progress_snapshots_insert_own" on public.progress_snapshots
  for insert with check (auth.uid() = user_id);
drop policy if exists "progress_snapshots_update_own" on public.progress_snapshots;
create policy "progress_snapshots_update_own" on public.progress_snapshots
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "progress_snapshots_delete_own" on public.progress_snapshots;
create policy "progress_snapshots_delete_own" on public.progress_snapshots
  for delete using (auth.uid() = user_id);

-- 7. Auto-provision profile + default two-layer starter folders on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_math_id uuid;
  v_phys_id uuid;
  v_chem_id uuid;
begin
  insert into public.profiles (id, full_name, email, exam_board)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(new.email, 'Student'), '@', 1)),
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data->>'exam_board'), ''), 'Edexcel IAL')
  )
  on conflict (id) do nothing;

  insert into public.subject_folders (user_id, name, sort_order)
  values (new.id, 'Mathematics', 1)
  returning id into v_math_id;

  insert into public.paper_folders (user_id, subject_folder_id, name, sort_order)
  values
    (new.id, v_math_id, 'P1', 1),
    (new.id, v_math_id, 'P2', 2),
    (new.id, v_math_id, 'M1', 3);

  insert into public.subject_folders (user_id, name, sort_order)
  values (new.id, 'Physics', 2)
  returning id into v_phys_id;

  insert into public.paper_folders (user_id, subject_folder_id, name, sort_order)
  values
    (new.id, v_phys_id, 'U3', 1),
    (new.id, v_phys_id, 'U4', 2);

  insert into public.subject_folders (user_id, name, sort_order)
  values (new.id, 'Chemistry', 3)
  returning id into v_chem_id;

  insert into public.paper_folders (user_id, subject_folder_id, name, sort_order)
  values
    (new.id, v_chem_id, 'U2', 1),
    (new.id, v_chem_id, 'U4', 2);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 8. Private Storage Bucket: answer-sheets + RLS policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'answer-sheets',
  'answer-sheets',
  false,
  15728640,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "answer_sheets_select_own" on storage.objects;
create policy "answer_sheets_select_own" on storage.objects
  for select
  using (
    bucket_id = 'answer-sheets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "answer_sheets_insert_own" on storage.objects;
create policy "answer_sheets_insert_own" on storage.objects
  for insert
  with check (
    bucket_id = 'answer-sheets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "answer_sheets_update_own" on storage.objects;
create policy "answer_sheets_update_own" on storage.objects
  for update
  using (
    bucket_id = 'answer-sheets'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'answer-sheets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "answer_sheets_delete_own" on storage.objects;
create policy "answer_sheets_delete_own" on storage.objects
  for delete
  using (
    bucket_id = 'answer-sheets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );


-- 9. Starter Pre-Verified Marking Schemes (idempotent seed)
insert into public.marking_schemes (
  owner_id, exam_board, subject, year, term, paper_code, variant, total_marks, is_verified, scheme_json
)
select
  null,
  'Edexcel IAL',
  'Physics',
  2024,
  'Oct',
  'WPH13',
  'U3',
  15,
  true,
  '{
    "exam_board": "Edexcel IAL",
    "subject": "Physics",
    "year": 2024,
    "term": "Oct",
    "paper_code": "WPH13",
    "variant": "U3",
    "total_marks": 15,
    "questions": [
      {"question_number":1,"question_label":"1","title":"Gradient of the line of best fit","topic":"Mechanics","max_marks":3,"model_answer":"8.00 m s^-2 (accepted range 7.80-8.20 m s^-2)","marking_points":[{"code":"M1","description":"Use of large triangle (>= half of plotted line)","marks":1},{"code":"M1","description":"Correct substitution of dy/dx coordinates","marks":1},{"code":"A1","description":"8.00 m s^-2 with correct unit","marks":1}],"examiner_notes":"Reject values computed using tabulated points not on best-fit line."},
      {"question_number":2,"question_label":"2(a)(ii)","title":"Why path difference causes destructive interference","topic":"Waves","max_marks":1,"model_answer":"Path difference = (n + 1/2)lambda so waves arrive pi rad (180 deg) out of phase.","marking_points":[{"code":"B1","description":"Path difference lambda/2 giving pi rad phase difference","marks":1}],"examiner_notes":"Must reference phase or path difference in terms of lambda."},
      {"question_number":3,"question_label":"3(b)(i)","title":"Terminal velocity in glycerol","topic":"Materials","max_marks":2,"model_answer":"W - U = 6*pi*eta*r*v => v = 0.34 m s^-1","marking_points":[{"code":"M1","description":"Equate drag + upthrust to weight","marks":1},{"code":"A1","description":"0.34 m s^-1","marks":1}],"examiner_notes":"Award M1 only if upthrust is subtracted from weight."},
      {"question_number":4,"question_label":"4","title":"Energy stored in a stretched wire","topic":"Materials","max_marks":4,"model_answer":"E = 1/2 F x = 0.42 J","marking_points":[{"code":"M1","description":"Recall E = 1/2 F x","marks":1},{"code":"M1","description":"Convert mm to m","marks":1},{"code":"A1","description":"Correct substitution","marks":1},{"code":"A1","description":"0.42 J","marks":1}],"examiner_notes":"Allow area under force-extension graph."},
      {"question_number":5,"question_label":"5","title":"Resistance of the filament lamp","topic":"Electricity","max_marks":3,"model_answer":"R = V / I = 12.5 ohm","marking_points":[{"code":"M1","description":"Read V and I accurately from graph","marks":1},{"code":"M1","description":"Apply R = V / I","marks":1},{"code":"A1","description":"12.5 ohm","marks":1}],"examiner_notes":"Reject tangent gradient method."},
      {"question_number":6,"question_label":"6","title":"Wavelength from the diffraction pattern","topic":"Waves","max_marks":2,"model_answer":"d sin(theta) = n lambda => lambda = 590 nm","marking_points":[{"code":"M1","description":"Use d sin(theta) = n lambda","marks":1},{"code":"A1","description":"590 nm","marks":1}],"examiner_notes":"Accept nm or m."}
    ]
  }'::jsonb
where not exists (
  select 1 from public.marking_schemes
  where owner_id is null and paper_code = 'WPH13' and year = 2024 and term = 'Oct'
);

insert into public.marking_schemes (
  owner_id, exam_board, subject, year, term, paper_code, variant, total_marks, is_verified, scheme_json
)
select
  null,
  'Edexcel IAL',
  'Mathematics',
  2026,
  'May',
  'WMA01',
  'P1',
  20,
  true,
  '{
    "exam_board": "Edexcel IAL",
    "subject": "Mathematics",
    "year": 2026,
    "term": "May",
    "paper_code": "WMA01",
    "variant": "P1",
    "total_marks": 20,
    "questions": [
      {"question_number":1,"question_label":"1(a)","title":"Completing the square and vertex coordinates","topic":"Algebra & Functions","max_marks":4,"model_answer":"2(x - 3)^2 - 7; vertex (3, -7)","marking_points":[{"code":"B1","description":"Factor a = 2","marks":1},{"code":"M1","description":"Attempt (x - 3)^2 form","marks":1},{"code":"A1","description":"2(x - 3)^2 - 7","marks":1},{"code":"B1","description":"Minimum point (3, -7)","marks":1}],"examiner_notes":"Follow through vertex from completed square."},
      {"question_number":2,"question_label":"2(b)","title":"Perpendicular bisector equation","topic":"Coordinate Geometry","max_marks":5,"model_answer":"3x + 2y - 11 = 0","marking_points":[{"code":"B1","description":"Midpoint (3, 1)","marks":1},{"code":"M1","description":"Gradient m1 = 2/3","marks":1},{"code":"M1","description":"Perpendicular gradient -3/2","marks":1},{"code":"M1","description":"Line equation substitution","marks":1},{"code":"A1","description":"3x + 2y - 11 = 0","marks":1}],"examiner_notes":"Require integer form ax + by + c = 0."},
      {"question_number":3,"question_label":"3","title":"Stationary points via differentiation","topic":"Differentiation & Integration","max_marks":6,"model_answer":"x = 2 (min) and x = -1 (max)","marking_points":[{"code":"M1","description":"Differentiate polynomial terms","marks":2},{"code":"M1","description":"Solve dy/dx = 0","marks":2},{"code":"A1","description":"Classify stationary points","marks":2}],"examiner_notes":"Accept sign-change test."},
      {"question_number":4,"question_label":"4","title":"Solving trigonometric equation on [0, 360)","topic":"Trigonometric Identities","max_marks":5,"model_answer":"theta = 30, 150, 210, 330 deg","marking_points":[{"code":"M1","description":"Reduce to sin^2(theta) = 1/4","marks":2},{"code":"A1","description":"30, 150 deg","marks":1},{"code":"A1","description":"210, 330 deg","marks":2}],"examiner_notes":"Deduct A1 for extra roots outside range."}
    ]
  }'::jsonb
where not exists (
  select 1 from public.marking_schemes
  where owner_id is null and paper_code = 'WMA01' and year = 2026 and term = 'May'
);

insert into public.marking_schemes (
  owner_id, exam_board, subject, year, term, paper_code, variant, total_marks, is_verified, scheme_json
)
select
  null,
  'Edexcel IAL',
  'Chemistry',
  2023,
  'Oct',
  'WCH12',
  'U2',
  18,
  true,
  '{
    "exam_board": "Edexcel IAL",
    "subject": "Chemistry",
    "year": 2023,
    "term": "Oct",
    "paper_code": "WCH12",
    "variant": "U2",
    "total_marks": 18,
    "questions": [
      {"question_number":1,"question_label":"1(a)","title":"Hess cycle enthalpy of formation","topic":"Energetics & Hess Cycles","max_marks":4,"model_answer":"dH = -142 kJ mol^-1","marking_points":[{"code":"M1","description":"Correct Hess cycle arrows","marks":1},{"code":"M1","description":"Sum combustion enthalpies","marks":2},{"code":"A1","description":"-142 kJ mol^-1","marks":1}],"examiner_notes":"Sign error loses final A1."},
      {"question_number":2,"question_label":"2(b)","title":"Nucleophilic substitution mechanism (SN2)","topic":"Organic Reaction Mechanisms","max_marks":5,"model_answer":"Curly arrow from OH- lone pair to C; C-Br bond to Br.","marking_points":[{"code":"B1","description":"Partial charges on C-Br","marks":1},{"code":"M1","description":"Arrow from OH- lone pair to C","marks":2},{"code":"M1","description":"Arrow from C-Br bond to Br","marks":2}],"examiner_notes":"Arrows must start on lone pair/bond."},
      {"question_number":3,"question_label":"3","title":"Standard cell potential calculation","topic":"Redox & Electrode Potentials","max_marks":4,"model_answer":"E_cell = +1.10 V","marking_points":[{"code":"M1","description":"Identify half-cells","marks":2},{"code":"A1","description":"+1.10 V","marks":2}],"examiner_notes":"Require + sign."},
      {"question_number":4,"question_label":"4","title":"Ligand exchange colour change","topic":"Transition Metal Ligands","max_marks":5,"model_answer":"Pale blue precipitate dissolves to deep blue [Cu(NH3)4(H2O)2]2+","marking_points":[{"code":"B1","description":"Pale blue precipitate with limited NH3","marks":2},{"code":"B1","description":"Deep blue solution in excess NH3","marks":1},{"code":"A1","description":"Balanced ligand exchange equation","marks":2}],"examiner_notes":"Ignore spectator ions."}
    ]
  }'::jsonb
where not exists (
  select 1 from public.marking_schemes
  where owner_id is null and paper_code = 'WCH12' and year = 2023 and term = 'Oct'
);


insert into public.marking_schemes (
  owner_id, exam_board, subject, year, term, paper_code, variant, total_marks, is_verified, scheme_json
)
select
  null,
  'CIE IGCSE',
  'Computer Science',
  2026,
  'May',
  '0478/21',
  'P2',
  75,
  true,
  '{
    "exam_board": "CIE IGCSE",
    "subject": "Computer Science",
    "year": 2026,
    "term": "May",
    "paper_code": "0478/21",
    "variant": "P2",
    "total_marks": 75,
    "questions": [
      {"question_number":1,"question_label":"1","title":"Validation check for range","topic":"Validation & Testing","max_marks":1,"model_answer":"D (range check)","marking_points":[{"code":"B1","description":"D","marks":1}],"examiner_notes":""},
      {"question_number":2,"question_label":"2","title":"Non-arithmetic operators","topic":"Algorithms & Operators","max_marks":4,"model_answer":">, <=, AND, NOT","marking_points":[{"code":"B1","description":">","marks":1},{"code":"B1","description":"<=","marks":1},{"code":"B1","description":"AND","marks":1},{"code":"B1","description":"NOT","marks":1}],"examiner_notes":"Order not important."},
      {"question_number":3,"question_label":"3","title":"Variable data types","topic":"Data Types","max_marks":3,"model_answer":"Age: integer; TelephoneNumber: string; Teenager: Boolean","marking_points":[{"code":"B1","description":"integer","marks":1},{"code":"B1","description":"string","marks":1},{"code":"B1","description":"Boolean","marks":1}],"examiner_notes":""},
      {"question_number":4,"question_label":"4","title":"Bubble sort pseudocode","topic":"Algorithm Design & Pseudocode","max_marks":4,"model_answer":"Last <- 50; Swap <- FALSE; FOR Index <- 1 TO Last - 1; UNTIL NOT Swap OR Last = 1","marking_points":[{"code":"B1","description":"50","marks":1},{"code":"B1","description":"FALSE","marks":1},{"code":"B1","description":"Index","marks":1},{"code":"B1","description":"NOT","marks":1}],"examiner_notes":""},
      {"question_number":5,"question_label":"5(a)","title":"Random number 1..1000","topic":"Algorithm Design & Pseudocode","max_marks":2,"model_answer":"GeneratedNumber <- RANDOM() * 999 + 1","marking_points":[{"code":"M1","description":"RANDOM() * 999 + 1","marks":1},{"code":"A1","description":"Assigned to GeneratedNumber","marks":1}],"examiner_notes":""},
      {"question_number":6,"question_label":"5(b)","title":"Substring and UCASE","topic":"String Manipulation","max_marks":3,"model_answer":"Temp <- UCASE(SUBSTRING(LastName, 1, 2))","marking_points":[{"code":"B1","description":"UCASE","marks":1},{"code":"B1","description":"SUBSTRING(LastName, 1, 2)","marks":1},{"code":"B1","description":"Assigned to Temp","marks":1}],"examiner_notes":""},
      {"question_number":7,"question_label":"5(c)","title":"Write Username.txt","topic":"File Handling","max_marks":3,"model_answer":"OPENFILE \"Username.txt\" FOR WRITE / WRITEFILE \"Username.txt\", NewUsername / CLOSEFILE \"Username.txt\"","marking_points":[{"code":"B1","description":"OPENFILE","marks":1},{"code":"B1","description":"WRITEFILE","marks":1},{"code":"B1","description":"CLOSEFILE","marks":1}],"examiner_notes":""},
      {"question_number":8,"question_label":"5(d)","title":"Verification checks","topic":"Validation & Testing","max_marks":4,"model_answer":"Double entry + Visual check","marking_points":[{"code":"B1","description":"Double entry (2)","marks":2},{"code":"B1","description":"Visual check (2)","marks":2}],"examiner_notes":"Verification checks only."},
      {"question_number":9,"question_label":"6","title":"Count-controlled and post-condition loops","topic":"Iteration & Control Flow","max_marks":4,"model_answer":"FOR...NEXT and REPEAT...UNTIL","marking_points":[{"code":"B1","description":"FOR loop (2)","marks":2},{"code":"B1","description":"REPEAT...UNTIL (2)","marks":2}],"examiner_notes":""},
      {"question_number":10,"question_label":"7","title":"Four pseudocode error corrections","topic":"Debugging & Pseudocode","max_marks":4,"model_answer":"Line 3 REAL; Line 9 <> -1 AND; Line 11 + Number; Line 16 Total/Counter","marking_points":[{"code":"B1","description":"Line 3","marks":1},{"code":"B1","description":"Line 9","marks":1},{"code":"B1","description":"Line 11","marks":1},{"code":"B1","description":"Line 16","marks":1}],"examiner_notes":""},
      {"question_number":11,"question_label":"8(a)","title":"Logic expression","topic":"Boolean Logic & Truth Tables","max_marks":3,"model_answer":"X = (A XOR B) OR (B AND NOT C)","marking_points":[{"code":"B1","description":"A XOR B","marks":1},{"code":"B1","description":"B AND NOT C","marks":1},{"code":"B1","description":"OR + X=","marks":1}],"examiner_notes":""},
      {"question_number":12,"question_label":"8(b)","title":"Truth table","topic":"Boolean Logic & Truth Tables","max_marks":4,"model_answer":"0,0,1,1,1,1,1,0","marking_points":[{"code":"B4","description":"8 correct=4, 6/7=3, 4/5=2, 2/3=1","marks":4}],"examiner_notes":""},
      {"question_number":13,"question_label":"9(a)(i)","title":"MemberName not unique","topic":"Databases & SQL","max_marks":1,"model_answer":"MemberName may repeat","marking_points":[{"code":"B1","description":"Not unique","marks":1}],"examiner_notes":""},
      {"question_number":14,"question_label":"9(a)(ii)","title":"Primary key","topic":"Databases & SQL","max_marks":1,"model_answer":"MemberID","marking_points":[{"code":"B1","description":"MemberID","marks":1}],"examiner_notes":""},
      {"question_number":15,"question_label":"9(b)","title":"SWIMMERS data types","topic":"Databases & SQL","max_marks":2,"model_answer":"Integer/Real, Date/Time, Text","marking_points":[{"code":"B1","description":"2 correct","marks":1},{"code":"B1","description":"3 correct","marks":1}],"examiner_notes":""},
      {"question_number":16,"question_label":"9(c)","title":"SQL SELECT query","topic":"Databases & SQL","max_marks":3,"model_answer":"SELECT MemberName FROM SWIMMERS WHERE Distance >= 1500;","marking_points":[{"code":"B1","description":"SELECT MemberName","marks":1},{"code":"B1","description":"FROM SWIMMERS","marks":1},{"code":"B1","description":"WHERE Distance >= 1500;","marks":1}],"examiner_notes":""},
      {"question_number":17,"question_label":"10(a)","title":"Highest of 6 numbers flowchart","topic":"Flowcharts","max_marks":6,"model_answer":"Max=0, Count=0, loop 6 inputs, output Max","marking_points":[{"code":"B6","description":"6 marking points","marks":6}],"examiner_notes":"Correct flowchart symbols required."},
      {"question_number":18,"question_label":"10(b)","title":"Positive validation in flowchart","topic":"Flowcharts & Validation","max_marks":3,"model_answer":"IS Number > 0? after INPUT Number looping back","marking_points":[{"code":"B3","description":"3 marking points","marks":3}],"examiner_notes":""},
      {"question_number":19,"question_label":"11","title":"Function Power and call","topic":"Procedures & Functions","max_marks":5,"model_answer":"FUNCTION Power(...) RETURNS INTEGER ... Value <- Power(A, B)","marking_points":[{"code":"B5","description":"5 marking points","marks":5}],"examiner_notes":""},
      {"question_number":20,"question_label":"12","title":"Weather station sunshine scenario program","topic":"Scenario Programming (15-mark)","max_marks":15,"model_answer":"AO2 (9) + AO3 (6) using Sunshine[] and MonthDays[]","marking_points":[{"code":"AO2","description":"Techniques and data structures (max 9)","marks":9},{"code":"AO3","description":"Comments, identifiers, logic, accuracy (max 6)","marks":6}],"examiner_notes":""}
    ]
  }'::jsonb
where not exists (
  select 1 from public.marking_schemes
  where owner_id is null and paper_code = '0478/21' and year = 2026 and term = 'May'
);
