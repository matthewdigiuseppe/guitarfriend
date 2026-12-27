import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readTab, parseTab, guessTitle, detectKind } from '../public/js/music/tabparse.js';
import { applyRhythm, distinct, listBars, joinLines, numberLines, looksTorn, rhythmWords } from '../public/js/music/rhythm.js';
import { flatNotes } from '../public/js/music/score.js';
import { annotate } from '../public/js/music/fingering.js';
import { Coach } from '../public/js/coach/coach.js';
import { QUESTIONS, rhythmPrompt } from '../public/js/coach/prompt.js';
import { customItem, findCustom } from '../public/js/content/find.js';

const TAB = `Old Tune
Capo 2

  G             D
e|----0--1--0--|-------|
B|-3-----------|-3-----|
G|-------------|----0--|
D|-------------|-------|
A|-------------|-------|
E|-------------|-0-----|

  G             C
e|----0--1--0--|-----|
B|-3-----------|-1h3-|
G|-------------|-----|
D|-------------|-----|
A|-------------|-----|
E|-------------|-----|`;
const answer = (over = {}) => ({ basis: 'song', why: 'I know it.', beats: 4, bpm: 100, feel: 'straight', sections: [{ bar: 1, name: 'Verse' }], bars: [
  { bar: 1, len: 4, on: [0, 1.5, 2, 3], chord: '' }, { bar: 2, len: 4, on: [0, 2], chord: '' }, { bar: 4, len: 4, on: [0, 0.5], chord: 'nonsense' }], ...over });
const frets = (score) => flatNotes(score).map((n) => `${n.s}:${n.f}:${n.tech ?? ''}`).sort().join(' ');
const starts = (bar) => [...new Set(bar.notes.map((n) => n.t))];

test('bars go out numbered, and a bar pasted twice is asked about once', () => {
  const tab = readTab(TAB);
  assert.deepEqual(distinct(tab).same, [0, 1, 0, 3]);
  assert.deepEqual(distinct(tab).ask, [0, 1, 3]);
  const said = listBars(tab);
  assert.match(said, /^bar 1, 13 wide, chord G: 1@1 B3 \| 2@4 e0 \| 3@7 e1 \| 4@10 e0$/m);
  assert.match(said, /^bar 2, 7 wide, chord D: 1@1 B3 E0 \| 2@4 G0$/m);
  assert.match(said, /this order: 1 2 1 4$/);
});

test('Claude sets the times and nothing else', () => {
  const tab = readTab(TAB); const r = applyRhythm(tab, answer(), { title: 'Old Tune' });
  assert.equal(frets(r.score), frets(parseTab(TAB)));
  assert.deepEqual(r.score.bars.map(starts), [[0, 1.5, 2, 3], [0, 2], [0, 1.5, 2, 3], [0, 0.5]]);
  assert.deepEqual(r.score.bars.map((b) => b.chord), ['G', 'D', 'G', 'C']);
  assert.equal(r.score.bars[0].part, 'Verse'); assert.equal(annotate(r.score).bars[0].part, 'Verse');
  assert.equal(r.score.capo, 2); assert.equal(r.score.bpm, 100); assert.equal(r.kept, 0);
  assert.equal(r.score.bars[3].notes.find((n) => n.f === 3).tech, 'h');
  // An answer that brings notes along has them ignored.
  const sly = answer(); sly.bars[0].notes = [{ s: 1, f: 19, t: 0 }]; sly.frets = [19];
  assert.equal(frets(applyRhythm(tab, sly).score), frets(parseTab(TAB)));
});

test('a bar that does not add up keeps its spacing; a wild answer is refused whole', () => {
  const tab = readTab(TAB); const spaced = parseTab(TAB);
  for (const on of [[0, 0], [0, 4], [2, 1], [0], [0, 1, 2], [0, 'x'], [-1, 0], [0, NaN]]) {
    const a = answer(); a.bars[1].on = on; const r = applyRhythm(tab, a);
    assert.equal(r.kept, 1, String(on)); assert.deepEqual(starts(r.score.bars[1]), starts(spaced.bars[1])); assert.equal(frets(r.score), frets(spaced));
  }
  for (const wild of [null, {}, answer({ bars: [] }), answer({ beats: 0 }), answer({ beats: 'four' }), answer({ bars: answer().bars.slice(1) })]) assert.throws(() => applyRhythm(tab, wild), (e) => ['invalid_json', 'mismatch'].includes(e.code));
});

