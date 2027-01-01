// Long pieces, a section at a time. A section is a real piece of its own: it has its own speed, its own progress and its
// own turn in the daily plan. Neighbours can be joined, and in the end the whole thing is one piece again.
import { paceAt, soundNotes } from './score.js';

const LONG = 16; const CUT = 8; // bars: longer pieces without names for their parts are cut every eight

/** [{ n, name, from, to }] with from and to as bar indexes, or null when there is nothing to gain from cutting it up. */
export function sectionsOf(score) {
  const total = score.bars.length; const starts = [];
  score.bars.forEach((b, i) => { if (b.part || i === 0) starts.push({ name: b.part ?? 'Opening', from: i }); });
  if (starts.length < 2) {
    if (total <= LONG) return null;
    starts.length = 0;
    for (let i = 0; i < total; i += CUT) if (i === 0 || total - i >= CUT / 2) starts.push({ name: null, from: i });
  } else if (total <= CUT) return null;
  return starts.map((x, i) => ({ n: i + 1, name: x.name, from: x.from, to: (starts[i + 1]?.from ?? total) - 1 }));
}

/** Bars from..to of a score as a score. It keeps the bar numbers of the page, and its first bar sets the tempo. */
export function cutScore(score, from, to) {
  const { beats } = score; const a = from * beats; const b = (to + 1) * beats; const base = paceAt(score, a);
  const pace = score.pace && [[0, 1], ...score.pace.filter(([at]) => at > a && at < b).map(([at, rate]) => [at - a, rate / base])];
  // A hammer-on or a slide out of the bar before has nothing to come from when you start here, so it is picked.
  const loose = new Set(soundNotes(score).filter((n) => n.prev && n.grace === undefined && n.at >= a && n.prev.at < a).map((n) => n.ref));
  const bars = score.bars.slice(from, to + 1).map((bar) => ({ ...bar, notes: bar.notes.map((n) => { if (!loose.has(n)) return n; const { tech, ...rest } = n; return rest; }) }));
  const { pace: _, ...rest } = score;
  return { ...rest, bars, first: (score.first ?? 0) + from, ...(pace?.length > 1 ? { pace } : {}) };
}

export const sectionId = (base, a, b = a) => `${base}--sec${a}${b > a ? `-${b}` : ''}`;
/** "x--sec2-3" -> { base: 'x', from: 2, to: 3 }. A plain id comes back with no from. */
export function readSection(id) {
  const m = /^(.+)--sec(\d+)(?:-(\d+))?$/.exec(id);
  return m ? { base: m[1], from: Number(m[2]), to: Number(m[3] ?? m[2]) } : { base: id };
}

/** Everything there is to learn in a piece, in order: each section, then the seam with the one before it, and last of all the lot. */
export function ladder(item) {
  const { base, sections } = item;
  return [...sections.flatMap(({ n }) => (n === 1 ? [sectionId(base, 1)] : [sectionId(base, n), sectionId(base, n - 1, n)])), base];
}
