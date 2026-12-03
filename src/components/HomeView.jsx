'use client';

export default function HomeView({
  displayName,
  role,
  history,
  onStartScan,
  onOpenHistoryItem
}) {
  return (
    <section className="view-section active" id="view-home">
      <div className="welcome-header">
        <h1>
          Welcome back, <span>{displayName}</span>
        </h1>
        <p>
          {role === 'teacher'
            ? 'Scan student papers and review individual subject performance across your class.'
            : 'Ready for another practice?'}
        </p>
      </div>

      <div className="home-grid">
        <div className="card">
          <div className="card-title">
            <span>Scan your work</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--accent-dark)', fontWeight: 700 }}>
              AI Auto-Grader
            </span>
          </div>
          <div className="scan-box">
            <svg className="scan-illustration" viewBox="0 0 64 64" fill="none">
              <rect x="18" y="4" width="28" height="8" rx="4" stroke="currentColor" strokeWidth="3" />
              <rect x="4" y="12" width="56" height="46" rx="10" stroke="currentColor" strokeWidth="3.5" />
              <circle cx="13" cy="21" r="2.8" fill="currentColor" />
              <circle cx="23" cy="36" r="10.5" stroke="currentColor" strokeWidth="3" />
              <circle cx="23" cy="36" r="5" fill="currentColor" />
              <path
                d="M43 22L47.5 26.5L55 18.5"
                stroke="#38c748"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line x1="41" y1="37" x2="54" y2="37" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <line x1="41" y1="44" x2="54" y2="44" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <line x1="41" y1="51" x2="54" y2="51" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <p>Insert a completed past paper file or scan up to 30 pages here!</p>
            <button
              type="button"
              className="green-plus-btn"
              onClick={onStartScan}
              title="Start new scan"
            >
              +
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>History</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Completed Papers
            </span>
          </div>
          <div className="history-list">
            {history.length === 0 ? (
              <div className="empty-state-box">
                <p>No graded papers yet. Scan or upload your first answer sheet to see results here.</p>
                <button type="button" className="primary-btn" onClick={onStartScan}>
                  + Scan First Paper
                </button>
              </div>
            ) : (
              history.map((item) => (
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
      </div>
    </section>
  );
}
