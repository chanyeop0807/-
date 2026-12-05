import { EVENT_TYPES, todayStr, daysUntil, splitEvents, ddayLabel } from '../schedule.js';
import { load, save, uid } from '../storage.js';
import { h, field } from './dom.js';
import { confirmDialog, requireLogin } from './dialogs.js';

const KEY = 'susi.events';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const loadEvents = () => {
  const raw = load(KEY, []);
  return Array.isArray(raw)
    ? raw.filter(e => e && typeof e === 'object' && DATE_RE.test(e.date) && e.id)
    : [];
};

const prettyDate = s => {
  const [y, m, d] = s.split('-').map(Number);
  const wd = '일월화수목금토'[new Date(y, m - 1, d).getDay()];
  return `${m}월 ${d}일 (${wd})`;
};

export function render(container) {
  let events = loadEvents();
  let editingId = null;
  let today = todayStr(); // 자정을 넘기면 draw()에서 다시 계산
  const persist = () => save(KEY, events);

  const hero = h('div', { class: 'dday-hero' });
  const lists = h('div', { class: 'event-lists' });

  // 폼
  const typeSel = h('select', {}, EVENT_TYPES.map(t => h('option', { value: t }, t)));
  const dateIn = h('input', { type: 'date', required: true, value: today });
  const titleIn = h('input', { type: 'text', required: true, placeholder: '예: 2학기 기말고사', maxlength: '60' });
  const memoIn = h('textarea', { rows: '2', placeholder: '범위, 준비물 등 (선택)' });
  const submitBtn = h('button', { type: 'submit', class: 'btn primary' }, '일정 추가');
  const cancelBtn = h('button', { type: 'button', class: 'btn ghost', hidden: true, onclick: () => resetForm() }, '취소');
  const formMsg = h('p', { class: 'form-msg', 'aria-live': 'polite' });

  const resetForm = () => {
    editingId = null;
    form.reset();
    dateIn.value = today;
    submitBtn.textContent = '일정 추가';
    cancelBtn.hidden = true;
    form.classList.remove('editing');
    form.querySelector('h2').textContent = '일정 추가';
  };

  const form = h('form', {
    class: 'block form',
    onsubmit: async e => {
      e.preventDefault();
      const title = titleIn.value.trim();
      if (!DATE_RE.test(dateIn.value) || !title) {
        formMsg.textContent = '날짜와 제목을 입력하세요.';
        return;
      }
      if (!(await requireLogin('일정을 저장하려면 로그인이 필요해요.'))) {
        formMsg.textContent = '로그인하면 저장돼요. 쓰던 내용은 그대로 있어요.';
        return;
      }
      const data = { type: typeSel.value, date: dateIn.value, title, memo: memoIn.value.trim() };
      if (editingId) {
        events = events.map(ev => (ev.id === editingId ? { ...ev, ...data } : ev));
        formMsg.textContent = '일정을 수정했어요.';
      } else {
        events.push({ id: uid(), ...data });
        formMsg.textContent = '일정을 추가했어요.';
      }
      persist();
      resetForm();
      draw();
    },
  },
    h('h2', {}, '일정 추가'),
    h('div', { class: 'grid2' }, field('종류', typeSel), field('날짜', dateIn)),
    field('제목', titleIn),
    field('메모', memoIn),
    h('div', { class: 'actions' }, submitBtn, cancelBtn),
    formMsg,
  );

  const startEdit = ev => {
    editingId = ev.id;
    typeSel.value = ev.type;
    dateIn.value = ev.date;
    titleIn.value = ev.title;
    memoIn.value = ev.memo || '';
    submitBtn.textContent = '수정 저장';
    cancelBtn.hidden = false;
    form.classList.add('editing');
    form.querySelector('h2').textContent = '일정 수정';
    formMsg.textContent = '';
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    titleIn.focus({ preventScroll: true });
  };

  const item = (ev, isPast) => {
    const n = daysUntil(ev.date, today);
    return h('li', { class: `event ${isPast ? 'past' : ''} ${n === 0 ? 'today' : ''}` },
      h('span', { class: 'event-dday num' }, ddayLabel(n)),
      h('div', { class: 'event-body' },
        h('p', { class: 'event-title' }, h('span', { class: `tag t-${EVENT_TYPES.indexOf(ev.type)}` }, ev.type), ev.title),
        h('p', { class: 'event-date' }, prettyDate(ev.date)),
        ev.memo ? h('p', { class: 'event-memo' }, ev.memo) : null,
      ),
      ev.appId ? h('p', { class: 'event-actions linked' }, '지원 대학 탭에서 수정해요') : h('div', { class: 'event-actions' },
        h('button', { type: 'button', class: 'link-btn', onclick: () => startEdit(ev) }, '수정'),
        h('button', {
          type: 'button', class: 'link-btn danger',
          onclick: async () => {
            if (!(await confirmDialog(`'${ev.title}' 일정을 삭제할까요?`))) return;
            events = events.filter(x => x.id !== ev.id);
            if (editingId === ev.id) resetForm();
            persist(); draw();
          },
        }, '삭제'),
      ),
    );
  };

  const draw = () => {
    today = todayStr();
    const { upcoming, past } = splitEvents(events, today);
    const next = upcoming[0];
    if (next) {
      const n = daysUntil(next.date, today);
      hero.replaceChildren(
        h('p', { class: 'dday-label' }, '다음 일정까지'),
        h('p', { class: `dday-num num ${n === 0 ? 'is-today' : ''}` }, ddayLabel(n)),
        h('p', { class: 'dday-what' },
          h('span', { class: 'dday-title' }, h('span', { class: `tag t-${EVENT_TYPES.indexOf(next.type)}` }, next.type), next.title),
          h('span', {}, prettyDate(next.date))),
      );
    } else {
      hero.replaceChildren(
        h('p', { class: 'dday-label' }, '다음 일정까지'),
        h('p', { class: 'dday-none' }, '예정된 일정 없음'),
        h('p', { class: 'note' }, '아래에서 시험이나 수행평가 날짜를 추가하면 여기에 D-day가 떠요.'),
      );
    }
    lists.replaceChildren(
      h('section', { class: 'block' },
        h('h2', {}, `다가오는 일정 `, h('span', { class: 'count' }, String(upcoming.length))),
        upcoming.length
          ? h('ul', { class: 'event-list' }, upcoming.map(ev => item(ev, false)))
          : h('p', { class: 'note' }, '다가오는 일정이 없어요. 수행평가나 발표 날짜부터 넣어 보세요.'),
        past.length ? h('h3', { class: 'past-head' }, `지난 일정 ${past.length}`) : null,
        past.length ? h('ul', { class: 'event-list' }, past.map(ev => item(ev, true))) : null,
      ),
    );
  };

  container.append(hero, lists, form);
  draw();
}
