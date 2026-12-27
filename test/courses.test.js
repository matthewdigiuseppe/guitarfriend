import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/js/music/theory.js';
import { flatNotes, soundNotes, isSlur, noteMidi, scoreBeats } from '../public/js/music/score.js';
import { STRUMS, bassPair, strumBar, strumProgression } from '../public/js/music/strum.js';
import { annotate, refret } from '../public/js/music/fingering.js';
import { parseTab } from '../public/js/music/tabparse.js';
import { COURSES, courseFor, courseOf } from '../public/js/content/lessons.js';
import { SONGS } from '../public/js/content/songs.js';
import { findLesson, findSong, findCustom, songRef } from '../public/js/content/find.js';
import { planSession } from '../public/js/coach/plan.js';
import { checkPiece } from '../public/js/coach/coach.js';
import { composePrompt } from '../public/js/coach/prompt.js';
import { parseCommand } from '../public/js/voice/commands.js';

const guitar = COURSES.filter((c) => c.inst === 'guitar');
const lesson = (id) => courseOf(id).lessons.find((l) => l.id === id);
const pc = (score, n) => (noteMidi(score, n) + (n.by ?? 0)) % 12;
const tones = (chord) => (chord ?? '').split(' ').filter(Boolean).flatMap((c) => T.parseChord(c).tones.map((t) => t.pc));

