// Strumming course. The order (all downs, down-up, missed strokes, then accents and syncopation) follows the
// beginner lessons listed in docs/RESEARCH.md; the country half of it is this app's own running order.
import { makeScore } from '../music/score.js';
import { strum, strumBar, strumProgression } from '../music/strum.js';
import { chordShape } from '../music/shapes.js';
import { CHARTS } from './songs.js';

const bass = (t, s, f, l) => ({ t, s, f, d: 1, r: 'd', part: 'thumb', ...(l ? { l } : {}) });
const boomThen = (chord, walk) => ({ chord, notes: [...strumBar(chord, 'boom').notes.filter((n) => n.t < 2), ...walk] });
const shuffle = (chord) => ({ chord, notes: [0, 1, 2, 3].flatMap((b) => [...strum(b, chordShape(chord), 'd', { acc: b % 2 === 1 }), ...strum(b + 2 / 3, chordShape(chord), 'u')]) });
const BARRE = { frets: [1, 1, 2, 3, 3, 1], fingers: [1, 1, 2, 4, 3, 1] };

export const STRUM_COURSE = [
  { id: 'r1', title: 'Four falling strokes', bpm: 70, goal: 110, score: strumProgression(['G', 'G'], { pattern: 'downs' }),
    why: 'One stroke down on each beat. Let the wrist drop the pick through the strings and take your elbow out of it.',
    listen: 'One sound per beat. If you can hear the strings go by one at a time, the stroke is too slow.', slip: 'Squeezing the pick. Hold it just tightly enough that it does not turn.' },
  { id: 'r2', title: 'Down and back up', bpm: 60, goal: 100, score: strumProgression(['Em', 'Em'], { pattern: 'downup' }),
    why: 'Your hand has to come back up anyway, so let it catch the strings on the way. Down on the beat, up on the "and".',
    listen: 'The ups are lighter. They only touch the three thinnest strings.', slip: 'Digging for all six strings on the way up.' },
  { id: 'r3', title: 'Miss on purpose', bpm: 60, goal: 104, score: strumProgression(['D', 'D'], { pattern: 'island' }),
    why: 'The hand never stops: down, up, down, up, all bar long. The pattern comes from the strokes that miss. A pale arrow is a stroke that touches nothing.',
    listen: 'Beat three is silent, but your hand still falls through it.', slip: 'Freezing on beat three and then hurrying to catch up.' },
  { id: 'r4', title: 'Boom-chuck', bpm: 72, goal: 120, score: strumProgression(['G', 'C'], { pattern: 'boom' }),
    why: 'One bass string, then the chord. Boom, chuck, boom, chuck. You are the bass player and the snare at once.',
    listen: 'The bass note is one clean string.', slip: 'Hitting two bass strings. Aim small and let the pick come to rest on the next string.' },
  { id: 'r5', title: 'Change without stopping', bpm: 66, goal: 116, score: strumProgression(['G', 'C', 'D', 'G'], { pattern: 'boom' }),
    why: 'The bass note buys you time. Get one finger to the new bass note by beat one and let the rest land by beat two.',
    listen: 'Beat one is never late, even if the chuck after it is ugly.', slip: 'Waiting until the whole chord is ready.' },
  { id: 'r6', title: 'Boom-chucka', bpm: 63, goal: 112, score: strumProgression(['G', 'Em', 'C', 'D'], { pattern: 'boomer' }),
    why: 'Add an up-stroke after each chuck. This is the stock country and bluegrass rhythm.',
    listen: 'Boom, chuck-a, boom, chuck-a. The "a" is the quietest thing in the bar.', slip: 'Letting the up-stroke push the next bass note early.' },
  { id: 'r7', title: 'Chop the backbeat', bpm: 60, goal: 104, score: strumProgression(['A', 'D'], { pattern: 'chop' }),
    why: 'On two and four, let the side of your palm land on the strings as the pick goes through. You get a click where the snare would be.',
    listen: 'The x strokes have no pitch at all.', slip: 'Lifting the palm late, so the next up-stroke is choked too.' },
  { id: 'r8', title: 'Bass runs', bpm: 66, goal: 112,
    score: makeScore({ hand: 'strum', bars: [
      strumBar('G', 'boom'), boomThen('G', [bass(2, 5, 0), bass(3, 5, 2, 1)]),
      strumBar('C', 'boom'), boomThen('C', [bass(2, 5, 2, 1), bass(3, 5, 0)]),
    ] }),
    why: 'Drop the last two strokes of the bar and walk to the next chord instead. G, A, B, C, and home again.',
    listen: 'The run is as loud as the boom and lands on the beat.', slip: 'Letting go of the chord before the chuck on two.' },
  { id: 'r9', title: 'Waltz time', bpm: 84, goal: 132, score: strumProgression(['G', 'C', 'D', 'G'], { pattern: 'waltz' }),
    why: 'Three beats to the bar. One bass note, two chucks. Half the sad songs ever written go this way.',
    listen: 'You can feel "one" without counting.', slip: 'Adding a fourth beat at the chord change.' },
  { id: 'r10', title: 'The shuffle', bpm: 66, goal: 116, score: makeScore({ hand: 'strum', swing: true, bars: ['E', 'E', 'A', 'E'].map(shuffle) }),
    why: 'The up-stroke comes late, two thirds of the way through the beat. Long, short, long, short. Lean on two and four.',
    listen: 'It lopes. If it marches, your ups are too early.', slip: 'Straightening out as it gets faster.' },
  { id: 'r11', title: 'The F barre', bpm: 50, goal: 84, score: strumProgression(['F', 'C'], { pattern: 'downs' }, { F: BARRE }),
    why: 'Lay your index finger flat behind the first fret. It only has to hold three strings, because the other fingers cover the rest.',
    listen: 'Pick the strings one by one. The second string is usually the dead one.', slip: 'Squeezing with the thumb. Pull back gently with your arm instead.' },
  { id: 'r12', title: 'Strum a whole song', bpm: 66, goal: 108, score: strumProgression(CHARTS['red-river'], { pattern: 'boomer' }),
    why: 'Red River Valley from end to end. Sing it, hum it, or let the band carry the tune.',
    listen: 'Someone could dance to it.', slip: 'Staring at your left hand. Look up on the bars that do not change.' },
];
