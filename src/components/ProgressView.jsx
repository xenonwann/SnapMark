'use client';

import { useState } from 'react';
import { getComponentProgress, getSubjectComponents } from '@/lib/mockData';
import { computeLinearRegression } from '@/lib/regression';

function RegressionChart({ points, slope, intercept }) {
  const n = points.length;
  const W = 680;
  const H = 230;
  const padL = 44;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const minY = 50;
  const maxY = 100;

  const getX = (i) => padL + (i / Math.max(1, n - 1)) * plotW;
  const getY = (val) => padT + ((maxY - val) / (maxY - minY)) * plotH;

  const polylinePoints = points.map((p, i) => `${getX(i)},${getY(p.pct)}`).join(' ');
  const regY1 = Math.max(minY, Math.min(maxY, intercept));
  const regY2 = Math.max(minY, Math.min(maxY, intercept + slope * Math.max(0, n - 1)));

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: 480, height: 'auto', display: 'block' }}>
        {[50, 60, 70, 80, 90, 100].map((tick) => {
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

        <line
          x1={getX(0)}
          y1={getY(regY1)}
          x2={getX(Math.max(0, n - 1))}
          y2={getY(regY2)}
          stroke="#f59e0b"
          strokeWidth="2.5"
          strokeDasharray="6 4"
        />
        <polyline fill="none" stroke="var(--accent)" strokeWidth="2.5" points={polylinePoints} />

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
        <span>
          <strong style={{ color: '#f59e0b' }}>---</strong> Line of Regression
        </span>
      </div>
    </>
  );
}

export default function ProgressView({
  role,
  subjectsData,
  selectedSubject,
  selectedComp,
  history,
  classStudents,
  onSelectSubject,
  onSelectComp,
  onOpenHistoryItem,
  onNavigateToGrader
}) {
  const [selectedStudentId, setSelectedStudentId] = useState(classStudents[0]?.id || 's1');
  const [sortMode, setSortMode] = useState('alpha');
  const [selectedTeacherSubj, setSelectedTeacherSubj] = useState('Mathematics');

  if (role === 'teacher') {
    const sortedStudents = [...classStudents].sort((a, b) => {
      const avgA = parseFloat(a.avg);
      const avgB = parseFloat(b.avg);
      if (sortMode === 'high-low') return avgB - avgA;
      if (sortMode === 'low-high') return avgA - avgB;
      return a.name.localeCompare(b.name);
    });

    const activeStudent =
      classStudents.find((s) => s.id === selectedStudentId) || sortedStudents[0];
    const availSubjs = Object.keys(activeStudent.subjects);
    const activeSubj = availSubjs.includes(selectedTeacherSubj)
      ? selectedTeacherSubj
      : availSubjs[0];
    const subjData = activeStudent.subjects[activeSubj];
    const reg = computeLinearRegression(subjData.scores);

    return (
      <section className="view-section active" id="view-progress">
        <div className="progress-header">
          <div>
            <h1>Class: Year 13 Edexcel IAL — Group A</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Select any student to inspect subject-by-subject progress, regression trends, and
              chapter mastery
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
                      {st.papersCompleted} papers completed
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

            <div className="kpi-grid" style={{ marginBottom: 18 }}>
              <div className="kpi-card">
                <div className="label">{activeSubj} Avg</div>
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
                  {subjData.scores.length}
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: 10 }}>
              {activeSubj} — Past Paper Progression
            </div>
            <div className="chart-wrap" style={{ marginBottom: 18 }}>
              <RegressionChart
                points={subjData.scores}
                slope={reg.slope}
                intercept={reg.intercept}
              />
            </div>

            <div style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: 10 }}>
              {activeSubj} — Chapter Mastery
            </div>
            <div className="chapter-list">
              {subjData.chapters.map((ch) => (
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

  const comps = getSubjectComponents(selectedSubject);
  const activeComp = comps.includes(selectedComp) ? selectedComp : comps[0];
  const compData = getComponentProgress(subjectsData, selectedSubject, activeComp);
  const reg = computeLinearRegression(compData.scores);
  const sign = reg.slope >= 0 ? '+' : '';
  const subjectHistory = history.filter((item) => item.subject === selectedSubject);

  return (
    <section className="view-section active" id="view-progress">
      <div className="progress-header">
        <div>
          <h1>
            {selectedSubject} › {activeComp} — Progress
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Past paper score progression with linear regression &amp; chapter mastery
          </p>
        </div>
        <div className="progress-nav-stack">
          <div className="subject-pills">
            {Object.keys(subjectsData).map((subj) => (
              <button
                type="button"
                key={subj}
                className={`pill-tab${subj === selectedSubject ? ' active' : ''}`}
                onClick={() => onSelectSubject(subj)}
              >
                {subj}
              </button>
            ))}
          </div>
          <div className="subject-pills">
            {comps.map((comp) => (
              <button
                type="button"
                key={comp}
                className={`pill-tab${comp === activeComp ? ' active' : ''}`}
                onClick={() => onSelectComp(selectedSubject, comp)}
              >
                {comp}
              </button>
            ))}
          </div>
        </div>
      </div>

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
          {compData.chapters.map((ch) => (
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

      <div className="card">
        <div className="card-title">
          <span>History — {selectedSubject}</span>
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
              No completed {selectedSubject} past papers yet.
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
                  <div className="history-date">📅 Completed: {item.completedDate}</div>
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
