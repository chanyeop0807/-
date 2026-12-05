// 일정·D-day 로직. 날짜는 'YYYY-MM-DD' 문자열(현지 날짜)로만 다룬다.

export const EVENT_TYPES = ['시험', '수행평가', '발표', '탐구', '학교활동', '입시'];

const pad = n => String(n).padStart(2, '0');

export function todayStr(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const toUTC = s => {
  const [y, m, d] = String(s).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export function daysUntil(date, today) {
  return Math.round((toUTC(date) - toUTC(today)) / 86400000);
}

export function splitEvents(events, today) {
  const upcoming = [];
  const past = [];
  for (const e of events || []) (e.date >= today ? upcoming : past).push(e);
  upcoming.sort((a, b) => a.date.localeCompare(b.date));
  past.sort((a, b) => b.date.localeCompare(a.date));
  return { upcoming, past };
}

export function nextExam(events, today) {
  let best = null;
  for (const e of events || []) {
    if (e.type !== '시험' || e.date < today) continue;
    if (!best || e.date < best.date) best = e;
  }
  return best;
}

export function ddayLabel(n) {
  if (n === 0) return 'D-DAY';
  return n > 0 ? `D-${n}` : `D+${-n}`;
}
