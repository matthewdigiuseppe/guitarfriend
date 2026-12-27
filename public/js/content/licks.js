// Licks built from scales, for guitar and bass. The phrases are original; what they are made of (sequences, wide skips,
// both thirds, four-bar fills) is listed with its sources in docs/RESEARCH.md. A lick with no open strings can move to other keys,
// so its words name notes by scale degree: {b3} reads as B flat in G and as C in A.
import { makeScore } from '../music/score.js';
import { KEYS, SCALES, mod, noteFromDegree, pitchClass, transposeChord } from '../music/theory.js';
import { bar, swung } from './write.js';
import { ADV_BASS_LICKS } from './advanced-bass-licks.js';

const pick = (bars, rest) => makeScore({ hand: 'pick', bars, ...rest });
const hybrid = (bars, rest) => makeScore({ hand: 'hybrid', bars, ...rest });
const low = (bars, rest) => makeScore({ inst: 'bass', bars, ...rest });
const FINE = { step: 0.25 }; const TRIP = { step: 1 / 3 }; const SLOW = { step: 1 };

export const GUITAR_LICKS = [
  { id: 'k1', title: 'Up five, down three', bpm: 72, goal: 132, key: ['G', 'major pentatonic'],
    score: pick([bar('G', '4:5=4 3:2=1 3:4=3 2:3=2 2:5=4 2:3=2 3:4=3 3:2=1'), bar('G', '4:5=4 - - - . . . .')]),
    why: 'Up the major pentatonic and back to where you started. The plainest country lick there is, and most of the others grow out of it.',
    listen: 'It comes home to {1} and sounds finished.', slip: 'Rushing the way down.' },
  { id: 'k2', title: 'Squeeze the third', bpm: 66, goal: 126, key: ['D', 'country'],
    score: pick([bar('D', '3:9=1 3:10=2H 3:11=3H 2:10=2 2:12=4 2:10=2 3:11=3 3:9=1L'), bar('D', '4:12=4 - - - . . . .')]),
    why: 'Minor third into major third on one string. That squeeze is what the country scale adds to the pentatonic.',
    listen: 'Three notes from one stroke, all the same loudness.', slip: 'Letting the first hammer go quiet, so the second has nothing to stand on.' },
  { id: 'k3', title: 'Down the box', bpm: 70, goal: 132, key: ['A', 'minor pentatonic'],
    score: pick([bar('Am', '1:8=4 1:5=1L 2:8=4 2:5=1L 3:7=3 3:5=1L 4:7=3 4:5=1L'), bar('Am', '4:7=3 - - - . . . .')]),
    why: 'Pick once, pull once, on every string. Eight notes for four strokes.',
    listen: 'You cannot tell which notes were picked.', slip: 'Lifting off instead of pulling. The finger plucks the string as it leaves.' },
  { id: 'k4', title: 'Blue on the way through', bpm: 66, goal: 120, key: ['A', 'blues'],
    score: swung(pick([bar('A7', '4:7=3 3:5=1 3:7=3 3:8=4H 3:7=3L 3:5=1L 4:7=3 -'), bar('A7', '4:5=1 4:7=3H 3:5=1 4:7=3 - . . .')])),
    why: 'The blues scale is the box plus one note, {b5} here. Hammer onto it and pull straight off again.',
    listen: '{b5} leans, then lets go.', slip: 'Stopping on it.' },
  { id: 'k5', title: 'The flat seven', bpm: 72, goal: 132, key: ['G', 'mixolydian'],
    score: pick([bar('G7', '4:5=3 3:4=2 2:3=1 2:6=4 2:5=3 2:3=1 3:4=2 3:2=1'), bar('G7', '4:5=4 - - - . . . .')]),
    why: 'Straight up the chord, {1}, {3}, {5}, {b7}, then down the scale. The {b7} turns a cheerful chord into one that wants to go somewhere.',
    listen: 'You can hear {1}7 with the band switched off.', slip: 'Missing the {b7} by a fret. {7} belongs to a different scale.' },
  { id: 'k6', title: 'One, two, three, five', bpm: 72, goal: 132, key: ['C', 'major'],
    score: pick([bar('C F', '3:5=1 3:7=3 2:5=1 2:8=4 2:6=2 2:8=4 1:5=1 1:8=4'), bar('G7 C', '1:7=3 2:8=4 2:6=2 3:7=3 3:5=1 - - -')]),
    why: 'Take scale notes one, two, three and five of any chord and you have a lick. Here it is on {1} and again on {4}.',
    listen: 'The same tune twice, starting from two places.', slip: 'Seeing eight notes. See two groups of four.' },

  { id: 'ak1', adv: true, title: 'Both thirds', bpm: 112, goal: 200, key: ['G', 'country'],
    score: hybrid([
      bar('G', '5:10=4 4:8=2 4:9=3H 3:7=1 3:9=3 2:8=2 1:6=1 1:7=2H'),
      bar('G', '1:10=4 1:7=1L 2:10=4 2:8=2L 3:9=3 3:7=1L 4:8=2 4:9=3H'),
      bar('G', '5:10=4 . 4:8=2d +3:7=1~1m 4:9=3H 2:8=2a . 4:8=2d +3:7=1~1m 4:9=3H'),
      bar('G', '2:8=2a - - - . . . .'),
    ]),
    why: '{b3} into {3}, low and high, without moving the hand. The third time it happens under a held {5}, and that is honky-tonk in one beat.',
    listen: 'The hammer is as loud as the stroke before it.', slip: 'Sitting on the {b3}. It is on its way somewhere.' },
  { id: 'ak2', adv: true, title: 'Three octaves in a bar', bpm: 58, goal: 104, key: ['A', 'major pentatonic'],
    score: pick([
      bar('A', '6:5=1 6:7=3/ 5:4=1 5:7=4 5:9=4/ 4:7=2 4:9=4 3:6=1 3:9=3 3:11=3/ 2:10=2 2:12=4 1:9=1 1:12=3 1:14=3/ 1:12=3\\', FINE),
      bar('A', '1:9=1 2:12=4 2:10=2 2:12=4 2:10=2L 3:11=3 2:10=2 3:11=3 3:9=1L 3:11=3 3:9=1L 4:11=3 3:9=1 4:11=3 4:9=1L 5:12=4', FINE),
      bar('E', '4:9=1 - 3:9=1 3:11=3H 3:9=1L 4:11=3 4:9=1L -'),
      bar('A', '5:12=4 - - - . . . .'),
    ]),
    why: 'One scale stretched over eleven frets. The slides carry the hand from one octave into the next. Then the line comes down in threes, against a beat that counts in four.',
    listen: 'No gap where the hand moves.', slip: 'Looking at the fret you are leaving. Look at the one you are going to.' },
  { id: 'ak3', adv: true, title: 'One cell, four chords', bpm: 116, goal: 208, key: ['G', 'major'],
    score: pick([
      bar('G Em', '4:5 3:2 3:4 2:3 4:2 4:4 4:5 3:4'),
      bar('Am D7', '3:2 3:4 3:5 2:5 2:3 2:5 1:2 1:5'),
      bar('G Em', '2:3 3:4 3:2 4:5 3:4 4:5 4:4 4:2'),
      bar('Am D7', '2:5 3:5 3:4 3:2 3:2 4:4 4:2 5:5'),
    ]),
    why: 'One, two, three, five of each chord, two beats apiece, up for two bars and down for two. It is all one {1} major scale. The chords only decide where in it you start.',
    listen: 'Somebody could write the chords down from your line alone.', slip: 'Thinking in frets. Say the root of each chord out loud as you reach it.' },
  { id: 'ak4', adv: true, title: 'Swing past the seventh', bpm: 104, goal: 184, key: ['G', 'mixolydian'],
    score: swung(pick([
      bar('G7', '4:5=3 3:3=1* 3:4=2H 2:3=1 2:6=4 2:5=3L 2:3=1L 3:4=2'),
      bar('G7', '3:5=4 3:4=3L 3:3=2L* 3:2=1L 4:5=4 4:3=2 4:2=1L 5:5=4'),
      bar('C7', '5:3=2 4:2=1 4:5=4 3:3=2 3:5=4 3:3=2L 4:5=4 4:2=1'),
      bar('G7', '4:3=1 4:5=3 3:4=2 2:3=1 3:4=2 4:5=3 - .'),
    ])),
    why: 'Mixolydian with the minor third let in as a passing note. Bar two walks down through both thirds, bar three spells {4}7, and bar four starts on the {b7} that pulls you home.',
    listen: 'The line leans on the chord changes and not on the bar lines.', slip: 'Swinging every note equally hard. Let the slurs do it.' },
  { id: 'ak5', adv: true, title: 'Triplet wheel', bpm: 72, goal: 128, key: ['A', 'blues'],
    score: pick([
      bar('A7', '3:7=3b2d 2:5=1d 1:5=1u 3:7=3b2d 2:5=1d 1:5=1u 3:7=3b2d 2:5=1d 1:5=1u 1:8=4d 1:5=1L 2:8=4u', TRIP),
      bar('A7', '2:5=1d 3:8=4u 3:7=3L 3:5=1L 4:7=3d 4:5=1L 4:7=3~1d . . .', TRIP),
      bar('D7', '3:7=3d 2:5=1u 2:8=4d 1:5=1u 2:8=4d 2:5=1L 3:7=3d 3:8=4H 3:7=3L 3:5=1L 4:7=3d 3:5=1u', TRIP),
      bar('A7', '3:5=1d 4:7=3u 4:5=1L 5:7=3d 5:6=2L 5:5=1L 4:7=3~2d', TRIP),
    ]),
    why: 'Bend, two fretted notes, round again. Three turns of the wheel, then a run down the blues scale. Every bend goes from {4} up to {5}, the same {5} you play right after it on the second string.',
    listen: 'The bent {5} and the fretted {5} are one pitch.', slip: 'Letting the bend sag by the third time round.' },
  { id: 'ak6', adv: true, title: 'Bends in three places', bpm: 72, goal: 126, key: ['A', 'minor pentatonic'],
    score: pick([
      bar('Am', '3:7=3~1b2 3:7=3R 3:5=1L 4:7=3 3:5=1 4:5=1 4:7=3H'),
      bar('Am', '2:8=3~1b2 2:8=3R 2:5=1L 3:7=3 3:5=1L 4:7=3 -'),
      bar('Dm', '1:8=3~1b2 1:8=3R 1:5=1L 2:8=4 2:5=1L 3:7=3 2:5=1'),
      bar('Am', '3:5=1 3:7=3H 3:5=1L 4:7=3 - - . .'),
    ]),
    why: 'The same move on three strings: bend up to the next note of the scale, let it down in time, pull off. {4} to {5}, {b7} to {1}, {b3} to {4}. Each string needs a different push.',
    listen: 'All three bends arrive in tune at the same speed.', slip: 'Using one amount of force everywhere. Each string pushes back differently, so tune each bend by ear.' },
  { id: 'ak7', adv: true, title: 'Land on the sixth', bpm: 104, goal: 184, key: ['A', 'dorian'],
    score: swung(pick([
      bar('Am7', '4:7 3:5 2:5 2:8 1:7 1:5 2:8 2:5'),
      bar('D7', '2:7 2:5 3:7 3:5 4:7 3:4 3:5 3:7'),
      bar('Am7', '2:5 3:5 4:7 4:5 5:7 4:5 4:7 3:5'),
      bar('D7', '4:4 4:7 3:5 2:5 3:7 - . .'),
    ])),
    why: 'Dorian is the minor scale with a raised sixth, {6} in {1}. Over {4}7 that note is the third, so the line saves it for the first beat of both {4}7 bars.',
    listen: 'The chord changes when you say so, not when the band does.', slip: 'Playing {b6} out of habit. That is the ordinary minor scale.' },
  { id: 'ak8', adv: true, title: 'Top to bottom and home', bpm: 124, goal: 212, key: ['G', 'country'],
    score: pick([
      bar('G', '1:3=4 1:0L 2:3=3 2:0L 3:3=2 3:2=1L 3:0L 4:2=2'),
      bar('G', '4:0 5:2=2 5:1=1L 5:0L 6:3=3 5:0 5:1=1 5:2=2H'),
      bar('G', '4:0 4:2=2H 3:0 3:2=1 3:3=2H 2:0 2:3=3 1:0'),
      bar('G', '1:3=4 1:0L 2:3=3 2:0L 3:0 - - -'),
    ]),
    why: 'The G run stretched over the whole guitar: from the top G to the bottom one and all the way back, with B flat squeezed in both ways. Built for open strings and a flatpick.',
    listen: 'Pulls to open strings ring as loud as picked notes.', slip: 'Losing the pick direction after a slur. On the beat is always down.' },
  { id: 'ak9', adv: true, title: 'Pedal the root', bpm: 108, goal: 192, key: ['D', 'mixolydian'],
    score: hybrid([
      bar('D7', '2:13=4d 1:10=1m 2:12=3d 1:10=1m 2:10=1d 1:10=1m 3:12=3d 1:10=1m'),
      bar('D7', '3:11=2d 1:10=1m 3:9=1d 1:10=2m 4:12=4d 1:10=2m 4:10=2d 1:10=2m'),
      bar('C', '4:10=2 3:9=1 3:12=4 2:13=4 - 2:12=3 2:10=1L 3:12=3'),
      bar('G D7', '2:12=3 3:12=3 4:12=3 4:9=1 4:12=3 - . .'),
    ]),
    why: 'The scale walks down underneath while the middle finger keeps the high {1} going. {b7}, {6}, {5}, {4}, {3}, {2}, {1}, {b7}: the whole of {1} mixolydian, one note to the beat.',
    listen: 'Two players: a tune below and a bell on top.', slip: 'Letting the {1} get louder than the tune.' },
  { id: 'ak10', adv: true, title: 'E tumble', bpm: 76, goal: 132, key: ['E', 'blues'],
    score: pick([
      bar('E7', '1:3=3d 1:0L 2:3=3d 2:0L 3:3=2d 3:2=1L 3:0L 4:2=2d 4:0L 4:2=2~1d', TRIP),
      bar('A7', '5:0d - 4:2=2u 3:0d 3:2=1H 3:3=2H 3:2=1L 3:0L 4:2=2d 3:0u 4:2=2d 4:0L', TRIP),
      bar('E7 B7', '4:2=2d 4:0L 5:2=2d 5:1=1L 5:0L 6:3=3d 6:0L 6:3=3H 5:0d 5:1=1u 5:2=2H 4:0d', TRIP),
      bar('E7', '4:2=2~1d . 3:0d 3:1=1H 6:0~2d', TRIP),
    ]),
    why: 'Every note of the open E blues scale, falling through the strings in triplets. The left hand does more than half the work. The G sharp at the end belongs to the chord and settles the argument.',
    listen: 'A roll of even threes, whichever hand made the note.', slip: 'Squeezing the pulls together. Count “one-and-a” through them.' },
  { id: 'ak11', adv: true, title: 'Broken thirds', bpm: 56, goal: 100, key: ['G', 'major'],
    score: pick([
      bar('G', '6:3 5:2 6:5 5:3 5:2 5:5 5:3 4:2 5:5 4:4 4:2 4:5 4:4 3:2 4:5 3:4', FINE),
      bar('G', '3:2 3:5 3:4 2:3 3:5 2:5 2:3 1:2 2:5 1:3 1:2 1:5 1:3 2:5 1:2 1:3', FINE),
      bar('D7', '1:5 1:2 1:3 2:5 1:2 2:3 2:5 3:5 2:3 3:4 3:5 3:2 3:4 4:5 3:2 4:4', FINE),
      bar('G', '4:5=4 5:5=4 5:2=1 6:3=2 - - . .'),
    ]),
    why: 'Up a third, back a step, across two octaves of {1} major and down again in sixteenths. Fiddlers warm up on this. On guitar most of the pairs cross a string, which is the point.',
    listen: 'Pairs, not a stream. Each pair is a small jump.', slip: 'Tensing the picking hand. If it burns, drop the tempo by twenty.' },
  { id: 'ak12', adv: true, title: 'Fives over four', bpm: 58, goal: 104, key: ['G', 'major pentatonic'],
    score: pick([
      bar('G', '1:15=4! 1:12=1L 2:15=4 2:12=1L 3:14=3 1:12=1! 2:15=4 2:12=1L 3:14=3 3:12=1L 2:15=4! 2:12=1L 3:14=3 3:12=1L 4:14=3 2:12=1!', FINE),
      bar('G', '3:14=3 3:12=1L 4:14=3 4:12=1L 3:14=3! 3:12=1L 4:14=3 4:12=1L 5:14=3 3:12=1! 4:14=3 4:12=1L 5:14=3 5:12=1L 4:12=1 5:14=3', FINE),
      bar('G', '6:15=4 - - 5:12=1 5:14=3 4:12=1 4:14=3 3:12=1'),
      bar('G', '3:14=3 3:12=1L 4:14=3 3:12=1 - - . .'),
    ]),
    why: 'Groups of five in sixteenths. Each group starts one note lower than the last, and the accent moves round the beat. Your foot stays in four while the line does not.',
    listen: 'The accent lands on the beat, then just after it, then halfway, then just before the next. Your foot does not notice.', slip: 'Bending the rhythm until the fives fit. They do not fit. That is why it works.' },
  { id: 'ak13', adv: true, title: 'Skip a string', bpm: 56, goal: 100, key: ['A', 'minor pentatonic'],
    score: pick([
      bar('Am', '6:5 5:7 6:8 4:5 5:7 3:5 4:5 3:7 4:7 2:5 3:5 2:8 3:7 1:5 2:5 1:8', FINE),
      bar('Am', '1:8 2:5 1:5 3:7 2:8 3:5 2:5 4:7 3:7 4:5 3:5 5:7 4:7 - . .', FINE),
      bar('Am', '2:5=1 2:8=4H 1:5=1 2:8=4 2:5=1L 3:7=3 3:5=1L 4:7=3'),
      bar('Am', '4:5=1 4:7=3H 3:5=1 4:7=3 - - . .'),
    ]),
    why: 'The box everybody knows, played three notes apart. Each group of four jumps up a string or two, drops back and jumps again, so none of it sounds like a scale.',
    listen: 'Wide open intervals with nothing ringing across them.', slip: 'Letting the skipped string sound. Rest the unused part of the fretting finger on it.' },
  { id: 'ak14', adv: true, title: 'Legato in sixes', bpm: 88, goal: 160, key: ['A', 'minor'],
    score: pick([
      bar('Am', '6:5=1 6:7=2H 6:8=4H 5:5=1 5:7=2H 5:8=4H 4:5=1 4:7=2H 4:9=4H 3:5=1 3:7=2H 3:9=4H', TRIP),
      bar('F', '2:6=1 2:8=2H 2:10=4H 1:7=1 1:8=2H 1:10=4H 1:8=2L 1:7=1L 2:10=4 2:8=2L 2:6=1L 3:9=4', TRIP),
      bar('G', '3:7=2L 3:5=1L 4:9=4 4:7=2L 4:5=1L 5:8=4 5:7=2L 5:5=1L 6:8=4 6:7=2L 5:5=1 6:7=2', TRIP),
      bar('Am', '6:5=1 - - 5:7=3 - - 4:7=3 - .'),
    ]),
    why: 'Natural minor, three notes to a string, one pick stroke for each string. Two and a half octaves up and back. The hand stays put until it reaches the top strings.',
    listen: 'A level line with no bump where the string changes.', slip: 'Squeezing. Slurs come from finger speed, not from pressure.' },
];

