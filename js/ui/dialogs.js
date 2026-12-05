// 페이지 안에서 그리는 대화상자.
// 브라우저 기본 confirm()은 앱 내장 브라우저·인앱 웹뷰(카카오톡 등)에서 막히거나
// 자동으로 '취소'되는 경우가 있어서 쓰지 않는다.
import { h } from './dom.js';
import { PROVIDERS, AUTH_MODE, getSession, signIn } from '../auth.js';

function openDialog(build) {
  return new Promise(resolve => {
    const prevFocus = document.activeElement;
    const dlg = h('dialog', { class: 'dlg' });
    let result = false;
    const close = value => { result = value; dlg.close(); };
    dlg.addEventListener('close', () => {
      dlg.remove();
      prevFocus?.focus?.({ preventScroll: true });
      resolve(result);
    });
    // 바깥(배경) 클릭 시 닫기
    dlg.addEventListener('click', e => { if (e.target === dlg) close(false); });
    dlg.append(build(close));
    document.body.append(dlg);
    dlg.showModal();
  });
}

export function confirmDialog(message, { ok = '삭제', danger = true } = {}) {
  return openDialog(close => h('div', { class: 'dlg-body' },
    h('p', { class: 'dlg-msg' }, message),
    h('div', { class: 'dlg-actions' },
      h('button', { type: 'button', class: 'btn ghost', onclick: () => close(false) }, '취소'),
      h('button', { type: 'button', class: `btn primary ${danger ? 'danger' : ''}`, autofocus: true, onclick: () => close(true) }, ok),
    ),
  ));
}

// 로그인돼 있으면 바로 true, 아니면 로그인 화면을 띄우고 결과를 돌려준다.
export async function requireLogin(reason = '저장하려면 로그인이 필요해요.', { keepNote = true } = {}) {
  if (getSession()) return true;
  return openDialog(close => {
    const msg = h('p', { class: 'form-msg', 'aria-live': 'polite' });
    return h('div', { class: 'dlg-body login' },
      h('h2', { class: 'dlg-title' }, '로그인'),
      h('p', { class: 'dlg-msg' }, reason, keepNote ? [h('br'), '쓰던 내용은 그대로 남아 있어요.'] : null),
      h('div', { class: 'login-btns' }, PROVIDERS.map(p => h('button', {
        type: 'button', class: `login-btn p-${p.id}`,
        onclick: async () => {
          try { await signIn(p.id); close(true); } catch { msg.textContent = '로그인하지 못했어요. 다시 시도하세요.'; }
        },
      }, p.label))),
      msg,
      AUTH_MODE === 'demo'
        ? h('p', { class: 'note demo-note' }, '지금은 화면 틀만 있는 데모 로그인이에요. 실제 계정과 연결되지 않아요.')
        : null,
      h('button', { type: 'button', class: 'link-btn dlg-cancel', onclick: () => close(false) }, '나중에 하기'),
    );
  });
}