test('every lesson is complete, has its own id and starts slower than it ends', () => {
  const ids = COURSES.flatMap((c) => c.lessons.map((l) => l.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const c of COURSES) for (const l of c.lessons) {
    for (const k of ['title', 'why', 'listen', 'slip']) assert.ok(l[k]?.length > 4, `${l.id} ${k}`);
    assert.ok(l.bpm >= 40 && l.goal >= l.bpm * 1.3, `${l.id} tempo`);
    assert.equal(courseOf(l.id), c);
  }
  for (const id of ['g1', 'g12', 'b1', 'b8']) assert.ok(ids.includes(id), 'saved progress still finds its lesson');
});

test('strummed chords contain only chord notes, bass runs excepted', () => {
  for (const l of courseFor('guitar', 'strum').lessons) for (const [i, bar] of l.score.bars.entries()) for (const n of bar.notes) {
    if (n.pass || (['r8', 'ar3'].includes(l.id) && (n.part === 'thumb' || n.part === undefined))) continue; // a run, or an up-stroke that belongs to the next chord
    assert.ok(tones(bar.chord).includes(pc(l.score, n)), `${l.id} bar ${i + 1}: string ${n.s} fret ${n.f}`);
  }
});

test('flatpicking and lead lessons stay in the scale they name, over the chord they name', () => {
  for (const id of ['flat', 'lead']) for (const l of courseFor('guitar', id).lessons) {
    const scale = T.scaleNotes(...l.key).map((n) => n.pc);
    l.score.bars.forEach((bar, i) => {
      for (const n of bar.notes) assert.ok(n.pass || scale.includes(pc(l.score, n)) || tones(bar.chord).includes(pc(l.score, n)), `${l.id} bar ${i + 1}: string ${n.s} fret ${n.f}`);
    });
  }
});

test('the solo and the chord-tone lesson start every bar on a note of the chord', () => {
  for (const id of ['l2', 'l11']) for (const [i, bar] of lesson(id).score.bars.entries()) {
    // A slide sounds as the note it lands on, so that is the one that has to fit.
    const slid = bar.notes.find((n) => n.t === 0.5 && n.tech === '/');
    for (const n of slid ? [slid] : bar.notes.filter((x) => x.t === 0)) assert.ok(tones(bar.chord).includes(pc(lesson(id).score, n)), `${id} bar ${i + 1}`);
  }
});

// Lessons with their own strokes written out: the pick falls through two strings at a time, alternates through triplets, or shares the work with the fingers.
const written = (l, bar) => ['l10', 'af3', 'ak5', 'ak10'].includes(l.id) || (l.adv && l.score.hand === 'hybrid' && bar.notes.some((n) => n.r === 'm' || n.r === 'a'));
const falls = (t, bar) => {
  const beat = Math.floor(t + 1e-6); const on = [...new Set(bar.notes.map((n) => n.t))].filter((x) => Math.floor(x + 1e-6) === beat).map((x) => x - beat); const at = t - beat;
  if (on.some((x) => x === 0.25 || x === 0.75)) return at === 0 || at === 0.5;
  return on.length === 3 ? Math.abs(at - 1 / 3) > 0.01 : at < 0.01;
};
test('hands go down on the beat and up between beats', () => {
  for (const pattern of Object.keys(STRUMS)) {
    const s = annotate(strumProgression(['G', 'C', 'D', 'Em'], { pattern }));
    assert.deepEqual(s.report.impossible, []);
    for (const bar of s.bars) {
      for (const n of [...bar.notes, ...(bar.miss ?? [])]) assert.equal(n.r, Number.isInteger(n.t) ? 'd' : 'u', `${pattern} beat ${n.t}`);
      for (const n of bar.notes) if (n.r === 'u') assert.ok(n.s <= 3, 'an up-stroke only catches the thin strings');
    }
  }
  for (const c of guitar.filter((x) => x.way !== 'fingers')) for (const l of c.lessons) for (const bar of annotate(l.score).bars) for (const n of bar.notes) {
    if (isSlur(n)) assert.equal(n.r, null, `${l.id}: a slur is not a stroke`);
    else if (n.r === 'd' || n.r === 'u') { if (!written(l, bar)) assert.equal(n.r, falls(n.t, bar) ? 'd' : 'u', `${l.id} beat ${n.t}`); } else assert.match(n.r, /^[ma]$/);
  }
});

test('hammers, pulls and slides carry on from the note before, on the same string, the right way', () => {
  const way = { h: 1, '/': 1, p: -1, '\\': -1, r: 0 };
  for (const c of guitar) for (const l of c.lessons) {
    if (c.id === 'fingers' && !l.adv) continue;
    const last = new Map();
    for (const n of flatNotes(l.score)) {
      if (isSlur(n)) { const p = last.get(n.s); assert.ok(p, l.id); assert.ok(Math.abs(p.at + p.d - n.at) < 1e-9, `${l.id} at ${n.at}`); assert.equal(Math.sign(n.f - p.f), way[n.tech], `${l.id} at ${n.at}`); }
      last.set(n.s, n);
    }
  }
});

test('bends arrive where the lesson says they do', () => {
  const [first] = lesson('l6').score.bars; const [target, bent] = first.notes;
  assert.equal(noteMidi(lesson('l6').score, bent) + bent.by, noteMidi(lesson('l6').score, target));
  for (const bar of lesson('l7').score.bars) assert.deepEqual([...new Set(bar.notes.map((n) => pc(lesson('l7').score, n)))].sort(), tones(bar.chord).sort(), 'the steel bend spells the chord');
  const r = findLesson('r11', 'guitar').score.bars[0];
  assert.equal(r.notes.filter((n) => n.t === 0).length, 6); assert.equal(r.notes.filter((n) => n.t === 0 && n.l === 1).length, 3);
});

// Tunes as transcribed on thesession.org (tune and setting numbers in docs/RESEARCH.md), one string of notes per bar.
// All three are written in A there and played a tone and an octave lower here.
const abc = (text, sharps, down) => {
  const out = []; const base = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };
  for (const [, letter, len] of text.replace(/[|\s]/g, '').matchAll(/([A-Ga-g])(\d?)/g)) {
    const up = letter.toUpperCase();
    out.push([base[up] + (sharps.includes(up) ? 1 : 0) + (letter === up ? 0 : 12) - down, Number(len || 1) / 2]);
  }
  return out;
};
const played = (score) => {
  const out = []; for (const n of flatNotes(score)) out.push([n.at, noteMidi(score, n)]);
  return out;
};
const timed = (notes) => { let at = 0; return notes.map(([m, d]) => { const x = [at, m]; at += d; return x; }); };
test('fiddle tunes match the transcriptions they were taken from', () => {
  const tunes = {
    cabbage: ['c2cc c2cc|d2dd d2dd|c2cc c2cc|B2BB B2AB|c2cc c2cc|d2dd d2dd|c2cc B2BB|A2AA A4', 'FCG'],
    'old-joe-clark': ['e3f g2f2|e2d2 c2d2|e3f g2f2|e6 A2|e3f g2f2|e2d2 c2B2|A2c2 B2G2|A6E2|A3A A2A2|e2d2 c4|A3A c2A2|B8|A3A A2A2|e2d2 c2B2|A2c2 B2G2|A6', 'FC'],
    'cripple-creek': ['BcccBAFA|BcBAF2A2|BcecBAFD|EFABA2AA|BcccBccc|BcBAF2A2|BcefecBA|EFABA4', 'FCG'],
  };
  for (const [id, [text, sharps]] of Object.entries(tunes)) assert.deepEqual(played(SONGS.find((s) => s.id === id).pick), timed(abc(text, sharps, 14)), id);
});
test('a tune is the same tune however it is played', () => {
  for (const s of SONGS.filter((x) => x.ways.includes('pick') && x.ways.includes('fingers'))) {
    assert.deepEqual(played(s.pick), s.guitar.bars.flatMap((b, i) => b.notes.filter((n) => n.voice === 'melody').map((n) => [i * 4 + n.t, noteMidi(s.guitar, n)])), s.id);
  }
});

