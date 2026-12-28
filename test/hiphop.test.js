import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, RECORDS, voicing } from '../public/js/content/hiphop.js';
import { SONGS } from '../public/js/content/songs.js';
import { COURSES, courseAt, courseFor } from '../public/js/content/lessons.js';
import { findCustom, findSong, levelFor, shelfFor, songRef } from '../public/js/content/find.js';
import { GROOVES, drumHits, planFor, swingAt } from '../public/js/music/grooves.js';
import { flatNotes, noteMidi, scoreBeats } from '../public/js/music/score.js';
import { parseChord, pitchClass, scaleNotes } from '../public/js/music/theory.js';
import { annotate } from '../public/js/music/fingering.js';
import { parseCommand } from '../public/js/voice/commands.js';
import { planFor as sessionFor } from '../public/js/views/today.js';
import { renderDrum, renderTone } from '../public/js/audio/synth.js';

const parts = TRACKS.flatMap((t) => [[`${t.id} simple`, t.bass, t], [`${t.id} full`, t.full, t]]);

test('every note belongs to its chord or the key, and the ones that do not say so', () => {
  for (const [name, s, t] of parts) {
    const key = new Set(scaleNotes(...t.key).map((n) => pitchClass(n.name ?? n)));
    s.bars.forEach((b, i) => { const cs = b.chord.split(' '); for (const n of b.notes) {
      const c = parseChord(cs[Math.min(cs.length - 1, Math.floor((n.t / 4) * cs.length))]); assert.ok(c, `${name}: ${b.chord}`);
      const pc = noteMidi(s, n) % 12; const fits = c.tones.some((x) => x.pc === pc) || key.has(pc);
      assert.equal(fits, !n.pass, `${name} bar ${i + 1} beat ${n.t}: string ${n.s} fret ${n.f}`);
    } });
  }
});

test('the bass starts each bar on or just after beat one, on the root, and stays inside the bar', () => {
  for (const [name, s] of parts) s.bars.forEach((b, i) => {
    const first = b.notes[0]; assert.ok(first.t <= 0.5, `${name} bar ${i + 1}`);
    assert.equal(noteMidi(s, first) % 12, pitchClass(parseChord(b.chord.split(' ')[0]).bass), `${name} bar ${i + 1} starts on the bass note of ${b.chord}`);
    for (const n of b.notes) assert.ok(n.t + n.d <= 4 + 1e-6 && n.d > 0, `${name} bar ${i + 1}`);
  });
});

test('a hand can play it: nothing impossible, and the simple parts stay low, slow and single', () => {
  for (const [name, s, t] of parts) assert.deepEqual(annotate(s).report.impossible, [], name);
  for (const t of TRACKS) {
    const notes = flatNotes(t.bass);
    assert.ok(notes.every((n) => n.f <= 5), `${t.id} stays in the first five frets`);
    assert.ok(notes.every((n) => (n.at * 2) % 1 === 0 && !n.tech), `${t.id}: eighth notes at most, nothing fancy`);
    assert.equal(new Set(notes.map((n) => n.at)).size, notes.length, `${t.id}: one note at a time`);
    assert.ok(flatNotes(t.full).length > notes.length, `${t.id}: the full part has more in it`);
    assert.ok(t.level <= 3 && t.hard >= 4);
  }
});

test('both parts, the band and the drums are the same length and follow the same chords', () => {
  for (const t of TRACKS) {
    assert.deepEqual(t.bass.bars.map((b) => b.chord), t.full.bars.map((b) => b.chord), t.id);
    assert.equal(t.plan.length, t.bass.bars.length, t.id); assert.match(t.plan, /^[mhfid]+$/); assert.ok(GROOVES[t.groove]);
    for (const b of t.band) assert.equal(scoreBeats(b), scoreBeats(t.bass), t.id);
    for (const b of t.band.filter((x) => x.inst === 'keys')) for (const n of flatNotes(b)) assert.ok(noteMidi(b, n) >= 55 && noteMidi(b, n) <= 90, `${t.id}: keys at ${noteMidi(b, n)}`);
  }
  assert.deepEqual(voicing('Em7'), [55, 59, 62, 64]);
});

test('the tunes in the band stay in key, apart from the blue notes marked as such', () => {
  for (const t of TRACKS) for (const b of t.band.filter((x) => x.inst === 'keys')) {
    const key = new Set(scaleNotes(...t.key).map((n) => pitchClass(n.name ?? n)));
    b.bars.forEach((bar, i) => { const c = parseChord(bar.chord.split(' ')[0]); for (const n of bar.notes) if (!n.pass) assert.ok(key.has(n.f % 12) || bar.chord.split(' ').some((x) => parseChord(x).tones.some((y) => y.pc === n.f % 12)), `${t.id} bar ${i + 1}: ${n.f} over ${c.name}`); });
  }
});

