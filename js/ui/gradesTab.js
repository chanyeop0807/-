import { calcAverage, requiredFinal, percentToGrade } from '../grade.js';
import { load, save, uid } from '../storage.js';
import { h, segmented, field } from './dom.js';

const KEY = 'susi.grades';

const newSubject = () => ({ id: uid(), name: '', credits: '', mode: 'grade', grade: '', pct: '' });

// 과목 한 줄의 실제 등급: 등급을 직접 고른 경우 그대로, 상위 %를 넣은 경우 환산
const effectiveGrade = (s, system) =>
  s.mode === 'pct' ? percentToGrade(String(s.pct).trim() === '' ? NaN : s.pct, system) : Number(s.grade) || null;

function loadState() {
  const raw = load(KEY, {});
  const s = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const calc = s.calc && typeof s.calc === 'object' ? s.calc : {};
  return {
    system: s.system === 9 ? 9 : 5,
    subjects: Array.isArray(s.subjects) && s.subjects.length
      ? s.subjects.filter(x => x && typeof x === 'object').map(x => ({ ...newSubject(), ...x }))
      : [newSubject(), newSubject()],
    calc: {
      mid: calc.mid ?? 30, final: calc.final ?? 40, perf: calc.perf ?? 30,
      midScore: calc.midScore ?? '', perfScore: calc.perfScore ?? '', target: calc.target ?? '',
    },
  };
}

