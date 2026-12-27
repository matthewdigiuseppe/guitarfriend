// The Entertainer, first strain. Melody and left hand follow Scott Joplin's 1902 edition, as engraved by the
// Mutopia Project, an octave lower and with the left hand thinned to one thumb note a beat. The arrangement is this app's own.
// Joplin counts two beats to the bar. Here each of his eighth notes is a beat, so the thumb has one note per beat.
import { two } from './write.js';

export const MELODY = `r:3 D3:.5 D#3:.5
  E3:.5 C4:1 E3:.5 C4:1 E3:.5 C4:3 C4:.5 D4:.5 D#4:.5  E4:.5 C4:.5 D4:.5 E4:1 B3:.5 D4:1  C4:3 D3:.5 D#3:.5
  E3:.5 C4:1 E3:.5 C4:1 E3:.5 C4:3.5 A3:.5 G3:.5  F#3:.5 A3:.5 C4:.5 E4:1 D4:.5 C4:.5 A3:.5  D4:3 D3:.5 D#3:.5
  E3:.5 C4:1 E3:.5 C4:1 E3:.5 C4:3 C4:.5 D4:.5 D#4:.5  E4:.5 C4:.5 D4:.5 E4:1 B3:.5 D4:1  C4:3 C4:.5 D4:.5
  E4:.5 C4:.5 D4:.5 E4:1 C4:.5 D4:.5 C4:.5  E4:.5 C4:.5 D4:.5 E4:1 C4:.5 D4:.5 C4:.5  E4:.5 C4:.5 D4:.5 E4:1 B3:.5 D4:1  C4:4`;
export const CHORDS = ['C', 'C', ['F', 'C/E'], ['C/G', 'G7'], ['C', 'G7'], 'C', 'F', 'D7', 'G', 'C', ['F', 'C/E'], ['C/G', 'G7'], 'C', ['C', 'C7'], ['F/A', 'Fm'], ['C/G', 'G7'], 'C'];

const tune = { voice: 'melody' };
const v = (chord, thumb, melody) => two(chord, thumb, melody, tune);
const theme = v('C', '5:3=3 3:0 6:3=4 5:3=3', '4:2=2i 2:1=1 - 4:2=2i 2:1=1 - 4:2=2i 2:1=1');
const answer = v('F C/E', '4:3=3 3:2=2 4:2=2 3:0', '- - - - - 2:1=1 2:3=4 2:4=4*');
const turn = v('C/G G7', '6:3=3 4:2=2 6:3=3 4:0', '1:0 2:1=1 2:3=4 1:0 - 2:0 2:3=4 -');
export const BARS = [
  v('C', '.', '. . . . . . 4:0i 4:1=1i*'),
  theme, answer, turn,
  v('C G7', '5:3=3 4:2=2 6:3=3 5:2=2', '2:1=1 - - - - - 4:0i 4:1=1i*'),
  theme,
  v('F', '4:3=3 3:2=2 4:2=2 4:1=1*', '- - - - - - 3:2=2 3:0'),
  v('D7', '5:5=4 4:0 5:0 4:0', '4:4=3i 3:2=1 2:1=1 1:0 - 2:3=4 2:1=1 3:2=2'),
  v('G', '6:3=3 4:0 5:0 5:2=2', '2:3=4 - - - - - 4:0i 4:1=1i*'),
  theme, answer, turn,
  v('C', '5:3=3 4:2=2 5:3=3 4:2=2', '2:1=1 - - - - - 2:1=1 2:3=4'),
  v('C C7', '5:3=3 4:2=2 5:1=1 4:2=2', '1:0 2:1=1 2:3=4 1:0 - 2:1=1 2:3=4 2:1=1'),
  v('F/A Fm', '5:0 4:3=3 6:4=4 4:3=3', '1:0 2:1=1 2:3=4 1:0 - 2:1=1 2:3=4 2:1=1'),
  turn,
  v('C', '5:3=3 4:2=2 6:3=3 5:3=3', '2:1=1 - - - - - - -'),
];
