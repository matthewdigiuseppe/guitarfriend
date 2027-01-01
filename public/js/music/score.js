// The score model shared by lessons, songs, imported tabs and the player.
// score = { id, title, inst, tuning, beats, bpm, bars: [{ chord, notes: [{ t, d, s, f, r?, l?, tech? }] }] }
//   t: beat inside the bar, d: length in beats, s: string (1 = thinnest), f: fret
//   r: picking finger p i m a, or pick direction d u; l: fretting finger 1-4
//   tech: h p / \ x 'mute', b for a bend with by = semitones, r for letting that bend back down, o for a harmonic
//   touched twelve frets above f; acc: lean on this one; cut: stop the string when d is up
// score.hand: how the right hand works: 'fingers' (default), 'pick', 'strum' or 'hybrid' (pick plus fingers)
// bar.shapes: every grip in a bar that changes chord more than once; bar.miss: strokes the hand makes without touching the strings; score.swing: off-beats land late
// bar.part: a name for the section that starts here; score.first: how many bars of the page come before bar one of this score
// score.pace: [[beat, rate], ...] for a piece that changes tempo. From that beat on it goes at rate times the written speed.
//   More techniques: vib shakes the note, dip and dive push it down by semitones with the vibrato arm and let it back up or leave
//   it there; grace: the fret a quick slide into this note starts from; soft: written in brackets, hardly played
import { TUNINGS, pitchAt } from './theory.js';
import { chordShape, thumbStrings } from './shapes.js';

export function makeScore(o) {
  const inst = o.inst ?? 'guitar';
  return { beats: 4, bpm: 80, tuning: TUNINGS[inst], ...o, inst, bars: o.bars.map((b) => ({ ...(b.miss ? { miss: b.miss } : {}), ...(b.shape ? { shape: b.shape } : {}), ...(b.shapes ? { shapes: b.shapes } : {}), ...(b.part ? { part: b.part } : {}), chord: b.chord ?? null, notes: [...b.notes].sort((x, y) => x.t - y.t || y.s - x.s) })) };
}

export const PATTERNS = {
  thumb: { name: 'Thumb only', treble: [] },
  pinch: { name: 'Pinch on one', treble: [[0, 'hi']] },
  answer: { name: 'Pinch and answer', treble: [[0, 'hi'], [1.5, 'mid']] },
  travis: { name: 'Travis roll', treble: [[0, 'hi'], [1.5, 'mid'], [2.5, 'hi'], [3.5, 'mid']] },
  rolling: { name: 'Rolling, no pinch', treble: [[0.5, 'mid'], [1.5, 'hi'], [2.5, 'mid'], [3.5, 'hi']] },
  busy: { name: 'Busy porch', treble: [[0, 'hi'], [0.5, 'lo'], [1.5, 'mid'], [2.5, 'hi'], [3.5, 'mid']] },
};

/** One bar of alternating-bass picking over a chord. */
export function pickBar(chord, pattern = 'travis', beats = 4, mute = false) {
  const shape = chordShape(chord);
  const thumb = thumbStrings(chord);
  if (!shape || !thumb) return { chord, notes: [] };
  const notes = [];
  const thumbOnThree = thumb.some((n) => n.s === 3);
  const treble = { hi: 1, mid: 2, lo: thumbOnThree ? 2 : 3 };
  const put = (t, which) => {
    const s = treble[which];
    const f = shape.frets[s - 1];
    if (f !== null) notes.push({ t, d: 0.5, s, f });
  };
  if (beats === 3) {
    notes.push({ t: 0, d: 1, ...thumb[0], voice: 'p' });
    if (pattern !== 'thumb') for (const t of [1, 2]) { put(t, 'mid'); put(t, 'hi'); }
    else notes.push({ t: 1, d: 1, ...thumb[1], voice: 'p' }, { t: 2, d: 1, ...thumb[1], voice: 'p' });
  } else {
    for (let b = 0; b < beats; b++) notes.push({ t: b, d: 1, ...thumb[b % 4], voice: 'p', ...(mute ? { tech: 'mute' } : {}) });
    for (const [t, which] of PATTERNS[pattern].treble) if (t < beats) put(t, which);
  }
  return { chord, notes };
}

