// Strumming. A strum is just several notes at the same moment with a direction, so the player, the tab and
// the tests treat it like everything else.
import { TUNINGS, parseChord } from './theory.js';
import { chordShape, thumbStrings } from './shapes.js';
import { makeScore } from './score.js';

/** One sweep across a chord. Down starts at the thick strings; up only catches the thin ones. */
export function strum(t, shape, dir = 'd', { d = 0.5, from = dir === 'u' ? 3 : 6, to = 1, tech = null, acc = false } = {}) {
  const notes = [];
  for (let s = from; s >= to; s--) {
    const f = shape.frets[s - 1];
    if (f === null) continue;
    notes.push({ t, d, s, f, r: dir, part: 'finger', ...(shape.fingers?.[s - 1] ? { l: shape.fingers[s - 1] } : {}), ...(tech ? { tech } : {}), ...(acc ? { acc } : {}) });
  }
  return notes;
}

// bass: [beat, 'root' | 'alt'], hits: [beat, direction, 'x' for a muted chop], miss: strokes where the hand moves and touches nothing.
export const STRUMS = {
  downs: { name: 'Four downs', hits: [[0, 'd'], [1, 'd'], [2, 'd'], [3, 'd']] },
  downup: { name: 'Down, up', hits: [0, 1, 2, 3].flatMap((b) => [[b, 'd'], [b + 0.5, 'u']]) },
  island: { name: 'Down, down-up, up-down-up', hits: [[0, 'd'], [1, 'd'], [1.5, 'u'], [2.5, 'u'], [3, 'd'], [3.5, 'u']], miss: [[0.5, 'u'], [2, 'd']] },
  boom: { name: 'Boom-chuck', bass: [[0, 'root'], [2, 'alt']], hits: [[1, 'd'], [3, 'd']] },
  boomer: { name: 'Boom-chucka', bass: [[0, 'root'], [2, 'alt']], hits: [[1, 'd'], [1.5, 'u'], [3, 'd'], [3.5, 'u']], miss: [[0.5, 'u'], [2.5, 'u']] },
  chop: { name: 'Backbeat chop', hits: [[0, 'd'], [0.5, 'u'], [1, 'd', 'x'], [1.5, 'u'], [2, 'd'], [2.5, 'u'], [3, 'd', 'x'], [3.5, 'u']] },
  waltz: { name: 'Waltz', beats: 3, bass: [[0, 'root']], hits: [[1, 'd'], [2, 'd']] },
};

/** The two bass notes a strummer swaps between: the root, then the fifth where it is under the hand. */
export function bassPair(chord) {
  const walk = thumbStrings(chord);
  if (!walk) return null;
  const root = walk[0];
  const five = parseChord(chord).tones.find((t) => /5/.test(t.degree))?.pc;
  return { root, alt: walk.find((w) => (TUNINGS.guitar[w.s - 1] + w.f) % 12 === five) ?? (walk[2].s !== root.s ? walk[2] : walk[1]) };
}

export function strumBar(chord, pattern = 'boom', { shape = chordShape(chord), own = shape !== chordShape(chord) } = {}) {
  const p = STRUMS[pattern];
  if (!shape) return { chord, notes: [] };
  const pair = p.bass ? bassPair(chord) : null;
  const notes = (p.bass ?? []).map(([t, which]) => ({ t, d: 1, ...pair[which], r: 'd', part: 'thumb', ...(shape.fingers?.[pair[which].s - 1] ? { l: shape.fingers[pair[which].s - 1] } : {}) }));
  for (const [t, dir, x] of p.hits) notes.push(...strum(t, shape, dir, { from: dir === 'u' ? 3 : p.bass ? 4 : 6, tech: x ?? null }));
  return { chord, notes, ...(p.miss ? { miss: p.miss.map(([t, r]) => ({ t, r })) } : {}), ...(own ? { shape } : {}) };
}

/** shapes: { chord: shape } for chords to be held some other way than usual. */
export function strumProgression(chords, { pattern = 'boom', ...rest } = {}, shapes = {}) {
  return makeScore({ inst: 'guitar', hand: 'strum', beats: STRUMS[pattern].beats ?? 4, ...rest, bars: chords.map((c) => (Array.isArray(c) ? splitBar(c, pattern) : strumBar(c, pattern, { shape: shapes[c] }))) });
}
/** Two chords in one bar: the first half of the pattern on one, the second half on the other. */
function splitBar([a, b], pattern) {
  const x = strumBar(a, pattern); const y = strumBar(b, pattern);
  // The second chord announces itself with its own root.
  const root = bassPair(b)?.root;
  const late = y.notes.filter((n) => n.t >= 2).map((n) => (n.part === 'thumb' && n.t === 2 && root ? { ...n, ...root, l: chordShape(b).fingers?.[root.s - 1] || undefined } : n));
  return { chord: `${a} ${b}`, notes: [...x.notes.filter((n) => n.t < 2), ...late], ...(x.miss ? { miss: x.miss } : {}) };
}
