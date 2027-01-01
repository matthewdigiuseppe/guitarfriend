import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barNo, flatNotes, fretText, makeScore, paceAt, shortWord, signOwner, soundNotes, techWord } from '../public/js/music/score.js';
import { cutScore, ladder, readSection, sectionId, sectionsOf } from '../public/js/music/sections.js';
import { findCustom, stepsOf, upNext } from '../public/js/content/find.js';
import { isLearned, planSession, stepIn } from '../public/js/coach/plan.js';
import { hardBars, walkSteps } from '../public/js/coach/walk.js';
import { annotate, explain } from '../public/js/music/fingering.js';
import { planHands, poseAt } from '../public/js/music/motion.js';
import { Player } from '../public/js/audio/engine.js';
import { parseCommand } from '../public/js/voice/commands.js';
import { parseChord, chordInWords } from '../public/js/music/theory.js';
import { planFor } from '../public/js/views/today.js';
import { COURSES, courseAt, courseFor } from '../public/js/content/lessons.js';

// Twenty-four bars made up for these tests: an alternating thumb on E and a three-note tune.
const riff = (i) => [{ t: 0, d: 1, s: 6, f: 0 }, { t: 0, d: 1, s: 1, f: i % 5 }, { t: 1, d: 1, s: 4, f: 2 }, { t: 2, d: 1, s: 5, f: 2 }, { t: 2.5, d: 0.5, s: 2, f: 1 }, { t: 3, d: 1, s: 4, f: 2 }, { t: 3.5, d: 0.5, s: 2, f: 1 + (i % 3) }];
const make = (parts = { 0: 'Opening', 8: 'Middle', 16: 'End' }, bars = 24, extra = {}) => makeScore({ title: 'Test piece', inst: 'guitar', bpm: 100, hand: 'fingers', ...extra, bars: Array.from({ length: bars }, (_, i) => ({ chord: 'E', ...(parts[i] ? { part: parts[i] } : {}), notes: riff(i) })) });
const PACE = [[32, 2], [90, 1.5]];
const song = (score = make(undefined, 24, { pace: PACE })) => ({ id: 'mine', kind: 'score', inst: 'guitar', title: 'Test piece', bpm: 100, score, note: 'About the whole.', about: [{ note: 'About the opening.', slip: 'Bar 3.', hard: [3, 4] }], updatedAt: 1 });
const shelf = { mine: song() }; const find = (id) => findCustom(id, 'guitar', shelf);

test('sections come from the names over the bars, or every eight bars of a long piece', () => {
  assert.deepEqual(sectionsOf(make()).map((x) => [x.n, x.name, x.from, x.to]), [[1, 'Opening', 0, 7], [2, 'Middle', 8, 15], [3, 'End', 16, 23]]);
  assert.deepEqual(sectionsOf(make({ 4: 'Tune' }, 12)).map((x) => [x.name, x.from, x.to]), [['Opening', 0, 3], ['Tune', 4, 11]], 'an unnamed start still counts');
  assert.deepEqual(sectionsOf(make({}, 27)).map((x) => [x.name, x.from, x.to]), [[null, 0, 7], [null, 8, 15], [null, 16, 26]], 'three bars left over are not a section');
  assert.equal(sectionsOf(make({}, 16)), null); assert.equal(sectionsOf(make({ 0: 'A', 4: 'B' }, 8)), null, 'short enough to learn in one go');
});

test('a cut keeps every note, the bar numbers of the page and the tempo it starts at', () => {
  const whole = make(undefined, 24, { pace: PACE }); const cut = cutScore(whole, 16, 23);
  assert.equal(cut.bars.length, 8); assert.equal(barNo(cut, 0), 17); assert.equal(barNo(cut, 7), 24); assert.equal(barNo(whole, 0), 1);
  assert.deepEqual(flatNotes(cut).map((n) => [n.at + 64, n.s, n.f]), flatNotes(whole).filter((n) => n.at >= 64).map((n) => [n.at, n.s, n.f]));
  assert.equal(paceAt(whole, 31.9), 1); assert.equal(paceAt(whole, 32), 2); assert.equal(paceAt(cut, 0), 1); assert.equal(paceAt(cut, 26), 0.75);
  assert.equal(cutScore(whole, 8, 15).pace, undefined, 'one steady tempo needs no list'); assert.equal(cutScore(cut, 2, 3).first, 18, 'a cut of a cut');
  assert.equal(whole.bars[16].notes[0].f, 0); assert.ok(!('first' in whole));
});

