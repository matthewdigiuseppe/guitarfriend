import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand, wordsToNumbers, HELP, HINTS } from '../public/js/voice/commands.js';
import { renderPluck } from '../public/js/audio/synth.js';
import { detectPitch, OnsetDetector } from '../public/js/audio/pitch.js';
import { analyseTiming, describeTiming } from '../public/js/audio/timing.js';
import { grade, planSession } from '../public/js/coach/plan.js';
import { GUITAR_COURSE, BASS_COURSE } from '../public/js/content/lessons.js';
import { SONGS } from '../public/js/content/songs.js';
import { midiToFreq, TUNINGS, freqToMidi } from '../public/js/music/theory.js';

const is = (said, want) => assert.deepEqual(parseCommand(said), want, said);

test('numbers as people say them', () => {
  assert.equal(wordsToNumbers('tempo one hundred and four'), 'tempo 104');
  assert.equal(wordsToNumbers('tempo one twenty five'), 'tempo 125');
  assert.equal(wordsToNumbers('eighty five'), '85');
});

test('voice: transport and speed', () => {
  is('Play.', { type: 'play' });
  is('okay stop', { type: 'stop' });
  is('Tempo eighty', { type: 'tempo', bpm: 80 });
  is('set the tempo to 92', { type: 'tempo', bpm: 92 });
  is('temple 72', { type: 'tempo', bpm: 72 });
  is('slower', { type: 'nudge', by: -5 });
  is('a little faster', { type: 'nudge', by: 5 });
  is('much slower', { type: 'nudge', by: -15 });
  is('half speed', { type: 'speed', percent: 50 });
  is('seventy five percent', { type: 'speed', percent: 75 });
  is('tempo 900', null);
});

test('voice: loops, parts, view', () => {
  is('loop bar two', { type: 'loop', from: 2, to: 2 });
  is('loop bars 2 to 4', { type: 'loop', from: 2, to: 4 });
  is('loop off', { type: 'loop', from: null, to: null });
  is('the hard part', { type: 'loopHard' });
  is('just the thumb', { type: 'parts', parts: 'thumb' });
  is('both', { type: 'parts', parts: 'both' });
  is('base mode', { type: 'instrument', inst: 'bass' });
  is('page view', { type: 'layout', layout: 'page' });
  is('click off', { type: 'toggle', what: 'click', on: false });
});

test('voice: chords survive bad spelling by the recogniser', () => {
  is('show me G seven', { type: 'chord', name: 'G7' });
  is('show me a minor', { type: 'chord', name: 'Am' });
  is('show me a G', { type: 'chord', name: 'G' });
  is('show me B flat minor', { type: 'chord', name: 'Bbm' });
  is('what is F sharp minor seven', { type: 'chord', name: 'F#m7' });
  is('show me see', { type: 'chord', name: 'C' });
  is('show me E', { type: 'chord', name: 'E' });
  is('C#m7 chord', { type: 'chord', name: 'C#m7' });
});

test('voice: scales, keys, jams', () => {
  is('G major pentatonic', { type: 'scale', root: 'G', scale: 'major pentatonic' });
  is('show me the A blues scale', { type: 'scale', root: 'A', scale: 'blues' });
  is('E minor pentatonic scale', { type: 'scale', root: 'E', scale: 'minor pentatonic' });
  is('jam in A at ninety', { type: 'jam', root: 'A', scale: 'major', bpm: 90 });
  is('jam in E minor', { type: 'jam', root: 'E', scale: 'minor', bpm: null });
  is('key of B flat', { type: 'key', root: 'Bb' });
});

test('voice: songs and coach', () => {
  is('open Red River Valley', { type: 'open', query: 'red river valley' });
  is('Coach, why does my thumb rush?', { type: 'ask', text: 'why does my thumb rush?' });
});

test('voice: chatter does not trigger anything', () => {
  for (const s of ['did you feed the dog', 'I think dinner is ready', 'that was a long day', 'stop it you two', 'he said play nicely with your brother', 'a', 'the', '']) {
    const c = parseCommand(s);
    assert.ok(c === null || s === 'a', `"${s}" ran ${JSON.stringify(c)}`);
  }
});

test('voice: every phrase the app tells you to say actually works', () => {
  for (const phrase of [...HELP.flatMap(([, p]) => p), ...Object.values(HINTS).flat()]) assert.ok(parseCommand(phrase), phrase);
});

const sr = 44100;
test('every open string and high frets are in tune to within 4 cents, and the detector agrees', () => {
  for (const midi of [...TUNINGS.bass, ...TUNINGS.guitar, 71, 76]) {
    const wave = renderPluck(midiToFreq(midi), sr, { seconds: 1, dark: midi < 45 ? 0.6 : 0.35 });
    const got = detectPitch(wave.slice(8000, 8000 + 8192), sr);
    assert.ok(got, `no pitch for ${midi}`);
    const cents = (freqToMidi(got.freq) - midi) * 100;
    assert.ok(Math.abs(cents) < 4, `${midi} is off by ${cents.toFixed(1)} cents`);
  }
});

