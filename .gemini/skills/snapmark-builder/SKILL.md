---
name: snapmark-builder
description: Builds SnapMark in small phases using Next.js App Router, Supabase free tier, and Gemini server-side routes with minimal manual work.
---

# SnapMark Builder Skill

Follow these rules when building and extending SnapMark:

1. **Direct Workspace Edits**: Edit and create files directly on disk rather than dumping long manual copy-paste snippets. Keep responses concise, structured, and focused on the current phase.
2. **Strict Free-Tier Architecture**:
   - **Frontend**: Next.js App Router (JavaScript only, no TypeScript) with custom CSS (`src/app/globals.css`, clean academic light + dark mode).
   - **Backend & Auth**: Supabase free tier (Email+Password Auth, Postgres with Row Level Security, private Storage bucket `answer-sheets`).
   - **AI Engine**: Google Gemini API invoked exclusively from Next.js server-side Route Handlers (`src/app/api/...`) using `GEMINI_API_KEY`. Never expose `GEMINI_API_KEY` or secret keys to client components.
3. **PowerShell Compatibility on Windows**:
   - Always use PowerShell-compatible commands.
   - When PowerShell execution policy blocks `.ps1` shims, invoke `npm.cmd` and `npx.cmd` instead of `npm` and `npx`.
4. **Prototype Conversion Fidelity**:
   - When converting HTML/CSS/JS prototype files into Next.js App Router components (`'use client'` where needed), preserve the exact layout, CSS tokens (light + `body.dark`), two-layer folder explorer, split-screen results viewer with orange low-confidence flags, linear regression progress chart, and interactive features without regressions.
   - Keep browser-only APIs (`document`, `window`, `navigator.mediaDevices`, `URL.createObjectURL`, `File`) strictly inside `useEffect` or client event handlers.
5. **Phased Execution**:
   - **Phase 1**: Next.js App Router scaffold + full UI (`SnapMarkApp.jsx`), multi-page webcam/file scanner (`webcamScanner.js`, up to 30 pages), two-layer folders, split-screen results with orange flags, and progress regression chart.
   - **Phase 2**: Supabase setup (Email+Password Auth login/register, Postgres schema + RLS policies, private `answer-sheets` storage bucket).
   - **Phase 3**: Marking scheme PDF-to-JSON parser & verification flow.
   - **Phase 4**: Server-side Gemini API routes for paper identification, multi-page grading, and normalized `[0, 1]` bounding-box annotation generation.
   - **Phase 5**: End-to-end persistence (saving results, annotations, flag resolutions, and real progress snapshots to Supabase).
