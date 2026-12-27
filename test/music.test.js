import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/js/music/theory.js';
import { chordShape, knownShapes, thumbStrings } from '../public/js/music/shapes.js';
import { fingerScore, annotate, refret, handShapes, frames, explain } from '../public/js/music/fingering.js';
import { makeScore, pickProgression, noteMidi, PATTERNS, flatNotes } from '../public/js/music/score.js';
import { SONGS } from '../public/js/content/songs.js';
import { COURSES, GUITAR_COURSE, BASS_COURSE } from '../public/js/content/lessons.js';

const names = (root, scale) => T.scaleNotes(root, scale).map((n) => n.name).join(' ');

test('scales are spelled the way a book would spell them', () => {
  assert.equal(names('G', 'major'), 'G A B C D E F#');
  assert.equal(names('Eb', 'major'), 'Eb F G Ab Bb C D');
  assert.equal(names('F#', 'minor'), 'F# G# A B C# D E');
  assert.equal(names('A', 'blues'), 'A C D Eb E G');
  assert.equal(names('G', 'country'), 'G A Bb B D E');
  assert.equal(names('Gb', 'major'), 'Gb Ab Bb Cb Db Eb F');
});

test('Nashville numbers convert both ways', () => {
  assert.equal(T.toNashville('Am', 'G'), '2m');
  assert.equal(T.toNashville('D7', 'G'), '57');
  assert.equal(T.fromNashville('6m', 'C'), 'Am');
  assert.equal(T.fromNashville('4', 'Bb'), 'Eb');
  assert.deepEqual(T.keyChords('D').map((c) => c.chord), ['D', 'Em', 'F#m', 'G', 'A', 'Bm', 'C#dim']);
});

test('transposing keeps sensible spelling', () => {
  assert.equal(T.transposeChord('F#m', 'D', 'C'), 'Em');
  assert.equal(T.transposeChord('G/B', 'C', 'A'), 'E/G#');
  assert.equal(T.transposeChord('Bb', 'F', 'G'), 'C');
});

test('key guessing and chord naming', () => {
  assert.equal(T.guessKey(['G', 'C', 'D7', 'G']), 'G');
  assert.equal(T.guessKey(['C', 'Am', 'F', 'G7', 'C']), 'C');
  assert.equal(T.nameChord([48, 52, 55, 60, 64]), 'C');
  assert.equal(T.nameChord([47, 50, 55, 62]), 'G/B');
  assert.equal(T.nameChord([45, 52, 57, 60, 64]), 'Am');
});

test('capo advice: B flat is G shapes at 3', () => {
  assert.ok(T.capoOptions('Bb').some((o) => o.shape === 'G' && o.capo === 3));
});

const pcsOf = (shape) => new Set(shape.frets.map((f, i) => (f === null ? null : (T.TUNINGS.guitar[i] + f) % 12)).filter((x) => x !== null));

test('every written chord shape contains only its own notes, and its third', () => {
  for (const name of knownShapes()) {
    const chord = T.parseChord(name);
    const pcs = pcsOf(chordShape(name));
    const want = new Set([...chord.tones.map((t) => t.pc), T.pitchClass(chord.bass)]);
    for (const p of pcs) assert.ok(want.has(p), `${name} contains a stray note`);
    if (chord.tones[1].degree.includes('3')) assert.ok(pcs.has(chord.tones[1].pc), `${name} is missing its third`);
  }
});

test('any chord in any key gets a playable shape with the right notes', () => {
  for (const root of ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
    for (const q of Object.keys(T.CHORD_TYPES)) {
      const shape = chordShape(root + q);
      assert.ok(shape, `no shape for ${root}${q}`);
      const want = new Set(T.parseChord(root + q).tones.map((t) => t.pc));
      for (const p of pcsOf(shape)) assert.ok(want.has(p), `${root}${q} has a stray note`);
      const hands = handShapes(shape.frets.map((f, i) => ({ s: i + 1, f })).filter((n) => n.f !== null));
      if (shape.frets.some((f) => f > 0)) assert.ok(hands.length, `${root}${q} cannot be fingered`);
    }
  }
});

