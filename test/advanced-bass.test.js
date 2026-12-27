import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/js/music/theory.js';
import { flatNotes, makeScore, noteMidi, scoreBeats } from '../public/js/music/score.js';
import { annotate } from '../public/js/music/fingering.js';
import { renderPluck } from '../public/js/audio/synth.js';
import { bar } from '../public/js/content/write.js';
import { COURSES, BASS_COURSE, courseAt, courseFor } from '../public/js/content/lessons.js';
import { findLesson } from '../public/js/content/find.js';
import { SONGS } from '../public/js/content/songs.js';
import { composePrompt, RULES } from '../public/js/coach/prompt.js';
import { Store } from '../public/js/store.js';

const lessons = courseAt(courseFor('bass'), 'advanced').lessons; const licks = courseAt(courseFor('bass', 'bass-licks'), 'advanced').lessons;
const all = [...lessons, ...licks]; const L = (id) => all.find((l) => l.id === id);
const pcs = (chord) => T.parseChord(chord).tones.map((t) => t.pc); const root = (chord) => T.pitchClass(T.parseChord(chord).root);
const midi = (id, i) => L(id).score.bars[i].notes.map((n) => noteMidi(L(id).score, n));
const degrees = (id, from = 0, to = 99) => { const s = L(id).score; return flatNotes(s).filter((n) => n.at >= from - 1e-6 && n.at < to - 1e-6).map((n) => T.mod(noteMidi(s, n) - T.pitchClass(L(id).key[0]), 12)); };

test('bass has two levels, and the beginner’s one is untouched', () => {
  assert.deepEqual(courseAt(courseFor('bass'), 'basics').lessons.map((l) => l.id), BASS_COURSE.map((l) => l.id)); assert.equal(lessons.length, 12); assert.equal(licks.length, 8);
  assert.equal(findLesson('ab1', 'bass').adv, true); assert.equal(findLesson('ab1', 'guitar'), null);
  assert.equal(courseAt({ lessons: BASS_COURSE }, 'advanced').level, null, 'a course without hard lessons has no levels');
});

test('bass starts on the basics whatever level the guitar is on', () => {
  const old = (settings) => new Store({ getItem: () => JSON.stringify({ settings }), setItem() {} }).data.settings;
  assert.equal(new Store(null).data.settings.bassLevel, 'basics'); assert.equal(old({ inst: 'bass', level: 'advanced', updatedAt: 5 }).bassLevel, 'basics'); assert.equal(old({ inst: 'bass', level: 'advanced', updatedAt: 5 }).level, 'advanced');
  assert.equal(old({ level: 'basics', bassLevel: 'advanced' }).bassLevel, 'advanced');
});

test('one left hand can play every advanced bass line, in time and on the neck', () => {
  for (const l of all) {
    const s = annotate(l.score); assert.equal(s.inst, 'bass'); assert.deepEqual(s.report.impossible, [], l.id); assert.ok(l.bpm < l.goal && l.why && l.listen && l.slip && l.key, l.id);
    s.bars.forEach((b, i) => {
      const where = `${l.id} bar ${i + 1}`; assert.equal(new Set(b.notes.map((n) => `${n.t}:${n.s}`)).size, b.notes.length, where);
      for (const n of b.notes) { assert.ok(n.d > 0 && n.t + n.d <= s.beats + 1e-6, where); assert.ok(n.s >= 1 && n.s <= 4 && n.f <= 14, where); assert.ok(n.r || ['h', 'p'].includes(n.tech), `${where}: a finger for every pluck`); }
      for (const t of new Set(b.notes.map((n) => n.t))) {
        const down = b.notes.filter((n) => n.f > 0 && n.t <= t + 1e-6 && n.t + n.d > t + 1e-6); const frets = down.map((n) => n.f);
        for (const x of down) for (const y of down) assert.ok(x.l !== y.l || x.f === y.f, `${where} beat ${t}: one finger, two frets`);
        assert.ok(!frets.length || Math.max(...frets) - Math.min(...frets) <= 3, `${where} beat ${t}: stretch`);
      }
    });
  }
});

test('advanced bass notes belong to the key or the chord unless they are marked as passing', () => {
  for (const l of all) { const key = T.scaleNotes(...l.key).map((n) => n.pc); l.score.bars.forEach((b, i) => { for (const n of b.notes) { const fits = [...key, ...b.chord.split(' ').flatMap(pcs)].includes(noteMidi(l.score, n) % 12); assert.ok(n.tech === 'x' || fits !== Boolean(n.pass), `${l.id} bar ${i + 1}: string ${n.s} fret ${n.f}`); } }); }
});