test('silence and noise are not notes', () => {
  assert.equal(detectPitch(new Float32Array(4096), sr), null);
  assert.equal(detectPitch(Float32Array.from({ length: 4096 }, () => Math.random() * 0.4 - 0.2), sr), null);
});

function strum(times, seconds) {
  const wave = new Float32Array(seconds * sr);
  times.forEach((t, i) => {
    const n = renderPluck(midiToFreq([48, 52, 48, 52][i % 4]), sr, { seconds: 1.2, seed: i + 1 });
    const at = Math.round(t * sr);
    for (let k = 0; k < n.length && at + k < wave.length; k++) wave[at + k] += n[k] * 0.4;
  });
  return wave;
}
const listen = (wave) => {
  const d = new OnsetDetector(sr);
  const found = [];
  for (let i = 0; i < wave.length; i += 1100) found.push(...d.push(wave.subarray(i, Math.min(wave.length, i + 1100))));
  return found;
};

test('onset detector finds overlapping ringing notes, once each, within 12 ms', () => {
  const times = Array.from({ length: 16 }, (_, i) => 0.3 + i * 0.6);
  const found = listen(strum(times, 11));
  assert.equal(found.length, times.length);
  found.forEach((t, i) => assert.ok(Math.abs(t - times[i]) < 0.012, `${t} vs ${times[i]}`));
});

const jitter = (n, bpm, sdMs, drift = 0) => {
  let t = 1; let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  return Array.from({ length: n }, (_, i) => {
    const gauss = Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
    const at = t + (gauss * sdMs) / 1000;
    t += 60 / (bpm * (1 + (drift * i) / n));
    return at;
  });
};

test('timing analysis recovers tempo and spread from simulated players', () => {
  const tight = analyseTiming(jitter(64, 80, 8), { bpm: 80 });
  const loose = analyseTiming(jitter(64, 80, 35), { bpm: 80 });
  assert.ok(Math.abs(tight.steadiness - 8) < 2.5, `tight ${tight.steadiness}`);
  assert.ok(Math.abs(loose.steadiness - 35) < 9, `loose ${loose.steadiness}`);
  assert.ok(Math.abs(tight.playedBpm - 80) < 0.5);
  const fast = analyseTiming(jitter(32, 88, 10), { bpm: 80 });
  assert.ok(Math.abs(fast.tempoError - 10) < 1.5);
  assert.ok(analyseTiming(jitter(48, 80, 8, 0.12), { bpm: 80 }).drift > 3);
});

test('timing analysis is unmoved by constant latency, tolerates a skipped beat, and refuses to judge thin data', () => {
  const base = jitter(32, 80, 10);
  const a = analyseTiming(base, { bpm: 80 });
  const b = analyseTiming(base.map((t) => t + 0.18), { bpm: 80 });
  assert.ok(Math.abs(a.steadiness - b.steadiness) < 1e-6);
  const gap = analyseTiming(base.filter((_, i) => i !== 9), { bpm: 80 });
  assert.equal(gap.missed, 1);
  assert.equal(analyseTiming([1, 2, 3], { bpm: 80 }).ok, false);
  assert.match(describeTiming({ ...a, bpm: 80 }), /milliseconds/);
});

test('speed is earned by three clean runs and lost by one bad one', () => {
  const l = GUITAR_COURSE[0];
  let p = null; let now = 1e12;
  for (let i = 0; i < 2; i++) p = grade(p, l, 'clean', now++).progress;
  assert.equal(p.bpm, l.bpm);
  p = grade(p, l, 'clean', now++).progress;
  assert.equal(p.bpm, 70);
  const lost = grade(p, l, 'lost', now).progress;
  assert.ok(lost.bpm < 70 && lost.streak === 0);
  for (let i = 0; i < 60; i++) p = grade(p, l, 'clean', now++).progress;
  assert.equal(p.bpm, l.goal);
});

test('a session interleaves: the new thing appears twice, never back to back', () => {
  const now = Date.UTC(2026, 11, 27);
  for (const course of [GUITAR_COURSE, BASS_COURSE]) {
    const progress = {};
    for (let upTo = 0; upTo <= course.length; upTo++) {
      if (upTo) { const l = course[upTo - 1]; progress[l.id] = { bpm: l.goal, streak: 0, box: 1, runs: 5, lastAt: now - upTo * 1e8, dueAt: now - 1, updatedAt: now }; }
      const s = planSession({ course, progress, songs: SONGS, now });
      assert.ok(s.length >= 3 && s.length <= 5);
      const cur = course[Math.min(upTo, course.length - 1)].id;
      assert.equal(s.filter((b) => b.ref === cur).length, 2, `after ${upTo}`);
      for (let i = 1; i < s.length; i++) assert.notEqual(s[i].ref, s[i - 1].ref);
      assert.equal(new Set(s.map((b) => b.id)).size, s.length);
    }
  }
});
