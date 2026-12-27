import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/js/music/theory.js';
import { flatNotes, noteMidi, scoreBeats } from '../public/js/music/score.js';
import { annotate } from '../public/js/music/fingering.js';
import { GUITAR_LICKS, BASS_LICKS, inKey, keysOf, licksFor, keyName } from '../public/js/content/licks.js';
import { COURSES, courseAt, courseFor, coursesFor } from '../public/js/content/lessons.js';
import { findLesson } from '../public/js/content/find.js';
import { grade, planSession } from '../public/js/coach/plan.js';
import { parseCommand } from '../public/js/voice/commands.js';
import { SONGS } from '../public/js/content/songs.js';
import { Store } from '../public/js/store.js';

const all = [...GUITAR_LICKS, ...BASS_LICKS];
const lick = (id) => all.find((l) => l.id === id);
const tones = (chord) => chord.split(' ').flatMap((c) => T.parseChord(c).tones.map((t) => t.pc));
const line = (id) => flatNotes(lick(id).score).map((n) => noteMidi(lick(id).score, n));
const names = (id, from = 0, to = 99) => { const s = lick(id).score; return flatNotes(s).filter((n) => n.at >= from && n.at < to).map((n) => T.scaleNotes(...lick(id).key).find((x) => x.pc === (noteMidi(s, n) + (n.by ?? 0)) % 12)?.name); };
const inScale = (l) => {
  const scale = T.scaleNotes(...l.key).map((n) => n.pc);
  l.score.bars.forEach((b, i) => { for (const n of b.notes) assert.ok(n.pass || scale.includes((noteMidi(l.score, n) + (n.by ?? 0)) % 12) || tones(b.chord).includes(noteMidi(l.score, n) % 12), `${l.id} in ${l.key[0]}, bar ${i + 1}: string ${n.s} fret ${n.f}`); });
};

test('every scale on the neck screen has a lick, on both instruments', () => {
  for (const scale of Object.keys(T.SCALES)) {
    assert.ok(licksFor('bass', scale).length, `bass ${scale}`);
    assert.ok(licksFor('guitar', scale).some((l) => l.adv), `guitar ${scale}`);
  }
  const titles = [...COURSES.flatMap((c) => c.lessons), ...SONGS].map((x) => x.title.toLowerCase()); for (const l of all) assert.equal(titles.filter((t) => t === l.title.toLowerCase()).length, 1, `${l.title}: one name each, so voice can open it`);
});

test('licks are made of the scale they name', () => {
  for (const l of all) {
    inScale(l); const s = l.score; const used = flatNotes(s).filter((n) => !n.pass); const scale = T.scaleNotes(...l.key).map((n) => n.pc);
    assert.ok(used.filter((n) => scale.includes((noteMidi(s, n) + (n.by ?? 0)) % 12)).length / used.length >= 0.9, `${l.id} is mostly its scale`);
    assert.ok(new Set(used.map((n) => noteMidi(s, n) % 12)).size >= Math.min(3, scale.length), l.id);
    s.bars.forEach((b, i) => assert.equal(b.notes[0].t, 0, `${l.id} bar ${i + 1} starts on the beat`));
  }
});

test('bass licks stay where a beginner can reach them', () => {
  for (const l of BASS_LICKS.filter((x) => !x.adv)) {
    assert.equal(l.score.inst, 'bass'); assert.ok(l.score.bars.length <= 4 && l.goal <= 120, l.id);
    for (const n of flatNotes(l.score)) { assert.ok(n.s >= 1 && n.s <= 4 && n.f <= 5 && n.d >= 0.5, l.id); assert.ok(!n.tech || n.tech === 'h', `${l.id}: hammers and nothing fancier`); }
    const s = annotate(l.score); assert.deepEqual(s.report.impossible, []); for (const b of s.bars) for (const n of b.notes) assert.ok(n.tech || n.r === 'i' || n.r === 'm', `${l.id}: a finger for every pluck`);
    for (const b of l.score.bars) assert.ok(new Set(b.notes.map((n) => n.t)).size === b.notes.length, `${l.id}: one note at a time`);
  }
});