test('a slur across the cut is picked, one inside it stays, and a grace note brings its own start', () => {
  const s = make(); const b = s.bars[8].notes; b[4].tech = 'p'; b[4].f = 0; b.unshift({ t: 0, d: 1, s: 2, f: 3, r: 'm', tech: 'h' }); s.bars[9].notes[0] = { ...s.bars[9].notes[0], f: 4, tech: '/', grace: 3 };
  assert.ok(soundNotes(s).find((n) => n.at === 32 && n.s === 2).prev, 'in the whole piece it is a hammer-on');
  const cut = cutScore(s, 8, 15); const first = flatNotes(cut).find((n) => n.at === 0 && n.s === 2);
  assert.equal(first.tech, undefined); assert.equal(flatNotes(cut).find((n) => n.at === 2.5).tech, 'p'); assert.equal(b[0].tech, 'h', 'the original is untouched');
  assert.equal(soundNotes(cut).find((n) => n.grace === 3).from, -1); assert.equal(flatNotes(cutScore(s, 9, 15)).find((n) => n.grace === 3)?.tech, '/', 'and survives a cut right before it');
});

test('names of sections read back', () => {
  for (const [id, want] of [['a--sec2', { base: 'a', from: 2, to: 2 }], ['a-b--sec2-3', { base: 'a-b', from: 2, to: 3 }], ['a--strum', { base: 'a--strum' }], ['s-x', { base: 's-x' }]]) assert.deepEqual(readSection(id), want);
  assert.equal(sectionId('a', 2), 'a--sec2'); assert.equal(sectionId('a', 2, 4), 'a--sec2-4');
});

test('each section is an item with its own speed, and the seams are items too', () => {
  const whole = find('mine'); assert.equal(whole.sections.length, 3); assert.equal(whole.note, 'About the whole.'); assert.deepEqual(whole.goals, [100, 200, 200]);
  const one = find('mine--sec1'); const two = find('mine--sec2'); const seam = find('mine--sec1-2');
  assert.equal(one.goal, 100); assert.equal(two.goal, 200, 'double time from its first bar'); assert.equal(two.bpm, 120); assert.equal(seam.goal, 100); assert.deepEqual(seam.score.pace, [[0, 1], [32, 2]]);
  assert.equal(one.note, 'About the opening.'); assert.equal(two.note, undefined); assert.match(seam.note, /seam between Opening and Middle/); assert.equal(two.score.bars.length, 8);
  for (const bad of ['mine--sec0', 'mine--sec4', 'mine--sec2-9', 'mine--sec3-2', 'gone--sec1']) assert.equal(find(bad), null, bad);
  assert.deepEqual(ladder(whole), ['mine--sec1', 'mine--sec2', 'mine--sec1-2', 'mine--sec3', 'mine--sec2-3', 'mine']);
  for (const id of ladder(whole)) { const a = annotate(find(id).score); assert.deepEqual(a.report.impossible, [], id); }
  const chart = { c: { id: 'c', kind: 'chart', title: 'C', bpm: 90, chords: Array(40).fill('G') } }; assert.equal(findCustom('c--sec1', 'guitar', chart), null); assert.ok(findCustom('c', 'guitar', chart));
});

