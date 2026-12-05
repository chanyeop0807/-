import * as gradesTab from './ui/gradesTab.js';
import * as countsTab from './ui/countsTab.js';
import * as appsTab from './ui/appsTab.js';
import * as scheduleTab from './ui/scheduleTab.js';
import * as recordsTab from './ui/recordsTab.js';
import { getSession, signOut, onAuthChange } from './auth.js';
import { requireLogin, confirmDialog } from './ui/dialogs.js';

const TABS = [
  { id: 'grades', label: '내신 계산', mod: gradesTab },
  { id: 'counts', label: '등급 인원', mod: countsTab },
  { id: 'apps', label: '지원 대학', mod: appsTab },
  { id: 'schedule', label: '일정·D-day', mod: scheduleTab },
  { id: 'records', label: '기록장', mod: recordsTab },
];

const nav = document.getElementById('tabs');
const panel = document.getElementById('panel');

function show(id, focusTab = false) {
  const tab = TABS.find(t => t.id === id) || TABS[0];
  for (const btn of nav.querySelectorAll('[role="tab"]')) {
    const on = btn.dataset.id === tab.id;
    btn.setAttribute('aria-selected', String(on));
    btn.tabIndex = on ? 0 : -1;
    if (on && focusTab) btn.focus();
  }
  panel.setAttribute('aria-labelledby', `tab-${tab.id}`);
  panel.replaceChildren();
  try {
    tab.mod.render(panel);
  } catch (err) {
    console.error(err);
    const p = document.createElement('p');
    p.className = 'warn-box';
    p.textContent = '화면을 그리는 중 문제가 생겼어요. 새로고침해 보세요.';
    panel.append(p);
  }
  const ad = document.createElement('div');
  ad.className = 'ad-slot';
  panel.append(ad);
  window.scrollTo(0, 0);
}

TABS.forEach((t, i) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('role', 'tab');
  btn.id = `tab-${t.id}`;
  btn.dataset.id = t.id;
  btn.setAttribute('aria-controls', 'panel');
  btn.textContent = t.label;
  btn.addEventListener('click', () => show(t.id));
  btn.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    show(TABS[(i + d + TABS.length) % TABS.length].id, true);
  });
  nav.append(btn);
});

// 오른쪽 위: 로그아웃 상태면 '로그인', 로그인 상태면 '로그아웃'
const authBtn = document.getElementById('auth-btn');
const syncAuth = () => {
  const loggedIn = Boolean(getSession());
  authBtn.textContent = loggedIn ? '로그아웃' : '로그인';
  authBtn.classList.toggle('is-in', loggedIn);
};
authBtn.addEventListener('click', async () => {
  if (getSession()) {
    if (await confirmDialog('로그아웃할까요?', { ok: '로그아웃', danger: false })) await signOut();
  } else {
    await requireLogin('로그인하면 지원 대학, 일정, 기록을 저장할 수 있어요.', { keepNote: false });
  }
});
onAuthChange(syncAuth);
syncAuth();

show('grades');
