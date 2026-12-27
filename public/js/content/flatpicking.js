// Flatpicking course: single notes with a pick, on the way to fiddle tunes. Sources in docs/RESEARCH.md.
import { makeScore } from '../music/score.js';
import { strum, strumBar } from '../music/strum.js';
import { chordShape } from '../music/shapes.js';
import { SONGS } from './songs.js';

const n = (t, s, f, d = 0.5, extra = {}) => ({ t, s, f, d, ...extra });
const run = (list, step = 0.5, t0 = 0) => list.map(([s, f, extra], i) => n(t0 + i * step, s, f, step, extra));
const f = (bars, rest) => makeScore({ hand: 'pick', bars, ...rest });
const tune = (id, from, to, title) => { const s = SONGS.find((x) => x.id === id).pick; return { ...s, title, bars: s.bars.slice(from, to) }; };
const roll = (chord) => { const c = chordShape(chord); return { chord, notes: [4, 3, 2, 4, 3, 2, 4, 3].map((s, i) => n(i / 2, s, c.frets[s - 1], 1.5, { ...(c.frets[s - 1] ? { l: c.fingers[s - 1] } : {}), ...(i % 3 === 0 ? { acc: true } : {}) })) }; };
const H = { tech: 'h' }; const P = { tech: 'p' };
const C = chordShape('C'); const brush = (t) => strum(t, C, 'd', { from: 3, d: 0.75 });
const tuneNote = (t, s, fret, d = 1, l) => n(t, s, fret, d, { part: 'thumb', ...(l ? { l } : {}) });

const LOW = [[6, 3], [5, 0], [5, 2], [5, 3], [4, 0], [4, 2], [4, 4], [3, 0]];
const HIGH = [[3, 0], [3, 2], [2, 0], [2, 1], [2, 3], [1, 0], [1, 2], [1, 3]];
const G_RUN = [n(0, 6, 3, 1), n(1, 5, 0), n(1.5, 5, 1, 0.5), n(2, 5, 2, 0.5, H), n(2.5, 4, 0), n(3, 4, 2, 1)];

