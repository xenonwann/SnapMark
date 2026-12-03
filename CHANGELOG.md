# SnapMark Changelog

## v1.0.0 — Phases 1–5 Complete Baseline (`v1.0-phase5-baseline`)

### Core Features Implemented
- **Phase 1 — Next.js App Router UI & Multi-Page Scanner**:
  - Academic light + dark mode UI (`SnapMarkApp.jsx`) with collapsible sidebar, frosted-glass profile menu, and responsive mobile layout.
  - Multi-page exam submission tray (up to 30 pages, drag-and-drop & arrow reordering) supporting PDF/PNG/JPG uploads and Live Webcam Document Scanner (`webcamScanner.js`) with grayscale & histogram auto-contrast cleanup.
  - Two-layer VS Code-style Subject / Paper-Variant folder explorer (`FoldersView.jsx`).
  - Interactive split-screen Results Viewer (`ResultsView.jsx`) with normalized `[0, 1]` bounding-box overlays, zoom, page switcher, fullscreen mode, and orange low-confidence flags (`needs_review`) with manual resolution buttons.
  - Student Progress Linear Regression chart & Chapter Mastery bars (`ProgressView.jsx`) plus UI-only Teacher demo portal and Exam Board switcher (`Edexcel IAL`, `CIE IAL`, `CIE IGCSE`, `Edexcel IGCSE`, `CIE O-Level`).
- **Phase 2 — Supabase Backend & Auth Scaffold**:
  - Idempotent SQL setup (`supabase/schema.sql`) with 8 RLS-protected tables, auto-provisioned starter folders on signup, and private `answer-sheets` storage bucket.
  - Email + Password Auth modal & `/login` route (`AuthModal.jsx`, `@supabase/ssr`) with automatic Demo Mode fallback when env vars are unset.
- **Phase 3 — Marking Scheme PDF-to-JSON Parser & Verification**:
  - Pre-verified structured JSON schemes (`WPH13`, `WMA01`, `WCH12`, and CIE IGCSE `0478/21`) plus server-side Gemini PDF/image parsing (`POST /api/marking-schemes/parse`) and interactive visual/raw JSON verification modal (`MarkingSchemeModal.jsx`).
- **Phase 4 — Server-Side Gemini Identification & Multi-Page Grading**:
  - `POST /api/papers/identify` and `POST /api/papers/grade` using `@google/genai` (`v1beta` Interactions API) with Free-Tier fallback chain (`gemini-4-hydrogen` → `gemini-3.8-flash` → `gemini-3.5-flash-lite`), per-question marking point breakdown, `[0, 1]` bounding boxes, and `needs_review` confidence flags.
- **Phase 5 — End-to-End Persistence & Pitch-Day Optimizations**:
  - Client-side image compression (`compressImageFile`) before multi-page upload.
  - Full Postgres + Storage persistence (`GET/POST /api/submissions` and `POST /api/submissions/[id]/resolve`) syncing results, signed page URLs, flag resolutions, and live `progress_snapshots` (with automatic `localStorage` fallback in Demo Mode).
  - Live regression chart & chapter mastery aggregation (`buildLiveSubjectsData`).
