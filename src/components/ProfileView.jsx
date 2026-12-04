'use client';

import { useEffect, useRef, useState } from 'react';
import { EXAM_BOARDS } from '@/lib/mockData';

export default function ProfileView({
  studentName,
  studentEmail,
  board,
  role,
  authUser,
  supabaseConfigured,
  focusSection,
  onSaveProfile,
  onChangeBoard,
  onSwitchRole,
  onOpenAuth,
  onSignOut
}) {
  const [nameInput, setNameInput] = useState(studentName);
  const [emailInput, setEmailInput] = useState(studentEmail);
  const [passwordInput, setPasswordInput] = useState('');

  const gradeCardRef = useRef(null);
  const switchCardRef = useRef(null);

  useEffect(() => {
    setNameInput(studentName);
    setEmailInput(studentEmail);
  }, [studentName, studentEmail]);

  useEffect(() => {
    if (focusSection === 'grade') {
      gradeCardRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else if (focusSection === 'switch') {
      switchCardRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [focusSection]);

  return (
    <section className="view-section active" id="view-profile">
      <div className="welcome-header">
        <h1>Profile &amp; Account Settings</h1>
        <p>
          Manage personal info, switch exam boards or qualifications, and toggle between student
          &amp; teacher accounts.
        </p>
      </div>

      <div className="profile-grid">
        <div className="card">
          <div className="card-title">
            <span>Edit Profile &amp; Security</span>
            <span className={`auth-status-pill${authUser ? ' synced' : ''}`}>
              {authUser ? `Signed in (${authUser.email})` : 'Demo Mode'}
            </span>
          </div>
          {!authUser && (
            <div
              className="auth-alert warn"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
            >
              <span>
                {supabaseConfigured
                  ? 'Sign up to sync your profile and folders to Supabase.'
                  : 'Running in local Demo Mode until Supabase keys are added.'}
              </span>
              <button
                type="button"
                className="secondary-btn qbtn"
                onClick={onOpenAuth}
              >
                Sign up
              </button>
            </div>
          )}
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              className="form-control"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              className="form-control"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>New Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="••••••••••••"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                onSaveProfile(nameInput, emailInput, passwordInput);
                setPasswordInput('');
              }}
            >
              Save Profile Changes
            </button>
            {authUser && (
              <button
                type="button"
                className="secondary-btn qbtn"
                style={{ color: 'var(--danger)' }}
                onClick={onSignOut}
              >
                Sign out
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card" ref={gradeCardRef}>
            <div className="card-title">
              <span>Switch Grade / Exam Board</span>
            </div>
            <div className="form-group">
              <label>Qualification &amp; Syllabus</label>
              <select
                className="form-control"
                value={board}
                onChange={(e) => onChangeBoard(e.target.value)}
              >
                {EXAM_BOARDS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Changing your grade automatically updates available marking schemes, paper codes,
              and subject syllabi in the Grader.
            </p>
          </div>

          <div className="card" ref={switchCardRef}>
            <div className="card-title">
              <span>Account Role (For demo purposes)</span>
            </div>

            <div className={`account-switch-card${role === 'student' ? ' active-acc' : ''}`}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>Student</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {studentName} • {board}
                </div>
              </div>
              <button
                type="button"
                className={role === 'student' ? 'secondary-btn' : 'primary-btn'}
                style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                onClick={() => onSwitchRole('student')}
              >
                {role === 'student' ? 'Active' : 'Select'}
              </button>
            </div>

            <div className={`account-switch-card${role === 'teacher' ? ' active-acc' : ''}`}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>Teacher</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {studentName} • Class &amp; Student Progress
                </div>
              </div>
              <button
                type="button"
                className={role === 'teacher' ? 'secondary-btn' : 'primary-btn'}
                style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                onClick={() => onSwitchRole('teacher')}
              >
                {role === 'teacher' ? 'Active' : 'Select'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
