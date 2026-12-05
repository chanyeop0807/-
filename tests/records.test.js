import test from 'node:test';
import assert from 'node:assert/strict';
import { AI_PROMPT, filterRecords, buildAiPrompt } from '../js/records.js';

const rs = [
  { id: '1', category: '탐구', date: '2026-05-01', title: '미세먼지 측정', content: '센서로 측정', subject: '과학' },
  { id: '2', category: '독서', date: '2026-07-10', title: '이기적 유전자', content: '진화 관점' },
];
test('분류·검색 필터', () => {
  assert.deepEqual(filterRecords(rs, { category: '전체', query: '' }).map(r => r.id), ['2', '1']);
  assert.deepEqual(filterRecords(rs, { category: '탐구', query: '' }).map(r => r.id), ['1']);
  assert.deepEqual(filterRecords(rs, { category: '전체', query: '센서' }).map(r => r.id), ['1']);
});
test('AI 요청문 생성', () => {
  assert.equal(buildAiPrompt(rs),
    AI_PROMPT + '\n\n' +
    '[탐구] 2026-05-01 - 미세먼지 측정 (과학): 센서로 측정\n' +
    '[독서] 2026-07-10 - 이기적 유전자: 진화 관점');
  assert.equal(buildAiPrompt([]), null);
});