test('the remixes sit on the guitar versions: same key, length and speed', () => {
  const pairs = [['river-remix', 'red-river'], ['rag-remix', 'entertainer']];
  for (const [mix, tune] of pairs) {
    const t = TRACKS.find((x) => x.id === mix); const s = SONGS.find((x) => x.id === tune);
    assert.equal(t.bpm, s.bpm); assert.equal(t.key[0], s.key);
    assert.deepEqual(t.bass.bars.map((b) => b.chord), s.guitar.bars.map((b) => b.chord), mix);
  }
});

test('drum patterns are well formed, stay inside the piece and have a backbeat', () => {
  for (const [id, g] of Object.entries(GROOVES)) {
    for (const v of ['m', 'h', 'f', 'i']) for (const [kind, p] of Object.entries(g[v])) { assert.ok([16, 32].includes(p.length), `${id} ${v} ${kind}`); assert.match(p, /^[Xxo.23]+$/); }
    const hits = drumHits(id, { bars: 9, plan: 'immmfhhhd' });
    assert.ok(hits.every((h) => h.at >= 0 && h.at < 36 && h.gain > 0 && h.gain <= 1), id);
    assert.ok(hits.every((h, i) => !i || hits[i - 1].at <= h.at), 'in order');
    assert.deepEqual(hits.filter((h) => h.at >= 32).map((h) => h.at), [32], 'the drop leaves one hit');
    const back = hits.filter((h) => ['snare', 'clap'].includes(h.kind) && h.at >= 4 && h.at < 8).map((h) => h.at - 4);
    if (id === 'trap') assert.deepEqual(back, [2]); else assert.ok([1, 3].every((b) => back.includes(b)), id);
    assert.ok(drumHits(id, { bars: 2, beats: 3 }).every((h) => h.at < 6), 'waltzes get cut to size');
  }
  assert.equal(drumHits('plain', { bars: 4 }), null);
  assert.equal(planFor(2), 'mm'); assert.equal(planFor(4), 'mmmf'); assert.equal(planFor(9), 'mmmmmmmff'); assert.equal(planFor(3, 'i'), 'imm');
});

test('swing moves the second sixteenth and nothing else', () => {
  for (const at of [0, 0.5, 1, 7.5]) assert.equal(swingAt(at, 0.6), at);
  assert.ok(Math.abs(swingAt(0.25, 0.6) - 0.3) < 1e-9); assert.ok(Math.abs(swingAt(3.75, 0.6) - 3.8) < 1e-9);
  assert.equal(swingAt(0.25, 0.5), 0.25);
  let last = -1; for (let t = 0; t < 2; t += 1 / 48) { const x = swingAt(t, 0.6); assert.ok(x > last); last = x; }
  const lope = drumHits('boombap', { bars: 1, shuffle: true }).filter((h) => h.kind === 'hat').map((h) => h.at % 1);
  assert.ok(lope.every((x) => [0, 2 / 3, 5 / 6].some((y) => Math.abs(x - y) < 1e-6)) && lope.filter((x) => Math.abs(x - 2 / 3) < 1e-6).length === 4, 'under a shuffle the off-beats land late');
});

test('drums and keys make a sound that starts, stays in range and stops', () => {
  for (const make of [...['boom', 'snare', 'clap', 'hat', 'open', 'cow', 'shake'].map((k) => () => renderDrum(k, 22050)), ...['keys', 'lead', 'pad', 'sub'].map((s) => () => renderTone(s, 110, 22050))]) {
    const a = make(); assert.ok(a.every(Number.isFinite)); const peak = a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(peak > 0.25 && peak < 1.6); assert.ok(Math.abs(a.at(-1)) < 0.05, 'no click at the end');
  }
});