test('thumb patterns are the traditional ones', () => {
  const walk = (c) => thumbStrings(c).map((x) => x.s).join('');
  assert.equal(walk('G'), '6454');
  assert.equal(walk('E'), '6454');
  assert.equal(walk('C'), '5454');
  assert.equal(walk('Am'), '5464');
  assert.equal(walk('D'), '4353');
});

test('fingering engine recovers textbook open-chord fingerings', () => {
  for (const name of ['C', 'A', 'G', 'E', 'D', 'Am', 'Em', 'Dm', 'E7', 'D7', 'B7', 'C7']) {
    const shape = chordShape(name);
    const notes = shape.frets.map((f, i) => ({ s: i + 1, f, t: 0, d: 4 })).filter((n) => n.f !== null);
    const { fingers } = fingerScore(makeScore({ bars: [{ chord: name, notes }] }));
    for (const [n, g] of fingers) assert.equal(g, shape.fingers[n.s - 1], `${name} string ${n.s}`);
  }
});

test('without a chord name it still finds C, A minor and D from the notes alone', () => {
  for (const name of ['C', 'Am', 'D', 'E', 'Dm']) {
    const shape = chordShape(name);
    const notes = shape.frets.map((f, i) => ({ s: i + 1, f, t: 0, d: 4 })).filter((n) => n.f !== null);
    const { fingers } = fingerScore(makeScore({ bars: [{ chord: null, notes }] }));
    for (const [n, g] of fingers) assert.equal(g, shape.fingers[n.s - 1], `${name} string ${n.s}`);
  }
});

test('position playing: a G major scale at the second fret uses one finger per fret', () => {
  const line = [[6, 3], [6, 5], [5, 2], [5, 3], [5, 5], [4, 2], [4, 4], [4, 5]];
  const score = makeScore({ beats: 8, bars: [{ chord: null, notes: line.map(([s, f], t) => ({ s, f, t, d: 1 })) }] });
  const { fingers } = fingerScore(score);
  for (const [n, g] of fingers) assert.equal(g, n.f - 1, `string ${n.s} fret ${n.f}`);
});

test('refret finds an easier home for an awkward line and keeps every pitch', () => {
  const awkward = makeScore({ bars: [{ chord: null, notes: [{ t: 0, d: 1, s: 2, f: 1 }, { t: 1, d: 1, s: 3, f: 9 }, { t: 2, d: 1, s: 1, f: 1 }, { t: 3, d: 1, s: 4, f: 10 }] }] });
  const r = refret(awkward);
  assert.ok(r && r.after < r.before);
  assert.deepEqual(flatNotes(r.score).map((n) => noteMidi(r.score, n)), flatNotes(awkward).map((n) => noteMidi(awkward, n)));
});

const everything = [
  ...COURSES.flatMap((c) => c.lessons.map((l) => [l.id, l.score, l.adv || c.unit === 'licks' ? 15 : c.id === 'lead' ? 10 : 7])),
  ...SONGS.flatMap((s) => ['guitar', 'strum', 'pick', 'bass'].filter((k) => s[k]).map((k) => [`${s.id} ${k}`, s[k], 7])),
];

test('all built-in material is playable, in time and within the neck', () => {
  for (const [id, score, top] of everything) {
    const a = annotate(score);
    assert.deepEqual(a.report.impossible, [], `${id} has an unplayable spot`);
    for (const f of frames(score)) assert.ok(f.notes.size <= score.tuning.length);
    for (const bar of a.bars) {
      const seen = new Set();
      for (const n of bar.notes) {
        assert.ok(n.t >= 0 && n.t < score.beats, `${id}: note outside the bar`);
        assert.ok(n.s >= 1 && n.s <= score.tuning.length && n.f >= 0 && n.f <= top, `${id}: ${n.s}/${n.f}`);
        assert.ok(!seen.has(n.t + ':' + n.s), `${id}: two notes on string ${n.s} at beat ${n.t}`);
        seen.add(n.t + ':' + n.s);
        if (n.f > 0) assert.ok((n.l >= 1 && n.l <= 4) || n.l === 'T', `${id}: fretted note without a finger`);
        else assert.equal(n.l, null);
      }
    }
    assert.ok(explain(a).length > 10);
  }
});

