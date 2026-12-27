// Chord shapes: the ones people actually teach first, then movable barres, then a search.
import { TUNINGS, mod, parseChord, pitchClass } from './theory.js';

// Written low string to high, the way a chord box is usually typed. Second string is left-hand fingers.
const OPEN = {
  C: ['x32010', '032010'], A: ['x02220', '001230'], G: ['320003', '210003'], E: ['022100', '023100'], D: ['xx0232', '000132'],
  F: ['xx3211', '003211'], Am: ['x02210', '002310'], Em: ['022000', '023000'], Dm: ['xx0231', '000231'],
  B7: ['x21202', '021304'], C7: ['x32310', '032410'], D7: ['xx0212', '000213'], E7: ['020100', '020100'], G7: ['320001', '320001'], A7: ['x02020', '002030'],
  Am7: ['x02010', '002010'], Em7: ['020000', '020000'], Dm7: ['xx0211', '000211'], Cmaj7: ['x32000', '032000'], Fmaj7: ['xx3210', '003210'],
  Cadd9: ['x32030', '021030'], Dsus4: ['xx0233', '000134'], Dsus2: ['xx0230', '000130'], Asus4: ['x02230', '001240'],
  'G/B': ['x20033', '010034'], 'C/G': ['332010', '342010'], 'D/F#': ['200232', '100243'], 'C/E': ['xx2010', '002010'], 'F/A': ['x0321x', '003210'],
};
const MOVABLE = {
  E: { '': ['022100', '134211'], m: ['022000', '134111'], 7: ['020100', '131211'], m7: ['020000', '131111'] },
  A: { '': ['x02220', '012341'], m: ['x02210', '013421'], 7: ['x02020', '013141'], m7: ['x02010', '013121'] },
};

// Grips that start below their root, as offsets from the root's fret, thick string first. These are the swing and
// country comping shapes: no doubled notes, and muted strings where the finger next door touches them.
const X = null;
const JAZZ = [
  [6, '6', [0, X, -1, 1, 0, X], '201430'], [5, '6', [X, 0, 2, 2, 2, 2], '013333'],
  [5, '9', [X, 0, -1, 0, 0, 0], '021333'],
  [6, '13', [0, X, 0, 1, 2, X], '102340'],
  [6, 'dim7', [0, X, -1, 0, -1, X], '201310'], [5, 'dim7', [X, 0, 1, -1, 1, X], '023140'],
  [6, 'm6', [0, X, -1, 0, 0, X], '201330'],
  [5, 'm7b5', [X, 0, 1, 0, 1, X], '013240'],
  [6, 'maj7', [0, X, 1, 1, 0, X], '103420'], [5, 'maj7', [X, 0, 2, 1, 2, X], '013240'],
];

// A T is the left thumb, hooked over the top of the neck.
const toShape = (name, frets, fingers) => {
  const f = [...frets].reverse().map((c) => (c === 'x' ? null : Number(c)));
  const g = [...fingers].reverse().map((c) => (c === 'T' ? c : Number(c)));
  return { name, frets: f, fingers: g };
};
/** A shape written out by hand: grip('E7', '12 x 12 13 x x', '2 . 3 4 . .'), thick string first. */
export const grip = (name, frets, fingers) => toShape(name, frets.split(' '), fingers.split(' ').map((c) => (c === '.' ? '0' : c)));

function movable(chord) {
  const out = [];
  for (const [form, openPc] of [['E', 4], ['A', 9]]) {
    const def = MOVABLE[form][chord.quality];
    if (!def) continue;
    const at = mod(pitchClass(chord.root) - openPc, 12);
    if (at === 0) continue;
    const s = toShape(chord.name, def[0], def[1]);
    s.frets = s.frets.map((f) => (f === null ? null : f + at));
    s.barre = at;
    out.push(s);
  }
  for (const [string, quality, offs, fingers] of JAZZ) {
    if (quality !== chord.quality) continue;
    const low = Math.min(...offs.filter((o) => o !== null));
    let at = mod(pitchClass(chord.root) - TUNINGS.guitar[string - 1], 12);
    if (at + low < 1) at += 12;
    const s = toShape(chord.name, offs.map((o) => (o === null ? 'x' : at + o)), [...fingers]);
    s.barre = at + low;
    out.push(s);
  }
  return out.sort((a, b) => a.barre - b.barre);
}