test('a strum is swept in the direction of the hand and a slide starts where it came from', () => {
  const notes = soundNotes(annotate(strumProgression(['G'], { pattern: 'downup' })));
  const lags = (t) => notes.filter((n) => n.at === t).sort((a, b) => a.lag - b.lag).map((n) => n.s);
  assert.deepEqual(lags(0), [6, 5, 4, 3, 2, 1]); assert.deepEqual(lags(0.5), [1, 2, 3]);
  const slide = soundNotes(annotate(lesson('l3').score)).filter((n) => n.from);
  assert.deepEqual(slide.map((n) => n.from), [-2, -2, -2, 2]);
  assert.ok(soundNotes(annotate(lesson('f1').score)).every((n) => !n.lag), 'single notes are not staggered');
});

test('the boom of a boom-chuck is the root, then the fifth where the hand can reach it', () => {
  const name = ({ s, f }) => (T.TUNINGS.guitar[s - 1] + f) % 12;
  for (const c of ['G', 'D', 'A', 'E', 'Em', 'Am', 'D7', 'G7']) { const p = bassPair(c); const root = T.pitchClass(T.parseChord(c).root); assert.equal(name(p.root), root, c); assert.equal(name(p.alt), (root + 7) % 12, c); }
  assert.equal(strumBar('C', 'waltz').notes.filter((n) => n.part === 'thumb').length, 1);
});

test('lessons and songs open with the right band, in every style on offer', () => {
  for (const c of COURSES) {
    for (const l of c.lessons) {
      const it = findLesson(l.id, c.inst); assert.equal(it.course, c.id);
      for (const b of it.band) assert.equal(scoreBeats(b), scoreBeats(it.score), `${l.id}: band and lesson are the same length`);
      if (it.score.hand === 'pick' || it.score.hand === 'hybrid') assert.equal(it.band.length, 2, `${l.id}: a single line gets chords under it`);
    }
    for (const s of SONGS) {
      const id = songRef(s, c); const it = findSong(id, c.inst);
      assert.equal(it.id, id); assert.deepEqual(annotate(it.score).report.impossible, []);
      for (const w of it.ways ?? []) assert.equal(findSong(w.id, c.inst).way, w.way);
    }
  }
  assert.equal(findSong('s-red-river', 'guitar').score, SONGS[0].guitar, 'the old id still means fingerpicked');
  assert.equal(findSong('s-red-river--strum', 'guitar').score.hand, 'strum');
  assert.equal(findLesson('r1', 'bass'), null);
  const mine = { u1: { id: 'u1', kind: 'chart', chords: ['G', 'C', 'D', 'G'], pattern: 'waltz', bpm: 90, title: 'Mine' }, u2: { id: 'u2', kind: 'chart', chords: ['G', 'C'], bpm: 90, title: 'Old' } };
  assert.equal(findCustom('u1', 'guitar', mine).score.beats, 3); assert.equal(findCustom('u1', 'guitar', mine).band[0].beats, 3); assert.equal(findCustom('u1', 'bass', mine).score.beats, 3); assert.equal(findCustom('u1', 'bass', mine).ways, undefined);
  assert.equal(findCustom('u1--roll', 'guitar', mine).way, 'fingers'); assert.equal(findCustom('u2--strum', 'guitar', mine).score.hand, 'strum'); assert.equal(findCustom('u2', 'guitar', mine).score.hand, undefined);
});

