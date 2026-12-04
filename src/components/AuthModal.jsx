'use client';

import { useEffect, useState } from 'react';
import { EXAM_BOARDS } from '@/lib/mockData';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSupabaseConfig } from '@/lib/supabase/config';

export default function AuthModal({
  mode = 'modal',
  isOpen = true,
  onClose,
  onAuthSuccess
}) {
  const [tab, setTab] = useState('signup');
  const [fullName, setFullName] = useState('');
  const [examBoard, setExamBoard] = useState('Edexcel IAL');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTab('signup');
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen]);

  if (mode === 'modal' && !isOpen) return null;

  const { configured } = getSupabaseConfig();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!configured) {
      setErrorMsg(
        'Supabase keys are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local first.'
      );
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }

    if (tab === 'signup' && password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        throw new Error('Could not initialize Supabase client.');
      }

      if (tab === 'signin') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });
        if (error) throw error;
        setSuccessMsg('Signed in successfully.');
        if (onAuthSuccess) onAuthSuccess(data.user);
      } else {
        const cleanName = fullName.trim() || cleanEmail.split('@')[0];
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
              exam_board: examBoard
            }
          }
        });
        if (error) throw error;

        if (data.session && data.user) {
          setSuccessMsg('Account created and signed in!');
          if (onAuthSuccess) onAuthSuccess(data.user);
        } else {
          setSuccessMsg(
            'Account created! Check your email inbox to confirm your address, then sign in.'
          );
          setTab('signin');
        }
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const card = (
    <div className="auth-card" onClick={(e) => e.stopPropagation()}>
      <div className="auth-card-head">
        <div>
          <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>
            {tab === 'signin' ? 'Sign in to SnapMark' : 'Create SnapMark Account'}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Sync folders, scans, and progress with Supabase
          </div>
        </div>
        {mode === 'modal' && (
          <button type="button" className="secondary-btn qbtn" onClick={onClose}>
            ✕
          </button>
        )}
      </div>

      {!configured && (
        <div className="auth-alert warn">
          <strong>Supabase not connected yet.</strong> Add{' '}
          <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{' '}
          <code>.env.local</code> and run <code>supabase/schema.sql</code> to enable live accounts.
        </div>
      )}

      <div className="auth-tabs">
        <button
          type="button"
          className={`auth-tab${tab === 'signin' ? ' active' : ''}`}
          onClick={() => {
            setTab('signin');
            setErrorMsg('');
            setSuccessMsg('');
          }}
        >
          Sign In
        </button>
        <button
          type="button"
          className={`auth-tab${tab === 'signup' ? ' active' : ''}`}
          onClick={() => {
            setTab('signup');
            setErrorMsg('');
            setSuccessMsg('');
          }}
        >
          Create Account
        </button>
      </div>

      {errorMsg && <div className="auth-alert error">{errorMsg}</div>}
      {successMsg && <div className="auth-alert success">{successMsg}</div>}

      <form onSubmit={handleSubmit}>
        {tab === 'signup' && (
          <>
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Kaung Sett Hein"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Exam Board / Qualification</label>
              <select
                className="form-control"
                value={examBoard}
                onChange={(e) => setExamBoard(e.target.value)}
              >
                {EXAM_BOARDS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className="form-group">
          <label>Email Address</label>
          <input
            type="email"
            className="form-control"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            className="form-control"
            placeholder="Minimum 6 characters"
            autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="primary-btn"
          style={{ width: '100%' }}
          disabled={submitting || !configured}
        >
          {submitting
            ? 'Please wait...'
            : tab === 'signin'
            ? 'Sign In'
            : 'Create Account'}
        </button>
      </form>

      <div className="auth-footer-note">
        {mode === 'modal' ? (
          <button
            type="button"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--accent-dark)',
              fontWeight: 700,
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
            onClick={onClose}
          >
            Continue in Demo Mode
          </button>
        ) : (
          <a
            href="/"
            style={{
              color: 'var(--accent-dark)',
              fontWeight: 700,
              textDecoration: 'underline'
            }}
          >
            ← Back to SnapMark Demo Workspace
          </a>
        )}
      </div>
    </div>
  );

  if (mode === 'page') {
    return <div className="auth-page-shell">{card}</div>;
  }

  return (
    <div className="auth-backdrop" onClick={onClose}>
      {card}
    </div>
  );
}