test('tracks are found by id, in two parts, on bass only', () => {
  const t = TRACKS[0]; const easy = findSong('s-corner-store', 'bass'); const full = findSong('s-corner-store--full', 'bass');
  assert.equal(easy.score, t.bass); assert.equal(full.score, t.full); assert.equal(easy.groove, 'boombap');
  assert.deepEqual(easy.ways.map((w) => w.id), ['s-corner-store', 's-corner-store--full']); assert.equal(full.way, 'full');
  assert.equal(findSong('s-corner-store', 'guitar'), null); assert.ok(!shelfFor('guitar').some((x) => x.track)); assert.ok(shelfFor('bass').length > SONGS.length);
  assert.equal(findSong('s-red-river', 'bass').score, SONGS[0].bass, 'the old bass parts are still there');
  const ids = [...TRACKS, ...SONGS].map((x) => x.id); assert.equal(new Set(ids).size, ids.length);
  const titles = [...COURSES.flatMap((c) => c.lessons), ...TRACKS, ...SONGS].map((x) => x.title.toLowerCase()); for (const x of TRACKS) assert.equal(titles.filter((y) => y === x.title.toLowerCase()).length, 1, x.title);
  for (const x of TRACKS) for (const w of [x.note, x.listen, x.slip, x.fullNote, x.fullListen, x.fullSlip]) assert.ok(w?.length > 10 && !/—|!/.test(w), x.id);
});

test('each level gets its own part, and the daily plan deals the tracks out', () => {
  const app = (level) => ({ inst: 'bass', course: courseAt(courseFor('bass', 'bass'), level), store: { data: { progress: { bass: {}, guitar: {} } } } });
  assert.equal(songRef(TRACKS[0], app('basics').course), 's-corner-store'); assert.equal(songRef(TRACKS[0], app('advanced').course), 's-corner-store--full');
  assert.equal(levelFor(TRACKS[0], app('basics').course), 1); assert.equal(levelFor(TRACKS[0], app('advanced').course), 4);
  const real = Date.now; const seen = { basics: new Set(), advanced: new Set() };
  try { for (let d = 0; d < 40; d++) for (const level of ['basics', 'advanced']) { Date.now = () => 1.8e12 + d * 864e5; for (const b of sessionFor(app(level))) if (b.kind === 'song') { seen[level].add(b.ref); assert.ok(findSong('s-' + b.ref, 'bass'), b.ref); } } } finally { Date.now = real; }
  assert.ok([...seen.basics].some((x) => x === 'corner-store') && ![...seen.basics].some((x) => x.endsWith('--full')));
  assert.ok([...seen.advanced].some((x) => x.endsWith('--full')) && [...seen.advanced].every((x) => x.endsWith('--full') || !TRACKS.some((t) => t.id === x)));
});

test('a pasted song keeps the beat it was given', () => {
  const score = TRACKS[0].bass; const song = { id: 'u1', kind: 'tab', inst: 'bass', title: 'x', bpm: 90, score, text: '' };
  assert.equal(findCustom('u1', 'bass', { u1: { ...song, beat: 'trap' } }).groove, 'trap'); assert.equal(findCustom('u1', 'bass', { u1: song }).groove, undefined);
  for (const r of RECORDS) { assert.ok(GROOVES[r.beat], r.title); assert.ok(r.bpm >= 40 && r.bpm <= 220 && r.by && r.about); assert.ok(!('tab' in r) && !('notes' in r)); }
});

test('the words for it', () => {
  for (const t of ['hip hop', 'hiphop', 'play some hip hop', 'open the hip hop songs', 'hip-hop tracks', 'rap']) assert.deepEqual(parseCommand(t), { type: 'hiphop' }, t);
  for (const [t, beat] of [['boom bap beat', 'boombap'], ['trap', 'trap'], ['put on a trap beat', 'trap'], ['g-funk', 'gfunk'], ['disco drums', 'party'], ['hip hop beat', 'boombap'], ['country drums', 'plain'], ['next beat', 'next'], ['try another beat', 'next'], ['play a lazy beat', 'lazy'], ['electro', 'electro']]) assert.deepEqual(parseCommand(t), { type: 'beat', beat }, t);
  for (const [t, way] of [['full part', 'full'], ['play the full part', 'full'], ['simple part', 'easy'], ['the easy version', 'easy']]) assert.deepEqual(parseCommand(t), { type: 'way', way }, t);
  assert.deepEqual(parseCommand('too easy'), { type: 'rate', grade: 'easy' }); assert.deepEqual(parseCommand('the hard part'), { type: 'loopHard' }); assert.deepEqual(parseCommand('drums off'), { type: 'toggle', what: 'band', on: false });
  assert.deepEqual(parseCommand('open Night Bus'), { type: 'open', query: 'night bus' }); assert.deepEqual(parseCommand('blues scale') ?? null, parseCommand('blues scale') ?? null); assert.notEqual(parseCommand('country')?.type, 'beat');
});