test('a lick moves to every key its notes will fit, and sounds the same there', () => {
  let moves = 0;
  for (const l of all) {
    const keys = keysOf(l); const open = flatNotes(l.score).some((n) => n.f === 0);
    assert.equal(T.pitchClass(keys[0]), T.pitchClass(l.key[0]), `${l.id} starts at home`); assert.equal(keys.length === 1, open, `${l.id}: only open strings pin a lick down`);
    for (const k of keys) {
      const m = inKey(l, k); inScale(m); const a = annotate(m.score); assert.deepEqual(a.report.impossible, [], `${l.id} in ${k}`);
      const was = flatNotes(l.score); const now = flatNotes(m.score); const by = now[0].f - was[0].f; moves += by !== 0;
      assert.equal(T.mod(by, 12), T.mod(T.pitchClass(k) - T.pitchClass(l.key[0]), 12)); now.forEach((n, i) => { assert.equal(n.f - was[i].f, by); assert.ok(n.f >= (open ? 0 : 1) && n.f <= 17); });
      m.score.bars.forEach((b, i) => assert.deepEqual(tones(b.chord).map((pc) => T.mod(pc - by, 12)).sort(), tones(l.score.bars[i].chord).sort()));
      const it = findLesson(`${l.id}@${k}`, l.score.inst); assert.equal(it.id, l.id, 'progress belongs to the lick'); assert.equal(it.ref, `${l.id}@${k}`); assert.equal(T.pitchClass(it.key[0]), T.pitchClass(k));
      for (const part of it.band) { assert.equal(scoreBeats(part), scoreBeats(it.score)); part.bars.forEach((b, i) => assert.ok(b.notes.length, `${l.id} in ${k}: the band knows ${it.score.bars[i].chord}`)); }
    }
  }
  assert.ok(moves > 200);
  const text = (ref) => { const it = findLesson(ref, 'guitar'); return `${it.why} ${it.listen} ${it.slip}`; };
  assert.match(text('ak1'), /^B flat into B,.* held D,/); assert.match(text('ak1@A'), /^C into C sharp,.* held E,/); assert.match(text('ak7@Gb'), /D sharp in F sharp\. Over B7/); assert.match(text('k4@Eb'), /plus one note, A here/);
  for (const l of all) for (const k of keysOf(l)) { const it = findLesson(`${l.id}@${k}`, l.score.inst); for (const x of [it.why, it.listen, it.slip, it.title]) assert.doesNotMatch(x, /[{}]|undefined/); }
  // A lick that moves must not name a note outside the braces, or the words would be wrong in every other key.
  for (const l of all.filter((x) => keysOf(x).length > 1)) assert.doesNotMatch([l.title, l.why, l.listen, l.slip].join(' ').replace(/\bA(?= [a-z])/g, ''), /\b[A-G]\b|fret \d|\b(first|second|third|fourth|fifth|seventh|tenth) (fret|position)/, l.id);
  assert.equal(findLesson('ak8@A', 'guitar').key[0], 'G', 'open strings stay home'); assert.equal(findLesson('ak1', 'guitar').key[0], 'G'); assert.equal(findLesson('g1@A', 'guitar').score, findLesson('g1', 'guitar').score);
  assert.equal(keyName('Gb', 'minor'), 'F#'); assert.equal(keyName('Gb', 'country'), 'Gb'); assert.equal(inKey(lick('ak14'), 'Db').score.bars[0].chord, 'C#m');
});

test('each lick does what its text says', () => {
  // Three octaves from the fifth fret to the fourteenth.
  const frets = flatNotes(lick('ak2').score).map((n) => n.f); assert.deepEqual([Math.min(...frets), Math.max(...frets)], [4, 14]); assert.deepEqual(names('ak2', 0, 1.5), ['A', 'B', 'C#', 'E', 'F#', 'A']);
  // One, two, three, five of each chord, then the same cells backwards.
  const cells = lick('ak3').score.bars.flatMap((b, i) => b.chord.split(' ').map((c, k) => [c, i, flatNotes(lick('ak3').score).filter((n) => n.at >= i * 4 + k * 2 && n.at < i * 4 + k * 2 + 2).map((n) => noteMidi(lick('ak3').score, n))]));
  for (const [c, i, cell] of cells) { const up = i < 2 ? cell : [...cell].reverse(); const root = T.pitchClass(T.parseChord(c).root); assert.equal(up[0] % 12, root, c); assert.deepEqual(up.map((m) => m - up[0]), [0, 2, c.includes('m') ? 3 : 4, 7], c); }
  // A tune under a pedal: C B A G F# E D C, and D between every note.
  assert.deepEqual(names('ak9', 0, 8).filter((_, i) => i % 2 === 0), ['C', 'B', 'A', 'G', 'F#', 'E', 'D', 'C']); assert.ok(line('ak9').slice(0, 16).filter((_, i) => i % 2).every((m) => m === 74));
  // Groups of five, each a scale step lower.
  const pent = [0, 2, 4, 7, 9]; const step = (m) => { const up = m - 43; return Math.floor(up / 12) * 5 + pent.indexOf(up % 12); };
  const fives = line('ak12').slice(0, 30).map(step); for (let g = 0; g < 6; g++) for (let i = 0; i < 5; i++) assert.equal(fives[g * 5 + i], fives[0] - g - i);
  // Bends reach the next note of the scale, and one is matched by the fretted note after it.
  for (const n of flatNotes(lick('ak6').score).filter((x) => x.by)) { const s = T.scaleNotes('A', 'minor pentatonic').map((x) => x.pc); const from = s.indexOf(noteMidi(lick('ak6').score, n) % 12); assert.equal((noteMidi(lick('ak6').score, n) + n.by) % 12, s[(from + 1) % 5]); }
  const wheel = flatNotes(lick('ak5').score); assert.equal(noteMidi(lick('ak5').score, wheel[0]) + 2, noteMidi(lick('ak5').score, wheel[1]));
  // F sharp, the raised sixth, on beat one of both D7 bars.
  assert.deepEqual([names('ak7', 4, 4.5), names('ak7', 12, 12.5)], [['F#'], ['F#']]);
  // Every note of the scale, top to bottom.
  for (const id of ['ak8', 'ak10', 'bk2']) assert.equal(new Set(names(id).filter(Boolean)).size, T.SCALES[lick(id).key[1]].degrees.length, id);
  // One pick stroke per string on the way up.
  assert.equal(annotate(lick('ak14').score).bars[0].notes.filter((n) => n.r).length, 4);
  // Beat four is the next chord's root.
  const pass = lick('bk3').score; pass.bars.forEach((b, i) => { const next = i < 3 ? pass.bars[i + 1].chord : null; if (next) assert.equal(noteMidi(pass, b.notes.at(-1)) % 12, T.pitchClass(T.parseChord(next).root)); });
  assert.deepEqual(names('bk4', 0, 8), ['C', 'B', 'A', 'G', 'F', 'E', 'D', 'C']);
});

