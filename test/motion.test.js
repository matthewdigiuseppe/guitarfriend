import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../public/js/content/lessons.js';
import { findLesson, findSong } from '../public/js/content/find.js';
import { SONGS } from '../public/js/content/songs.js';
import { TRACKS } from '../public/js/content/hiphop.js';
import { annotate } from '../public/js/music/fingering.js';
import { flatNotes, isSlur, isStroke, makeScore, scoreBeats } from '../public/js/music/score.js';
import { heldShapes, planHands, poseAt } from '../public/js/music/motion.js';
import { bar } from '../public/js/content/write.js';

const all = [
  ...COURSES.flatMap((c) => c.lessons.map((l) => [l.id, findLesson(l.id, c.inst)])),
  ...TRACKS.flatMap((s) => ['', '--full'].map((w) => findSong(`s-${s.id}${w}`, 'bass'))).map((x) => [x.id, x]),
  ...SONGS.flatMap((s) => [...s.ways.map((w) => findSong(`s-${s.id}${w === 'fingers' ? '' : '--' + w}`, 'guitar')), findSong(`s-${s.id}`, 'bass')].map((x) => [`${x.id} ${x.score.inst}`, x])),
].map(([id, x]) => ({ id, score: annotate(x.score), goal: x.goal, bpm: x.bpm }));

test('every finger is where the tab says when the note sounds, at both ends of the tempo', () => {
  let checked = 0;
  for (const { id, score, bpm, goal } of all) for (const speed of [bpm, goal]) {
    const plan = planHands(score);
    for (const n of flatNotes(score)) {
      const pose = poseAt(plan, n.at, speed); const where = `${id} at ${speed}: beat ${n.at}, string ${n.s} fret ${n.f}`;
      if (n.f > 0 && n.l) { const x = pose.left[n.l]; assert.ok(x.down && x.lift <= 0.25, `${where} is down (finger ${n.l})`); assert.equal(x.f, n.f, where); assert.ok(n.s <= x.s && n.s >= x.top, `${where} covers the string`); }
      // Nothing may be holding down a string that has to ring open or lower.
      for (const [g, x] of Object.entries(pose.left)) if (x?.down && n.tech !== 'x' && n.s <= x.s && n.s >= x.top) assert.ok(x.f <= n.f, `${where}: finger ${g} is in the way at fret ${x.f}`);
      if (n.r && !isSlur(n)) { if (isStroke(n.r)) { const mates = flatNotes(score).filter((m) => m.at === n.at && m.r === n.r).map((m) => m.s); assert.ok(Math.abs(pose.pick.y - (n.r === 'd' ? Math.max(...mates) : Math.min(...mates))) < 0.05 && pose.pick.lift === 0 && pose.pick.hit > 0.99, `${where}: pick at ${pose.pick.y}`); } else { assert.equal(pose.right[n.r].hit, 1, where); assert.ok(Math.abs(pose.right[n.r].k) < 1e-6, where); } }
      checked++;
    }
  }
  assert.ok(checked > 10000, checked);
});

test('a single pick stroke starts on its string and goes the way the arrow says', () => {
  const score = annotate(makeScore({ inst: 'guitar', hand: 'pick', bars: [bar('G', '3:0 3:0 3:0 3:0')] })); const plan = planHands(score);
  for (const [at, dir] of [[0, -1], [1, -1]]) { const y = (t) => poseAt(plan, t, 60).pick.y; assert.ok(Math.abs(y(at) - 3) < 0.05, `on the string at ${at}: ${y(at)}`); assert.ok(Math.sign(y(at + 0.02) - y(at)) === dir, 'down goes from the thick strings to the thin'); }
});

test('hands move, they do not jump: not between notes and not where the loop comes round', () => {
  for (const { id, score, bpm } of all.filter((_, i) => i % 3 === 0)) {
    const plan = planHands(score); const len = scoreBeats(score); const step = 0.004; let was = null;
    for (let t = 0; t < len + 0.02; t += step) {
      const p = poseAt(plan, t % len, bpm); const now = { pos: p.pos, ...Object.fromEntries(['1', '2', '3', '4'].flatMap((g) => [[`f${g}`, p.left[g].f], [`s${g}`, p.left[g].s]])), ...Object.fromEntries(['p', 'i', 'm', 'a'].map((g) => [`r${g}`, p.right[g].s])), ...(p.pick ? { pick: p.pick.y } : {}) };
      for (const [k, v] of Object.entries(now)) { assert.ok(Number.isFinite(v), `${id} ${k} at ${t}`); if (was) assert.ok(Math.abs(v - was[k]) < 1.3, `${id}: ${k} jumps from ${was[k]} to ${v} at beat ${t.toFixed(3)}`); }
      was = now;
    }
  }
});

test('a chord stays held while the other hand picks it, and an open string gets its finger lifted', () => {
  const travis = all.find((x) => x.id === 'g4').score; const plan = planHands(travis); const [grip] = heldShapes(travis, travis.bars[0]);
  for (let t = 0; t < 4; t += 0.1) { const { left } = poseAt(plan, t, 60); grip.shape.frets.forEach((f, k) => { const g = grip.shape.fingers?.[k]; if (f > 0 && g) assert.ok(left[g].down && left[g].f === f, `beat ${t}: finger ${g}`); }); }
  const hammer = all.filter((x) => x.score.inst === 'guitar').flatMap(({ score }) => { const p = planHands(score); return flatNotes(score).filter((n, i, list) => n.tech === 'h' && list.slice(0, i).findLast((m) => m.s === n.s)?.f === 0).map((n) => [p, n]); });
  assert.ok(hammer.length > 2); for (const [p, n] of hammer) assert.ok(!poseAt(p, n.at - 0.2, 90).left[n.l]?.down || poseAt(p, n.at - 0.2, 90).left[n.l].s !== n.s, `off the string before the hammer at ${n.at}`);
});

test('a loop of a few bars only uses the fingers those bars need', () => {
  const { score } = all.find((x) => x.id === 'ab4'); const plan = planHands(score, 4, 8);
  assert.equal(plan.len, 4); for (const list of Object.values(plan.left)) for (const h of list) assert.ok(h.from >= 4 && h.from < 8);
});

test('bends push the string, releases let it back, and nothing rings when the music is stopped', () => {
  const { score } = all.find((x) => flatNotes(x.score).some((n) => n.tech === 'r')); const plan = planHands(score); const r = flatNotes(score).find((n) => n.tech === 'r');
  const before = poseAt(plan, r.at - 0.02, 60).strings[r.s - 1].bend; const after = poseAt(plan, r.at + r.d * 0.8, 60).strings[r.s - 1].bend; assert.ok(before > 0.5 && after < before * 0.5, `${before} then ${after}`);
  const still = poseAt(plan, r.at, 60, { still: true }); assert.ok(still.strings.every((x) => x.amp === 0)); assert.ok(['p', 'i', 'm', 'a'].every((g) => still.right[g].hit === 0));
});