export const FLAT_COURSE = [
  { id: 'f1', title: 'Down, up, down, up', bpm: 60, goal: 104, key: ['G', 'major pentatonic'],
    score: f([{ chord: 'G', notes: run(Array(8).fill([3, 0])) }, { chord: 'G', notes: run(Array(8).fill([2, 0])) }]),
    why: 'Strict alternate picking: down on every beat, up on every "and". The arrows under the tab show the way. Every tune in this course sits on top of it.',
    listen: 'Shut your eyes. You should not be able to tell a down from an up.', slip: 'Big strokes. The pick only needs to clear the string.' },
  { id: 'f2', title: 'Cross the strings', bpm: 56, goal: 100, key: ['G', 'major pentatonic'],
    score: f([{ chord: 'G', notes: run([[4, 0], [4, 0], [3, 0], [3, 0], [2, 0], [2, 0], [3, 0], [3, 0]]) }, { chord: 'G', notes: run([[4, 0], [3, 0], [4, 0], [3, 0], [3, 0], [2, 0], [3, 0], [2, 0]]) }]),
    why: 'The hard part of picking is getting to the next string. No left hand here, so watch the right one.',
    listen: 'No gap at the crossing.', slip: 'Turning the pattern round after a string change. The beat is always a down.' },
  { id: 'f3', title: 'G major, two octaves', bpm: 56, goal: 104, key: ['G', 'major'],
    score: f([{ chord: 'G', notes: run(LOW) }, { chord: 'G', notes: run(HIGH) }, { chord: 'G', notes: run([...HIGH].reverse()) }, { chord: 'G', notes: run([...LOW].reverse()) }]),
    why: 'All in the first four frets, with open strings to help. Most of the tunes ahead are cut from this scale.',
    listen: 'Open strings and fretted notes at the same volume.', slip: 'Lifting your fingers high off the neck between notes.' },
  { id: 'f4', title: 'First fiddle tune', bpm: 66, goal: 120, key: ['G', 'major'], score: tune('cabbage', 0, 8, 'Boil Them Cabbage Down'),
    why: 'Boil Them Cabbage Down. Four notes and one rhythm: long, short-short. Down, down-up, down, down-up.',
    listen: 'The two short notes exactly fill one beat.', slip: 'Rushing the short pair.' },
  { id: 'f5', title: 'Let the left hand play', bpm: 60, goal: 104, key: ['G', 'major pentatonic'],
    score: f([{ chord: 'G', notes: [...run([[4, 0], [4, 2, H], [3, 0], [3, 2, H], [2, 0], [2, 3, H]]), n(3, 1, 0, 1)] }, { chord: 'G', notes: [...run([[2, 3], [2, 0, P], [3, 2], [3, 0, P], [4, 2], [4, 0, P]]), n(3, 3, 0, 1)] }]),
    why: 'Hammer on going up, pull off coming down. The slur takes the place of the up-stroke, so every stroke you do make is a down.',
    listen: 'The slurred note is nearly as loud as the picked one.', slip: 'Lifting straight off on a pull. Flick the string sideways as you leave it.' },
  { id: 'f6', title: 'The G run', bpm: 60, goal: 108, key: ['G', 'country'],
    score: f([
      strumBar('G', 'boom'), { chord: 'G', notes: G_RUN },
      { chord: 'G', notes: [n(0, 3, 0, 1), ...strumBar('G', 'boom').notes.filter((x) => x.t >= 1)] }, { chord: 'G', notes: G_RUN },
    ]),
    why: 'The full stop at the end of a bluegrass sentence, made famous by Lester Flatt. Strum a bar, play the run, land on the open third string.',
    listen: 'The last E and the G it lands on are both strong down-strokes.', slip: 'Running out of time, so the G arrives late. The G is the point of it.' },
  { id: 'f7', title: 'Carter style with a pick', bpm: 63, goal: 104, key: ['C', 'major'],
    score: f([
      { chord: 'C', notes: [tuneNote(0, 4, 2, 1, 2), ...brush(1), tuneNote(2, 4, 2, 1, 2), tuneNote(3, 4, 0, 0.5), tuneNote(3.5, 4, 2, 0.5, 2)] },
      { chord: 'C', notes: [tuneNote(0, 4, 0), tuneNote(1, 5, 3, 1, 3), ...brush(2), tuneNote(3, 4, 2, 0.5, 2), tuneNote(3.5, 4, 2, 0.5, 2)] },
      { chord: 'C', notes: [tuneNote(0, 4, 2, 1, 2), ...brush(1), tuneNote(2, 3, 0), tuneNote(3, 4, 3, 0.5, 4), tuneNote(3.5, 4, 2, 0.5, 2)] },
      { chord: 'G7', notes: [tuneNote(0, 4, 0), ...strum(1, chordShape('G7'), 'd', { from: 3, d: 0.75 }), tuneNote(2, 4, 0), ...strum(3, chordShape('G7'), 'd', { from: 3, d: 0.75 })] },
    ]),
    why: 'Pick the tune on the low strings and strum the chord in the gaps. One guitar sounds like two. The tune is Red River Valley.',
    listen: 'The tune is louder than the chords.', slip: 'Strumming through the tune strings and burying it.' },
  { id: 'f8', title: 'Old Joe Clark', bpm: 72, goal: 132, key: ['G', 'mixolydian'], score: tune('old-joe-clark', 0, 8, 'Old Joe Clark, first half'),
    why: 'The first half of the tune. Listen for the F natural, a flat 7 in the key of G. That note is what makes it sound old.',
    listen: 'Long, short: the D that opens each line is held for a beat and a half.', slip: 'Playing F sharp out of habit.' },
  { id: 'f9', title: 'Crosspicking', bpm: 52, goal: 92, key: ['G', 'major'], score: f(['G', 'C', 'G', 'D'].map(roll)),
    why: 'Three strings, eight notes: 3, 3, 2. Hold the chord and let everything ring, like a banjo roll. Keep strict alternation, so the pattern flips direction as it goes.',
    listen: 'The accents fall on one, the "and" of two, and four.', slip: 'Falling into down-down-up. That works too, but it is a different skill.' },
  { id: 'f10', title: 'Cripple Creek', bpm: 52, goal: 96, key: ['G', 'major'], score: tune('cripple-creek', 0, 8, 'Cripple Creek, low part'),
    why: 'The low part of the tune, almost all short notes. Learn it two bars at a time.',
    listen: 'It should bounce. If it plods, lighten your grip.', slip: 'Starting faster than the third bar allows.' },
];