test('swing, other metres, pickups and bars without bar lines', () => {
  const tab = readTab(TAB);
  assert.deepEqual(starts(applyRhythm(tab, answer({ feel: 'swing' })).score.bars[0]).map((t) => +t.toFixed(2)), [0, 1.67, 2, 3]);
  const three = answer({ beats: 3 }); three.bars.forEach((b, i) => { b.len = 3; b.on = [[0, 1, 1.5, 2], [2, 2.5], [0, 1]][i]; });
  const waltz = applyRhythm(tab, three).score; assert.equal(waltz.beats, 3); assert.equal(waltz.bars.length, 4);
  // One pasted bar that lasts two.
  const long = answer(); long.bars[0].len = 8; long.bars[0].on = [0, 2, 4, 6];
  const s = applyRhythm(tab, long).score; assert.equal(s.bars.length, 6); assert.deepEqual(starts(s.bars[1]), [0, 2]); assert.equal(s.bars[2].chord, 'D');
  // One bar pasted in two halves.
  const half = answer(); half.bars[0].len = 2; half.bars[0].on = [0, 0.5, 1, 1.5]; half.bars[1].len = 2; half.bars[1].on = [0, 1];
  const j = applyRhythm(tab, half).score; assert.deepEqual(starts(j.bars[0]), [0, 0.5, 1, 1.5, 2, 3]); assert.equal(j.bars[0].chord, 'G D');
});

test('wrapped lines are rejoined, short bars survive, and a broken tab is not misread as something else', () => {
  const wrap = TAB.split('\n').flatMap((l) => (/^\w\|/.test(l) && l.length > 20 ? [l.slice(0, 14), l.slice(14)] : [l])).join('\n');
  assert.equal(frets(parseTab(wrap)), frets(parseTab(TAB)));
  assert.equal(parseTab(`${TAB}\n\ne|----|\nB|-1--|\nG|----|\nD|----|\nA|----|\nE|----|`).bars.length, 5);
  assert.equal(parseTab('e|-0-|\nB|---|\nG|---|\nD|---|\nA|---|\nE|---|').bars[0].notes.length, 1);
  const missing = 'e|-0--1--|\nB|-3-----|\nG|-------|\nD|-------|\nA|-------|';
  assert.equal(readTab(missing), null); // five strings from the thin E down are not a bass
  const ring = TAB.replace('B|-3-----------|-3-----|', 'B|-3-----------|-3-----| let it ring');
  assert.equal(frets(parseTab(ring)), frets(parseTab(TAB)));
});

test('a torn tab is put back from line numbers alone', () => {
  const torn = TAB.split('\n').map((l) => (l.startsWith('G|') ? `${l}\nwatch this bit` : l)).join('\n');
  assert.equal(readTab(torn), null); assert.ok(looksTorn(torn));
  const lines = torn.split('\n'); const at = (from) => { const ids = []; for (let i = from; ids.length < 6; i++) if (/^\w\|/.test(lines[i])) ids.push([i + 1]); return ids; };
  const first = lines.findIndex((l) => l.startsWith('e|')); const second = lines.findLastIndex((l) => l.startsWith('e|'));
  const good = { systems: [{ strings: at(first), chords: first }, { strings: at(second), chords: second }] };
  const r = joinLines(torn, good); assert.equal(r.left, 0);
  assert.equal(frets(parseTab(r.text)), frets(parseTab(TAB))); assert.equal(readTab(r.text).capo, 2); assert.equal(readTab(r.text).cells[0].chord, 'G');
  assert.match(numberLines(torn), /^1: Old Tune$/m);
  for (const bad of [{ systems: [] }, null, { systems: [{ strings: [[1]] }] }, { systems: [good.systems[0], good.systems[0]] }, { systems: [{ strings: [[999], [2], [3], [4], [5], [6]] }] }]) assert.throws(() => joinLines(torn, bad), (e) => e.code === 'unreadable');
});

