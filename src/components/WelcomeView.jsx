'use client';

import { useEffect, useRef, useState } from 'react';

function SnapMarkLogoSvg({ className = 'welcome-brand-logo' }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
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
  );
}

function TiltedCard({ className = '', children }) {
  const cardRef = useRef(null);
  const [tiltStyle, setTiltStyle] = useState({
    transform: 'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
    '--mx': '50%',
    '--my': '50%'
  });

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width;
    const py = y / rect.height;
    const rotateY = (px - 0.5) * 14;
    const rotateX = (0.5 - py) * 14;
    setTiltStyle({
      transform: `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.025, 1.025, 1.025)`,
      '--mx': `${(px * 100).toFixed(1)}%`,
      '--my': `${(py * 100).toFixed(1)}%`
    });
  };

  const handleMouseLeave = () => {
    setTiltStyle({
      transform: 'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      '--mx': '50%',
      '--my': '50%'
    });
  };

  return (
    <div
      ref={cardRef}
      className={`tilted-card ${className}`}
      style={tiltStyle}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="tilted-card-glare" aria-hidden="true" />
      {children}
    </div>
  );
}

const HOW_STEPS = [
  {
    num: '01',
    title: 'Select',
    desc: 'Choose your syllabus, qualification, exam year, subject, and past paper in a couple of taps.'
  },
  {
    num: '02',
    title: 'Upload',
    desc: 'Drop a PDF or photo, scan pages directly with your camera, or attach your own marking scheme.'
  },
  {
    num: '03',
    title: 'Watch it get graded',
    desc: 'Inspect ticks, marks, step-by-step examiner notes, and downloadable PDF reports in seconds.'
  }
];

const FEATURE_CARDS = [
  {
    id: 'automated-marking',
    title: 'Automated Marking',
    desc: 'Handwritten answers and multi-page workings are checked mark-for-mark against real exam criteria with clear ticks and crosses.',
    featuredRed: true,
    badge: 'Core Engine',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    )
  },
  {
    id: 'instant-feedback',
    title: 'Instant feedback',
    desc: 'Get question-by-question explanations, missing mark points, and flagged uncertain items ready for quick review.',
    featuredRed: false,
    badge: 'Per Question',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    )
  },
  {
    id: 'multi-subject',
    title: 'Multi subject',
    desc: 'Organize Pearson Edexcel & Cambridge O Level and A Level papers cleanly across subject and custom folders.',
    featuredRed: false,
    badge: 'Edexcel & CIE',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
    )
  },
  {
    id: 'progress',
    title: 'Progress',
    desc: 'Track score regression over time, chapter mastery percentages, and combined grade boundary projections.',
    featuredRed: false,
    badge: 'Analytics',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M3 20h18" />
        <rect x="5" y="12" width="3" height="5" rx="1" />
        <rect x="10.5" y="8" width="3" height="9" rx="1" />
        <rect x="16" y="4" width="3" height="13" rx="1" />
      </svg>
    )
  }
];

const FAQ_ITEMS = [
  {
    q: 'Which exam boards and qualifications does SnapMark support?',
    a: 'SnapMark supports Pearson Edexcel and Cambridge O Level / IGCSE and A Level papers, plus custom subject folders for any class worksheet or mock test.'
  },
  {
    q: 'Can I upload handwritten photos or scan using my camera?',
    a: 'Yes. You can upload PDFs or images from your device, or scan pages directly with your camera while reordering pages before grading.'
  },
  {
    q: 'What if SnapMark does not have a marking scheme yet?',
    a: 'You can attach your own PDF or image marking scheme right inside the same upload screen — SnapMark parses it automatically and uses it to grade your script.'
  },
  {
    q: 'How accurate is the AI marking on tricky handwriting?',
    a: 'Any answer where handwriting or working is ambiguous is flagged in amber so you can verify or override it with one click, updating your total marks immediately.'
  },
  {
    q: 'Can I download my marked script and question report?',
    a: 'Yes. From the scan results screen, you can download both the annotated Marked Script PDF with ticks and marks and a watermarked Question Report PDF.'
  }
];