test('a lesson due in another course comes back for review', () => {
  const now = 1e12; const strums = courseFor('guitar', 'strum').lessons; const others = courseFor('guitar', 'fingers').lessons;
  const progress = { g3: { bpm: 90, runs: 4, dueAt: now - 5, lastAt: 1 }, g4: { bpm: 90, runs: 4, dueAt: now + 5, lastAt: 1 } };
  const s = planSession({ course: strums, others, progress, songs: SONGS, now });
  assert.deepEqual(s.map((b) => b.ref).filter((r) => r.startsWith('g')), ['g3']);
  assert.equal(s.filter((b) => b.ref === 'r1').length, 2);
  for (let i = 1; i < s.length; i++) assert.notEqual(s[i].ref, s[i - 1].ref);
});

test('courses and styles can be asked for by voice', () => {
  for (const c of guitar) assert.deepEqual(parseCommand(c.say), { type: 'course', course: c.id });
  for (const [say, course] of [['Rhythm guitar.', 'strum'], ['flat picking', 'flat'], ['open the strumming course', 'strum'], ['country lead', 'lead'], ['finger picking lessons', 'fingers']]) assert.equal(parseCommand(say)?.course, course, say);
  assert.deepEqual(parseCommand('lesson three'), { type: 'lesson', n: 3 });
  assert.deepEqual(parseCommand('strum it'), { type: 'way', way: 'strum' }); assert.deepEqual(parseCommand('pick the melody'), { type: 'way', way: 'pick' });
  assert.deepEqual(parseCommand('just the fingers'), { type: 'parts', parts: 'fingers' }); assert.deepEqual(parseCommand('just the bass'), { type: 'parts', parts: 'thumb' }); assert.deepEqual(parseCommand('just the strum'), { type: 'parts', parts: 'fingers' });
});

test('pasted tab: a bend is one note with a target, and moving a line never breaks a slur', () => {
  const s = parseTab('e|---------|\nB|-8b10--8-|\nG|---------|\nD|---------|\nA|---------|\nE|---------|');
  const notes = flatNotes(s); assert.deepEqual(notes.map((n) => [n.s, n.f, n.tech ?? null, n.by ?? null]), [[2, 8, 'b', 2], [2, 8, null, null]]);
  for (const id of ['l3', 'l4', 'f5']) { const r = refret({ ...lesson(id).score }); if (!r) continue; const last = new Map(); for (const n of flatNotes(r.score)) { if (isSlur(n)) assert.ok(last.get(n.s) !== undefined && last.get(n.s) !== n.f, id); last.set(n.s, n.f); } }
});

test('the coach writes for the course in hand', () => {
  for (const [style, hand] of [['fingers', undefined], ['strum', 'strum'], ['flat', 'pick'], ['lead', 'pick']]) {
    const line = [0, 0.5, 1, 1.5].map((beat) => ({ beat, string: 3, fret: 0 }));
    const { score } = checkPiece({ title: 'T', key: 'G', bpm: 80, tip: '', bars: [{ chord: 'G', notes: line }] }, 'guitar', style);
    assert.equal(score.hand, hand); if (hand) assert.deepEqual(score.bars[0].notes.map((n) => n.r), ['d', 'u', 'd', 'u']);
  }
  assert.match(composePrompt({ request: 'x', inst: 'guitar', level: 'y', style: 'strum' }), /Boom-chuck/);
  assert.match(composePrompt({ request: 'x', inst: 'guitar', level: 'y' }), /Travis/);
  assert.doesNotMatch(composePrompt({ request: 'x', inst: 'bass', level: 'y', style: 'lead' }), /lead guitar/);
});
