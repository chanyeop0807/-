import test from 'node:test';
import assert from 'node:assert/strict';
import { UNIVS, findUniv } from '../js/univData.js';
import { checkMinimum, describeRule } from '../js/admission.js';

test('대학 이름 찾기', () => {
  assert.equal(findUniv('연세대')?.name, '연세대학교');
  assert.equal(findUniv(' 연세 대학교 ')?.name, '연세대학교');
  assert.equal(findUniv('고대')?.name, '고려대학교');
  assert.equal(findUniv('홍익대(서울)')?.name, '홍익대학교');
  assert.equal(findUniv('한국외국')?.name, '한국외국어대학교');
  assert.equal(findUniv('가나대'), null);
  assert.equal(findUniv('연'), null);
});

test('데이터 형식이 판정 함수와 맞는다', () => {
  for (const u of UNIVS) for (const it of u.items) for (const l of it.lines) {
    assert.ok(['학생부교과', '학생부종합', '논술'].includes(it.type), `${u.name} ${it.name}`);
    assert.ok(l.who && l.text);
    if (!l.rule) continue;
    const r = checkMinimum(l.rule, { kor: 1, math: 1, eng: 1, inq1: 1, inq2: 1, hist: 1 });
    assert.equal(r.status, 'pass', `${u.name} ${it.name} ${l.who}`);
    assert.ok(describeRule(l.rule).length > 5);
  }
});