export function pickProgression(chords, { pattern = 'travis', beats = 4, bpm = 80, mute = false, ...rest } = {}) {
  return makeScore({ inst: 'guitar', beats, bpm, ...rest, bars: chords.map((c) => pickBar(c, pattern, beats, mute)) });
}

/**
 * Put a melody on the top strings over a steady alternating thumb.
 * melody: [[midi | null, beats], ...] starting at beat 0 of the first bar. chords: one per bar, or [a, b] for a split bar.
 */
export function arrangeMelody({ melody, chords, beats = 4, thumb = true, strings = [1, 2, 3], ...rest }) {
  const open = TUNINGS.guitar;
  const bars = chords.map((c) => ({ chord: Array.isArray(c) ? c.join(' ') : c, chords: Array.isArray(c) ? c : [c], notes: [] }));
  const chordAt = (bar, t) => {
    const cs = bars[bar].chords;
    return cs[Math.min(cs.length - 1, Math.floor((t / beats) * cs.length))];
  };
  let at = 0;
  for (const [midi, len] of melody) {
    const bar = Math.floor(at / beats + 1e-9);
    const t = at - bar * beats;
    at += len;
    if (midi === null || !bars[bar]) continue;
    const shape = chordShape(chordAt(bar, t));
    let best = null;
    for (const s of strings) {
      const f = midi - open[s - 1];
      if (f < 0 || f > 7) continue;
      const cost = (shape.frets[s - 1] === f ? 0 : 1) + f * 0.35;
      if (!best || cost < best.cost) best = { cost, s, f };
    }
    if (!best) throw new Error(`Melody note ${midi} does not fit strings ${strings.join(', ')}`);
    bars[bar].notes.push({ t, d: Math.min(len, 2), s: best.s, f: best.f, voice: 'melody' });
  }
  if (thumb) {
    const started = bars.findIndex((b) => b.notes.length);
    bars.forEach((bar, i) => {
      const first = i === started && bar.notes[0]?.t > 0 ? beats : 0; // stay silent through a pickup bar
      for (let b = first; b < beats; b++) {
        if (beats === 3 && b > 0) continue;
        const walk = thumbStrings(chordAt(i, b));
        const split = bar.chords.length > 1;
        const n = walk[split ? b % 2 : b % 4];
        const clash = bar.notes.some((m) => m.s === n.s && m.t < b + 1 && m.t + m.d > b);
        const alt = clash ? walk.find((w) => w.s > n.s) ?? null : n;
        if (alt) bar.notes.push({ t: b, d: 1, s: alt.s, f: alt.f, voice: 'p' });
      }
      if (beats === 3) {
        const shape = chordShape(bar.chords[0]);
        for (const t of [1, 2]) {
          const busy = bar.notes.some((m) => m.voice === 'melody' && m.t <= t + 0.5 && m.t >= t);
          if (first || busy) continue;
          const s = [3, 2].find((x) => shape.frets[x - 1] !== null && !bar.notes.some((m) => m.s === x));
          if (s) bar.notes.push({ t, d: 1, s, f: shape.frets[s - 1] });
        }
      }
    });
  }
  return makeScore({ inst: 'guitar', beats, ...rest, bars });
}

const BASS = TUNINGS.bass;
/** Lowest comfortable place for a pitch class on the bass, within the first five frets. */
export function bassSpot(pc, prefer = 0) {
  const spots = [];
  for (const s of [4, 3, 2, 1]) for (let f = 0; f <= 5; f++) if ((BASS[s - 1] + f) % 12 === pc) spots.push({ s, f });
  return spots[Math.min(prefer, spots.length - 1)];
}

/** Country two-beat: root on one, fifth on three. Works for 4/4 and, as root-only, for waltz time. */
export function bassLine(chords, { beats = 4, bpm = 80, style = 'two', ...rest } = {}) {
  const bars = chords.map((c) => {
    const names = Array.isArray(c) ? c : [c];
    const span = beats / names.length;
    const notes = [];
    names.forEach((name, i) => {
      const shape = chordShape(name);
      const thumb = shape && thumbStrings(name);
      if (!thumb) return;
      const rootPc = (TUNINGS.guitar[thumb[0].s - 1] + thumb[0].f) % 12;
      const root = bassSpot(rootPc);
      // The fifth sits one string over and two frets up; on the thinnest string drop to the one below.
      const five = root.s > 1 ? { s: root.s - 1, f: root.f + 2 } : { s: root.s + 1, f: root.f };
      const t0 = i * span;
      if (style === 'four') for (let b = 0; b < span; b++) notes.push({ t: t0 + b, d: 1, ...(b % 4 < 2 ? root : five) });
      else if (beats === 3) notes.push({ t: t0, d: 2, ...root });
      else {
        notes.push({ t: t0, d: Math.min(2, span), ...root });
        if (span >= 4) notes.push({ t: t0 + 2, d: 2, ...five });
      }
    });
    return { chord: names.join(' '), notes };
  });
  return makeScore({ inst: 'bass', beats, bpm, ...rest, bars });
}