export const BASS_LICKS = [
  { id: 'bk1', title: 'Three-note hook', bpm: 66, goal: 104, key: ['E', 'minor pentatonic'],
    score: low([bar('Em', '4:0 4:3 3:0 .', SLOW), bar('Em', '4:0 4:3 4:0 .', SLOW)]),
    why: 'E, G, A. Three notes from the minor pentatonic scale, and it already sounds like a riff.',
    listen: 'Beat four is empty both times.', slip: 'Filling the empty beat. Touch the string to stop it.' },
  { id: 'bk2', title: 'Five notes up, five notes down', bpm: 66, goal: 112, key: ['G', 'major pentatonic'],
    score: low([bar('G', '4:3 3:0 3:2 2:0', SLOW), bar('G', '2:2 2:0 3:2 3:0', SLOW)]),
    why: 'The whole major pentatonic scale: G, A, B, D, E. It fits over almost any major chord.',
    listen: 'It climbs, turns round at the top and comes home to G.', slip: 'Stopping at the top. The turn is part of the lick.' },
  { id: 'bk3', title: 'Pass the note', bpm: 66, goal: 108, key: ['A', 'minor'],
    score: low([bar('Am', '3:0 3:0 3:0 4:3', SLOW), bar('G', '4:3 4:3 4:3 4:1', SLOW), bar('F', '4:1 4:1 4:1 4:0', SLOW), bar('Em', '4:0 4:0 4:0 4:3', SLOW)]),
    why: 'Three times on the note, then one step early to the next. Beat four tells the band where you are going.',
    listen: 'Every chord is there before the guitar gets to it.', slip: 'Playing beat four louder. It should slip past.' },
  { id: 'bk4', title: 'Down the stairs', bpm: 66, goal: 108, key: ['C', 'major'],
    score: low([bar('C', '1:5 1:4 1:2 1:0', SLOW), bar('F', '2:3 2:2 2:0 3:3', SLOW), bar('G7', '4:3 3:0 3:2 2:0', SLOW), bar('C', '3:3 - . .', SLOW)]),
    why: 'The C major scale from top to bottom, one step for each beat. Then four notes back up to the front door.',
    listen: 'Eight stairs, all the same height.', slip: 'Tripping where the hand moves down to the open string. Go there early.' },
  { id: 'bk5', title: 'The blue note', bpm: 63, goal: 104, key: ['E', 'blues'],
    score: low([bar('E7', '4:0 - 4:3 - 3:0 3:1 3:2 -'), bar('E7', '3:2 - 3:0 - 4:3 - 4:0 -')]),
    why: 'One extra note, fret one on the A string, squeezed in between two others. That is the blues scale.',
    listen: 'The quick note is passing through.', slip: 'Making the quick note as long as the rest.' },
  { id: 'bk6', title: 'Boogie with a flat seven', bpm: 72, goal: 120, key: ['A', 'mixolydian'],
    score: low([bar('A7', '3:0 3:4 2:2 2:4', SLOW), bar('A7', '1:0 2:4 2:2 3:4', SLOW)]),
    why: 'The top note is the flat seven, G on the open string. It is the note that makes a boogie roll.',
    listen: 'It rolls over the top and down like a wheel.', slip: 'Jumping the hand about. One finger for fret two, the little finger for fret four.' },
  { id: 'bk7', title: 'Octave hop', bpm: 66, goal: 112, key: ['G', 'minor pentatonic'],
    score: low([bar('Gm', '4:3=1 2:5=4 2:3=1 3:5=4', SLOW), bar('Gm', '3:3=1 3:5=4 4:3=1 .', SLOW)]),
    why: 'The same {1} twice: skip one string and go up two frets. No open strings, so this lick works in any key. Try “next key”.',
    listen: 'High {1} and low {1} are the same note, one big and one small.', slip: 'Letting the low note ring under the high one.' },
  { id: 'bk8', title: 'Two chords, one groove', bpm: 69, goal: 112, key: ['A', 'dorian'],
    score: low([bar('Am7', '3:0 3:3 2:0 2:2', SLOW), bar('D7', '2:4 2:2 2:0 3:3', SLOW)]),
    why: 'Up to F sharp and back. F sharp is the bright note of the Dorian scale, and it lands exactly when the chord changes to D7.',
    listen: 'The mood lifts on beat one of the second bar.', slip: 'Fret three instead of fret four on the D string. That one sounds gloomy.' },
  { id: 'bk9', title: 'Hammer the third', bpm: 63, goal: 104, key: ['A', 'country'],
    score: low([bar('A', '3:0 - 3:3=2 3:4=3H 2:2=1 - 2:4=3 -'), bar('A', '2:2=1 - 3:4=3 - 3:0 - . .')]),
    why: 'Pluck fret three and drop the next finger onto fret four. One pluck, two notes. That is the twang, on bass.',
    listen: 'The second note is as loud as the first.', slip: 'Plucking twice. The left hand plays the second note alone.' },
  { id: 'bk10', title: 'Fill in bar four', bpm: 72, goal: 116, key: ['G', 'major pentatonic'],
    score: low([bar('G', '4:3 - - - 2:0 - - -'), bar('G', '4:3 - - - 2:0 - - -'), bar('G', '4:3 - - - 2:0 - - -'), bar('G', '1:0 2:2 2:0 3:2 3:0 3:2 4:3 -')]),
    why: 'Three bars of holding the song up, then one bar to show off. A fill tells everybody that the next line is coming.',
    listen: 'Beat one after the fill is the most important note here.', slip: 'Speeding up in the fill because it is fun.' },
  ...ADV_BASS_LICKS,
];

