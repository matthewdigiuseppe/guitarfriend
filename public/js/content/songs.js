// Built-in tunes. The three traditional melodies are public domain and were checked note for note against
// engraved sources (see docs/RESEARCH.md). The picking and bass arrangements are generated here.
import { arrangeMelody, bassLine, pickProgression } from '../music/score.js';

const N = { G3: 55, A3: 57, B3: 59, C4: 60, D4: 62, E4: 64, F4: 65, G4: 67 };
const line = (str) => str.trim().split(/\s+/).map((tok) => {
  const [n, d] = tok.split(':');
  return [n === 'r' ? null : N[n], Number(d)];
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
    note: 'G position with the melody starting on open G. Quicker, so earn the tempo.',
    chords: ['G', 'G', 'G', 'G', 'D7', 'G', 'G', ['G', 'D7'], 'G', 'C', 'C', 'G', 'D7', 'G', 'G', ['G', 'D7'], 'G'],
    melody: `r:3 G3:.5 A3:.5  B3:1 D4:1 D4:1.5 E4:.5  D4:1 B3:1 G3:1.5 A3:.5  B3:1 B3:1 A3:1 G3:1  A3:3 G3:.5 A3:.5
      B3:1 D4:1 D4:1.5 E4:.5  D4:1 B3:1 G3:1.5 A3:.5  B3:1 B3:1 A3:1 A3:1  G3:4  C4:2 C4:2  E4:1 E4:2 E4:1  D4:1 D4:1 B3:1 G3:1  A3:3 G3:.5 A3:.5
      B3:1 D4:1 D4:1.5 E4:.5  D4:1 B3:1 G3:1.5 A3:.5  B3:1 B3:1 A3:1 A3:1  G3:4`,
  },
];

const chartDefs = [
  { id: 'porch', title: 'Back Porch Roll', key: 'C', bpm: 80, level: 1, pattern: 'travis', chords: ['C', 'C', 'Am', 'Am', 'Fmaj7', 'G7', 'C', 'C'], note: 'One roll, four chords. The thumb moves to the fourth string for F. If it stumbles there, loop that bar.' },
  { id: 'slow-dime', title: 'Slow Dime', key: 'G', bpm: 72, level: 1, pattern: 'answer', chords: ['G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'G'], note: 'Half as many treble notes. Good for learning the changes.' },
  { id: 'boxcar', title: 'Boxcar Twelve', key: 'E', bpm: 92, level: 3, pattern: 'busy', chords: ['E', 'E', 'E', 'E7', 'A', 'A', 'E', 'E', 'B7', 'A', 'E', 'B7'], note: 'Twelve-bar blues with a busy right hand. Damp the thumb with your palm.' },
];

export const SONGS = [
  ...defs.map((d) => ({
    ...d,
    guitar: arrangeMelody({ melody: line(d.melody), chords: d.chords, title: d.title, bpm: d.bpm, beats: 4 }),
    bass: bassLine(d.chords, { title: d.title, bpm: d.bpm, beats: 4 }),
  })),
  ...chartDefs.map((d) => ({
    ...d, credit: 'Written for this app',
    guitar: pickProgression(d.chords, { pattern: d.pattern, title: d.title, bpm: d.bpm }),
    bass: bassLine(d.chords, { title: d.title, bpm: d.bpm }),
  })),
];

/** Where to look for tabs. Opened by the player in their own browser: both sites forbid automated copying. */
export const TAB_SITES = [
  { name: 'Songsterr', url: (q) => `https://www.songsterr.com/?pattern=${encodeURIComponent(q)}` },
  { name: 'Ultimate Guitar', url: (q) => `https://www.ultimate-guitar.com/search.php?search_type=title&value=${encodeURIComponent(q)}` },
];
