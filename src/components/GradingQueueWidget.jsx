'use client';

import { useState } from 'react';

export default function GradingQueueWidget({
  queue = [],
  onOpenQueueItem,
  onClearCompleted
}) {
  const [minimized, setMinimized] = useState(false);

  if (!queue || queue.length === 0) return null;

  const doneCount = queue.filter((j) => j.status === 'done').length;
  const hasActive = queue.some((j) => j.status === 'scanning' || j.status === 'queued');

  return (
    <div className="queue-widget" role="region" aria-label="Grading queue">
      <div className="queue-widget-head" onClick={() => setMinimized((m) => !m)}>
        <div className="queue-widget-title-row">
          <span className="queue-widget-title">Queue</span>
          <span className="queue-widget-count">
            {doneCount}/{queue.length} done
          </span>
        </div>
        <div className="queue-widget-actions" onClick={(e) => e.stopPropagation()}>
          {!hasActive && onClearCompleted && (
            <button
              type="button"
              className="queue-widget-icon-btn"
              title="Clear finished queue"
              aria-label="Clear queue"
              onClick={onClearCompleted}
            >
              ✕
            </button>
          )}
          <button
            type="button"
            className="queue-widget-icon-btn"
            title={minimized ? 'Expand queue' : 'Minimize queue'}
            aria-label={minimized ? 'Expand queue' : 'Minimize queue'}
            onClick={() => setMinimized((m) => !m)}
          >
            {minimized ? '▴' : '▾'}
          </button>
        </div>
      </div>

      {!minimized && (
        <div className="queue-widget-list">
          {queue.map((job) => {
            const clickable = job.status === 'scanning' || job.status === 'done';
            let statusText = 'queued';
            if (job.status === 'scanning') {
              statusText = `scanning ${job.completedPages || 0}/${job.totalPages || 0} pages done`;
            } else if (job.status === 'done') {
              statusText = `done${typeof job.percent === 'number' ? ` (${job.percent}%)` : ''}`;
            } else if (job.status === 'error') {
              statusText = 'failed';
            }

            return (
              <div
                key={job.id}
                className={`queue-item-row${clickable ? ' clickable' : ''}`}
                onClick={() => {
                  if (clickable) onOpenQueueItem?.(job);
                }}
              >
                <span className={`queue-status-dot ${job.status}`} aria-hidden="true" />
                <span className="queue-item-name" title={job.title}>
                  {job.title}
                </span>
                <span className={`queue-status-text ${job.status}`}>{statusText}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
