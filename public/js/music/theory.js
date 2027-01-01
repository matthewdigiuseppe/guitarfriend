// Notes, scales, chords and Nashville numbers. Pure functions, no DOM.
// Strings are numbered the way players number them: 1 is the thinnest.

export const TUNINGS = {
  guitar: [64, 59, 55, 50, 45, 40], // e B G D A E
  bass: [43, 38, 33, 28], // G D A E
};
export const STRING_NAMES = { guitar: ['E', 'B', 'G', 'D', 'A', 'E'], bass: ['G', 'D', 'A', 'E'] };

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];

export const mod = (n, m) => ((n % m) + m) % m;

export function pitchClass(name) {
  const m = /^([A-G])([#b]*)$/.exec(name);
  if (!m) return null;
  let pc = LETTER_PC[m[1]];
  for (const c of m[2]) pc += c === '#' ? 1 : -1;
  return mod(pc, 12);
}

export const midiToFreq = (m) => 440 * 2 ** ((m - 69) / 12);
export const freqToMidi = (f) => 69 + 12 * Math.log2(f / 440);
export const pitchAt = (tuning, string, fret) => tuning[string - 1] + fret;

/** Spell the note sitting on a scale degree such as "b3" above a root, using the right letter. */
export function noteFromDegree(root, degree) {
  const m = /^([b#]*)(\d+)$/.exec(degree);
  const idx = (Number(m[2]) - 1) % 7;
  let target = MAJOR_STEPS[idx];
  for (const c of m[1]) target += c === '#' ? 1 : -1;
  target = mod(pitchClass(root) + target, 12);
  const letter = LETTERS[(LETTERS.indexOf(root[0]) + idx) % 7];
  const diff = mod(target - LETTER_PC[letter] + 6, 12) - 6;
  return letter + (diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff));
}

export function degreeSemitones(degree) {
  const m = /^([b#]*)(\d+)$/.exec(degree);
  let v = MAJOR_STEPS[(Number(m[2]) - 1) % 7];
  for (const c of m[1]) v += c === '#' ? 1 : -1;
  return mod(v, 12);
}

export const SCALES = {
  major: { name: 'Major', degrees: ['1', '2', '3', '4', '5', '6', '7'], feel: 'The parent scale. Every number in Nashville charts counts from here.' },
  'major pentatonic': { name: 'Major pentatonic', degrees: ['1', '2', '3', '5', '6'], feel: 'The country lead sound. Five notes, none of them wrong over a major chord.' },
  country: { name: 'Country (major pentatonic + b3)', degrees: ['1', '2', 'b3', '3', '5', '6'], feel: 'Slide the b3 into the 3. That one move is most of the twang.' },
  mixolydian: { name: 'Mixolydian', degrees: ['1', '2', '3', '4', '5', '6', 'b7'], feel: 'Major with a flat 7. Fits any chord written with a 7, such as D7.' },
  minor: { name: 'Natural minor', degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'], feel: 'The minor parent scale. Shares its notes with the major key three frets up.' },
  'minor pentatonic': { name: 'Minor pentatonic', degrees: ['1', 'b3', '4', '5', 'b7'], feel: 'Rock and blues box. On bass it is where most riffs live.' },
  blues: { name: 'Blues', degrees: ['1', 'b3', '4', 'b5', '5', 'b7'], feel: 'Minor pentatonic plus the b5. Pass through that note, do not sit on it.' },
  dorian: { name: 'Dorian', degrees: ['1', '2', 'b3', '4', '5', '6', 'b7'], feel: 'Minor with a brighter 6. Many old mountain tunes use it.' },
};

export function scaleNotes(root, scale) {
  const s = SCALES[scale];
  if (!s || pitchClass(root) === null) return null;
  return s.degrees.map((d) => ({ degree: d, name: noteFromDegree(root, d), pc: mod(pitchClass(root) + degreeSemitones(d), 12) }));
}

export const CHORD_TYPES = {
  '': ['1', '3', '5'],
  m: ['1', 'b3', '5'],
  7: ['1', '3', '5', 'b7'],
  maj7: ['1', '3', '5', '7'],
  m7: ['1', 'b3', '5', 'b7'],
  6: ['1', '3', '5', '6'],
  m6: ['1', 'b3', '5', '6'],
  9: ['1', '3', '5', 'b7', '9'],
  13: ['1', '3', '5', 'b7', '13'],
  add9: ['1', '3', '5', '9'],
  sus2: ['1', '2', '5'],
  sus4: ['1', '4', '5'],
  '7sus4': ['1', '4', '5', 'b7'],
  dim: ['1', 'b3', 'b5'],
  dim7: ['1', 'b3', 'b5', 'bb7'],
  m7b5: ['1', 'b3', 'b5', 'b7'],
  aug: ['1', '3', '#5'],
  5: ['1', '5'],
  '7b9': ['1', '3', '5', 'b7', 'b9'],
};

const QUALITY_ALIASES = {
  maj: '', M: '', major: '', min: 'm', mi: 'm', minor: 'm', '-': 'm', M7: 'maj7', Maj7: 'maj7', ma7: 'maj7',
  min7: 'm7', '-7': 'm7', dom7: '7', sus: 'sus4', '7sus': '7sus4', '°': 'dim', o: 'dim', '°7': 'dim7', o7: 'dim7', '+': 'aug',
  '(add9)': 'add9', add2: 'add9', 2: 'sus2', 4: 'sus4', 'ø': 'm7b5',
};

export function parseChord(name) {
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(String(name).trim().replace(/♯/g, '#').replace(/♭/g, 'b'));
  if (!m) return null;
  let q = m[2];
  if (q in QUALITY_ALIASES) q = QUALITY_ALIASES[q];
  if (!(q in CHORD_TYPES)) return null;
  const root = m[1];
  const tones = CHORD_TYPES[q].map((d) => ({ degree: d, name: noteFromDegree(root, d), pc: mod(pitchClass(root) + degreeSemitones(d), 12) }));
  return { name: root + q + (m[3] ? '/' + m[3] : ''), root, quality: q, bass: m[3] || root, tones };
}

const QUALITY_WORDS = {
  '': 'major', m: 'minor', 7: 'seven', maj7: 'major seven', m7: 'minor seven', 6: 'six', m6: 'minor six', 9: 'nine', 13: 'thirteen', add9: 'add nine',
  sus2: 'sus two', sus4: 'sus four', '7sus4': 'seven sus four', dim: 'diminished', dim7: 'diminished seven', m7b5: 'half diminished', aug: 'augmented', 5: 'five', '7b9': 'seven flat nine',
};
export function chordInWords(name) {
  const c = parseChord(name);
  if (!c) return name;
  const say = (n) => n.replace('#', ' sharp').replace('b', ' flat');
  return `${say(c.root)} ${QUALITY_WORDS[c.quality]}${c.bass !== c.root ? ' over ' + say(c.bass) : ''}`;
}

export const KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
const DIATONIC = ['', 'm', 'm', '', '', 'm', 'dim'];
export const NUMBER_ROLES = ['home', 'passing minor', 'soft minor', 'away', 'pull', 'sad home', 'tension'];

export function keyChords(key) {
  return ['1', '2', '3', '4', '5', '6', '7'].map((d, i) => ({
    number: d + (DIATONIC[i] === 'm' ? 'm' : DIATONIC[i] === 'dim' ? 'dim' : ''),
    chord: noteFromDegree(key, d) + DIATONIC[i],
    role: NUMBER_ROLES[i],
  }));
}

/** Nashville number for a chord in a key: Am in G is "2m". */
export function toNashville(chord, key) {
  const c = parseChord(chord);
  if (!c) return null;
  const semis = mod(pitchClass(c.root) - pitchClass(key), 12);
  const names = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
  const bass = c.bass !== c.root ? '/' + names[mod(pitchClass(c.bass) - pitchClass(key), 12)] : '';
  return names[semis] + c.quality + bass;
}

export function fromNashville(number, key) {
  const m = /^([b#]?[1-7])(.*)$/.exec(String(number).trim().replace(/-$/, 'm'));
  if (!m || !(m[2] in CHORD_TYPES)) return null;
  return noteFromDegree(key, m[1]) + m[2];
}

export function transposeChord(chord, fromKey, toKey) {
  const c = parseChord(chord);
  if (!c) return chord;
  const move = (n) => {
    const semis = mod(pitchClass(n) - pitchClass(fromKey), 12);
    const letterSteps = mod(LETTERS.indexOf(n[0]) - LETTERS.indexOf(fromKey[0]), 7);
    const natural = MAJOR_STEPS[letterSteps];
    const diff = mod(semis - natural + 6, 12) - 6;
    return noteFromDegree(toKey, (diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff)) + (letterSteps + 1));
  };
  return move(c.root) + c.quality + (c.bass !== c.root ? '/' + move(c.bass) : '');
}

/** Which open-position key shapes reach this key, and at which capo fret. */
export function capoOptions(key) {
  return ['C', 'G', 'D', 'A', 'E']
    .map((shape) => ({ shape, capo: mod(pitchClass(key) - pitchClass(shape), 12) }))
    .filter((o) => o.capo <= 7)
    .sort((a, b) => a.capo - b.capo);
}

/** Best-guess key for a list of chords: most chords diatonic, first and last weighted as home. */
export function guessKey(chords) {
  const parsed = chords.map(parseChord).filter(Boolean);
  if (!parsed.length) return 'C';
  let best = ['C', -1];
  for (const key of KEYS) {
    const set = keyChords(key).map((k) => parseChord(k.chord));
    let score = 0;
    for (const c of parsed) {
      const hit = set.find((k) => pitchClass(k.root) === pitchClass(c.root));
      if (hit) score += (hit.quality[0] === 'm') === (c.quality[0] === 'm' && c.quality !== 'maj7') ? 1 : 0.35;
      if (c.quality === '7' && pitchClass(c.root) === mod(pitchClass(key) + 7, 12)) score += 0.6;
    }
    const home = pitchClass(key);
    if (pitchClass(parsed[0].root) === home) score += 1;
    if (pitchClass(parsed.at(-1).root) === home) score += 1;
    if (score > best[1]) best = [key, score];
  }
  return best[0];
}

/** Every place a set of pitch classes appears on the neck. */
export function neckPositions(tuning, pcs, from = 0, to = 15) {
  const out = [];
  tuning.forEach((open, i) => {
    for (let f = from; f <= to; f++) {
      const hit = pcs.find((p) => p.pc === mod(open + f, 12));
      if (hit) out.push({ s: i + 1, f, ...hit });
    }
  });
  return out;
}

/** Name the chord formed by a set of midi pitches (lowest first counts as bass). */
export function nameChord(midis) {
  if (midis.length < 2) return null;
  const sorted = [...midis].sort((a, b) => a - b);
  const pcs = [...new Set(sorted.map((m) => mod(m, 12)))];
  const bass = mod(sorted[0], 12);
  const names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  let best = null;
  for (const rootPc of pcs) {
    for (const [q, degs] of Object.entries(CHORD_TYPES)) {
      const want = degs.map((d) => mod(rootPc + degreeSemitones(d), 12));
      if (!pcs.every((p) => want.includes(p))) continue;
      const missing = want.filter((p) => !pcs.includes(p)).length;
      if (missing > (degs.length > 3 ? 1 : 0)) continue;
      const cost = missing * 2 + (rootPc === bass ? 0 : 1.5) + degs.length * 0.1 + Object.keys(CHORD_TYPES).indexOf(q) * 0.01;
      if (!best || cost < best.cost) best = { cost, name: names[rootPc] + q + (rootPc === bass ? '' : '/' + names[bass]) };
    }
  }
  return best?.name ?? null;
}
