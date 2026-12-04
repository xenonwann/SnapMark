'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { MAX_EXAM_PAGES } from '@/lib/mockData';
import {
  buildClassStudentsFromHistory,
  buildLiveSubjectsData,
  computeChapterMastery,
  getRealSubjectVariants
} from '@/lib/progress';
import { summarizeQuestions } from '@/lib/regression';
import {
  DEFAULT_QUALIFICATION,
  DEFAULT_SYLLABUS,
  findMatchingSchemeForSelection,
  formatBoardFromSelection,
  normalizeSessionTerm,
  parseBoardToSelection
} from '@/lib/examCatalog';
import {
  PREVERIFIED_SCHEMES,
  findMatchingScheme,
  normalizeParsedScheme
} from '@/lib/markingScheme';
import {
  deleteLocalSubmissionPages,
  loadLocalSubmissionPages,
  saveLocalSubmissionPages
} from '@/lib/localPageStore';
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
  deleteSubjectFolderDb,
  deleteVariantFolderDb,
  fetchUserFolders,
  fetchUserProfile,
  renameSubjectFolderDb,
  renameVariantFolderDb,
  updateUserProfile
} from '@/lib/supabase/db';
import { uploadAnswerSheetBatch } from '@/lib/supabase/storage';
import Sidebar from './Sidebar';
import WelcomeView from './WelcomeView';
import HomeView from './HomeView';
import FoldersView from './FoldersView';
import GraderView from './GraderView';
import ResultsView from './ResultsView';
import ProgressView from './ProgressView';
import ProfileView from './ProfileView';
import AuthModal from './AuthModal';
import MarkingSchemeModal from './MarkingSchemeModal';
import GradingQueueWidget from './GradingQueueWidget';

const CUSTOM_SCHEMES_STORAGE_KEY = 'snapmark_custom_schemes_v1';
const LOCAL_SUBMISSIONS_STORAGE_KEY = 'snapmark_submissions_v1';
const LOCAL_FOLDERS_STORAGE_KEY = 'snapmark_folders_v1';
const LEGACY_BUILT_IN_FOLDER_IDS = new Set(['f-math', 'f-phys', 'f-chem', 'f-cs']);
const LEGACY_SEED_HISTORY_IDS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

function loadLocalFolders() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_FOLDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((f) => f && !LEGACY_BUILT_IN_FOLDER_IDS.has(f.id));
  } catch {
    return [];
  }
}

function saveLocalFolders(folderItems = []) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_FOLDERS_STORAGE_KEY, JSON.stringify(folderItems));
  } catch {
    // Ignore storage quota errors.
  }
}

function loadLocalSubmissions() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_SUBMISSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && !LEGACY_SEED_HISTORY_IDS.has(item.id));
  } catch {
    return [];
  }
}

