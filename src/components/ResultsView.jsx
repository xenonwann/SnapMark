'use client';

import { useEffect, useRef, useState } from 'react';
import { summarizeQuestions } from '@/lib/regression';

export default function ResultsView({
  activeResult,
  isScanning,
  onResolveQuestion,
  onNavigate
}) {
  const [curPage, setCurPage] = useState(0);
  const [selectedQId, setSelectedQId] = useState(null);
  const [flagMode, setFlagMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [fontScale, setFontScale] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  const paperViewRef = useRef(null);
  const paperStageRef = useRef(null);
  const cardRefs = useRef({});
  const touchRef = useRef({ sx: null, d0: null, z0: 1 });

  const questions = activeResult?.questions || [];
  const pages = activeResult?.pages || [];
  const totalPages = Math.max(
    2,
    Number(activeResult?.totalPages) || 0,
    pages.length,
    questions.reduce((max, q) => Math.max(max, (q.page || 0) + 1), 1)
  );

  useEffect(() => {
    setCurPage(0);
    setSelectedQId(null);
    setFlagMode(false);
    setZoom(1);
  }, [activeResult?.id]);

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
  const regularQuestions = questions.filter((q) => !q.needs_review);
  const activeFlagMode = flagMode && flaggedQuestions.length > 0;
  const navList = activeFlagMode ? flaggedQuestions : questions;
  const navIndex = navList.findIndex((q) => q.id === selectedQId);
  const counterLabel = `${activeFlagMode ? 'Flagged' : 'Question'} ${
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

  const activePageData = pages[curPage];
  const hasRealImage = Boolean(activePageData?.isImage && activePageData?.previewUrl);
  const pageQuestions = questions.filter((q) => (q.page || 0) === curPage);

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

  const renderSvgOverlayContent = (withBackgroundPaper) => {
    const W = 600;
    const H = 800;
    const ink = '#e5484d';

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
        {pageQuestions.map((q) => {
          const x = q.box[0] * W;
          const y = q.box[1] * H;
          const w = q.box[2] * W;
          const h = q.box[3] * H;
          const sel = q.id === selectedQId;

          if (q.needs_review) {
            return (
              <rect
                key={`hl-${q.id}`}
                x={x}
                y={y}
                width={w}
                height={h}
                rx={6}
                fill={sel ? 'rgba(245,158,11,0.22)' : 'rgba(245,158,11,0.10)'}
                stroke="#f59e0b"
                strokeWidth={sel ? 4 : 3}
                strokeDasharray={sel ? undefined : '8 5'}
              />
            );
          }

          if (sel) {
            return (
              <rect
                key={`hl-${q.id}`}
                x={x + 2}
                y={y + 2}
                width={w - 4}
                height={h - 4}
                rx={6}
                fill="rgba(56,199,72,0.14)"
                stroke="#259632"
                strokeWidth={4}
              />
            );
          }
          return null;
        })}

        {/* Layer 2: Red/Orange ink annotations */}
        <g
          style={{ pointerEvents: 'none' }}
          fill="none"
          stroke={ink}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {pageQuestions.map((q) => {
            const x = q.box[0] * W;
            const y = q.box[1] * H;
            const w = q.box[2] * W;
            const h = q.box[3] * H;

            if (q.needs_review) {
              return (
                <text
                  key={`ink-${q.id}`}
                  x={x + w - 10}
                  y={y + 28}
                  textAnchor="end"
                  fill="#f59e0b"
                  stroke="none"
                  fontSize="26"
                  fontWeight="800"
                >
                  ?
                </text>
              );
            }

            return (
              <g key={`ink-${q.id}`}>
                <text
                  x={x + w - 10}
                  y={y + h - 10}
                  textAnchor="end"
                  fill={ink}
                  stroke="none"
                  fontSize="22"
                  fontWeight="700"
                >
                  {q.aw}/{q.av}
                </text>
                {q.aw === q.av ? (
                  <path d={`M${x + w - 62} ${y + 18} l7 8 l15 -18`} />
                ) : (
                  <>
                    <path
                      d={`M${x + w - 60} ${y + 8} l16 16 M${x + w - 44} ${y + 8} l-16 16`}
                    />
                    <ellipse cx={x + w * 0.42} cy={y + 63} rx={w * 0.3} ry={15} />
                    <path d={`M${x + 44} ${y + h - 24} H${x + w * 0.55}`} />
                  </>
                )}
              </g>
            );
          })}
        </g>

        {/* Layer 3: Clickable bounding-box hit targets */}
        {pageQuestions.map((q) => {
          const x = q.box[0] * W;
          const y = q.box[1] * H;
          const w = q.box[2] * W;
          const h = q.box[3] * H;
          return (
            <rect
              key={`hit-${q.id}`}
              className={`hit${q.needs_review ? ' flag-hit' : ''}`}
              x={x}
              y={y}
              width={w}
              height={h}
              rx={6}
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
    return (
      <div
        key={q.id}
        ref={(el) => {
          cardRefs.current[q.id] = el;
        }}
        className={`rq-card${fl ? ' flagged' : ''}${q.id === selectedQId ? ' sel' : ''}`}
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

  const headerLabel = activeResult?.headerLabel || 'Physics / 2024 / Oct / U3';
  const titleLabel = activeResult?.titleLabel || 'Physics / 2024 / Oct / U3';
  const candidateLabel = activeResult?.candidateLabel || 'CANDIDATE: KAUNG SETT HEIN';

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

      <div className="results-layout">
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
                    {hasRealImage ? (
                      <div className="paper-canvas-stack">
                        <img
                          className="paper-bg-img"
                          src={activePageData.previewUrl}
                          alt={`Exam page ${curPage + 1}`}
                        />
                        <svg className="paper-overlay-svg" viewBox="0 0 600 800">
                          {renderSvgOverlayContent(false)}
                        </svg>
                      </div>
                    ) : (
                      <svg className="paper-svg" viewBox="0 0 600 800">
                        {renderSvgOverlayContent(true)}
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
                    if (
                      next &&
                      flaggedQuestions.length &&
                      !flaggedQuestions.some((q) => q.id === selectedQId)
                    ) {
                      selectQuestion(flaggedQuestions[0].id, 'nav');
                    }
                  }}
                >
                  <span className="flag-dot" />
                  Flagged
                </button>
                <span className="q-counter">{counterLabel}</span>
              </div>
            </div>
          )}
        </div>

        <div className="results-summary-panel">
          <div className="rs-top">
            <div style={{ fontWeight: 800, fontSize: '1.05rem' }} id="resultPaperTitle">
              {titleLabel}
            </div>

            <div className="score-banner">
              <div>
                <div
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: 'var(--text-secondary)',
                    textTransform: 'uppercase'
                  }}
                >
                  Marks
                </div>
                <div className="score-big">
                  {summary.awarded}/{summary.available}{' '}
                  <span style={{ fontSize: '1.05rem' }}>[{summary.percent}%]</span>
                </div>
                <span className={`status-chip ${summary.flaggedCount ? 'prov' : 'final'}`}>
                  {summary.flaggedCount
                    ? `Provisional: ${summary.flaggedCount} to review`
                    : 'Final'}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: 'var(--text-secondary)',
                    textTransform: 'uppercase',
                    marginBottom: 4
                  }}
                >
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

          <div className="report-scroll" style={{ '--rs': fontScale }}>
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
        <button type="button" className="secondary-btn" onClick={() => onNavigate('folders')}>
          View in Folder
        </button>
        <button type="button" className="secondary-btn" onClick={() => onNavigate('home')}>
          🏠 Return Home
        </button>
        <button type="button" className="primary-btn" onClick={() => onNavigate('grader')}>
          + Next Scan
        </button>
      </div>
    </section>
  );
}