test('the guitar plays the chords that are written, two to the bar where there are two', () => {
  for (const l of all) {
    const it = findLesson(l.id, 'bass'); if (l.comp === null) { assert.deepEqual(it.band, []); continue; }
    const [guitar] = it.band; assert.equal(it.band.length, 1); assert.equal(guitar.inst, 'guitar'); assert.equal(scoreBeats(guitar), scoreBeats(it.score)); assert.equal(Boolean(guitar.swing), Boolean(l.score.swing), l.id);
    guitar.bars.forEach((b, i) => { const names = l.score.bars[i].chord.split(' '); assert.ok(b.notes.length, `${l.id} bar ${i + 1}`); for (const n of b.notes) assert.ok(pcs(names[names.length > 1 && n.t >= 2 - 1e-6 ? 1 : 0]).includes(noteMidi(guitar, n) % 12), `${l.id} bar ${i + 1} beat ${n.t}`); });
  }
  assert.equal(findLesson('b3', 'bass').band.length, 1, 'the basics keep their old band');
});

test('each advanced bass lesson does what its text says', () => {
  const bars = (id) => L(id).score.bars; const at = (id, i, t) => bars(id)[i].notes.find((n) => Math.abs(n.t - t) < 1e-6);
  // A new chord starts on its root, and beat four of the bar before is one fret away.
  bars('ab2').forEach((b, i, list) => { const next = (i + 1) % list.length; if (list[next].chord === b.chord) return; assert.equal(midi('ab2', next)[0] % 12, root(list[next].chord)); assert.equal(Math.abs(T.mod(midi('ab2', i)[3] - midi('ab2', next)[0] + 6, 12) - 6), 1, `into bar ${next + 1}`); });
  assert.equal(new Set(bars('ab2').map((_, i) => midi('ab2', i).join())).size, 12, 'never the same bar twice');
  for (const [i, c] of [[2, 'C'], [4, 'D'], [6, 'G']]) assert.equal(midi('ab1', i)[0] % 12, T.pitchClass(c));
  // The turnaround: one, three, four, sharp four, five.
  assert.deepEqual([...new Set(degrees('ab3', 28))], [0, 4, 5, 6, 7]);
  // Octaves, and four places in the last bar.
  for (const [i, b] of bars('ab4').entries()) { const m = midi('ab4', i); for (const [k, n] of b.notes.entries()) assert.equal(T.mod(m[k] - (n.s <= 2 ? 12 : 0), 12), T.mod(m[k], 12)); assert.equal(new Set(b.notes.filter((n) => n.s > 2).map((n) => `${n.s}:${n.f}`)).size, i === 7 ? 4 : 1); }
  // Sixteen plucks a bar, nearly half of them dead, hands taking turns.
  const ghosts = annotate(L('ab5').score).bars; for (const b of ghosts) assert.equal(b.notes.length, 16); const dead = ghosts.flatMap((b) => b.notes).filter((n) => n.tech === 'x').length / 64; assert.ok(dead > 0.4 && dead < 0.5, dead);
  const hands = ghosts.flatMap((b) => b.notes.map((n) => n.r)); hands.forEach((r, i) => i && assert.notEqual(r, hands[i - 1]));
  // One finger, and nothing on beat two.
  bars('ab6').forEach((b, i) => { assert.ok(b.notes.every((n) => n.r === 'i')); assert.ok(!b.notes.some((n) => n.t <= 1 && n.t + n.d > 1 + 1e-6), `bar ${i + 1}`); });
  // A rake goes from string to string without a break and lands on beat one.
  const rake = flatNotes(L('ab7').score); let rakes = 0; let real = 0;
  rake.forEach((n, i) => { if (n.at % 4 || i === 0 || rake[i - 1].tech !== 'x') return; rakes++; const run = rake.slice(i - 2, i + 1); assert.deepEqual(run.map((x) => x.s), [n.s - 2, n.s - 1, n.s]); assert.ok(run.every((x) => x.r === 'i')); assert.ok(run.slice(0, 2).every((x) => x.tech === 'x')); const first = rake[i - 3]; if (first.r === 'i' && first.s === n.s - 3) real++; });
  assert.equal(rakes, 7); assert.equal(real, 4, 'four of them begin with a real note');
  for (const n of flatNotes(L('ab8').score)) if (n.r) assert.equal(n.r, n.s <= 2 && n.r === 'i' ? 'i' : 'p', 'thumb below, index on the thin strings'); assert.equal(L('ab8').score.hand, 'slap');
  // Root and tenth: sixteen semitones for major, fifteen for minor, and both ring.
  bars('ab9').forEach((b, i) => b.chord.split(' ').forEach((c, k) => { const now = b.notes.filter((n) => n.t === k * 2); const low = now.find((n) => n.s === 4); const top = now.find((n) => n.s === 1); const s = L('ab9').score; assert.equal(noteMidi(s, low) % 12, root(c)); assert.equal(noteMidi(s, top) - noteMidi(s, low), c.endsWith('m') ? 15 : 16, `bar ${i + 1}`); assert.equal(low.d, b.chord.includes(' ') ? 2 : 4); }));
  // Every half bar starts on the root it names; two bars of leaning in from a fret above.
  const swing = bars('ab10').flatMap((b, i) => b.chord.split(' ').map((c, k) => [c, midi('ab10', i)[k * 2], midi('ab10', i)[k * 2 + 1]]));
  for (const [i, [c, one, two]] of swing.entries()) { if (!(c === 'F7')) assert.equal(one % 12, c === 'F/C' ? 0 : root(c), `half bar ${i + 1}`); if (i < 4) assert.equal(T.mod(two - swing[i + 1][1], 12), 1, `into half bar ${i + 2}`); }
  assert.equal(swing[8][0], 'F');
  assert.equal(bars('ab12').length, 12); for (const [i, c] of [[0, 'A7'], [4, 'D7'], [6, 'A7'], [8, 'Bm7'], [9, 'E7'], [10, 'A7']]) { assert.equal(bars('ab12')[i].chord, c); assert.equal(midi('ab12', i)[0] % 12, root(c)); }
  assert.ok(at('ab12', 6, 1 / 3).tech === 'x' && at('ab12', 6, 2 / 3).f === 5);
});

