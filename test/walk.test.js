import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../public/js/content/lessons.js';
import { SONGS } from '../public/js/content/songs.js';
import { TRACKS } from '../public/js/content/hiphop.js';
import { customItem, findLesson, findSong } from '../public/js/content/find.js';
import { annotate } from '../public/js/music/fingering.js';
import { heldShapes } from '../public/js/music/motion.js';
import { keyBars, walkSteps } from '../public/js/coach/walk.js';
import { parseCommand } from '../public/js/voice/commands.js';
import { Player } from '../public/js/audio/engine.js';
import { parseTab } from '../public/js/music/tabparse.js';
import { Voice } from '../public/js/voice/voice.js';

const all = [
  ...COURSES.flatMap((c) => c.lessons.map((l) => findLesson(l.id, c.inst))),
  ...TRACKS.flatMap((s) => ['', '--full'].map((w) => findSong(`s-${s.id}${w}`, 'bass'))),
  ...SONGS.flatMap((s) => [...s.ways.map((w) => findSong(`s-${s.id}${w === 'fingers' ? '' : '--' + w}`, 'guitar')), findSong(`s-${s.id}`, 'bass')]),
].map((item) => ({ item, score: annotate(item.score) }));

test('every lesson, lick and song has a walkthrough that can be said out loud', () => {
  assert.ok(all.length > 180);
  for (const { item, score } of all) {
    const steps = walkSteps(item, score); const n = score.bars.length;
    assert.equal(steps[0].id, 'hear'); assert.equal(steps.at(-1).id, 'done'); assert.ok(steps.length >= 3 && steps.length <= 7, `${item.id} has ${steps.length} steps`);
    for (const s of steps) {
      const where = `${item.id} ${s.id}`;
      assert.ok(s.from >= 0 && s.to < n && s.from <= s.to, `${where}: bars ${s.from} to ${s.to} of ${n}`); assert.ok(s.bpm >= 30 && s.bpm <= 280, `${where} at ${s.bpm}`);
      assert.ok(s.say.length > 15 && s.say.length < 520, `${where} says ${s.say.length} letters`); assert.doesNotMatch(s.say, /undefined|null|NaN|[#/\\=<>_*{}[\]]|\s{2}|\.\.|\d\.\d/, `${where}: ${s.say}`);
      for (const [, b] of s.say.matchAll(/\b[Bb]ars? (\d+)/g)) assert.ok(Number(b) <= n, `${where} names bar ${b} of ${n}`);
      if (s.turns.includes('you')) assert.equal(s.turns[s.turns.indexOf('you') - 1], 'me', 'you always hear it first');
    }
    assert.ok(steps[0].say.includes(String(item.goal))); assert.ok((steps[0].to - steps[0].from + 1) * score.beats * 60 / item.goal <= 21 || steps[0].to - steps[0].from <= 1, `${item.id} listens for at most twenty seconds`);
    const hard = score.report.hardest?.bar; if (score.report.hardest?.cost >= 0.8) assert.ok(steps.some((s) => s.id === 'slip' && s.from <= hard && s.to >= hard), `${item.id} covers its hardest bar`);
  }
});

test('what it says about the hands is what the tab says', () => {
  const step = (id, at, inst = 'guitar') => { const { item, score } = all.find((x) => x.item.id === id && x.score.inst === inst); return walkSteps(item, score).find((s) => s.id === at).say; };
  assert.match(step('g4', 'bar-1'), /Hold C: ring on string 5, fret 3, middle on string 4, fret 2, index on string 2, fret 1\. Picking hand: thumb with middle, thumb, thumb, thumb\./);
  assert.match(step('af3', 'bar-1'), /down, down, up, down, down, up, down, up/); assert.match(step('ab4', 'bar-1', 'bass'), /index finger over fret 5.*index and middle in turn/);
  assert.match(step('b1', 'bar-1', 'bass'), /All open strings/); assert.match(step('ab8', 'bar-1', 'bass'), /[Hh]ammer from the open string to fret 2 on string 3.*slap, slap, pop, slap/);
});

test('a few bars, or a pasted tab with no words of its own, get a walkthrough too', () => {
  const { item, score } = all.find((x) => x.item.id === 'ag5'); const steps = walkSteps(item, score, { working: 132, from: 1, to: 2 });
  assert.ok(steps.every((s) => s.from >= 1 && s.to <= 2)); assert.deepEqual(steps.map((s) => s.id), ['hear', 'bar-2', 'bar-3', 'done']); assert.match(steps[0].say, /^Here are bars 2 to 3 at full speed/);
  const mine = customItem({ id: 'c1', kind: 'tab', inst: 'guitar', title: 'Mine', bpm: 90, score: parseTab('e|--0---0-|\nB|--1---1-|\nG|--0---0-|\nD|--2---2-|\nA|3---3---|\nE|--------|') }, 'guitar'); assert.ok(mine?.score);
  const own = walkSteps(mine, annotate(mine.score)); assert.ok(own.length >= 3); assert.match(own[0].say, /at full speed/);
});

test('a long piece is cut to its first, hardest and busiest bars, in order', () => {
  for (const { item, score } of all) { const list = keyBars(score).map((x) => x.i); assert.ok(list.length >= 1 && list.length <= 4, item.id); assert.deepEqual(list, [...list].sort((a, b) => a - b)); assert.ok(list.includes(0) || !score.bars[0].notes.length, `${item.id} starts at the start`); }
});

test('a chord grip agrees with the finger numbers in the tab', () => {
  let grips = 0;
  for (const { item, score } of all) score.bars.forEach((bar, i) => { for (const { shape, notes } of heldShapes(score, bar)) { grips++; for (const n of notes) if (n.f > 0 && n.l && shape.frets[n.s - 1] === n.f) assert.equal(String(shape.fingers[n.s - 1]), String(n.l), `${item.id} bar ${i + 1} string ${n.s}`); } });
  assert.ok(grips > 400);
});

test('ways to ask for it, and what must still mean something else', () => {
  for (const t of ['show me', 'show me how', 'Show me how it goes', 'walk me through it', 'demo', 'how do I play this?', 'teach me this']) assert.deepEqual(parseCommand(t), { type: 'walk' }, t);
  assert.deepEqual(parseCommand('show me bar five'), { type: 'walk', from: 5, to: 5 }); assert.deepEqual(parseCommand('show me bars 2 to 4'), { type: 'walk', from: 2, to: 4 });
  assert.deepEqual(parseCommand('moving hands'), { type: 'watch', on: true }); assert.deepEqual(parseCommand('hide the hands'), { type: 'watch', on: false }); assert.deepEqual(parseCommand('moving hands off'), { type: 'watch', on: false });
  assert.equal(parseCommand('show me a G').type, 'chord'); assert.equal(parseCommand('show me E minor pentatonic').type, 'scale'); assert.equal(parseCommand('teach me strumming').type, 'course'); assert.equal(parseCommand('show left hand fingers').type, 'hands'); assert.equal(parseCommand('moving').type, 'layout');
});

test('the player stops by itself after so many times round, and lets the last note ring', async () => {
  let now = 0; const plucked = [];
  const engine = { wake: async () => {}, prepare() {}, hush() {}, drum() {}, pluck: (m, t) => plucked.push(t), get now() { return now; }, get heard() { return now; } };
  const p = new Player(engine); const { score } = all.find((x) => x.item.id === 'g4'); p.load(score); p.mix.countIn = false; p.setLoop(0, 0); p.setBpm(240); // one bar is a second
  const seen = []; p.on((e) => { if (['lap', 'stop'].includes(e.type)) seen.push([e.type, e.lap ?? e.laps, e.ended]); if (e.type === 'lap') p.mix.thumb = p.mix.finger = e.lap % 2 === 0; });
  await p.play({ laps: 2, tail: 0.05 }); const start = now + 0.12;
  while (p.playing && now < 5) { now += 0.02; p.fill(); if (p.closing) { assert.ok(p.position().beat < 4, 'never past the end of the loop'); await new Promise((ok) => setTimeout(ok, 0)); if (now > start + 2.2) break; } }
  await new Promise((ok) => setTimeout(ok, 350)); assert.equal(p.playing, false); assert.deepEqual(seen, [['lap', 1, undefined], ['stop', 2, true]]); assert.equal(p.rest, 0);
  assert.ok(plucked.length > 3 && plucked.every((t) => t < start + 1.01), 'the second time round is left to the player');
  await p.play({ laps: 1 }); p.stop(); assert.deepEqual(seen.at(-1), ['stop', 0, false]); assert.equal(p.closing, null);
});

function speaker({ mute = false } = {}) {
  const said = []; let live = null;
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  globalThis.speechSynthesis = { speaking: false, cancel() { const u = live; live = null; if (u) setTimeout(() => u.onerror?.({ error: 'interrupted' }), 0); }, speak(u) { if (mute) return; live = u; setTimeout(() => { if (live !== u) return; u.onstart?.(); said.push(u.text); setTimeout(() => { if (live === u) { live = null; u.onend?.(); } }, 5); }, 0); } };
  return said;
}
const voice = () => new Voice({ onCommand() {}, onHear() {}, onState() {} });

test('telling waits for the voice, sentence by sentence, and a hush ends it at once', async () => {
  const said = speaker(); const v = voice();
  await v.tell('One thing. Then “another.” And a last bit'); assert.deepEqual(said, ['One thing.', 'Then “another.”', 'And a last bit']); assert.ok(v.deafUntil < performance.now() + 1000);
  said.length = 0; const t0 = performance.now(); const long = v.tell('Never. '.repeat(400)); setTimeout(() => v.hush(), 20); await long; assert.ok(performance.now() - t0 < 500 && said.length < 20);
  await new Promise((ok) => setTimeout(ok, 30)); const n = said.length; await new Promise((ok) => setTimeout(ok, 30)); assert.equal(said.length, n, 'nothing more is said');
  const first = v.tell('Cut short. By the next.'); const second = v.tell('Now this.'); await first; await second; assert.equal(said.at(-1), 'Now this.');
});

test('with no voice, or the voice off, it waits about as long as reading takes', async () => {
  speaker({ mute: true }); const v = voice(); let t = performance.now(); await v.tell('Four words of text', { quiet: true }); const quiet = performance.now() - t; assert.ok(quiet > 1000 && quiet < 3000, quiet); assert.ok(!(v.deafUntil > performance.now()), 'and still listens');
  t = performance.now(); await v.tell('Four words of text'); assert.ok(performance.now() - t < 5000); assert.equal(v.dumb, true); t = performance.now(); await v.tell('Four words of text'); assert.ok(performance.now() - t < 3000, 'it does not try a dead voice again');
  const w = voice(); w.tts = { speak: async () => { throw Object.assign(new Error('off'), { code: 'not_granted' }); }, stop: async () => {} }; await w.tell('No.'); assert.equal(w.muted, true);
  const x = voice(); const heard = []; x.tts = { speak: async (s) => { heard.push(s); }, stop: async () => {} }; await x.tell('Yes. Two sentences.'); assert.deepEqual(heard, ['Yes. Two sentences.']);
  delete globalThis.speechSynthesis; delete globalThis.SpeechSynthesisUtterance;
});
