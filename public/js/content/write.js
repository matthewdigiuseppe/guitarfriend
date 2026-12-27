// A short way to write music down, used by the advanced lessons. One bar is a line of tokens, a half beat each:
//   3:4=2   third string, fourth fret, second finger (=T is the left thumb over the top)
//   +2:3    at the same moment as the note before it
//   -       let it ring     .   silence     @2.5  jump to that beat     ~1  last this many beats
// Signs after a note: p i m a or d u  which finger or stroke; H hammer, L pull, / \ slide, X dead, M damped,
//   b2 bend two frets, R release the bend, O harmonic, ! accent, * a passing note outside the key and the chord.
const TOKEN = /^(\+?)([1-6]):(\d+)(?:=([1-4T]))?(?:~([\d.]+))?((?:b[12]|[pimaduHLXMRO/\\!*])*)$/;
const TECH = { H: 'h', L: 'p', '/': '/', '\\': '\\', X: 'x', M: 'mute', R: 'r', O: 'o' };

export function line(text, { step = 0.5, beats = 4, alt = null, ...common } = {}) {
  const notes = []; let at = 0; let last = null; let turn = 0;
  const on = (t) => Math.round(t * 48) / 48; // three thirds make exactly one beat
  const stop = (t) => { for (const n of notes) if (n.open) { n.d = t - n.t; delete n.open; } };
  for (const tok of text.trim().split(/\s+/)) {
    if (tok === '-') { at = on(at + step); continue; }
    if (tok === '.') { stop(at); at = on(at + step); continue; }
    if (tok[0] === '@') { at = Number(tok.slice(1)); continue; }
    const m = TOKEN.exec(tok);
    if (!m) throw new Error(`Cannot read "${tok}" in "${text}"`);
    const [, same, s, f, l, d, signs] = m;
    const t = same ? last : at;
    if (!same) stop(t);
    const n = { t, s: Number(s), f: Number(f), ...common, ...(l ? { l: l === 'T' ? 'T' : Number(l) } : {}) };
    for (const [sign] of signs.matchAll(/b[12]|./g)) {
      if (sign[0] === 'b') { n.tech = 'b'; n.by = Number(sign[1]); }
      else if (TECH[sign]) n.tech = TECH[sign];
      else if (sign === '!') n.acc = true;
      else if (sign === '*') n.pass = true;
      else { n.r = sign; if (sign === 'p') n.voice = 'p'; }
    }
    if (alt && !n.r && !(n.tech && 'hp/\\r'.includes(n.tech))) n.r = alt[turn++ % alt.length];
    if (d) n.d = Number(d); else n.open = true;
    notes.push(n);
    if (!same) { last = at; at = on(at + (d ? n.d : step)); }
  }
  stop(beats);
  return notes;
}

/** One bar of a single line. */
export const bar = (chord, text, opts) => ({ chord, notes: line(text, opts) });
/** One bar in two voices: the thumb on every beat, and what the fingers do above it, a half beat at a time. */
export const two = (chord, thumb, fingers, opts = {}) => ({ chord, notes: [...line(thumb, { step: 1, voice: 'p', ...opts.thumb }), ...line(fingers, opts)] });

/** Turn even eighth notes into a shuffle: the second one arrives two thirds of the way through the beat. */
export function swung(score) {
  const late = (t) => (Math.abs(t % 1 - 0.5) < 1e-6 ? Math.floor(t) + 2 / 3 : t);
  return { ...score, swing: true, bars: score.bars.map((b) => ({ ...b, ...(b.miss ? { miss: b.miss.map((m) => ({ ...m, t: late(m.t) })) } : {}), notes: b.notes.map((n) => ({ ...n, t: late(n.t), d: late(n.t + n.d) - late(n.t) })) })) };
}
