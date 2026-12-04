'use client';

import { useState } from 'react';
import { getPapersFor } from '@/lib/examCatalog';
import { computeSubjectCombinedOverview } from '@/lib/gradeBoundaries';
import {
  getRealComponentProgress,
  getRealSubjectVariants,
  isRawPaperCode
} from '@/lib/progress';
import { computeLinearRegression } from '@/lib/regression';

function RegressionChart({ points, slope, intercept }) {
  const n = points?.length || 0;
  if (n === 0) {
    return (
      <div className="empty-state-box">
        <p>No graded past papers in this category yet.</p>
      </div>
    );
  }

  const W = 680;
  const H = 230;
  const padL = 44;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const minVal = Math.min(...points.map((p) => p.pct));
  const minY = Math.max(0, Math.min(50, Math.floor(minVal / 10) * 10 - 10));
  const maxY = 100;
  const step = maxY - minY <= 50 ? 10 : 20;
  const ticks = [];
  for (let v = minY; v <= maxY; v += step) {
    ticks.push(v);
  }
  if (ticks[ticks.length - 1] !== maxY) ticks.push(maxY);

  const getX = (i) => (n === 1 ? padL + plotW / 2 : padL + (i / Math.max(1, n - 1)) * plotW);
  const getY = (val) => padT + ((maxY - val) / Math.max(1, maxY - minY)) * plotH;

  const polylinePoints = points.map((p, i) => `${getX(i)},${getY(p.pct)}`).join(' ');
  const regY1 = Math.max(minY, Math.min(maxY, intercept));
  const regY2 = Math.max(minY, Math.min(maxY, intercept + slope * Math.max(0, n - 1)));

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: 480, height: 'auto', display: 'block' }}>
        {ticks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="var(--border)"
                strokeDasharray="3 3"
              />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">
                {tick}%
              </text>
            </g>
          );
        })}

        {n > 1 && (
          <>
            <line
              x1={getX(0)}
              y1={getY(regY1)}
              x2={getX(n - 1)}
              y2={getY(regY2)}
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />
            <polyline fill="none" stroke="var(--accent)" strokeWidth="2.5" points={polylinePoints} />
          </>
        )}

        {points.map((p, i) => (
          <g key={`${p.date}-${i}`}>
            <circle
              cx={getX(i)}
              cy={getY(p.pct)}
              r="5.5"
              fill="var(--accent)"
              stroke="var(--bg-surface)"
              strokeWidth="2"
            />
            <text
              x={getX(i)}
              y={getY(p.pct) - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="var(--text-primary)"
            >
              {p.pct}%
            </text>
            <text
              x={getX(i)}
              y={H - 10}
              textAnchor="middle"
              fontSize="11"
              fill="var(--text-secondary)"
            >
              {p.date}
            </text>
          </g>
        ))}
      </svg>

      <div style={{ display: 'flex', gap: 18, fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 8 }}>
        <span>
          <strong style={{ color: 'var(--accent)' }}>●</strong> Past Paper Data Points
        </span>
        {n > 1 && (
          <span>
            <strong style={{ color: '#f59e0b' }}>---</strong> Line of Regression
          </span>
        )}
      </div>
    </>
  );
}

