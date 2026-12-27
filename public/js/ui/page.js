// The still view: every bar on the page at once, with a marker that moves instead of the music.
import { h, s } from './dom.js';

export function drawPage(score, { hands = 'both', width = 900, onBar }) {
  const n = score.tuning.length; const gap = 21; const top = 40; const H = top + gap * (n - 1) + 48;
  const per = width >= 1000 ? 4 : width >= 640 ? 2 : 1;
  const W = width / per; const left = 20; const bw = (W - left - 6) / score.beats;
  const showR = hands === 'both' || hands === 'right'; const showL = hands === 'both' || hands === 'left';
  const root = h('div', { class: 'page', style: { '--per': per } });
  const cells = score.bars.map((bar, i) => {
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}` });
    for (let st = 1; st <= n; st++) svg.append(s('line', { x1: 0, x2: W, y1: top + (st - 1) * gap, y2: top + (st - 1) * gap, stroke: 'var(--string)', 'stroke-width': 0.8 + st * 0.25 }));
    svg.append(s('line', { x1: 1, x2: 1, y1: top, y2: top + gap * (n - 1), stroke: 'var(--soft)', 'stroke-width': 2 }));
    if (bar.chord) svg.append(s('text', { x: left - 9, y: 20, class: 'pchord' }, bar.chord));
    svg.append(s('text', { x: W - 6, y: 20, 'text-anchor': 'end', class: 'pnum' }, i + 1));
    const head = s('rect', { x: left - 11, y: top - 13, width: 24, height: gap * (n - 1) + 26, rx: 12, class: 'phead' });
    svg.append(head);
    const marks = bar.notes.map((note) => {
      const x = left + note.t * bw; const y = top + (note.s - 1) * gap; const thumb = note.part === 'thumb';
      const stack = bar.notes.filter((m) => m.t === note.t && m.s > note.s && m.r !== note.r).length;
      const g = s('g', { class: `mark mark-${thumb ? 'thumb' : 'finger'}` },
        thumb ? s('rect', { x: x - 9.5, y: y - 9.5, width: 19, height: 19, rx: 4 }) : s('circle', { cx: x, cy: y, r: 9.8 }),
        s('text', { x, y: y + 4.6, 'text-anchor': 'middle', class: 'small' }, note.f),
        showL && note.l && note.f > 0 && s('text', { x: x + 14, y: y - 4, 'text-anchor': 'middle', class: 'pfinger' }, note.l),
        showR && note.r && s('text', { x, y: top + gap * (n - 1) + 27 + stack * 13, 'text-anchor': 'middle', class: `ppick ppick-${thumb ? 'thumb' : 'finger'}` }, note.r));
      svg.append(g);
      return { note, g };
    });
    const btn = h('button', { class: 'pbar', type: 'button', 'aria-label': `Bar ${i + 1}${bar.chord ? ', ' + bar.chord : ''}. Loop it.`, onclick: () => onBar(i) }, svg);
    root.append(btn);
    return { btn, head, marks };
  });
  let at = -1;
  return {
    el: root,
    update(beat, playing) {
      const b = Math.max(0, Math.min(cells.length - 1, Math.floor(beat / score.beats + 1e-6)));
      const t = beat - b * score.beats;
      if (b !== at) {
        cells[at]?.btn.classList.remove('on'); cells[b].btn.classList.add('on');
        if (playing) cells[b].btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        at = b;
      }
      cells[b].head.setAttribute('x', left - 12 + Math.max(0, t) * bw);
    },
  };
}
