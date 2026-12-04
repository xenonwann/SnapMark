'use client';

function formatItemTimestamp(item) {
  if (item?.completedTime) {
    return `${item.completedDate} · ${item.completedTime}`;
  }
  if (item?.createdAt) {
    const dt = new Date(item.createdAt);
    if (!Number.isNaN(dt.getTime())) {
      const timeStr = dt.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
      });
      return `${item.completedDate} · ${timeStr}`;
    }
  }
  return item?.completedDate || '';
}

export default function FoldersView({
  folders,
  history,
  gradingQueue = [],
  selectedFolderId,
  selectedVariantId,
  onSelectFolderNode,
  onTriggerCreateSubject,
  onOpenGraderForFolder,
  onOpenHistoryItem,
  onOpenQueueItem
}) {
  const activeFolder = folders.find((f) => f.id === selectedFolderId) || folders[0];
  const activeVariant =
    activeFolder?.variants.find((v) => v.id === selectedVariantId) || activeFolder?.variants[0];

  const scans = activeFolder
    ? activeVariant
      ? history.filter((h) => h.variantId === activeVariant.id)
      : history.filter((h) => h.folderId === activeFolder.id)
    : [];

  const activeJobs = activeFolder
    ? gradingQueue.filter((j) => {
        if (j.status !== 'queued' && j.status !== 'scanning') return false;
        if (activeVariant) {
          return j.variantId === activeVariant.id || (j.folderId === activeFolder.id && !j.variantId);
        }
        return j.folderId === activeFolder.id;
      })
    : [];

  const folderTitle = activeFolder
    ? activeVariant
      ? `${activeFolder.name} / ${activeVariant.name}`
      : activeFolder.name
    : 'No Folder Selected';

  const hasStickyBox = folders.length > 0;

  return (
    <section className="view-section active" id="view-folders">
      {hasStickyBox && (
        <div
          className="progress-sticky-box folders-sticky-box"
          role="region"
          aria-label="Folder switcher"
        >
          <div className="progress-sticky-row">
            {folders.map((folder) => (
              <button
                type="button"
                key={folder.id}
                className={`pill-tab${folder.id === activeFolder?.id ? ' active' : ''}`}
                onClick={() =>
                  onSelectFolderNode?.(folder.id, folder.variants?.[0]?.id || null)
                }
              >
                {folder.name}
              </button>
            ))}
          </div>
          {activeFolder?.variants?.length > 0 && (
            <div className="progress-sticky-row">
              {activeFolder.variants.map((variant) => (
                <button
                  type="button"
                  key={variant.id}
                  className={`pill-tab${variant.id === activeVariant?.id ? ' active' : ''}`}
                  onClick={() => onSelectFolderNode?.(activeFolder.id, variant.id)}
                >
                  {variant.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className={`folders-single-shell${hasStickyBox ? ' has-sticky-box' : ''}`}>
        <div className="folders-minimal-head">
          <h1 className="folders-minimal-title">{folderTitle}</h1>
          {activeFolder ? (
            <button
              type="button"
              className="dashboard-grade-btn"
              onClick={() =>
                onOpenGraderForFolder(activeFolder.id, activeVariant ? activeVariant.id : '')
              }
            >
              Grade a paper
            </button>
          ) : (
            <button
              type="button"
              className="dashboard-grade-btn"
              onClick={() => onTriggerCreateSubject('sidebar')}
            >
              + New Subject
            </button>
          )}
        </div>

        {!activeFolder ? (
          <div className="card">
            <div className="empty-state-box">
              <p>Select a folder from the sidebar or create a new subject folder to get started.</p>
              <button
                type="button"
                className="primary-btn"
                onClick={() => onTriggerCreateSubject('sidebar')}
              >
                + New Subject Folder
              </button>
            </div>
          </div>
        ) : (
          <div className="history-list">
            {activeJobs.map((job) => {
              const clickable = job.status === 'scanning';
              return (
                <div
                  key={job.id}
                  className={`folder-queue-item${clickable ? ' clickable' : ''}`}
                  onClick={() => {
                    if (clickable) onOpenQueueItem?.(job);
                  }}
                >
                  <div className="history-info">
                    <div className="history-paper-code">{job.title}</div>
                    <div className="history-sub-line">
                      {folderTitle} •{' '}
                      {job.status === 'scanning'
                        ? `Scanning ${job.completedPages || 0}/${job.totalPages || 0} pages`
                        : 'Waiting in queue'}
                    </div>
                  </div>
                  <span className={`folder-queue-badge ${job.status}`}>
                    {job.status === 'scanning' ? 'Scanning' : 'In queue'}
                  </span>
                </div>
              );
            })}

            {scans.map((item) => (
              <div
                key={item.id}
                className="history-item"
                onClick={() => onOpenHistoryItem(item.id)}
              >
                <div className="history-info">
                  <div className="history-paper-code">{item.paperLabel}</div>
                  <div className="history-sub-line">
                    {folderTitle} • Grade {item.grade}
                  </div>
                  <div className="history-date">📅 Completed: {formatItemTimestamp(item)}</div>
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

            {activeJobs.length === 0 && scans.length === 0 && (
              <div
                style={{
                  padding: 28,
                  textAlign: 'center',
                  border: '1px dashed var(--border)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-muted)',
                  fontSize: '0.9rem'
                }}
              >
                No graded papers in <strong>{folderTitle}</strong> yet.
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
