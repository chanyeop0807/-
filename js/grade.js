// 성적 계산 로직 (순수 함수)

export const RATIOS = {
  5: [0.10, 0.34, 0.66, 0.90, 1],
  9: [0.04, 0.11, 0.23, 0.40, 0.60, 0.77, 0.89, 0.96, 1],
};

export function calcGradeCounts(total, system) {
  if (!Number.isInteger(total) || total < 1) {
    throw new RangeError('수강인원은 1 이상의 정수여야 합니다');
  }
  const ratios = RATIOS[system];
  if (!ratios) throw new RangeError('등급제는 5 또는 9여야 합니다');

  let prev = 0;
  return ratios.map((r, i) => {
    const cum = i === ratios.length - 1 ? total : Math.round(total * r);
    const count = cum - prev;
    const row = {
      grade: i + 1,
      count,
      from: count > 0 ? prev + 1 : null,
      to: count > 0 ? cum : null,
    };
    prev = cum;
    return row;
  });
}

export function calcAverage(rows) {
  let sum = 0;
  let credits = 0;
  for (const r of rows || []) {
    const c = Number(r.credits);
    const g = Number(r.grade);
    if (!(c > 0) || !Number.isFinite(g) || g < 1) continue;
    sum += c * g;
    credits += c;
  }
  return credits > 0 ? sum / credits : null;
}

export function requiredFinal({ weights, mid, perf, target }) {
  const w = weights || {};
  const nums = [w.mid, w.final, w.perf, mid, perf, target].map(Number);
  if (nums.some(n => !Number.isFinite(n))) return { status: 'invalid', score: null };
  const [wm, wf, wp, m, p, t] = nums;
  if (wm + wf + wp !== 100 || wf <= 0 || wm < 0 || wp < 0) {
    return { status: 'invalid', score: null };
  }
  const raw = ((t - (m * wm) / 100 - (p * wp) / 100) * 100) / wf;
  const score = Math.round(raw * 100) / 100;
  if (score > 100) return { status: 'impossible', score };
  if (score <= 0) return { status: 'already', score: 0 };
  return { status: 'ok', score };
}

// 석차 백분율(상위 %) → 등급. 누적비율 이하이면 그 등급 (상위 10%는 5등급제 1등급).
export function percentToGrade(pct, system) {
  const ratios = RATIOS[system];
  const p = Number(pct);
  if (!ratios || !Number.isFinite(p) || p <= 0 || p > 100) return null;
  const i = ratios.findIndex(r => p <= Math.round(r * 10000) / 100);
  return i + 1;
}