test('the coach asks once for a sound tab, twice for a torn one, and reports progress', async () => {
  const coach = new Coach(); await coach.ready; const asked = [];
  coach.provider = { run: async (mode, body, signal, onText) => { asked.push(mode); assert.ok(QUESTIONS[mode].prompt(body).includes('Reply with only a JSON object')); if (mode === 'lines') return { systems: [{ strings: 'xx' }] }; onText?.('{"bars":[{"on":[1]},{"on":'); return answer(); } };
  const steps = []; const r = await coach.readTab(TAB, { title: 'Old Tune', bpm: 72 }, null, (...s) => steps.push(s));
  assert.deepEqual(asked, ['rhythm']); assert.deepEqual(steps, [['rhythm', 0, 3], ['rhythm', 2, 3]]);
  assert.equal(r.score.title, 'Old Tune'); assert.equal(r.score.bpm, 72); assert.equal(r.text, TAB);
  await assert.rejects(coach.readTab(TAB.replace(/^(G\|.*)$/gm, '$1\nwatch this bit'), {}, null), (e) => e.code === 'unreadable');
  assert.equal(asked.at(-1), 'lines');
});

test('a saved song offers both rhythms, and older saves still open', () => {
  const { score, ...timed } = applyRhythm(readTab(TAB), answer(), { title: 'Old Tune' });
  const song = { id: 'u1', kind: 'tab', inst: 'guitar', title: 'Old Tune', bpm: 100, score, text: TAB, timed };
  const a = customItem(song, 'guitar'); const b = findCustom('u1--spaced', 'guitar', { u1: song });
  assert.deepEqual(a.ways.map((w) => w.id), ['u1', 'u1--spaced']); assert.equal(a.way, 'claude'); assert.equal(b.way, 'spaced');
  assert.equal(frets(a.score), frets(b.score)); assert.notDeepEqual(starts(a.score.bars[0]), starts(b.score.bars[0]));
  assert.match(a.warn, /exactly as pasted/); assert.match(b.warn, /spacing/);
  const old = customItem({ id: 'u2', kind: 'tab', inst: 'guitar', title: 'x', bpm: 90, score: parseTab(TAB) }, 'guitar');
  assert.equal(old.ways, undefined); assert.match(old.warn, /spacing/);
  assert.match(rhythmWords({ basis: 'style', why: '', kept: 1, of: 4, left: 2 }), /guess.*1 of 4 bars did not add up, so it keeps.*2 lines/);
});

test('a tab too long for one question keeps the spacing at its end and says so', () => {
  const row = (s, i) => Array.from({ length: 6 }, (_, k) => (k === s ? String((i >> k) % 12).padEnd(2, '-') : '--')).join('-');
  const many = Array.from({ length: 120 }, (_, i) => ['e', 'B', 'G', 'D', 'A', 'E'].map((n, s) => `${n}|-${row(s, i * 7 + 1)}-|`).join('\n')).join('\n\n');
  const tab = readTab(many); const { ask, end } = distinct(tab); assert.ok(end < tab.cells.length && ask.length <= 100);
  const r = applyRhythm(tab, { beats: 3, bpm: 90, feel: 'straight', bars: ask.map((i) => ({ bar: i + 1, len: 3, on: [0, 0.5, 1, 1.5, 2, 2.5] })) });
  assert.equal(r.kept, 0); assert.equal(r.beyond, tab.cells.length - end); assert.equal(r.score.bars.length, 120); assert.match(rhythmWords(r), /last \d+ bars keep the spacing/);
});

test('titles are picked up from the paste, and chords or remarks are not mistaken for one', () => {
  assert.equal(guessTitle(TAB), 'Old Tune');
  assert.equal(guessTitle('Capo 3\nhttps://example.com\nTitle: Blue Train - tabbed by someone\n\ne|---'), 'Blue Train');
  assert.equal(guessTitle('G  C  D\ne|----|\nB|----|'), '');
  assert.equal(detectKind('Call 555-1234 or 555-9876'), null);
  const p = rhythmPrompt({ text: TAB, title: 'x', hint: 'a shuffle', inst: 'guitar', bars: listBars(readTab(TAB)) }); assert.match(p, /The player adds this about the music: "a shuffle"/);
});