test('the next step opens at four fifths of full speed, and at the end everything comes up to speed', () => {
  const steps = stepsOf(find('mine'), find); const p = {}; const at = (id, share, runs = 1) => { const x = find(id); p[id] = { runs, bpm: Math.round(x.goal * share) }; };
  assert.equal(stepIn(steps, p).id, 'mine--sec1'); at('mine--sec1', 0.6); assert.equal(stepIn(steps, p).id, 'mine--sec1'); at('mine--sec1', 0.8); assert.equal(stepIn(steps, p).id, 'mine--sec2');
  for (const x of steps) at(x.id, 0.85); assert.equal(stepIn(steps, p).id, 'mine--sec1', 'round again for the last fifth');
  for (const x of steps) at(x.id, 1); assert.ok(isLearned(p.mine, find('mine'))); assert.equal(stepIn(steps, p), null); assert.equal(upNext(find('mine'), p, find), 'mine');
});

test('the daily plan gives the piece its turn, and brings known sections back', () => {
  const day = 864e5; const progress = { guitar: {}, bass: {} }; const course = courseAt(courseFor('guitar', 'fingers'), 'advanced');
  const app = { inst: 'guitar', course, find, store: { songs: [shelf.mine], data: { progress } } };
  const last = () => planFor(app).at(-1); assert.deepEqual([last().kind, last().ref], ['piece', 'mine--sec1']);
  progress.guitar['mine--sec1'] = { runs: 5, bpm: 100, lastAt: Date.now() - 9 * day, dueAt: Date.now() - day, box: 2 };
  const plan = planFor(app); assert.equal(plan.at(-1).ref, 'mine--sec2'); assert.ok(plan.some((b) => b.ref === 'mine--sec1' && /know/.test(b.label)), 'the learned one is due again');
  for (const b of plan) assert.ok(b.kind === 'song' || b.kind === 'piece' ? true : b.kind === 'lesson');
  assert.ok(planFor({ ...app, inst: 'bass', course: courseAt(courseFor('bass', 'bass'), 'basics') }).every((b) => b.kind !== 'piece'), 'not on the bass');
  const none = planFor({ ...app, store: { songs: [], data: { progress: { guitar: {}, bass: {} } } } }); assert.equal(none.at(-1).kind, 'song');
});

test('bar numbers in words are the ones on the page', () => {
  const it = find('mine--sec2'); const s = annotate(it.score); const say = walkSteps(it, s, {}).map((x) => `${x.title}. ${x.say}`).join(' ');
  assert.match(say, /Bar 9\b/); assert.ok(!/\bBar [1-8]\b/.test(say), say); const n = /hardest spot is bar (\d+)/.exec(explain(s)); if (n) assert.ok(n[1] >= 9 && n[1] <= 16);
  const one = find('mine--sec1'); assert.deepEqual(hardBars(one, annotate(one.score)), [2, 3]); assert.deepEqual(hardBars({ hard: [11, 12] }, s), [2, 3]);
  const slip = walkSteps(one, annotate(one.score), {}).find((x) => x.id === 'slip'); assert.deepEqual([slip.from, slip.to], [2, 3]);
});

test('the player follows a change of tempo', () => {
  const ctx = { currentTime: 0 }; const engine = { ctx, start() {}, prepare() {}, pluck() {}, drum() {}, click() {} };
  const p = new Player(engine); p.load(make(undefined, 24, { pace: PACE }));
  assert.equal(p.rateAt(0), 1); assert.equal(p.rateAt(40), 2); assert.equal(p.rateAt(95), 1.5); assert.equal(p.topRate, 2);
  p.load(make()); assert.equal(p.rateAt(40), 1); assert.equal(p.topRate, 1);
});

