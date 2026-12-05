// localStorage 래퍼 — 어떤 실패에도 예외를 밖으로 던지지 않는다.

export const KEYS = ['susi.grades', 'susi.counts', 'susi.events', 'susi.records', 'susi.apps', 'susi.mock'];
const ARRAY_KEYS = ['susi.events', 'susi.records', 'susi.apps'];

const defaultStore = () => {
  try { return globalThis.localStorage; } catch { return undefined; }
};

export function load(key, fallback, store = defaultStore()) {
  try {
    const raw = store.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    const value = JSON.parse(raw);
    return value === null || value === undefined ? fallback : value;
  } catch {
    return fallback;
  }
}

export function save(key, value, store = defaultStore()) {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function exportAll(store = defaultStore()) {
  const data = {};
  for (const k of KEYS) data[k] = load(k, null, store);
  return JSON.stringify({ version: 1, data }, null, 2);
}

const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);

export function importAll(json, store = defaultStore()) {
  let parsed;
  try { parsed = JSON.parse(json); } catch { return { ok: false, error: 'JSON 형식이 아닙니다' }; }
  if (!isPlainObject(parsed) || parsed.version !== 1 || !isPlainObject(parsed.data)) {
    return { ok: false, error: '수시 도우미 백업 파일이 아닙니다' };
  }
  const entries = KEYS.filter(k => parsed.data[k] !== undefined && parsed.data[k] !== null)
    .map(k => [k, parsed.data[k]]);
  // events/records/apps는 배열, 나머지는 객체여야 함 — 하나라도 틀리면 아무것도 쓰지 않는다.
  for (const [k, v] of entries) {
    const okShape = ARRAY_KEYS.includes(k) ? Array.isArray(v) : isPlainObject(v);
    if (!okShape) return { ok: false, error: `${k} 형식이 올바르지 않습니다` };
  }
  if (entries.length === 0) return { ok: false, error: '백업에 데이터가 없습니다' };
  for (const [k, v] of entries) {
    if (!save(k, v, store)) return { ok: false, error: '저장 공간에 쓸 수 없습니다' };
  }
  return { ok: true };
}

export function uid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
