'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CLASS_STUDENTS,
  INITIAL_FOLDERS,
  INITIAL_HISTORY,
  MAX_EXAM_PAGES,
  SUBJECTS_DATA,
  createDemoPaperFile,
  createDemoQuestions,
  getSubjectComponents
} from '@/lib/mockData';
import { buildLiveSubjectsData, computeChapterMastery } from '@/lib/progress';
import { summarizeQuestions } from '@/lib/regression';
import {
  PREVERIFIED_SCHEMES,
  findMatchingScheme
} from '@/lib/markingScheme';
import { isPdfFile, renderPdfFileToQueuedPages } from '@/lib/pdfRenderer';
import {
  buildQueuedPageFromFile,
  compressImageFile,
  revokePagePreview
} from '@/lib/webcamScanner';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSupabaseConfig } from '@/lib/supabase/config';
import {
  createSubjectFolderDb,
  createVariantFolderDb,
  fetchUserFolders,
  fetchUserProfile,
  updateUserProfile
} from '@/lib/supabase/db';
import { uploadAnswerSheetBatch } from '@/lib/supabase/storage';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import HomeView from './HomeView';
import FoldersView from './FoldersView';
import GraderView from './GraderView';
import ResultsView from './ResultsView';
import ProgressView from './ProgressView';
import ProfileView from './ProfileView';
import AuthModal from './AuthModal';
import MarkingSchemeModal from './MarkingSchemeModal';

const CUSTOM_SCHEMES_STORAGE_KEY = 'snapmark_custom_schemes_v1';
const LOCAL_SUBMISSIONS_STORAGE_KEY = 'snapmark_submissions_v1';
const SEED_HISTORY_IDS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

function loadLocalSubmissions() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_SUBMISSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalSubmissions(historyItems = []) {
  if (typeof window === 'undefined') return;
  try {
    const customOnly = historyItems
      .filter((item) => item && !SEED_HISTORY_IDS.has(item.id) && item.persisted !== 'supabase')
      .slice(0, 30)
      .map((item) => ({
        ...item,
        pages: (item.pages || []).map((pg) => ({
          ...pg,
          previewUrl:
            pg.previewUrl && !pg.previewUrl.startsWith('blob:') ? pg.previewUrl : null
        }))
      }));
    window.localStorage.setItem(LOCAL_SUBMISSIONS_STORAGE_KEY, JSON.stringify(customOnly));
  } catch {
    // Ignore storage quota errors.
  }
}

const DEFAULT_DETECT = {
  kind: '',
  icon: '📄',
  title: 'Waiting for your paper',
  sub: 'Upload or scan your paper and we will find the subject, year and paper code for you.',
  msLabel: 'Marking scheme: from the SnapMark database'
};

