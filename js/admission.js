// 지원 대학 · 수능 최저 판정 로직 (순수 함수)

export const APP_TYPES = ['학생부교과', '학생부종합', '논술', '실기/실적', '기타'];
export const DATE_KINDS = ['원서 접수', '서류 제출', '면접', '논술', '실기', '합격 발표', '기타'];
export const AREAS = ['국어', '수학', '영어', '탐구', '한국사'];
export const MAX_APPS = 6;

export const TAMGU_MODES = {
  best1: '탐구 상위 1과목',
  both: '통합사회·통합과학 각각',
  'avg-floor': '탐구 2과목 평균 (소수점 버림)',
  avg: '탐구 2과목 평균',
};

// 수능 등급 객체의 키 (2028 수능 탐구 = 통합사회 + 통합과학)
export const MOCK_FIELDS = [
  { key: 'kor', label: '국어' },
  { key: 'math', label: '수학' },
  { key: 'eng', label: '영어' },
  { key: 'inq1', label: '통합사회' },
  { key: 'inq2', label: '통합과학' },
  { key: 'hist', label: '한국사' },
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const grade = v => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 9 ? n : null;
};

export function tamguValue(mock, mode) {
  const t = [grade(mock?.inq1), grade(mock?.inq2)].filter(x => x !== null);
  if (mode === 'best1') return t.length ? Math.min(...t) : null;
  if (t.length < 2) return null;
  const avg = (t[0] + t[1]) / 2;
  return mode === 'avg-floor' ? Math.floor(avg) : avg;
}

function areaValues(mock, tamguMode) {
  const v = {
    한국사: grade(mock?.hist),
    국어: grade(mock?.kor),
    수학: grade(mock?.math),
    영어: grade(mock?.eng),
  };
  if (tamguMode === 'both') {
    v.통합사회 = grade(mock?.inq1);
    v.통합과학 = grade(mock?.inq2);
  } else {
    v.탐구 = tamguValue(mock, tamguMode);
  }
  return v;
}

const POOL_ORDER = ['한국사', '국어', '수학', '영어', '탐구'];
const asList = v => (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean);

// 'both'면 탐구 한 칸이 통합사회·통합과학 두 칸이 된다
function expand(areas, tamgu) {
  return POOL_ORDER.filter(a => (areas || []).includes(a))
    .flatMap(a => (a === '탐구' && tamgu === 'both' ? ['통합사회', '통합과학'] : [a]));
}
const covers = (combo, area) => combo.some(x => x.area === area
  || (area === '탐구' && (x.area === '통합사회' || x.area === '통합과학')));

function combinations(list, n, start = 0, acc = [], out = []) {
  if (acc.length === n) { out.push(acc.slice()); return out; }
  for (let i = start; i < list.length; i++) {
    acc.push(list[i]); combinations(list, n, i + 1, acc, out); acc.pop();
  }
  return out;
}

/**
 * rule: { areas: string[], count, mode: 'sum'|'each', limit,
 *         tamgu: 'best1'|'both'|'avg-floor'|'avg',
 *         required: string[] (예전 저장분은 문자열), requiredAny: string[],
 *         english: number|null, history: number|null } | null
 * 반환: { status: 'none'|'pass'|'fail'|'incomplete', chosen, total, margin, missing,
 *         englishFail, historyFail }
 *  - chosen: 판정에 쓴 가장 유리한 조합 [{area, grade}]
 *  - margin: 'sum'이면 limit − 합, 'each'면 limit − 가장 나쁜 등급 (음수면 부족)
 */
