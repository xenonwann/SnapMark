'use client';

import { useEffect, useRef, useState } from 'react';
import { EXAM_BOARDS } from '@/lib/mockData';
import { normalizeParsedScheme, validateMarkingScheme } from '@/lib/markingScheme';

export default function MarkingSchemeModal({
  isOpen,
  initialTab = 'library',
  initialFile = null,
  initialDraftScheme = null,
  msPages = [],
  canGradeNow = false,
  schemes = [],
  activeSchemeId = null,
  defaultBoard = 'Edexcel IAL',
  defaultPaperDetails = {},
  onClose,
  onSelectScheme,
  onSaveVerifiedScheme,
  onRemoveMsPage,
  onReparseMsPages,
  onProceedToGrade,
  onShowToast
}) {
  const [tab, setTab] = useState(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [hintBoard, setHintBoard] = useState(defaultBoard);
  const [hintPaperCode, setHintPaperCode] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [draftScheme, setDraftScheme] = useState(null);
  const [jsonEditorOpen, setJsonEditorOpen] = useState(false);
  const [rawJsonText, setRawJsonText] = useState('');

  const fileInputRef = useRef(null);
  const lastAutoFileRef = useRef(null);

  const parseFileWithGemini = async (fileToParse, boardHint, codeHint) => {
    if (!fileToParse) return;
    setParsing(true);
    setParseError('');
    setSaveError('');

    try {
      const formData = new FormData();
      formData.append('file', fileToParse);
      formData.append('examBoard', boardHint || defaultBoard || '');
      formData.append('subject', defaultPaperDetails?.subject || '');
      formData.append('year', defaultPaperDetails?.year || '');
      formData.append('term', defaultPaperDetails?.term || '');
      formData.append('paperCode', codeHint || defaultPaperDetails?.paperCode || '');
      formData.append('variant', defaultPaperDetails?.paper || '');

      const res = await fetch('/api/marking-schemes/parse', {
        method: 'POST',
        body: formData
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        throw new Error(payload?.error || 'Failed to parse marking scheme.');
      }

      const normalized = normalizeParsedScheme(payload.scheme, {
        exam_board: boardHint || defaultBoard,
        is_verified: false,
        source_type: 'custom_parsed'
      });
      setDraftScheme(normalized);
      setRawJsonText(JSON.stringify(normalized, null, 2));
      setJsonEditorOpen(false);
      setTab('verify');
      onShowToast(`Parsed ${normalized.questions.length} question(s). Review & verify below.`);
    } catch (err) {
      setParseError(err?.message || 'Could not parse marking scheme.');
    } finally {
      setParsing(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      lastAutoFileRef.current = null;
      return;
    }

    setTab(initialTab);
    setParseError('');
    setSaveError('');
    setHintBoard(defaultBoard);
    setHintPaperCode(defaultPaperDetails?.paperCode || '');

    if (initialDraftScheme) {
      const normalized = normalizeParsedScheme(initialDraftScheme, {
        exam_board: initialDraftScheme.exam_board || defaultBoard,
        is_verified: false,
        source_type: 'custom_parsed'
      });
      setDraftScheme(normalized);
      setRawJsonText(JSON.stringify(normalized, null, 2));
      setJsonEditorOpen(false);
      setTab('verify');
    } else if (initialFile && lastAutoFileRef.current !== initialFile) {
      lastAutoFileRef.current = initialFile;
      setSelectedFile(initialFile);
      setTab('upload');
      parseFileWithGemini(initialFile, defaultBoard, defaultPaperDetails?.paperCode || '');
    } else if (!draftScheme && schemes.length > 0) {
      const active = schemes.find((s) => s.id === activeSchemeId) || schemes[0];
      const copy = normalizeParsedScheme(active, active);
      setDraftScheme(copy);
      setRawJsonText(JSON.stringify(copy, null, 2));
    }
  }, [isOpen, initialTab, initialFile, initialDraftScheme]);

  if (!isOpen) return null;

  const updateDraft = (updater) => {
    setDraftScheme((prev) => {
      const base = prev || normalizeParsedScheme({}, { exam_board: defaultBoard });
      const next = typeof updater === 'function' ? updater(base) : updater;
      const total = (next.questions || []).reduce(
        (acc, q) => acc + Math.max(0, Number(q.max_marks) || 0),
        0
      );
      const synced = { ...next, total_marks: total };
      setRawJsonText(JSON.stringify(synced, null, 2));
      return synced;
    });
  };

  const handleApplyRawJson = () => {
    setSaveError('');
    try {
      const parsed = JSON.parse(rawJsonText);
      const normalized = normalizeParsedScheme(parsed, { exam_board: defaultBoard });
      setDraftScheme(normalized);
      setRawJsonText(JSON.stringify(normalized, null, 2));
      setJsonEditorOpen(false);
      onShowToast('JSON applied to editor.');
    } catch (err) {
      setSaveError(`Invalid JSON: ${err?.message}`);
    }
  };

  const handleVerifyAndSave = async (shouldGradeAfter = false) => {
    if (!draftScheme) return;
    setSaveError('');
    const validation = validateMarkingScheme(draftScheme);
    if (!validation.valid) {
      setSaveError(validation.errors.join(' '));
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/marking-schemes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheme: draftScheme })
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        throw new Error(payload?.error || 'Could not verify marking scheme.');
      }

      onSaveVerifiedScheme(payload.scheme, payload.persisted);
      onClose();
      if (shouldGradeAfter && onProceedToGrade) {
        onProceedToGrade(payload.scheme);
      }
    } catch (err) {
      setSaveError(err?.message || 'Verification failed.');
    } finally {
      setSaving(false);
    }
  };

  const filteredSchemes = schemes.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [s.paper_code, s.subject, s.exam_board, s.variant, String(s.year || ''), s.term]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const validation = draftScheme
    ? validateMarkingScheme(draftScheme)
    : { valid: false, errors: [], totalMarks: 0 };

  return (
    <div className="auth-backdrop" onClick={onClose}>
      <div className="ms-modal" onClick={(e) => e.stopPropagation()}>
        <div className="auth-card-head" style={{ marginBottom: 0 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.14rem' }}>
              Marking Schemes — Parse &amp; Verify
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Use pre-verified schemes or upload your own marking scheme PDF/image for Gemini AI
              extraction.
            </div>
          </div>
          <button type="button" className="secondary-btn qbtn" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        <div className="ms-tabs">
          <button
            type="button"
            className={`auth-tab${tab === 'library' ? ' active' : ''}`}
            onClick={() => setTab('library')}
          >
            Library ({schemes.length})
          </button>
          <button
            type="button"
            className={`auth-tab${tab === 'upload' ? ' active' : ''}`}
            onClick={() => setTab('upload')}
          >
            Upload &amp; Parse PDF/Image
          </button>
          <button
            type="button"
            className={`auth-tab${tab === 'verify' ? ' active' : ''}`}
            onClick={() => setTab('verify')}
            disabled={!draftScheme}
          >
            Verify JSON {draftScheme ? `(${draftScheme.questions.length} Qs)` : ''}
          </button>
        </div>

        {tab === 'library' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="form-control"
                style={{ flex: 1, minWidth: 220 }}
                placeholder="Search by paper code, subject, board, or year (e.g. WPH13)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button
                type="button"
                className="primary-btn"
                style={{ padding: '10px 16px', fontSize: '0.86rem' }}
                onClick={() => setTab('upload')}
              >
                + Parse New PDF/Image
              </button>
            </div>

            {filteredSchemes.map((s) => {
              const isActive = s.id === activeSchemeId;
              return (
                <div
                  key={s.id}
                  className={`ms-library-item${isActive ? ' active' : ''}`}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.96rem' }}>
                        {s.paper_code || 'Untitled'} — {s.subject}
                      </strong>
                      <span
                        className={
                          s.source_type === 'preverified'
                            ? 'ms-badge-verified'
                            : 'ms-badge-custom'
                        }
                      >
                        {s.source_type === 'preverified' ? '✓ Pre-verified' : '★ Verified Custom'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                      {s.exam_board}
                      {s.year ? ` • ${s.year}` : ''}
                      {s.term ? ` ${s.term}` : ''}
                      {s.variant ? ` • ${s.variant}` : ''} • {s.questions.length} questions •{' '}
                      {s.total_marks} marks
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="secondary-btn qbtn"
                      onClick={() => {
                        const copy = normalizeParsedScheme(s, s);
                        setDraftScheme(copy);
                        setRawJsonText(JSON.stringify(copy, null, 2));
                        setTab('verify');
                      }}
                    >
                      Inspect / Edit
                    </button>
                    <button
                      type="button"
                      className="primary-btn"
                      style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                      onClick={() => {
                        onSelectScheme(s);
                        onClose();
                        if (canGradeNow && onProceedToGrade) {
                          onProceedToGrade(s);
                        }
                      }}
                    >
                      {canGradeNow ? 'Use & Grade →' : isActive ? 'Selected' : 'Use for Scan'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'upload' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/png,image/jpeg,image/webp"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setSelectedFile(f);
                  setParseError('');
                }
                e.target.value = '';
              }}
            />

            <div
              className={`upload-box${selectedFile ? ' has-file' : ''}`}
              onClick={() => fileInputRef.current?.click()}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="12" y1="18" x2="12" y2="12" />
                <polyline points="9 15 12 12 15 15" />
              </svg>
              <div className="title">
                {selectedFile
                  ? `Selected: ${selectedFile.name}`
                  : 'Choose Marking Scheme PDF or Image'}
              </div>
              <div className="hint">
                Accepted: PDF, PNG, JPG, WebP (up to 15 MB) • Parsed server-side via Gemini AI
              </div>
            </div>

            <div className="ms-meta-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Exam Board Hint (Optional)</label>
                <select
                  className="form-control"
                  value={hintBoard}
                  onChange={(e) => setHintBoard(e.target.value)}
                >
                  {EXAM_BOARDS.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Paper Code Hint (Optional)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. WPH13, 9702/22"
                  value={hintPaperCode}
                  onChange={(e) => setHintPaperCode(e.target.value)}
                />
              </div>
            </div>

            {parseError && <div className="auth-alert error">{parseError}</div>}

            {parsing && (
              <div
                style={{
                  padding: 16,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent-soft)',
                  border: '1px solid var(--accent-border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12
                }}
              >
                <div className="spinner-ring" style={{ width: 28, height: 28, marginBottom: 0 }} />
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                    Extracting questions &amp; mark points with Gemini AI...
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    Converting {selectedFile?.name} into structured JSON for your verification.
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="primary-btn"
                disabled={!selectedFile || parsing}
                onClick={() => parseFileWithGemini(selectedFile, hintBoard, hintPaperCode)}
              >
                {parsing ? 'Parsing...' : 'Parse with Gemini AI'}
              </button>
            </div>
          </div>
        )}

        {tab === 'verify' && draftScheme && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {msPages.length > 0 && (
              <div className="ms-pages-strip-box">
                <div className="ms-pages-strip-head">
                  <span>
                    Uploaded Marking Scheme Pages ({msPages.length})
                  </span>
                  {onReparseMsPages && (
                    <button
                      type="button"
                      className="mini-icon-btn"
                      onClick={onReparseMsPages}
                    >
                      ↻ Re-extract pages
                    </button>
                  )}
                </div>
                <div className="ms-mini-pages-row">
                  {msPages.map((pg, idx) => (
                    <div key={pg.id} className="ms-mini-page-card">
                      <span className="page-order-badge">P{idx + 1}</span>
                      {onRemoveMsPage && (
                        <button
                          type="button"
                          className="page-thumb-minus"
                          title="Delete page"
                          aria-label={`Remove page ${idx + 1}`}
                          onClick={() => onRemoveMsPage(pg.id)}
                        >
                          &minus;
                        </button>
                      )}
                      {pg.isImage && pg.previewUrl ? (
                        <img src={pg.previewUrl} alt={pg.name} />
                      ) : (
                        <div className="ms-mini-pdf-fallback">📄 PDF</div>
                      )}
                      <div className="ms-mini-page-name" title={pg.name}>
                        {pg.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="ms-meta-grid">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Exam Board</label>
                <input
                  type="text"
                  className="form-control"
                  value={draftScheme.exam_board}
                  onChange={(e) =>
                    updateDraft((s) => ({ ...s, exam_board: e.target.value }))
                  }
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Subject</label>
                <input
                  type="text"
                  className="form-control"
                  value={draftScheme.subject}
                  onChange={(e) => updateDraft((s) => ({ ...s, subject: e.target.value }))}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Paper Code</label>
                <input
                  type="text"
                  className="form-control"
                  value={draftScheme.paper_code}
                  onChange={(e) =>
                    updateDraft((s) => ({ ...s, paper_code: e.target.value.toUpperCase() }))
                  }
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Year</label>
                <input
                  type="number"
                  className="form-control"
                  value={draftScheme.year || ''}
                  onChange={(e) =>
                    updateDraft((s) => ({
                      ...s,
                      year: e.target.value ? Number(e.target.value) : null
                    }))
                  }
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Term / Session</label>
                <input
                  type="text"
                  className="form-control"
                  value={draftScheme.term || ''}
                  onChange={(e) => updateDraft((s) => ({ ...s, term: e.target.value }))}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Variant / Unit</label>
                <input
                  type="text"
                  className="form-control"
                  value={draftScheme.variant || ''}
                  onChange={(e) => updateDraft((s) => ({ ...s, variant: e.target.value }))}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="marks-badge">
                  {draftScheme.questions.length} Questions • {validation.totalMarks} Total Marks
                </span>
                {!validation.valid && (
                  <span className="ms-badge-custom">{validation.errors[0]}</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="secondary-btn qbtn"
                  onClick={() => setJsonEditorOpen((prev) => !prev)}
                >
                  {jsonEditorOpen ? 'Visual Question Editor' : 'Raw JSON View'}
                </button>
                {!jsonEditorOpen && (
                  <button
                    type="button"
                    className="secondary-btn qbtn"
                    onClick={() =>
                      updateDraft((s) => ({
                        ...s,
                        questions: [
                          ...s.questions,
                          {
                            question_number: s.questions.length + 1,
                            question_label: String(s.questions.length + 1),
                            title: 'New Question',
                            topic: s.subject || 'General',
                            max_marks: 1,
                            model_answer: '',
                            marking_points: [{ code: 'B1', description: '', marks: 1 }],
                            examiner_notes: ''
                          }
                        ]
                      }))
                    }
                  >
                    + Add Question
                  </button>
                )}
              </div>
            </div>

            {saveError && <div className="auth-alert error">{saveError}</div>}

            {jsonEditorOpen ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <textarea
                  className="ms-json-textarea"
                  value={rawJsonText}
                  onChange={(e) => setRawJsonText(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="secondary-btn qbtn"
                    onClick={handleApplyRawJson}
                  >
                    Apply JSON Changes
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {draftScheme.questions.map((q, qIdx) => (
                  <div className="ms-q-card" key={`q-edit-${qIdx}`}>
                    <div className="ms-q-head">
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          className="form-control"
                          style={{ width: 84, padding: '6px 8px', fontWeight: 800 }}
                          value={q.question_label}
                          title="Question label"
                          onChange={(e) =>
                            updateDraft((s) => ({
                              ...s,
                              questions: s.questions.map((item, idx) =>
                                idx === qIdx ? { ...item, question_label: e.target.value } : item
                              )
                            }))
                          }
                        />
                        <input
                          type="text"
                          className="form-control"
                          style={{ width: 240, padding: '6px 10px', fontWeight: 700 }}
                          value={q.title}
                          placeholder="Question title"
                          onChange={(e) =>
                            updateDraft((s) => ({
                              ...s,
                              questions: s.questions.map((item, idx) =>
                                idx === qIdx ? { ...item, title: e.target.value } : item
                              )
                            }))
                          }
                        />
                        <input
                          type="text"
                          className="form-control"
                          style={{ width: 150, padding: '6px 10px' }}
                          value={q.topic}
                          placeholder="Topic"
                          onChange={(e) =>
                            updateDraft((s) => ({
                              ...s,
                              questions: s.questions.map((item, idx) =>
                                idx === qIdx ? { ...item, topic: e.target.value } : item
                              )
                            }))
                          }
                        />
                      </div>

                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Marks:</label>
                        <input
                          type="number"
                          min={1}
                          className="form-control"
                          style={{ width: 64, padding: '6px 8px', fontWeight: 800 }}
                          value={q.max_marks}
                          onChange={(e) =>
                            updateDraft((s) => ({
                              ...s,
                              questions: s.questions.map((item, idx) =>
                                idx === qIdx
                                  ? { ...item, max_marks: Math.max(1, Number(e.target.value) || 1) }
                                  : item
                              )
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="mini-icon-btn"
                          style={{ color: 'var(--danger)' }}
                          onClick={() =>
                            updateDraft((s) => ({
                              ...s,
                              questions: s.questions.filter((_, idx) => idx !== qIdx)
                            }))
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Model Answer</label>
                      <input
                        type="text"
                        className="form-control"
                        value={q.model_answer}
                        onChange={(e) =>
                          updateDraft((s) => ({
                            ...s,
                            questions: s.questions.map((item, idx) =>
                              idx === qIdx ? { ...item, model_answer: e.target.value } : item
                            )
                          }))
                        }
                      />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                          Marking Points
                        </span>
                        <button
                          type="button"
                          className="mini-icon-btn"
                          onClick={() =>
                            updateDraft((s) => ({
                              ...s,
                              questions: s.questions.map((item, idx) =>
                                idx === qIdx
                                  ? {
                                      ...item,
                                      marking_points: [
                                        ...(item.marking_points || []),
                                        { code: 'M1', description: '', marks: 1 }
                                      ]
                                    }
                                  : item
                              )
                            }))
                          }
                        >
                          + Point
                        </button>
                      </div>
                      {(q.marking_points || []).map((pt, pIdx) => (
                        <div className="ms-point-row" key={`pt-${qIdx}-${pIdx}`}>
                          <input
                            type="text"
                            className="form-control"
                            style={{ padding: '6px 8px', fontWeight: 700 }}
                            value={pt.code}
                            onChange={(e) =>
                              updateDraft((s) => ({
                                ...s,
                                questions: s.questions.map((item, idx) =>
                                  idx === qIdx
                                    ? {
                                        ...item,
                                        marking_points: item.marking_points.map((mp, mIdx) =>
                                          mIdx === pIdx ? { ...mp, code: e.target.value } : mp
                                        )
                                      }
                                    : item
                                )
                              }))
                            }
                          />
                          <input
                            type="text"
                            className="form-control"
                            style={{ padding: '6px 8px' }}
                            value={pt.description}
                            placeholder="Mark criterion..."
                            onChange={(e) =>
                              updateDraft((s) => ({
                                ...s,
                                questions: s.questions.map((item, idx) =>
                                  idx === qIdx
                                    ? {
                                        ...item,
                                        marking_points: item.marking_points.map((mp, mIdx) =>
                                          mIdx === pIdx
                                            ? { ...mp, description: e.target.value }
                                            : mp
                                        )
                                      }
                                    : item
                                )
                              }))
                            }
                          />
                          <input
                            type="number"
                            min={0}
                            className="form-control"
                            style={{ padding: '6px 8px' }}
                            value={pt.marks}
                            onChange={(e) =>
                              updateDraft((s) => ({
                                ...s,
                                questions: s.questions.map((item, idx) =>
                                  idx === qIdx
                                    ? {
                                        ...item,
                                        marking_points: item.marking_points.map((mp, mIdx) =>
                                          mIdx === pIdx
                                            ? { ...mp, marks: Math.max(0, Number(e.target.value) || 0) }
                                            : mp
                                        )
                                      }
                                    : item
                                )
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="mini-icon-btn"
                            style={{ color: 'var(--danger)' }}
                            onClick={() =>
                              updateDraft((s) => ({
                                ...s,
                                questions: s.questions.map((item, idx) =>
                                  idx === qIdx
                                    ? {
                                        ...item,
                                        marking_points: item.marking_points.filter(
                                          (_, mIdx) => mIdx !== pIdx
                                        )
                                      }
                                    : item
                                )
                              }))
                            }
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Examiner Notes</label>
                      <input
                        type="text"
                        className="form-control"
                        value={q.examiner_notes}
                        onChange={(e) =>
                          updateDraft((s) => ({
                            ...s,
                            questions: s.questions.map((item, idx) =>
                              idx === qIdx ? { ...item, examiner_notes: e.target.value } : item
                            )
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="secondary-btn qbtn" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className={canGradeNow ? 'secondary-btn qbtn' : 'primary-btn'}
                disabled={!validation.valid || saving}
                onClick={() => handleVerifyAndSave(false)}
              >
                {saving ? 'Saving...' : 'Verify & Save to Library'}
              </button>
              {canGradeNow && onProceedToGrade && (
                <button
                  type="button"
                  className="primary-btn"
                  disabled={!validation.valid || saving}
                  onClick={() => handleVerifyAndSave(true)}
                >
                  {saving ? 'Saving...' : 'Verify, Save & Grade Paper →'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
