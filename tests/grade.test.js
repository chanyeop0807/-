import test from 'node:test';
import assert from 'node:assert/strict';
import { calcGradeCounts, calcAverage, requiredFinal, percentToGrade } from '../js/grade.js';

test('5등급제 100명 분포', () => {
  assert.deepEqual(calcGradeCounts(100, 5).map(g => g.count), [10, 24, 32, 24, 10]);
  assert.deepEqual(calcGradeCounts(100, 5)[1], { grade: 2, count: 24, from: 11, to: 34 });
});
test('9등급제 100명 분포', () => {
  assert.deepEqual(calcGradeCounts(100, 9).map(g => g.count), [4, 7, 12, 17, 20, 17, 12, 7, 4]);
});
test('소인원 1등급 경계', () => {
  assert.equal(calcGradeCounts(4, 5)[0].count, 0);
  assert.equal(calcGradeCounts(4, 5)[0].from, null);
  assert.equal(calcGradeCounts(5, 5)[0].count, 1);
  assert.equal(calcGradeCounts(12, 9)[0].count, 0);
  assert.equal(calcGradeCounts(13, 9)[0].count, 1);
});
test('인원 합계는 항상 수강인원', () => {
  for (let n = 1; n <= 300; n++)
    for (const s of [5, 9])
      assert.equal(calcGradeCounts(n, s).reduce((a, g) => a + g.count, 0), n);
});
test('잘못된 수강인원은 RangeError', () => {
  for (const bad of [0, -3, 2.5, NaN]) assert.throws(() => calcGradeCounts(bad, 5), RangeError);
});
test('평균 등급', () => {
  assert.equal(calcAverage([{ credits: 4, grade: 1 }, { credits: 2, grade: 3 }]).toFixed(2), '1.67');
  assert.equal(calcAverage([{ credits: 0, grade: 2 }]), null);
  assert.equal(calcAverage([]), null);
});
test('필요한 기말 점수', () => {
  const w = { mid: 30, final: 40, perf: 30 };
  assert.deepEqual(requiredFinal({ weights: w, mid: 80, perf: 90, target: 85 }), { status: 'ok', score: 85 });
  assert.equal(requiredFinal({ weights: w, mid: 50, perf: 50, target: 99 }).status, 'impossible');
  assert.deepEqual(requiredFinal({ weights: w, mid: 100, perf: 100, target: 50 }), { status: 'already', score: 0 });
  assert.equal(requiredFinal({ weights: { mid: 30, final: 30, perf: 30 }, mid: 80, perf: 80, target: 80 }).status, 'invalid');
});
test('상위 % → 등급 환산', () => {
  assert.equal(percentToGrade(10, 5), 1);
  assert.equal(percentToGrade(10.1, 5), 2);
  assert.equal(percentToGrade(34, 5), 2);
  assert.equal(percentToGrade(90.5, 5), 5);
  assert.equal(percentToGrade(100, 5), 5);
  assert.equal(percentToGrade(4, 9), 1);
  assert.equal(percentToGrade(11, 9), 2);
  assert.equal(percentToGrade(23.5, 9), 4);
  assert.equal(percentToGrade(96.01, 9), 9);
  for (const bad of [0, -1, 101, NaN, '']) assert.equal(percentToGrade(bad, 5), null);
});