export function render(container) {
  const state = loadState();
  const persist = () => save(KEY, state);

  // ── 평균 등급 ──────────────────────────────
  const avgOut = h('span', { class: 'marker big-num' });
  const avgNote = h('p', { class: 'note' });
  const rowsBox = h('div', { class: 'subject-rows' });

  const updateAverage = () => {
    const avg = calcAverage(state.subjects.map(s => ({ credits: Number(s.credits), grade: effectiveGrade(s, state.system) })));
    avgOut.textContent = avg === null ? '-' : avg.toFixed(2);
    avgOut.classList.toggle('empty', avg === null);
    avgNote.textContent = avg === null
      ? '단위수와 등급(또는 상위 %)을 넣은 과목이 있어야 계산돼요.'
      : `${state.system}등급제 · 단위수 가중 평균`;
  };

  const gradeControl = s => {
    if (s.mode === 'pct') {
      return h('span', { class: 'pct-wrap' },
        h('input', {
          type: 'number', inputmode: 'decimal', min: '0', max: '100', step: 'any', placeholder: '12',
          value: s.pct, 'aria-label': `${s.name || '과목'} 석차 상위 %`,
          oninput: e => { s.pct = e.target.value; persist(); updateAverage(); updateHint(s); },
        }),
        h('span', { class: 'pct-unit', 'aria-hidden': 'true' }, '%'));
    }
    const sel = h('select', {
      'aria-label': `${s.name || '과목'} 등급`,
      onchange: e => {
        if (e.target.value === 'pct') {
          s.mode = 'pct'; persist(); drawRows(); updateAverage();
          rowsBox.querySelector(`[data-id="${s.id}"] .pct-wrap input`)?.focus();
          return;
        }
        s.grade = e.target.value; persist(); updateAverage();
      },
    }, h('option', { value: '' }, '등급'));
    for (let g = 1; g <= state.system; g++) {
      sel.append(h('option', { value: String(g), selected: String(s.grade) === String(g) }, `${g}등급`));
    }
    sel.append(h('option', { value: 'pct' }, '상위 %로 입력'));
    return sel;
  };

  const hints = new Map();
  const updateHint = s => {
    const el = hints.get(s.id);
    if (!el) return;
    const raw = String(s.pct).trim();
    const g = effectiveGrade(s, state.system);
    el.querySelector('.hint-text').textContent = raw === ''
      ? '석차 백분율(상위 몇 %)을 넣으면 등급으로 바꿔 계산해요.'
      : g === null ? '0보다 크고 100 이하인 숫자를 넣으세요.' : `상위 ${raw}% → ${g}등급`;
    el.classList.toggle('bad', raw !== '' && g === null);
  };

  const drawRows = () => {
    rowsBox.replaceChildren(
      h('div', { class: 'subject-head', 'aria-hidden': 'true' },
        h('span', {}, '과목'), h('span', {}, '단위'), h('span', {}, '등급'), h('span')),
      ...state.subjects.flatMap(s => [h('div', { class: 'subject-row', 'data-id': s.id },
        h('input', {
          type: 'text', placeholder: '과목명', value: s.name, 'aria-label': '과목명',
          oninput: e => { s.name = e.target.value; persist(); },
        }),
        h('input', {
          type: 'number', inputmode: 'numeric', min: '1', step: '1', placeholder: '4',
          value: s.credits, 'aria-label': '단위수',
          oninput: e => { s.credits = e.target.value; persist(); updateAverage(); },
        }),
        gradeControl(s),
        h('button', {
          type: 'button', class: 'icon-btn', 'aria-label': `${s.name || '과목'} 삭제`,
          onclick: () => {
            state.subjects = state.subjects.filter(x => x !== s);
            if (!state.subjects.length) state.subjects.push(newSubject());
            persist(); drawRows(); updateAverage();
          },
        }, '×'),
      ), s.mode === 'pct' ? pctHint(s) : null]).filter(Boolean),
    );
    for (const s of state.subjects) if (s.mode === 'pct') updateHint(s);
  };

  const pctHint = s => {
    const el = h('p', { class: 'pct-hint', 'aria-live': 'polite' },
      h('span', { class: 'hint-text' }),
      h('button', {
        type: 'button', class: 'link-btn',
        onclick: () => {
          const g = effectiveGrade(s, state.system);
          s.mode = 'grade'; if (g) s.grade = String(g);
          persist(); drawRows(); updateAverage();
        },
      }, '등급으로 입력'));
    hints.set(s.id, el);
    return el;
  };

  const avgSection = h('section', { class: 'block' },
    h('div', { class: 'block-head' },
      h('h2', {}, '평균 등급'),
      segmented('등급제', [{ value: 5, label: '5등급제' }, { value: 9, label: '9등급제' }], state.system, v => {
        state.system = v;
        for (const s of state.subjects) if (Number(s.grade) > v) s.grade = '';
        // 상위 %로 넣은 과목은 새 등급제 기준으로 다시 환산된다
        persist(); drawRows(); updateAverage();
      }),
    ),
    rowsBox,
    h('button', {
      type: 'button', class: 'btn ghost',
      onclick: () => {
        state.subjects.push(newSubject()); persist(); drawRows();
        rowsBox.querySelector('.subject-row:last-child input')?.focus();
      },
    }, '+ 과목 추가'),
    h('div', { class: 'result' }, avgOut, avgNote),
  );

  // ── 기말 몇 점 필요? ─────────────────────────
  const finalOut = h('p', { class: 'final-result', 'aria-live': 'polite' });
  const c = state.calc;

  const updateFinal = () => {
    finalOut.className = 'final-result';
    const filled = [c.midScore, c.perfScore, c.target].every(v => String(v).trim() !== '');
    const r = requiredFinal({
      weights: { mid: Number(c.mid), final: Number(c.final), perf: Number(c.perf) },
      mid: Number(c.midScore), perf: Number(c.perfScore), target: Number(c.target),
    });
    const weightSum = Number(c.mid) + Number(c.final) + Number(c.perf);
    if (!filled && weightSum === 100) {
      finalOut.classList.add('muted');
      finalOut.textContent = '중간·수행 점수와 목표 점수를 넣으면 계산돼요.';
      return;
    }
    if (r.status === 'invalid') {
      finalOut.classList.add('warn');
      finalOut.textContent = '반영비율 합이 100%가 되어야 해요';
    } else if (r.status === 'impossible') {
      finalOut.classList.add('warn');
      finalOut.textContent = '목표 달성 불가';
    } else if (r.status === 'already') {
      finalOut.replaceChildren(h('span', { class: 'marker' }, '0점이어도 달성'));
    } else {
      finalOut.replaceChildren('기말 ', h('span', { class: 'marker big-num' }, String(r.score)), '점 필요');
    }
  };

  const numInput = (key, label, placeholder) => field(label, h('input', {
    type: 'number', inputmode: 'decimal', min: '0', max: '100', placeholder, value: c[key],
    oninput: e => { c[key] = e.target.value; persist(); updateFinal(); },
  }));

  const finalSection = h('section', { class: 'block' },
    h('div', { class: 'block-head' }, h('h2', {}, '기말 몇 점 필요?')),
    h('p', { class: 'note' }, '모든 점수는 100점 만점 기준이에요.'),
    h('fieldset', { class: 'grid3' },
      h('legend', {}, '반영비율 (%)'),
      numInput('mid', '중간', '30'), numInput('final', '기말', '40'), numInput('perf', '수행', '30'),
    ),
    h('fieldset', { class: 'grid3' },
      h('legend', {}, '내 점수'),
      numInput('midScore', '중간 점수', '80'), numInput('perfScore', '수행 점수', '90'), numInput('target', '목표 점수', '85'),
    ),
    finalOut,
  );

  container.append(avgSection, finalSection);
  drawRows();
  updateAverage();
  updateFinal();
}
