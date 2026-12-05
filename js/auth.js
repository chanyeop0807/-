// 소셜 로그인 틀.
// 지금은 실제 계정과 연결되지 않은 데모 세션만 만든다.
// 실제 연결 시 signIn/signOut/getSession 안쪽만 Supabase 등의 SDK 호출로 바꾸면
// 화면 코드(loginDialog, 각 탭)는 그대로 쓸 수 있다.
import { load, save } from './storage.js';

const KEY = 'susi.session';

export const AUTH_MODE = 'demo'; // 'demo' → 실제 연결 후 'supabase' 등으로

export const PROVIDERS = [
  { id: 'kakao', label: '카카오로 계속하기' },
  { id: 'naver', label: '네이버로 계속하기' },
  { id: 'google', label: 'Google로 계속하기' },
];

const listeners = new Set();
const notify = () => { for (const fn of listeners) fn(getSession()); };

export function getSession() {
  const s = load(KEY, null);
  return s && typeof s === 'object' && PROVIDERS.some(p => p.id === s.provider) ? s : null;
}

export async function signIn(provider) {
  if (!PROVIDERS.some(p => p.id === provider)) throw new Error('알 수 없는 로그인 방식');
  // TODO(실제 연결): 예) await supabase.auth.signInWithOAuth({ provider })
  const session = { provider, demo: true, since: new Date().toISOString() };
  save(KEY, session);
  notify();
  return session;
}

export async function signOut() {
  // TODO(실제 연결): await supabase.auth.signOut()
  try { globalThis.localStorage?.removeItem(KEY); } catch { /* 무시 */ }
  notify();
}

export function onAuthChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
