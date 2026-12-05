import test from 'node:test';
import assert from 'node:assert/strict';
import { todayStr, daysUntil, splitEvents, nextExam } from '../js/schedule.js';

test('자정 직후에도 현지 날짜', () => {
  assert.equal(todayStr(new Date(2026, 11, 6, 0, 30)), '2026-12-06');
});
test('D-day 계산', () => {
  assert.equal(daysUntil('2026-12-10', '2026-12-06'), 4);
  assert.equal(daysUntil('2026-12-06', '2026-12-06'), 0);
  assert.equal(daysUntil('2026-12-05', '2026-12-06'), -1);
  assert.equal(daysUntil('2027-01-01', '2026-12-31'), 1);
});
const ev = [
  { id: '1', type: '발표', date: '2026-12-08', title: 'a' },
  { id: '2', type: '시험', date: '2026-12-20', title: 'b' },
  { id: '3', type: '시험', date: '2026-12-01', title: 'c' },
  { id: '4', type: '시험', date: '2026-12-15', title: 'd' },
];
test('다가오는/지난 일정 분리', () => {
  const { upcoming, past } = splitEvents(ev, '2026-12-06');
  assert.deepEqual(upcoming.map(e => e.id), ['1', '4', '2']);
  assert.deepEqual(past.map(e => e.id), ['3']);
});
test('가장 가까운 시험', () => {
  assert.equal(nextExam(ev, '2026-12-06').id, '4');
  assert.equal(nextExam(ev, '2026-12-21'), null);
});
