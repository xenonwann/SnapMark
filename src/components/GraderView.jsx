'use client';

import { useEffect, useRef, useState } from 'react';
import { COMBO_OPTIONS, MAX_EXAM_PAGES } from '@/lib/mockData';
import WebcamScannerModal from './WebcamScannerModal';

export default function GraderView({
  role,
  board,
  folders,
  selectedFolderId,
  selectedVariantId,
  queuedPages,
  paperDetails,
  detectState,
  activeMarkingScheme,
  markingSchemesCount,
  teacherStudentName,
  onChangeTargetFolder,
  onChangeTeacherStudentName,
  onAddFiles,
  onAddWebcamPages,
  onLoadDemoPaper,
  onMoveQueuedPage,
  onReorderQueuedPages,
  onRemoveQueuedPage,
  onClearQueuedPages,
  onChangePaperDetails,
  onSyncFromPaperCode,
  onOpenMsModal,
  onStartScan,
  onOpenBoardSettings,
  onShowToast
}) {
  const fileInputRef = useRef(null);
  const msInputRef = useRef(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [openCombo, setOpenCombo] = useState(null);
  const [dragIndex, setDragIndex] = useState(null);
  const [dropIndex, setDropIndex] = useState(null);

  useEffect(() => {
    if (detectState.kind === 'fail') {
      setManualOpen(true);
    } else if (detectState.kind === 'found' || detectState.kind === '') {
      setManualOpen(false);
    }
  }, [detectState.kind]);

  useEffect(() => {
    const handleDocClick = (e) => {
      if (!e.target.closest('.combo-field')) {
        setOpenCombo(null);
      }
    };
    document.addEventListener('click', handleDocClick);
    return () => document.removeEventListener('click', handleDocClick);
  }, []);

  const folderOptions = [];
  folders.forEach((f) => {
    f.variants.forEach((v) => {
      folderOptions.push({
        value: `${f.id}::${v.id}`,
        label: `${f.name} / ${v.name}`
      });
    });
  });

  const activeTargetValue = `${selectedFolderId}::${selectedVariantId}`;

  const renderComboField = (key, label, placeholder) => {
    const val = paperDetails[key] || '';
    const filtered = COMBO_OPTIONS[key].filter((opt) =>
      opt.toLowerCase().includes(val.toLowerCase())
    );
    const isOpen = openCombo === key;

    return (
      <div className="combo-field" data-combo={key} key={key}>
        <label>{label}</label>
        <div className="combo-input-wrap">
          <input
            type="text"
            className="combo-input"
            placeholder={placeholder}
            autoComplete="off"
            value={val}
            onFocus={() => setOpenCombo(key)}
            onChange={(e) => {
              onChangePaperDetails(key, e.target.value);
              setOpenCombo(key);
            }}
          />
          <button
            type="button"
            className="combo-arrow-btn"
            onClick={() => setOpenCombo((prev) => (prev === key ? null : key))}
            aria-label={`Toggle ${key} list`}
          >
            ▾
          </button>
        </div>
        <div className={`combo-dropdown${isOpen ? ' open' : ''}`}>
          {filtered.length > 0 ? (
            filtered.map((opt) => (
              <div
                key={opt}
                className="combo-option"
                onClick={() => {
                  onChangePaperDetails(key, opt);
                  setOpenCombo(null);
                }}
              >
                {opt}
              </div>
            ))
          ) : (
            <div className="combo-option" style={{ color: 'var(--text-muted)', cursor: 'default' }}>
              No matching {key}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="view-section active" id="view-grader">
      <div className="grader-header">
        <div>
          <h1>SnapMarker</h1>
          <p>Let the AI-powered grader scan your paper and get results in real time!</p>
        </div>
        <div className="board-helper">
          Can’t find your marking schemes? <strong>{board}</strong>
          <button type="button" onClick={onOpenBoardSettings}>
            &lt;change&gt;
          </button>
        </div>
      </div>

      <div className="step-card">
        <div className="step-badge">
          <span className="step-num">1</span> Upload your paper
        </div>

        <div className={`teacher-student-box${role === 'teacher' ? ' visible' : ''}`}>
          <label
            htmlFor="teacherStudentNameInput"
            style={{
              display: 'block',
              fontSize: '0.8rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: 'var(--accent-dark)',
              marginBottom: 6
            }}
          >
            Student Name (Required for Teacher Grading)
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <input
              type="text"
              id="teacherStudentNameInput"
              list="classStudentsDatalist"
              className="form-control"
              style={{ maxWidth: 340, background: 'var(--bg-surface)' }}
              placeholder="Type or choose student name (e.g. Mg Soe)..."
              value={teacherStudentName}
              onChange={(e) => onChangeTeacherStudentName(e.target.value)}
            />
            <datalist id="classStudentsDatalist">
              <option value="Kaung Sett Hein" />
              <option value="Mg Soe" />
              <option value="Htet Myat" />
              <option value="Lin Thant" />
              <option value="Wan" />
            </datalist>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Marks &amp; feedback will be logged directly to this student&apos;s profile.
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <label
            htmlFor="graderTargetFolderSelect"
            style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}
          >
            Save scan to folder:
          </label>
          <select
            id="graderTargetFolderSelect"
            className="form-control"
            style={{ maxWidth: 290, padding: '7px 12px', fontSize: '0.86rem', fontWeight: 600 }}
            value={activeTargetValue}
            onChange={(e) => {
              const [fId, vId] = e.target.value.split('::');
              onChangeTargetFolder(fId, vId);
            }}
          >
            {folderOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,image/png,image/jpeg"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            if (files.length) onAddFiles(files);
            e.target.value = '';
          }}
        />

        <div className="upload-grid">
          <div
            className={`upload-box${queuedPages.length > 0 ? ' has-file' : ''}`}
            onClick={() => fileInputRef.current?.click()}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
            <div className="title">Upload from device</div>
            <div className="hint">Accepted formats: PDF, PNG, JPG (up to 30 pages)</div>
          </div>

          <div
            style={{
              textAlign: 'center',
              fontWeight: 800,
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
              textTransform: 'uppercase'
            }}
          >
            or
          </div>

          <div
            className="upload-box"
            onClick={() => {
              if (queuedPages.length >= MAX_EXAM_PAGES) {
                onShowToast(`Submission already has ${MAX_EXAM_PAGES} pages.`);
                return;
              }
              setScannerOpen(true);
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <div className="title">Live Webcam Scanner</div>
            <div className="hint">
              Auto-contrast &amp; grayscale cleanup • capture up to 30 pages
            </div>
          </div>
        </div>

        <div className="grader-helper-bar">
          <button type="button" className="secondary-btn qbtn" onClick={onLoadDemoPaper}>
            ⚡ Load Demo Paper (WPH13)
          </button>
          <span className={`page-count-pill${queuedPages.length > 0 ? ' has-pages' : ''}`}>
            {queuedPages.length} / {MAX_EXAM_PAGES} pages queued
          </span>
        </div>

        {queuedPages.length > 0 && (
          <div className="page-tray">
            <div className="page-tray-header">
              <div>
                <div className="page-tray-title">
                  Grouped Exam Submission ({queuedPages.length} / {MAX_EXAM_PAGES} pages)
                </div>
                <div className="page-tray-sub">
                  Drag cards or use arrows to reorder pages before scanning.
                </div>
              </div>
              <button
                type="button"
                className="secondary-btn qbtn"
                style={{ color: 'var(--danger)' }}
                onClick={onClearQueuedPages}
              >
                Clear all
              </button>
            </div>

            <div className="page-tray-grid">
              {queuedPages.map((pg, idx) => (
                <div
                  key={pg.id}
                  className={`page-thumb-card${dropIndex === idx ? ' page-drop-active' : ''}`}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dropIndex !== idx) setDropIndex(idx);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null && dragIndex !== idx) {
                      onReorderQueuedPages(dragIndex, idx);
                    }
                    setDragIndex(null);
                    setDropIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDropIndex(null);
                  }}
                >
                  <div className="page-thumb-top">
                    <span className="page-order-badge">P{idx + 1}</span>
                    <span className="page-source-pill">{pg.source}</span>
                  </div>

                  <div className="page-thumb-preview">
                    {pg.isImage && pg.previewUrl ? (
                      <img src={pg.previewUrl} alt={pg.name} />
                    ) : (
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                        <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>📄</div>
                        PDF Document
                      </div>
                    )}
                  </div>

                  <div className="page-thumb-name" title={pg.name}>
                    {pg.name}
                  </div>

                  <div className="page-thumb-controls">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveQueuedPage(idx, -1)}
                      title="Move page earlier"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      disabled={idx === queuedPages.length - 1}
                      onClick={() => onMoveQueuedPage(idx, 1)}
                      title="Move page later"
                    >
                      →
                    </button>
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => onRemoveQueuedPage(pg.id)}
                      title="Remove page"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="step-card" id="detailsCard">
        <div className="step-badge">
          <span className="step-num">2</span> Paper details
        </div>

        <div className={`detect-box${detectState.kind ? ` ${detectState.kind}` : ''}`}>
          <span style={{ fontSize: '1.3rem' }}>{detectState.icon}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800 }}>{detectState.title}</div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              {detectState.sub}
            </div>
          </div>
          {(detectState.kind === 'found' || detectState.kind === 'fail') && (
            <button
              type="button"
              className="secondary-btn qbtn"
              onClick={() => setManualOpen((prev) => !prev)}
            >
              {manualOpen ? 'Hide details' : 'Edit details'}
            </button>
          )}
        </div>

        {manualOpen && (
          <div style={{ marginTop: 16 }}>
            <div className="combo-grid">
              {renderComboField('subject', 'Subject', 'Type or select...')}
              {renderComboField('year', 'Year', 'e.g. 2024')}
              {renderComboField('term', 'Term', 'May / Oct / Jan')}
              {renderComboField('paper', 'Paper', 'e.g. U3 / WPH13')}
            </div>

            <div className="or-divider">or</div>

            <div className="paper-code-row">
              <div className="paper-code-input-group">
                <label
                  htmlFor="paperCodeInput"
                  style={{ fontSize: '0.86rem', fontWeight: 700, whiteSpace: 'nowrap' }}
                >
                  Enter paper code:
                </label>
                <input
                  type="text"
                  id="paperCodeInput"
                  className="text-input"
                  value={paperDetails.paperCode}
                  placeholder="e.g. WMA01, WPH13"
                  onChange={(e) => onSyncFromPaperCode(e.target.value)}
                />
              </div>
              {detectState.kind !== 'fail' && (
                <div className="status-pill">
                  <span>●</span> Status: Found
                </div>
              )}
            </div>
          </div>
        )}

        <div className="ms-row">
          <span>
            {activeMarkingScheme ? (
              <>
                Marking scheme:{' '}
                <strong>
                  {activeMarkingScheme.paper_code}
                  {activeMarkingScheme.year ? ` (${activeMarkingScheme.year} ${activeMarkingScheme.term || ''})` : ''}
                </strong>{' '}
                • {activeMarkingScheme.questions.length} Qs • {activeMarkingScheme.total_marks} marks{' '}
                <span
                  className={
                    activeMarkingScheme.source_type === 'preverified'
                      ? 'ms-badge-verified'
                      : 'ms-badge-custom'
                  }
                  style={{ marginLeft: 4 }}
                >
                  {activeMarkingScheme.source_type === 'preverified' ? 'Verified' : 'Custom Verified'}
                </span>
              </>
            ) : (
              detectState.msLabel || 'Marking scheme: choose a verified scheme or upload a PDF/image'
            )}
          </span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="secondary-btn qbtn"
              onClick={() => onOpenMsModal('library', null)}
            >
              Browse / Verify Schemes ({markingSchemesCount || 0})
            </button>
            <button
              type="button"
              className="secondary-btn qbtn"
              onClick={() => msInputRef.current?.click()}
            >
              Upload my own marking scheme
            </button>
          </div>
          <input
            ref={msInputRef}
            type="file"
            accept=".pdf,image/png,image/jpeg,image/webp"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onOpenMsModal('upload', f);
              e.target.value = '';
            }}
          />
        </div>

        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="primary-btn" onClick={onStartScan}>
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            Scan
          </button>
        </div>
      </div>

      <WebcamScannerModal
        isOpen={scannerOpen}
        existingCount={queuedPages.length}
        onClose={() => setScannerOpen(false)}
        onAddPages={onAddWebcamPages}
        onShowToast={onShowToast}
      />
    </section>
  );
}
