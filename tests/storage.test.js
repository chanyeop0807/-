import test from 'node:test';
import assert from 'node:assert/strict';
import { load, save, exportAll, importAll } from '../js/storage.js';

const fake = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
};

test('저장 후 불러오기', () => {
  const s = fake();
  assert.equal(save('susi.events', [{ id: 'a' }], s), true);
  assert.deepEqual(load('susi.events', [], s), [{ id: 'a' }]);
});
test('깨진 JSON이면 기본값', () => {
  assert.deepEqual(load('susi.events', [], fake({ 'susi.events': '{broken' })), []);
});
test('store 접근 예외여도 기본값', () => {
  const s = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.deepEqual(load('susi.records', [], s), []);
  assert.equal(save('susi.records', [], s), false);
});
test('내보내기 → 불러오기 왕복', () => {
  const a = fake(); save('susi.records', [{ id: 'r1' }], a);
  const b = fake();
  assert.deepEqual(importAll(exportAll(a), b), { ok: true });
  assert.deepEqual(load('susi.records', [], b), [{ id: 'r1' }]);
});
test('잘못된 백업 파일이면 기존 데이터 유지', () => {
  const s = fake(); save('susi.records', [{ id: 'keep' }], s);
  for (const bad of ['not json', '{"version":2,"data":{}}', '{"data":[]}'])
    assert.equal(importAll(bad, s).ok, false);
  assert.deepEqual(load('susi.records', [], s), [{ id: 'keep' }]);
});