test('signs on the tab: ghosts, grace notes, quarter tones and the vibrato arm', () => {
  assert.equal(fretText({ f: 7, soft: true }), '(7)'); assert.equal(fretText({ f: 0, tech: 'x' }), 'x'); assert.equal(fretText({ f: 12 }), '12');
  assert.equal(techWord({ f: 8, tech: 'b', by: 0.5 }), 'bend ½'); assert.equal(techWord({ f: 8, tech: 'b', by: 1.5 }), 'bend 1½'); assert.equal(techWord({ f: 8, tech: 'b', by: 2 }), 'bend 2'); assert.equal(shortWord({ f: 8, tech: 'b', by: 0.5 }), 'b½');
  assert.equal(shortWord({ f: 4, tech: '/', grace: 3 }), '3/'); assert.equal(shortWord({ f: 2, tech: '\\', grace: 3 }), '3\\'); assert.equal(shortWord({ f: 4, tech: '/' }), '/');
  const chord = [1, 2, 3].map((s) => ({ s, f: 7, tech: 'dip', by: 1 })); assert.deepEqual(chord.map((n) => signOwner(n, chord)), [true, false, false], 'one word for the chord');
  const two = [{ s: 3, tech: '/', grace: 3 }, { s: 6, tech: '/', grace: 3 }]; assert.ok(two.every((n) => signOwner(n, two)));
  assert.equal(parseChord('F#7b9').tones.map((t) => t.name).join(' '), 'F# A# C# E G'); assert.equal(chordInWords('F#7b9'), 'F sharp seven flat nine');
});

test('a strum in a fingerstyle piece is the thumb going across, not a pick', () => {
  const s = make({}, 2); s.bars[0].notes = [6, 5, 4, 3, 2, 1].map((n) => ({ t: 0, d: 2, s: n, f: n === 4 ? 2 : 0, r: 'd' })); s.bars[0].notes.push({ t: 2, d: 2, s: 6, f: 0, r: 'p' });
  const plan = planHands(annotate(s)); assert.equal(plan.strokes.length, 0); assert.equal(poseAt(plan, 0, 60).pick, null);
  assert.equal(poseAt(plan, 0, 60).right.p.s, 6); assert.equal(poseAt(plan, 0.11, 60).right.p.s, 1); assert.equal(poseAt(plan, 2, 60).right.p.s, 6);
  assert.ok(poseAt(planHands(annotate({ ...s, hand: 'strum' })), 0, 60).pick);
});

test('the thumb goes through several strings at once, and one finger is never laid over a lower fret', () => {
  const s = make({}, 1); s.bars[0].notes = [{ t: 0, d: 2, s: 6, f: 2, r: 'p' }, { t: 0, d: 2, s: 5, f: 2, r: 'p' }, { t: 0, d: 2, s: 4, f: 1, r: 'p' }, { t: 0, d: 2, s: 3, f: 2, r: 'i' }, { t: 2, d: 2, s: 6, f: 2, r: 'p' }];
  const a = annotate(s); const plan = planHands(a); assert.equal(poseAt(plan, 0, 60).right.p.s, 6); assert.equal(poseAt(plan, 0.11, 60).right.p.s, 4); assert.equal(poseAt(plan, 0, 60).right.i.s, 3);
  const g = Object.fromEntries(a.bars[0].notes.filter((n) => n.t === 0).map((n) => [n.s, n.l])); assert.equal(g[4], 1); assert.equal(new Set(Object.values(g)).size, 4, JSON.stringify(g));
});

test('voice: moving between sections', () => {
  const is = (said, want) => assert.deepEqual(parseCommand(said), want, said);
  is('section three', { type: 'section', from: 3, to: 3 }); is('go to section 12', { type: 'section', from: 12, to: 12 }); is('sections two to four', { type: 'section', from: 2, to: 4 }); is('play sections 1 and 2', { type: 'section', from: 1, to: 2 });
  is('next section', { type: 'section', step: 1 }); is('previous section', { type: 'section', step: -1 }); is('add the next section', { type: 'section', join: true }); is('join them up', { type: 'section', join: true });
  is('the whole piece', { type: 'loop', from: null, to: null }); is('whole tune', { type: 'loop', from: null, to: null }); is('next', { type: 'next' }); is('loop bar 42', { type: 'loop', from: 42, to: 42 }); is('section 0', null);
});

test('nothing that came with the app is cut up', () => { for (const c of COURSES) for (const l of c.lessons) assert.ok(!l.sections); });
