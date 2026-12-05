import {
  APP_TYPES, DATE_KINDS, AREAS, TAMGU_MODES, MAX_APPS, MOCK_FIELDS,
  checkMinimum, describeRule, syncAppEvents, removeAppEvents,
} from '../admission.js';
import { todayStr, daysUntil, ddayLabel } from '../schedule.js';
import { load, save, uid } from '../storage.js';
import { h, field } from './dom.js';
import { confirmDialog, requireLogin } from './dialogs.js';
import { UNIVS, DATA_YEAR, DATA_SOURCE, findUniv } from '../univData.js';

const APPS_KEY = 'susi.apps';
const MOCK_KEY = 'susi.mock';
const EVENTS_KEY = 'susi.events';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const loadApps = () => {
  const raw = load(APPS_KEY, []);
  return Array.isArray(raw) ? raw.filter(a => a && typeof a === 'object' && a.id && a.univ) : [];
};
const loadMock = () => {
  const raw = load(MOCK_KEY, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
};
const loadEvents = () => {
  const raw = load(EVENTS_KEY, []);
  return Array.isArray(raw) ? raw : [];
};

const shortDate = s => { const [, m, d] = s.split('-').map(Number); return `${m}/${d}`; };

const gradeSelect = (value, label, onChange, { blank = '-', max = 9 } = {}) => {
  const sel = h('select', { 'aria-label': label, onchange: e => onChange(e.target.value) },
    h('option', { value: '' }, blank));
  for (let g = 1; g <= max; g++) sel.append(h('option', { value: String(g), selected: String(value) === String(g) }, String(g)));
  return sel;
};

// 판정 결과 → 화면 문구
function verdict(app, mock) {
  const r = checkMinimum(app.rule || null, mock);
  if (r.status === 'none') return { cls: 'v-none', label: '최저 없음', detail: '' };
  const combo = r.chosen?.map(x => `${x.area} ${x.grade}`).join(' + ') ?? '';
  const sumText = app.rule.mode === 'each' ? combo : `${combo} = ${r.total}`;
  if (r.status === 'incomplete') {
    return { cls: 'v-wait', label: '등급 입력 필요', detail: `${(r.missing || []).join(', ')} 등급을 넣으면 판정돼요.` };
  }
  if (r.status === 'pass') {
    const room = r.margin > 0 ? (app.rule.mode === 'each' ? `등급 ${r.margin} 여유` : `합 ${r.margin} 여유`) : '딱 맞음';
    return { cls: 'v-pass', label: '충족', detail: `${sumText} (${room})` };
  }
  if (r.englishFail) return { cls: 'v-fail', label: '미충족', detail: `영어 ${mock.eng}등급, ${app.rule.english}등급 이내여야 해요.` };
  if (r.historyFail) return { cls: 'v-fail', label: '미충족', detail: `한국사 ${mock.hist}등급, ${app.rule.history}등급 이내여야 해요.` };
  const short = app.rule.mode === 'each' ? `가장 낮은 영역에서 ${-r.margin}등급 부족` : `합 ${-r.margin} 부족`;
  return { cls: 'v-fail', label: '미충족', detail: `${sumText} (${short})` };
}

export function render(container) {
  let apps = loadApps();
  const mock = loadMock();
  let editingId = null;

  // ── 모의고사 등급 ──
  const mockBlock = h('section', { class: 'block' },
    h('div', { class: 'block-head' }, h('h2', {}, '내 수능 등급')),
    h('div', { class: 'mock-grid' }, MOCK_FIELDS.map(f => field(f.label,
      gradeSelect(mock[f.key] ?? '', `${f.label} 등급`, v => { mock[f.key] = v; save(MOCK_KEY, mock); drawCards(); })))),
    h('p', { class: 'note' }, '수능 최저 판정에 쓰여요. 아직 수능 전이면 최근 모의고사 등급을 넣으세요.'),
  );

  // ── 대학 카드 목록 ──
  const countEl = h('span', { class: 'count' });
  const cards = h('ul', { class: 'app-list' });
  const overWarn = h('p', { class: 'warn-box', hidden: true },
    `수시는 보통 ${MAX_APPS}장까지 지원할 수 있어요. 과학기술원·경찰대 등 예외 대학이 아니라면 다시 확인하세요.`);

  const drawCards = () => {
    const today = todayStr();
    countEl.textContent = `${apps.length}/${MAX_APPS}`;
    overWarn.hidden = apps.length <= MAX_APPS;
    if (!apps.length) {
      cards.replaceChildren(h('li', { class: 'note' }, '아직 정리한 대학이 없어요. 아래에서 첫 지원 대학을 추가해 보세요.'));
      return;
    }
    cards.replaceChildren(...apps.map(app => {
      const v = verdict(app, mock);
      const next = (app.dates || []).filter(d => DATE_RE.test(d.date) && d.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))[0];
      return h('li', { class: 'app-card' },
        h('div', { class: 'app-top' },
          h('div', { class: 'app-name' },
            h('p', { class: 'app-univ' }, app.univ, app.major ? h('span', {}, app.major) : null),
            h('p', { class: 'app-type' }, app.type)),
          h('span', { class: `verdict ${v.cls}` }, v.label)),
        h('p', { class: 'app-rule' }, describeRule(app.rule || null)),
        v.detail ? h('p', { class: 'app-detail' }, v.detail) : null,
        next ? h('p', { class: 'app-next' },
          h('span', { class: 'num' }, ddayLabel(daysUntil(next.date, today))), ` ${next.kind} ${shortDate(next.date)}`) : null,
        app.memo ? h('p', { class: 'event-memo' }, app.memo) : null,
        h('div', { class: 'event-actions app-actions' },
          h('button', { type: 'button', class: 'link-btn', onclick: () => startEdit(app) }, '수정'),
          h('button', {
            type: 'button', class: 'link-btn danger',
            onclick: async () => {
              if (!(await confirmDialog(`'${app.univ}'를 목록에서 삭제할까요? 일정 탭에 넣은 이 대학 날짜도 함께 지워져요.`))) return;
              apps = apps.filter(a => a.id !== app.id);
              save(APPS_KEY, apps);
              save(EVENTS_KEY, removeAppEvents(loadEvents(), app.id));
              if (editingId === app.id) resetForm();
              drawCards();
            },
          }, '삭제')),
      );
    }));
  };

  // ── 입력 폼 ──
  const univList = h('datalist', { id: 'univ-list' }, UNIVS.map(u => h('option', { value: u.name })));
  const univIn = h('input', {
    type: 'text', required: true, maxlength: '30', placeholder: '예: 연세대', list: 'univ-list', autocomplete: 'off',
    oninput: () => drawLookup(),
  });

  // 입력한 대학의 전형별 수능 최저
  const lookup = h('div', { class: 'univ-lookup', hidden: true, 'aria-live': 'polite' });
  const lookupHint = h('p', { class: 'note' }, `${UNIVS.map(x => x.alias[0]).join(', ')}는 이름을 넣으면 전형별 수능 최저가 나와요.`);
  let lookupFor;
  const applyLine = (u, item, line) => {
    typeSel.value = item.type;
    fillRule(line.rule);
    if (!memoIn.value.trim()) memoIn.value = `${item.name} · ${line.who}`;
    formMsg.textContent = line.rule
      ? `${item.name} ${line.who} 기준을 넣었어요. 아래 최저 칸에서 확인하세요.`
      : `${item.name} ${line.who}: 최저가 없어서 최저 칸을 비웠어요.`;
    if (line.rule) ruleBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  function drawLookup() {
    const u = findUniv(univIn.value);
    if (u === lookupFor) return;
    lookupFor = u;
    lookup.hidden = !u;
    lookupHint.hidden = Boolean(u);
    if (!u) { lookup.replaceChildren(); return; }
    const groups = ['학생부교과', '학생부종합', '논술']
      .map(t => [t, u.items.filter(it => it.type === t)]).filter(([, its]) => its.length);
    lookup.replaceChildren(
      h('p', { class: 'lookup-title' }, `${u.name} ${DATA_YEAR} 수능 최저`),
      ...groups.map(([t, its]) => h('div', { class: 'lookup-group' },
        h('h3', {}, t),
        its.map(it => h('div', { class: 'lookup-item' },
          h('p', { class: 'lookup-name' }, it.name),
          h('ul', {}, it.lines.map(l => h('li', {},
            h('p', {}, h('span', { class: 'lookup-who' }, l.who), ' ', l.text),
            l.complex ? null : h('button', {
              type: 'button', class: 'link-btn',
              'aria-label': `${it.name} ${l.who} 기준 넣기`,
              onclick: () => applyLine(u, it, l),
            }, '이 기준 넣기'),
          ))),
        )))),
      u.note ? h('p', { class: 'note' }, u.note) : null,
      h('p', { class: 'note' }, `${DATA_SOURCE} 기준이에요. 모집요강에서 바뀔 수 있으니 원서 쓰기 전에 꼭 확인하세요.`),
    );
  }
  const majorIn = h('input', { type: 'text', maxlength: '30', placeholder: '예: 화학과' });
  const typeSel = h('select', {}, APP_TYPES.map(t => h('option', { value: t }, t)));
  const memoIn = h('textarea', { rows: '2', placeholder: '면접 방식, 제출 서류 등 (선택)' });

  // 최저
  const hasRule = h('input', { type: 'checkbox', onchange: () => { ruleBox.hidden = !hasRule.checked; } });
  const DEFAULT_AREAS = ['국어', '수학', '영어', '탐구'];
  const areaChecks = AREAS.map(a => h('input', { type: 'checkbox', value: a, checked: DEFAULT_AREAS.includes(a) }));
  const tamguSel = h('select', {}, Object.entries(TAMGU_MODES).map(([v, l]) => h('option', { value: v }, l)));
  const countSel = h('select', {}, [1, 2, 3, 4].map(n => h('option', { value: String(n), selected: n === 2 }, `${n}개`)));
  const modeSel = h('select', {}, h('option', { value: 'sum' }, '등급 합'), h('option', { value: 'each' }, '각 등급'));
  const limitIn = h('input', { type: 'number', inputmode: 'decimal', min: '1', max: '36', step: 'any', placeholder: '5' });
  const REQ_AREAS = ['국어', '수학', '영어', '탐구'];
  const reqChecks = REQ_AREAS.map(a => h('input', { type: 'checkbox', value: a }));
  const reqModeSel = h('select', { 'aria-label': '필수 포함 방식' },
    h('option', { value: 'all' }, '모두 포함'), h('option', { value: 'any' }, '중 1개 이상 포함'));
  const engSel = gradeSelect('', '영어 별도 기준', () => {}, { blank: '없음' });
  const histSel = gradeSelect('', '한국사 기준', () => {}, { blank: '없음' });

  const ruleBox = h('div', { class: 'rule-box', hidden: true },
    h('fieldset', {},
      h('legend', {}, '반영 영역'),
      h('div', { class: 'checks' }, AREAS.map((a, i) => h('label', { class: 'check' }, areaChecks[i], a)))),
    field('탐구 반영', tamguSel),
    h('div', { class: 'grid3 rule-grid' },
      field('영역 수', countSel), field('기준', modeSel), field('이내', limitIn)),
    h('fieldset', {},
      h('legend', {}, '필수 포함 영역'),
      h('div', { class: 'checks' }, REQ_AREAS.map((a, i) => h('label', { class: 'check' }, reqChecks[i], a))),
      reqModeSel),
    h('div', { class: 'grid2' }, field('영어 따로 (등급 이내)', engSel), field('한국사 (등급 이내)', histSel)),
    h('p', { class: 'note' }, '예: “국·수·영·탐(1) 중 2개 합 5”는 영역 수 2개, 등급 합, 5를 고르면 돼요. 한국사를 반영 영역에 넣는 대학(건국대 등)은 한국사도 체크하세요.'),
  );

  // 날짜
  let dates = [];
  const datesBox = h('div', { class: 'date-rows' });
  const drawDates = () => {
    datesBox.replaceChildren(...dates.map(d => h('div', { class: 'date-row' },
      h('select', { 'aria-label': '종류', onchange: e => { d.kind = e.target.value; } },
        DATE_KINDS.map(k => h('option', { value: k, selected: k === d.kind }, k))),
      h('input', { type: 'date', value: d.date, 'aria-label': `${d.kind} 날짜`, oninput: e => { d.date = e.target.value; } }),
      h('button', {
        type: 'button', class: 'icon-btn', 'aria-label': `${d.kind} 날짜 빼기`,
        onclick: () => { dates = dates.filter(x => x !== d); drawDates(); },
      }, '×'),
    )));
  };

  const submitBtn = h('button', { type: 'submit', class: 'btn primary' }, '대학 추가');
  const cancelBtn = h('button', { type: 'button', class: 'btn ghost', hidden: true, onclick: () => resetForm() }, '취소');
  const formHead = h('h2', {}, '지원 대학 추가');
  const formMsg = h('p', { class: 'form-msg', 'aria-live': 'polite' });

  const readRule = () => {
    if (!hasRule.checked) return { rule: null };
    const areas = areaChecks.filter(c => c.checked).map(c => c.value);
    const count = Number(countSel.value);
    const limit = Number(limitIn.value);
    if (areas.length < count) return { error: `반영 영역을 ${count}개 이상 고르세요.` };
    if (!(limit > 0)) return { error: '최저 기준 숫자를 넣으세요.' };
    const req = reqChecks.filter(c => c.checked).map(c => c.value);
    if (req.some(a => !areas.includes(a))) return { error: '필수 포함 영역은 반영 영역 안에 있어야 해요.' };
    const any = reqModeSel.value === 'any' && req.length > 1;
    return {
      rule: {
        areas, count, limit, mode: modeSel.value, tamgu: tamguSel.value,
        required: any ? [] : req, requiredAny: any ? req : [],
        english: engSel.value ? Number(engSel.value) : null,
        history: histSel.value ? Number(histSel.value) : null,
      },
    };
  };

  const asList = v => (Array.isArray(v) ? v : v ? [v] : []);
  const fillRule = r => {
    hasRule.checked = Boolean(r); ruleBox.hidden = !r;
    for (const c of areaChecks) c.checked = r ? r.areas.includes(c.value) : DEFAULT_AREAS.includes(c.value);
    const req = r ? asList(r.required) : [];
    const any = r ? asList(r.requiredAny) : [];
    for (const c of reqChecks) c.checked = [...req, ...any].includes(c.value);
    reqModeSel.value = any.length ? 'any' : 'all';
    tamguSel.value = r?.tamgu || 'best1';
    countSel.value = String(r?.count || 2);
    modeSel.value = r?.mode || 'sum';
    limitIn.value = r ? r.limit : '';
    engSel.value = r?.english ? String(r.english) : '';
    histSel.value = r?.history ? String(r.history) : '';
  };

  const resetForm = () => {
    editingId = null;
    form.reset();
    fillRule(null);
    drawLookup();
    dates = [{ kind: '원서 접수', date: '' }];
    drawDates();
    submitBtn.textContent = '대학 추가';
    formHead.textContent = '지원 대학 추가';
    cancelBtn.hidden = true;
    form.classList.remove('editing');
  };

  const startEdit = app => {
    editingId = app.id;
    univIn.value = app.univ; majorIn.value = app.major || ''; typeSel.value = app.type; memoIn.value = app.memo || '';
    fillRule(app.rule || null);
    drawLookup();
    dates = (app.dates || []).map(d => ({ ...d }));
    if (!dates.length) dates.push({ kind: '원서 접수', date: '' });
    drawDates();
    submitBtn.textContent = '수정 저장';
    formHead.textContent = '지원 대학 수정';
    cancelBtn.hidden = false;
    form.classList.add('editing');
    formMsg.textContent = '';
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    univIn.focus({ preventScroll: true });
  };

  const form = h('form', {
    class: 'block form',
    onsubmit: async e => {
      e.preventDefault();
      const univ = univIn.value.trim();
      if (!univ) { formMsg.textContent = '대학 이름을 입력하세요.'; return; }
      const { rule, error } = readRule();
      if (error) { formMsg.textContent = error; return; }
      if (!(await requireLogin('지원 대학을 저장하려면 로그인이 필요해요.'))) {
        formMsg.textContent = '로그인하면 저장돼요. 쓰던 내용은 그대로 있어요.';
        return;
      }
      const data = {
        univ, major: majorIn.value.trim(), type: typeSel.value, rule, memo: memoIn.value.trim(),
        dates: dates.filter(d => DATE_RE.test(d.date)).map(d => ({ kind: d.kind, date: d.date })),
      };
      let app;
      if (editingId) {
        app = { ...apps.find(a => a.id === editingId), ...data };
        apps = apps.map(a => (a.id === editingId ? app : a));
      } else {
        app = { id: uid(), ...data };
        apps.push(app);
      }
      save(APPS_KEY, apps);
      save(EVENTS_KEY, syncAppEvents(loadEvents(), app));
      formMsg.textContent = data.dates.length
        ? `저장했어요. 날짜 ${data.dates.length}개를 일정 탭에도 넣었어요.`
        : '저장했어요.';
      resetForm();
      drawCards();
    },
  },
    formHead,
    field('대학', univIn),
    univList,
    lookupHint,
    lookup,
    h('div', { class: 'grid2' }, field('학과', majorIn), field('전형', typeSel)),
    h('label', { class: 'check rule-toggle' }, hasRule, '수능 최저학력기준 있음'),
    ruleBox,
    h('fieldset', {},
      h('legend', {}, '날짜'),
      datesBox,
      h('button', {
        type: 'button', class: 'btn ghost small',
        onclick: () => { dates.push({ kind: '기타', date: '' }); drawDates(); datesBox.querySelector('.date-row:last-child select')?.focus(); },
      }, '+ 날짜 추가'),
      h('p', { class: 'note' }, `${DATE_KINDS.filter(k => k !== '기타').join(', ')} 날짜를 넣을 수 있어요. 넣은 날짜는 일정 탭에 추가돼요.`)),
    field('메모', memoIn),
    h('div', { class: 'actions' }, submitBtn, cancelBtn),
    formMsg,
  );

  container.append(
    mockBlock,
    h('section', { class: 'block' },
      h('div', { class: 'block-head' }, h('h2', {}, '지원 대학 ', countEl)),
      overWarn,
      cards,
    ),
    form,
  );
  resetForm();
  drawCards();
}
