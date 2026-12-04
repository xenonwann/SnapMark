'use client';

import { useEffect, useRef, useState } from 'react';
import { exportMarkedScriptPdf, exportQuestionReportPdf } from '@/lib/pdfExport';
import { isPdfPage, renderPdfUrlPage } from '@/lib/pdfRenderer';
import { summarizeQuestions } from '@/lib/regression';

export default function ResultsView({
  activeResult,
  isScanning,
  scanProgress,
  onResolveQuestion,
  onNavigate,
  onBack,
  onOpenGrader
}) {
  const [curPage, setCurPage] = useState(0);
  const [selectedQId, setSelectedQId] = useState(null);
  const [flagMode, setFlagMode] = useState(false);
  const [incorrectMode, setIncorrectMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [fontScale, setFontScale] = useState(1);
  const [splitPct, setSplitPct] = useState(52);
  const [isResizingSplit, setIsResizingSplit] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [exportingType, setExportingType] = useState('');
  const [pdfRenderState, setPdfRenderState] = useState({
    url: null,
    loading: false,
    error: null,
    numPages: 0
  });
  const [pageDims, setPageDims] = useState({ w: 600, h: 800 });
  const [imgFailed, setImgFailed] = useState(false);

  const resultsLayoutRef = useRef(null);
  const splitCleanupRef = useRef(null);
  const paperViewRef = useRef(null);
  const paperStageRef = useRef(null);
  const paperImgRef = useRef(null);
  const cardRefs = useRef({});
  const touchRef = useRef({ sx: null, d0: null, z0: 1 });

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('snapmark_results_split_v1');
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed)) {
          setSplitPct(Math.min(72, Math.max(30, parsed)));
        }
      }
    } catch {
      // Ignore storage errors.
    }
    return () => {
      splitCleanupRef.current?.();
    };
  }, []);

  const handleStartSplitResize = (e) => {
    if (e.button !== 0 || !resultsLayoutRef.current) return;
    e.preventDefault();
    setIsResizingSplit(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    let latestPct = splitPct;
    const onMove = (ev) => {
      const layoutEl = resultsLayoutRef.current;
      if (!layoutEl) return;
      const rect = layoutEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      latestPct = Math.min(72, Math.max(30, Number(pct.toFixed(1))));
      setSplitPct(latestPct);
    };

    const cleanup = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      setIsResizingSplit(false);
      splitCleanupRef.current = null;
    };

    const onUp = () => {
      try {
        window.localStorage.setItem('snapmark_results_split_v1', String(latestPct));
      } catch {
        // Ignore storage errors.
      }
      cleanup();
    };

    splitCleanupRef.current?.();
    splitCleanupRef.current = cleanup;
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const questions = activeResult?.questions || [];
  const pages = activeResult?.pages || [];
  const activePageData = pages[curPage];
  const singlePdfPage =
    pages.length === 1 && isPdfPage(pages[0]) && pages[0]?.previewUrl ? pages[0] : null;
  const pdfSourceUrl = singlePdfPage
    ? singlePdfPage.previewUrl
    : isPdfPage(activePageData) && activePageData?.previewUrl
      ? activePageData.previewUrl
      : null;
  const pdfPageNumber = singlePdfPage ? curPage + 1 : 1;
  const displayImageUrl =
    activePageData?.isImage && activePageData?.previewUrl
      ? activePageData.previewUrl
      : pdfRenderState.url;
  const hasRealImage = Boolean(displayImageUrl && !imgFailed);

  const maxQuestionPage = questions.reduce((max, q) => {
    const extraMax = (q.extraBoxes || []).reduce((m, eb) => Math.max(m, (eb.page || 0) + 1), 1);
    return Math.max(max, (q.page || 0) + 1, extraMax);
  }, 1);

  const totalPages = Math.max(
    1,
    pdfRenderState.numPages || 0,
    Number(activeResult?.totalPages) || 0,
    pages.length,
    maxQuestionPage
  );

  const resetKey = activeResult?.sessionKey || activeResult?.id;
  useEffect(() => {
    setCurPage(0);
    setSelectedQId(null);
    setFlagMode(false);
    setIncorrectMode(false);
    setZoom(1);
    setPageDims({ w: 600, h: 800 });
  }, [resetKey]);

  useEffect(() => {
    setImgFailed(false);
    const el = paperImgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0) {
      setPageDims({ w: el.naturalWidth, h: el.naturalHeight });
    }
  }, [displayImageUrl]);

  useEffect(() => {
    if (!pdfSourceUrl) {
      setPdfRenderState({ url: null, loading: false, error: null, numPages: 0 });
      return undefined;
    }

    let cancelled = false;
    setPdfRenderState((prev) => ({ ...prev, url: null, loading: true, error: null }));

    renderPdfUrlPage(pdfSourceUrl, pdfPageNumber)
      .then((res) => {
        if (cancelled) return;
        setPdfRenderState({
          url: res.imageUrl,
          loading: false,
          error: null,
          numPages: res.numPages || 0
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setPdfRenderState({
          url: null,
          loading: false,
          error: err?.message || 'Could not render PDF page.',
          numPages: 0
        });
      });

    return () => {
      cancelled = true;
    };
  }, [pdfSourceUrl, pdfPageNumber]);

  useEffect(() => {
    if (!fullscreen) return undefined;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [fullscreen]);

  const summary = summarizeQuestions(questions);
  const flaggedQuestions = questions.filter((q) => q.needs_review);
  const incorrectQuestions = questions.filter((q) => !q.needs_review && q.aw < q.av);
  const regularQuestions = questions.filter((q) => !q.needs_review);
  const activeFlagMode = flagMode && flaggedQuestions.length > 0;
  const activeIncorrectMode = incorrectMode && incorrectQuestions.length > 0;
  const navList =
    activeFlagMode && activeIncorrectMode
      ? questions.filter((q) => q.needs_review || q.aw < q.av)
      : activeFlagMode
        ? flaggedQuestions
        : activeIncorrectMode
          ? incorrectQuestions
          : questions;
  const navPrefix =
    activeFlagMode && activeIncorrectMode
      ? 'Flagged & Incorrect'
      : activeFlagMode
        ? 'Flagged'
        : activeIncorrectMode
          ? 'Incorrect'
          : 'Question';
  const navIndex = navList.findIndex((q) => q.id === selectedQId);
  const counterLabel = `${navPrefix} ${
    navIndex < 0 ? '-' : navIndex + 1
  } / ${navList.length}`;

  const selectQuestion = (id, from) => {
    const q = questions.find((item) => item.id === id);
    if (!q) return;
    setSelectedQId(id);
    setCurPage(q.page || 0);

    if (from !== 'report') {
      setTimeout(() => {
        cardRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 20);
    }
    if (from !== 'paper') {
      setTimeout(() => {
        const pv = paperViewRef.current;
        const ps = paperStageRef.current;
        if (pv && ps) {
          pv.scrollTo({
            top: Math.max(0, q.box[1] * ps.clientHeight - 30),
            behavior: 'smooth'
          });
        }
      }, 20);
    }
  };

  const stepQuestion = (delta) => {
    if (!navList.length) return;
    const idx = navList.findIndex((q) => q.id === selectedQId);
    const nextIdx =
      idx < 0
        ? delta > 0
          ? 0
          : navList.length - 1
        : Math.min(navList.length - 1, Math.max(0, idx + delta));
    selectQuestion(navList[nextIdx].id, 'nav');
  };

  const changePage = (delta) => {
    setCurPage((p) => Math.min(totalPages - 1, Math.max(0, p + delta)));
  };

  const pageQuestions = questions.filter((q) => (q.page || 0) === curPage);
  const pageOverlays = [];
  questions.forEach((q) => {
    if ((q.page || 0) === curPage) {
      pageOverlays.push({ q, box: q.box, isCont: false });
    }
    (q.extraBoxes || []).forEach((eb) => {
      if ((eb?.page || 0) === curPage && Array.isArray(eb.box)) {
        pageOverlays.push({ q, box: eb.box, isCont: true });
      }
    });
  });

  const touchDist = (e) =>
    Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY
    );

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      touchRef.current.d0 = touchDist(e);
      touchRef.current.z0 = zoom;
    } else if (e.touches.length === 1) {
      touchRef.current.sx = e.touches[0].clientX;
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && touchRef.current.d0) {
      const nextZoom = Math.min(3, Math.max(1, (touchRef.current.z0 * touchDist(e)) / touchRef.current.d0));
      setZoom(nextZoom);
    }
  };

  const handleTouchEnd = (e) => {
    if (touchRef.current.sx !== null && zoom === 1 && e.changedTouches.length) {
      const dx = e.changedTouches[0].clientX - touchRef.current.sx;
      if (Math.abs(dx) > 60) changePage(dx < 0 ? 1 : -1);
    }
    touchRef.current.sx = null;
    touchRef.current.d0 = null;
  };

  const renderSvgOverlayContent = (withBackgroundPaper, W = 600, H = 800) => {
    const ink = '#e5484d';
    const u = Math.max(0.5, W / 600);
    const markFontSize = Math.round(30 * u);
    const tagFontSize = Math.round(20 * u);
    const qMarkFontSize = Math.round(34 * u);
    const haloStrokeW = Math.max(4, Math.round(6 * u));
    const inkStrokeW = Math.max(2.5, Number((4 * u).toFixed(2)));
    const padX = 10 * u;
    const padY = 8 * u;

    return (
      <>
        {withBackgroundPaper && (
          <>
            <rect width={W} height={H} fill="#fffdf8" />
            {Array.from({ length: 29 }, (_, idx) => {
              const y = 50 + idx * 26;
              return <line key={y} x1={30} x2={W - 30} y1={y} y2={y} stroke="#e3e9e5" />;
            })}
            {pageQuestions.map((q) => {
              const x = q.box[0] * W;
              const y = q.box[1] * H;
              const w = q.box[2] * W;
              return (
                <g key={`bg-${q.id}`}>
                  <text x={x + 6} y={y + 18} fontSize="14" fontWeight="700" fill="#4b5550">
                    Q{q.label || q.n}
                  </text>
                  {[0, 1, 2].map((i) => (
                    <rect
                      key={i}
                      x={x + 44}
                      y={y + 30 + i * 30}
                      width={Math.max(20, w * (0.74 - i * 0.14) - 44)}
                      height={7}
                      rx={3.5}
                      fill="#8a948f"
                      opacity="0.5"
                    />
                  ))}
                </g>
              );
            })}
          </>
        )}

        {/* Layer 1: Question bounding-box highlights */}
        {pageOverlays.map(({ q, box, isCont }, idx) => {
          const x = box[0] * W;
          const y = box[1] * H;
          const w = box[2] * W;
          const h = box[3] * H;
          const sel = q.id === selectedQId;
          const ok = q.aw === q.av;
          const key = `hl-${q.id}-${isCont ? `c${idx}` : 'm'}`;

          if (q.needs_review) {
            return (
              <rect
                key={key}
                x={x}
                y={y}
                width={w}
                height={h}
                rx={6 * u}
                fill={sel ? 'rgba(245,158,11,0.22)' : 'rgba(245,158,11,0.10)'}
                stroke="#f59e0b"
                strokeWidth={(sel ? 4 : 3) * u}
                strokeDasharray={sel ? undefined : `${8 * u} ${5 * u}`}
              />
            );
          }

          if (sel) {
            return (
              <rect
                key={key}
                x={x + 2 * u}
                y={y + 2 * u}
                width={Math.max(4, w - 4 * u)}
                height={Math.max(4, h - 4 * u)}
                rx={6 * u}
                fill={ok ? 'rgba(56,199,72,0.14)' : 'rgba(229,72,77,0.10)'}
                stroke={ok ? '#259632' : ink}
                strokeWidth={4 * u}
              />
            );
          }

          if (!withBackgroundPaper) {
            return (
              <rect
                key={key}
                x={x + 1 * u}
                y={y + 1 * u}
                width={Math.max(4, w - 2 * u)}
                height={Math.max(4, h - 2 * u)}
                rx={6 * u}
                fill="transparent"
                stroke={ok ? 'rgba(37,150,50,0.30)' : 'rgba(229,72,77,0.32)'}
                strokeDasharray={isCont ? `${7 * u} ${4 * u}` : undefined}
                strokeWidth={1.8 * u}
              />
            );
          }
          return null;
        })}

        {/* Layer 2: Scaled Red/Orange ink annotations */}
        <g
          style={{ pointerEvents: 'none' }}
          fill="none"
          stroke={ink}
          strokeWidth={inkStrokeW}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {pageOverlays.map(({ q, box, isCont }, idx) => {
            const x = box[0] * W;
            const y = box[1] * H;
            const w = box[2] * W;
            const h = box[3] * H;
            const labelTag = `Q${q.label || q.n}${isCont ? ' (cont.)' : ''}`;
            const key = `ink-${q.id}-${isCont ? `c${idx}` : 'm'}`;

            if (q.needs_review) {
              return (
                <g key={key}>
                  {!withBackgroundPaper && (
                    <text
                      x={x + padX}
                      y={y + Math.min(h - padY, tagFontSize + padY)}
                      fill="#b45309"
                      stroke="rgba(255,255,255,0.92)"
                      strokeWidth={haloStrokeW}
                      paintOrder="stroke"
                      fontSize={tagFontSize}
                      fontWeight="800"
                    >
                      {labelTag}
                    </text>
                  )}
                  <text
                    x={x + w - padX}
                    y={y + Math.min(h - padY, qMarkFontSize + 2 * u)}
                    textAnchor="end"
                    fill="#f59e0b"
                    stroke="rgba(255,255,255,0.92)"
                    strokeWidth={haloStrokeW}
                    paintOrder="stroke"
                    fontSize={qMarkFontSize}
                    fontWeight="800"
                  >
                    ?
                  </text>
                </g>
              );
            }

            const markStr = isCont ? `↳ ${q.aw}/${q.av} (cont.)` : `${q.aw}/${q.av}`;
            const activeMarkFontSize = isCont ? tagFontSize : markFontSize;
            const estMarkW = markStr.length * 0.62 * activeMarkFontSize;
            const compactRow = h < 96 * u;
            const markRightX = x + w - padX;
            const markBaselineY = y + h - padY;

            const iconSpan = q.aw === q.av ? 29 * u : 19 * u;
            const tickStartX = compactRow
              ? Math.max(x + padX, markRightX - estMarkW - 14 * u - 29 * u)
              : Math.max(x + padX, x + w - padX - 32 * u);
            const tickStartY = compactRow
              ? Math.max(y + padY + 8 * u, markBaselineY - activeMarkFontSize * 0.45)
              : y + Math.min(h * 0.34, 20 * u);
            const crossStartX = compactRow
              ? Math.max(x + padX, markRightX - estMarkW - 14 * u - iconSpan)
              : Math.max(x + padX, x + w - padX - 24 * u);
            const crossStartY = compactRow
              ? Math.max(y + padY, markBaselineY - activeMarkFontSize * 0.72)
              : y + Math.min(h * 0.28, 10 * u);

            return (
              <g key={key}>
                {!withBackgroundPaper && (
                  <text
                    x={x + padX}
                    y={y + Math.min(h - padY, tagFontSize + padY)}
                    fill={q.aw === q.av ? '#15803d' : ink}
                    stroke="rgba(255,255,255,0.92)"
                    strokeWidth={haloStrokeW}
                    paintOrder="stroke"
                    fontSize={tagFontSize}
                    fontWeight="800"
                  >
                    {labelTag}
                  </text>
                )}
                <text
                  x={markRightX}
                  y={markBaselineY}
                  textAnchor="end"
                  fill={ink}
                  stroke="rgba(255,255,255,0.94)"
                  strokeWidth={haloStrokeW}
                  paintOrder="stroke"
                  fontSize={activeMarkFontSize}
                  fontWeight="800"
                >
                  {markStr}
                </text>
                {!isCont && q.aw === q.av ? (
                  <>
                    <path
                      d={`M${tickStartX} ${tickStartY} l${9 * u} ${10 * u} l${20 * u} ${-20 * u}`}
                      stroke="rgba(255,255,255,0.85)"
                      strokeWidth={inkStrokeW + 3 * u}
                    />
                    <path
                      d={`M${tickStartX} ${tickStartY} l${9 * u} ${10 * u} l${20 * u} ${-20 * u}`}
                      stroke={ink}
                      strokeWidth={inkStrokeW}
                    />
                  </>
                ) : !isCont ? (
                  <>
                    <path
                      d={`M${crossStartX} ${crossStartY} l${19 * u} ${19 * u} M${crossStartX + 19 * u} ${crossStartY} l${-19 * u} ${19 * u}`}
                      stroke="rgba(255,255,255,0.85)"
                      strokeWidth={inkStrokeW + 3 * u}
                    />
                    <path
                      d={`M${crossStartX} ${crossStartY} l${19 * u} ${19 * u} M${crossStartX + 19 * u} ${crossStartY} l${-19 * u} ${19 * u}`}
                      stroke={ink}
                      strokeWidth={inkStrokeW}
                    />
                    {withBackgroundPaper && (
                      <>
                        <ellipse cx={x + w * 0.42} cy={y + 63 * u} rx={w * 0.3} ry={15 * u} />
                        <path d={`M${x + 44 * u} ${y + h - 24 * u} H${x + w * 0.55}`} />
                      </>
                    )}
                  </>
                ) : null}
              </g>
            );
          })}
        </g>

        {/* Layer 3: Clickable bounding-box hit targets */}
        {pageOverlays.map(({ q, box, isCont }, idx) => {
          const x = box[0] * W;
          const y = box[1] * H;
          const w = box[2] * W;
          const h = box[3] * H;
          return (
            <rect
              key={`hit-${q.id}-${isCont ? `c${idx}` : 'm'}`}
              className={`hit${q.needs_review ? ' flag-hit' : ''}`}
              x={x}
              y={y}
              width={w}
              height={h}
              rx={6 * u}
              onClick={() => selectQuestion(q.id, 'paper')}
            />
          );
        })}
      </>
    );
  };

  const renderQuestionCard = (q) => {
    const fl = Boolean(q.needs_review);
    const ok = q.aw === q.av;
    const hasMistake = !fl && q.aw < q.av;
    const spanPages = Array.from(
      new Set([q.page || 0, ...(q.extraBoxes || []).map((eb) => eb.page || 0)])
    )
      .sort((a, b) => a - b)
      .map((p) => p + 1);

    return (
      <div
        key={q.id}
        ref={(el) => {
          cardRefs.current[q.id] = el;
        }}
        className={`rq-card${fl ? ' flagged' : ''}${hasMistake ? ' mistake' : ''}${q.id === selectedQId ? ' sel' : ''}`}
        onClick={() => selectQuestion(q.id, 'report')}
      >
        <div className="rq-t">
          <span>
            Q{q.label || q.n}: {q.title}
          </span>
          <span>
            {ok ? '✓' : '✗'} {q.aw}/{q.av}
            {fl ? '?' : ''}
          </span>
        </div>
        <div className="rq-b">
          <div>
            <b>Your answer:</b> {q.ans}
          </div>
          <div>
            <b>Correct:</b> {q.correct}
          </div>
          <div>{q.why}</div>
          <div>
            Topic: {q.topic}
            {spanPages.length > 1 && (
              <span className="rq-pages-pill">Pages {spanPages.join(', ')}</span>
            )}
            {fl && q.flagWhy ? (
              <>
                {' '}
                <span className="flag-why">({q.flagWhy})</span>
              </>
            ) : null}
          </div>
          {fl && (
            <div className="rq-act">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onResolveQuestion(q.id, 'correct');
                }}
              >
                Mark correct
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onResolveQuestion(q.id, 'incorrect');
                }}
              >
                Mark incorrect
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const headerLabel = activeResult?.headerLabel || 'Graded Paper';
  const titleLabel = activeResult?.titleLabel || 'Graded Paper';
  const candidateLabel = activeResult?.candidateLabel || 'CANDIDATE: STUDENT';

  return (
    <section
      className={`view-section active${fullscreen ? ' results-fullscreen' : ''}`}
      id="view-results"
    >
      <div className="grader-header">
        <div>
          <h1>&gt;&gt; Results</h1>
          <p>
            SnapMarker AI-powered grading breakdown &amp; marking scheme comparison
            {activeResult?.model ? ` • Graded by ${activeResult.model}` : ''}
          </p>
          {activeResult?.summaryNotes && (
            <p style={{ fontSize: '0.84rem', marginTop: 4, color: 'var(--accent-dark)', fontWeight: 600 }}>
              {activeResult.summaryNotes}
            </p>
          )}
        </div>
      </div>

      {scanProgress?.active && !isScanning && (
        <div className="live-stream-banner">
          <div className="live-stream-row">
            <span>
              <span className="live-stream-dot" />
              {scanProgress.message || 'Streaming remaining pages...'}
            </span>
            <span>
              {scanProgress.completedPages || 0} / {scanProgress.totalPages || totalPages} pages
            </span>
          </div>
          <div className="live-stream-track">
            <div
              className="live-stream-fill"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(
                    8,
                    Math.round(
                      ((scanProgress.completedPages || 0) /
                        Math.max(1, scanProgress.totalPages || totalPages)) *
                        100
                    )
                  )
                )}%`
              }}
            />
          </div>
        </div>
      )}

      <div
        ref={resultsLayoutRef}
        className={`results-layout${isResizingSplit ? ' resizing' : ''}`}
        style={{ '--results-left': `${splitPct}%` }}
      >
        <div className="marked-pdf-panel">
          <div className="pdf-paper-header">
            <span>{headerLabel}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="page-label">
                Page {curPage + 1} / {totalPages}
              </span>
              <button
                type="button"
                className="results-fullscreen-btn"
                onClick={() => setFullscreen((f) => !f)}
              >
                {fullscreen ? '✕ Exit fullscreen' : '⛶ Fullscreen'}
              </button>
            </span>
          </div>

          {isScanning ? (
            <div className="pdf-loading-state">
              <div className="scanner-beam" />
              <div className="spinner-ring" />
              <div style={{ fontWeight: 800, fontSize: '1rem', marginBottom: 4 }}>
                {titleLabel}
              </div>
              <div style={{ color: 'var(--accent-dark)', fontWeight: 700, fontSize: '0.9rem' }}>
                Reading {totalPages} page(s) and checking against the marking scheme...
              </div>
            </div>
          ) : (
            <div className="pdf-sheet-preview ready">
              <div className="paper-cand">
                <span>{candidateLabel}</span>
                <span>Marked script</span>
              </div>

              <div className="paper-view-wrap">
                <button
                  type="button"
                  className="pg-arrow left"
                  disabled={curPage === 0}
                  onClick={() => changePage(-1)}
                  aria-label="Previous page"
                >
                  &#8249;
                </button>

                <div
                  className="paper-view"
                  ref={paperViewRef}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                >
                  <div
                    className="paper-stage"
                    ref={paperStageRef}
                    style={{ width: `${zoom * 100}%` }}
                  >
                    {pdfRenderState.loading && !displayImageUrl ? (
                      <div className="pdf-loading-state" style={{ minHeight: 420 }}>
                        <div className="spinner-ring" />
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                          Rendering page {curPage + 1}...
                        </div>
                      </div>
                    ) : hasRealImage ? (
                      <div className="paper-canvas-stack">
                        <img
                          ref={paperImgRef}
                          className="paper-bg-img"
                          src={displayImageUrl}
                          alt={`Exam page ${curPage + 1}`}
                          onLoad={(e) => {
                            const nw = e.currentTarget.naturalWidth;
                            const nh = e.currentTarget.naturalHeight;
                            if (nw > 0 && nh > 0) {
                              setPageDims({ w: nw, h: nh });
                            }
                          }}
                          onError={() => setImgFailed(true)}
                        />
                        <svg
                          className="paper-overlay-svg"
                          viewBox={`0 0 ${pageDims.w} ${pageDims.h}`}
                          preserveAspectRatio="none"
                        >
                          {renderSvgOverlayContent(false, pageDims.w, pageDims.h)}
                        </svg>
                      </div>
                    ) : (
                      <svg className="paper-svg" viewBox="0 0 600 800">
                        {renderSvgOverlayContent(true, 600, 800)}
                      </svg>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className="pg-arrow right"
                  disabled={curPage >= totalPages - 1}
                  onClick={() => changePage(1)}
                  aria-label="Next page"
                >
                  &#8250;
                </button>

                <div className="page-badge">
                  Page {curPage + 1} / {totalPages} · {counterLabel}
                </div>

                <div className="zoom-ctl">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(1, z - 0.25))}
                    aria-label="Zoom out"
                  >
                    &minus;
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                    aria-label="Zoom in"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="q-nav">
                <button
                  type="button"
                  className="secondary-btn qbtn"
                  onClick={() => stepQuestion(-1)}
                >
                  Previous question
                </button>
                <button
                  type="button"
                  className="secondary-btn qbtn"
                  onClick={() => stepQuestion(1)}
                >
                  Next question
                </button>
                <button
                  type="button"
                  className={`flag-toggle${activeFlagMode ? ' on' : ''}`}
                  disabled={flaggedQuestions.length === 0}
                  onClick={() => {
                    const next = !flagMode;
                    setFlagMode(next);
                    const combined =
                      next && activeIncorrectMode
                        ? questions.filter((q) => q.needs_review || q.aw < q.av)
                        : next
                          ? flaggedQuestions
                          : activeIncorrectMode
                            ? incorrectQuestions
                            : questions;
                    if (
                      combined.length &&
                      !combined.some((q) => q.id === selectedQId)
                    ) {
                      selectQuestion(combined[0].id, 'nav');
                    }
                  }}
                >
                  <span className="flag-dot" />
                  Flagged
                </button>
                <button
                  type="button"
                  className={`flag-toggle incorrect-toggle${activeIncorrectMode ? ' on' : ''}`}
                  disabled={incorrectQuestions.length === 0}
                  onClick={() => {
                    const next = !incorrectMode;
                    setIncorrectMode(next);
                    const combined =
                      activeFlagMode && next
                        ? questions.filter((q) => q.needs_review || q.aw < q.av)
                        : activeFlagMode
                          ? flaggedQuestions
                          : next
                            ? incorrectQuestions
                            : questions;
                    if (
                      combined.length &&
                      !combined.some((q) => q.id === selectedQId)
                    ) {
                      selectQuestion(combined[0].id, 'nav');
                    }
                  }}
                >
                  <span className="flag-dot" />
                  Incorrect
                </button>
                <span className="q-counter">{counterLabel}</span>
              </div>
            </div>
          )}
        </div>

        <div
          className={`results-resizer${isResizingSplit ? ' dragging' : ''}`}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize scan and report panels"
          title="Drag to resize panels (double-click to reset)"
          onMouseDown={handleStartSplitResize}
          onDoubleClick={() => {
            setSplitPct(52);
            try {
              window.localStorage.setItem('snapmark_results_split_v1', '52');
            } catch {
              // Ignore storage errors.
            }
          }}
        />

        <div className="results-summary-panel" style={{ '--rs': fontScale }}>
          <div className="rs-top">
            <div className="rs-paper-title" id="resultPaperTitle">
              {titleLabel}
            </div>

            <div className="score-banner">
              <div>
                <div className="rs-eyebrow-label">
                  Marks
                </div>
                <div className="score-big">
                  {summary.awarded}/{summary.available}{' '}
                  <span className="score-pct">[{summary.percent}%]</span>
                </div>
                <span className={`status-chip ${summary.flaggedCount ? 'prov' : 'final'}`}>
                  {summary.flaggedCount
                    ? `Provisional: ${summary.flaggedCount} to review`
                    : 'Final'}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="rs-eyebrow-label" style={{ marginBottom: 4 }}>
                  Grade
                </div>
                <div className="grade-box">{summary.grade}</div>
              </div>
            </div>

            <div className="counts-row">
              <div className="count-chip">
                <span style={{ color: 'var(--text-secondary)' }}>Correct Answers</span>
                <span style={{ color: 'var(--accent-dark)' }}>{summary.correctCount}</span>
              </div>
              <div className="count-chip">
                <span style={{ color: 'var(--text-secondary)' }}>Incorrect Answers</span>
                <span style={{ color: 'var(--danger)' }}>{summary.incorrectCount}</span>
              </div>
            </div>

            {flaggedQuestions.length > 0 && (
              <div className="review-banner">
                <span>
                  {flaggedQuestions.length} question{flaggedQuestions.length > 1 ? 's' : ''} need
                  your check
                </span>
                <button
                  type="button"
                  className="secondary-btn qbtn"
                  onClick={() => {
                    setFlagMode(true);
                    selectQuestion(flaggedQuestions[0].id, 'nav');
                  }}
                >
                  Review
                </button>
              </div>
            )}

            <div className="rs-tools">
              <span>Question reports</span>
              <span>
                Text size{' '}
                <button
                  type="button"
                  onClick={() => setFontScale((f) => Math.max(0.85, Number((f - 0.1).toFixed(2))))}
                  aria-label="Smaller text"
                >
                  &minus;
                </button>
                <button
                  type="button"
                  onClick={() => setFontScale((f) => Math.min(1.4, Number((f + 0.1).toFixed(2))))}
                  aria-label="Larger text"
                >
                  +
                </button>
              </span>
            </div>
          </div>

          <div className="report-scroll">
            <div>
              {regularQuestions.map(renderQuestionCard)}
              {flaggedQuestions.length > 0 && (
                <>
                  <div className="rq-head flag">
                    Low confidence: needs your review ({flaggedQuestions.length})
                  </div>
                  {flaggedQuestions.map(renderQuestionCard)}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="results-actions">
        <div className="download-menu-wrap">
          <button
            type="button"
            className="secondary-btn"
            disabled={Boolean(exportingType) || isScanning}
            onClick={() => setDownloadMenuOpen((prev) => !prev)}
          >
            {exportingType ? 'Generating PDF...' : 'Download ▾'}
          </button>
          {downloadMenuOpen && (
            <div className="download-dropdown">
              <button
                type="button"
                className="download-option-btn"
                onClick={async () => {
                  setDownloadMenuOpen(false);
                  setExportingType('marked');
                  try {
                    await exportMarkedScriptPdf({
                      pages,
                      questions,
                      totalPages,
                      headerLabel
                    });
                  } finally {
                    setExportingType('');
                  }
                }}
              >
                Marked Script (PDF)
              </button>
              <button
                type="button"
                className="download-option-btn"
                onClick={async () => {
                  setDownloadMenuOpen(false);
                  setExportingType('report');
                  try {
                    await exportQuestionReportPdf({ activeResult, summary });
                  } finally {
                    setExportingType('');
                  }
                }}
              >
                Question Report (PDF)
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          className="secondary-btn"
          onClick={() => (onBack ? onBack() : onNavigate('folders'))}
        >
          Back
        </button>
        <button type="button" className="secondary-btn" onClick={() => onNavigate('home')}>
          Return to Dashboard
        </button>
        <button type="button" className="primary-btn" onClick={onOpenGrader}>
          + Next Scan
        </button>
      </div>
    </section>
  );
}
