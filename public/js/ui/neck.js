// A maple neck, drawn lying down the way tab is written: thinnest string on top.
import { s } from './dom.js';
import { TUNINGS, STRING_NAMES } from '../music/theory.js';

const DOTS = [3, 5, 7, 9, 15, 17];
/**
 * marks: [{ s, f, label, kind }]  kind: root | tone | scale | ghost | thumb | finger
 * onTap(s, f) makes every spot on the neck playable.
 */
export function drawNeck({ inst = 'guitar', from = 0, to = 12, marks = [], onTap = null, label = 'Neck', width = 900, rowH = 34 }) {
  const strings = TUNINGS[inst].length;
  const nut = from === 0;
  const left = 34; const frets = to - Math.max(from, 1) + 1;
  const cell = (width - left - 10) / frets;
  const top = 12; const H = top * 2 + rowH * (strings - 1) + 24;
  const y = (st) => top + 6 + (st - 1) * rowH;
  const first = Math.max(from, 1);
  const x = (f) => (f === 0 ? left * 0.46 : left + (f - first + 0.5) * cell);
  const bottom = y(strings) + top + 2;
  const g = s('svg', { viewBox: `0 0 ${width} ${H}`, class: 'neck', role: onTap ? 'group' : 'img', 'aria-label': label });
  g.append(s('rect', { x: left, y: 2, width: width - left, height: bottom, fill: 'var(--maple)' }));
  // two quiet lines of grain
  g.append(s('path', { d: `M${left} ${bottom * 0.3}C${width * 0.4} ${bottom * 0.22} ${width * 0.6} ${bottom * 0.42} ${width} ${bottom * 0.3}M${left} ${bottom * 0.72}C${width * 0.3} ${bottom * 0.8} ${width * 0.7} ${bottom * 0.62} ${width} ${bottom * 0.7}`, fill: 'none', stroke: 'var(--grain)', 'stroke-width': 5 }));
  const mid = (y(1) + y(strings)) / 2;
  for (let f = first; f <= to; f++) {
    if (DOTS.includes(f)) g.append(s('circle', { cx: x(f), cy: mid, r: 7, fill: 'var(--dot)' }));
    if (f === 12) g.append(s('circle', { cx: x(f), cy: mid - rowH, r: 7, fill: 'var(--dot)' }), s('circle', { cx: x(f), cy: mid + rowH, r: 7, fill: 'var(--dot)' }));
    g.append(s('rect', { x: left + (f - first + 1) * cell - 2, y: 2, width: 4, height: bottom, fill: 'var(--fret)' }));
    if (DOTS.includes(f) || f === 12 || f === first) g.append(s('text', { x: x(f), y: H - 2, 'text-anchor': 'middle', class: 'neck-num' }, f));
  }
  if (nut) g.append(s('rect', { x: left - 6, y: 2, width: 8, height: bottom, fill: 'var(--nut)' }));
  for (let st = 1; st <= strings; st++) {
    const w = inst === 'bass' ? 2.4 + st * 0.9 : 0.9 + st * 0.45;
    g.append(s('line', { x1: nut ? 0 : left, x2: width, y1: y(st), y2: y(st), stroke: 'var(--string)', 'stroke-width': w }));
  }
  for (const m of marks) {
    if (m.f !== 0 && (m.f < first || m.f > to)) continue;
    if (m.f === 0 && !nut) continue;
    const cx = x(m.f); const cy = y(m.s); const r = Math.min(14, cell * 0.44, rowH * 0.44);
    const shape = m.kind === 'thumb' ? s('rect', { x: cx - r, y: cy - r, width: r * 2, height: r * 2, rx: r * 0.35 }) : s('circle', { cx, cy, r });
    g.append(s('g', { class: `mark mark-${m.kind ?? 'scale'}`, 'data-pc': m.pc ?? '', 'data-at': `${m.s}-${m.f}` }, shape, m.label != null && s('text', { x: cx, y: cy + 5, 'text-anchor': 'middle' }, m.label)));
  }
  if (onTap) {
    for (let st = 1; st <= strings; st++) for (let f = nut ? 0 : first; f <= to; f++) {
      const w = f === 0 ? left : cell;
      g.append(s('rect', { x: x(f) - w / 2, y: y(st) - rowH / 2, width: w, height: rowH, fill: 'transparent', class: 'tap', onpointerdown: () => onTap(st, f) }));
    }
  }
  return g;
}

