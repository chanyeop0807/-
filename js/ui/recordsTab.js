import { CATEGORIES, filterRecords, buildAiPrompt } from '../records.js';
import { todayStr } from '../schedule.js';
import { load, save, uid, exportAll, importAll } from '../storage.js';
import { h, field } from './dom.js';
import { confirmDialog, requireLogin } from './dialogs.js';

const KEY = 'susi.records';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const loadRecords = () => {
  const raw = load(KEY, []);
  return Array.isArray(raw)
    ? raw.filter(r => r && typeof r === 'object' && r.id && DATE_RE.test(r.date) && CATEGORIES.includes(r.category))
    : [];
};

export function render(container) {
  let records = loadRecords();
  let editingId = null;
  const unchecked = new Set(); // 기본은 전체 선택
  const filter = { category: '전체', query: '' };
  const persist = () => save(KEY, records);

  // ── 입력 폼 ──
  const catSel = h('select', {}, CATEGORIES.map(c => h('option', { value: c }, c)));
  const dateIn = h('input', { type: 'date', value: todayStr(), required: true });
  const titleIn = h('input', { type: 'text', required: true, maxlength: '80', placeholder: '예: 교내 미세먼지 측정 탐구' });
  const subjectIn = h('input', { type: 'text', maxlength: '20', placeholder: '예: 통합과학 (선택)' });
  const contentIn = h('textarea', { rows: '4', required: true, placeholder: '무엇을 했고, 무엇을 알게 됐는지 적어 두세요.' });
  const submitBtn = h('button', { type: 'submit', class: 'btn primary' }, '기록 추가');
  const cancelBtn = h('button', { type: 'button', class: 'btn ghost', hidden: true, onclick: () => resetForm() }, '취소');
  const formHead = h('h2', {}, '기록 추가');
  const formMsg = h('p', { class: 'form-msg', 'aria-live': 'polite' });

  const resetForm = () => {
    editingId = null;
    form.reset();
    dateIn.value = todayStr();
    submitBtn.textContent = '기록 추가';
    formHead.textContent = '기록 추가';
    cancelBtn.hidden = true;
    form.classList.remove('editing');
  };

  const form = h('form', {
    class: 'block form',
    onsubmit: async e => {
      e.preventDefault();
      const title = titleIn.value.trim();
      const content = contentIn.value.trim();
      if (!DATE_RE.test(dateIn.value) || !title || !content) {
        formMsg.textContent = '날짜, 제목, 내용을 입력하세요.';
        return;
      }
      if (!(await requireLogin('기록을 저장하려면 로그인이 필요해요.'))) {
        formMsg.textContent = '로그인하면 저장돼요. 쓰던 내용은 그대로 있어요.';
        return;
      }
      const data = { category: catSel.value, date: dateIn.value, title, content };
      const subject = subjectIn.value.trim();
      if (editingId) {
        records = records.map(r => {
          if (r.id !== editingId) return r;
          const next = { ...r, ...data };
          if (subject) next.subject = subject; else delete next.subject;
          return next;
        });
        formMsg.textContent = '기록을 수정했어요.';
      } else {
        records.push({ id: uid(), ...data, ...(subject ? { subject } : {}) });
        formMsg.textContent = '기록을 추가했어요.';
      }
      persist(); resetForm(); drawList();
    },
  },
    formHead,
    h('div', { class: 'grid2' }, field('분류', catSel), field('날짜', dateIn)),
    field('제목', titleIn),
    field('과목', subjectIn),
    field('내용', contentIn),
    h('div', { class: 'actions' }, submitBtn, cancelBtn),
    formMsg,
  );

  const startEdit = r => {
    editingId = r.id;
    catSel.value = r.category; dateIn.value = r.date; titleIn.value = r.title;
    subjectIn.value = r.subject || ''; contentIn.value = r.content;
    submitBtn.textContent = '수정 저장';
    formHead.textContent = '기록 수정';
    cancelBtn.hidden = false;
    form.classList.add('editing');
    formMsg.textContent = '';
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    titleIn.focus({ preventScroll: true });
  };

  // ── 필터 · 목록 ──
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': '분류 필터' },
    ['전체', ...CATEGORIES].map(c => h('button', {
      type: 'button', class: 'chip', 'aria-pressed': String(c === filter.category),
      onclick: e => {
        filter.category = c;
        for (const b of chips.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
        drawList();
      },
    }, c)));
  const searchIn = h('input', {
    type: 'search', placeholder: '제목·내용 검색', 'aria-label': '기록 검색',
    oninput: e => { filter.query = e.target.value; drawList(); },
  });
  const list = h('ul', { class: 'record-list' });
  const selInfo = h('span', { class: 'sel-info' });

  const visible = () => filterRecords(records, filter);
  const selected = () => visible().filter(r => !unchecked.has(r.id));

  const drawList = () => {
    const shown = visible();
    if (!records.length) {
      list.replaceChildren(h('li', { class: 'note' }, '아직 기록이 없어요. 아래에서 첫 탐구나 읽은 책을 적어 보세요.'));
    } else if (!shown.length) {
      list.replaceChildren(h('li', { class: 'note' }, '조건에 맞는 기록이 없어요.'));
    } else {
      list.replaceChildren(...shown.map(r => h('li', { class: 'record' },
        h('input', {
          type: 'checkbox', checked: !unchecked.has(r.id), 'aria-label': `${r.title} 선택`,
          onchange: e => { e.target.checked ? unchecked.delete(r.id) : unchecked.add(r.id); updateSel(); },
        }),
        h('div', { class: 'record-body' },
          h('p', { class: 'record-title' },
            h('span', { class: `tag c-${CATEGORIES.indexOf(r.category)}` }, r.category), r.title),
          h('p', { class: 'record-meta' }, r.date, r.subject ? ` / ${r.subject}` : ''),
          h('p', { class: 'record-content' }, r.content),
          h('div', { class: 'event-actions' },
            h('button', { type: 'button', class: 'link-btn', onclick: () => startEdit(r) }, '수정'),
            h('button', {
              type: 'button', class: 'link-btn danger',
              onclick: async () => {
                if (!(await confirmDialog(`'${r.title}' 기록을 삭제할까요?`))) return;
                records = records.filter(x => x.id !== r.id);
                unchecked.delete(r.id);
                if (editingId === r.id) resetForm();
                persist(); drawList();
              },
            }, '삭제'),
          ),
        ),
      )));
    }
    updateSel();
  };

  const updateSel = () => {
    selInfo.textContent = `${selected().length}개 선택됨`;
  };

  // ── AI 요약용 복사 ──
  const copyMsg = h('p', { class: 'form-msg', 'aria-live': 'polite' });
  const fallback = h('textarea', { class: 'fallback', rows: '8', readonly: true, hidden: true, 'aria-label': '복사할 내용' });

  const copy = async () => {
    fallback.hidden = true;
    const text = buildAiPrompt(selected());
    if (text === null) { copyMsg.textContent = '복사할 기록을 선택하세요'; return; }
    try {
      await navigator.clipboard.writeText(text);
      copyMsg.textContent = `기록 ${selected().length}개를 복사했어요. AI 채팅창에 붙여 넣으세요.`;
    } catch {
      fallback.value = text;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      copyMsg.textContent = '자동 복사가 막혀 있어요. 아래 내용을 길게 눌러 직접 복사하세요.';
    }
  };

  // ── 백업 ──
  const backupMsg = h('p', { class: 'form-msg', 'aria-live': 'polite' });
  const fileIn = h('input', {
    type: 'file', accept: '.json,application/json', class: 'visually-hidden', id: 'backup-file',
    onchange: async e => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      let text = '';
      try { text = await file.text(); } catch { /* 읽기 실패는 아래에서 오류로 처리 */ }
      const res = importAll(text);
      if (!res.ok) { backupMsg.textContent = '백업 파일이 올바르지 않아요'; backupMsg.classList.add('warn'); return; }
      location.reload();
    },
  });

  const exportBackup = () => {
    const blob = new Blob([exportAll()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: `susi-backup-${todayStr()}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    backupMsg.classList.remove('warn');
    backupMsg.textContent = '백업 파일을 내려받았어요.';
  };

  container.append(
    h('section', { class: 'block' },
      h('div', { class: 'block-head' }, h('h2', {}, '기록장'), selInfo),
      chips,
      searchIn,
      list,
      h('div', { class: 'copy-box' },
        h('button', { type: 'button', class: 'btn primary wide', onclick: copy }, 'AI 요약용 복사'),
        h('p', { class: 'note' }, '체크한 기록을 ', h('strong', {}, '면접 준비용'), ' 요청문과 함께 복사해요. AI가 요약과 예상 면접 질문 5개를 만들어 주고, 기록에 없는 내용은 지어내지 않게 해 둬요.'),
        copyMsg,
        fallback,
      ),
    ),
    form,
    h('section', { class: 'block backup' },
      h('h2', {}, '백업'),
      h('p', { class: 'note' }, '내신, 등급 인원, 지원 대학, 일정, 기록을 파일 하나로 내려받고, 그 파일로 다시 불러올 수 있어요.'),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn ghost', onclick: exportBackup }, '백업 내보내기'),
        h('label', { class: 'btn ghost', for: 'backup-file', tabindex: '0',
          onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileIn.click(); } } }, '백업 불러오기'),
        fileIn,
      ),
      backupMsg,
    ),
  );
  drawList();
}
