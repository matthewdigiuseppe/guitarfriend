import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTab, extractChords, detectKind, toAscii, parseCapo } from '../public/js/music/tabparse.js';
import { flatNotes, pickProgression } from '../public/js/music/score.js';
import { annotate } from '../public/js/music/fingering.js';
import { SONGS } from '../public/js/content/songs.js';

const TYPICAL = `Some Tune - tabbed by nobody
Capo 2nd fret

   C                 Am
e|-0-----------0-----|-0-----------0-----|
B|-----1-----------1-|-----1-----------1-|
G|-------------------|-------------------|
D|---2-------2-------|---2-------2-------|
A|-3-------3---------|-0-------0---------|
E|-------------------|-------------------|

Verse words go here
e|-------0h2p0----|
B|-----1--------1-|
G|---0------------|
D|-2--------------|
A|----------------|
E|-x---------12---|
`;

test('recognises a pasted tab, its chords and its capo', () => {
  assert.equal(detectKind(TYPICAL), 'tab');
  assert.equal(parseCapo('Capo 2nd fret'), 2);
  const s = parseTab(TYPICAL);
  assert.equal(s.inst, 'guitar');
  assert.equal(s.capo, 2);
  assert.equal(s.bars.length, 3);
  assert.equal(s.bars[0].chord, 'C');
  assert.equal(s.bars[1].chord, 'Am');
  assert.deepEqual(s.bars[0].notes.filter((n) => n.t === 0).map((n) => [n.s, n.f]).sort(), [[1, 0], [5, 3]]);
  assert.equal(s.rhythm, 'estimated');
});

test('two-digit frets, hammer-ons, pull-offs and dead notes survive', () => {
  const s = parseTab(TYPICAL).bars[2].notes;
  assert.ok(s.some((n) => n.s === 6 && n.f === 12));
  assert.ok(s.some((n) => n.s === 1 && n.f === 2 && n.tech === 'h'));
  assert.ok(s.some((n) => n.s === 1 && n.f === 0 && n.tech === 'p'));
  assert.ok(s.some((n) => n.tech === 'x'));
});

test('writing tab out and reading it back loses nothing', () => {
  const key = (score) => flatNotes(score).map((n) => `${+n.at.toFixed(4)}:${n.s}:${n.f}`).sort().join(' ');
  for (const score of [pickProgression(['C', 'G', 'D', 'Am'], { pattern: 'busy' }), ...SONGS.map((s) => s.guitar), ...SONGS.map((s) => s.bass)]) {
    const back = parseTab(toAscii(score));
    assert.equal(back.inst, score.inst);
    assert.equal(key(back), key(score), score.title);
  }
});

test('four lines means bass, and odd tunings are read from the string names', () => {
  const bass = parseTab('G|---------|\nD|-------5-|\nA|---------|\nE|-3-------|');
  assert.equal(bass.inst, 'bass');
  const drop = parseTab('e|---------|\nB|---------|\nG|---------|\nD|---------|\nA|---------|\nD|-0-------|');
  assert.equal(drop.tuning[5], 38);
});

test('chords come out of ChordPro, bar charts and chords over words, and prose stays out', () => {
  assert.deepEqual(extractChords('[G]Down the [C]road I [D7]go'), ['G', 'C', 'D7']);
  assert.deepEqual(extractChords('| G | C | D/F# | G |'), ['G', 'C', 'D/F#', 'G']);
  assert.deepEqual(extractChords('G        C\nA long line of words Am I right\nD7      G'), ['G', 'C', 'D7', 'G']);
  assert.equal(detectKind('A nice day out in the country'), null);
});

test('nonsense is refused, not guessed at', () => {
  assert.equal(parseTab('hello'), null);
  assert.equal(parseTab('e|-----|\nB|-----|\nG|-----|\nD|-----|\nA|-----|\nE|-----|'), null);
});

test('an imported tab gets fingers on both hands', () => {
  const a = annotate(parseTab(TYPICAL));
  const first = a.bars[0].notes;
  assert.equal(first.find((n) => n.s === 5).l, 3);
  assert.equal(first.find((n) => n.s === 5).r, 'p');
  assert.equal(first.find((n) => n.s === 2).r, 'i');
});