test('both instruments have a licks course, and each remembers its own choice', () => {
  const g = courseFor('guitar', 'licks'); const b = courseFor('bass', 'bass-licks');
  assert.equal(courseAt(g, 'advanced').lessons.length, 14); assert.equal(courseAt(g, 'basics').lessons.length, 6); assert.equal(courseAt(b, 'basics').lessons.length, 10);
  assert.equal(courseFor('bass', 'bass').id, 'bass'); assert.equal(courseFor('bass', undefined).id, 'bass');
  const old = new Store({ getItem: () => JSON.stringify({ settings: { inst: 'bass', course: 'lead', updatedAt: 3 } }), setItem() {} }); assert.equal(old.data.settings.bassCourse, 'bass'); assert.equal(old.data.settings.course, 'lead');
});

test('a day in another course has a lick in it, until something is due', () => {
  const now = 1e12; const songs = [{ id: 'a', title: 'A', level: 1 }]; const course = courseAt(courseFor('guitar', 'lead'), 'advanced').lessons;
  const others = coursesFor('guitar').filter((c) => c.id !== 'lead').map((c) => courseAt(c, 'advanced')); const licks = others.find((c) => c.unit === 'licks').lessons;
  const plan = (progress) => planSession({ course, others: others.flatMap((c) => c.lessons), licks, progress, songs, now });
  let day = plan({}); assert.deepEqual(day.filter((b) => b.kind === 'lesson').map((b) => b.ref), ['al1', 'ak1', 'al1', 'al2']); assert.match(day[1].label, /lick/);
  const known = grade(undefined, licks[0], 'known', now).progress; assert.equal(plan({ ak1: known })[1].ref, 'ak2', 'a lick you know makes way for the next');
  const due = { ...grade(undefined, course[0], 'clean', now - 9 * 86400000).progress }; assert.ok(!plan({ al1: due, af1: due }).some((b) => b.ref === 'ak1'), 'reviews come first');
  assert.ok(!planSession({ course: licks, progress: {}, songs, now }).some((b) => /lick in between/.test(b.label)));
});

test('licks and keys by voice', () => {
  const is = (say, want) => assert.deepEqual(parseCommand(say), want, say);
  for (const s of ['licks', 'Show me some licks.', 'scale licks', 'bass licks', 'riffs']) is(s, { type: 'course', course: 'licks' });
  is('lick three', { type: 'lick', n: 3 }); is('bass lessons', { type: 'course', course: 'bass' });
  for (const s of ['next key', 'try it in another key', 'change key']) is(s, { type: 'nextKey' });
  is('play it in A', { type: 'key', root: 'A', move: true }); is('move it to B flat', { type: 'key', root: 'Bb', move: true }); is('in the key of E flat', { type: 'key', root: 'Eb', move: true });
  is('key of D', { type: 'key', root: 'D' }); is('jam in A', { type: 'jam', root: 'A', scale: 'major', bpm: null }); is('play it again', { type: 'restart' });
});
