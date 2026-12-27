import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/js/music/theory.js';
import { flatNotes, noteMidi, soundNotes, scoreBeats } from '../public/js/music/score.js';
import { annotate } from '../public/js/music/fingering.js';
import { grip, chordShape } from '../public/js/music/shapes.js';
import { line, swung, bar } from '../public/js/content/write.js';
import { COURSES, courseAt, courseFor, courseOf } from '../public/js/content/lessons.js';
import { SONGS } from '../public/js/content/songs.js';
import { MELODY } from '../public/js/content/entertainer.js';
import { findLesson, songRef } from '../public/js/content/find.js';
import { grade, planSession, isLearned } from '../public/js/coach/plan.js';
import { composePrompt } from '../public/js/coach/prompt.js';
import { parseCommand } from '../public/js/voice/commands.js';
import { Store } from '../public/js/store.js';

const guitar = COURSES.filter((c) => c.inst === 'guitar');
const hard = guitar.flatMap((c) => courseAt(c, 'advanced').lessons);
const song = (id) => SONGS.find((s) => s.id === id);
const tones = (chord) => chord.split(' ').flatMap((c) => T.parseChord(c).tones.map((t) => t.pc));
const played = (score) => flatNotes(score).map((n) => [+n.at.toFixed(4), noteMidi(score, n)]);

// As written on thesession.org (tune and setting numbers in docs/RESEARCH.md). The opening pickup is folded into the last bar so the tune loops.
const TUNES = {
  'soldiers-joy': ['AFDF AFDF|A2d2 d2cB|AFDF AFDF|G2E2 E2FG|AFDF AFDF|A2d2 d2eg|fafd egec|e2d2 d2de|f2fd fagf|e2ec egfe|f2fd fagf|edcB A2de|fdAd fagf|ecAc egfe|fafd egec|e2d2 d2FG', 'FC', 12],
  'red-haired-boy': ['EAAG ABcd|efec d2cd|eAAA ABcA|BGEF G2FG|EAAG ABcd|efec d2cd|eaaa afed|cABG A4|g2ga gfef|gfec d2cd|eAAA ABcA|BGEF G2FG|EAAG ABcd|efec d2cd|eaaa afed|cABG A4', 'FC', 12],
  arkansas: ['DFED B,2B,2|A,2A,2 D4|E2E2 F2F2|EFED B,2A,2|DFED B,2B,2|A,2A,2 D2Bc|dcdA BdAG|FDEF D2fg|agfa gfeg|fedf edce|dcdf edeg|fedf e2fg|agfa gfeg|fedf edce|dcdA BdAG|FDEF D4', 'FC', 12],
  'devils-dream': ['eaga eaga|eaga fedc|dfBf dfBf|dfBf gfed|eaga eaga|eaga fedc|dfed cABG|E2A2 A2e2|ceAe ceAe|ceAe fedc|dfBf dfBf|dfBf afed|ceAe ceAe|ceAe fedc|dfed cABG|E2A2 A2e2', 'FCG', 14],
  fishers: ['dAFD GBAG|FDFD GBAG|FDFD GBAG|FDFD E2(3ABc|dAFD GBAG|FDFD GBAG|FGAB cdec|d2d/e/d/c/ d2cd|ecAc efge|fdAd fgaf|ecAc efgf|edcB A2A2|BGDG BcdB|AFDF A2GA|BdcB AGFE|D2d2 D2(3ABc', 'FC', 12],
  billy: ['G,A,CD EGAB|cBcd cAGc|ABAG EGAB|cAGE DCCA,|G,A,CD EGAB|cBcd cAGB|ABAG EGAB|cAGE DCC2|eg2eg2eg|afed cAG2|ea2ga2eg|agab age2|eg2eg2eg|aged cAGB|ABAG EGAB|cAGE DCC2', '', 12],
};
const abc = (text, sharps, down) => {
  const base = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 }; const out = []; let trip = 0; let at = 0;
  for (const [all, letter, low, len, half] of text.replace(/[|\s]/g, '').matchAll(/\(3|([A-Ga-g])(,*)(\d?)(\/?)/g)) {
    if (all === '(3') { trip = 3; continue; }
    const up = letter.toUpperCase(); const d = (Number(len || 1) / 2 / (half ? 2 : 1)) * (trip ? 2 / 3 : 1); if (trip) trip--;
    out.push([+at.toFixed(4), base[up] + (sharps.includes(up) ? 1 : 0) + (letter === up ? 0 : 12) - 12 * low.length - down]); at += d;
  }
  return out;
};
test('the new fiddle tunes match the transcriptions they were taken from', () => {
  for (const [id, args] of Object.entries(TUNES)) { assert.deepEqual(played(song(id).pick), abc(...args), id); assert.equal(scoreBeats(song(id).pick), 64, id); }
});

