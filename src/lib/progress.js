import { computeLinearRegression } from './regression';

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

function resolveVariantLabel(item, folders = []) {
  if (item?.variant && String(item.variant).trim()) {
    return String(item.variant).trim();
  }
  if (item?.variantId && Array.isArray(folders)) {
    for (const f of folders) {
      const hit = (f.variants || []).find((v) => v.id === item.variantId);
      if (hit?.name) return hit.name;
    }
  }
  const parts = String(item?.paperLabel || '')
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : 'General';
}

function mergeChaptersInto(targetChapters = [], incomingChapters = []) {
  const map = new Map(targetChapters.map((c) => [c.name, c.mastery]));
  incomingChapters.forEach((ch) => {
    if (!ch?.name) return;
    if (map.has(ch.name)) {
      map.set(ch.name, Math.round((map.get(ch.name) + ch.mastery) / 2));
    } else {
      map.set(ch.name, ch.mastery);
    }
  });
  return Array.from(map.entries()).map(([name, mastery]) => ({ name, mastery }));
}

export function buildLiveSubjectsData(
  baseSubjectsData = {},
  history = [],
  dbSnapshots = [],
  folders = []
) {
  const result = {};

  Object.entries(baseSubjectsData || {}).forEach(([subj, data]) => {
    result[subj] = {
      code: data.code || '',
      scores: (data.scores || []).map((s) => ({ ...s })),
      chapters: (data.chapters || []).map((c) => ({ ...c })),
      variants: [],
      byVariant: {}
    };
  });

  const ensureSubject = (subj, codeHint = '') => {
    if (!result[subj]) {
      result[subj] = {
        code: codeHint || subj.slice(0, 4).toUpperCase(),
        scores: [],
        chapters: [],
        variants: [],
        byVariant: {}
      };
    }
    return result[subj];
  };

  const recordPoint = (subj, variantName, dateLabel, pct, chapters) => {
    const target = ensureSubject(subj, variantName);
    const point = {
      date: dateLabel,
      pct: Math.max(0, Math.min(100, Math.round(Number(pct) || 0)))
    };

    target.scores.push(point);
    target.chapters = mergeChaptersInto(target.chapters, chapters);

    const vKey = String(variantName || 'General').trim() || 'General';
    if (!target.byVariant[vKey]) {
      target.variants.push(vKey);
      target.byVariant[vKey] = { scores: [], chapters: [] };
    }
    target.byVariant[vKey].scores.push(point);
    target.byVariant[vKey].chapters = mergeChaptersInto(target.byVariant[vKey].chapters, chapters);
  };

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
      const variant = String(snap.variant || 'General').trim();
      const chapters = Array.isArray(snap.chapter_mastery) ? snap.chapter_mastery : [];
      recordPoint(subj, variant, formatShortDate(snap.recorded_at), snap.percentage, chapters);
    });

  const realHistory = (Array.isArray(history) ? history : [])
    .filter((item) => item && Array.isArray(item.questions) && item.questions.length > 0)
    .slice()
    .reverse();

  realHistory.forEach((item) => {
    if (snapshotBySubmissionId.has(item.id)) return;
    const subj = String(item.subject || 'General').trim();
    const variant = resolveVariantLabel(item, folders);
    const chapters = computeChapterMastery(item.questions);
    recordPoint(
      subj,
      variant,
      formatShortDate(item.createdAt || item.completedDate),
      item.percent,
      chapters
    );
  });

  return result;
}

export function getRealSubjectVariants(subjectsData, subject) {
  const vars = subjectsData?.[subject]?.variants || [];
  return vars.length > 0 ? ['All', ...vars] : ['All'];
}

export function getRealComponentProgress(subjectsData, subject, comp) {
  const d = subjectsData?.[subject];
  if (!d) return { scores: [], chapters: [] };
  if (comp && comp !== 'All' && d.byVariant?.[comp]) {
    return d.byVariant[comp];
  }
  return { scores: d.scores || [], chapters: d.chapters || [] };
}

export function buildClassStudentsFromHistory(history = []) {
  const byStudent = new Map();

  (Array.isArray(history) ? history : [])
    .slice()
    .reverse()
    .forEach((item) => {
      if (!item) return;
      const rawName = String(item.candidateName || 'Student').trim() || 'Student';
      const key = rawName.toLowerCase();

      if (!byStudent.has(key)) {
        byStudent.set(key, {
          id: `stu-${byStudent.size + 1}`,
          name: rawName,
          totalPct: 0,
          papersCompleted: 0,
          subjects: {}
        });
      }

      const stu = byStudent.get(key);
      const pct = Math.max(0, Math.min(100, Math.round(Number(item.percent) || 0)));
      stu.papersCompleted += 1;
      stu.totalPct += pct;

      const subj = String(item.subject || 'General').trim();
      if (!stu.subjects[subj]) {
        stu.subjects[subj] = {
          scores: [],
          chapters: []
        };
      }
      stu.subjects[subj].scores.push({
        date: formatShortDate(item.createdAt || item.completedDate),
        pct
      });
      stu.subjects[subj].chapters = mergeChaptersInto(
        stu.subjects[subj].chapters,
        computeChapterMastery(item.questions || [])
      );
    });

  return Array.from(byStudent.values()).map((stu) => {
    const subjects = {};
    Object.entries(stu.subjects).forEach(([subj, data]) => {
      const reg = computeLinearRegression(data.scores);
      const sign = reg.slope >= 0 ? '+' : '';
      subjects[subj] = {
        avg: `${reg.average}%`,
        trend: `${sign}${reg.slope.toFixed(1)}%`,
        scores: data.scores,
        chapters: data.chapters
      };
    });

    const overallAvg =
      stu.papersCompleted > 0 ? Math.round(stu.totalPct / stu.papersCompleted) : 0;

    return {
      id: stu.id,
      name: stu.name,
      avg: `${overallAvg}%`,
      papersCompleted: stu.papersCompleted,
      subjects
    };
  });
}
