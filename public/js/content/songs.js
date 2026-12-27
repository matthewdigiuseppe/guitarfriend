// Built-in tunes. The traditional melodies are public domain and were checked note for note against published
// transcriptions (see docs/RESEARCH.md). The picking, strumming and bass arrangements are generated here.
import { arrangeMelody, bassLine, makeScore, pickProgression } from '../music/score.js';
import { strumProgression } from '../music/strum.js';
import * as ENTERTAINER from './entertainer.js';

const NATURAL = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "F#3:.5" is F sharp below middle C for half a beat; "r:1" is a rest, "t" a third of a beat. */
const line = (str) => str.trim().split(/\s+/).map((tok) => {
  const [, letter, sharp, octave, d] = /^(?:([A-G])(#?)(\d)|r):([\d.]+|t)$/.exec(tok);
  return [letter ? NATURAL[letter] + (sharp ? 1 : 0) + 12 * (Number(octave) + 1) : null, d === 't' ? 1 / 3 : Number(d)];
});

const defs = [
  {
    id: 'red-river', title: 'Red River Valley', key: 'C', bpm: 84, level: 1, credit: 'Traditional, 1880s',
    note: 'The melody never leaves the top three strings, so your thumb can run on its own.',
    chords: ['C', 'C', 'C', 'C', 'G7', 'C', 'F', 'G7', 'C'],
    melody: `r:3 G3:.5 C4:.5  E4:1 E4:.5 E4:.5 E4:1 D4:.5 E4:.5  D4:1 C4:2 E4:.5 E4:.5  E4:1 C4:.5 E4:.5 G4:1 F4:.5 E4:.5  D4:3 G4:.5 F4:.5
      E4:1 E4:.5 D4:.5 C4:1 D4:.5 E4:.5  G4:1 F4:2 A3:.5 A3:.5  G3:1 B3:.5 C4:.5 D4:1 E4:.5 D4:.5  C4:4`,
  },
  {
    id: 'susanna', title: 'Oh! Susanna', key: 'G', bpm: 96, level: 2, credit: 'Stephen Foster, 1848',
    note: 'G position, with the melody starting on open G. Quicker, so earn the tempo.',
    chords: ['G', 'G', 'G', 'G', 'D7', 'G', 'G', ['G', 'D7'], 'G', 'C', 'C', 'G', 'D7', 'G', 'G', ['G', 'D7'], 'G'],
    melody: `r:3 G3:.5 A3:.5  B3:1 D4:1 D4:1.5 E4:.5  D4:1 B3:1 G3:1.5 A3:.5  B3:1 B3:1 A3:1 G3:1  A3:3 G3:.5 A3:.5
      B3:1 D4:1 D4:1.5 E4:.5  D4:1 B3:1 G3:1.5 A3:.5  B3:1 B3:1 A3:1 A3:1  G3:4  C4:2 C4:2  E4:1 E4:2 E4:1  D4:1 D4:1 B3:1 G3:1  A3:3 G3:.5 A3:.5
      B3:1 D4:1 D4:1.5 E4:.5  D4:1 B3:1 G3:1.5 A3:.5  B3:1 B3:1 A3:1 A3:1  G3:4`,
  },
  {
    id: 'cabbage', title: 'Boil Them Cabbage Down', key: 'G', bpm: 120, level: 1, credit: 'Traditional fiddle tune',
    note: 'Four notes and one rhythm. The usual first fiddle tune, for good reason.',
    chords: ['G', 'C', 'G', 'D7', 'G', 'C', ['G', 'D7'], 'G'],
    melody: `B3:1 B3:.5 B3:.5 B3:1 B3:.5 B3:.5  C4:1 C4:.5 C4:.5 C4:1 C4:.5 C4:.5  B3:1 B3:.5 B3:.5 B3:1 B3:.5 B3:.5  A3:1 A3:.5 A3:.5 A3:1 G3:.5 A3:.5
      B3:1 B3:.5 B3:.5 B3:1 B3:.5 B3:.5  C4:1 C4:.5 C4:.5 C4:1 C4:.5 C4:.5  B3:1 B3:.5 B3:.5 A3:1 A3:.5 A3:.5  G3:1 G3:.5 G3:.5 G3:2`,
  },
  {
    id: 'old-joe-clark', title: 'Old Joe Clark', key: 'G', bpm: 132, level: 2, credit: 'Traditional fiddle tune', low: true,
    note: 'Two halves of eight bars. The F natural is meant to be there: the tune is in G mixolydian, not G major.',
    chords: ['G', 'G', 'G', 'D', 'G', 'G', ['G', 'F'], 'G', 'G', 'G', 'G', 'D', 'G', 'G', ['G', 'F'], 'G'],
    melody: `D4:1.5 E4:.5 F4:1 E4:1  D4:1 C4:1 B3:1 C4:1  D4:1.5 E4:.5 F4:1 E4:1  D4:3 G3:1  D4:1.5 E4:.5 F4:1 E4:1  D4:1 C4:1 B3:1 A3:1  G3:1 B3:1 A3:1 F3:1  G3:3 D3:1
      G3:1.5 G3:.5 G3:1 G3:1  D4:1 C4:1 B3:2  G3:1.5 G3:.5 B3:1 G3:1  A3:4  G3:1.5 G3:.5 G3:1 G3:1  D4:1 C4:1 B3:1 A3:1  G3:1 B3:1 A3:1 F3:1  G3:3 r:1`,
  },
  {
    id: 'cripple-creek', title: 'Cripple Creek', key: 'G', bpm: 96, level: 3, credit: 'Traditional fiddle tune, low part', low: true,
    note: 'Nearly all short notes. The counts here are slow because each beat holds two of them.',
    chords: ['G', 'G', 'G', ['D', 'G'], 'G', 'G', 'G', ['D', 'G']],
    melody: `A3:.5 B3:.5 B3:.5 B3:.5 A3:.5 G3:.5 E3:.5 G3:.5  A3:.5 B3:.5 A3:.5 G3:.5 E3:1 G3:1  A3:.5 B3:.5 D4:.5 B3:.5 A3:.5 G3:.5 E3:.5 C3:.5  D3:.5 E3:.5 G3:.5 A3:.5 G3:1 G3:.5 G3:.5
      A3:.5 B3:.5 B3:.5 B3:.5 A3:.5 B3:.5 B3:.5 B3:.5  A3:.5 B3:.5 A3:.5 G3:.5 E3:1 G3:1  A3:.5 B3:.5 D4:.5 E4:.5 D4:.5 B3:.5 A3:.5 G3:.5  D3:.5 E3:.5 G3:.5 A3:.5 G3:2`,
  },
  {
    id: 'soldiers-joy', title: 'Soldier’s Joy', key: 'D', bpm: 220, level: 4, credit: 'Traditional fiddle tune', low: true,
    note: 'Both halves, sixteen bars. The first half is broken chords, the second runs up to the fifth fret.',
    chords: ['D', ['D', 'G'], 'D', ['E7', 'A7'], 'D', ['D', 'G'], ['D', 'A7'], 'D', 'D', 'A7', 'D', ['E7', 'A7'], 'D', ['Em', 'A7'], ['D', 'A7'], 'D'],
    melody: `A3:.5 F#3:.5 D3:.5 F#3:.5 A3:.5 F#3:.5 D3:.5 F#3:.5  A3:1 D4:1 D4:1 C#4:.5 B3:.5  A3:.5 F#3:.5 D3:.5 F#3:.5 A3:.5 F#3:.5 D3:.5 F#3:.5  G3:1 E3:1 E3:1 F#3:.5 G3:.5
      A3:.5 F#3:.5 D3:.5 F#3:.5 A3:.5 F#3:.5 D3:.5 F#3:.5  A3:1 D4:1 D4:1 E4:.5 G4:.5  F#4:.5 A4:.5 F#4:.5 D4:.5 E4:.5 G4:.5 E4:.5 C#4:.5  E4:1 D4:1 D4:1 D4:.5 E4:.5
      F#4:1 F#4:.5 D4:.5 F#4:.5 A4:.5 G4:.5 F#4:.5  E4:1 E4:.5 C#4:.5 E4:.5 G4:.5 F#4:.5 E4:.5  F#4:1 F#4:.5 D4:.5 F#4:.5 A4:.5 G4:.5 F#4:.5  E4:.5 D4:.5 C#4:.5 B3:.5 A3:1 D4:.5 E4:.5
      F#4:.5 D4:.5 A3:.5 D4:.5 F#4:.5 A4:.5 G4:.5 F#4:.5  E4:.5 C#4:.5 A3:.5 C#4:.5 E4:.5 G4:.5 F#4:.5 E4:.5  F#4:.5 A4:.5 F#4:.5 D4:.5 E4:.5 G4:.5 E4:.5 C#4:.5  E4:1 D4:1 D4:1 F#3:.5 G3:.5`,
  },
  {
    id: 'red-haired-boy', title: 'Red Haired Boy', key: 'A', bpm: 216, level: 4, credit: 'Traditional fiddle tune', low: true,
    note: 'A mixolydian: C sharp but G natural. Played here in open A with no capo.',
    chords: ['A', ['A', 'D'], 'A', 'G', 'A', ['A', 'D'], 'A', ['E', 'A'], 'G', ['G', 'D'], 'A', 'G', 'A', ['A', 'D'], 'A', ['E', 'A']],
    melody: `E3:.5 A3:.5 A3:.5 G3:.5 A3:.5 B3:.5 C#4:.5 D4:.5  E4:.5 F#4:.5 E4:.5 C#4:.5 D4:1 C#4:.5 D4:.5  E4:.5 A3:.5 A3:.5 A3:.5 A3:.5 B3:.5 C#4:.5 A3:.5  B3:.5 G3:.5 E3:.5 F#3:.5 G3:1 F#3:.5 G3:.5
      E3:.5 A3:.5 A3:.5 G3:.5 A3:.5 B3:.5 C#4:.5 D4:.5  E4:.5 F#4:.5 E4:.5 C#4:.5 D4:1 C#4:.5 D4:.5  E4:.5 A4:.5 A4:.5 A4:.5 A4:.5 F#4:.5 E4:.5 D4:.5  C#4:.5 A3:.5 B3:.5 G3:.5 A3:2
      G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:.5 F#4:.5  G4:.5 F#4:.5 E4:.5 C#4:.5 D4:1 C#4:.5 D4:.5  E4:.5 A3:.5 A3:.5 A3:.5 A3:.5 B3:.5 C#4:.5 A3:.5  B3:.5 G3:.5 E3:.5 F#3:.5 G3:1 F#3:.5 G3:.5
      E3:.5 A3:.5 A3:.5 G3:.5 A3:.5 B3:.5 C#4:.5 D4:.5  E4:.5 F#4:.5 E4:.5 C#4:.5 D4:1 C#4:.5 D4:.5  E4:.5 A4:.5 A4:.5 A4:.5 A4:.5 F#4:.5 E4:.5 D4:.5  C#4:.5 A3:.5 B3:.5 G3:.5 A3:2`,
  },
  {
    id: 'arkansas', title: 'Arkansas Traveler', key: 'D', bpm: 220, level: 5, credit: 'Traditional fiddle tune', low: true,
    note: 'The low part drops to the open fifth string. The high part runs up to the fifth fret and barely stops for breath.',
    chords: [['D', 'G'], 'D', 'A', 'A', ['D', 'G'], 'D', ['D', 'G'], ['A', 'D'], ['D', 'G'], ['D', 'G'], ['D', 'A'], ['D', 'A'], ['D', 'G'], ['D', 'A'], ['D', 'G'], ['A', 'D']],
    melody: `D3:.5 F#3:.5 E3:.5 D3:.5 B2:1 B2:1  A2:1 A2:1 D3:2  E3:1 E3:1 F#3:1 F#3:1  E3:.5 F#3:.5 E3:.5 D3:.5 B2:1 A2:1
      D3:.5 F#3:.5 E3:.5 D3:.5 B2:1 B2:1  A2:1 A2:1 D3:1 B3:.5 C#4:.5  D4:.5 C#4:.5 D4:.5 A3:.5 B3:.5 D4:.5 A3:.5 G3:.5  F#3:.5 D3:.5 E3:.5 F#3:.5 D3:1 F#4:.5 G4:.5
      A4:.5 G4:.5 F#4:.5 A4:.5 G4:.5 F#4:.5 E4:.5 G4:.5  F#4:.5 E4:.5 D4:.5 F#4:.5 E4:.5 D4:.5 C#4:.5 E4:.5  D4:.5 C#4:.5 D4:.5 F#4:.5 E4:.5 D4:.5 E4:.5 G4:.5  F#4:.5 E4:.5 D4:.5 F#4:.5 E4:1 F#4:.5 G4:.5
      A4:.5 G4:.5 F#4:.5 A4:.5 G4:.5 F#4:.5 E4:.5 G4:.5  F#4:.5 E4:.5 D4:.5 F#4:.5 E4:.5 D4:.5 C#4:.5 E4:.5  D4:.5 C#4:.5 D4:.5 A3:.5 B3:.5 D4:.5 A3:.5 G3:.5  F#3:.5 D3:.5 E3:.5 F#3:.5 D3:2`,
  },
  {
    id: 'devils-dream', title: 'Devil’s Dream', key: 'G', bpm: 232, level: 5, credit: 'Traditional fiddle tune', low: true,
    note: 'Almost no long notes and a string crossing on nearly every stroke. Fiddlers play it in A, so use a capo at the second fret to join in.',
    chords: ['G', 'G', 'Am', 'Am', 'G', 'G', ['C', 'D'], ['D', 'G'], 'G', 'G', 'Am', 'Am', 'G', 'G', ['C', 'D'], ['D', 'G']],
    melody: `D4:.5 G4:.5 F#4:.5 G4:.5 D4:.5 G4:.5 F#4:.5 G4:.5  D4:.5 G4:.5 F#4:.5 G4:.5 E4:.5 D4:.5 C4:.5 B3:.5  C4:.5 E4:.5 A3:.5 E4:.5 C4:.5 E4:.5 A3:.5 E4:.5  C4:.5 E4:.5 A3:.5 E4:.5 F#4:.5 E4:.5 D4:.5 C4:.5
      D4:.5 G4:.5 F#4:.5 G4:.5 D4:.5 G4:.5 F#4:.5 G4:.5  D4:.5 G4:.5 F#4:.5 G4:.5 E4:.5 D4:.5 C4:.5 B3:.5  C4:.5 E4:.5 D4:.5 C4:.5 B3:.5 G3:.5 A3:.5 F#3:.5  D3:1 G3:1 G3:1 D4:1
      B3:.5 D4:.5 G3:.5 D4:.5 B3:.5 D4:.5 G3:.5 D4:.5  B3:.5 D4:.5 G3:.5 D4:.5 E4:.5 D4:.5 C4:.5 B3:.5  C4:.5 E4:.5 A3:.5 E4:.5 C4:.5 E4:.5 A3:.5 E4:.5  C4:.5 E4:.5 A3:.5 E4:.5 G4:.5 E4:.5 D4:.5 C4:.5
      B3:.5 D4:.5 G3:.5 D4:.5 B3:.5 D4:.5 G3:.5 D4:.5  B3:.5 D4:.5 G3:.5 D4:.5 E4:.5 D4:.5 C4:.5 B3:.5  C4:.5 E4:.5 D4:.5 C4:.5 B3:.5 G3:.5 A3:.5 F#3:.5  D3:1 G3:1 G3:1 D4:1`,
  },
  {
    id: 'fishers', title: 'Fisher’s Hornpipe', key: 'D', bpm: 208, level: 5, credit: 'Traditional fiddle tune', low: true,
    note: 'Wide leaps, two triplets and a turn in sixteenths. Slow it down for bar eight, then put it back.',
    chords: [['D', 'G'], ['D', 'G'], ['D', 'G'], ['D', 'A'], ['D', 'G'], ['D', 'G'], 'D', 'D', 'A', 'D', 'A', 'A', 'G', 'D', ['G', 'A'], 'D'],
    melody: `D4:.5 A3:.5 F#3:.5 D3:.5 G3:.5 B3:.5 A3:.5 G3:.5  F#3:.5 D3:.5 F#3:.5 D3:.5 G3:.5 B3:.5 A3:.5 G3:.5  F#3:.5 D3:.5 F#3:.5 D3:.5 G3:.5 B3:.5 A3:.5 G3:.5  F#3:.5 D3:.5 F#3:.5 D3:.5 E3:1 A3:t B3:t C#4:t
      D4:.5 A3:.5 F#3:.5 D3:.5 G3:.5 B3:.5 A3:.5 G3:.5  F#3:.5 D3:.5 F#3:.5 D3:.5 G3:.5 B3:.5 A3:.5 G3:.5  F#3:.5 G3:.5 A3:.5 B3:.5 C#4:.5 D4:.5 E4:.5 C#4:.5  D4:1 D4:.25 E4:.25 D4:.25 C#4:.25 D4:1 C#4:.5 D4:.5
      E4:.5 C#4:.5 A3:.5 C#4:.5 E4:.5 F#4:.5 G4:.5 E4:.5  F#4:.5 D4:.5 A3:.5 D4:.5 F#4:.5 G4:.5 A4:.5 F#4:.5  E4:.5 C#4:.5 A3:.5 C#4:.5 E4:.5 F#4:.5 G4:.5 F#4:.5  E4:.5 D4:.5 C#4:.5 B3:.5 A3:1 A3:1
      B3:.5 G3:.5 D3:.5 G3:.5 B3:.5 C#4:.5 D4:.5 B3:.5  A3:.5 F#3:.5 D3:.5 F#3:.5 A3:1 G3:.5 A3:.5  B3:.5 D4:.5 C#4:.5 B3:.5 A3:.5 G3:.5 F#3:.5 E3:.5  D3:1 D4:1 D3:1 A3:t B3:t C#4:t`,
  },
  {
    id: 'billy', title: 'Billy in the Lowground', key: 'C', bpm: 224, level: 5, credit: 'Traditional fiddle tune', low: true,
    note: 'From the lowest G on the guitar to the seventh fret of the first string. The second half pushes against the beat.',
    chords: ['C', 'C', 'Am', 'Am', 'C', 'C', 'Am', ['G', 'C'], 'C', 'C', 'Am', 'Am', 'C', 'C', 'Am', ['G', 'C']],
    melody: `G2:.5 A2:.5 C3:.5 D3:.5 E3:.5 G3:.5 A3:.5 B3:.5  C4:.5 B3:.5 C4:.5 D4:.5 C4:.5 A3:.5 G3:.5 C4:.5  A3:.5 B3:.5 A3:.5 G3:.5 E3:.5 G3:.5 A3:.5 B3:.5  C4:.5 A3:.5 G3:.5 E3:.5 D3:.5 C3:.5 C3:.5 A2:.5
      G2:.5 A2:.5 C3:.5 D3:.5 E3:.5 G3:.5 A3:.5 B3:.5  C4:.5 B3:.5 C4:.5 D4:.5 C4:.5 A3:.5 G3:.5 B3:.5  A3:.5 B3:.5 A3:.5 G3:.5 E3:.5 G3:.5 A3:.5 B3:.5  C4:.5 A3:.5 G3:.5 E3:.5 D3:.5 C3:.5 C3:1
      E4:.5 G4:1 E4:.5 G4:1 E4:.5 G4:.5  A4:.5 F4:.5 E4:.5 D4:.5 C4:.5 A3:.5 G3:1  E4:.5 A4:1 G4:.5 A4:1 E4:.5 G4:.5  A4:.5 G4:.5 A4:.5 B4:.5 A4:.5 G4:.5 E4:1
      E4:.5 G4:1 E4:.5 G4:1 E4:.5 G4:.5  A4:.5 G4:.5 E4:.5 D4:.5 C4:.5 A3:.5 G3:.5 B3:.5  A3:.5 B3:.5 A3:.5 G3:.5 E3:.5 G3:.5 A3:.5 B3:.5  C4:.5 A3:.5 G3:.5 E3:.5 D3:.5 C3:.5 C3:1`,
  },
  {
    id: 'entertainer', title: 'The Entertainer', key: 'C', bpm: 160, level: 4, credit: 'Scott Joplin, 1902', bars: ENTERTAINER.BARS,
    note: 'The first strain, with Joplin’s melody over an alternating thumb. He asked for it "Not fast".',
    chords: ENTERTAINER.CHORDS, melody: ENTERTAINER.MELODY,
  },
];
/** The second half of a fiddle tune, high enough on the neck to leave room for a thumb underneath. */
const secondHalf = (id, o) => { const d = defs.find((x) => x.id === id); return { ...d, low: false, chords: d.chords.slice(8), melody: d.melody.trim().split(/\s{2,}/).slice(8).join('  '), ...o(d) }; };
defs.push(
  secondHalf('soldiers-joy', (d) => ({ id: 'soldiers-joy-high', title: 'Soldier’s Joy, high part', bpm: 168, level: 4,
    melody: d.melody.trim().split(/\s{2,}/).slice(8, 15).join('  ') + '  E4:1 D4:1 D4:1 D4:.5 E4:.5',
    note: 'The second half of the fiddle tune with your own bass line under it. Fiddle speed on top, boom-chuck below.' })),
  secondHalf('devils-dream', () => ({ id: 'devils-dream-high', title: 'Devil’s Dream, high part', bpm: 168, level: 5, strings: [1, 2, 3, 4],
    note: 'The second half, as fingerstyle. Nearly unbroken eighth notes over an alternating thumb, so the fingers never get a breath.' })),
);

const chartDefs = [
  { id: 'porch', title: 'Back Porch Roll', key: 'C', bpm: 80, level: 1, pattern: 'travis', chords: ['C', 'C', 'Am', 'Am', 'Fmaj7', 'G7', 'C', 'C'], note: 'One roll, four chords. The thumb moves to the fourth string for F. If it stumbles there, loop that bar.' },
  { id: 'slow-dime', title: 'Slow Dime', key: 'G', bpm: 72, level: 1, pattern: 'answer', chords: ['G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'G'], note: 'Half as many treble notes. Good for learning the changes.' },
  { id: 'boxcar', title: 'Boxcar Twelve', key: 'E', bpm: 92, level: 3, pattern: 'busy', chords: ['E', 'E', 'E', 'E7', 'A', 'A', 'E', 'E', 'B7', 'A', 'E', 'B7'], note: 'Twelve-bar blues with a busy right hand. Damp the thumb with your palm.' },
];

/** Each tune comes in up to three guitar versions. A tune that dips below the open third string leaves no room for a thumb. */
const pickMelody = (d) => arrangeMelody({ melody: line(d.melody), chords: d.chords, title: d.title, bpm: d.bpm, beats: 4, thumb: false, strings: [1, 2, 3, 4, 5, 6], hand: 'pick' });
const strummed = (d) => strumProgression(d.chords, { pattern: d.strum ?? 'boomer', title: d.title, bpm: d.bpm });
export const CHARTS = Object.fromEntries(defs.map((d) => [d.id, d.chords]));

export const SONGS = [
  ...defs.map((d) => ({
    ...d,
    guitar: d.low ? pickMelody(d) : d.bars ? makeScore({ bars: d.bars, title: d.title, bpm: d.bpm }) : arrangeMelody({ melody: line(d.melody), chords: d.chords, title: d.title, bpm: d.bpm, beats: 4, ...(d.strings ? { strings: d.strings } : {}) }),
    pick: pickMelody(d),
    strum: strummed(d),
    ways: [...(d.low ? [] : ['fingers']), 'strum', 'pick'],
    bass: bassLine(d.chords, { title: d.title, bpm: d.bpm, beats: 4 }),
  })),
  ...chartDefs.map((d) => ({
    ...d, credit: 'Written for this app',
    guitar: pickProgression(d.chords, { pattern: d.pattern, title: d.title, bpm: d.bpm }),
    strum: strummed(d),
    ways: ['fingers', 'strum'],
    bass: bassLine(d.chords, { title: d.title, bpm: d.bpm }),
  })),
];

/** Where to look for tabs. Opened by the player in their own browser: both sites forbid automated copying. */
export const TAB_SITES = [
  { name: 'Songsterr', url: (q) => `https://www.songsterr.com/?pattern=${encodeURIComponent(q)}` },
  { name: 'Ultimate Guitar', url: (q) => `https://www.ultimate-guitar.com/search.php?search_type=title&value=${encodeURIComponent(q)}` },
];
