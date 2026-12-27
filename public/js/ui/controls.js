// The control plate: a blade switch and knobs, as on the guitar.
import { h, fill } from './dom.js';

/** Knob that drags up and down, takes arrow keys, and never needs precision because the buttons beside it do. */
export function knob({ label, min, max, step = 1, value, oninput, text = String }) {
  const face = h('span', { class: 'knob-face' });
  const el = h('div', { class: 'knob', role: 'slider', tabindex: 0, 'aria-label': label, 'aria-valuemin': min, 'aria-valuemax': max }, face);
  let v = value;
  const show = () => { el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', text(v)); face.style.setProperty('--turn', `${-140 + ((v - min) / (max - min)) * 280}deg`); };
  const put = (n, tell = true) => { n = Math.min(max, Math.max(min, Math.round(n / step) * step)); if (n === v) return; v = n; show(); if (tell) oninput(v); };
  let drag = null;
  el.addEventListener('pointerdown', (e) => { drag = { y: e.clientY, x: e.clientX, v }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (drag) put(drag.v + ((drag.y - e.clientY + (e.clientX - drag.x)) / 160) * (max - min)); });
  el.addEventListener('pointerup', () => { drag = null; }); el.addEventListener('pointercancel', () => { drag = null; });
  el.addEventListener('keydown', (e) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
    if (d) { e.preventDefault(); e.stopPropagation(); put(v + d * step); }
  });
  show();
  return { el, set: (n) => put(n, false) };
}

/** Blade switch with three positions or more. A radio group underneath, so it works with keys and screen readers. */
export function blade({ label, options, value, onchange }) {
  const name = 'blade-' + label.toLowerCase().replace(/\W+/g, '-');
  const tip = h('span', { class: 'blade-tip', 'aria-hidden': 'true' });
  const el = h('fieldset', { class: 'blade', style: { '--ways': options.length } }, h('legend', { class: 'sr' }, label), h('span', { class: 'blade-slot', 'aria-hidden': 'true' }, tip),
    h('span', { class: 'blade-names' }, options.map(([id, text]) => h('label', {}, h('input', { type: 'radio', name, id: `${name}-${id}`, value: id, checked: id === value, onchange: () => { set(id); onchange(id); } }), h('span', {}, text)))));
  function set(id) {
    const i = options.findIndex(([o]) => o === id);
    tip.style.setProperty('--at', i < 0 ? 1 : i); el.classList.toggle('off', i < 0);
    for (const input of el.querySelectorAll('input')) input.checked = input.value === id;
  }
  set(value);
  return { el, set };
}

export function toggle({ id, label, value, onchange }) {
  const el = h('button', { type: 'button', id, class: 'toggle', 'aria-pressed': String(value), onclick: () => { const on = el.getAttribute('aria-pressed') !== 'true'; set(on); onchange(on); } }, label);
  const set = (on) => el.setAttribute('aria-pressed', String(on));
  return { el, set };
}

export function choice({ id, label, options, value, onchange }) {
  const el = h('select', { id, onchange: () => onchange(el.value) }, options.map(([v, t]) => h('option', { value: v }, t)));
  el.value = value;
  return { el: h('label', { class: 'pick' }, h('span', {}, label), el), set: (v) => { el.value = v; }, input: el };
}
export const swap = (node, ...kids) => fill(node, ...kids);
