import { calcGradeCounts, RATIOS } from '../grade.js';
import { load, save } from '../storage.js';
import { h, segmented, field } from './dom.js';

const KEY = 'susi.counts';

export function render(container) {
  const raw = load(KEY, {});
  const state = {
    system: raw?.system === 9 ? 9 : 5,
    total: typeof raw?.total === 'string' || typeof raw?.total === 'number' ? String(raw.total) : '',
  };
  const persist = () => save(KEY, state);
  const out = h('div', { class: 'counts-out', 'aria-live': 'polite' });

  const update = () => {
    const text = state.total.trim();
    if (text === '') {
      out.replaceChildren(h('p', { class: 'note' }, '수강인원을 넣으면 등급별 인원이 나와요.'));
      return;
    }
    let rows;
    try {
      rows = calcGradeCounts(Number(text), state.system);
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      out.replaceChildren(h('p', { class: 'final-result warn' }, '1명 이상의 정수를 입력하세요'));
      return;
    }
    const ratios = RATIOS[state.system];
    out.replaceChildren(
      rows[0].count === 0 ? h('p', { class: 'warn-box', role: 'alert' }, '이 인원에서는 1등급이 나오지 않아요') : '',
      h('table', { class: 'counts' },
        h('thead', {}, h('tr', {},
          h('th', { scope: 'col' }, '등급'),
          h('th', { scope: 'col' }, '인원'),
          h('th', { scope: 'col' }, '석차 범위'),
          h('th', { scope: 'col', class: 'cum' }, '누적'),
        )),
        h('tbody', {}, rows.map((r, i) => h('tr', { class: r.count === 0 ? 'zero' : '' },
          h('th', { scope: 'row' }, `${r.grade}등급`),
          h('td', { class: 'num' }, r.count === 0 ? '-' : `${r.count}명`),
          h('td', { class: 'num' }, r.count === 0 ? '-' : r.from === r.to ? `${r.from}등` : `${r.from}~${r.to}등`),
          h('td', { class: 'num cum' }, `${Math.round(ratios[i] * 100)}%`),
        ))),
      ),
    );
  };

  container.append(h('section', { class: 'block' },
    h('div', { class: 'block-head' },
      h('h2', {}, '등급별 인원'),
      segmented('등급제', [{ value: 5, label: '5등급제' }, { value: 9, label: '9등급제' }], state.system, v => {
        state.system = v; persist(); update();
      }),
    ),
    field('수강인원', h('input', {
      type: 'text', inputmode: 'numeric', placeholder: '예: 128', value: state.total, class: 'wide-num',
      oninput: e => { state.total = e.target.value; persist(); update(); },
    })),
    out,
  ));
  update();
}
