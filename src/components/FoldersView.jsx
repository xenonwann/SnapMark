'use client';

import { useEffect, useRef, useState } from 'react';

export default function FoldersView({
  folders,
  history,
  selectedFolderId,
  selectedVariantId,
  creatingSubjectFolder,
  creatingVariantForFolderId,
  onToggleFolderExpanded,
  onSelectFolderNode,
  onTriggerCreateSubject,
  onCommitCreateSubject,
  onCancelCreateSubject,
  onTriggerCreateVariant,
  onCommitCreateVariant,
  onCancelCreateVariant,
  onDirectUploadToFolder,
  onOpenGraderForFolder,
  onOpenHistoryItem
}) {
  const [subjectDraft, setSubjectDraft] = useState('');
  const [variantDraft, setVariantDraft] = useState('');
  const subjectInputRef = useRef(null);
  const variantInputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (creatingSubjectFolder) {
      setSubjectDraft('');
      setTimeout(() => subjectInputRef.current?.focus(), 20);
    }
  }, [creatingSubjectFolder]);

  useEffect(() => {
    if (creatingVariantForFolderId) {
      setVariantDraft('');
      setTimeout(() => variantInputRef.current?.focus(), 20);
    }
  }, [creatingVariantForFolderId]);

  const activeFolder = folders.find((f) => f.id === selectedFolderId) || folders[0];
  const activeVariant =
    activeFolder?.variants.find((v) => v.id === selectedVariantId) || activeFolder?.variants[0];
  const scans = activeFolder
    ? activeVariant
      ? history.filter((h) => h.variantId === activeVariant.id)
      : history.filter((h) => h.folderId === activeFolder.id)
    : [];
  const folderTitle = activeFolder
    ? activeVariant
      ? `${activeFolder.name} / ${activeVariant.name}`
      : activeFolder.name
    : 'No Folder Selected';

  return (
    <section className="view-section active" id="view-folders">
      <div className="grader-header">
        <div>
          <h1>Subjects and Folders</h1>
          <p>
            Organize past paper scans into Subject folders (Layer 1) and Variant/Unit sub-folders
            (Layer 2).
          </p>
        </div>
        <button type="button" className="primary-btn" onClick={() => onTriggerCreateSubject('folders')}>
          + New Subject Folder
        </button>
      </div>

      <div className="folders-workspace-grid">
        <div className="card explorer-tree-card">
          <div className="card-title" style={{ fontSize: '0.95rem', marginBottom: 10 }}>
            <span>Folder Explorer</span>
            <button
              type="button"
              className="mini-icon-btn"
              onClick={() => onTriggerCreateSubject('folders')}
              title="Add Subject Folder"
            >
              + Folder
            </button>
          </div>

          <div>
            {folders.map((folder) => {
              const isSubjActive = selectedFolderId === folder.id;
              return (
                <div className="explorer-subject-block" key={folder.id}>
                  <div
                    className={`folder-row${isSubjActive && !selectedVariantId ? ' active' : ''}`}
                    onClick={() => {
                      onToggleFolderExpanded(folder.id);
                      onSelectFolderNode(folder.id, folder.variants[0]?.id || null);
                    }}
                  >
                    <div className="folder-row-left">
                      <span style={{ fontSize: '0.75rem' }}>{folder.expanded ? '▾' : '▸'}</span>
                      <span className="folder-name-trunc folder-subject-name">{folder.name}</span>
                    </div>
                    <button
                      type="button"
                      className="folder-hover-btn"
                      title="New Sub-folder (Variant/Paper)"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTriggerCreateVariant(folder.id, 'folders');
                      }}
                    >
                      +
                    </button>
                  </div>

                  {folder.expanded && (
                    <div className="subfolder-list">
                      {folder.variants.map((variant) => {
                        const count = history.filter((h) => h.variantId === variant.id).length;
                        const isActiveVar = isSubjActive && selectedVariantId === variant.id;
                        return (
                          <div
                            key={variant.id}
                            className={`subfolder-row${isActiveVar ? ' active' : ''}`}
                            onClick={() => onSelectFolderNode(folder.id, variant.id)}
                          >
                            <span className="folder-name-trunc">{variant.name}</span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              {count}
                            </span>
                          </div>
                        );
                      })}
                      {folder.variants.length === 0 && creatingVariantForFolderId !== folder.id && (
                        <button
                          type="button"
                          className="folder-placeholder-btn sub"
                          onClick={() => onTriggerCreateVariant(folder.id, 'folders')}
                        >
                          + Create paper here
                        </button>
                      )}
                      {creatingVariantForFolderId === folder.id && (
                        <form
                          className="inline-folder-form"
                          style={{ padding: '3px 4px' }}
                          onSubmit={(e) => {
                            e.preventDefault();
                            onCommitCreateVariant(folder.id, variantDraft);
                          }}
                        >
                          <input
                            ref={variantInputRef}
                            className="inline-folder-input"
                            placeholder="Create paper here"
                            value={variantDraft}
                            onChange={(e) => setVariantDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') onCancelCreateVariant();
                            }}
                          />
                          <button type="submit" className="inline-folder-btn save">
                            Add
                          </button>
                          <button
                            type="button"
                            className="inline-folder-btn"
                            onClick={onCancelCreateVariant}
                            aria-label="Cancel sub-folder"
                          >
                            ✕
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {folders.length === 0 && !creatingSubjectFolder && (
              <button
                type="button"
                className="folder-placeholder-btn"
                onClick={() => onTriggerCreateSubject('folders')}
              >
                + Create subject here
              </button>
            )}

            {creatingSubjectFolder && (
              <form
                className="inline-folder-form"
                style={{ padding: '4px 6px' }}
                onSubmit={(e) => {
                  e.preventDefault();
                  onCommitCreateSubject(subjectDraft);
                }}
              >
                <input
                  ref={subjectInputRef}
                  className="inline-folder-input"
                  placeholder="Create subject here"
                  value={subjectDraft}
                  onChange={(e) => setSubjectDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') onCancelCreateSubject();
                  }}
                />
                <button type="submit" className="inline-folder-btn save">
                  Add
                </button>
                <button
                  type="button"
                  className="inline-folder-btn"
                  onClick={onCancelCreateSubject}
                  aria-label="Cancel folder"
                >
                  ✕
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="card">
          {!activeFolder ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
              Create a subject folder to get started.
            </div>
          ) : (
            <>
              <div className="card-title" style={{ flexWrap: 'wrap' }}>
                <div>
                  <div
                    style={{
                      fontSize: '0.76rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: 'var(--text-muted)'
                    }}
                  >
                    Active Folder Thread
                  </div>
                  <div style={{ fontSize: '1.22rem', fontWeight: 800, marginTop: 2 }}>
                    {folderTitle}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="secondary-btn qbtn"
                    onClick={() => onTriggerCreateVariant(activeFolder.id, 'folders')}
                  >
                    + New Sub-folder in {activeFolder.name}
                  </button>
                </div>
              </div>

              <div className="folder-dropzone">
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                    Upload or scan directly into {folderTitle}
                  </div>
                  <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Graded scripts will be saved automatically under this folder (up to 30 pages).
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,image/png,image/jpeg"
                    multiple
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length) {
                        onDirectUploadToFolder(
                          files,
                          activeFolder.id,
                          activeVariant ? activeVariant.id : ''
                        );
                      }
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    className="secondary-btn qbtn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    📄 Upload File(s) Here
                  </button>
                  <button
                    type="button"
                    className="primary-btn"
                    style={{ padding: '9px 18px', fontSize: '0.86rem' }}
                    onClick={() =>
                      onOpenGraderForFolder(activeFolder.id, activeVariant ? activeVariant.id : '')
                    }
                  >
                    + Scan in Grader
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                  Past Scans in {activeVariant ? activeVariant.name : activeFolder.name} ({scans.length})
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Click any paper to inspect marked script &amp; flags
                </span>
              </div>

              <div className="history-list">
                {scans.length > 0 ? (
                  scans.map((item) => (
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
                ) : (
                  <div
                    style={{
                      padding: 26,
                      textAlign: 'center',
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--text-muted)',
                      fontSize: '0.9rem'
                    }}
                  >
                    No scans in <strong>{folderTitle}</strong> yet. Upload a completed past paper
                    above to add your first scan here!
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