test('the fiddle tune is Soldier’s Joy, an octave down', () => {
  const tune = SONGS.find((s) => s.id === 'soldiers-joy').pick; const want = flatNotes(tune).filter((n) => n.at < 31).map((n) => [n.at, noteMidi(tune, n) - 12]); const s = L('ab11').score;
  assert.deepEqual(flatNotes(s).filter((n) => n.at < 31).map((n) => [n.at, noteMidi(s, n)]), want);
  assert.deepEqual(midi('ab11', 7).slice(-2), [42, 43], 'the pick-up that leads round again');
});

test('each advanced bass lick does what its text says', () => {
  const s = (id) => L(id).score; const hammer = flatNotes(s('abk1')).filter((n) => n.tech === 'h'); assert.ok(hammer.length === 2 && hammer.every((n) => Number.isInteger(n.at)));
  const climb = degrees('abk3', 0, 4).map((d) => [0, 2, 4, 7, 9].indexOf(d)); for (let g = 1; g < 4; g++) assert.equal(climb[g * 4], climb[(g - 1) * 4 + 1]);
  for (const i of [0, 1]) assert.ok(!s('abk4').bars[i].notes.some((n) => n.t <= 2 && n.t + n.d > 2 + 1e-6) && s('abk4').bars[i].notes.some((n) => n.t === 2.25), 'beat three is empty');
  assert.deepEqual(degrees('abk5', 3, 3.25), [9]); assert.ok(degrees('abk5', 4, 8).includes(9)); assert.equal(T.parseChord('G7').tones[1].pc, 11);
  const blues = flatNotes(s('abk6')); const slurs = blues.filter((n) => n.tech).length / blues.length; assert.ok(slurs > 0.3 && slurs < 0.4); assert.equal(blues.at(-1).at, 6); assert.equal(degrees('abk6').filter((d) => d === 6).length, 2);
  assert.equal(annotate(s('abk7')).bars[0].notes.filter((n) => n.r).length, 4); assert.equal(s('abk7').bars[0].notes.length, 12);
  const thirds = degrees('abk8', 0, 8).map((d) => [0, 2, 4, 5, 7, 9, 11].indexOf(d)); for (let i = 0; i < 32; i += 2) assert.equal(T.mod(thirds[i + 1] - thirds[i], 7), i < 16 ? 2 : 5);
  for (const l of licks) assert.ok(flatNotes(l.score).every((n) => n.f > 0), `${l.id} has no open strings`);
});

test('a written finger is kept, and several strings at once get the thumb', () => {
  const r = (text) => annotate(makeScore({ inst: 'bass', bars: [bar('A7', text)] })).bars[0].notes.map((n) => n.r);
  assert.deepEqual(r('3:0 3:0 3:0m 3:0'), ['i', 'm', 'm', 'i']); assert.deepEqual(r('4:5 +2:7 +1:6 3:0'), ['p', 'i', 'm', 'i']);
});

test('a slapped string is brighter than a plucked one', () => {
  const bright = (x) => { let hi = 0; let all_ = 0; for (let i = 1; i < 8000; i++) { hi += (x[i] - x[i - 1]) ** 2; all_ += x[i] ** 2; } return hi / all_; };
  const f = T.midiToFreq(28); assert.ok(bright(renderPluck(f, 44100, { dark: 0.3 })) > 1.5 * bright(renderPluck(f, 44100, { dark: 0.62 })));
});

test('the coach talks to an advanced bass player as one', () => {
  const p = composePrompt({ request: 'x', inst: 'bass', level: 'advanced: an experienced player' }); assert.match(p, /no exercises for beginners/); assert.match(p, /approach notes/); assert.doesNotMatch(p, /inverted|\$\{/); assert.match(p, /Frets 0 to 12/);
  assert.doesNotMatch(composePrompt({ request: 'x', inst: 'bass', level: 'bass course, working on lesson 2' }), /no exercises/); assert.match(composePrompt({ request: 'x', inst: 'guitar', level: 'advanced' }), /inverted chords/); assert.match(RULES, /level does not say "advanced", use short words/);
  assert.ok(COURSES.filter((c) => c.inst === 'bass').every((c) => c.hard));
});
