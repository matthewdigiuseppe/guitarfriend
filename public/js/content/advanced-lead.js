// Advanced country lead: hybrid picking as the default, chords outlined at speed, bends that let go in time.
// The techniques follow the lessons listed in docs/RESEARCH.md. Every phrase here is original.
import { makeScore } from '../music/score.js';
import { bar, swung } from './write.js';

const h = (bars, rest) => makeScore({ hand: 'hybrid', bars, ...rest });
const FINE = { step: 0.25 };
/** Pick, middle, ring across strings three, two and one, leaning every third note. */
const roll = (chord, [a, b, c], [x, y, z]) => bar(chord, `3:${a}=${x}d! 2:${b}=${y}m 1:${c}=${z}a 3:${a}=${x}d! 2:${b}=${y}m 1:${c}=${z}a 3:${a}=${x}d! 2:${b}=${y}m`);

export const ADV_LEAD = [
  { id: 'al1', title: 'Banjo rolls', bpm: 128, goal: 216, key: ['G', 'major'],
    score: h([
      roll('G', [4, 3, 3], [2, 1, 1]), roll('C', [5, 5, 3], [3, 4, 1]), roll('D', [7, 7, 5], [3, 4, 1]), roll('G', [7, 8, 7], [1, 2, 1]),
      roll('C', [9, 8, 8], [2, 1, 1]), roll('D', [11, 10, 10], [2, 1, 1]), roll('G', [12, 12, 10], [3, 4, 1]), roll('G', [4, 3, 3], [2, 1, 1]),
    ]),
    why: 'Pick, middle, ring across the top three strings, climbing the neck one inversion at a time. There are only three shapes, and between them they reach every major chord on the neck.',
    listen: 'Three equal voices. The ring finger is the one that hides.', slip: 'Letting the pick dominate. Turn it down until the fingers catch up.' },
  { id: 'al2', title: 'Falling down the neck', bpm: 100, goal: 176, key: ['A', 'major'],
    score: h([
      bar('A', '1:7=1a 2:10=4m 2:9=3L 2:7=1L 1:0a 3:7=2d 3:6=1L 2:0m'),
      bar('E7', '4:7=2d 4:6=1L 5:9=4d 5:7=2L 4:0m 6:9=4d 6:7=2L 5:0m'),
      bar('A', '5:0d 6:7=2d 6:9=4H 4:0m 5:7=2d 5:9=4H 4:6=1d 4:7=2H'),
      bar('E7', '2:0m 3:6=1d 3:7=2H 1:0a 2:7=1m 2:9=3d 2:10=4H 1:7=1a'),
    ]),
    why: 'Two octaves of A major that spill over the open strings, with pull-offs on the way down and hammers on the way up. The first four and last four notes sit in seventh position and everything between them in sixth.',
    listen: 'A wash of notes with a clean front edge on each one.', slip: 'Muting out of habit. Here you want the open strings to hang on.' },
  { id: 'al3', title: 'Cluck in sixteenths', bpm: 66, goal: 106, key: ['G', 'mixolydian'],
    score: h([
      bar('G7', '3:3=1d* 3:4=2H 2:3=1Xd 2:3=1m 2:6=4Xd 2:6=4m 2:5=3d 2:3=1m 3:3=1d* 3:4=2H 2:3=1Xd 2:3=1m 1:3=1Xd 1:3=1m 2:6=4d 2:3=1m', FINE),
      bar('G7', '3:5=3d 3:4=2L 3:3=1L* 4:5=3m 4:5=3Xd 4:5=3m 4:3=1d 4:5=3m 3:3=1d* 3:4=2H 4:5=3d 2:3=1m 4:5=3Xd 4:5=3m - -', FINE),
      bar('C7', '2:4=2d* 2:5=3H 1:3=1Xd 1:3=1m 1:6=4Xd 1:6=4m 1:5=3d 1:3=1m 2:4=2d* 2:5=3H 3:5=4Xd 3:5=4m 3:3=1Xd 3:3=1m 3:5=3d 2:5=4m', FINE),
      bar('G7', '1:3=1Xd 1:3=1m 2:6=4d 2:3=1m 3:3=1d* 3:4=2H 2:3=1Xd 2:3=1m 3:5=3d 3:3=1m* 4:5=3d 4:3=1m 4:5=3Xd 4:5=3m - -', FINE),
    ]),
    why: 'Chicken picking as a language and not as a trick. Dead click with the pick, snapped note with the middle finger, in sixteenths, with the minor third hammering into the major.',
    listen: 'Clicks and notes in strict sixteenths. Record yourself, because it always feels tighter than it is.', slip: 'Pressing too soon, so the click turns into a note.' },
  { id: 'al4', title: 'Chromatic double-stops', bpm: 92, goal: 156, key: ['G', 'major'],
    score: h([
      bar('G', '3:3=2d* +2:2=1m* 3:4=2/ +2:3=1/ . 1:3=1a 3:4=2d +2:3=1m 3:3=2d* +2:2=1m* 3:4=2d +2:3=1m .'),
      bar('C', '3:5=2d +2:5=3m . 3:7=2d +2:6=1m* 3:8=2d* +2:7=1m* 3:9=2d +2:8=1m . 1:8=1a 3:9=2d +2:8=1m'),
      bar('D7', '3:11=2d +2:10=1m . 3:10=2d* +2:9=1m* 3:9=2d +2:8=1m 3:8=2d* +2:7=1m* 3:7=2d +2:7=3m . 3:5=3d +2:3=1m'),
      bar('G', '3:4=2d +2:3=1m . 3:3=2d* +2:2=1m* 3:4=2/ +2:3=1/ 1:3=1a 3:4=2d 4:5=3d -'),
    ]),
    why: 'Thirds on the middle strings, sneaking up on every chord from a fret below and coming back down the same way. Pick on the third string, middle finger on the second.',
    listen: 'The outside notes are short and on the way somewhere. The silence after the chord tones is part of the lick.', slip: 'Leaning on the chromatic pair. It should never land on a strong beat by accident.' },
  { id: 'al5', title: 'Sixths through the changes', bpm: 88, goal: 148, key: ['G', 'major'],
    score: h([
      bar('G E7', '3:4=2d +1:3=1a - 3:7=2d +1:7=3a 3:5=2d +1:5=3a 3:4=2d +1:4=3a - 3:7=2d +1:7=3a 3:5=2d* +1:4=1a'),
      bar('A7 D7', '3:6=2d +1:5=1a - 3:9=2d +1:9=3a 3:6=2d +1:5=1a 3:5=2d +1:5=3a - 3:7=1d +1:8=2a 3:3=2d* +1:2=1a'),
      bar('G E7', '3:4=2d 1:3=1a 3:7=2d 1:7=3a 3:4=2d 1:4=3a 3:7=2d 1:7=3a'),
      bar('A7 D7', '3:6=2d 1:5=1a 3:9=2d 1:9=3a 3:5=2d 1:5=3a 3:2=2d 1:2=3a'),
      bar('C C#dim7', '3:9=2d +1:8=1a - 3:9=2d 1:8=1a 3:9=2d +1:9=3a - 3:9=2d 1:9=3a'),
      bar('G E7', '3:7=2d +1:7=3a - 3:4=2d +1:3=1a - 3:4=2d +1:4=3a - 3:7=2d +1:7=3a 3:5=2d* +1:4=1a'),
      bar('A7 D7', '3:6=2d +1:5=1a - 3:9=2d +1:9=3a - 3:5=2d +1:5=3a - 3:2=2d +1:2=3a 3:3=2d* +1:2=1a'),
      bar('G', '3:4=2d +1:3=1a - - - . . . .'),
    ]),
    why: 'Sixths that follow the harmony. G to E7 changes one note by one fret, and that is the whole trick: find the note that moves. Bars three and four break the shapes up into single notes.',
    listen: 'You can name the chord from two notes with the band off.', slip: 'Playing them as shapes. Know which of the two is the third.' },
  { id: 'al6', title: 'Bend, hold, let it down', bpm: 66, goal: 108, key: ['G', 'major'],
    score: h([
      bar('G', '2:10=3~1.5b2d @.5 1:10=4~1a 2:10=3R 2:8=1L 3:9=2d 2:8=1m - '),
      bar('C', '2:3=3~1.5b2d @.5 1:3=4~1a 2:3=3R 2:1=1L 3:2=2d 2:1=1m - '),
      bar('D', '2:5=3~1.5b2d @.5 1:5=4~1a 2:5=3R 2:3=1L 3:4=2d 2:3=1m - '),
      bar('D7 G', '2:6=2~1.5b1d @.5 1:8=4~1a . 2:8=2d +1:7=1m - - -'),
    ]),
    why: 'The pedal steel move with its second half. Bend up, ring a fixed note on top, then let the bend down in time and pull off. The release is a melody note with a place in the bar.',
    listen: 'The top note does not wobble when the string underneath comes down.', slip: 'Bending with the ring finger alone. Middle and index push behind it.' },
  { id: 'al7', title: 'Enclosures', bpm: 104, goal: 176, key: ['G', 'major'],
    score: swung(h([
      bar('G', '3:4=2 2:3=1 2:5=3 1:3=1 2:5=3 2:3=1 1:5=3 1:3=1'),
      bar('E7', '1:4=2 2:5=3 2:3=1 3:4=2 2:3=1 2:5=3 3:7=4 3:5=1*'),
      bar('A7', '3:6=2 2:5=1 2:8=4 1:5=1 3:6=2 2:5=1 2:8=4 2:6=2*'),
      bar('D7', '2:7=3 1:5=1 1:8=4 1:5=1 2:7=3 3:7=4 3:5=1 3:3=1*'),
      bar('G E7', '3:4=2 2:3=1 1:5=3 1:3=1 1:4=2 2:5=3 3:7=4 3:5=1*'),
      bar('A7 D7', '3:6=2 2:5=1 2:8=4 2:6=2* 2:7=3 1:5=1 3:5=1 3:3=1*'),
      bar('G', '3:4=2 2:3=1 1:3=1 2:3=1 3:4=2 3:3=1* 3:2=1 4:4=3'),
      bar('G', '4:5=4 - - - . . . .'),
    ])),
    why: 'A swing line that spells every chord. Just before each change, a note above and a note below close in on the third of the next chord. Western swing players borrowed this from horn players.',
    listen: 'The first note of every bar is the third of its chord, or its root at the very end.', slip: 'Swinging harder as it gets faster. Above 160 the eighths want to be nearly even.' },
  { id: 'al8', title: 'Sixteen bars, no net', bpm: 88, goal: 156, key: ['G', 'major'],
    score: h([
      bar('G', '3:2=2 3:4=2/ 2:3=1 1:3=1 2:5=3 2:3=1 3:4=2 3:3=1*'),
      bar('G', '3:4=2H 2:3=1 1:3=1 1:5=3H 1:3=1L 2:5=3 2:3=1 -'),
      bar('C', '2:3=3~1.5b2d @.5 1:3=4~1a 2:3=3R 2:1=1L 3:2=2 2:1=1 -'),
      bar('G', '3:4=2d +1:3=1a - 3:5=2d +1:5=3a - 3:7=2d +1:7=3a - - -'),
      bar('G', '1:10=4 1:7=1L 2:10=4 2:8=2L 3:9=3 3:7=1L 2:8=2 1:7=1'),
      bar('Em', '1:7=1Xd 1:7=1m 2:8=2Xd 2:8=2m 3:9=3d 2:8=2m 1:7=1a -'),
      bar('A7', '3:6=2 2:5=1 2:8=4 1:5=1 2:8=4 2:5=1 3:6=2 2:6=2*'),
      bar('D7', '2:7=3 1:5=1 1:8=4 1:5=1 2:7=3 3:7=4 3:5=1 3:3=1*'),
      roll('G', [4, 3, 3], [2, 1, 1]), roll('G7', [7, 6, 7], [2, 1, 3]), roll('C', [9, 8, 8], [2, 1, 1]), roll('C#dim7', [9, 8, 9], [2, 1, 3]),
      bar('G', '1:7=1 1:10=4 2:8=2 1:7=1 2:10=4 2:8=2 3:9=3 3:7=1'),
      bar('E7', '1:4=2 2:5=3 2:3=1 3:4=2 2:3=1 2:5=3 3:7=4 3:5=1*'),
      bar('A7 D7', '3:6=2 2:5=1 2:8=4 2:6=2* 2:7=3 1:5=1 3:5=1 3:3=1*'),
      bar('G', '3:4=2 3:2=1 4:5=4 4:4=3 4:5=4 - - -'),
    ]),
    why: 'A full chorus over real changes: slide, steel bend, sixths, pull-offs from the tenth fret, clucks, a swing line, four bars of rolls, enclosures, home. Nothing in it is new. Joining it up is the hard part.',
    listen: 'Each bar hands something to the next. Find what, and lean on it.', slip: 'Learning it from the top every time. Start from bar nine tomorrow.' },
];
