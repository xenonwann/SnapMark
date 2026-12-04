'use client';

import { useEffect, useRef, useState } from 'react';
import {
  EXAM_SESSIONS,
  EXAM_YEARS,
  QUALIFICATIONS_BY_SYLLABUS,
  SYLLABUSES,
  findMatchingSchemeForSelection,
  getPapersFor,
  getSubjectsFor,
  isCatalogSubject,
  paperHasMs,
  subjectHasMs
} from '@/lib/examCatalog';
import { MAX_EXAM_PAGES } from '@/lib/mockData';
import WebcamScannerModal from './WebcamScannerModal';

function naturalSort(a, b) {
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

export default function GraderView({
  mode = 'grade',
  initialStep = 'details',
  syllabus,
  qualification,
  role,
  folders = [],
  markingSchemes = [],
  activeMarkingScheme,
  queuedPages = [],
  msQueuedPages = [],
  msVerifiedForPages = false,
  paperDetails,
  teacherStudentName,
  isParsingMs = false,
  onBackToDashboard,
  onAnalyzeTarget,
  onChangeSyllabusQualification,
  onChangePaperDetails,
  onSelectMarkingScheme,
  onChangeTargetFolder,
  onChangeTeacherStudentName,
  onAddFiles,
  onAddWebcamPages,
  onMoveQueuedPage,
  onRemoveQueuedPage,
  onClearQueuedPages,
  onAddMsFiles,
  onAddMsWebcamPages,
  onRemoveMsPage,
  onClearMsPages,
  onParseMsPages,
  onOpenMsModal,
  onStartScan,
  onTriggerCreateSubject,
  onTriggerCreateVariant,
  onShowToast
}) {
  const isAnalyze = mode === 'analyze';
  const [subStep, setSubStep] = useState(initialStep);
  const [isCustomMode, setIsCustomMode] = useState(Boolean(paperDetails?.isCustom));
  const [activeDetailStep, setActiveDetailStep] = useState(
    initialStep === 'upload' ? 0 : isAnalyze ? 4 : 3
  );
  const [subjectSource, setSubjectSource] = useState('all');
  const [paperSource, setPaperSource] = useState('all');
  const [useOwnMs, setUseOwnMs] = useState(false);

  const [answerScannerOpen, setAnswerScannerOpen] = useState(false);
  const [msScannerOpen, setMsScannerOpen] = useState(false);

  const answerFileInputRef = useRef(null);
  const msFileInputRef = useRef(null);
  const stepRefs = useRef({});

  useEffect(() => {
    setSubStep(isAnalyze ? 'details' : initialStep);
    if (isAnalyze) {
      setIsCustomMode(false);
      setActiveDetailStep(4);
    } else if (initialStep === 'details') {
      setActiveDetailStep(paperDetails?.isCustom ? 'custom-folder' : 3);
    }
  }, [initialStep, mode]);

  useEffect(() => {
    if (subStep !== 'details' || !activeDetailStep) return;
    const el = stepRefs.current[activeDetailStep];
    if (el) {
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  }, [activeDetailStep, subStep]);

  const currentYear = paperDetails?.year || '';
  const currentTerm = paperDetails?.term || '';
  const currentSubject = paperDetails?.subject || '';
  const currentPaper = paperDetails?.paper || '';

  const yearDone = Boolean(currentYear && currentTerm);
  const subjectDone = Boolean(currentSubject);
  const paperDone = Boolean(currentPaper);

  const qualList =
    QUALIFICATIONS_BY_SYLLABUS[syllabus] || QUALIFICATIONS_BY_SYLLABUS['Pearson Edexcel'];

  const allSubjects = getSubjectsFor(syllabus, qualification);
  const folderSubjects = [...folders].sort((a, b) => naturalSort(a.name, b.name));
  const customFolders = folders
    .filter((f) => Boolean(f.isCustom) || !isCatalogSubject(f.name))
    .sort((a, b) => naturalSort(a.name, b.name));

  const matchingFolder = folders.find(
    (f) => f.name.toLowerCase() === currentSubject.toLowerCase()
  );
  const allPapers = getPapersFor(syllabus, qualification, currentSubject);
  const folderPapers = matchingFolder
    ? [...(matchingFolder.variants || [])].sort((a, b) => naturalSort(a.name, b.name))
    : [];

  const matchedLibraryScheme = findMatchingSchemeForSelection(markingSchemes, {
    syllabus,
    qualification,
    year: currentYear,
    term: currentTerm,
    subject: currentSubject,
    paper: currentPaper
  });

  const hasReadyMs = !isCustomMode && Boolean(matchedLibraryScheme);

  const summaryParts = isCustomMode
    ? ['Custom paper', currentSubject || 'Custom folder', currentPaper || 'Custom paper'].filter(Boolean)
    : [
        syllabus,
        qualification,
        currentSubject || 'Subject',
        yearDone ? `${currentYear} ${currentTerm}` : 'Year / Session',
        currentPaper || 'Paper'
      ].filter(Boolean);

  const handleToggleCustomMode = () => {
    const next = !isCustomMode;
    setIsCustomMode(next);
    onChangePaperDetails('isCustom', next);
    onChangePaperDetails('subject', '');
    onChangePaperDetails('paper', '');
    onChangePaperDetails('paperCode', '');
    if (next) {
      onChangePaperDetails('year', '');
      onChangePaperDetails('term', '');
      setActiveDetailStep('custom-folder');
    } else {
      setActiveDetailStep(3);
    }
  };

  const handleSelectSyllabus = (nextSyl) => {
    const nextQuals = QUALIFICATIONS_BY_SYLLABUS[nextSyl] || ['O Level', 'A Level'];
    const nextQual = nextQuals.includes(qualification) ? qualification : nextQuals[0];
    onChangeSyllabusQualification(nextSyl, nextQual);
    onChangePaperDetails('subject', '');
    onChangePaperDetails('paper', '');
    onChangePaperDetails('paperCode', '');
    setActiveDetailStep(2);
  };

  const handleSelectQualification = (nextQual) => {
    onChangeSyllabusQualification(syllabus, nextQual);
    onChangePaperDetails('subject', '');
    onChangePaperDetails('paper', '');
    onChangePaperDetails('paperCode', '');
    setActiveDetailStep(isAnalyze ? 4 : isCustomMode ? 'custom-folder' : yearDone ? 4 : 3);
  };

  const handlePickYear = (yr) => {
    onChangePaperDetails('year', yr);
    if (currentTerm) {
      setActiveDetailStep(4);
    }
  };

  const handlePickSession = (sess) => {
    onChangePaperDetails('term', sess);
    if (currentYear) {
      setActiveDetailStep(4);
    }
  };

  const handleSelectSubject = (subjName, folderId = null) => {
    onChangePaperDetails('subject', subjName);
    onChangePaperDetails('paper', '');
    onChangePaperDetails('paperCode', '');
    const targetF =
      (folderId && folders.find((f) => f.id === folderId)) ||
      folders.find((f) => f.name.toLowerCase() === subjName.toLowerCase());
    if (targetF) {
      onChangeTargetFolder(targetF.id, null);
    }
    setActiveDetailStep(isCustomMode ? 'custom-paper' : 5);
  };

  const handleSelectPaper = (paperName, variantId = null) => {
    if (isAnalyze && onAnalyzeTarget) {
      onAnalyzeTarget({
        subject: currentSubject,
        comp: paperName,
        syllabus,
        qualification
      });
      return;
    }

    onChangePaperDetails('paper', paperName);
    const matched = findMatchingSchemeForSelection(markingSchemes, {
      syllabus,
      qualification,
      year: currentYear,
      term: currentTerm,
      subject: currentSubject,
      paper: paperName
    });
    if (matched) {
      onSelectMarkingScheme(matched.id);
      onChangePaperDetails('paperCode', matched.paper_code || paperName);
    } else {
      onSelectMarkingScheme('');
      onChangePaperDetails('paperCode', paperName);
    }

    if (matchingFolder) {
      const targetV =
        (variantId && matchingFolder.variants?.find((v) => v.id === variantId)) ||
        matchingFolder.variants?.find(
          (v) => v.name.toLowerCase() === paperName.toLowerCase()
        );
      onChangeTargetFolder(matchingFolder.id, targetV ? targetV.id : null);
    }

    setUseOwnMs(false);
    setSubStep('upload');
  };

  const renderCollapsedBar = (stepKey, label, valueText, onEdit, badgeText = '', extraAction = null) => (
    <div className="step-collapsed-bar" key={`step-${stepKey}`}>
      <div className="step-collapsed-left">
        <span className="step-tick" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
        <div>
          <div className="step-collapsed-label">
            <span>{label}</span>
            {badgeText && <span className="step-default-badge">{badgeText}</span>}
          </div>
          <div className="step-collapsed-value">{valueText}</div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {extraAction}
        <button type="button" className="step-change-btn" onClick={onEdit}>
          Change
        </button>
      </div>
    </div>
  );

  // Sub-step 1: Progressive Paper Details Selection (or Progress Analyze Selection)
  if (subStep === 'details') {
    return (
      <section className="view-section active grade-flow-view" id="view-grade-flow">
        <div className="grade-flow-shell">
          <div className="flow-top-bar">
            <button type="button" className="flow-back-btn" onClick={onBackToDashboard}>
              &larr; {isAnalyze ? 'Progress' : 'Dashboard'}
            </button>
            <div className="flow-header-text">
              <div className="flow-eyebrow">{isAnalyze ? 'PROGRESS ANALYTICS' : 'NEW PAPER'}</div>
              <h1 className="flow-title">
                {isAnalyze ? 'Analyze progress' : 'Grade your paper'}
              </h1>
              <p className="flow-subtitle">
                {isAnalyze
                  ? 'Pick a subject to analyze combined performance, or choose a specific paper.'
                  : 'Choose your exam details, then upload your completed paper.'}
              </p>
            </div>
          </div>

          <div className="step-accordion">
            {/* Step 1: Syllabus */}
            <div ref={(el) => { stepRefs.current[1] = el; }}>
              {activeDetailStep === 1 ? (
                <div className="step-expanded-card">
                  <div className="step-expanded-head">
                    <span className="step-num-badge">1</span>
                    <div>
                      <div className="step-expanded-title">
                        Syllabus <span className="step-default-badge">Default</span>
                      </div>
                      <div className="step-expanded-sub">Select your examination board</div>
                    </div>
                  </div>
                  <div className="choice-grid">
                    {SYLLABUSES.map((syl) => (
                      <button
                        type="button"
                        key={syl}
                        className={`choice-tile${syllabus === syl ? ' selected' : ''}`}
                        onClick={() => handleSelectSyllabus(syl)}
                      >
                        {syl}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                renderCollapsedBar(1, 'Syllabus', syllabus, () => setActiveDetailStep(1), 'Default')
              )}
            </div>

            {/* Step 2: Qualification */}
            <div ref={(el) => { stepRefs.current[2] = el; }}>
              {activeDetailStep === 2 ? (
                <div className="step-expanded-card">
                  <div className="step-expanded-head">
                    <span className="step-num-badge">2</span>
                    <div>
                      <div className="step-expanded-title">
                        Qualification <span className="step-default-badge">Default</span>
                      </div>
                      <div className="step-expanded-sub">Choose your qualification level</div>
                    </div>
                  </div>
                  <div className="choice-grid">
                    {qualList.map((qual) => (
                      <button
                        type="button"
                        key={qual}
                        className={`choice-tile${qualification === qual ? ' selected' : ''}`}
                        onClick={() => handleSelectQualification(qual)}
                      >
                        {qual}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                renderCollapsedBar(
                  2,
                  'Qualification',
                  qualification,
                  () => setActiveDetailStep(2),
                  'Default'
                )
              )}
            </div>

            {/* Custom Paper Mode Toggle (Grade flow only) */}
            {!isAnalyze && (
              <div className="custom-paper-mode-bar">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isCustomMode}
                  className={`own-ms-toggle${isCustomMode ? ' checked' : ''}`}
                  onClick={handleToggleCustomMode}
                >
                  <span className="own-ms-circle" aria-hidden="true">
                    {isCustomMode && (
                      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </span>
                  <span>Grade custom paper</span>
                </button>
                <span className="custom-mode-hint">
                  {isCustomMode
                    ? 'Select directly from your custom folders'
                    : 'For school tests, mock papers, or custom folders'}
                </span>
              </div>
            )}

            {isCustomMode ? (
              <>
                <div ref={(el) => { stepRefs.current['custom-folder'] = el; }}>
                  {activeDetailStep === 'custom-folder' ? (
                    <div className="step-expanded-card step-expanded-tall">
                      <div className="step-expanded-head">
                        <span className="step-num-badge">3</span>
                        <div>
                          <div className="step-expanded-title">Custom folder</div>
                          <div className="step-expanded-sub">
                            Choose one of your custom subject folders
                          </div>
                        </div>
                      </div>

                      {customFolders.length === 0 ? (
                        <div className="empty-folder-step-box">
                          <p>No custom folder created yet</p>
                          <button
                            type="button"
                            className="primary-btn"
                            style={{ padding: '9px 16px', fontSize: '0.86rem' }}
                            onClick={() => onTriggerCreateSubject('sidebar', 'custom')}
                          >
                            + Create custom folder
                          </button>
                        </div>
                      ) : (
                        <div className="choice-grid">
                          {customFolders.map((folder) => (
                            <button
                              type="button"
                              key={folder.id}
                              className={`choice-tile${
                                currentSubject === folder.name ? ' selected' : ''
                              }`}
                              onClick={() => handleSelectSubject(folder.name, folder.id)}
                            >
                              <span>{folder.name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : subjectDone ? (
                    renderCollapsedBar('custom-folder', 'Custom folder', currentSubject, () =>
                      setActiveDetailStep('custom-folder')
                    )
                  ) : null}
                </div>

                <div ref={(el) => { stepRefs.current['custom-paper'] = el; }}>
                  {activeDetailStep === 'custom-paper' ? (
                    <div className="step-expanded-card step-expanded-tall">
                      <div className="step-expanded-head">
                        <span className="step-num-badge">4</span>
                        <div>
                          <div className="step-expanded-title">Custom paper</div>
                          <div className="step-expanded-sub">
                            Choose the custom paper inside {currentSubject}
                          </div>
                        </div>
                      </div>

                      {!matchingFolder || folderPapers.length === 0 ? (
                        <div className="empty-folder-step-box">
                          <p>No custom paper created in {currentSubject} yet</p>
                          {matchingFolder && (
                            <button
                              type="button"
                              className="primary-btn"
                              style={{ padding: '9px 16px', fontSize: '0.86rem' }}
                              onClick={() => onTriggerCreateVariant(matchingFolder.id, 'sidebar')}
                            >
                              + Create custom paper
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="choice-grid">
                          {folderPapers.map((variant) => (
                            <button
                              type="button"
                              key={variant.id}
                              className={`choice-tile${
                                currentPaper === variant.name ? ' selected' : ''
                              }`}
                              onClick={() => handleSelectPaper(variant.name, variant.id)}
                            >
                              <span>{variant.name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : paperDone ? (
                    renderCollapsedBar('custom-paper', 'Custom paper', currentPaper, () =>
                      setActiveDetailStep('custom-paper')
                    )
                  ) : null}
                </div>
              </>
            ) : (
              <>
                {/* Step 3: Exam Year and Session (Grade flow only) */}
                {!isAnalyze && (
                  <div ref={(el) => { stepRefs.current[3] = el; }}>
                    {activeDetailStep === 3 ? (
                      <div className="step-expanded-card step-expanded-tall">
                        <div className="step-expanded-head">
                          <span className="step-num-badge">3</span>
                          <div>
                            <div className="step-expanded-title">Exam year and session</div>
                            <div className="step-expanded-sub">
                              Select the exam year and sitting
                            </div>
                          </div>
                        </div>

                        <div className="year-pill-grid">
                          {EXAM_YEARS.map((yr) => (
                            <button
                              type="button"
                              key={yr}
                              className={`year-session-btn${currentYear === yr ? ' selected' : ''}`}
                              onClick={() => handlePickYear(yr)}
                            >
                              {yr}
                            </button>
                          ))}
                        </div>

                        <div className="year-session-divider" />

                        <div className="session-pill-grid">
                          {EXAM_SESSIONS.map((sess) => (
                            <button
                              type="button"
                              key={sess}
                              className={`year-session-btn${currentTerm === sess ? ' selected' : ''}`}
                              onClick={() => handlePickSession(sess)}
                            >
                              {sess}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : yearDone ? (
                      renderCollapsedBar(
                        3,
                        'Exam year and session',
                        `${currentYear} · ${currentTerm}`,
                        () => setActiveDetailStep(3)
                      )
                    ) : null}
                  </div>
                )}

                {/* Step 4: Subject */}
                <div ref={(el) => { stepRefs.current[4] = el; }}>
                  {activeDetailStep === 4 ? (
                    <div className="step-expanded-card step-expanded-tall">
                      <div className="step-expanded-head spread">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span className="step-num-badge">{isAnalyze ? '3' : '4'}</span>
                          <div>
                            <div className="step-expanded-title">Subject</div>
                            <div className="step-expanded-sub">
                              {isAnalyze
                                ? 'Choose a subject to analyze overall or drill into a paper'
                                : 'Select the subject you are grading'}{' '}
                              <span className="ms-legend-dot">• Green = marking scheme ready</span>
                            </div>
                          </div>
                        </div>
                        <div className="source-toggle" role="tablist" aria-label="Subject source">
                          <button
                            type="button"
                            className={`source-toggle-btn${subjectSource === 'all' ? ' active' : ''}`}
                            onClick={() => setSubjectSource('all')}
                          >
                            All folders
                          </button>
                          <button
                            type="button"
                            className={`source-toggle-btn${subjectSource === 'folder' ? ' active' : ''}`}
                            onClick={() => setSubjectSource('folder')}
                          >
                            From folder
                          </button>
                        </div>
                      </div>

                      {subjectSource === 'all' ? (
                        <div className="choice-grid">
                          {allSubjects.map((subj) => {
                            const hasMs = subjectHasMs(markingSchemes, {
                              syllabus,
                              qualification,
                              subject: subj
                            });
                            return isAnalyze ? (
                              <div
                                key={subj}
                                className={`choice-tile analyze-tile${hasMs ? ' has-ms' : ''}${
                                  currentSubject === subj ? ' selected' : ''
                                }`}
                                onClick={() => handleSelectSubject(subj)}
                              >
                                <div className="analyze-tile-top">
                                  <span>{subj}</span>
                                  {hasMs && <span className="ms-ready-tag">MS</span>}
                                </div>
                                <div className="analyze-tile-actions">
                                  <button
                                    type="button"
                                    className="analyze-mini-btn"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onAnalyzeTarget?.({
                                        subject: subj,
                                        comp: 'Overall',
                                        syllabus,
                                        qualification
                                      });
                                    }}
                                  >
                                    Analyze
                                  </button>
                                  <span className="analyze-papers-hint">Papers &rsaquo;</span>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                key={subj}
                                className={`choice-tile${hasMs ? ' has-ms' : ''}${
                                  currentSubject === subj ? ' selected' : ''
                                }`}
                                onClick={() => handleSelectSubject(subj)}
                              >
                                <span>{subj}</span>
                                {hasMs && <span className="ms-ready-tag">MS</span>}
                              </button>
                            );
                          })}
                        </div>
                      ) : folderSubjects.length === 0 ? (
                        <div className="empty-folder-step-box">
                          <p>No folder created yet</p>
                          <button
                            type="button"
                            className="primary-btn"
                            style={{ padding: '9px 16px', fontSize: '0.86rem' }}
                            onClick={() => onTriggerCreateSubject('sidebar')}
                          >
                            + Create a subject folder
                          </button>
                        </div>
                      ) : (
                        <div className="choice-grid">
                          {folderSubjects.map((folder) => {
                            const hasMs = subjectHasMs(markingSchemes, {
                              syllabus,
                              qualification,
                              subject: folder.name
                            });
                            return isAnalyze ? (
                              <div
                                key={folder.id}
                                className={`choice-tile analyze-tile${hasMs ? ' has-ms' : ''}${
                                  currentSubject === folder.name ? ' selected' : ''
                                }`}
                                onClick={() => handleSelectSubject(folder.name, folder.id)}
                              >
                                <div className="analyze-tile-top">
                                  <span>{folder.name}</span>
                                  {hasMs && <span className="ms-ready-tag">MS</span>}
                                </div>
                                <div className="analyze-tile-actions">
                                  <button
                                    type="button"
                                    className="analyze-mini-btn"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onAnalyzeTarget?.({
                                        subject: folder.name,
                                        comp: 'Overall',
                                        syllabus,
                                        qualification
                                      });
                                    }}
                                  >
                                    Analyze
                                  </button>
                                  <span className="analyze-papers-hint">Papers &rsaquo;</span>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                key={folder.id}
                                className={`choice-tile${hasMs ? ' has-ms' : ''}${
                                  currentSubject === folder.name ? ' selected' : ''
                                }`}
                                onClick={() => handleSelectSubject(folder.name, folder.id)}
                              >
                                <span>{folder.name}</span>
                                {hasMs && <span className="ms-ready-tag">MS</span>}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : subjectDone ? (
                    renderCollapsedBar(
                      4,
                      'Subject',
                      currentSubject,
                      () => setActiveDetailStep(4),
                      '',
                      isAnalyze ? (
                        <button
                          type="button"
                          className="analyze-mini-btn"
                          onClick={() =>
                            onAnalyzeTarget?.({
                              subject: currentSubject,
                              comp: 'Overall',
                              syllabus,
                              qualification
                            })
                          }
                        >
                          Analyze Overall
                        </button>
                      ) : null
                    )
                  ) : null}
                </div>

                {/* Step 5: Paper */}
                <div ref={(el) => { stepRefs.current[5] = el; }}>
                  {activeDetailStep === 5 ? (
                    <div className="step-expanded-card step-expanded-tall">
                      <div className="step-expanded-head spread">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span className="step-num-badge">{isAnalyze ? '4' : '5'}</span>
                          <div>
                            <div className="step-expanded-title">Paper</div>
                            <div className="step-expanded-sub">
                              {isAnalyze
                                ? `Analyze a specific paper in ${currentSubject} or inspect Overall`
                                : `Select the paper or unit for ${currentSubject}`}{' '}
                              <span className="ms-legend-dot">• Green = marking scheme ready</span>
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          {isAnalyze && currentSubject && (
                            <button
                              type="button"
                              className="analyze-mini-btn"
                              onClick={() =>
                                onAnalyzeTarget?.({
                                  subject: currentSubject,
                                  comp: 'Overall',
                                  syllabus,
                                  qualification
                                })
                              }
                            >
                              Analyze {currentSubject} Overall &rarr;
                            </button>
                          )}
                          <div className="source-toggle" role="tablist" aria-label="Paper source">
                            <button
                              type="button"
                              className={`source-toggle-btn${paperSource === 'all' ? ' active' : ''}`}
                              onClick={() => setPaperSource('all')}
                            >
                              All folders
                            </button>
                            <button
                              type="button"
                              className={`source-toggle-btn${paperSource === 'folder' ? ' active' : ''}`}
                              onClick={() => setPaperSource('folder')}
                            >
                              From folder
                            </button>
                          </div>
                        </div>
                      </div>

                      {paperSource === 'all' ? (
                        <div className="choice-grid">
                          {allPapers.map((pName) => {
                            const hasMs = paperHasMs(markingSchemes, {
                              syllabus,
                              qualification,
                              subject: currentSubject,
                              paper: pName
                            });
                            return (
                              <button
                                type="button"
                                key={pName}
                                className={`choice-tile${hasMs ? ' has-ms' : ''}${
                                  currentPaper === pName ? ' selected' : ''
                                }`}
                                onClick={() => handleSelectPaper(pName)}
                              >
                                <span>{pName}</span>
                                {isAnalyze && <span className="analyze-mini-btn">Analyze</span>}
                                {!isAnalyze && hasMs && <span className="ms-ready-tag">MS</span>}
                              </button>
                            );
                          })}
                        </div>
                      ) : !matchingFolder || folderPapers.length === 0 ? (
                        <div className="empty-folder-step-box">
                          <p>
                            {!matchingFolder
                              ? `No folder created yet for ${currentSubject}`
                              : `No paper folder created inside ${matchingFolder.name} yet`}
                          </p>
                          <button
                            type="button"
                            className="primary-btn"
                            style={{ padding: '9px 16px', fontSize: '0.86rem' }}
                            onClick={() =>
                              matchingFolder
                                ? onTriggerCreateVariant(matchingFolder.id, 'sidebar')
                                : onTriggerCreateSubject('sidebar')
                            }
                          >
                            {matchingFolder
                              ? `+ Create paper in ${matchingFolder.name}`
                              : '+ Create a subject folder'}
                          </button>
                        </div>
                      ) : (
                        <div className="choice-grid">
                          {folderPapers.map((variant) => {
                            const hasMs = paperHasMs(markingSchemes, {
                              syllabus,
                              qualification,
                              subject: currentSubject,
                              paper: variant.name
                            });
                            return (
                              <button
                                type="button"
                                key={variant.id}
                                className={`choice-tile${hasMs ? ' has-ms' : ''}${
                                  currentPaper === variant.name ? ' selected' : ''
                                }`}
                                onClick={() => handleSelectPaper(variant.name, variant.id)}
                              >
                                <span>{variant.name}</span>
                                {isAnalyze && <span className="analyze-mini-btn">Analyze</span>}
                                {!isAnalyze && hasMs && <span className="ms-ready-tag">MS</span>}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : paperDone ? (
                    renderCollapsedBar(5, 'Paper', currentPaper, () => setActiveDetailStep(5))
                  ) : null}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Sub-step 2: Unified Worked Answer + Own Marking Scheme Upload Screen
  const canGrade = queuedPages.length > 0;
  const showMsUploader = !hasReadyMs || useOwnMs;
  const needsMsExtraction = showMsUploader && msQueuedPages.length > 0 && !msVerifiedForPages;
  const msSummaryText =
    msQueuedPages.length === 1
      ? msQueuedPages[0].name
      : `${msQueuedPages.length} MS pages attached (${msQueuedPages[0]?.name || 'marking scheme'})`;

  return (
    <section className="view-section active grade-flow-view" id="view-grade-flow">
      <div className="upload-flow-shell">
        <div className="flow-top-bar">
          <button
            type="button"
            className="flow-back-btn"
            onClick={() => {
              setActiveDetailStep(isCustomMode ? 'custom-paper' : 5);
              setSubStep('details');
            }}
          >
            &larr; Back
          </button>
          <div className="flow-header-text">
            <div className="flow-eyebrow">NEW PAPER</div>
            <h1 className="flow-title">Upload your paper</h1>
            <p className="flow-subtitle">
              {showMsUploader
                ? 'Upload your worked paper and marking scheme freely, then confirm.'
                : 'Check the details, then add your completed paper.'}
            </p>
          </div>
        </div>

        <div className="upload-card-shell">
          <div className="paper-summary-bar">
            <div>
              <div className="paper-summary-eyebrow">PAPER DETAILS</div>
              <div className="paper-summary-line">{summaryParts.join(' · ')}</div>
            </div>
            <button
              type="button"
              className="step-change-btn"
              onClick={() => {
                setActiveDetailStep(isCustomMode ? 'custom-folder' : 3);
                setSubStep('details');
              }}
            >
              Change
            </button>
          </div>

          {role === 'teacher' && (
            <div className="teacher-student-box visible" style={{ marginBottom: 4 }}>
              <label
                htmlFor="teacherStudentNameInput"
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: 'var(--accent)',
                  marginBottom: 6
                }}
              >
                Student Name (Required for Teacher Grading)
              </label>
              <input
                type="text"
                id="teacherStudentNameInput"
                className="form-control"
                style={{ maxWidth: 340, background: 'var(--bg-surface)' }}
                placeholder="Enter student name..."
                value={teacherStudentName}
                onChange={(e) => onChangeTeacherStudentName(e.target.value)}
              />
            </div>
          )}

          {/* Section A: Worked Answer Paper */}
          <div className="upload-section-label">
            <span>Worked answer script</span>
            {queuedPages.length > 0 && (
              <span className="upload-section-count">{queuedPages.length} page(s)</span>
            )}
          </div>

          <input
            ref={answerFileInputRef}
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

          <div className="upload-tile-grid">
            <button
              type="button"
              className={`upload-tile${queuedPages.some((p) => p.source === 'upload') ? ' has-file' : ''}`}
              onClick={() => answerFileInputRef.current?.click()}
            >
              <span className="upload-tile-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </span>
              <span className="upload-tile-title">Upload PDF or image</span>
              <span className="upload-tile-sub">Choose a file from your device</span>
            </button>

            <button
              type="button"
              className={`upload-tile${queuedPages.some((p) => p.source === 'webcam') ? ' has-file' : ''}`}
              onClick={() => {
                if (queuedPages.length >= MAX_EXAM_PAGES) {
                  onShowToast(`Submission already has ${MAX_EXAM_PAGES} pages.`);
                  return;
                }
                setAnswerScannerOpen(true);
              }}
            >
              <span className="upload-tile-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </span>
              <span className="upload-tile-title">Scan using camera</span>
              <span className="upload-tile-sub">Take a photo of your paper</span>
            </button>
          </div>

          {queuedPages.length > 0 && (
            <div className="upload-pages-strip">
              <div className="upload-pages-strip-head">
                <span>
                  Selected Pages ({queuedPages.length} / {MAX_EXAM_PAGES})
                </span>
                <button
                  type="button"
                  className="mini-icon-btn"
                  style={{ color: 'var(--danger)' }}
                  onClick={onClearQueuedPages}
                >
                  Clear all
                </button>
              </div>
              <div className="upload-mini-grid">
                {queuedPages.map((pg, idx) => (
                  <div key={pg.id} className="upload-mini-card">
                    <span className="page-order-badge">P{idx + 1}</span>
                    <button
                      type="button"
                      className="page-thumb-minus"
                      title="Remove page"
                      aria-label={`Remove page ${idx + 1}`}
                      onClick={() => onRemoveQueuedPage(pg.id)}
                    >
                      &minus;
                    </button>
                    <div className="upload-mini-thumb">
                      {pg.isImage && pg.previewUrl ? (
                        <img src={pg.previewUrl} alt={pg.name} />
                      ) : (
                        <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>📄 PDF</span>
                      )}
                    </div>
                    <div className="upload-mini-controls">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveQueuedPage(idx, -1)}
                        aria-label="Move page left"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        disabled={idx === queuedPages.length - 1}
                        onClick={() => onMoveQueuedPage(idx, 1)}
                        aria-label="Move page right"
                      >
                        →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section B: Marking Scheme (always shown directly when DB has no MS; optional toggle when DB has MS) */}
          {hasReadyMs && (
            <div className="own-ms-row">
              <button
                type="button"
                role="checkbox"
                aria-checked={useOwnMs}
                className={`own-ms-toggle${useOwnMs ? ' checked' : ''}`}
                onClick={() => setUseOwnMs((prev) => !prev)}
              >
                <span className="own-ms-circle" aria-hidden="true">
                  {useOwnMs && (
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </span>
                <span>Use my own marking scheme</span>
              </button>

              {!useOwnMs && matchedLibraryScheme && (
                <button
                  type="button"
                  className="ms-matched-pill"
                  onClick={() => onOpenMsModal('library', null)}
                >
                  ✓ MS ready: {matchedLibraryScheme.paper_code}
                </button>
              )}
            </div>
          )}

          {showMsUploader && (
            <>
              <div className="upload-section-label">
                <span>Marking scheme</span>
                <button
                  type="button"
                  className="step-change-btn"
                  style={{ fontSize: '0.78rem' }}
                  onClick={() => onOpenMsModal('library', null)}
                >
                  Browse saved MS Library ({markingSchemes.length})
                </button>
              </div>

              <input
                ref={msFileInputRef}
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length) onAddMsFiles(files);
                  e.target.value = '';
                }}
              />

              <div className="upload-tile-grid">
                <button
                  type="button"
                  className={`upload-tile${msQueuedPages.some((p) => p.source === 'upload') ? ' has-file' : ''}`}
                  onClick={() => msFileInputRef.current?.click()}
                >
                  <span className="upload-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                  </span>
                  <span className="upload-tile-title">Upload marking scheme</span>
                  <span className="upload-tile-sub">PDF or image from your device</span>
                </button>

                <button
                  type="button"
                  className={`upload-tile${msQueuedPages.some((p) => p.source === 'webcam') ? ' has-file' : ''}`}
                  onClick={() => {
                    if (msQueuedPages.length >= MAX_EXAM_PAGES) {
                      onShowToast(`Marking scheme limit is ${MAX_EXAM_PAGES} pages.`);
                      return;
                    }
                    setMsScannerOpen(true);
                  }}
                >
                  <span className="upload-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                  </span>
                  <span className="upload-tile-title">Scan marking scheme</span>
                  <span className="upload-tile-sub">Take a photo of the MS</span>
                </button>
              </div>

              {msQueuedPages.length > 0 && (
                <div className="upload-pages-strip">
                  <div className="upload-pages-strip-head">
                    <span>
                      {msVerifiedForPages ? '✓ ' : ''}
                      {msSummaryText}
                    </span>
                    <button
                      type="button"
                      className="mini-icon-btn"
                      style={{ color: 'var(--danger)' }}
                      onClick={onClearMsPages}
                    >
                      Clear MS
                    </button>
                  </div>
                  <div className="upload-mini-grid">
                    {msQueuedPages.map((pg, idx) => (
                      <div key={pg.id} className="upload-mini-card">
                        <span className="page-order-badge">P{idx + 1}</span>
                        <button
                          type="button"
                          className="page-thumb-minus"
                          title="Remove page"
                          aria-label={`Remove MS page ${idx + 1}`}
                          onClick={() => onRemoveMsPage(pg.id)}
                        >
                          &minus;
                        </button>
                        <div className="upload-mini-thumb">
                          {pg.isImage && pg.previewUrl ? (
                            <img src={pg.previewUrl} alt={pg.name} />
                          ) : (
                            <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>📄 PDF</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeMarkingScheme && msVerifiedForPages && (
                <div className="ms-attached-bar">
                  <span>
                    ✓ Verified MS ready: {activeMarkingScheme.paper_code} ({activeMarkingScheme.questions.length} Qs)
                  </span>
                  <button
                    type="button"
                    className="step-change-btn"
                    onClick={() => onOpenMsModal('verify', null)}
                  >
                    Review MS
                  </button>
                </div>
              )}
            </>
          )}

          <div className="upload-action-row">
            <button type="button" className="upload-cancel-btn" onClick={onBackToDashboard}>
              Cancel
            </button>

            {needsMsExtraction ? (
              <button
                type="button"
                className="upload-primary-btn"
                disabled={isParsingMs}
                onClick={() => onParseMsPages()}
              >
                {isParsingMs ? 'Extracting marking scheme...' : 'Extract & verify MS →'}
              </button>
            ) : (
              <button
                type="button"
                className="upload-primary-btn"
                disabled={!canGrade || isParsingMs}
                onClick={() => onStartScan()}
              >
                Grade my paper &rarr;
              </button>
            )}
          </div>
        </div>
      </div>

      <WebcamScannerModal
        isOpen={answerScannerOpen}
        existingCount={queuedPages.length}
        onClose={() => setAnswerScannerOpen(false)}
        onAddPages={onAddWebcamPages}
        onShowToast={onShowToast}
      />

      <WebcamScannerModal
        isOpen={msScannerOpen}
        existingCount={msQueuedPages.length}
        onClose={() => setMsScannerOpen(false)}
        onAddPages={onAddMsWebcamPages}
        onShowToast={onShowToast}
      />
    </section>
  );
}
