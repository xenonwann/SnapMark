const SEED_HISTORY_IDS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

export function computeChapterMastery(questions = []) {
  const byTopic = new Map();

  (Array.isArray(questions) ? questions : []).forEach((q) => {
    const topic = String(q?.topic || 'General').trim() || 'General';
    const prev = byTopic.get(topic) || { awarded: 0, available: 0 };
    prev.awarded += Math.max(0, Number(q?.aw) || 0);
    prev.available += Math.max(0, Number(q?.av) || 0);
    byTopic.set(topic, prev);
  });

  return Array.from(byTopic.entries()).map(([name, stats]) => ({
    name,
    mastery:
      stats.available > 0
        ? Math.max(0, Math.min(100, Math.round((stats.awarded / stats.available) * 100)))
        : 0
  }));
}

export function formatShortDate(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
}

export function buildLiveSubjectsData(baseSubjectsData, history = [], dbSnapshots = []) {
  const result = {};

  Object.entries(baseSubjectsData || {}).forEach(([subj, data]) => {
    result[subj] = {
      code: data.code || '',
      scores: (data.scores || []).map((s) => ({ ...s })),
      chapters: (data.chapters || []).map((c) => ({ ...c }))
    };
  });

  const ensureSubject = (subj, codeHint = '') => {
    if (!result[subj]) {
      result[subj] = {
        code: codeHint || subj.slice(0, 4).toUpperCase(),
        scores: [],
        chapters: []
      };
    }
    return result[subj];
  };

  const mergeChapters = (target, incomingChapters = []) => {
    const map = new Map(target.chapters.map((c) => [c.name, c.mastery]));
    incomingChapters.forEach((ch) => {
      if (!ch?.name) return;
      if (map.has(ch.name)) {
        map.set(ch.name, Math.round((map.get(ch.name) + ch.mastery) / 2));
      } else {
        map.set(ch.name, ch.mastery);
      }
    });
    target.chapters = Array.from(map.entries()).map(([name, mastery]) => ({ name, mastery }));
  };

  const realHistory = (Array.isArray(history) ? history : [])
    .filter(
      (item) =>
        item &&
        !SEED_HISTORY_IDS.has(item.id) &&
        Array.isArray(item.questions) &&
        item.questions.length > 0
    )
    .slice()
    .reverse();

  const snapshotBySubmissionId = new Set(
    (Array.isArray(dbSnapshots) ? dbSnapshots : [])
      .map((s) => s.submission_id)
      .filter(Boolean)
  );

  (Array.isArray(dbSnapshots) ? dbSnapshots : [])
    .slice()
    .sort((a, b) => new Date(a.recorded_at || 0) - new Date(b.recorded_at || 0))
    .forEach((snap) => {
      const subj = String(snap.subject || 'General').trim();
      const target = ensureSubject(subj);
      target.scores.push({
        date: formatShortDate(snap.recorded_at),
        pct: Math.max(0, Math.min(100, Math.round(Number(snap.percentage) || 0)))
      });
      if (Array.isArray(snap.chapter_mastery)) {
        mergeChapters(target, snap.chapter_mastery);
      }
    });

  realHistory.forEach((item) => {
    if (snapshotBySubmissionId.has(item.id)) return;
    const subj = String(item.subject || 'General').trim();
    const target = ensureSubject(subj, item.paperLabel);
    target.scores.push({
      date: formatShortDate(item.createdAt || item.completedDate),
      pct: Math.max(0, Math.min(100, Math.round(Number(item.percent) || 0)))
    });
    mergeChapters(target, computeChapterMastery(item.questions));
  });

  return result;
}