test('lesson notes belong to the chord named above them, apart from marked passing notes', () => {
  const passing = new Set(['g9', 'g10', 'g11', 'g12', 'b6', 'b7', 'b8']);
  for (const l of [...GUITAR_COURSE, ...BASS_COURSE]) {
    if (passing.has(l.id)) continue;
    for (const bar of l.score.bars) {
      if (!bar.chord) continue;
      const tones = T.parseChord(bar.chord).tones.map((t) => t.pc);
      for (const n of bar.notes) assert.ok(tones.includes(noteMidi(l.score, n) % 12), `${l.id} ${bar.chord}: string ${n.s} fret ${n.f}`);
    }
  }
});

test('the picking hand: thumb on the beat, fingers off it, no finger on two strings at once', () => {
  for (const pattern of Object.keys(PATTERNS)) {
    const a = annotate(pickProgression(['C', 'G', 'D', 'E'], { pattern }));
    for (const bar of a.bars) {
      for (const n of bar.notes) {
        if (n.part === 'thumb') assert.ok(Number.isInteger(n.t));
        const twin = bar.notes.find((m) => m !== n && m.t === n.t && m.r === n.r);
        assert.ok(!twin, `${pattern} ${bar.chord}: ${n.r} asked to pick two strings at once`);
      }
      assert.equal(bar.notes.filter((n) => n.part === 'thumb').length, 4);
    }
  }
});

test('melodies match the sources they were checked against', () => {
  // Scale steps above the keynote, from the engraved versions on Wikipedia and Wikibooks.
  const top = (id, bars) => SONGS.find((s) => s.id === id).guitar.bars.slice(0, bars).flatMap((b) => b.notes.filter((n) => n.voice === 'melody')).map((n) => T.TUNINGS.guitar[n.s - 1] + n.f);
  assert.deepEqual(top('red-river', 5).map((m) => m - 60), [-5, 0, 4, 4, 4, 4, 2, 4, 2, 0, 4, 4, 4, 0, 4, 7, 5, 4, 2, 7, 5]);
  assert.deepEqual(top('susanna', 5).map((m) => m - 55), [0, 2, 4, 7, 7, 9, 7, 4, 0, 2, 4, 4, 2, 0, 2, 0, 2]);
});

test('bass picks strictly alternate', () => {
  for (const l of BASS_COURSE) {
    const r = annotate(l.score).bars.flatMap((b) => b.notes.map((n) => n.r));
    for (let i = 1; i < r.length; i++) assert.notEqual(r[i], r[i - 1], `${l.id} note ${i}`);
  }
});

test('chord changes keep the usual fingering: no little finger on C after G', () => {
  for (const chords of [['G', 'C', 'D', 'G'], ['C', 'Am', 'C', 'Am'], ['G', 'Em', 'C', 'D'], ['E', 'A', 'B7', 'E'], ['C', 'Fmaj7', 'G7', 'C']]) {
    const a = annotate(pickProgression(chords, { pattern: 'travis' }));
    for (const bar of a.bars) {
      const shape = chordShape(bar.chord);
      for (const n of bar.notes) if (n.f > 0) assert.equal(n.l, shape.fingers[n.s - 1], `${chords.join('-')}: ${bar.chord} string ${n.s}`);
    }
  }
});

test('walking notes stay under the hand: second fret is not a little-finger job', () => {
  const walk = annotate(GUITAR_COURSE.find((l) => l.id === 'g10').score);
  for (const bar of walk.bars) for (const n of bar.notes) if (n.f === 2) assert.ok(n.l <= 2, `fret 2 with finger ${n.l}`);
});

test('effort separates easy from hard', () => {
  const effort = (c) => fingerScore(pickProgression(c)).effort;
  assert.ok(effort(['C', 'Am']) > 0);
  assert.ok(effort(['C', 'Am']) < effort(['G', 'C', 'D', 'G']));
  assert.ok(effort(['G', 'C', 'D', 'G']) < effort(['Bb', 'F#m', 'B', 'C#m']));
});

test('level-one tunes contain no barre chords', () => {
  for (const s of SONGS.filter((x) => x.level === 1)) for (const f of fingerScore(s.guitar).frames) assert.ok(!f.chosen.barre || f.chosen.cost < 4, `${s.id} bar ${f.bar + 1}`);
});