export function checkMinimum(rule, mock) {
  if (!rule) return { status: 'none' };
  const vals = areaValues(mock, rule.tamgu);
  const pool = expand(rule.areas, rule.tamgu);
  const n = Number(rule.count);
  const limit = Number(rule.limit);
  const required = asList(rule.required);
  const requiredAny = asList(rule.requiredAny);
  const missing = pool.filter(a => vals[a] === null);
  if (!(n >= 1)) return { status: 'incomplete', missing };

  const avail = pool.filter(a => vals[a] !== null).map(area => ({ area, grade: vals[area] }));
  const ok = c => required.every(r => covers(c, r)) && (!requiredAny.length || requiredAny.some(r => covers(c, r)));
  const score = c => {
    const total = c.reduce((s, x) => s + x.grade, 0);
    const worst = Math.max(...c.map(x => x.grade));
    return { total, worst, margin: rule.mode === 'each' ? limit - worst : limit - total };
  };
  let best = null;
  for (const c of combinations(avail, n)) {
    if (!ok(c)) continue;
    const s = score(c);
    if (!best || s.margin > best.margin || (s.margin === best.margin && s.total < best.total)) best = { c, ...s };
  }
  if (!best) return { status: 'incomplete', missing: missing.length ? missing : required };

  const chosen = best.c.slice().sort((a, b) => a.grade - b.grade);
  const { total, margin } = best;
  const extraMissing = [];
  let englishFail = false;
  let historyFail = false;
  if (rule.english) {
    const eg = grade(mock?.eng);
    if (eg === null) extraMissing.push('영어');
    else if (eg > Number(rule.english)) englishFail = true;
  }
  if (rule.history) {
    const hg = grade(mock?.hist);
    if (hg === null) extraMissing.push('한국사');
    else if (hg > Number(rule.history)) historyFail = true;
  }
  const res = { chosen, total, margin, missing, englishFail, historyFail };
  if (englishFail || historyFail) return { ...res, status: 'fail' };
  if (extraMissing.length) return { ...res, status: 'incomplete', missing: [...new Set([...extraMissing, ...missing])] };
  // 아직 입력 안 한 영역이 있으면, 미충족은 '확정'이 아니다
  if (margin < 0) return { ...res, status: missing.length ? 'incomplete' : 'fail' };
  return { ...res, status: 'pass' };
}

const SHORT = { 한국사: '한국사', 국어: '국', 수학: '수', 영어: '영' };
const tamguShort = mode => (mode === 'best1' ? '탐(1)' : mode === 'both' ? '통사·통과'
  : mode === 'avg-floor' ? '탐(2평균, 버림)' : '탐(2평균)');

export function describeRule(rule) {
  if (!rule) return '수능 최저 없음';
  const names = POOL_ORDER.filter(a => (rule.areas || []).includes(a))
    .map(a => (a === '탐구' ? tamguShort(rule.tamgu) : SHORT[a]));
  const core = rule.mode === 'each'
    ? `${rule.count}개 각 ${rule.limit}등급 이내`
    : `${rule.count}개 합 ${rule.limit} 이내`;
  let text = `${names.join('·')} 중 ${core}`;
  const req = asList(rule.required);
  const any = asList(rule.requiredAny);
  if (req.length) text += `, ${req.join('·')} 포함`;
  if (any.length) text += `, ${any.join('·')} 중 1개 포함`;
  if (rule.english) text += `, 영어 ${rule.english}등급 이내`;
  if (rule.history) text += `, 한국사 ${rule.history}등급 이내`;
  return text;
}

// 지원 대학의 날짜들을 일정 목록에 반영한다. 이 대학에 묶인 기존 일정은 모두 교체.
export function syncAppEvents(events, app) {
  const others = (events || []).filter(e => e.appId !== app.id);
  const linked = (app.dates || [])
    .filter(d => d && DATE_RE.test(d.date))
    .map((d, i) => ({
      id: `${app.id}:${i}`,
      type: '입시',
      date: d.date,
      title: `${app.univ} ${d.kind}`,
      memo: [app.major, app.type].filter(Boolean).join(' / '),
      appId: app.id,
    }));
  return [...others, ...linked];
}

export function removeAppEvents(events, appId) {
  return (events || []).filter(e => e.appId !== appId);
}
