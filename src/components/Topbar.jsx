'use client';

import { useState } from 'react';

export default function Topbar({
  title,
  board,
  darkMode,
  displayName,
  displayRole,
  initials,
  authUser,
  onOpenMobileSidebar,
  onToggleDarkMode,
  onOpenProfileSection,
  onOpenAuth,
  onSignOut,
  onShowToast
}) {
  const [overlayOpen, setOverlayOpen] = useState(false);

  const openSection = (section) => {
    setOverlayOpen(false);
    onOpenProfileSection(section);
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onOpenMobileSidebar}
            aria-label="Open menu"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <span className="page-breadcrumb">{title}</span>
        </div>

        <div className="topbar-right">
          {!authUser && (
            <button
              type="button"
              className="topbar-signin-btn"
              onClick={onOpenAuth}
              title="Sign in or create account"
            >
              Sign in
            </button>
          )}
          <button
            type="button"
            className="board-pill"
            onClick={() => openSection('grade')}
            title="Switch Exam Board / Level"
          >
            <span>{board}</span> ▾
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleDarkMode}
            title="Toggle Theme"
            aria-label="Toggle dark theme"
          >
            <span className="theme-icon">{darkMode ? '☾' : '☀'}</span>
          </button>

          <button
            type="button"
            className="topbar-profile-trigger"
            onClick={() => setOverlayOpen(true)}
            title="Account & Profile Menu"
          >
            <div className="avatar">{initials}</div>
            <div className="topbar-profile-meta">
              <div className="name">{displayName}</div>
              <div className="role-badge">
                <span className="role-dot" /> <span>{displayRole}</span>
              </div>
            </div>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem', paddingRight: 2 }}>
              ▾
            </span>
          </button>
        </div>
      </header>

      <div
        className={`profile-overlay-backdrop${overlayOpen ? ' open' : ''}`}
        onClick={() => setOverlayOpen(false)}
      >
        <div className="profile-glass-menu" onClick={(e) => e.stopPropagation()}>
          <div className="glass-profile-header">
            <div className="avatar">{initials}</div>
            <div>
              <div className="name">{displayName}</div>
              <div className="sub">
                {displayRole} • {board}
              </div>
              <span
                className={`auth-status-pill${authUser ? ' synced' : ''}`}
                style={{ marginTop: 4 }}
              >
                {authUser ? '● Supabase Synced' : 'Demo Mode'}
              </span>
            </div>
          </div>
          <button type="button" className="glass-menu-btn" onClick={() => openSection('edit')}>
            <span>👤</span> Profile
          </button>
          <button type="button" className="glass-menu-btn" onClick={() => openSection('grade')}>
            <span>🎓</span> Switch Exam Board / Grade
          </button>
          <button type="button" className="glass-menu-btn" onClick={() => openSection('switch')}>
            <span>🔄</span> Switch Account (Student / Teacher)
          </button>
          <button type="button" className="glass-menu-btn" onClick={() => openSection('settings')}>
            <span>⚙️</span> Settings
          </button>
          <button
            type="button"
            className="glass-menu-btn"
            onClick={() => {
              setOverlayOpen(false);
              onShowToast(
                'Help Center: Upload any past paper PDF or scan up to 30 pages to auto-grade against mark schemes.'
              );
            }}
          >
            <span>❓</span> Help
          </button>
          <button
            type="button"
            className="glass-menu-btn"
            onClick={() => {
              setOverlayOpen(false);
              onShowToast('SnapMark v1.2 — AI-Powered Past Paper Grader & Folder Workspace');
            }}
          >
            <span>ℹ️</span> About Us
          </button>
          <hr style={{ border: 'none', borderTop: '1px solid var(--accent-border)', margin: '8px 0' }} />
          {authUser ? (
            <button
              type="button"
              className="glass-menu-btn danger"
              onClick={() => {
                setOverlayOpen(false);
                onSignOut();
              }}
            >
              <span>🚪</span> Sign out
            </button>
          ) : (
            <button
              type="button"
              className="glass-menu-btn"
              onClick={() => {
                setOverlayOpen(false);
                onOpenAuth();
              }}
            >
              <span>🔐</span> Sign in / Register
            </button>
          )}
        </div>
      </div>
    </>
  );
}