test('the high parts are the second halves of the same tunes, with a thumb underneath', () => {
  for (const [id, from] of [['soldiers-joy-high', 'soldiers-joy'], ['devils-dream-high', 'devils-dream']]) {
    const tune = played(song(from).pick).filter(([at]) => at >= 32).map(([at, m]) => [at - 32, m]);
    const top = song(id).guitar.bars.flatMap((b, i) => b.notes.filter((n) => n.voice === 'melody').map((n) => [i * 4 + n.t, noteMidi(song(id).guitar, n)]));
    assert.deepEqual(top.filter(([at]) => at < 31), tune.filter(([at]) => at < 31), id);
    for (const b of song(id).guitar.bars) for (const beat of [0, 1, 2, 3]) assert.ok(b.notes.some((n) => n.t === beat && n.voice === 'p'), `${id}: a thumb note on every beat`);
  }
});

test('The Entertainer keeps Joplin’s melody and a thumb note on every beat', () => {
  // MELODY is the upper voice of the 1902 edition, an octave down. A held note may be struck again by nothing, so onsets must match exactly.
  const s = song('entertainer').guitar; const want = []; let at = 0;
  for (const word of MELODY.trim().split(/\s+/)) { const [name, d] = word.split(':'); if (name !== 'r') want.push([at, 12 * (Number(name.at(-1)) + 1) + T.pitchClass(name.slice(0, -1))]); at += Number(d); }
  assert.deepEqual(s.bars.flatMap((b, i) => b.notes.filter((n) => n.voice === 'melody').map((n) => [i * 4 + n.t, noteMidi(s, n)])), want);
  assert.equal(at, 68); assert.equal(s.bars.length, 17);
  for (const b of s.bars.slice(1)) assert.deepEqual(b.notes.filter((n) => n.voice === 'p').map((n) => n.t), [0, 1, 2, 3]);
});

test('every advanced lesson can be played by one left hand', () => {
  assert.equal(hard.length, 47);
  for (const l of hard) {
    const s = annotate(l.score); assert.deepEqual(s.report.impossible, [], l.id);
    s.bars.forEach((b, i) => {
      const where = `${l.id} bar ${i + 1}`; const span = s.beats;
      for (const n of b.notes) { assert.ok(n.d > 0 && n.t + n.d <= span + 1e-6, `${where}: note runs past the bar`); assert.ok(n.f <= 15, where); }
      for (const t of new Set(b.notes.map((n) => n.t))) {
        const now = b.notes.filter((n) => n.t === t); assert.equal(new Set(now.map((n) => n.s)).size, now.length, `${where} beat ${t}: one string, two notes`);
        const down = b.notes.filter((n) => n.f > 0 && n.l && n.t <= t + 1e-6 && n.t + n.d > t + 1e-6);
        for (const x of down) for (const y of down) assert.ok(x.l !== y.l || x.f === y.f, `${where} beat ${t}: finger ${x.l} on frets ${x.f} and ${y.f}`);
        const frets = down.filter((n) => n.l !== 'T').map((n) => n.f); assert.ok(!frets.length || Math.max(...frets) - Math.min(...frets) <= 4, `${where} beat ${t}: stretch`);
      }
    });
  }
});

test('advanced notes belong to the key or the chord unless they are marked as passing', () => {
  for (const l of hard) {
    const key = l.key ? T.scaleNotes(...l.key).map((n) => n.pc) : [];
    l.score.bars.forEach((b, i) => { for (const n of b.notes) assert.ok(n.pass || [...key, ...tones(b.chord)].includes((noteMidi(l.score, n) + (n.by ?? 0)) % 12), `${l.id} bar ${i + 1}: string ${n.s} fret ${n.f}`); });
  }
});

test('the grips drawn over a bar are the chords named there', () => {
  for (const l of hard) for (const b of l.score.bars) for (const [i, sh] of (b.shapes ?? (b.shape ? [b.shape] : [])).entries()) {
    const name = b.chord.split(' ')[i]; assert.equal(sh.name, name); const want = tones(name);
    const got = sh.frets.map((f, s) => (f === null ? null : (T.TUNINGS.guitar[s] + f) % 12)).filter((x) => x !== null);
    for (const pc of got) assert.ok(want.includes(pc), `${l.id}: ${name}`);
    sh.frets.forEach((f, s) => assert.equal(Boolean(f), Boolean(sh.fingers[s]), `${l.id}: ${name}, a finger for every fretted string`));
  }
  assert.deepEqual(grip('E7', '0 2 0 1 0 0', '. 2 . 1 . .').frets, chordShape('E7').frets);
});