export default function WelcomeView({
  authUser,
  onStartFirstPaper,
  onGoToDashboard,
  onOpenAuth,
  onShowToast
}) {
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const welcomeRef = useRef(null);

  useEffect(() => {
    const root = welcomeRef.current;
    if (!root) return;

    const elements = Array.from(root.querySelectorAll('[data-reveal]'));
    if (elements.length === 0) return;

    const markRevealed = (el) => {
      el.setAttribute('data-revealed', 'true');
    };

    if (
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      elements.forEach(markRevealed);
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            markRevealed(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -32px 0px' }
    );

    elements.forEach((el) => {
      if (el.getBoundingClientRect().bottom < 0) {
        markRevealed(el);
      } else {
        observer.observe(el);
      }
    });

    const revealRemainingAtBottom = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48) {
        elements.forEach((el) => {
          if (!el.hasAttribute('data-revealed')) {
            markRevealed(el);
            observer.unobserve(el);
          }
        });
        window.removeEventListener('scroll', revealRemainingAtBottom);
      }
    };

    window.addEventListener('scroll', revealRemainingAtBottom, { passive: true });
    revealRemainingAtBottom();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', revealRemainingAtBottom);
    };
  }, []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section ref={welcomeRef} className="view-section active welcome-page" id="view-welcome">
      {/* Top Navbar (No Sidebar) */}
      <header className="welcome-nav">
        <div
          className="welcome-brand"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        >
          <SnapMarkLogoSvg className="welcome-brand-logo" />
          <span className="welcome-brand-name">
            Snap<span>Mark</span>
          </span>
        </div>

        <div className="welcome-nav-actions">
          <button
            type="button"
            className="welcome-nav-link"
            onClick={() => scrollToSection('welcome-how-it-works')}
          >
            How it works
          </button>
          <button
            type="button"
            className="welcome-nav-link"
            onClick={() => scrollToSection('welcome-features')}
          >
            Features
          </button>
          <button
            type="button"
            className="welcome-nav-link"
            onClick={() => scrollToSection('welcome-faq')}
          >
            FAQ
          </button>
          {authUser ? (
            <button type="button" className="primary-btn welcome-nav-cta" onClick={onGoToDashboard}>
              Dashboard
            </button>
          ) : (
            <button type="button" className="secondary-btn welcome-nav-cta" onClick={onOpenAuth}>
              Sign up
            </button>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <div className="welcome-hero">
        <div className="welcome-hero-badge" data-reveal="">
          AI Past Paper Grader
        </div>
        <h1 className="welcome-slogan" data-reveal="" style={{ '--reveal-delay': '80ms' }}>
          Get your past paper graded in a matter of a snap !
        </h1>
        <p className="welcome-hero-sub" data-reveal="" style={{ '--reveal-delay': '160ms' }}>
          Snap or upload your completed O Level or A Level script and receive instant question-by-question
          marking, examiner feedback, and analytics.
        </p>

        <div className="welcome-hero-actions" data-reveal="" style={{ '--reveal-delay': '240ms' }}>
          <button type="button" className="primary-btn welcome-cta-primary" onClick={onStartFirstPaper}>
            Grade your first paper
          </button>
          <button
            type="button"
            className="secondary-btn welcome-cta-secondary"
            onClick={() => scrollToSection('welcome-how-it-works')}
          >
            How it works
          </button>
        </div>

        {/* 3 Showcase Pictures with Staggered Fade-in & Bottom Fade */}
        <div className="welcome-shots-grid">
          <div className="welcome-shot-card shot-1">
            <img src="/welcome/pic1.png" alt="Scan or upload your completed past paper" />
          </div>
          <div className="welcome-shot-card shot-2">
            <img src="/welcome/pic2.jpg" alt="Automated marked script with ticks and question highlights" />
          </div>
          <div className="welcome-shot-card shot-3">
            <img src="/welcome/pic3.jpg" alt="Detailed question report, marks summary, and grade badge" />
          </div>
        </div>
      </div>

      {/* How It Works */}
      <section className="welcome-section" id="welcome-how-it-works">
        <div className="welcome-section-head">
          <span className="welcome-eyebrow" data-reveal="">
            Workflow
          </span>
          <h2 data-reveal="" style={{ '--reveal-delay': '70ms' }}>
            How it works
          </h2>
          <p data-reveal="" style={{ '--reveal-delay': '140ms' }}>
            Three fast steps from finished script to detailed feedback.
          </p>
        </div>

        <div
          className="welcome-dotted-track top"
          data-reveal="fade-up-subtle"
          style={{ '--reveal-delay': '160ms' }}
          aria-hidden="true"
        />

        <div className="welcome-how-grid">
          {HOW_STEPS.map((step, idx) => (
            <div
              className="welcome-how-step-wrap"
              key={step.num}
              data-reveal="card"
              style={{ '--reveal-delay': `${idx * 120}ms` }}
            >
              <div className="welcome-how-card">
                <div className="welcome-how-num">{step.num}</div>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
              {idx < HOW_STEPS.length - 1 && (
                <div className="welcome-how-arrow" aria-hidden="true">
                  &rarr;
                </div>
              )}
            </div>
          ))}
        </div>

        <div
          className="welcome-dotted-track bottom"
          data-reveal="fade-up-subtle"
          style={{ '--reveal-delay': '240ms' }}
          aria-hidden="true"
        />
      </section>

      {/* 4 Feature Blocks (2x2) with Tilted Card Animation */}
      <section className="welcome-section" id="welcome-features">
        <div className="welcome-section-head">
          <span className="welcome-eyebrow" data-reveal="">
            Capabilities
          </span>
          <h2 data-reveal="" style={{ '--reveal-delay': '70ms' }}>
            Built for fast, focused revision
          </h2>
          <p data-reveal="" style={{ '--reveal-delay': '140ms' }}>
            Every tool you need to check past papers and spot weak topics early.
          </p>
        </div>

        <div className="welcome-features-grid">
          {FEATURE_CARDS.map((feat, idx) => (
            <div
              key={feat.id}
              className="welcome-feature-reveal"
              data-reveal="card"
              style={{ '--reveal-delay': `${idx * 110}ms` }}
            >
              <TiltedCard
                className={`welcome-feature-card${feat.featuredRed ? ' featured-red' : ''}`}
              >
                <div className="welcome-feature-top">
                  <div className="welcome-feature-icon">{feat.icon}</div>
                  <span className="welcome-feature-badge">{feat.badge}</span>
                </div>
                <h3>{feat.title}</h3>
                <p>{feat.desc}</p>
              </TiltedCard>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="welcome-section welcome-faq-section" id="welcome-faq">
        <div className="welcome-section-head">
          <span className="welcome-eyebrow" data-reveal="">
            FAQ
          </span>
          <h2 data-reveal="" style={{ '--reveal-delay': '70ms' }}>
            Frequently asked questions
          </h2>
        </div>

        <div className="welcome-faq-list">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={item.q}
                className={`welcome-faq-item${isOpen ? ' open' : ''}`}
                data-reveal=""
                style={{ '--reveal-delay': `${idx * 75}ms` }}
              >
                <button
                  type="button"
                  className="welcome-faq-q"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                >
                  <span>{item.q}</span>
                  <span className="welcome-faq-plus">{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && <div className="welcome-faq-a">{item.a}</div>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Typical Website Information Footer */}
      <footer className="welcome-footer">
        <div className="welcome-footer-grid">
          <div className="welcome-footer-brand-col" data-reveal="">
            <div className="welcome-footer-brand">
              <SnapMarkLogoSvg className="welcome-brand-logo" />
              <span className="welcome-footer-brand-name">SnapMark</span>
            </div>
            <p className="welcome-footer-desc">
              AI-powered exam grading for O Level and IGCSE students. Get instant, teacher-quality
              feedback on every question.
            </p>
            <div className="welcome-footer-socials">
              <button
                type="button"
                className="welcome-social-btn"
                aria-label="Email SnapMark"
                onClick={() => onShowToast?.('Contact us at support@snapmark.app')}
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-10 6L2 7" />
                </svg>
              </button>
              <button
                type="button"
                className="welcome-social-btn"
                aria-label="About SnapMark"
                onClick={() => onShowToast?.('SnapMark — AI-Powered Past Paper Grader')}
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
              </button>
              <button
                type="button"
                className="welcome-social-btn"
                aria-label="SnapMark on X"
                onClick={() => onShowToast?.('@snapmark_ai on X')}
              >
                <span style={{ fontWeight: 800, fontSize: '0.82rem' }}>𝕏</span>
              </button>
              <button
                type="button"
                className="welcome-social-btn"
                aria-label="SnapMark on YouTube"
                onClick={() => onShowToast?.('SnapMark walkthroughs on YouTube')}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <polygon points="8 5 19 12 8 19 8 5" />
                </svg>
              </button>
            </div>
          </div>

          <div className="welcome-footer-col" data-reveal="" style={{ '--reveal-delay': '70ms' }}>
            <h4>Product</h4>
            <button type="button" onClick={onStartFirstPaper}>
              Get Started
            </button>
            <button type="button" onClick={() => scrollToSection('welcome-features')}>
              Features
            </button>
            <button type="button" onClick={() => scrollToSection('welcome-how-it-works')}>
              How It Works
            </button>
            <button type="button" onClick={() => scrollToSection('welcome-faq')}>
              FAQ
            </button>
          </div>

          <div className="welcome-footer-col" data-reveal="" style={{ '--reveal-delay': '130ms' }}>
            <h4>Resources</h4>
            <button type="button" onClick={() => scrollToSection('welcome-faq')}>
              FAQ
            </button>
            <button
              type="button"
              onClick={() => onShowToast?.('Upload custom marking schemes directly inside Grade flow.')}
            >
              Contribute Papers
            </button>
            <button
              type="button"
              onClick={() => onShowToast?.('Send feedback to support@snapmark.app')}
            >
              Feedback
            </button>
          </div>

          <div className="welcome-footer-col" data-reveal="" style={{ '--reveal-delay': '190ms' }}>
            <h4>Company</h4>
            <button
              type="button"
              onClick={() => onShowToast?.('SnapMark builds fast exam feedback tools for students.')}
            >
              About
            </button>
            <button
              type="button"
              onClick={() => onShowToast?.('Contact us at support@snapmark.app')}
            >
              Contact
            </button>
          </div>

          <div className="welcome-footer-col" data-reveal="" style={{ '--reveal-delay': '250ms' }}>
            <h4>Legal</h4>
            <button
              type="button"
              onClick={() => onShowToast?.('Your uploaded scripts stay private to your workspace.')}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onShowToast?.('SnapMark Terms of Service apply to all graded scripts.')}
            >
              Terms of Service
            </button>
          </div>
        </div>

        <div
          className="welcome-footer-bottom"
          data-reveal="fade-up-subtle"
          style={{ '--reveal-delay': '200ms' }}
        >
          <span>&copy; 2026 SnapMark. All rights reserved.</span>
        </div>
      </footer>
    </section>
  );
}
