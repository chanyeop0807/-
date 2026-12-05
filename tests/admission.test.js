import test from 'node:test';
import assert from 'node:assert/strict';
import { checkMinimum, describeRule, tamguValue, syncAppEvents, removeAppEvents } from '../js/admission.js';

// 국2 수3 영1 탐 2·4 한국사 3
const mock = { kor: 2, math: 3, eng: 1, inq1: 2, inq2: 4, hist: 3 };
const rule = (over = {}) => ({
  areas: ['국어', '수학', '영어', '탐구'], count: 2, mode: 'sum', limit: 5,
  tamgu: 'best1', required: '', history: null, ...over,
});

test('최저 없음', () => {
  assert.equal(checkMinimum(null, mock).status, 'none');
});
test('2개 합 5: 가장 유리한 조합으로 충족', () => {
  const r = checkMinimum(rule(), mock);
  assert.equal(r.status, 'pass');
  assert.equal(r.total, 3); // 영1 + 국2 (또는 탐2)
  assert.equal(r.margin, 2);
});
test('필수 포함 영역', () => {
  const r = checkMinimum(rule({ required: '수학' }), mock);
  assert.equal(r.total, 4); // 수3 + 영1
  assert.ok(r.chosen.some(x => x.area === '수학'));
});
test('각 N등급 이내', () => {
  assert.equal(checkMinimum(rule({ count: 3, mode: 'each', limit: 2 }), mock).status, 'pass'); // 1,2,2
  const r = checkMinimum(rule({ count: 4, mode: 'each', limit: 2 }), mock); // 1,2,2,3
  assert.equal(r.status, 'fail');
  assert.equal(r.margin, -1);
});
test('미충족과 부족분', () => {
  const r = checkMinimum(rule({ count: 3, limit: 4 }), mock); // 1+2+2 = 5
  assert.equal(r.status, 'fail');
  assert.equal(r.margin, -1);
});
test('탐구 반영 방식', () => {
  assert.equal(tamguValue({ inq1: 2, inq2: 3 }, 'best1'), 2);
  assert.equal(tamguValue({ inq1: 2, inq2: 3 }, 'avg-floor'), 2);
  assert.equal(tamguValue({ inq1: 2, inq2: 3 }, 'avg'), 2.5);
  assert.equal(tamguValue({ inq1: 2 }, 'avg'), null);
  assert.equal(tamguValue({ inq1: '', inq2: 4 }, 'best1'), 4);
});
test('입력이 덜 됐을 때', () => {
  const partial = { kor: 4, math: '', eng: '', inq1: 4, inq2: '' };
  // 있는 것만으로 미충족이면 아직 확정 아님
  assert.equal(checkMinimum(rule(), partial).status, 'incomplete');
  // 있는 것만으로 이미 충족이면 충족
  assert.equal(checkMinimum(rule(), { kor: 1, inq1: 2 }).status, 'pass');
  // 필수 영역이 비어 있으면 판정 불가
  assert.equal(checkMinimum(rule({ required: '수학' }), { kor: 1, eng: 1 }).status, 'incomplete');
});
test('한국사 기준', () => {
  assert.equal(checkMinimum(rule({ history: 4 }), mock).status, 'pass');
  const r = checkMinimum(rule({ history: 2 }), mock);
  assert.equal(r.status, 'fail');
  assert.equal(r.historyFail, true);
  assert.equal(checkMinimum(rule({ history: 4 }), { ...mock, hist: '' }).status, 'incomplete');
});
test('최저 문구', () => {
  assert.equal(describeRule(rule()), '국·수·영·탐(1) 중 2개 합 5 이내');
  assert.equal(describeRule(rule({ areas: ['국어', '수학', '탐구'], tamgu: 'avg-floor', count: 3, mode: 'each', limit: 3, required: '수학', history: 4 })),
    '국·수·탐(2평균, 버림) 중 3개 각 3등급 이내, 수학 포함, 한국사 4등급 이내');
  assert.equal(describeRule(null), '수능 최저 없음');
});
const R = (over = {}) => ({ areas: ['국어', '수학', '탐구'], tamgu: 'both', count: 2, mode: 'sum', limit: 4,
  required: [], requiredAny: [], english: null, history: null, ...over });
test('통합사회·통합과학 각각 반영', () => {
  // 국3 수4 영1 통사1 통과2 → 국·수·통사·통과 중 2개 합 = 1+2
  const m = { kor: 3, math: 4, eng: 1, inq1: 1, inq2: 2, hist: 3 };
  const r = checkMinimum(R(), m);
  assert.equal(r.status, 'pass');
  assert.deepEqual(r.chosen.map(x => x.area), ['통합사회', '통합과학']);
  assert.equal(r.total, 3);
});
test('중 1개 포함(requiredAny)', () => {
  const m = { kor: 3, math: 4, eng: 1, inq1: 1, inq2: 2, hist: 3 };
  const r = checkMinimum(R({ requiredAny: ['국어', '수학'] }), m); // 국3 + 통사1 = 4
  assert.equal(r.status, 'pass');
  assert.equal(r.total, 4);
  assert.ok(r.chosen.some(x => x.area === '국어'));
  assert.equal(checkMinimum(R({ requiredAny: ['국어', '수학'], limit: 3 }), m).status, 'fail');
});
test('필수 여러 개 + 영어 별도 기준', () => {
  const m = { kor: 2, math: 2, eng: 4, inq1: 1, inq2: 3, hist: 3 };
  const rule = R({ count: 3, limit: 6, required: ['국어', '수학'], english: 3, history: 4 });
  const r = checkMinimum(rule, m); // 국2+수2+통사1 = 5, 영어 4 > 3
  assert.equal(r.status, 'fail');
  assert.equal(r.englishFail, true);
  assert.equal(r.margin, 1);
  assert.equal(checkMinimum(rule, { ...m, eng: 3 }).status, 'pass');
  assert.equal(checkMinimum(rule, { ...m, eng: '' }).status, 'incomplete');
  assert.equal(describeRule(rule), '국·수·통사·통과 중 3개 합 6 이내, 국어·수학 포함, 영어 3등급 이내, 한국사 4등급 이내');
});
test('한국사를 영역 하나로 셈', () => {
  const m = { kor: 4, math: 4, eng: 3, inq1: 2, inq2: 5, hist: 1 };
  const rule = { areas: ['한국사', '국어', '수학', '영어', '탐구'], tamgu: 'best1', count: 3, mode: 'sum', limit: 8 };
  const r = checkMinimum(rule, m); // 한1 + 탐2 + 영3 = 6
  assert.equal(r.status, 'pass');
  assert.equal(r.total, 6);
  assert.equal(describeRule(rule), '한국사·국·수·영·탐(1) 중 3개 합 8 이내');
});
test('지원 대학 날짜 → 일정 연동', () => {
  const app = { id: 'a1', univ: '가나대', major: '화학과', type: '학생부종합',
    dates: [{ kind: '면접', date: '2026-11-21' }, { kind: '합격 발표', date: 'bad' }] };
  const before = [{ id: 'x', type: '시험', date: '2026-12-01', title: '기말' },
    { id: 'a1:0', type: '입시', date: '2026-10-01', title: '옛 일정', appId: 'a1' }];
  const after = syncAppEvents(before, app);
  assert.deepEqual(after.map(e => e.id), ['x', 'a1:0']);
  assert.equal(after[1].title, '가나대 면접');
  assert.equal(after[1].date, '2026-11-21');
  assert.deepEqual(removeAppEvents(after, 'a1').map(e => e.id), ['x']);
});