export default function ProgressView({
  role,
  syllabus,
  qualification,
  markingSchemes = [],
  subjectsData,
  pinnedSubjects = [],
  selectedSubject,
  selectedComp,
  history,
  classStudents,
  onSelectSubject,
  onSelectComp,
  onOpenHistoryItem,
  onNavigateToGrader,
  onTriggerAnalyze
}) {
  const [selectedStudentId, setSelectedStudentId] = useState(classStudents[0]?.id || '');
  const [sortMode, setSortMode] = useState('alpha');
  const [selectedTeacherSubj, setSelectedTeacherSubj] = useState('');

  if (role === 'teacher') {
    if (!classStudents || classStudents.length === 0) {
      return (
        <section className="view-section active" id="view-progress">
          <div className="progress-page-title-block">
            <h1>Class &amp; Student Progress</h1>
            <p>
              Scan student papers in Teacher mode to track per-student progression and chapter mastery.
            </p>
          </div>
          <div className="card">
            <div className="empty-state-box">
              <p>No graded student papers yet. Once you scan papers, student progress cards will appear here.</p>
              <button type="button" className="primary-btn" onClick={onNavigateToGrader}>
                + Grade a paper
              </button>
            </div>
          </div>
        </section>
      );
    }

    const sortedStudents = [...classStudents].sort((a, b) => {
      const avgA = parseFloat(a.avg) || 0;
      const avgB = parseFloat(b.avg) || 0;
      if (sortMode === 'high-low') return avgB - avgA;
      if (sortMode === 'low-high') return avgA - avgB;
      return a.name.localeCompare(b.name);
    });

    const activeStudent =
      classStudents.find((s) => s.id === selectedStudentId) || sortedStudents[0];
    const availSubjs = Object.keys(activeStudent.subjects || {});
    const activeSubj = availSubjs.includes(selectedTeacherSubj)
      ? selectedTeacherSubj
      : availSubjs[0];
    const subjData = activeSubj ? activeStudent.subjects[activeSubj] : { avg: '0%', trend: '+0.0%', scores: [], chapters: [] };
    const reg = computeLinearRegression(subjData.scores || []);

    return (
      <section className="view-section active" id="view-progress">
        <div className="progress-page-title-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1>Class &amp; Student Progress</h1>
            <p>
              Select any student to inspect subject-by-subject progress, regression trends, and chapter mastery
            </p>
          </div>
          <button type="button" className="primary-btn" onClick={onNavigateToGrader}>
            + Scan Student Paper
          </button>
        </div>

        <div className="teacher-grid">
          <div className="card">
            <div className="card-title" style={{ flexWrap: 'wrap', gap: 8 }}>
              <span>Students ({classStudents.length})</span>
              <select
                className="form-control"
                style={{ width: 'auto', padding: '5px 10px', fontSize: '0.8rem', fontWeight: 700 }}
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value)}
                aria-label="Sort students"
              >
                <option value="alpha">Sort: Alphabetical (A–Z)</option>
                <option value="high-low">Sort: Highest to Lowest Avg</option>
                <option value="low-high">Sort: Lowest to Highest Avg</option>
              </select>
            </div>
            <div>
              {sortedStudents.map((st) => (
                <div
                  key={st.id}
                  className={`student-list-item${st.id === activeStudent.id ? ' selected' : ''}`}
                  onClick={() => setSelectedStudentId(st.id)}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{st.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      {st.papersCompleted} paper{st.papersCompleted === 1 ? '' : 's'} completed
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <span className="marks-badge">{st.avg}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ flexWrap: 'wrap' }}>
              <span>{activeStudent.name}</span>
              <span className="marks-badge">Overall Avg: {activeStudent.avg}</span>
            </div>

            {availSubjs.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: 'var(--text-muted)',
                    marginBottom: 7
                  }}
                >
                  Inspect Subject Progress:
                </div>
                <div className="subject-pills">
                  {availSubjs.map((subj) => (
                    <button
                      type="button"
                      key={subj}
                      className={`pill-tab${subj === activeSubj ? ' active' : ''}`}
                      onClick={() => setSelectedTeacherSubj(subj)}
                    >
                      {subj} ({activeStudent.subjects[subj].avg})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="kpi-grid" style={{ marginBottom: 18 }}>
              <div className="kpi-card">
                <div className="label">{activeSubj || 'Subject'} Avg</div>
                <div className="val" style={{ fontSize: '1.35rem' }}>
                  {subjData.avg}
                </div>
              </div>
              <div className="kpi-card">
                <div className="label">Score Trend</div>
                <div className="val" style={{ fontSize: '1.35rem', color: 'var(--accent-dark)' }}>
                  {subjData.trend}
                </div>
              </div>
              <div className="kpi-card">
                <div className="label">Papers Graded</div>
                <div className="val" style={{ fontSize: '1.35rem' }}>
                  {(subjData.scores || []).length}
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: 10 }}>
              {activeSubj || 'Subject'} — Past Paper Progression
            </div>
            <div className="chart-wrap" style={{ marginBottom: 18 }}>
              <RegressionChart
                points={subjData.scores || []}
                slope={reg.slope}
                intercept={reg.intercept}
              />
            </div>

            <div style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: 10 }}>
              {activeSubj || 'Subject'} — Chapter Mastery
            </div>
            <div className="chapter-list">
              {(subjData.chapters || []).map((ch) => (
                <div className="chapter-row" key={ch.name}>
                  <div className="chapter-row-top">
                    <span>{ch.name}</span>
                    <span style={{ color: 'var(--accent-dark)' }}>{ch.mastery}%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${ch.mastery}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const subjectKeys = Array.from(
    new Set([...Object.keys(subjectsData || {}), ...(pinnedSubjects || [])])
  );

  if (subjectKeys.length === 0) {
    return (
      <section className="view-section active" id="view-progress">
        <div className="progress-page-title-block">
          <h1>Subject Progress</h1>
          <p>Past paper score progression, linear regression, &amp; combined grade boundaries</p>
        </div>
        <div className="card">
          <div className="empty-state-box">
            <p>
              No graded past papers yet. Grade a paper or click Analyze to inspect a subject or paper.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="secondary-btn" onClick={onTriggerAnalyze}>
                + Analyze Subject / Paper
              </button>
              <button type="button" className="primary-btn" onClick={onNavigateToGrader}>
                + Grade Your First Paper
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activeSubject = subjectKeys.includes(selectedSubject) ? selectedSubject : subjectKeys[0];
  const recordedVars = getRealSubjectVariants(subjectsData, activeSubject).filter(
    (v) => v !== 'All' && !isRawPaperCode(v)
  );
  const catalogPapers = getPapersFor(syllabus, qualification, activeSubject);
  const comps = ['Overall', ...Array.from(new Set([...catalogPapers, ...recordedVars]))];

  const normalizedComp =
    !selectedComp || selectedComp === 'All' ? 'Overall' : selectedComp;
  const activeComp = comps.includes(normalizedComp) ? normalizedComp : 'Overall';

  const compData = getRealComponentProgress(
    subjectsData,
    activeSubject,
    activeComp === 'Overall' ? 'All' : activeComp
  );
  const reg = computeLinearRegression(compData.scores);
  const sign = reg.slope >= 0 ? '+' : '';
  const subjectHistory = history.filter((item) => item.subject === activeSubject);

  const combinedOverview =
    activeComp === 'Overall'
      ? computeSubjectCombinedOverview({
          subject: activeSubject,
          syllabus,
          qualification,
          history,
          markingSchemes
        })
      : null;

  return (
    <section className="view-section active" id="view-progress">
      {/* Top-right floating sticky switcher box */}
      <div className="progress-sticky-box" role="region" aria-label="Analytics switcher">
        <div className="progress-sticky-row">
          {subjectKeys.map((subj) => (
            <button
              type="button"
              key={subj}
              className={`pill-tab${subj === activeSubject ? ' active' : ''}`}
              onClick={() => onSelectSubject(subj)}
            >
              {subj}
            </button>
          ))}
          <button
            type="button"
            className="pill-tab analyze-add-pill"
            title="Analyze another subject or paper"
            onClick={onTriggerAnalyze}
          >
            +
          </button>
        </div>
        <div className="progress-sticky-row">
          {comps.map((comp) => (
            <button
              type="button"
              key={comp}
              className={`pill-tab${comp === activeComp ? ' active' : ''}`}
              onClick={() => onSelectComp(activeSubject, comp)}
            >
              {comp}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Page Subject Title (scrolls naturally with content below) */}
      <div className="progress-page-title-block">
        <h1>
          {activeSubject} › {activeComp}
        </h1>
        <p>
          {syllabus} · {qualification} — Past paper score progression, linear regression &amp; chapter mastery
        </p>
      </div>

      {combinedOverview && (
        <div className="card combined-boundary-card" style={{ marginBottom: 18 }}>
          <div className="card-title" style={{ flexWrap: 'wrap' }}>
            <span>
              Combined Subject Overview ({combinedOverview.config.structureLabel})
            </span>
            <span className="marks-badge">
              {combinedOverview.attemptedCount > 0
                ? `${combinedOverview.scaledCombined} / ${combinedOverview.combinedMax} • Projected Grade ${combinedOverview.projectedGrade}`
                : `Combined Max: ${combinedOverview.combinedMax} marks`}
            </span>
          </div>

          {combinedOverview.config.levelType === 'a_level' && (
            <div className="combined-subtotals-row">
              <div className="combined-subtotal-chip">
                <span>AS Level ({combinedOverview.config.asComponents.join(' + ')})</span>
                <strong>
                  {combinedOverview.asSubtotal.awarded} / {combinedOverview.asSubtotal.max}
                </strong>
              </div>
              <div className="combined-subtotal-chip">
                <span>A2 Level ({combinedOverview.config.a2Components.join(' + ')})</span>
                <strong>
                  {combinedOverview.a2Subtotal.awarded} / {combinedOverview.a2Subtotal.max}
                </strong>
              </div>
            </div>
          )}

          <div className="boundary-pills-row">
            {Object.entries(combinedOverview.config.boundaries || {}).map(([grade, threshold]) => (
              <span key={grade} className="boundary-pill">
                <strong>{grade}</strong> &ge; {threshold}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="progress-overview-grid">
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="label">Latest Score</div>
            <div className="val">{reg.latest}%</div>
            <div className={`trend ${reg.slope >= 0 ? 'up' : 'down'}`}>
              {sign}
              {reg.slope.toFixed(1)}% per attempt
            </div>
          </div>
          <div className="kpi-card">
            <div className="label">Mean Accuracy</div>
            <div className="val">{reg.average}%</div>
            <div className="trend up">{compData.scores.length} past papers graded</div>
          </div>
          <div className="kpi-card">
            <div className="label">Projected Next</div>
            <div className="val">{reg.projectedNext}%</div>
            <div className="trend up">Based on regression line</div>
          </div>
        </div>

        <div className="card progress-chart-card">
          <div className="card-title">
            <span>Percentage Marks Over Time (with Regression Line)</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--accent-dark)', fontWeight: 700 }}>
              Regression Trend: {sign}
              {reg.slope.toFixed(1)}% / paper
            </span>
          </div>
          <div className="chart-wrap">
            <RegressionChart
              points={compData.scores}
              slope={reg.slope}
              intercept={reg.intercept}
            />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 22 }}>
        <div className="card-title">
          <span>Chapter-by-Chapter Mastery</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Based on attempted questions
          </span>
        </div>
        <div className="chapter-list">
          {compData.chapters.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              No topic data recorded yet.
            </div>
          ) : (
            compData.chapters.map((ch) => (
              <div className="chapter-row" key={ch.name}>
                <div className="chapter-row-top">
                  <span>{ch.name}</span>
                  <span style={{ color: 'var(--accent-dark)' }}>{ch.mastery}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${ch.mastery}%` }} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span>History — {activeSubject}</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Completed Subject Papers
          </span>
        </div>
        <div className="history-list">
          {subjectHistory.length === 0 ? (
            <div
              style={{
                padding: 18,
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.9rem'
              }}
            >
              No completed {activeSubject} past papers yet.
            </div>
          ) : (
            subjectHistory.map((item) => (
              <div
                key={item.id}
                className="history-item"
                onClick={() => onOpenHistoryItem(item.id)}
              >
                <div className="history-info">
                  <div className="history-paper-code">{item.paperLabel}</div>
                  <div className="history-sub-line">
                    {item.subject} • Grade {item.grade}
                  </div>
                  <div className="history-date">
                    📅 Completed:{' '}
                    {item.completedTime
                      ? `${item.completedDate} · ${item.completedTime}`
                      : item.completedDate}
                  </div>
                </div>
                <div className="history-stats">
                  <span className="marks-badge">marks: {item.marks}</span>
                  {item.incorrect > 0 ? (
                    <span className="mistakes-tag">mistakes: {item.incorrect}</span>
                  ) : (
                    <span className="perfect-tag">Full marks</span>
                  )}
                </div>
                <div className="history-thumb" title="Marked script preview">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