export default function SnapMarkApp() {
  const [role, setRole] = useState('student');
  const [board, setBoard] = useState('Edexcel IAL');
  const [studentName, setStudentName] = useState('Kaung Sett Hein');
  const [studentEmail, setStudentEmail] = useState('kaung.setthein@student.edu');
  const [darkMode, setDarkMode] = useState(false);

  const [currentView, setCurrentView] = useState('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileFocusSection, setProfileFocusSection] = useState(null);

  const [folders, setFolders] = useState(INITIAL_FOLDERS);
  const [selectedFolderId, setSelectedFolderId] = useState('f-math');
  const [selectedVariantId, setSelectedVariantId] = useState('v-p1');
  const [creatingSubjectFolder, setCreatingSubjectFolder] = useState(false);
  const [creatingVariantForFolderId, setCreatingVariantForFolderId] = useState(null);

  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [progressSnapshots, setProgressSnapshots] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('Mathematics');
  const [selectedComp, setSelectedComp] = useState('P1');

  const [queuedPages, setQueuedPages] = useState([]);
  const [paperDetails, setPaperDetails] = useState({
    subject: '',
    year: '',
    term: '',
    paper: '',
    paperCode: 'WPH13'
  });
  const [detectState, setDetectState] = useState(DEFAULT_DETECT);
  const [markingSchemes, setMarkingSchemes] = useState(PREVERIFIED_SCHEMES);
  const [activeMarkingSchemeId, setActiveMarkingSchemeId] = useState(PREVERIFIED_SCHEMES[0].id);
  const [msModalState, setMsModalState] = useState({
    isOpen: false,
    tab: 'library',
    file: null
  });
  const [teacherStudentName, setTeacherStudentName] = useState('');

  const [activeResult, setActiveResult] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState({
    active: false,
    completedPages: 0,
    totalPages: 0,
    message: ''
  });
  const [detectedCandidateName, setDetectedCandidateName] = useState('');

  const [authUser, setAuthUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const { configured: supabaseConfigured } = getSupabaseConfig();

  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const toastTimerRef = useRef(null);
  const detectSeqRef = useRef(0);
  const scanTimerRef = useRef(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastVisible(false), 2800);
  };

  useEffect(() => {
    document.body.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const syncUserWorkspace = async (user) => {
    if (!user) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const metaName = user.user_metadata?.full_name;
    const metaBoard = user.user_metadata?.exam_board;
    if (metaName) setStudentName(metaName);
    if (user.email) setStudentEmail(user.email);
    if (metaBoard) setBoard(metaBoard);

    try {
      const profile = await fetchUserProfile(supabase, user.id);
      if (profile) {
        if (profile.full_name) setStudentName(profile.full_name);
        if (profile.email) setStudentEmail(profile.email);
        if (profile.exam_board) setBoard(profile.exam_board);
      }

      const dbFolders = await fetchUserFolders(supabase, user.id);
      if (dbFolders.length > 0) {
        setFolders(dbFolders);
        setSelectedFolderId(dbFolders[0].id);
        setSelectedVariantId(dbFolders[0].variants[0]?.id || null);
      }

      const subRes = await fetch('/api/submissions');
      const subPayload = await subRes.json();
      if (subRes.ok && subPayload?.ok && subPayload.source === 'supabase') {
        if (Array.isArray(subPayload.submissions) && subPayload.submissions.length > 0) {
          setHistory(subPayload.submissions);
        }
        if (Array.isArray(subPayload.snapshots)) {
          setProgressSnapshots(subPayload.snapshots);
        }
      }
    } catch {
      // Schema might not be applied yet; keep local folders smoothly.
    }
  };

  useEffect(() => {
    const localSaved = loadLocalSubmissions();
    if (localSaved.length > 0) {
      setHistory([...localSaved, ...INITIAL_HISTORY]);
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return undefined;

    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const user = data?.user || null;
      setAuthUser(user);
      if (user) syncUserWorkspace(user);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user || null;
      setAuthUser(user);
      if (user) {
        syncUserWorkspace(user);
      } else {
        setStudentName('Kaung Sett Hein');
        setStudentEmail('kaung.setthein@student.edu');
        setFolders(INITIAL_FOLDERS);
        setSelectedFolderId('f-math');
        setSelectedVariantId('v-p1');
        setProgressSnapshots([]);
        const saved = loadLocalSubmissions();
        setHistory(saved.length > 0 ? [...saved, ...INITIAL_HISTORY] : INITIAL_HISTORY);
      }
    });

  return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const refreshMarkingSchemes = async () => {
    let localCustom = [];
    try {
      const raw = window.localStorage.getItem(CUSTOM_SCHEMES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) localCustom = parsed;
      }
    } catch {
      // Ignore storage errors.
    }

    try {
      const res = await fetch('/api/marking-schemes');
      const payload = await res.json();
      const serverSchemes = Array.isArray(payload?.schemes)
        ? payload.schemes
        : PREVERIFIED_SCHEMES;
      const seenIds = new Set(serverSchemes.map((s) => s.id));
      const merged = [
        ...localCustom.filter((s) => !seenIds.has(s.id)),
        ...serverSchemes
      ];
      setMarkingSchemes(merged);
    } catch {
      setMarkingSchemes([...localCustom, ...PREVERIFIED_SCHEMES]);
    }
  };

  useEffect(() => {
    refreshMarkingSchemes();
  }, [authUser]);

  useEffect(() => {
    const matched = findMatchingScheme(markingSchemes, {
      paperCode: paperDetails.paperCode,
      subject: paperDetails.subject,
      year: paperDetails.year,
      term: paperDetails.term,
      examBoard: board
    });
    if (matched) {
      setActiveMarkingSchemeId(matched.id);
    }
  }, [
    paperDetails.paperCode,
    paperDetails.subject,
    paperDetails.year,
    paperDetails.term,
    board,
    markingSchemes
  ]);

  useEffect(() => {
  return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    };
  }, []);

  const isTeacher = role === 'teacher';
  const displayName = isTeacher ? 'Reed Richards' : studentName;
  const displayRole = isTeacher ? 'Teacher' : 'Student';
  const initials = isTeacher
    ? 'RR'
    : studentName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('') || 'KS';

  const topbarTitles = {
    home: 'Home',
    folders: 'Subjects and Folders',
    grader: 'SnapMarker — Past Paper Grader',
    results: 'Grading Results',
    progress: isTeacher ? 'Class & Student Progress' : 'Subject Progress',
    profile: 'Profile & Settings'
  };

  const navigateTo = (view) => {
    setCurrentView(view);
    setMobileOpen(false);
  };

  const detectFromFilename = (fileName, forceMatch = false) => {
    const cieHit = fileName.match(/(0478|9702|9709|9701|0580)[_/-]?(\d{2})/i);
    if (cieHit) {
      const code = `${cieHit[1]}/${cieHit[2]}`;
      const subj = cieHit[1] === '0478' ? 'Computer Science' : cieHit[1] === '0580' ? 'Mathematics' : 'Physics';
      const yr = (fileName.match(/20\d{2}/) || ['2026'])[0];
      const tm = (fileName.match(/jan|may|jun|oct|nov/i) || ['May'])[0].toLowerCase();
      const term = tm.startsWith('jun') || tm.startsWith('may') ? 'May' : tm.startsWith('jan') ? 'Jan' : 'Oct';
      return { found: true, subject: subj, year: yr, term, paper: `P${cieHit[2][0] || '2'}`, paperCode: code };
    }

    const edHit = (fileName.match(/W(PH|MA|CH)\d{2}/i) || [])[0];
    const code = edHit ? edHit.toUpperCase() : forceMatch ? 'WPH13' : null;
    if (code) {
      const subjMap = { PH: 'Physics', MA: 'Mathematics', CH: 'Chemistry' };
      const subj = subjMap[code.slice(1, 3)] || 'Physics';
      const yr = (fileName.match(/20\d{2}/) || ['2024'])[0];
      const tm = (fileName.match(/jan|may|oct/i) || ['Oct'])[0];
      const term = tm[0].toUpperCase() + tm.slice(1).toLowerCase();
      return { found: true, subject: subj, year: yr, term, paper: code, paperCode: code };
    }
    return { found: false };
  };

  const runDetection = async (firstPage, forceMatch = false) => {
    const seq = ++detectSeqRef.current;
    const fileName = typeof firstPage === 'string' ? firstPage : firstPage?.name || '';
    const fileObj = typeof firstPage === 'object' ? firstPage?.file : null;

    setDetectedCandidateName('');
    setDetectState({
      kind: '',
      icon: '⏳',
      title: 'Reading your paper with Gemini AI...',
      sub: 'Looking for the subject, year, term, paper code, and candidate name.',
      msLabel: 'Marking scheme: checking database...'
    });

    if (fileObj && firstPage?.source !== 'demo') {
      try {
        const fd = new FormData();
        fd.append('file', fileObj);
        fd.append('boardHint', board);

        const res = await fetch('/api/papers/identify', { method: 'POST', body: fd });
        const payload = await res.json();
        if (seq !== detectSeqRef.current) return;

        if (res.ok && payload?.ok && payload.metadata?.found) {
          const m = payload.metadata;
          if (m.candidate_name) {
            setDetectedCandidateName(m.candidate_name);
            if (isTeacher && !teacherStudentName.trim()) {
              setTeacherStudentName(m.candidate_name);
            }
          }
          setPaperDetails({
            subject: m.subject || '',
            year: m.year || '',
            term: m.term || '',
            paper: m.variant || m.paper_code || '',
            paperCode: m.paper_code || ''
          });
          setDetectState({
            kind: 'found',
            icon: '✅',
            title: `Found: ${m.subject || 'Paper'} / ${m.year || '—'} / ${m.term || '—'} / ${m.paper_code || m.variant}`,
            sub: `Identified by Gemini (${payload.model}).${m.candidate_name ? ` Candidate: ${m.candidate_name}.` : ''} Not right? Edit details.`,
            msLabel: 'Marking scheme: matched from SnapMark library'
          });
          return;
        }
      } catch {
        if (seq !== detectSeqRef.current) return;
      }
    }

    if (seq !== detectSeqRef.current) return;
    const fallback = detectFromFilename(fileName, forceMatch);
    if (fallback.found) {
      setPaperDetails({
        subject: fallback.subject,
        year: fallback.year,
        term: fallback.term,
        paper: fallback.paper,
        paperCode: fallback.paperCode
      });
      setDetectState({
        kind: 'found',
        icon: '✅',
        title: `Found: ${fallback.subject} / ${fallback.year} / ${fallback.term} / ${fallback.paperCode}`,
        sub: 'Marking scheme matched from filename. Not right? Edit the details.',
        msLabel: 'Marking scheme: from the SnapMark database'
      });
    } else {
      setPaperDetails({
        subject: '',
        year: '',
        term: '',
        paper: '',
        paperCode: ''
      });
      setDetectState({
        kind: 'fail',
        icon: '⚠️',
        title: 'We could not read the paper details',
        sub: 'Enter them below, or upload your own marking scheme.',
        msLabel: 'Marking scheme: not found yet'
      });
    }
  };

  const appendPagesToQueue = (newPages, toastPrefix = 'Added') => {
    const remaining = Math.max(0, MAX_EXAM_PAGES - queuedPages.length);
    if (remaining <= 0) {
      newPages.forEach(revokePagePreview);
      showToast(`Submission limit is ${MAX_EXAM_PAGES} pages.`);
      return;
    }

    const accepted = newPages.slice(0, remaining);
    const rejected = newPages.slice(remaining);
    rejected.forEach(revokePagePreview);

    const nextQueue = [...queuedPages, ...accepted];
    setQueuedPages(nextQueue);

    if (rejected.length > 0) {
      showToast(
        `${toastPrefix} ${accepted.length} page(s). Limit of ${MAX_EXAM_PAGES} pages reached.`
      );
    } else {
      showToast(`${toastPrefix} ${accepted.length} page(s). Total: ${nextQueue.length}`);
    }

    if (queuedPages.length === 0 && accepted[0]) {
      runDetection(accepted[0], accepted[0].source === 'webcam');
    }
  };

  const isPreviewUrlInUse = (url) => {
    if (!url) return false;
    if ((activeResult?.pages || []).some((pg) => pg?.previewUrl === url)) return true;
    return history.some((item) => (item?.pages || []).some((pg) => pg?.previewUrl === url));
  };

  const safeRevokePagePreview = (page) => {
    if (!page?.previewUrl || isPreviewUrlInUse(page.previewUrl)) return;
    revokePagePreview(page);
  };

  const handleAddFiles = async (files) => {
    let remaining = Math.max(0, MAX_EXAM_PAGES - queuedPages.length);
    if (remaining <= 0) {
      showToast(`Submission limit is ${MAX_EXAM_PAGES} pages.`);
      return;
    }

    const built = [];
    for (const file of files) {
      if (remaining <= 0) break;
      if (isPdfFile(file)) {
        showToast('Rendering PDF pages for preview...');
        try {
          const pdfPages = await renderPdfFileToQueuedPages(file, { maxPages: remaining });
          if (pdfPages.length > 0) {
            built.push(...pdfPages);
            remaining = Math.max(0, remaining - pdfPages.length);
            continue;
          }
        } catch {
          // Fall back to keeping raw PDF file queued if client rendering fails.
        }
      }
      const processed = await compressImageFile(file);
      built.push(buildQueuedPageFromFile(processed, 'upload'));
      remaining = Math.max(0, remaining - 1);
    }

    if (built.length > 0) {
      appendPagesToQueue(built, 'Added');
    }
  };

  const handleAddWebcamPages = (pages) => {
    appendPagesToQueue(pages, 'Captured');
  };

  const handleLoadDemoPaper = () => {
    queuedPages.forEach(safeRevokePagePreview);
    const demoFile = createDemoPaperFile();
    const demoPage = buildQueuedPageFromFile(demoFile, 'demo');
    setQueuedPages([demoPage]);
    setPaperDetails({
      subject: 'Physics',
      year: '2024',
      term: 'Oct',
      paper: 'WPH13',
      paperCode: 'WPH13'
    });
    setSelectedFolderId('f-phys');
    setSelectedVariantId('v-u3');
    if (isTeacher && !teacherStudentName.trim()) {
      setTeacherStudentName(studentName);
    }
    setDetectState({
      kind: 'found',
      icon: '✅',
      title: 'Demo paper loaded: Physics / 2024 / Oct / WPH13',
      sub: 'Sample paper and marking scheme are ready. Click Scan below to load the demo results.',
      msLabel: 'Marking scheme: built-in demo data'
    });
    showToast('Demo paper loaded. Click Scan to view sample results.');
  };

  const handleMoveQueuedPage = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= queuedPages.length) return;
    setQueuedPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleReorderQueuedPages = (fromIdx, toIdx) => {
    setQueuedPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleRemoveQueuedPage = (id) => {
    setQueuedPages((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) safeRevokePagePreview(target);
      const next = prev.filter((p) => p.id !== id);
      if (next.length === 0) {
        setDetectState(DEFAULT_DETECT);
      }
      return next;
    });
  };

  const handleClearQueuedPages = () => {
    queuedPages.forEach(safeRevokePagePreview);
    setQueuedPages([]);
    setDetectState(DEFAULT_DETECT);
  };

  const handleStartScan = async () => {
    if (queuedPages.length === 0) {
      showToast('Upload or scan your paper first.');
      return;
    }
    if (detectState.kind === 'fail' && !paperDetails.subject.trim()) {
      showToast('We could not read the paper. Enter the details first.');
      return;
    }

    let candidateName = (detectedCandidateName || studentName).toUpperCase();
    if (isTeacher) {
      const typed = teacherStudentName.trim();
      if (!typed) {
        showToast('Please enter the student’s name before scanning.');
        return;
      }
      candidateName = typed.toUpperCase();
    }

    const targetFolder = folders.find((f) => f.id === selectedFolderId) || folders[0];
    const subj = paperDetails.subject.trim() || targetFolder?.name || 'Physics';
    const yr = paperDetails.year.trim() || '2026';
    const term = paperDetails.term.trim() || 'May';
    const paper = paperDetails.paperCode.trim() || paperDetails.paper.trim() || 'U3';
    const fullLabel = `${yr} / ${term} / ${paper}`;
    const headerLabel = `${subj}/${yr}/${term}/${paper}`;

    const submissionPages = queuedPages.map((pg) => ({
      id: pg.id,
      name: pg.name,
      mimeType: pg.mimeType || pg.file?.type || 'application/octet-stream',
      isImage: pg.isImage,
      previewUrl: pg.previewUrl
    }));

    const newId = `h-${Date.now()}`;
    const isDemoSubmission = queuedPages.every((pg) => pg.source === 'demo');

    setActiveResult({
      id: newId,
      sessionKey: newId,
      historyId: newId,
      headerLabel,
      titleLabel: isTeacher ? `${headerLabel} • Student: ${candidateName}` : headerLabel,
      candidateLabel: `CANDIDATE: ${candidateName}`,
      questions: [],
      pages: submissionPages
    });

    setScanProgress({
      active: !isDemoSubmission,
      completedPages: 0,
      totalPages: submissionPages.length,
      message: 'Sending pages to Gemini AI...'
    });
    setIsScanning(true);
    navigateTo('results');

    const supabase = authUser ? createSupabaseBrowserClient() : null;
    const storageSubmissionId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sub-${Date.now()}`;

    const uploadPromise =
      supabase && authUser && !isDemoSubmission
        ? uploadAnswerSheetBatch(supabase, {
            userId: authUser.id,
            submissionId: storageSubmissionId,
            queuedPages
          }).catch(() => [])
        : Promise.resolve([]);

    if (isDemoSubmission) {
      const questions = createDemoQuestions(queuedPages.length);
      const summary = summarizeQuestions(questions);
      const newHistoryItem = {
        id: newId,
        paperLabel: fullLabel,
        subject: targetFolder ? targetFolder.name : subj,
        folderId: selectedFolderId,
        variantId: selectedVariantId,
        completedDate: '02 Dec 2026',
        marks: `${summary.awarded}/${summary.available}`,
        percent: summary.percent,
        grade: summary.grade,
        correct: summary.correctCount,
        incorrect: summary.incorrectCount,
        questions,
        pages: submissionPages
      };
      setHistory((prev) => [newHistoryItem, ...prev]);
      setActiveResult((prev) => (prev ? { ...prev, questions } : prev));

      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
      scanTimerRef.current = setTimeout(() => {
        setIsScanning(false);
        showToast(
          isTeacher
            ? `Marking complete! Logged to ${candidateName}.`
            : 'Marking complete! Saved to folder.'
        );
      }, 1200);
      return;
    }

    try {
      const activeScheme =
        markingSchemes.find((s) => s.id === activeMarkingSchemeId) || null;
      const fd = new FormData();
      queuedPages.forEach((pg) => {
        if (pg.file) fd.append('pages', pg.file);
      });
      if (activeScheme) {
        fd.append('markingScheme', JSON.stringify(activeScheme));
      }
      fd.append(
        'metadata',
        JSON.stringify({
          examBoard: board,
          subject: subj,
          year: yr,
          term,
          paperCode: paper,
          variant: paperDetails.paper,
          candidateName
        })
      );

      const res = await fetch('/api/papers/grade?stream=1', {
        method: 'POST',
        body: fd
      });

      const contentType = res.headers.get('content-type') || '';
      let payload = null;

      if (contentType.includes('application/x-ndjson') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const handleStreamEvent = (evt) => {
          if (!evt || typeof evt !== 'object') return;
          if (evt.type === 'progress') {
            const partialQuestions = Array.isArray(evt.questions) ? evt.questions : [];
            const candUpper = (evt.candidateName || candidateName).toUpperCase();
            setIsScanning(false);
            setActiveResult((prev) => ({
              id: prev?.id || newId,
              sessionKey: prev?.sessionKey || newId,
              historyId: prev?.historyId || newId,
              headerLabel,
              titleLabel: isTeacher ? `${headerLabel} • Student: ${candUpper}` : headerLabel,
              candidateLabel: `CANDIDATE: ${candUpper}`,
              questions: partialQuestions,
              pages: submissionPages,
              totalPages: evt.totalPages || submissionPages.length,
              model: evt.model || prev?.model,
              summaryNotes: evt.summaryNotes || prev?.summaryNotes
            }));
            setScanProgress({
              active: evt.completedBatches < evt.totalBatches,
              completedPages: evt.completedPages || 0,
              totalPages: evt.totalPages || submissionPages.length,
              message: `Live grading: ${evt.completedPages || 0} / ${evt.totalPages || submissionPages.length} pages ready...`
            });
          } else if (evt.type === 'status') {
            setScanProgress((prev) => ({
              ...prev,
              active: true,
              message: evt.message || prev.message
            }));
          } else if (evt.type === 'done') {
            payload = evt;
          } else if (evt.type === 'error') {
            throw new Error(evt.error || 'Gemini grading failed.');
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            handleStreamEvent(JSON.parse(trimmed));
          }
        }
        const trailing = buffer.trim();
        if (trailing) {
          handleStreamEvent(JSON.parse(trailing));
        }
      } else {
        payload = await res.json();
      }

      const uploadedPages = await uploadPromise;

      if (!res.ok || !payload?.ok) {
        throw new Error(payload?.error || 'Gemini grading failed.');
      }

      let gradedQuestions = Array.isArray(payload.questions) ? payload.questions : [];
      const originalExtrasByKey = new Map(
        gradedQuestions.map((q) => [`${q.n}::${q.label}`, q.extraBoxes || []])
      );
      const summary = payload.summary || summarizeQuestions(gradedQuestions);
      const finalCand = (payload.candidateName || candidateName).toUpperCase();
      const targetSubject = targetFolder ? targetFolder.name : subj;
      const targetVariant =
        targetFolder?.variants?.find((v) => v.id === selectedVariantId)?.name ||
        paperDetails.paper ||
        'General';

      let persistedId = newId;
      let persistedMode = 'local';

      try {
        const saveRes = await fetch('/api/submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            submission: {
              id: supabase && authUser ? storageSubmissionId : newId,
              subjectFolderId: selectedFolderId,
              paperFolderId: selectedVariantId,
              markingSchemeId: activeScheme?.id || null,
              examBoard: board,
              subject: targetSubject,
              year: yr,
              term,
              paperCode: paper,
              paperLabel: fullLabel,
              variant: targetVariant,
              candidateName: finalCand,
              pageCount: payload.totalPages || submissionPages.length
            },
            pages: uploadedPages,
            questions: gradedQuestions
          })
        });
        const savePayload = await saveRes.json();
        if (saveRes.ok && savePayload?.ok) {
          persistedId = savePayload.submissionId || persistedId;
          persistedMode = savePayload.persisted || 'local';
          if (Array.isArray(savePayload.questions) && savePayload.questions.length > 0) {
            gradedQuestions = savePayload.questions.map((sq, idx) => ({
              ...sq,
              extraBoxes:
                originalExtrasByKey.get(`${sq.n}::${sq.label}`) ||
                gradedQuestions[idx]?.extraBoxes ||
                []
            }));
          }
          if (savePayload.snapshot) {
            setProgressSnapshots((prev) => [...prev, savePayload.snapshot]);
          }
        }
      } catch {
        // Non-blocking fallback to local state if persistence call fails.
      }

      const newHistoryItem = {
        id: persistedId,
        paperLabel: fullLabel,
        subject: targetSubject,
        folderId: selectedFolderId,
        variantId: selectedVariantId,
        completedDate: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }),
        createdAt: new Date().toISOString(),
        marks: `${summary.awarded}/${summary.available}`,
        percent: summary.percent,
        grade: summary.grade,
        correct: summary.correctCount,
        incorrect: summary.incorrectCount,
        questions: gradedQuestions,
        pages: submissionPages,
        totalPages: payload.totalPages,
        model: payload.model,
        summaryNotes: payload.summaryNotes,
        persisted: persistedMode
      };

      setHistory((prev) => {
        const next = [newHistoryItem, ...prev];
        if (persistedMode !== 'supabase') saveLocalSubmissions(next);
        return next;
      });
      setActiveResult({
        id: persistedId,
        sessionKey: newId,
        historyId: persistedId,
        headerLabel,
        titleLabel: isTeacher ? `${headerLabel} • Student: ${finalCand}` : headerLabel,
        candidateLabel: `CANDIDATE: ${finalCand}`,
        questions: gradedQuestions,
        pages: submissionPages,
        totalPages: payload.totalPages,
        model: payload.model,
        summaryNotes: payload.summaryNotes
      });
      setScanProgress({ active: false, completedPages: 0, totalPages: 0, message: '' });
      setIsScanning(false);
      showToast(
        `Graded with Gemini (${payload.model}): ${summary.awarded}/${summary.available} (${summary.percent}%)${
          persistedMode === 'supabase' ? ' • Saved to Supabase' : ''
        }`
      );
    } catch (err) {
      setScanProgress({ active: false, completedPages: 0, totalPages: 0, message: '' });
      setIsScanning(false);
      navigateTo('grader');
      showToast(err?.message || 'Could not grade paper. Please retry.');
    }
  };

  const handleOpenHistoryItem = (historyId) => {
    const item = history.find((h) => h.id === historyId);
    if (!item) return;

    const questions =
      item.questions && item.questions.length > 0 ? item.questions : createDemoQuestions(2);

    setActiveResult({
      id: `${item.id}-view`,
      historyId: item.id,
      headerLabel: item.paperLabel,
      titleLabel: `${item.subject} (${item.paperLabel})`,
      candidateLabel: `CANDIDATE: ${(item.candidateName || studentName).toUpperCase()}`,
      questions,
      pages: item.pages || [],
      totalPages: item.totalPages,
      model: item.model,
      summaryNotes: item.summaryNotes
    });
    setIsScanning(false);
    navigateTo('results');
  };

  const handleResolveQuestion = (questionId, verdict) => {
    if (!activeResult) return;

    const targetQ = activeResult.questions.find((q) => q.id === questionId);
    const updatedQuestions = activeResult.questions.map((q) => {
      if (q.id !== questionId) return q;
      return {
        ...q,
        needs_review: false,
        st: verdict,
        aw: verdict === 'correct' ? q.av : 0
      };
    });

    setActiveResult((prev) => (prev ? { ...prev, questions: updatedQuestions } : prev));

    const summary = summarizeQuestions(updatedQuestions);
    const updatedMastery = computeChapterMastery(updatedQuestions);

    setHistory((prev) => {
      const next = prev.map((h) =>
        h.id === activeResult.historyId
          ? {
              ...h,
              marks: `${summary.awarded}/${summary.available}`,
              percent: summary.percent,
              grade: summary.grade,
              correct: summary.correctCount,
              incorrect: summary.incorrectCount,
              questions: updatedQuestions
            }
          : h
      );
      saveLocalSubmissions(next);
      return next;
    });

    setProgressSnapshots((prev) =>
      prev.map((snap) =>
        snap.submission_id === activeResult.historyId
          ? { ...snap, percentage: summary.percent, chapter_mastery: updatedMastery }
          : snap
      )
    );

    fetch(`/api/submissions/${encodeURIComponent(activeResult.historyId)}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId,
        questionNumber: targetQ?.n,
        verdict
      })
    }).catch(() => {
      // Optimistic local state already updated.
    });

    if (!updatedQuestions.some((q) => q.needs_review)) {
      showToast('All flags reviewed. Your total is final.');
    }
  };

  const handleCommitCreateSubject = async (rawName) => {
    const name = (rawName || '').trim();
    setCreatingSubjectFolder(false);
    if (!name) return;

    const supabase = authUser ? createSupabaseBrowserClient() : null;
    if (supabase && authUser) {
      try {
        const created = await createSubjectFolderDb(supabase, authUser.id, name);
        setFolders((prev) => [...prev, created]);
        setSelectedFolderId(created.id);
        setSelectedVariantId(created.variants[0]?.id || null);
        showToast(`Created subject folder "${name}"`);
        return;
      } catch {
        // Fall back to local state if tables are not yet created.
      }
    }

    const newId = `f-${Date.now()}`;
    const defVarId = `v-${Date.now()}`;
    setFolders((prev) => [
      ...prev,
      {
        id: newId,
        name,
        expanded: true,
        variants: [{ id: defVarId, name: 'General' }]
      }
    ]);
    setSelectedFolderId(newId);
    setSelectedVariantId(defVarId);
    showToast(`Created subject folder "${name}"`);
  };

  const handleCommitCreateVariant = async (folderId, rawName) => {
    const name = (rawName || '').trim();
    setCreatingVariantForFolderId(null);
    if (!name) return;

    const parent = folders.find((f) => f.id === folderId);
    const supabase = authUser ? createSupabaseBrowserClient() : null;
    const isUuid = /^[0-9a-f-]{36}$/i.test(folderId);

    if (supabase && authUser && isUuid) {
      try {
        const createdVar = await createVariantFolderDb(supabase, authUser.id, folderId, name);
        setFolders((prev) =>
          prev.map((f) =>
            f.id === folderId
              ? { ...f, expanded: true, variants: [...f.variants, createdVar] }
              : f
          )
        );
        setSelectedFolderId(folderId);
        setSelectedVariantId(createdVar.id);
        showToast(`Added "${name}" inside ${parent?.name || 'folder'}`);
        return;
      } catch {
        // Fall back to local state if tables are not yet created.
      }
    }

    const newVarId = `v-${Date.now()}`;
    setFolders((prev) =>
      prev.map((f) =>
        f.id === folderId
          ? { ...f, expanded: true, variants: [...f.variants, { id: newVarId, name }] }
          : f
      )
    );
    setSelectedFolderId(folderId);
    setSelectedVariantId(newVarId);
    showToast(`Added "${name}" inside ${parent?.name || 'folder'}`);
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    showToast('Signed out.');
  };

  const liveSubjectsData = useMemo(
    () => buildLiveSubjectsData(SUBJECTS_DATA, history, progressSnapshots),
    [history, progressSnapshots]
  );

  return (
    <div className="app-shell">
      <div className="app-content-wrapper">
        <Sidebar
          currentView={currentView}
          sidebarCollapsed={sidebarCollapsed}
          mobileOpen={mobileOpen}
          role={role}
          darkMode={darkMode}
          folders={folders}
          history={history}
          selectedFolderId={selectedFolderId}
          selectedVariantId={selectedVariantId}
          creatingSubjectFolder={creatingSubjectFolder}
          creatingVariantForFolderId={creatingVariantForFolderId}
          subjectsData={liveSubjectsData}
          selectedSubject={selectedSubject}
          selectedComp={selectedComp}
          onNavigate={navigateTo}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onCloseMobile={() => setMobileOpen(false)}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          authUser={authUser}
          onOpenAuth={() => setAuthModalOpen(true)}
          onLogout={handleSignOut}
          onToggleFolderExpanded={(fId) =>
            setFolders((prev) =>
              prev.map((f) => (f.id === fId ? { ...f, expanded: !f.expanded } : f))
            )
          }
          onSelectFolderNode={(fId, vId) => {
            setSelectedFolderId(fId);
            setSelectedVariantId(vId);
            setFolders((prev) =>
              prev.map((f) => (f.id === fId ? { ...f, expanded: true } : f))
            );
            navigateTo('folders');
          }}
          onTriggerCreateSubject={() => {
            if (sidebarCollapsed) setSidebarCollapsed(false);
            setCreatingVariantForFolderId(null);
            setCreatingSubjectFolder(true);
          }}
          onCommitCreateSubject={handleCommitCreateSubject}
          onCancelCreateSubject={() => setCreatingSubjectFolder(false)}
          onTriggerCreateVariant={(fId) => {
            if (sidebarCollapsed) setSidebarCollapsed(false);
            setCreatingSubjectFolder(false);
            setFolders((prev) =>
              prev.map((f) => (f.id === fId ? { ...f, expanded: true } : f))
            );
            setSelectedFolderId(fId);
            setCreatingVariantForFolderId(fId);
          }}
          onCommitCreateVariant={handleCommitCreateVariant}
          onCancelCreateVariant={() => setCreatingVariantForFolderId(null)}
          onSelectProgressSubject={(subj) => {
            setSelectedSubject(subj);
            setSelectedComp(getSubjectComponents(subj)[0]);
            navigateTo('progress');
          }}
          onSelectProgressComp={(subj, comp) => {
            setSelectedSubject(subj);
            setSelectedComp(comp);
            navigateTo('progress');
          }}
        />

        <div className="main-area">
          <Topbar
            title={topbarTitles[currentView] || 'SnapMark'}
            board={board}
            darkMode={darkMode}
            displayName={displayName}
            displayRole={displayRole}
            initials={initials}
            authUser={authUser}
            onOpenMobileSidebar={() => setMobileOpen(true)}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            onOpenProfileSection={(section) => {
              setProfileFocusSection(section);
              navigateTo('profile');
            }}
            onOpenAuth={() => setAuthModalOpen(true)}
            onSignOut={handleSignOut}
            onShowToast={showToast}
          />

          <main className="view-container">
            {currentView === 'home' && (
              <HomeView
                displayName={displayName}
                role={role}
                history={history}
                onStartScan={() => navigateTo('grader')}
                onOpenHistoryItem={handleOpenHistoryItem}
              />
            )}

            {currentView === 'folders' && (
              <FoldersView
                folders={folders}
                history={history}
                selectedFolderId={selectedFolderId}
                selectedVariantId={selectedVariantId}
                creatingSubjectFolder={creatingSubjectFolder}
                creatingVariantForFolderId={creatingVariantForFolderId}
                onToggleFolderExpanded={(fId) =>
                  setFolders((prev) =>
                    prev.map((f) => (f.id === fId ? { ...f, expanded: !f.expanded } : f))
                  )
                }
                onSelectFolderNode={(fId, vId) => {
                  setSelectedFolderId(fId);
                  setSelectedVariantId(vId);
                }}
                onTriggerCreateSubject={() => {
                  setCreatingVariantForFolderId(null);
                  setCreatingSubjectFolder(true);
                }}
                onCommitCreateSubject={handleCommitCreateSubject}
                onCancelCreateSubject={() => setCreatingSubjectFolder(false)}
                onTriggerCreateVariant={(fId) => {
                  setCreatingSubjectFolder(false);
                  setFolders((prev) =>
                    prev.map((f) => (f.id === fId ? { ...f, expanded: true } : f))
                  );
                  setSelectedFolderId(fId);
                  setCreatingVariantForFolderId(fId);
                }}
                onCommitCreateVariant={handleCommitCreateVariant}
                onCancelCreateVariant={() => setCreatingVariantForFolderId(null)}
                onDirectUploadToFolder={(files, fId, vId) => {
                  setSelectedFolderId(fId);
                  if (vId) setSelectedVariantId(vId);
                  const folder = folders.find((f) => f.id === fId);
                  const variant = folder?.variants.find((v) => v.id === vId);
                  setPaperDetails((prev) => ({
                    ...prev,
                    subject: folder?.name || prev.subject,
                    paper: variant?.name || prev.paper
                  }));
                  handleAddFiles(files);
                  navigateTo('grader');
                }}
                onOpenGraderForFolder={(fId, vId) => {
                  setSelectedFolderId(fId);
                  if (vId) setSelectedVariantId(vId);
                  const folder = folders.find((f) => f.id === fId);
                  const variant = folder?.variants.find((v) => v.id === vId);
                  setPaperDetails((prev) => ({
                    ...prev,
                    subject: folder?.name || prev.subject,
                    paper: variant?.name || prev.paper
                  }));
                  navigateTo('grader');
                }}
                onOpenHistoryItem={handleOpenHistoryItem}
              />
            )}

            {currentView === 'grader' && (
              <GraderView
                role={role}
                board={board}
                folders={folders}
                selectedFolderId={selectedFolderId}
                selectedVariantId={selectedVariantId}
                queuedPages={queuedPages}
                paperDetails={paperDetails}
                detectState={detectState}
                activeMarkingScheme={
                  markingSchemes.find((s) => s.id === activeMarkingSchemeId) || null
                }
                markingSchemesCount={markingSchemes.length}
                teacherStudentName={teacherStudentName}
                onChangeTargetFolder={(fId, vId) => {
                  setSelectedFolderId(fId);
                  setSelectedVariantId(vId);
                }}
                onChangeTeacherStudentName={setTeacherStudentName}
                onAddFiles={handleAddFiles}
                onAddWebcamPages={handleAddWebcamPages}
                onLoadDemoPaper={handleLoadDemoPaper}
                onMoveQueuedPage={handleMoveQueuedPage}
                onReorderQueuedPages={handleReorderQueuedPages}
                onRemoveQueuedPage={handleRemoveQueuedPage}
                onClearQueuedPages={handleClearQueuedPages}
                onChangePaperDetails={(key, val) =>
                  setPaperDetails((prev) => ({ ...prev, [key]: val }))
                }
                onSyncFromPaperCode={(raw) => {
                  const code = raw.trim().toUpperCase();
                  let subject = paperDetails.subject;
                  if (code.startsWith('WPH')) subject = 'Physics';
                  if (code.startsWith('WMA')) subject = 'Mathematics';
                  if (code.startsWith('WCH')) subject = 'Chemistry';
                  if (code.startsWith('0478')) subject = 'Computer Science';
                  setPaperDetails((prev) => ({ ...prev, paperCode: raw, subject }));
                }}
                onOpenMsModal={(tab = 'library', file = null) =>
                  setMsModalState({ isOpen: true, tab, file })
                }
                onStartScan={handleStartScan}
                onOpenBoardSettings={() => {
                  setProfileFocusSection('grade');
                  navigateTo('profile');
                }}
                onShowToast={showToast}
              />
            )}

            {currentView === 'results' && (
              <ResultsView
                activeResult={activeResult}
                isScanning={isScanning}
                scanProgress={scanProgress}
                onResolveQuestion={handleResolveQuestion}
                onNavigate={navigateTo}
              />
            )}

            {currentView === 'progress' && (
              <ProgressView
                role={role}
                subjectsData={liveSubjectsData}
                selectedSubject={selectedSubject}
                selectedComp={selectedComp}
                history={history}
                classStudents={CLASS_STUDENTS}
                onSelectSubject={(subj) => {
                  setSelectedSubject(subj);
                  setSelectedComp(getSubjectComponents(subj)[0]);
                }}
                onSelectComp={(subj, comp) => {
                  setSelectedSubject(subj);
                  setSelectedComp(comp);
                }}
                onOpenHistoryItem={handleOpenHistoryItem}
                onNavigateToGrader={() => navigateTo('grader')}
              />
            )}

            {currentView === 'profile' && (
              <ProfileView
                studentName={studentName}
                studentEmail={studentEmail}
                board={board}
                role={role}
                authUser={authUser}
                supabaseConfigured={supabaseConfigured}
                focusSection={profileFocusSection}
                onSaveProfile={async (name, email, password) => {
                  const cleanName = name.trim();
                  const cleanEmail = email.trim();
                  if (cleanName) setStudentName(cleanName);
                  if (cleanEmail) setStudentEmail(cleanEmail);

                  const supabase = authUser ? createSupabaseBrowserClient() : null;
                  if (supabase && authUser) {
                    try {
                      await updateUserProfile(supabase, authUser.id, {
                        full_name: cleanName || studentName,
                        email: cleanEmail || studentEmail,
                        exam_board: board
                      });
                      if (password && password.length >= 6) {
                        const { error: pwErr } = await supabase.auth.updateUser({ password });
                        if (pwErr) throw pwErr;
                      }
                      showToast('Profile synced to Supabase.');
                      return;
                    } catch (err) {
                      showToast(err?.message || 'Could not sync profile to Supabase.');
                      return;
                    }
                  }

                  showToast('Profile settings saved.');
                }}
                onChangeBoard={async (nextBoard) => {
                  setBoard(nextBoard);
                  const supabase = authUser ? createSupabaseBrowserClient() : null;
                  if (supabase && authUser) {
                    try {
                      await updateUserProfile(supabase, authUser.id, { exam_board: nextBoard });
                    } catch {
                      // Ignore if profiles table is not created yet.
                    }
                  }
                  showToast(`Switched qualification to ${nextBoard}`);
                }}
                onSwitchRole={(nextRole) => {
                  setRole(nextRole);
                  showToast(
                    `Switched to ${nextRole === 'teacher' ? 'Teacher' : 'Student'} account (${
                      nextRole === 'teacher' ? 'Reed Richards' : studentName
                    })`
                  );
                }}
                onOpenAuth={() => setAuthModalOpen(true)}
                onSignOut={handleSignOut}
              />
            )}
          </main>
        </div>
      </div>

      <AuthModal
        mode="modal"
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(user) => {
          setAuthUser(user);
          setAuthModalOpen(false);
          showToast('Signed in! Workspace synced.');
        }}
      />

      <MarkingSchemeModal
        isOpen={msModalState.isOpen}
        initialTab={msModalState.tab}
        initialFile={msModalState.file}
        schemes={markingSchemes}
        activeSchemeId={activeMarkingSchemeId}
        defaultBoard={board}
        defaultPaperDetails={paperDetails}
        onClose={() => setMsModalState({ isOpen: false, tab: 'library', file: null })}
        onSelectScheme={(scheme) => {
          setActiveMarkingSchemeId(scheme.id);
          setPaperDetails((prev) => ({
            ...prev,
            subject: scheme.subject || prev.subject,
            year: scheme.year ? String(scheme.year) : prev.year,
            term: scheme.term || prev.term,
            paper: scheme.variant || scheme.paper_code || prev.paper,
            paperCode: scheme.paper_code || prev.paperCode
          }));
          showToast(`Selected marking scheme: ${scheme.paper_code}`);
        }}
        onSaveVerifiedScheme={(savedScheme, persisted) => {
          setMarkingSchemes((prev) => [
            savedScheme,
            ...prev.filter((s) => s.id !== savedScheme.id)
          ]);
          setActiveMarkingSchemeId(savedScheme.id);
          setPaperDetails((prev) => ({
            ...prev,
            subject: savedScheme.subject || prev.subject,
            year: savedScheme.year ? String(savedScheme.year) : prev.year,
            term: savedScheme.term || prev.term,
            paper: savedScheme.variant || savedScheme.paper_code || prev.paper,
            paperCode: savedScheme.paper_code || prev.paperCode
          }));
          if (persisted === 'local') {
            try {
              const raw = window.localStorage.getItem(CUSTOM_SCHEMES_STORAGE_KEY);
              const existing = raw ? JSON.parse(raw) : [];
              const updated = [
                savedScheme,
                ...(Array.isArray(existing) ? existing.filter((s) => s.id !== savedScheme.id) : [])
              ];
              window.localStorage.setItem(CUSTOM_SCHEMES_STORAGE_KEY, JSON.stringify(updated));
            } catch {
              // Ignore localStorage quota errors.
            }
          }
          showToast(
            persisted === 'supabase'
              ? `Verified & saved ${savedScheme.paper_code} to Supabase.`
              : `Verified & attached ${savedScheme.paper_code} for grading.`
          );
        }}
        onShowToast={showToast}
      />

      <div className={`toast${toastVisible ? ' show' : ''}`}>{toastMsg}</div>
    </div>
  );
}
