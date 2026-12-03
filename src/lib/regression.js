export function computeLinearRegression(points) {
  const n = points?.length || 0;
  if (n === 0) {
    return {
      slope: 0,
      intercept: 0,
      latest: 0,
      average: 0,
      projectedNext: 0
    };
  }
  if (n === 1) {
    const only = points[0].pct;
    return {
      slope: 0,
      intercept: only,
      latest: only,
      average: Math.round(only),
      projectedNext: Math.min(100, Math.round(only))
    };
  }

  const sumX = points.reduce((acc, _, i) => acc + i, 0);
  const sumY = points.reduce((acc, p) => acc + p.pct, 0);
  const sumXY = points.reduce((acc, p, i) => acc + i * p.pct, 0);
  const sumXX = points.reduce((acc, _, i) => acc + i * i, 0);
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  return {
    slope,
    intercept,
    latest: points[n - 1].pct,
    average: Math.round(sumY / n),
    projectedNext: Math.max(0, Math.min(100, Math.round(intercept + slope * n)))
  };
}

export function calculateGrade(percent) {
  if (percent >= 80) return 'A';
  if (percent >= 70) return 'B';
  if (percent >= 60) return 'C';
  if (percent >= 50) return 'D';
  return 'E';
}

export function summarizeQuestions(questions = []) {
  const awarded = questions.reduce((acc, q) => acc + (q.aw || 0), 0);
  const available = questions.reduce((acc, q) => acc + (q.av || 0), 0);
  const percent = available > 0 ? Math.round((awarded / available) * 100) : 0;
  const flaggedCount = questions.filter((q) => Boolean(q.needs_review)).length;
  const correctCount = questions.filter((q) => q.aw === q.av).length;
  const incorrectCount = questions.filter((q) => q.aw !== q.av).length;

  return {
    awarded,
    available,
    percent,
    grade: calculateGrade(percent),
    correctCount,
    incorrectCount,
    flaggedCount
  };
}
