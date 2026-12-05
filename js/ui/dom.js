// 작은 DOM 헬퍼: h('div', {class:'x', onclick: fn}, '텍스트', 자식...)
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'selected' || k === 'disabled') el[k] = Boolean(v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

// 5등급제 / 9등급제 같은 두세 개짜리 선택 버튼
export function segmented(name, options, current, onChange) {
  const wrap = h('div', { class: 'seg', role: 'group', 'aria-label': name });
  for (const opt of options) {
    const btn = h('button', {
      type: 'button',
      class: 'seg-btn',
      'aria-pressed': String(opt.value === current),
      onclick: () => {
        for (const b of wrap.children) b.setAttribute('aria-pressed', String(b === btn));
        onChange(opt.value);
      },
    }, opt.label);
    wrap.append(btn);
  }
  return wrap;
}

export function field(label, control, extraClass = '') {
  return h('label', { class: `field ${extraClass}`.trim() }, h('span', { class: 'field-label' }, label), control);
}
