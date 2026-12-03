'use client';

import { useEffect, useRef, useState } from 'react';
import { getRealSubjectVariants } from '@/lib/progress';

export default function Sidebar({
  currentView,
  sidebarCollapsed,
  mobileOpen,
  role,
  darkMode,
  folders,
  history,
  selectedFolderId,
  selectedVariantId,
  creatingSubjectFolder,
  creatingVariantForFolderId,
  subjectsData,
  selectedSubject,
  selectedComp,
  onNavigate,
  onToggleCollapse,
  onCloseMobile,
  onToggleDarkMode,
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
  onSelectProgressSubject,
  onSelectProgressComp
}) {
  const [foldersMenuOpen, setFoldersMenuOpen] = useState(true);
  const [progressMenuOpen, setProgressMenuOpen] = useState(false);
  const [openProgressSubject, setOpenProgressSubject] = useState(selectedSubject);
  const [subjectDraft, setSubjectDraft] = useState('');
  const [variantDraft, setVariantDraft] = useState('');

  const subjectInputRef = useRef(null);
  const variantInputRef = useRef(null);

  useEffect(() => {
    setOpenProgressSubject(selectedSubject);
  }, [selectedSubject]);

  useEffect(() => {
    if (creatingSubjectFolder) {
      setFoldersMenuOpen(true);
      setSubjectDraft('');
      setTimeout(() => subjectInputRef.current?.focus(), 20);
    }
  }, [creatingSubjectFolder]);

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
        className={`sidebar${sidebarCollapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`}
        id="sidebar"
      >
        <div className="brand" onClick={() => onNavigate('home')} title="SnapMark Home">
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
          className="sidebar-toggle-btn"
          onClick={onToggleCollapse}
          title="Hide menu / Show menu"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <line x1="9" y1="3" x2="9" y2="21" />
            {sidebarCollapsed ? (
              <polyline points="13 9 16 12 13 15" />
            ) : (
              <polyline points="15 9 12 12 15 15" />
            )}
          </svg>
          <span className="toggle-text">{sidebarCollapsed ? 'Show menu' : 'Hide menu'}</span>
        </button>

        <div className="nav-label">Menu</div>
        <nav className="nav-list">
          <button
            type="button"
            className={`nav-item${currentView === 'home' ? ' active' : ''}`}
            onClick={() => onNavigate('home')}
            title="Home"
          >
            <svg viewBox="0 0 24 24">
              <path d="M3 10.5L12 3l9 7.5" />
              <path d="M5 9.5V20h14V9.5" />
              <path d="M9.5 20v-6h5v6" />
            </svg>
            <span className="nav-text">Home</span>
          </button>

          <button
            type="button"
            className={`nav-item${currentView === 'grader' ? ' active' : ''}`}
            onClick={() => onNavigate('grader')}
            title="Grader"
          >
            <svg viewBox="0 0 24 24">
              <path d="M6 9V3h12v6" />
              <rect x="3" y="9" width="18" height="9" rx="2" />
              <path d="M7 14h10v7H7z" />
            </svg>
            <span className="nav-text">Grader</span>
          </button>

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
                        onTriggerCreateVariant(folder.id, 'sidebar');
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

          <button
            type="button"
            className="nav-item new-folder-nav"
            onClick={() => onTriggerCreateSubject('sidebar')}
            title="New Folder (Subject)"
          >
            <svg viewBox="0 0 24 24">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              <line x1="12" y1="11" x2="12" y2="17" />
              <line x1="9" y1="14" x2="15" y2="14" />
            </svg>
            <span className="nav-text">New Folder</span>
          </button>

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

          <div className={`subject-submenu${progressMenuOpen && role === 'student' ? ' open' : ''}`}>
            {Object.keys(subjectsData).length === 0 ? (
              <div style={{ padding: '6px 10px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                No graded subjects yet
              </div>
            ) : (
              Object.keys(subjectsData).map((subj) => {
                const isOpen = openProgressSubject === subj;
                const comps = getRealSubjectVariants(subjectsData, subj);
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
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
            </svg>
            <span className="nav-text">Profile</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="nav-item" onClick={onToggleDarkMode} title="Toggle Theme">
            <span className="theme-icon" style={{ width: 24, textAlign: 'center' }}>
              {darkMode ? '☾' : '☀'}
            </span>
            <span className="nav-text">{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
          <button
            type="button"
            className="nav-item"
            style={{ color: authUser ? 'var(--danger)' : 'var(--accent-dark)' }}
            onClick={authUser ? onLogout : onOpenAuth}
            title={authUser ? 'Sign out' : 'Sign in'}
          >
            <svg viewBox="0 0 24 24">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="nav-text">{authUser ? 'Sign out' : 'Sign in'}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
