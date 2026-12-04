'use client';

import { useEffect, useRef, useState } from 'react';
import {
  getAllCatalogSubjects,
  getPapersForFolderSubject,
  isCatalogSubject
} from '@/lib/examCatalog';
import { getRealSubjectVariants, isRawPaperCode } from '@/lib/progress';

export default function Sidebar({
  currentView,
  sidebarCollapsed,
  mobileOpen,
  isResizingSidebar = false,
  role,
  darkMode,
  initials,
  syllabus,
  qualification,
  folders,
  history,
  selectedFolderId,
  selectedVariantId,
  creatingSubjectFolder,
  creatingSubjectMode = 'standard',
  creatingVariantForFolderId,
  subjectsData,
  selectedSubject,
  selectedComp,
  onNavigate,
  onToggleCollapse,
  onChangeSidebarWidth,
  onResizingSidebarChange,
  onCloseMobile,
  onToggleDarkMode,
  onShowToast,
  authUser,
  onOpenAuth,
  onLogout,
  onToggleFolderExpanded,
  onSelectFolderNode,
  onTriggerCreateSubject,
  onCommitCreateSubject,
  onCancelCreateSubject,
  onTriggerCreateVariant,
  onCommitCreateVariant,
  onCancelCreateVariant,
  onRenameSubject,
  onRenameVariant,
  onRequestDeleteSubject,
  onRequestDeleteVariant,
  onSelectProgressSubject,
  onSelectProgressComp,
  onTriggerAnalyzeProgress
}) {
  const [foldersMenuOpen, setFoldersMenuOpen] = useState(true);
  const [progressMenuOpen, setProgressMenuOpen] = useState(false);
  const [openProgressSubject, setOpenProgressSubject] = useState(selectedSubject);
  const [subjectDraft, setSubjectDraft] = useState('');
  const [customSubjectMode, setCustomSubjectMode] = useState(false);
  const [variantDraft, setVariantDraft] = useState('');
  const [editingNode, setEditingNode] = useState(null);

  const subjectInputRef = useRef(null);
  const customSubjectInputRef = useRef(null);
  const variantInputRef = useRef(null);
  const resizeCleanupRef = useRef(null);

  useEffect(() => {
    return () => {
      resizeCleanupRef.current?.();
    };
  }, []);

  const handleStartSidebarResize = (e) => {
    if (sidebarCollapsed || e.button !== 0) return;
    e.preventDefault();
    onResizingSidebarChange?.(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    let latestWidth = 256;
    const onMove = (ev) => {
      latestWidth = Math.min(440, Math.max(200, Math.round(ev.clientX)));
      onChangeSidebarWidth?.(latestWidth);
    };

    const cleanup = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      onResizingSidebarChange?.(false);
      resizeCleanupRef.current = null;
    };

    const onUp = () => {
      try {
        window.localStorage.setItem('snapmark_sidebar_width_v1', String(latestWidth));
      } catch {
        // Ignore storage errors.
      }
      cleanup();
    };

    resizeCleanupRef.current?.();
    resizeCleanupRef.current = cleanup;
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  useEffect(() => {
    setOpenProgressSubject(selectedSubject);
  }, [selectedSubject]);

  useEffect(() => {
    if (creatingSubjectFolder) {
      setFoldersMenuOpen(true);
      setSubjectDraft('');
      const isCustom = creatingSubjectMode === 'custom';
      setCustomSubjectMode(isCustom);
      setTimeout(() => {
        if (isCustom) {
          customSubjectInputRef.current?.focus();
        } else {
          subjectInputRef.current?.focus();
        }
      }, 20);
    } else {
      setCustomSubjectMode(false);
    }
  }, [creatingSubjectFolder, creatingSubjectMode]);

  useEffect(() => {
    if (creatingVariantForFolderId) {
      setFoldersMenuOpen(true);
      setVariantDraft('');
      setTimeout(() => variantInputRef.current?.focus(), 20);
    }
  }, [creatingVariantForFolderId]);

  const handleFoldersClick = () => {
    if (sidebarCollapsed) {
      onToggleCollapse();
      setFoldersMenuOpen(true);
      return;
    }
    setFoldersMenuOpen((prev) => !prev);
  };

  const handleProgressClick = () => {
    if (role === 'student' && !sidebarCollapsed) {
      setProgressMenuOpen((prev) => !prev);
    }
    onNavigate('progress');
  };

  return (
    <>
      <div
        className={`sidebar-backdrop${mobileOpen ? ' open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside
        className={`sidebar${sidebarCollapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}${isResizingSidebar ? ' resizing' : ''}`}
        id="sidebar"
      >
        <div className="brand-header">
          {!sidebarCollapsed ? (
            <>
              <div className="brand" onClick={() => onNavigate('welcome')} title="SnapMark Welcome">
                <svg className="brand-logo" viewBox="0 0 64 64" fill="none">
                  <rect x="18" y="4" width="28" height="8" rx="4" stroke="#38c748" strokeWidth="3.5" />
                  <rect
                    x="4"
                    y="12"
                    width="56"
                    height="46"
                    rx="10"
                    fill="var(--bg-surface)"
                    stroke="#38c748"
                    strokeWidth="4"
                  />
                  <circle cx="13" cy="21" r="3" fill="#38c748" />
                  <circle cx="23" cy="36" r="11" stroke="#38c748" strokeWidth="3.5" />
                  <circle cx="23" cy="36" r="6" fill="#38c748" />
                  <path d="M38 12H52C56.4183 12 60 15.5817 60 20V31H38V12Z" fill="#38c748" />
                  <path
                    d="M44 21.5L48 25.5L55 18"
                    stroke="#ffffff"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <rect x="41" y="36" width="3.5" height="3.5" rx="0.8" fill="#38c748" />
                  <rect x="47" y="36.5" width="9" height="2.5" rx="1" fill="#38c748" />
                  <rect x="41" y="43" width="3.5" height="3.5" rx="0.8" fill="#38c748" />
                  <rect x="47" y="43.5" width="9" height="2.5" rx="1" fill="#38c748" />
                  <rect x="41" y="50" width="3.5" height="3.5" rx="0.8" fill="#38c748" />
                  <rect x="47" y="50.5" width="9" height="2.5" rx="1" fill="#38c748" />
                </svg>
                <div className="brand-name">
                  Snap<span>Mark</span>
                </div>
              </div>
              <button
                type="button"
                className="brand-collapse-btn"
                onClick={onToggleCollapse}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                  <polyline points="15 9 12 12 15 15" />
                </svg>
              </button>
            </>
          ) : (
            <button
              type="button"
              className="brand-collapsed-trigger"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <span className="brand-collapsed-logo">
                <svg className="brand-logo" viewBox="0 0 64 64" fill="none">
                  <rect x="18" y="4" width="28" height="8" rx="4" stroke="#38c748" strokeWidth="3.5" />
                  <rect
                    x="4"
                    y="12"
                    width="56"
                    height="46"
                    rx="10"
                    fill="var(--bg-surface)"
                    stroke="#38c748"
                    strokeWidth="4"
                  />
                  <circle cx="13" cy="21" r="3" fill="#38c748" />
                  <circle cx="23" cy="36" r="11" stroke="#38c748" strokeWidth="3.5" />
                  <circle cx="23" cy="36" r="6" fill="#38c748" />
                  <path d="M38 12H52C56.4183 12 60 15.5817 60 20V31H38V12Z" fill="#38c748" />
                  <path
                    d="M44 21.5L48 25.5L55 18"
                    stroke="#ffffff"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <rect x="41" y="36" width="3.5" height="3.5" rx="0.8" fill="#38c748" />
                  <rect x="47" y="36.5" width="9" height="2.5" rx="1" fill="#38c748" />
                  <rect x="41" y="43" width="3.5" height="3.5" rx="0.8" fill="#38c748" />
                  <rect x="47" y="43.5" width="9" height="2.5" rx="1" fill="#38c748" />
                  <rect x="41" y="50" width="3.5" height="3.5" rx="0.8" fill="#38c748" />
                  <rect x="47" y="50.5" width="9" height="2.5" rx="1" fill="#38c748" />
                </svg>
              </span>
              <span className="brand-collapsed-expand">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                  <polyline points="13 9 16 12 13 15" />
                </svg>
              </span>
            </button>
          )}
        </div>

        <div className="nav-label">Menu</div>
        <nav className="nav-list">
          <button
            type="button"
            className={`nav-item${currentView === 'home' ? ' active' : ''}`}
            onClick={() => onNavigate('home')}
            title="Dashboard"
          >
            <svg viewBox="0 0 24 24">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span className="nav-text">Dashboard</span>
          </button>

          <div className={`nav-item-group${currentView === 'folders' ? ' active' : ''}`}>
            <button
              type="button"
              className={`nav-item${foldersMenuOpen ? ' expanded' : ''}${currentView === 'folders' ? ' active' : ''}`}
              onClick={handleFoldersClick}
              title="Subjects and Folders"
            >
              <svg viewBox="0 0 24 24">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
              <span className="nav-text">Subjects and Folders</span>
              <svg className="chevron" viewBox="0 0 24 24">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            <button
              type="button"
              className="nav-inline-plus-btn"
              title="Create subject folder"
              aria-label="Create subject folder"
              onClick={(e) => {
                e.stopPropagation();
                onTriggerCreateSubject('sidebar');
              }}
            >
              +
            </button>
          </div>

          <div className={`folder-tree${foldersMenuOpen ? ' open' : ''}`}>
            {folders.length === 0 && !creatingSubjectFolder && (
              <button
                type="button"
                className="folder-placeholder-btn"
                onClick={() => onTriggerCreateSubject('sidebar')}
              >
                + Create subject here
              </button>
            )}

            {folders.map((folder) => {
              const isSubjActive = selectedFolderId === folder.id;
              const isCustomFolder = Boolean(folder.isCustom) || !isCatalogSubject(folder.name);
              const existingPaperNames = new Set(
                (folder.variants || []).map((v) => v.name.toLowerCase())
              );
              const availablePapers = isCustomFolder
                ? []
                : getPapersForFolderSubject(
                    folder.name,
                    syllabus,
                    qualification
                  ).filter((p) => !existingPaperNames.has(p.toLowerCase()));
              const isEditingFolder =
                editingNode?.type === 'subject' && editingNode.id === folder.id;

              return (
                <div className="explorer-subject-block" key={folder.id}>
                  {isEditingFolder ? (
                    <form
                      className="inline-folder-form"
                      style={{ padding: '4px 4px' }}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = editingNode.draft.trim();
                        if (trimmed) onRenameSubject?.(folder.id, trimmed);
                        setEditingNode(null);
                      }}
                    >
                      <input
                        autoFocus
                        className="inline-folder-input"
                        value={editingNode.draft}
                        onChange={(e) =>
                          setEditingNode((prev) => (prev ? { ...prev, draft: e.target.value } : prev))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setEditingNode(null);
                        }}
                      />
                      <button
                        type="submit"
                        className="inline-folder-btn save"
                        disabled={!editingNode.draft.trim()}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="inline-folder-btn"
                        onClick={() => setEditingNode(null)}
                        aria-label="Cancel rename"
                      >
                        ✕
                      </button>
                    </form>
                  ) : (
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
                      <div className="folder-row-actions">
                        <button
                          type="button"
                          className="folder-hover-btn"
                          title="New Sub-folder (Variant/Paper)"
                          onClick={(e) => {
                            e.stopPropagation();
                            onTriggerCreateVariant(folder.id, 'sidebar');
                          }}
                        >
                          +
                        </button>
                        {isCustomFolder && (
                          <button
                            type="button"
                            className="folder-hover-btn"
                            title="Rename folder"
                            aria-label={`Rename ${folder.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingNode({
                                type: 'subject',
                                id: folder.id,
                                draft: folder.name
                              });
                            }}
                          >
                            <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                          </button>
                        )}
                        <button
                          type="button"
                          className="folder-hover-btn danger"
                          title="Delete subject folder"
                          aria-label={`Delete ${folder.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onRequestDeleteSubject?.(folder);
                          }}
                        >
                          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            <path d="M10 11v6" />
                            <path d="M14 11v6" />
                            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}

                  {folder.expanded && (
                    <div className="subfolder-list">
                      {folder.variants.map((variant) => {
                        const count = history.filter((h) => h.variantId === variant.id).length;
                        const isActiveVar = isSubjActive && selectedVariantId === variant.id;
                        const isEditingVar =
                          editingNode?.type === 'variant' && editingNode.id === variant.id;

                        if (isEditingVar) {
                          return (
                            <form
                              key={variant.id}
                              className="inline-folder-form"
                              style={{ padding: '3px 4px' }}
                              onSubmit={(e) => {
                                e.preventDefault();
                                const trimmed = editingNode.draft.trim();
                                if (trimmed) onRenameVariant?.(folder.id, variant.id, trimmed);
                                setEditingNode(null);
                              }}
                            >
                              <input
                                autoFocus
                                className="inline-folder-input"
                                value={editingNode.draft}
                                onChange={(e) =>
                                  setEditingNode((prev) =>
                                    prev ? { ...prev, draft: e.target.value } : prev
                                  )
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') setEditingNode(null);
                                }}
                              />
                              <button
                                type="submit"
                                className="inline-folder-btn save"
                                disabled={!editingNode.draft.trim()}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="inline-folder-btn"
                                onClick={() => setEditingNode(null)}
                                aria-label="Cancel rename"
                              >
                                ✕
                              </button>
                            </form>
                          );
                        }

                        return (
                          <div
                            key={variant.id}
                            className={`subfolder-row${isActiveVar ? ' active' : ''}`}
                            onClick={() => onSelectFolderNode(folder.id, variant.id)}
                          >
                            <span className="folder-name-trunc">{variant.name}</span>
                            <div className="folder-row-actions">
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                {count}
                              </span>
                              {isCustomFolder && (
                                <button
                                  type="button"
                                  className="folder-hover-btn"
                                  title="Rename paper"
                                  aria-label={`Rename ${variant.name}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingNode({
                                      type: 'variant',
                                      folderId: folder.id,
                                      id: variant.id,
                                      draft: variant.name
                                    });
                                  }}
                                >
                                  <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.2">
                                    <path d="M12 20h9" />
                                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                  </svg>
                                </button>
                              )}
                              <button
                                type="button"
                                className="folder-hover-btn danger"
                                title="Delete paper folder"
                                aria-label={`Delete ${variant.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRequestDeleteVariant?.(folder, variant);
                                }}
                              >
                                <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2">
                                  <polyline points="3 6 5 6 21 6" />
                                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                  <path d="M10 11v6" />
                                  <path d="M14 11v6" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {folder.variants.length === 0 && creatingVariantForFolderId !== folder.id && (
                        <button
                          type="button"
                          className="folder-placeholder-btn sub"
                          onClick={() => onTriggerCreateVariant(folder.id, 'sidebar')}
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
                          {isCustomFolder ? (
                            <input
                              ref={variantInputRef}
                              className="inline-folder-input"
                              placeholder="Type paper name..."
                              value={variantDraft}
                              onChange={(e) => setVariantDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') onCancelCreateVariant();
                              }}
                            />
                          ) : (
                            <select
                              ref={variantInputRef}
                              className="inline-folder-select"
                              value={variantDraft}
                              onChange={(e) => setVariantDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') onCancelCreateVariant();
                              }}
                            >
                              <option value="">Create paper here</option>
                              {availablePapers.map((paperOpt) => (
                                <option key={paperOpt} value={paperOpt}>
                                  {paperOpt}
                                </option>
                              ))}
                            </select>
                          )}
                          <button
                            type="submit"
                            className="inline-folder-btn save"
                            disabled={!variantDraft.trim()}
                          >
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

            {creatingSubjectFolder && (() => {
              const existingSubjNames = new Set(folders.map((f) => f.name.toLowerCase()));
              const availableSubjects = getAllCatalogSubjects(syllabus, qualification).filter(
                (subj) => !existingSubjNames.has(subj.toLowerCase())
              );
              return (
                <form
                  className="inline-folder-form"
                  style={{ padding: '4px 6px' }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    onCommitCreateSubject(subjectDraft, customSubjectMode);
                  }}
                >
                  {customSubjectMode ? (
                    <input
                      ref={customSubjectInputRef}
                      className="inline-folder-input"
                      placeholder="Type custom folder name..."
                      value={subjectDraft}
                      onChange={(e) => setSubjectDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') onCancelCreateSubject();
                      }}
                    />
                  ) : (
                    <select
                      ref={subjectInputRef}
                      className="inline-folder-select"
                      value={subjectDraft}
                      onChange={(e) => {
                        if (e.target.value === '__CUSTOM__') {
                          setCustomSubjectMode(true);
                          setSubjectDraft('');
                          setTimeout(() => customSubjectInputRef.current?.focus(), 20);
                        } else {
                          setSubjectDraft(e.target.value);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') onCancelCreateSubject();
                      }}
                    >
                      <option value="">Create subject here</option>
                      <option value="__CUSTOM__">Custom</option>
                      {availableSubjects.map((subjOpt) => (
                        <option key={subjOpt} value={subjOpt}>
                          {subjOpt}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="submit"
                    className="inline-folder-btn save"
                    disabled={!subjectDraft.trim()}
                  >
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
              );
            })()}
          </div>

          <div className={`nav-item-group${currentView === 'progress' ? ' active' : ''}`}>
            <button
              type="button"
              className={`nav-item${progressMenuOpen && role === 'student' ? ' expanded' : ''}${currentView === 'progress' ? ' active' : ''}`}
              onClick={handleProgressClick}
              title="Progress"
            >
              <svg viewBox="0 0 24 24">
                <path d="M3 20h18" />
                <rect x="5" y="12" width="3" height="5" rx="1" />
                <rect x="10.5" y="8" width="3" height="9" rx="1" />
                <rect x="16" y="4" width="3" height="13" rx="1" />
              </svg>
              <span className="nav-text">{role === 'teacher' ? 'Class Progress' : 'Progress'}</span>
              <svg className="chevron" viewBox="0 0 24 24">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            <button
              type="button"
              className="nav-inline-plus-btn"
              title="Analyze subject or paper"
              aria-label="Analyze subject or paper"
              onClick={(e) => {
                e.stopPropagation();
                onTriggerAnalyzeProgress?.();
              }}
            >
              +
            </button>
          </div>

          <div className={`subject-submenu${progressMenuOpen && role === 'student' ? ' open' : ''}`}>
            {Object.keys(subjectsData).length === 0 ? (
              <div style={{ padding: '6px 10px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                No graded subjects yet
              </div>
            ) : (
              Object.keys(subjectsData).map((subj) => {
                const isOpen = openProgressSubject === subj;
                const comps = getRealSubjectVariants(subjectsData, subj).filter(
                  (c) => !isRawPaperCode(c)
                );
                return (
                  <div key={subj}>
                    <button
                      type="button"
                      className={`subject-subitem${selectedSubject === subj ? ' active' : ''}`}
                      onClick={() => {
                        setOpenProgressSubject(subj);
                        onSelectProgressSubject(subj);
                      }}
                    >
                      <span>{subj}</span>
                      <span className="subject-code-tag">
                        {(subjectsData[subj].code || subj.slice(0, 4)).split('/')[0]}
                      </span>
                    </button>
                    {isOpen &&
                      comps.map((comp) => (
                        <button
                          type="button"
                          key={comp}
                          className={`subject-subitem comp${selectedSubject === subj && selectedComp === comp ? ' active' : ''}`}
                          onClick={() => onSelectProgressComp(subj, comp)}
                        >
                          <span>{comp}</span>
                        </button>
                      ))}
                  </div>
                );
              })
            )}
          </div>

          <button
            type="button"
            className={`nav-item${currentView === 'profile' ? ' active' : ''}`}
            onClick={() => onNavigate('profile')}
            title="Profile"
          >
            <span className="sidebar-profile-avatar">{initials || 'ST'}</span>
            <span className="nav-text">Profile</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="nav-item"
            style={{ color: authUser ? 'var(--danger)' : 'var(--accent-dark)' }}
            onClick={authUser ? onLogout : onOpenAuth}
            title={authUser ? 'Sign out' : 'Sign up'}
          >
            <svg viewBox="0 0 24 24">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="nav-text">{authUser ? 'Sign out' : 'Sign up'}</span>
          </button>
          <button
            type="button"
            className="nav-item"
            onClick={() =>
              onShowToast?.('SnapMark — AI-Powered Past Paper Grader & Folder Workspace')
            }
            title="About SnapMark"
          >
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span className="nav-text">About</span>
          </button>
        </div>

        {!sidebarCollapsed && (
          <div
            className={`sidebar-resizer${isResizingSidebar ? ' dragging' : ''}`}
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            title="Drag to resize sidebar (double-click to reset)"
            onMouseDown={handleStartSidebarResize}
            onDoubleClick={() => {
              onChangeSidebarWidth?.(256);
              try {
                window.localStorage.setItem('snapmark_sidebar_width_v1', '256');
              } catch {
                // Ignore storage errors.
              }
            }}
          />
        )}
      </aside>
    </>
  );
}