test('each lesson contains what it promises', () => {
  const L = (id) => courseOf(id).lessons.find((l) => l.id === id); const thumb = (id, i) => L(id).score.bars[i].notes.filter((n) => n.voice === 'p').map((n) => noteMidi(L(id).score, n));
  // Closed chords: nothing open anywhere.
  assert.ok(L('ag2').score.bars.every((b) => b.notes.every((n) => n.f > 0)));
  // Bass C B A G F E down, top voice up to the high C.
  const bass = [0, 1, 2].flatMap((i) => [thumb('ag6', i)[0], thumb('ag6', i)[2]]); assert.deepEqual(bass, [48, 47, 45, 43, 53, 40]);
  const top = [0, 1, 2].flatMap((i) => [0, 2].map((t) => Math.max(...L('ag6').score.bars[i].notes.filter((n) => n.t === t).map((n) => noteMidi(L('ag6').score, n))))); assert.deepEqual(top, [60, 62, 64, 67, 69, 72]);
  // The ragtime bass line falls C, B flat, A, A flat, G under the held tune.
  const rag = song('entertainer').guitar; const low = (b, t) => rag.bars[b].notes.find((n) => n.voice === 'p' && n.t === t); assert.deepEqual([low(13, 0), low(13, 2), low(14, 0), low(14, 2), low(15, 0)].map((n) => noteMidi(rag, n)), [48, 46, 45, 44, 43]);
  // One moving voice on the second string.
  assert.deepEqual(L('ar6').score.bars.flatMap((b) => [1, 3].map((t) => b.notes.find((n) => n.t === t && n.s === 2).f)), [3, 4, 5, 6, 5, 4, 3, 3]);
  // The accents run in threes across the last two bars.
  assert.deepEqual([...new Set(flatNotes(L('ar5').score).filter((n) => n.acc && n.at >= 8).map((n) => (n.at - 8) * 2))], [0, 3, 6, 9, 12, 14]);
  // Enclosures: a semitone or two above and below, landing on the third.
  for (const i of [1, 2, 3, 4, 5, 6]) { const s = L('al7').score; const all = flatNotes(s); const land = all.find((n) => n.at === i * 4); const [a, b] = all.filter((n) => n.at < i * 4).slice(-2).map((n) => noteMidi(s, n)); const x = noteMidi(s, land); if (i > 1) assert.ok(a > x && x > b && a - b <= 3, `into bar ${i + 1}`); assert.equal((x - T.pitchClass(T.parseChord(s.bars[i].chord.split(' ')[0]).root) + 120) % 12, 4, `bar ${i + 1} starts on the third`); }
});

test('bends come back down, harmonics ring an octave up and swing lands late', () => {
  const steel = courseOf('al6').lessons.find((l) => l.id === 'al6').score; const notes = soundNotes(annotate(steel));
  const back = notes.filter((n) => n.tech === 'r'); assert.equal(back.length, 3); for (const n of back) { assert.equal(n.from, 2); assert.equal(n.prev.f, n.f); assert.equal(n.r, null, 'a release is not picked'); }
  const harp = courseOf('ag9').lessons.find((l) => l.id === 'ag9').score; const first = harp.bars[0].notes.map((n) => noteMidi(harp, n)); assert.deepEqual(first, [52, 55, 57, 59, 62, 64, 67, 64]);
  const s = swung({ bars: [bar('G', '3:0 3:2 3:0 3:2')] }).bars[0].notes; assert.ok(Math.abs(s[1].t - 2 / 3) < 1e-9 && Math.abs(s[1].t + s[1].d - 1) < 1e-9);
});

test('shorthand reads the way its comment says', () => {
  assert.deepEqual(line('3:4=2d +2:3=1m* - 2:5=3b2 . 5:3=Tp!'), [
    { t: 0, s: 3, f: 4, l: 2, r: 'd', d: 1 }, { t: 0, s: 2, f: 3, l: 1, r: 'm', pass: true, d: 1 }, { t: 1, s: 2, f: 5, l: 3, tech: 'b', by: 2, d: 0.5 }, { t: 2, s: 5, f: 3, l: 'T', r: 'p', voice: 'p', acc: true, d: 2 }]);
  assert.throws(() => line('3:4 nonsense'), /Cannot read/);
});

test('levels: advanced lessons stay out of the basics and the other way round', () => {
  for (const c of guitar) { const a = courseAt(c, 'advanced'); const b = courseAt(c, 'basics'); assert.equal(a.lessons.length + b.lessons.length, c.lessons.length); assert.ok(a.lessons.length >= 6 && a.about !== b.about); assert.equal(courseAt(c, undefined).level, 'basics'); }
  const bass = courseFor('bass'); assert.equal(courseAt(bass, 'advanced').lessons.length, bass.lessons.length); assert.equal(courseAt(bass, 'advanced').level, null);
  assert.equal(findLesson('af1', 'guitar').adv, true); assert.equal(findLesson('af1', 'bass'), null);
  for (const l of hard) assert.ok(l.goal >= 100, `${l.id} has a real tempo`);
});