function saveLocalSubmissions(historyItems = []) {
  if (typeof window === 'undefined') return;
  try {
    const customOnly = historyItems
      .filter((item) => item && item.persisted !== 'supabase')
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
  const [syllabus, setSyllabus] = useState(DEFAULT_SYLLABUS);
  const [qualification, setQualification] = useState(DEFAULT_QUALIFICATION);
  const [board, setBoard] = useState(
    formatBoardFromSelection(DEFAULT_SYLLABUS, DEFAULT_QUALIFICATION)
  );
  const [studentName, setStudentName] = useState('Student');
  const [studentEmail, setStudentEmail] = useState('');
  const [darkMode, setDarkMode] = useState(false);

  const [currentView, setCurrentView] = useState('welcome');
  const [previousView, setPreviousView] = useState('home');
  const [gradeFlowInitialStep, setGradeFlowInitialStep] = useState('details');
  const [gradeFlowMode, setGradeFlowMode] = useState('grade');
  const [pinnedProgressSubjects, setPinnedProgressSubjects] = useState([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileFocusSection, setProfileFocusSection] = useState(null);

  const [folders, setFolders] = useState([]);
  const [selectedFolderId, setSelectedFolderId] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [creatingSubjectOrigin, setCreatingSubjectOrigin] = useState(null);
  const [creatingSubjectMode, setCreatingSubjectMode] = useState('standard');
  const [creatingVariantForFolderId, setCreatingVariantForFolderId] = useState(null);
  const [creatingVariantOrigin, setCreatingVariantOrigin] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const [history, setHistory] = useState([]);
  const [progressSnapshots, setProgressSnapshots] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedComp, setSelectedComp] = useState('All');

  const [queuedPages, setQueuedPages] = useState([]);
  const [msQueuedPages, setMsQueuedPages] = useState([]);
  const [msVerifiedForPages, setMsVerifiedForPages] = useState(false);
  const [isParsingMs, setIsParsingMs] = useState(false);
  const [paperDetails, setPaperDetails] = useState({
    subject: '',
    year: '',
    term: '',
    paper: '',
    paperCode: '',
    isCustom: false
  });
  const [detectState, setDetectState] = useState(DEFAULT_DETECT);
  const [markingSchemes, setMarkingSchemes] = useState(PREVERIFIED_SCHEMES);
  const [activeMarkingSchemeId, setActiveMarkingSchemeId] = useState('');
  const [msModalState, setMsModalState] = useState({
    isOpen: false,
    tab: 'library',
    file: null,
    draftScheme: null
  });
  const [teacherStudentName, setTeacherStudentName] = useState('');

  const [gradingQueue, setGradingQueue] = useState([]);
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
  const themeHydratedRef = useRef(false);
  const detectSeqRef = useRef(0);
  const scanTimerRef = useRef(null);
  const pendingPayloadsRef = useRef(new Map());
  const queueOrderRef = useRef([]);
  const queueWorkerBusyRef = useRef(false);
  const activeSessionKeyRef = useRef(null);
  const liveJobResultsRef = useRef(new Map());
  const isTeacherRef = useRef(false);
  const authUserRef = useRef(null);

  useEffect(() => {
    activeSessionKeyRef.current = activeResult?.sessionKey || null;
  }, [activeResult?.sessionKey]);

  useEffect(() => {
    isTeacherRef.current = role === 'teacher';
  }, [role]);

  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (authModalOpen || msModalState.isOpen || deleteConfirm) return;
      if (document.querySelector('.results-fullscreen')) return;
      if (currentView === 'results') {
        setIsScanning(false);
        setCurrentView('home');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, msModalState.isOpen, deleteConfirm, currentView]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastVisible(false), 2800);
  };

  useEffect(() => {
    if (!themeHydratedRef.current) {
      themeHydratedRef.current = true;
      try {
        const saved = window.localStorage.getItem('snapmark_theme_v1');
        if (saved === 'dark') {
          setDarkMode(true);
          document.body.classList.add('dark');
          return;
        }
        if (saved === 'light') {
          setDarkMode(false);
          document.body.classList.remove('dark');
          return;
        }
      } catch {
        // Ignore storage errors.
      }
    }

    document.body.classList.toggle('dark', darkMode);
    try {
      window.localStorage.setItem('snapmark_theme_v1', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors.
    }
  }, [darkMode]);

  const syncUserWorkspace = async (user) => {
    if (!user) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const metaName = user.user_metadata?.full_name;
    const metaBoard = user.user_metadata?.exam_board;
    if (metaName) setStudentName(metaName);
    if (user.email) setStudentEmail(user.email);
    if (metaBoard) {
      setBoard(metaBoard);
      const parsed = parseBoardToSelection(metaBoard);
      setSyllabus(parsed.syllabus);
      setQualification(parsed.qualification);
    }

    try {
      const profile = await fetchUserProfile(supabase, user.id);
      if (profile) {
        if (profile.full_name) setStudentName(profile.full_name);
        if (profile.email) setStudentEmail(profile.email);
        if (profile.exam_board) {
          setBoard(profile.exam_board);
          const parsed = parseBoardToSelection(profile.exam_board);
          setSyllabus(parsed.syllabus);
          setQualification(parsed.qualification);
        }
      }

      const dbFolders = await fetchUserFolders(supabase, user.id);
      setFolders(dbFolders);
      setSelectedFolderId(dbFolders[0]?.id || '');
      setSelectedVariantId(dbFolders[0]?.variants?.[0]?.id || null);

      const subRes = await fetch('/api/submissions');
      const subPayload = await subRes.json();
      if (subRes.ok && subPayload?.ok && subPayload.source === 'supabase') {
        if (Array.isArray(subPayload.submissions)) {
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
    try {
      const savedWidth = window.localStorage.getItem('snapmark_sidebar_width_v1');
      if (savedWidth) {
        const parsed = Number(savedWidth);
        if (Number.isFinite(parsed)) {
          setSidebarWidth(Math.min(440, Math.max(200, Math.round(parsed))));
        }
      }
    } catch {
      // Ignore storage errors.
    }

    const localFolders = loadLocalFolders();
    setFolders(localFolders);
    setSelectedFolderId(localFolders[0]?.id || '');
    setSelectedVariantId(localFolders[0]?.variants?.[0]?.id || null);

    const localSaved = loadLocalSubmissions();
    setHistory(localSaved);

    Promise.all(
      localSaved.map(async (item) => {
        const missingImg = (item.pages || []).some((pg) => !pg?.previewUrl);
        if (!missingImg && (item.pages || []).length > 0) return item;
        const hydratedPages = await loadLocalSubmissionPages(item.id);
        if (!hydratedPages || hydratedPages.length === 0) return item;
        return { ...item, pages: hydratedPages };
      })
    ).then((hydratedHistory) => {
      setHistory((prev) =>
        prev.map((curr) => hydratedHistory.find((h) => h.id === curr.id) || curr)
      );
    });

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return undefined;

    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const user = data?.user || null;
      setAuthUser(user);
      if (user) {
        setCurrentView('home');
        syncUserWorkspace(user);
      } else {
        setCurrentView('welcome');
      }
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user || null;
      setAuthUser(user);
      if (user) {
        setCurrentView((prev) => (prev === 'welcome' ? 'home' : prev));
        syncUserWorkspace(user);
      } else {
        setStudentName('Student');
        setStudentEmail('');
        const restoredFolders = loadLocalFolders();
        setFolders(restoredFolders);
        setSelectedFolderId(restoredFolders[0]?.id || '');
        setSelectedVariantId(restoredFolders[0]?.variants?.[0]?.id || null);
        setProgressSnapshots([]);
        setHistory(loadLocalSubmissions());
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
    const matchedBySelection = findMatchingSchemeForSelection(markingSchemes, {
      syllabus,
      qualification,
      year: paperDetails.year,
      term: paperDetails.term,
      subject: paperDetails.subject,
      paper: paperDetails.paper || paperDetails.paperCode
    });
    const matched =
      matchedBySelection ||
      findMatchingScheme(markingSchemes, {
        paperCode: paperDetails.paperCode,
        subject: paperDetails.subject,
        year: paperDetails.year,
        term: normalizeSessionTerm(paperDetails.term),
        examBoard: board
      });
    setActiveMarkingSchemeId(matched ? matched.id : '');
  }, [
    syllabus,
    qualification,
    paperDetails.paperCode,
    paperDetails.paper,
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
  const displayName = isTeacher
    ? studentName === 'Student'
      ? 'Teacher'
      : studentName
    : studentName;
  const nameWords = displayName.split(/\s+/).filter(Boolean);
  const initials =
    nameWords.length > 1
      ? nameWords
          .slice(0, 2)
          .map((p) => p[0].toUpperCase())
          .join('')
      : displayName.slice(0, 2).toUpperCase() || 'ST';

  const navigateTo = (view) => {
    setCurrentView((prev) => {
      if (view === 'results' && prev !== 'results') {
        setPreviousView(prev || 'home');
      }
      return view;
    });
    setMobileOpen(false);
  };

  const openGradeFlow = (step = 'details') => {
    setGradeFlowMode('grade');
    setGradeFlowInitialStep(step);
    setMsVerifiedForPages(false);
    navigateTo('grade-flow');
  };

  const openAnalyzeFlow = () => {
    setGradeFlowMode('analyze');
    setGradeFlowInitialStep('details');
    navigateTo('grade-flow');
  };

  const handleChangeSyllabusQualification = async (nextSyllabus, nextQualification) => {
    setSyllabus(nextSyllabus);
    setQualification(nextQualification);
    const nextBoard = formatBoardFromSelection(nextSyllabus, nextQualification);
    setBoard(nextBoard);
    const supabase = authUser ? createSupabaseBrowserClient() : null;
    if (supabase && authUser) {
      try {
        await updateUserProfile(supabase, authUser.id, { exam_board: nextBoard });
      } catch {
        // Ignore if profiles table is unavailable.
      }
    }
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

    if (queuedPages.length === 0 && accepted[0] && !(paperDetails.subject && paperDetails.paper)) {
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

  const appendMsPages = (newPages, toastPrefix = 'Added') => {
    const remaining = Math.max(0, MAX_EXAM_PAGES - msQueuedPages.length);
    if (remaining <= 0) {
      newPages.forEach(revokePagePreview);
      showToast(`Marking scheme limit is ${MAX_EXAM_PAGES} pages.`);
      return;
    }

    const accepted = newPages.slice(0, remaining);
    const rejected = newPages.slice(remaining);
    rejected.forEach(revokePagePreview);

    const nextQueue = [...msQueuedPages, ...accepted];
    setMsQueuedPages(nextQueue);
    setMsVerifiedForPages(false);
    showToast(`${toastPrefix} ${accepted.length} marking scheme page(s).`);
  };

  const handleAddMsFiles = async (files) => {
    let remaining = Math.max(0, MAX_EXAM_PAGES - msQueuedPages.length);
    if (remaining <= 0) {
      showToast(`Marking scheme limit is ${MAX_EXAM_PAGES} pages.`);
      return;
    }

    const built = [];
    for (const file of files) {
      if (remaining <= 0) break;
      if (isPdfFile(file)) {
        showToast('Rendering marking scheme PDF pages...');
        try {
          const pdfPages = await renderPdfFileToQueuedPages(file, { maxPages: remaining });
          if (pdfPages.length > 0) {
            built.push(...pdfPages);
            remaining = Math.max(0, remaining - pdfPages.length);
            continue;
          }
        } catch {
          // Fall back to keeping raw PDF queued.
        }
      }
      const processed = await compressImageFile(file);
      built.push(buildQueuedPageFromFile(processed, 'upload'));
      remaining = Math.max(0, remaining - 1);
    }

    if (built.length > 0) {
      appendMsPages(built, 'Attached');
    }
  };

  const handleAddMsWebcamPages = (pages) => {
    appendMsPages(pages, 'Captured');
  };

  const handleRemoveMsPage = (id) => {
    setMsVerifiedForPages(false);
    setMsQueuedPages((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) revokePagePreview(target);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleClearMsPages = () => {
    setMsVerifiedForPages(false);
    msQueuedPages.forEach(revokePagePreview);
    setMsQueuedPages([]);
  };

  const handleParseMsPages = async () => {
    if (msQueuedPages.length === 0) {
      showToast('Upload or scan your marking scheme first.');
      return;
    }

    setIsParsingMs(true);
    try {
      const fd = new FormData();
      msQueuedPages.forEach((pg) => {
        if (pg.file) fd.append('pages', pg.file);
      });
      fd.append('examBoard', board);
      fd.append('subject', paperDetails.subject || '');
      fd.append('year', paperDetails.year || '');
      fd.append('term', normalizeSessionTerm(paperDetails.term) || '');
      fd.append('paperCode', paperDetails.paperCode || paperDetails.paper || '');
      fd.append('variant', paperDetails.paper || '');

      const res = await fetch('/api/marking-schemes/parse', {
        method: 'POST',
        body: fd
      });
      const payload = await res.json();
      if (!res.ok || !payload?.ok) {
        throw new Error(payload?.error || 'Could not extract marking scheme.');
      }

      const normalized = normalizeParsedScheme(payload.scheme, {
        exam_board: board,
        subject: paperDetails.subject || payload.scheme?.subject,
        year: paperDetails.year ? Number(paperDetails.year) : payload.scheme?.year,
        term: normalizeSessionTerm(paperDetails.term) || payload.scheme?.term,
        paper_code: paperDetails.paperCode || paperDetails.paper || payload.scheme?.paper_code,
        variant: paperDetails.paper || payload.scheme?.variant,
        is_verified: false,
        source_type: 'custom_parsed'
      });

      setMsModalState({
        isOpen: true,
        tab: 'verify',
        file: null,
        draftScheme: normalized
      });
      showToast(`Extracted ${normalized.questions.length} question(s). Review & verify below.`);
    } catch (err) {
      showToast(err?.message || 'Could not extract marking scheme.');
    } finally {
      setIsParsingMs(false);
    }
  };

  const executeQueuedJob = async (jobPayload) => {
    const {
      jobId,
      queuedPagesSnapshot,
      submissionPages,
      candidateName,
      subj,
      yr,
      term,
      paper,
      variantName,
      fullLabel,
      headerLabel,
      boardSnapshot,
      targetSubjFolderId,
      targetVarId,
      activeScheme
    } = jobPayload;

    const currentAuthUser = authUserRef.current;
    const supabase = currentAuthUser ? createSupabaseBrowserClient() : null;
    const storageSubmissionId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sub-${Date.now()}`;

    setGradingQueue((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, status: 'scanning' } : j))
    );

    if (activeSessionKeyRef.current === jobId) {
      setIsScanning(true);
      setScanProgress({
        active: true,
        completedPages: 0,
        totalPages: submissionPages.length,
        message: 'Sending pages to Gemini AI...'
      });
    }

    const uploadPromise =
      supabase && currentAuthUser
        ? uploadAnswerSheetBatch(supabase, {
            userId: currentAuthUser.id,
            submissionId: storageSubmissionId,
            queuedPages: queuedPagesSnapshot
          }).catch(() => [])
        : Promise.resolve([]);

    try {
      const fd = new FormData();
      queuedPagesSnapshot.forEach((pg) => {
        if (pg.file) fd.append('pages', pg.file);
      });
      if (activeScheme) {
        fd.append('markingScheme', JSON.stringify(activeScheme));
      }
      fd.append(
        'metadata',
        JSON.stringify({
          examBoard: boardSnapshot,
          subject: subj,
          year: yr,
          term,
          paperCode: paper,
          variant: variantName,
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
            const completedPg = evt.completedPages || 0;
            const totalPg = evt.totalPages || submissionPages.length;

            const partialSnapshot = {
              id: jobId,
              sessionKey: jobId,
              historyId: jobId,
              headerLabel,
              titleLabel: isTeacherRef.current
                ? `${headerLabel} • Student: ${candUpper}`
                : headerLabel,
              candidateLabel: `CANDIDATE: ${candUpper}`,
              questions: partialQuestions,
              pages: submissionPages,
              totalPages: totalPg,
              model: evt.model,
              summaryNotes: evt.summaryNotes
            };
            liveJobResultsRef.current.set(jobId, partialSnapshot);

            setGradingQueue((prev) =>
              prev.map((j) =>
                j.id === jobId
                  ? { ...j, status: 'scanning', completedPages: completedPg, totalPages: totalPg }
                  : j
              )
            );

            if (activeSessionKeyRef.current === jobId) {
              setIsScanning(false);
              setActiveResult(partialSnapshot);
              setScanProgress({
                active: evt.completedBatches < evt.totalBatches,
                completedPages: completedPg,
                totalPages: totalPg,
                message: `Live grading: ${completedPg} / ${totalPg} pages ready...`
              });
            }
          } else if (evt.type === 'status') {
            if (activeSessionKeyRef.current === jobId) {
              setScanProgress((prev) => ({
                ...prev,
                active: true,
                message: evt.message || prev.message
              }));
            }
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

      let persistedId = jobId;
      let persistedMode = 'local';

      try {
        const saveRes = await fetch('/api/submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            submission: {
              id: supabase && currentAuthUser ? storageSubmissionId : jobId,
              subjectFolderId: targetSubjFolderId,
              paperFolderId: targetVarId,
              markingSchemeId: activeScheme?.id || null,
              examBoard: boardSnapshot,
              subject: subj,
              year: yr,
              term,
              paperCode: paper,
              paperLabel: fullLabel,
              variant: variantName,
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

      const now = new Date();
      const newHistoryItem = {
        id: persistedId,
        paperLabel: fullLabel,
        subject: subj,
        folderId: targetSubjFolderId,
        variantId: targetVarId,
        completedDate: now.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }),
        completedTime: now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit'
        }),
        createdAt: now.toISOString(),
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

      if (persistedMode !== 'supabase') {
        saveLocalSubmissionPages(persistedId, queuedPagesSnapshot).catch(() => {});
      }

      const finalResultSnapshot = {
        id: persistedId,
        sessionKey: jobId,
        historyId: persistedId,
        headerLabel,
        titleLabel: isTeacherRef.current
          ? `${headerLabel} • Student: ${finalCand}`
          : headerLabel,
        candidateLabel: `CANDIDATE: ${finalCand}`,
        questions: gradedQuestions,
        pages: submissionPages,
        totalPages: payload.totalPages,
        model: payload.model,
        summaryNotes: payload.summaryNotes
      };
      liveJobResultsRef.current.set(jobId, finalResultSnapshot);

      setHistory((prev) => {
        const next = [newHistoryItem, ...prev];
        if (persistedMode !== 'supabase') saveLocalSubmissions(next);
        return next;
      });

      setGradingQueue((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? {
                ...j,
                status: 'done',
                completedPages: payload.totalPages || submissionPages.length,
                totalPages: payload.totalPages || submissionPages.length,
                percent: summary.percent,
                resultId: persistedId
              }
            : j
        )
      );

      if (activeSessionKeyRef.current === jobId) {
        setActiveResult(finalResultSnapshot);
        setScanProgress({ active: false, completedPages: 0, totalPages: 0, message: '' });
        setIsScanning(false);
      }

      showToast(
        `Graded ${subj} ${paper}: ${summary.awarded}/${summary.available} (${summary.percent}%)${
          persistedMode === 'supabase' ? ' • Saved to Supabase' : ''
        }`
      );
    } catch (err) {
      setGradingQueue((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: 'error' } : j))
      );
      if (activeSessionKeyRef.current === jobId) {
        setScanProgress({ active: false, completedPages: 0, totalPages: 0, message: '' });
        setIsScanning(false);
      }
      showToast(err?.message || `Could not grade ${subj} ${paper}.`);
    }
  };

  const processNextQueueJob = async () => {
    if (queueWorkerBusyRef.current) return;
    const nextJobId = queueOrderRef.current.shift();
    if (!nextJobId) return;
    const payload = pendingPayloadsRef.current.get(nextJobId);
    pendingPayloadsRef.current.delete(nextJobId);
    if (!payload) {
      processNextQueueJob();
      return;
    }

    queueWorkerBusyRef.current = true;
    try {
      await executeQueuedJob(payload);
    } finally {
      queueWorkerBusyRef.current = false;
      processNextQueueJob();
    }
  };

  const handleStartScan = async (overrideScheme = null) => {
    if (queuedPages.length === 0) {
      showToast('Upload or scan your paper first.');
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

    const matchingFolder = folders.find(
      (f) => f.name.toLowerCase() === (paperDetails.subject || '').toLowerCase()
    );
    const targetFolder =
      matchingFolder || folders.find((f) => f.id === selectedFolderId) || folders[0] || null;
    const targetSubjFolderId = targetFolder?.id || '';
    const matchingVariant = targetFolder?.variants?.find(
      (v) => v.name.toLowerCase() === (paperDetails.paper || '').toLowerCase()
    );
    const targetVarId =
      matchingVariant?.id || (targetFolder?.id === selectedFolderId ? selectedVariantId : null);

    const subj = paperDetails.subject.trim() || targetFolder?.name || 'Custom';
    const yr = paperDetails.year.trim() || String(new Date().getFullYear());
    const term = normalizeSessionTerm(paperDetails.term) || 'Custom';
    const paper = paperDetails.paperCode.trim() || paperDetails.paper.trim() || 'Paper 1';
    const variantName =
      targetFolder?.variants?.find((v) => v.id === targetVarId)?.name ||
      paperDetails.paper ||
      'General';
    const fullLabel = paperDetails.isCustom ? `${subj} · ${paper}` : `${yr} / ${term} / ${paper}`;
    const headerLabel = paperDetails.isCustom ? `${subj}/${paper}` : `${subj}/${yr}/${term}/${paper}`;

    const queuedPagesSnapshot = [...queuedPages];
    const submissionPages = queuedPagesSnapshot.map((pg) => ({
      id: pg.id,
      name: pg.name,
      mimeType: pg.mimeType || pg.file?.type || 'application/octet-stream',
      isImage: pg.isImage,
      previewUrl: pg.previewUrl
    }));

    const jobId = `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const activeScheme =
      overrideScheme ||
      markingSchemes.find((s) => s.id === activeMarkingSchemeId) ||
      findMatchingSchemeForSelection(markingSchemes, {
        syllabus,
        qualification,
        year: paperDetails.year,
        term,
        subject: subj,
        paper: paperDetails.paper || paper
      }) ||
      null;

    const initialResultSnapshot = {
      id: jobId,
      sessionKey: jobId,
      historyId: jobId,
      headerLabel,
      titleLabel: isTeacher ? `${headerLabel} • Student: ${candidateName}` : headerLabel,
      candidateLabel: `CANDIDATE: ${candidateName}`,
      questions: [],
      pages: submissionPages
    };
    liveJobResultsRef.current.set(jobId, initialResultSnapshot);

    const queueTitle = `${subj} · ${paperDetails.paper || paper}`;
    pendingPayloadsRef.current.set(jobId, {
      jobId,
      queuedPagesSnapshot,
      submissionPages,
      candidateName,
      subj: targetFolder ? targetFolder.name : subj,
      yr,
      term,
      paper,
      variantName,
      fullLabel,
      headerLabel,
      boardSnapshot: board,
      targetSubjFolderId,
      targetVarId,
      activeScheme
    });
    queueOrderRef.current.push(jobId);

    setGradingQueue((prev) => [
      ...prev,
      {
        id: jobId,
        title: queueTitle,
        folderId: targetSubjFolderId,
        variantId: targetVarId,
        subject: subj,
        paper: variantName,
        status: queueWorkerBusyRef.current ? 'queued' : 'scanning',
        completedPages: 0,
        totalPages: submissionPages.length,
        percent: null,
        resultId: jobId
      }
    ]);

    // Clear working trays without revoking blob URLs because the queued job still uses them.
    setQueuedPages([]);
    setMsQueuedPages([]);
    setMsVerifiedForPages(false);
    setActiveResult(initialResultSnapshot);
    setScanProgress({
      active: true,
      completedPages: 0,
      totalPages: submissionPages.length,
      message: queueWorkerBusyRef.current
        ? 'Queued behind active scan — press Esc anytime to keep working.'
        : 'Sending pages to Gemini AI...'
    });
    setIsScanning(true);
    navigateTo('results');
    showToast(`Added "${queueTitle}" to queue. Press Esc anytime to return to Dashboard.`);
    processNextQueueJob();
  };

  const handleOpenQueueItem = (job) => {
    if (!job) return;
    const finishedItem = history.find((h) => h.id === job.resultId || h.id === job.id);
    if (finishedItem) {
      handleOpenHistoryItem(finishedItem.id);
      return;
    }
    const liveSnap = liveJobResultsRef.current.get(job.id);
    if (liveSnap) {
      setActiveResult(liveSnap);
      const hasPartialQuestions = Array.isArray(liveSnap.questions) && liveSnap.questions.length > 0;
      setIsScanning(job.status === 'scanning' && !hasPartialQuestions);
      setScanProgress({
        active: job.status === 'scanning',
        completedPages: job.completedPages || 0,
        totalPages: job.totalPages || 0,
        message: `Live grading: ${job.completedPages || 0} / ${job.totalPages || 0} pages ready...`
      });
      navigateTo('results');
    }
  };

  const handleOpenHistoryItem = (historyId) => {
    const item = history.find((h) => h.id === historyId);
    if (!item) return;

    const questions = Array.isArray(item.questions) ? item.questions : [];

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

  const handleTriggerCreateSubject = (origin = 'folders', mode = 'standard') => {
    if (origin === 'sidebar' && sidebarCollapsed) {
      setSidebarCollapsed(false);
    }
    setCreatingVariantForFolderId(null);
    setCreatingVariantOrigin(null);
    setCreatingSubjectMode(mode);
    setCreatingSubjectOrigin(origin);
  };

  const handleCancelCreateSubject = () => {
    setCreatingSubjectOrigin(null);
    setCreatingSubjectMode('standard');
  };

  const handleTriggerCreateVariant = (fId, origin = 'folders') => {
    if (origin === 'sidebar' && sidebarCollapsed) {
      setSidebarCollapsed(false);
    }
    setCreatingSubjectOrigin(null);
    setFolders((prev) =>
      prev.map((f) => (f.id === fId ? { ...f, expanded: true } : f))
    );
    setSelectedFolderId(fId);
    setCreatingVariantForFolderId(fId);
    setCreatingVariantOrigin(origin);
  };

  const handleCancelCreateVariant = () => {
    setCreatingVariantForFolderId(null);
    setCreatingVariantOrigin(null);
  };

  const handleCommitCreateSubject = async (rawName, isCustom = false) => {
    const name = (rawName || '').trim();
    setCreatingSubjectOrigin(null);
    setCreatingSubjectMode('standard');
    if (!name) return;

    const supabase = authUser ? createSupabaseBrowserClient() : null;
    if (supabase && authUser) {
      try {
        const created = await createSubjectFolderDb(supabase, authUser.id, name);
        const createdWithFlag = { ...created, isCustom };
        setFolders((prev) => [...prev, createdWithFlag]);
        setSelectedFolderId(createdWithFlag.id);
        setSelectedVariantId(createdWithFlag.variants[0]?.id || null);
        showToast(`Created subject folder "${name}"`);
        return;
      } catch {
        // Fall back to local state if tables are not yet created.
      }
    }

    const newId = `f-${Date.now()}`;
    setFolders((prev) => {
      const next = [
        ...prev,
        {
          id: newId,
          name,
          isCustom,
          expanded: true,
          variants: []
        }
      ];
      saveLocalFolders(next);
      return next;
    });
    setSelectedFolderId(newId);
    setSelectedVariantId(null);
    showToast(`Created subject folder "${name}"`);
  };

  const handleRenameSubject = async (folderId, rawName) => {
    const name = (rawName || '').trim();
    if (!name) return;

    const supabase = authUser ? createSupabaseBrowserClient() : null;
    const isUuid = /^[0-9a-f-]{36}$/i.test(String(folderId || ''));
    if (supabase && authUser && isUuid) {
      try {
        await renameSubjectFolderDb(supabase, authUser.id, folderId, name);
      } catch {
        // Keep local optimistic update.
      }
    }

    setFolders((prev) => {
      const next = prev.map((f) => (f.id === folderId ? { ...f, name } : f));
      saveLocalFolders(next);
      return next;
    });
    setHistory((prev) => {
      const next = prev.map((h) => (h.folderId === folderId ? { ...h, subject: name } : h));
      saveLocalSubmissions(next);
      return next;
    });
    showToast(`Renamed folder to "${name}".`);
  };

  const handleRenameVariant = async (folderId, variantId, rawName) => {
    const name = (rawName || '').trim();
    if (!name) return;

    const supabase = authUser ? createSupabaseBrowserClient() : null;
    const isUuid = /^[0-9a-f-]{36}$/i.test(String(variantId || ''));
    if (supabase && authUser && isUuid) {
      try {
        await renameVariantFolderDb(supabase, authUser.id, variantId, name);
      } catch {
        // Keep local optimistic update.
      }
    }

    setFolders((prev) => {
      const next = prev.map((f) =>
        f.id === folderId
          ? {
              ...f,
              variants: (f.variants || []).map((v) => (v.id === variantId ? { ...v, name } : v))
            }
          : f
      );
      saveLocalFolders(next);
      return next;
    });
    showToast(`Renamed paper folder to "${name}".`);
  };

  const handleCommitCreateVariant = async (folderId, rawName) => {
    const name = (rawName || '').trim();
    setCreatingVariantForFolderId(null);
    setCreatingVariantOrigin(null);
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
    setFolders((prev) => {
      const next = prev.map((f) =>
        f.id === folderId
          ? { ...f, expanded: true, variants: [...f.variants, { id: newVarId, name }] }
          : f
      );
      saveLocalFolders(next);
      return next;
    });
    setSelectedFolderId(folderId);
    setSelectedVariantId(newVarId);
    showToast(`Added "${name}" inside ${parent?.name || 'folder'}`);
  };

  const handleConfirmDeleteFolder = async () => {
    if (!deleteConfirm) return;
    const { type, folder, variant } = deleteConfirm;
    setDeleteConfirm(null);

    const supabase = authUser ? createSupabaseBrowserClient() : null;
    const isUuid = (val) => /^[0-9a-f-]{36}$/i.test(String(val || ''));

    if (type === 'subject' && folder) {
      if (supabase && authUser && isUuid(folder.id)) {
        try {
          await deleteSubjectFolderDb(supabase, authUser.id, folder.id);
        } catch {
          // Continue updating UI cleanly.
        }
      }

      const variantIds = new Set((folder.variants || []).map((v) => v.id));
      const remainingFolders = folders.filter((f) => f.id !== folder.id);
      setFolders(remainingFolders);
      saveLocalFolders(remainingFolders);

      if (selectedFolderId === folder.id) {
        const nextF = remainingFolders[0] || null;
        setSelectedFolderId(nextF?.id || '');
        setSelectedVariantId(nextF?.variants?.[0]?.id || null);
      }

      const removedSubIds = new Set();
      setHistory((prev) => {
        const next = prev.filter((item) => {
          const match = item.folderId === folder.id || variantIds.has(item.variantId);
          if (match) removedSubIds.add(item.id);
          return !match;
        });
        saveLocalSubmissions(next);
        return next;
      });
      removedSubIds.forEach((subId) => {
        deleteLocalSubmissionPages(subId).catch(() => {});
      });
      setProgressSnapshots((prev) =>
        prev.filter((snap) => !removedSubIds.has(snap.submission_id))
      );
      showToast(`Deleted "${folder.name}" folder and its contents.`);
    } else if (type === 'variant' && folder && variant) {
      if (supabase && authUser && isUuid(variant.id)) {
        try {
          await deleteVariantFolderDb(supabase, authUser.id, variant.id);
        } catch {
          // Continue updating UI cleanly.
        }
      }

      const remainingFolders = folders.map((f) =>
        f.id === folder.id
          ? { ...f, variants: (f.variants || []).filter((v) => v.id !== variant.id) }
          : f
      );
      setFolders(remainingFolders);
      saveLocalFolders(remainingFolders);

      if (selectedVariantId === variant.id) {
        const parent = remainingFolders.find((f) => f.id === folder.id);
        setSelectedVariantId(parent?.variants?.[0]?.id || null);
      }

      const removedSubIds = new Set();
      setHistory((prev) => {
        const next = prev.filter((item) => {
          const match = item.variantId === variant.id;
          if (match) removedSubIds.add(item.id);
          return !match;
        });
        saveLocalSubmissions(next);
        return next;
      });
      removedSubIds.forEach((subId) => {
        deleteLocalSubmissionPages(subId).catch(() => {});
      });
      setProgressSnapshots((prev) =>
        prev.filter((snap) => !removedSubIds.has(snap.submission_id))
      );
      showToast(`Deleted "${variant.name}" paper folder and its contents.`);
    }
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    setCurrentView('welcome');
    showToast('Signed out.');
  };

  const liveSubjectsData = useMemo(
    () => buildLiveSubjectsData({}, history, progressSnapshots, folders),
    [history, progressSnapshots, folders]
  );

  const classStudents = useMemo(
    () => buildClassStudentsFromHistory(history),
    [history]
  );

  const showSidebar = currentView !== 'welcome';

  return (
    <div className="app-shell" style={{ '--sidebar-w': `${sidebarWidth}px` }}>
      <div className="app-content-wrapper">
        {showSidebar && (
          <Sidebar
            currentView={currentView}
            sidebarCollapsed={sidebarCollapsed}
            mobileOpen={mobileOpen}
            isResizingSidebar={isResizingSidebar}
            role={role}
            darkMode={darkMode}
            initials={initials}
            syllabus={syllabus}
            qualification={qualification}
            folders={folders}
            history={history}
            selectedFolderId={selectedFolderId}
            selectedVariantId={selectedVariantId}
            creatingSubjectFolder={creatingSubjectOrigin === 'sidebar'}
            creatingSubjectMode={creatingSubjectMode}
            creatingVariantForFolderId={
              creatingVariantOrigin === 'sidebar' ? creatingVariantForFolderId : null
            }
            subjectsData={liveSubjectsData}
            selectedSubject={selectedSubject}
            selectedComp={selectedComp}
            onNavigate={navigateTo}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            onChangeSidebarWidth={(nextW) => setSidebarWidth(nextW)}
            onResizingSidebarChange={setIsResizingSidebar}
            onCloseMobile={() => setMobileOpen(false)}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            onShowToast={showToast}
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
            onTriggerCreateSubject={handleTriggerCreateSubject}
            onCommitCreateSubject={handleCommitCreateSubject}
            onCancelCreateSubject={handleCancelCreateSubject}
            onTriggerCreateVariant={handleTriggerCreateVariant}
            onCommitCreateVariant={handleCommitCreateVariant}
            onCancelCreateVariant={handleCancelCreateVariant}
            onRenameSubject={handleRenameSubject}
            onRenameVariant={handleRenameVariant}
            onRequestDeleteSubject={(folder) =>
              setDeleteConfirm({ type: 'subject', folder, variant: null })
            }
            onRequestDeleteVariant={(folder, variant) =>
              setDeleteConfirm({ type: 'variant', folder, variant })
            }
            onSelectProgressSubject={(subj) => {
              setSelectedSubject(subj);
              setSelectedComp('Overall');
              navigateTo('progress');
            }}
            onSelectProgressComp={(subj, comp) => {
              setSelectedSubject(subj);
              setSelectedComp(comp);
              navigateTo('progress');
            }}
            onTriggerAnalyzeProgress={openAnalyzeFlow}
          />
        )}

        <div className="main-area">
          {showSidebar && (
            <button
              type="button"
              className="mobile-menu-btn floating-mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
          )}

          <button
            type="button"
            className="floating-theme-btn"
            onClick={() => setDarkMode((d) => !d)}
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {darkMode ? '☀' : '☾'}
          </button>

          <main className={`view-container${currentView === 'welcome' ? ' welcome-view-container' : ''}`}>
            {currentView === 'welcome' && (
              <WelcomeView
                authUser={authUser}
                onStartFirstPaper={() => openGradeFlow('details')}
                onGoToDashboard={() => navigateTo('home')}
                onOpenAuth={() => setAuthModalOpen(true)}
                onShowToast={showToast}
              />
            )}

            {currentView === 'home' && (
              <HomeView
                displayName={displayName}
                history={history}
                onStartScan={() => openGradeFlow('details')}
                onOpenHistoryItem={handleOpenHistoryItem}
                onCreateSubjectFolder={() => handleTriggerCreateSubject('sidebar')}
                onOpenProgress={() => navigateTo('progress')}
              />
            )}

            {currentView === 'grade-flow' && (
              <GraderView
                mode={gradeFlowMode}
                initialStep={gradeFlowInitialStep}
                syllabus={syllabus}
                qualification={qualification}
                role={role}
                folders={folders}
                markingSchemes={markingSchemes}
                activeMarkingScheme={
                  markingSchemes.find((s) => s.id === activeMarkingSchemeId) || null
                }
                queuedPages={queuedPages}
                msQueuedPages={msQueuedPages}
                msVerifiedForPages={msVerifiedForPages}
                paperDetails={paperDetails}
                teacherStudentName={teacherStudentName}
                isParsingMs={isParsingMs}
                onBackToDashboard={() =>
                  navigateTo(gradeFlowMode === 'analyze' ? 'progress' : 'home')
                }
                onAnalyzeTarget={({ subject: targetSubj, comp: targetComp }) => {
                  if (targetSubj) {
                    setPinnedProgressSubjects((prev) =>
                      prev.includes(targetSubj) ? prev : [...prev, targetSubj]
                    );
                    setSelectedSubject(targetSubj);
                    setSelectedComp(targetComp || 'Overall');
                  }
                  navigateTo('progress');
                }}
                onChangeSyllabusQualification={handleChangeSyllabusQualification}
                onChangePaperDetails={(key, val) =>
                  setPaperDetails((prev) => ({ ...prev, [key]: val }))
                }
                onSelectMarkingScheme={(schemeId) => setActiveMarkingSchemeId(schemeId)}
                onChangeTargetFolder={(fId, vId) => {
                  setSelectedFolderId(fId);
                  setSelectedVariantId(vId);
                }}
                onChangeTeacherStudentName={setTeacherStudentName}
                onAddFiles={handleAddFiles}
                onAddWebcamPages={handleAddWebcamPages}
                onMoveQueuedPage={handleMoveQueuedPage}
                onRemoveQueuedPage={handleRemoveQueuedPage}
                onClearQueuedPages={handleClearQueuedPages}
                onAddMsFiles={handleAddMsFiles}
                onAddMsWebcamPages={handleAddMsWebcamPages}
                onRemoveMsPage={handleRemoveMsPage}
                onClearMsPages={handleClearMsPages}
                onParseMsPages={handleParseMsPages}
                onOpenMsModal={(tab = 'library', file = null) =>
                  setMsModalState({ isOpen: true, tab, file, draftScheme: null })
                }
                onStartScan={handleStartScan}
                onTriggerCreateSubject={handleTriggerCreateSubject}
                onTriggerCreateVariant={handleTriggerCreateVariant}
                onShowToast={showToast}
              />
            )}

            {currentView === 'folders' && (
              <FoldersView
                folders={folders}
                history={history}
                gradingQueue={gradingQueue}
                selectedFolderId={selectedFolderId}
                selectedVariantId={selectedVariantId}
                onSelectFolderNode={(fId, vId) => {
                  setSelectedFolderId(fId);
                  setSelectedVariantId(vId);
                  setFolders((prev) =>
                    prev.map((f) => (f.id === fId ? { ...f, expanded: true } : f))
                  );
                }}
                onTriggerCreateSubject={handleTriggerCreateSubject}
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
                  openGradeFlow(folder?.name && variant?.name ? 'upload' : 'details');
                }}
                onOpenHistoryItem={handleOpenHistoryItem}
                onOpenQueueItem={handleOpenQueueItem}
              />
            )}

            {currentView === 'results' && (
              <ResultsView
                activeResult={activeResult}
                isScanning={isScanning}
                scanProgress={scanProgress}
                onResolveQuestion={handleResolveQuestion}
                onNavigate={navigateTo}
                onBack={() =>
                  navigateTo(
                    previousView && previousView !== 'grade-flow' ? previousView : 'home'
                  )
                }
                onOpenGrader={() => openGradeFlow('details')}
              />
            )}

            {currentView === 'progress' && (
              <ProgressView
                role={role}
                syllabus={syllabus}
                qualification={qualification}
                markingSchemes={markingSchemes}
                subjectsData={liveSubjectsData}
                pinnedSubjects={pinnedProgressSubjects}
                selectedSubject={selectedSubject}
                selectedComp={selectedComp}
                history={history}
                classStudents={classStudents}
                onSelectSubject={(subj) => {
                  setSelectedSubject(subj);
                  setSelectedComp('Overall');
                }}
                onSelectComp={(subj, comp) => {
                  setSelectedSubject(subj);
                  setSelectedComp(comp);
                }}
                onOpenHistoryItem={handleOpenHistoryItem}
                onNavigateToGrader={() => openGradeFlow('details')}
                onTriggerAnalyze={openAnalyzeFlow}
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
                  const parsed = parseBoardToSelection(nextBoard);
                  setSyllabus(parsed.syllabus);
                  setQualification(parsed.qualification);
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
                    `Switched role to ${nextRole === 'teacher' ? 'Teacher' : 'Student'} (${studentName})`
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
          setCurrentView((prev) => (prev === 'welcome' ? 'home' : prev));
          showToast('Signed in! Workspace synced.');
        }}
      />

      <MarkingSchemeModal
        isOpen={msModalState.isOpen}
        initialTab={msModalState.tab}
        initialFile={msModalState.file}
        initialDraftScheme={msModalState.draftScheme}
        msPages={msQueuedPages}
        canGradeNow={queuedPages.length > 0}
        schemes={markingSchemes}
        activeSchemeId={activeMarkingSchemeId}
        defaultBoard={board}
        defaultPaperDetails={paperDetails}
        onClose={() =>
          setMsModalState({ isOpen: false, tab: 'library', file: null, draftScheme: null })
        }
        onRemoveMsPage={handleRemoveMsPage}
        onReparseMsPages={() => {
          setMsModalState({ isOpen: false, tab: 'library', file: null, draftScheme: null });
          handleParseMsPages();
        }}
        onProceedToGrade={(scheme) => {
          handleStartScan(scheme);
        }}
        onSelectScheme={(scheme) => {
          setActiveMarkingSchemeId(scheme.id);
          setPaperDetails((prev) => ({
            ...prev,
            subject: prev.subject || scheme.subject || '',
            year: prev.year || (scheme.year ? String(scheme.year) : ''),
            term: prev.term || scheme.term || '',
            paper: prev.paper || scheme.variant || scheme.paper_code || '',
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
          setMsVerifiedForPages(true);
          setPaperDetails((prev) => ({
            ...prev,
            subject: prev.subject || savedScheme.subject || '',
            year: prev.year || (savedScheme.year ? String(savedScheme.year) : ''),
            term: prev.term || savedScheme.term || '',
            paper: prev.paper || savedScheme.variant || savedScheme.paper_code || '',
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

      {deleteConfirm && (
        <div className="auth-backdrop" onClick={() => setDeleteConfirm(null)}>
          <div
            className="delete-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Delete folder confirmation"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="delete-confirm-title">Delete folder?</h3>
            <p className="delete-confirm-body">
              Are you sure you want to delete all the content in this folder?
              <br />
              <strong>
                {deleteConfirm.type === 'variant'
                  ? `${deleteConfirm.folder?.name} / ${deleteConfirm.variant?.name}`
                  : deleteConfirm.folder?.name}
              </strong>
            </p>
            <div className="delete-confirm-actions">
              <button
                type="button"
                className="secondary-btn qbtn"
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="delete-confirm-btn"
                onClick={handleConfirmDeleteFolder}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <GradingQueueWidget
        queue={gradingQueue}
        onOpenQueueItem={handleOpenQueueItem}
        onClearCompleted={() =>
          setGradingQueue((prev) =>
            prev.filter((j) => j.status === 'scanning' || j.status === 'queued')
          )
        }
      />

      <div className={`toast${toastVisible ? ' show' : ''}`}>{toastMsg}</div>
    </div>
  );
}