/** The usual upright chord box, thick string on the left, finger numbers in the dots. */
export function chordBox({ name, frets, fingers }, { size = 148 } = {}) {
  const n = frets.length;
  const used = frets.filter((f) => f > 0);
  const base = Math.max(...used, 0) <= 4 ? 1 : Math.min(...used);
  const W = 120; const H = 146; const gx = 20; const gy = 26; const dx = (W - gx * 2) / (n - 1); const dy = 27;
  const X = (st) => gx + (n - st) * dx;
  const g = s('svg', { viewBox: `0 0 ${W} ${H}`, width: size, class: 'box', role: 'img', 'aria-label': describeShape(name, frets, fingers) });
  g.append(s('rect', { x: gx, y: gy, width: W - gx * 2, height: dy * 4, fill: 'var(--maple)' }));
  for (let i = 0; i <= 4; i++) g.append(s('line', { x1: gx - 1, x2: W - gx + 1, y1: gy + i * dy, y2: gy + i * dy, stroke: i === 0 && base === 1 ? 'var(--ink)' : 'var(--fret)', 'stroke-width': i === 0 && base === 1 ? 5 : 2 }));
  if (base > 1) g.append(s('text', { x: 4, y: gy + dy * 0.68, class: 'neck-num' }, base));
  for (let st = 1; st <= n; st++) g.append(s('line', { x1: X(st), x2: X(st), y1: gy, y2: gy + dy * 4, stroke: 'var(--string)', 'stroke-width': 1 + st * 0.25 }));
  // One finger across several strings at one fret is a barre.
  const bars = new Map();
  if (fingers) frets.forEach((f, i) => { if (f > 0 && fingers[i]) { const k = `${fingers[i]}@${f}`; bars.set(k, [...(bars.get(k) ?? []), i + 1]); } });
  for (const [k, sts] of bars) if (sts.length > 1) { const f = Number(k.split('@')[1]); g.append(s('line', { x1: X(Math.min(...sts)), x2: X(Math.max(...sts)), y1: gy + (f - base + 0.5) * dy, y2: gy + (f - base + 0.5) * dy, stroke: 'var(--finger)', 'stroke-width': 17, 'stroke-linecap': 'round' })); }
  frets.forEach((f, i) => {
    const cx = X(i + 1);
    if (f === null) g.append(s('path', { d: `M${cx - 4} ${gy - 15}l8 8m0-8l-8 8`, stroke: 'var(--ink)', 'stroke-width': 2 }));
    else if (f === 0) g.append(s('circle', { cx, cy: gy - 11, r: 4.5, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2 }));
    else g.append(s('g', { class: 'mark mark-finger' }, s('circle', { cx, cy: gy + (f - base + 0.5) * dy, r: 8.6 }), fingers?.[i] && s('text', { x: cx, y: gy + (f - base + 0.5) * dy + 4.4, 'text-anchor': 'middle', class: 'small' }, fingers[i])));
  });
  return g;
}
const FINGER = { 1: 'index', 2: 'middle', 3: 'ring', 4: 'little' };
const ORD = { 1: 'first', 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth' };
export function describeShape(name, frets, fingers) {
  const parts = [];
  for (let i = frets.length - 1; i >= 0; i--) if (frets[i] > 0) parts.push(`${fingers?.[i] === 'T' ? 'thumb over the top' : fingers?.[i] ? FINGER[fingers[i]] + ' finger' : 'a finger'} on fret ${frets[i]} of the ${ORD[i + 1]} string`);
  const mute = frets.map((f, i) => (f === null ? ORD[i + 1] : null)).filter(Boolean).reverse();
  return `${name}: ${parts.join(', ') || 'all strings open'}${mute.length ? `. Skip the ${mute.join(' and ')} string${mute.length > 1 ? 's' : ''}` : ''}.`;
}
export const stringNames = (inst) => STRING_NAMES[inst];