test('an old save opens on the advanced level with its progress intact', () => {
  const old = { settings: { inst: 'guitar', course: 'strum', updatedAt: 5 }, progress: { guitar: { r1: { bpm: 110, streak: 0, box: 2, runs: 9, dueAt: 1, lastAt: 1, updatedAt: 1 } }, bass: {} } };
  const s = new Store({ getItem: () => JSON.stringify(old), setItem() {} });
  assert.equal(s.data.settings.level, 'advanced'); assert.equal(s.data.settings.course, 'strum'); assert.ok(isLearned(s.data.progress.guitar.r1, courseOf('r1').lessons[0]));
});

const L = { id: 'x', bpm: 100, goal: 200 };
test('a clean run counts at the tempo it was played', () => {
  let r = grade(undefined, L, 'clean', 0, 150); assert.equal(r.progress.bpm, 150); assert.equal(r.progress.streak, 1); assert.match(r.message, /150/);
  r = grade(r.progress, L, 'clean', 0, 100); assert.equal(r.progress.bpm, 150); assert.equal(r.progress.streak, 1, 'a slow run does not count'); assert.match(r.message, /working speed is 150/);
  assert.equal(grade(r.progress, L, 'lost', 0, 190).progress.bpm, 150, 'trying it faster costs nothing');
  assert.equal(grade(r.progress, L, 'lost', 0, 150).progress.bpm, 132);
  assert.equal(grade(undefined, L, 'clean', 0, 260).progress.bpm, 200, 'never past full speed');
});
test('too easy jumps, and full speed has to be played before it counts', () => {
  let r = grade(undefined, L, 'easy', 0); assert.equal(r.progress.bpm, 150);
  r = grade(r.progress, L, 'easy', 0); assert.equal(r.progress.bpm, 180); r = grade(r.progress, L, 'easy', 0); assert.equal(r.progress.bpm, 200);
  assert.equal(isLearned(r.progress, L), false, 'cleared for full speed, not yet played there');
  assert.equal(isLearned(grade(r.progress, L, 'easy', 0).progress, L), true);
  let p = r.progress; for (let i = 0; i < 3; i++) p = grade(p, L, 'clean', 0).progress; assert.equal(isLearned(p, L), true);
  assert.equal(isLearned(grade(undefined, L, 'easy', 0, 200).progress, L), true, 'easy at full speed first time');
});
test('a known lesson is skipped, not rehearsed', () => {
  const course = courseAt(courseFor('guitar', 'lead'), 'advanced').lessons; const progress = { al1: grade(undefined, course[0], 'known', 1e12).progress };
  assert.equal(progress.al1.runs, 0);
  const plan = planSession({ course, progress, songs: [{ id: 'a', title: 'A', level: 1 }], now: 1e12, minutes: 5 });
  assert.ok(!plan.some((b) => b.ref === 'al1')); assert.equal(plan.filter((b) => b.ref === 'al2').length, 2);
});

test('level and skipping can be asked for by voice', () => {
  const is = (say, want) => assert.deepEqual(parseCommand(say), want, say);
  for (const s of ['harder', 'Something harder.', 'give me something harder', 'challenge me', 'advanced', 'advanced lessons', 'more challenging']) is(s, { type: 'level', level: 'advanced' });
  for (const s of ['basics', 'back to basics', 'easier lessons']) is(s, { type: 'level', level: 'basics' });
  for (const s of ['too easy', 'that was easy', 'easy', 'way too easy']) is(s, { type: 'rate', grade: 'easy' });
  for (const s of ['I know this one', 'I already know this', 'I can play this']) is(s, { type: 'rate', grade: 'known' });
  is('too hard', { type: 'rate', grade: 'lost' }); is('easier', { type: 'easier' }); is('skip', { type: 'next' }); is('tempo 260', { type: 'tempo', bpm: 260 });
});

test('songs suit the level, in every course', () => {
  for (const c of guitar) assert.ok(SONGS.filter((s) => s.level >= 4 && s.ways.includes(c.way)).length >= 3, `${c.id} has hard tunes`);
  assert.equal(songRef(song('billy'), courseFor('guitar', 'flat')), 's-billy--pick');
  assert.match(composePrompt({ request: 'x', inst: 'guitar', style: 'fingers', level: 'advanced: an experienced player' }), /experienced player, so no exercises/);
  assert.doesNotMatch(composePrompt({ request: 'x', inst: 'bass', level: 'advanced' }), /no exercises/);
});
