'use client';

import { useState } from 'react';

export default function HomeView({
  displayName,
  history = [],
  onStartScan,
  onOpenHistoryItem,
  onCreateSubjectFolder,
  onOpenProgress
}) {
  const [historyOpen, setHistoryOpen] = useState(false);

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const papersThisMonth = history.filter((item) => {
    const rawDate = item?.createdAt || item?.completedDate;
    if (!rawDate) return false;
    const dt = new Date(rawDate);
    if (Number.isNaN(dt.getTime())) return false;
    return dt.getMonth() === currentMonth && dt.getFullYear() === currentYear;
  }).length;

  return (
    <section className="view-section active dashboard-view" id="view-home">
      <div className="dashboard-shell">
        <div className="dashboard-header">
          <h1 className="dashboard-greeting">Hi, {displayName}</h1>
          <button type="button" className="dashboard-grade-btn" onClick={onStartScan}>
            + Grade a paper
          </button>
        </div>

        <div className="dashboard-card dashboard-summary-card">
          <div className="dashboard-stat-row">
            <span className="dashboard-row-label">This month</span>
            <span className="dashboard-month-stat">
              <span className="dashboard-month-count">{papersThisMonth}</span>{' '}
              {papersThisMonth === 1 ? 'paper' : 'papers'} done
            </span>
          </div>

          <div className="dashboard-card-divider" />

          <button
            type="button"
            className={`dashboard-history-toggle${historyOpen ? ' open' : ''}`}
            onClick={() => setHistoryOpen((prev) => !prev)}
            aria-expanded={historyOpen}
          >
            <span className="dashboard-row-label">History</span>
            <svg className="dashboard-history-chevron" viewBox="0 0 24 24">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {historyOpen && (
            <div className="dashboard-history-body">
              {history.length === 0 ? (
                <div className="dashboard-history-empty">
                  No graded papers yet. Click &ldquo;+ Grade a paper&rdquo; to get started.
                </div>
              ) : (
                <div className="history-list">
                  {history.map((item) => (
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
                            : item.createdAt && !Number.isNaN(new Date(item.createdAt).getTime())
                              ? `${item.completedDate} · ${new Date(item.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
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
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="dashboard-card dashboard-quickstart-card">
          <div className="dashboard-eyebrow">QUICK START</div>
          <h2 className="dashboard-qs-title">Get started</h2>
          <div className="dashboard-qs-list">
            <button type="button" className="dashboard-qs-item" onClick={onStartScan}>
              <span>Grade more papers to see your trend</span>
              <span className="dashboard-qs-chevron" aria-hidden="true">
                &rsaquo;
              </span>
            </button>
            <button type="button" className="dashboard-qs-item" onClick={onCreateSubjectFolder}>
              <span>Create a subject folder</span>
              <span className="dashboard-qs-chevron" aria-hidden="true">
                &rsaquo;
              </span>
            </button>
            <button type="button" className="dashboard-qs-item" onClick={onOpenProgress}>
              <span>Check progress</span>
              <span className="dashboard-qs-chevron" aria-hidden="true">
                &rsaquo;
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