function search(chord, tuning) {
  const want = chord.tones.map((t) => t.pc);
  const bassPc = pitchClass(chord.bass);
  const n = tuning.length;
  let best = null;
  for (let base = 0; base <= 9; base++) {
    const opts = tuning.map((open) => {
      const list = [null];
      if (want.includes(mod(open, 12))) list.push(0);
      for (let f = Math.max(1, base); f <= base + 3; f++) if (want.includes(mod(open + f, 12))) list.push(f);
      return list;
    });
    const walk = (i, frets) => {
      if (i < 0) {
        const played = frets.map((f, k) => [f, k]).filter(([f]) => f !== null);
        if (played.length < Math.min(4, n)) return;
        // no muted string between played ones
        const idx = played.map(([, k]) => k);
        if (Math.max(...idx) - Math.min(...idx) + 1 !== played.length) return;
        const low = played.at(-1);
        const pcs = new Set(played.map(([f, k]) => mod(tuning[k] + f, 12)));
        const missing = want.filter((p) => !pcs.has(p) && p !== mod(pitchClass(chord.root) + 7, 12)).length;
        if (missing) return;
        const fretted = played.filter(([f]) => f > 0).map(([f]) => f);
        if (fretted.length > 4) return;
        const span = fretted.length ? Math.max(...fretted) - Math.min(...fretted) : 0;
        if (span > 3) return;
        const cost = (mod(tuning[low[1]] + low[0], 12) === bassPc ? 0 : 6) + span + fretted.length * 0.8 + base * 0.5 + (n - played.length) * 0.7;
        if (!best || cost < best.cost) best = { cost, frets: [...frets] };
        return;
      }
      for (const f of opts[i]) { frets[i] = f; walk(i - 1, frets); }
    };
    walk(n - 1, Array(n).fill(null));
  }
  return best ? { name: chord.name, frets: best.frets, fingers: null } : null;
}

const cache = new Map();
/** A playable guitar shape: { name, frets[string-1], fingers[string-1] | null }. */
export function chordShape(name) {
  const chord = parseChord(name);
  if (!chord) return null;
  if (cache.has(chord.name)) return cache.get(chord.name);
  let s = null;
  if (OPEN[chord.name]) s = toShape(chord.name, ...OPEN[chord.name]);
  else if (chord.bass === chord.root) s = movable(chord)[0] ?? null;
  s ??= search(chord, TUNINGS.guitar);
  cache.set(chord.name, s);
  return s;
}
/** Other ways to play the same chord: barres up the neck, plus the first choice. */
export function chordShapes(name) {
  const chord = parseChord(name);
  if (!chord) return [];
  const first = chordShape(name);
  const rest = chord.bass === chord.root ? movable(chord) : [];
  const key = (s) => s.frets.join();
  return [first, ...rest].filter((s, i, all) => s && all.findIndex((x) => key(x) === key(s)) === i);
}
export const knownShapes = () => Object.keys(OPEN);

/**
 * Strings the thumb walks over a chord, one entry per beat.
 * Root first, then the string a player alternates to, then the fifth where it is under the hand.
 */
export function thumbStrings(name) {
  const chord = parseChord(name);
  const shape = chordShape(name);
  if (!shape) return null;
  const open = TUNINGS.guitar;
  const pcAt = (s, f) => mod(open[s - 1] + f, 12);
  const rootPc = pitchClass(chord.bass);
  let root = 0;
  for (const s of [6, 5, 4]) if (!root && shape.frets[s - 1] !== null && pcAt(s, shape.frets[s - 1]) === rootPc) root = s;
  if (!root) root = [6, 5, 4].find((s) => shape.frets[s - 1] !== null) ?? 4;
  const fret = (s) => shape.frets[s - 1];
  const fifth = mod(pitchClass(chord.root) + 7, 12);
  const openIsFifth = (s) => fret(s) === null && pcAt(s, 0) === fifth;
  let walk;
  if (root === 6) walk = fret(5) !== null || openIsFifth(5) ? [6, 4, 5, 4] : [6, 4, 6, 4];
  else if (root === 5) walk = fret(6) !== null || openIsFifth(6) ? [5, 4, 6, 4] : [5, 4, 5, 4];
  else walk = fret(5) !== null || openIsFifth(5) ? [4, 3, 5, 3] : [4, 3, 4, 3];
  return walk.map((s) => ({ s, f: fret(s) ?? 0 }));
}
