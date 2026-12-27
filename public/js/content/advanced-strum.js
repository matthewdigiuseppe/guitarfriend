// Advanced rhythm guitar: the chord a bar becomes two, the strings you leave out matter more than the ones you hit,
// and the hand keeps time in sixteenths. Sources in docs/RESEARCH.md. The studies are original.
import { makeScore } from '../music/score.js';
import { strum, strumBar } from '../music/strum.js';
import { grip, chordShape } from '../music/shapes.js';
import { line, swung } from './write.js';

const r = (bars, rest) => makeScore({ hand: 'strum', bars, ...rest });

// Three-note swing grips on strings six, four and three, thick string first.
const S = {
  G6: grip('G6', '3 x 2 4 x x', '2 . 1 3 . .'), 'G/B': grip('G/B', '7 x 5 7 x x', '3 . 1 4 . .'), C6: grip('C6', '8 x 7 9 x x', '2 . 1 3 . .'),
  'C#dim7': grip('C#dim7', '9 x 8 9 x x', '2 . 1 3 . .'), 'G/D': grip('G/D', '10 x 9 12 x x', '2 . 1 4 . .'), 'E7/B': grip('E7/B', '7 x 6 7 x x', '2 . 1 3 . .'),
  A7: grip('A7', '5 x 5 6 x x', '2 . 3 4 . .'), 'D7/A': grip('D7/A', '5 x 4 5 x x', '2 . 1 3 . .'), 'G#dim7': grip('G#dim7', '4 x 3 4 x x', '2 . 1 3 . .'),
  Am7: grip('Am7', '5 x 5 5 x x', '2 . 3 4 . .'), 'Bbdim7': grip('Bbdim7', '6 x 5 6 x x', '2 . 1 3 . .'),
};
const chug = (t, shape) => strum(t, shape, 'd', { d: 0.55, acc: t % 2 === 1 }).map((n) => ({ ...n, cut: true }));
const four = (a, b) => ({ chord: `${a} ${b}`, shape: S[a], shapes: [S[a], S[b]], notes: [0, 1, 2, 3].flatMap((t) => chug(t, t < 2 ? S[a] : S[b])) });

// Full swing grips with the ninth or thirteenth on top.
const W = {
  A13: grip('A13', '5 x 5 6 7 x', '1 . 2 3 4 .'), D9: grip('D9', 'x 5 4 5 5 x', '. 2 1 3 3 .'), 'D#dim7': grip('D#dim7', 'x 6 7 5 7 x', '. 2 3 1 4 .'),
  'F#9': grip('F#9', 'x 9 8 9 9 x', '. 2 1 3 3 .'), B13: grip('B13', '7 x 7 8 9 x', '1 . 2 3 4 .'), E9: grip('E9', 'x 7 6 7 7 x', '. 2 1 3 3 .'),
};
/** Four short strokes, leaning on two and four, with an up-stroke that hands over to the next chord early. */
const swingBar = (names, push = null) => {
  const at = (t) => W[names[Math.floor((t / 4) * names.length)]];
  const up = push ? strum(3.5, W[push], 'u', { from: 4, acc: true }).map((n) => ({ ...n, pass: true })) : strum(3.5, at(3.5), 'u', { from: 4 });
  return { chord: names.join(' '), shape: at(0), ...(names.length > 1 ? { shapes: names.map((n) => W[n]) } : {}), notes: [...[0, 1, 2, 3].flatMap((t) => strum(t, at(t), 'd', { d: 0.55, acc: t % 2 === 1 }).map((n) => ({ ...n, cut: true }))), ...strum(1.5, at(1.5), 'u', { from: 4 }), ...up] };
};

const low = (text) => line(text, { part: 'thumb' });
/** First half of a boom-chucka bar, then whatever the bass wants to do. */
const lead = (chord, text) => { const b = strumBar(chord, 'boomer'); return { ...b, miss: b.miss.slice(0, 1), notes: [...b.notes.filter((n) => n.t < 2), ...low(text)] }; };
const eighths = (chord, text) => ({ chord, notes: line(text) });

/** A snare drummer's train beat: sixteen strokes, mostly muted, with the chord leaning out on the backbeat. */
const train = (chord) => {
  const shape = chordShape(chord); const boom = strumBar(chord, 'boom').notes.filter((n) => n.part === 'thumb');
  const loud = { 1: 'd', 1.75: 'u', 2.5: 'd', 3: 'd', 3.75: 'u' };
  const notes = boom.map((n) => ({ ...n, d: 0.5 }));
  for (let i = 0; i < 16; i++) {
    const t = i / 4; if (t === 0 || t === 2) continue;
    notes.push(...(loud[t] ? strum(t, shape, loud[t], { d: 0.25, from: 4, acc: t % 2 === 1 }) : strum(t, shape, i % 2 ? 'u' : 'd', { d: 0.25, from: 4, to: 2, tech: 'x' })));
  }
  return { chord, notes };
};

/** Straight eighths, down and up, with the weight falling every so many strokes regardless of the beat. */
const across = (chord, hits) => {
  const shape = chordShape(chord);
  return { chord, notes: Array.from({ length: 8 }, (_, i) => strum(i / 2, shape, i % 2 ? 'u' : 'd', hits.includes(i) ? { acc: true, from: 6 } : { from: 3 })).flat() };
};