/** The licks that live in one scale, easy ones first. */
export const licksFor = (inst, scale) => (inst === 'bass' ? BASS_LICKS : GUITAR_LICKS).filter((l) => l.key[1] === scale);

const TOP = { guitar: 17, bass: 14 };
const minorish = (scale) => SCALES[scale].degrees.includes('b3') && !SCALES[scale].degrees.includes('3');
const SHARPS = { Gb: 'F#', Db: 'C#', Ab: 'G#' };
/** Minor keys on the black notes are usually written with sharps. */
export const keyName = (root, scale) => (minorish(scale) ? SHARPS[root] ?? root : root);

/** How far to slide the hand to reach another key: the nearest place that fits on the neck, or null with open strings in the way. */
export function shiftTo(lick, root) {
  const frets = lick.score.bars.flatMap((b) => b.notes.map((n) => n.f)); const lo = Math.min(...frets); const hi = Math.max(...frets);
  const up = mod(pitchClass(root) - pitchClass(lick.key[0]), 12);
  if (up === 0) return 0;
  if (lo === 0) return null;
  const fits = [up, up - 12].filter((by) => lo + by >= 1 && hi + by <= TOP[lick.score.inst]);
  return fits.sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? null;
}
/** Every key this lick can be played in, going round in fourths from the one it was written in. */
export function keysOf(lick) {
  const at = KEYS.findIndex((k) => pitchClass(k) === pitchClass(lick.key[0]));
  return KEYS.map((_, i) => KEYS[mod(at - i, 12)]).filter((k) => shiftTo(lick, k) !== null);
}
export function inKey(lick, root) {
  const by = shiftTo(lick, root);
  if (by === null) return null;
  const [from, scale] = lick.key; const to = keyName(KEYS.find((k) => pitchClass(k) === pitchClass(root)), scale);
  if (by === 0) return lick;
  return { ...lick, key: [to, scale], score: { ...lick.score, bars: lick.score.bars.map((b) => ({ ...b, chord: b.chord.split(' ').map((c) => transposeChord(c, from, to)).join(' '), notes: b.notes.map((n) => ({ ...n, f: n.f + by })) })) } };
}

/** The words around a lick, with the notes named for the key it is in. */
export function inWords(lick) {
  const say = (text) => text.replace(/\{([b#]?\d)\}/g, (_, degree) => {
    const n = noteFromDegree(lick.key[0], degree); const name = n.length > 2 ? KEYS.find((k) => pitchClass(k) === pitchClass(n)) : n;
    return name.replace('#', ' sharp').replace(/(?<=.)b/, ' flat');
  });
  return { ...lick, why: say(lick.why), listen: say(lick.listen), slip: say(lick.slip) };
}
