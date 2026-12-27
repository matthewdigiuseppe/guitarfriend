// Advanced bass licks: one for each scale on the neck screen, all closed shapes, so every one of them moves to other keys.
// Words name notes by scale degree, as in licks.js.
import { makeScore } from '../music/score.js';
import { bar, swung } from './write.js';

const low = (bars, rest) => makeScore({ inst: 'bass', bars, ...rest });
const FINE = { step: 0.25 }; const TRIP = { step: 1 / 3 };

export const ADV_BASS_LICKS = [
  { id: 'abk1', adv: true, title: 'Two-step with a twang', bpm: 120, goal: 208, key: ['A', 'country'], comp: 'boom',
    score: low([bar('A', '4:5=3 3:3=1 3:4=2H 3:7=4 2:4=1 2:7=4 2:4=1 3:7=4'), bar('A', '3:4=1 4:7=4 4:5=2 3:3=1 3:4=2H - 4:5=3 -')]),
    why: '{b3} hammered into {3}, on the bass, at two-step speed. It is the country guitarist’s favourite trick, down where you live.',
    listen: 'The hammered note lands right on the beat, both times.', slip: 'Resting on {b3}. It is a doorstep, not a chair.' },
  { id: 'abk2', adv: true, title: 'Sevenths downstairs', bpm: 104, goal: 192, key: ['G', 'mixolydian'], comp: 'downs',
    score: swung(low([bar('G7', '4:3=2 3:2=1 3:5=4 2:3=2 1:2=1 2:5=4 2:3=2 2:2=1'), bar('G7', '3:5=4 3:3=2 3:2=1 3:5=4 4:5=4 3:2=1 3:3=2 3:4=3*'), bar('G7', '3:5=4 - 3:2=1 4:5=4 4:3=2 - . .')])),
    why: 'Up the chord as far as {2}, one step past the octave, and down the scale. A walking player uses this to fill two bars when everyone else stops.',
    listen: 'The way down swings as much as the way up.', slip: 'Playing eight equal notes. Long, short, long, short.' },
  { id: 'abk3', adv: true, title: 'Climb in fours', bpm: 66, goal: 112, key: ['G', 'major pentatonic'], comp: 'chop',
    score: low([
      bar('G', '4:3=2 4:5=4 3:2=1 3:5=4 4:5=4 3:2=1 3:5=4 2:2=1 3:2=1 3:5=4 2:2=1 2:5=4 3:5=4 2:2=1 2:5=4 1:2=1', FINE),
      bar('G', '1:4=3 1:2=1 2:5=4 2:2=1 1:2=1 2:5=4 2:2=1 3:5=4 2:5=4 2:2=1 3:5=4 3:2=1 2:2=1 3:5=4 3:2=1 4:5=4', FINE), bar('G', '4:3=2 - - - . . . .'),
    ]),
    why: 'Four notes up, back to the second of them, four up again. The pentatonic scale in groups of four, across every string and home.',
    listen: 'Groups of four that you can count, not a blur.', slip: 'Losing the plucking order at the string crossings. Index and middle take turns whatever the strings do.' },
  { id: 'abk4', adv: true, title: 'Box with holes', bpm: 66, goal: 108, key: ['A', 'minor pentatonic'], comp: 'chop',
    score: low([
      bar('Am7', '4:5=1! 4:5=1X 4:8=4 4:5=1X 3:5=1 . 3:7=3! . . 2:5=1 2:7=3! 2:5=1 3:7=3 3:5=1 4:8=4 -', FINE),
      bar('Am7', '4:5=1! 4:5=1X 4:5=1X 3:5=1 3:7=3 . 2:5=1! 2:7=3 . 1:5=1 1:7=3! 1:5=1 2:7=3 2:5=1 3:7=3 3:5=1', FINE),
    ]),
    why: 'The minor pentatonic box with a ghost here and a hole there. In both bars beat three starts empty, and you come in a sixteenth late on purpose.',
    listen: 'The entry after each hole is dead on time.', slip: 'Coming in on the beat because the hole feels too long.' },
  { id: 'abk5', adv: true, title: 'Dorian slip', bpm: 63, goal: 104, key: ['D', 'dorian'], comp: 'chop',
    score: low([
      bar('Dm7', '3:5=1! 3:5=1X 3:5=1X 1:5=1 1:7=3H . 2:7=3 2:5=1 2:7=3H 2:5=1X 3:8=4 2:5=1 1:4=1! - 1:5=2 -', FINE),
      bar('G7', '2:5=2! 2:5=2X 2:5=2X 1:7=4 1:5=2L 1:4=1 2:7=4 2:5=2 2:5=4! 2:3=2 2:2=1 3:5=4 2:2=1 3:5=4 3:3=2 3:4=3*', FINE),
    ]),
    why: 'Minor with {6} in it. The last beat of the first bar leans on {6}, and the next chord turns that same note into its third.',
    listen: 'Hammers and pulls as strong as plucked notes.', slip: 'Keeping the hand still in the second bar. It drops back by one fret, then by two more.' },
  { id: 'abk6', adv: true, title: 'Blues in triplets', bpm: 80, goal: 144, key: ['B', 'blues'], comp: 'downs',
    score: low([
      bar('B7', '4:7=1 4:10=4 3:7=1 3:8=2H 3:9=3H 2:7=1 2:9=3 1:7=1 1:9=3 1:7=1L 2:9=3 2:7=1L', TRIP),
      bar('B7', '3:9=3 3:8=2L 3:7=1L 4:10=4 4:7=1L 4:10=4 4:7=1 - - . . .', TRIP),
    ], { swing: true }),
    why: 'Nearly an octave and a half up, and all the way back, in six beats. {b5} is squeezed in both ways. Hammers and pull-offs do about a third of the work.',
    listen: 'Triplets that roll, with no gap where a slur begins.', slip: 'Leaning on {b5}. It lasts one third of a beat.' },
  { id: 'abk7', adv: true, title: 'Four plucks, twelve notes', bpm: 72, goal: 126, key: ['A', 'minor'], comp: 'downs',
    score: low([
      bar('Am', '4:5=1 4:7=3H 4:8=4H 3:5=1 3:7=3H 3:8=4H 2:5=1 2:7=2H 2:9=4H 1:5=1 1:7=2H 1:9=4H', TRIP),
      bar('Am', '1:7=2L 1:5=1L 2:9=4 2:7=2L 2:5=1L 3:8=4 3:7=3L 3:5=1L 4:8=4 4:7=3L 4:5=1L 4:8=4', TRIP), bar('Am', '4:5=1 - - - . . . .'),
    ]),
    why: 'Natural minor, three notes to a string and one pluck for each string going up. An octave and a half and back in two bars. The thin strings need a wider hand than the thick ones.',
    listen: 'All twelve the same size, plucked or not.', slip: 'Squeezing the neck to hammer harder. Drop the finger from higher up instead.' },
  { id: 'abk8', adv: true, title: 'Thirds up and over', bpm: 60, goal: 104, key: ['G', 'major'], comp: 'chop',
    score: low([
      bar('G', '4:3=2 3:2=1 4:5=4 3:3=2 3:2=1 3:5=4 3:3=2 2:2=1 3:5=4 2:4=3 2:2=1 2:5=4 2:4=3 1:2=1 2:5=4 1:4=3', FINE),
      bar('G', '1:5=4 1:2=1 1:4=3 2:5=4 1:2=1 2:4=3 2:5=4 2:2=1 2:4=3 3:5=4 2:2=1 3:3=2 3:5=4 3:2=1 3:3=2 4:5=4', FINE), bar('G', '4:3=2 - - - . . . .'),
    ]),
    why: 'The major scale in thirds, all sixteenths: {1} and {3}, {2} and {4}, and on up. Every pair crosses a string or skips a finger, so both hands have to know where they are.',
    listen: 'Two scales at once, a third apart, taking turns.', slip: 'Starting too fast. This one falls apart at the first crossing on the way down.' },
];