const LINE = {
  G: grip('G', '3 x 5 4 3 x', '1 . 3 2 1 .'), Gaug: grip('Gaug', '3 x 5 4 4 x', '1 . 4 2 3 .'), G6: grip('G6', '3 x 5 4 5 x', '1 . 3 2 4 .'), G7: grip('G7', '3 x 5 4 6 x', '1 . 3 2 4 .'),
  C: grip('C', 'x 3 5 5 5 x', '. 1 2 3 4 .'), Cm: grip('Cm', 'x 3 5 5 4 x', '. 1 3 4 2 .'), D7: grip('D7', 'x 5 4 5 3 x', '. 3 2 4 1 .'),
};
const half = (t, shape) => { const s = shape.frets[5] === null ? 5 : 6; return [{ t, d: 1, s, f: shape.frets[s - 1], l: shape.fingers[s - 1], r: 'd', part: 'thumb' }, ...strum(t + 1, shape, 'd', { from: 4 }), ...strum(t + 1.5, shape, 'u', { from: 4 })]; };
const inner = (a, b) => ({ chord: `${a} ${b}`, shape: LINE[a], shapes: [LINE[a], LINE[b]], notes: [...half(0, LINE[a]), ...half(2, LINE[b])], miss: [{ t: 0.5, r: 'u' }, { t: 2.5, r: 'u' }] });

export const ADV_STRUM = [
  { id: 'ar1', title: 'Four to the bar', bpm: 120, goal: 200,
    score: swung(r([four('G6', 'G/B'), four('C6', 'C#dim7'), four('G/D', 'E7/B'), four('A7', 'D7/A'), four('G6', 'G#dim7'), four('Am7', 'D7/A'), four('G/B', 'Bbdim7'), four('Am7', 'D7/A')])),
    why: 'Western swing rhythm. Three-note chords on the sixth, fourth and third strings, two to the bar, with the lowest note walking. The fifth string is muted by the side of the finger on the sixth. Eldon Shamblin did this behind Bob Wills.',
    listen: 'Short chords. Let go of the pressure the instant each one has spoken.', slip: 'Letting the fifth string ring. Check it on its own: it should click.' },
  { id: 'ar2', title: 'Ninths and thirteenths', bpm: 112, goal: 184,
    score: swung(r([swingBar(['A13'], 'D9'), swingBar(['D9'], 'A13'), swingBar(['A13']), swingBar(['A13'], 'D9'), swingBar(['D9'], 'D#dim7'), swingBar(['D#dim7'], 'A13'), swingBar(['A13'], 'F#9'), swingBar(['F#9'], 'B13'), swingBar(['B13'], 'E9'), swingBar(['E9'], 'A13'), swingBar(['A13', 'F#9'], 'B13'), swingBar(['B13', 'E9'], 'A13')])),
    why: 'A twelve-bar swing blues in A with real chords. The last up-stroke in most bars already belongs to the next chord, so your hand moves before the bar line does.',
    listen: 'The push is the loudest thing in the bar and the beat after it is still there.', slip: 'Reading each grip as new. A13 to D9 stays inside the same four frets.' },
  { id: 'ar3', title: 'Run into every change', bpm: 168, goal: 244, key: ['G', 'major'],
    score: r([
      strumBar('G', 'boomer'), lead('G', '@2 5:0~1 5:2=1~1'), strumBar('C', 'boomer'), lead('C', '@2 5:2=1~1 5:0~1'),
      lead('G', '@2 5:2=1~1 5:3=2~1'), lead('D', '@2 4:0~1 4:2=1~1'), lead('D', '@2 5:0~.5 5:2=1~.5 4:0~.5 4:4=3~.5'), eighths('G', '6:3=3d 5:0u 5:1=1d* 5:2=2H 4:0d 4:2=2H 3:0~1d'),
    ]),
    why: 'Bluegrass rhythm at bluegrass speed. Every chord change gets a bass run and the phrase closes with the G run in eighths. In a band without drums this is the drum part and half of the bass part.',
    listen: 'The runs are not solos. They come out of the bass and go back into it.', slip: 'Strumming with the elbow. Above 200 it has to be the wrist.' },
  { id: 'ar4', title: 'Train beat', bpm: 84, goal: 132, score: r(['E', 'A', 'E', 'B7'].map(train)),
    why: 'Sixteen strokes to the bar, most of them muted, with the chord leaning out on two and four. A snare drum played with brushes, on a guitar. The bass note on one and three keeps it on the rails.',
    listen: 'A steady hiss with a chord jumping out of it.', slip: 'Making the muted strokes too strong. They should be barely there.' },
  { id: 'ar5', title: 'Lean the wrong way', bpm: 104, goal: 168,
    score: r([across('D', [0, 3, 6]), across('A', [0, 3, 6]), across('Bm', [0, 3, 6]), across('G', [1, 4, 6])]),
    why: 'The hand goes down and up in plain eighths and never changes direction. The accents go round in threes, so some of the loudest strokes are ups. The last two bars run the threes straight across the bar line.',
    listen: 'Someone listening should lose track of beat one, and you should not.', slip: 'Turning an accented up into a down. Watch your wrist, not the strings.' },
  { id: 'ar6', title: 'One voice moving', bpm: 96, goal: 156, score: r([inner('G', 'Gaug'), inner('G6', 'G7'), inner('C', 'Cm'), inner('G', 'D7')]),
    why: 'Hold the chord and move one finger. On the second string a line climbs D, D sharp, E, F, then falls back through E and E flat to D. The chord names are only what happens on the way.',
    listen: 'One melody inside the strum. Lean your pick toward the second string.', slip: 'Lifting the whole grip each time. Inside each pair, almost nothing should travel.' },
];