export const scoreBeats = (score) => score.bars.length * score.beats;
/** A harmonic touched twelve frets up sounds an octave above the fretted note. */
export const noteMidi = (score, n) => pitchAt(score.tuning, n.s, n.f) + (n.tech === 'o' ? 12 : 0);
export function flatNotes(score) {
  return score.bars.flatMap((b, i) => b.notes.map((n) => ({ ...n, bar: i, at: i * score.beats + n.t, ref: n })));
}
/** How fast the music goes at a beat, compared with the speed on the dial. */
export function paceAt(score, beat) { let rate = 1; for (const [at, r] of score.pace ?? []) { if (at > beat + 1e-6) break; rate = r; } return rate; }
/** The number printed over a bar. */
export const barNo = (score, i) => i + 1 + (score.first ?? 0);
const SLUR = new Set(['h', 'p', '/', '\\', 'r']);
export const isSlur = (n) => SLUR.has(n.tech) && n.grace === undefined; // a grace note is picked, and the slide comes after
const half = (by) => `${Math.floor(by) || ''}${by % 1 ? '½' : ''}`;
/** A sign that belongs to a whole chord is written once, over its highest note. */
export const signOwner = (n, mates) => !((n.acc && !n.tech && mates.some((m) => m.acc && m.s < n.s)) || (['vib', 'dip', 'dive'].includes(n.tech) && mates.some((m) => m.tech === n.tech && m.s < n.s)));
/** What to print for a fret. */
export const fretText = (n) => (n.tech === 'x' ? 'x' : n.soft ? `(${n.f})` : String(n.f));
/** What is written over a note, in words rather than symbols a beginner has to look up. */
export const techWord = (n) => (n.grace !== undefined ? `from ${n.grace}` : { h: 'hammer', p: 'pull', '/': 'slide', '\\': 'slide', b: `bend ${half(n.by)}`, r: 'release', o: 'harm', vib: 'shake', dip: 'dip', dive: 'dive' }[n.tech] ?? (n.acc ? '>' : null));
/** The same signs as tab books print them, for when the notes sit too close together for words. */
export const shortWord = (n) => (n.grace !== undefined ? `${n.grace}${n.grace < n.f ? '/' : '\\'}` : { h: 'h', p: 'p', '/': '/', '\\': '\\', b: `b${half(n.by)}`, r: 'r', vib: '~' }[n.tech] ?? techWord(n));
/** Strokes are drawn as arrows pointing the way the hand moves: down is toward the floor. */
export const isStroke = (r) => r === 'd' || r === 'u';
/**
 * What the ear needs on top of the written notes: a strum is swept, not struck at once (lag, in seconds),
 * and a slide starts from the note before it (from, in semitones). prev is the note a slur comes from.
 */
export function soundNotes(score) {
  const notes = flatNotes(score);
  const last = new Map();
  for (const n of notes) {
    if (n.grace !== undefined) n.from = n.grace - n.f;
    else if (isSlur(n) && last.has(n.s)) { n.prev = last.get(n.s); if (n.tech === 'r') n.from = n.prev.by ?? 0; else if (n.tech === '/' || n.tech === '\\') n.from = n.prev.f - n.f; }
    last.set(n.s, n);
  }
  for (const n of notes) {
    if (n.r !== 'd' && n.r !== 'u') continue;
    const sweep = notes.filter((m) => m.at === n.at && m.r === n.r && m.part === n.part);
    if (sweep.length < 3) continue;
    n.sweep = sweep.length;
    n.lag = sweep.filter((m) => (n.r === 'd' ? m.s > n.s : m.s < n.s)).length * 0.011;
  }
  return notes;
}
