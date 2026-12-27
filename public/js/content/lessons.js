// The courses. The fingerpicking order follows the teaching sequence most Travis-picking lessons agree on:
// thumb alone, alternate, damp, pinch, then syncopate, then change chords, then add melody.
import { makeScore, pickBar, pickProgression } from '../music/score.js';
import { SONGS } from './songs.js';
import { STRUM_COURSE } from './strumming.js';
import { FLAT_COURSE } from './flatpicking.js';
import { LEAD_COURSE } from './lead.js';
import { ADV_FINGERS } from './advanced-fingers.js';
import { ADV_STRUM } from './advanced-strum.js';
import { ADV_FLAT } from './advanced-flat.js';
import { ADV_LEAD } from './advanced-lead.js';
import { ADV_BASS } from './advanced-bass.js';
import { GUITAR_LICKS, BASS_LICKS } from './licks.js';

const g = (bars, rest) => makeScore({ inst: 'guitar', bars, ...rest });
const b = (bars, rest) => makeScore({ inst: 'bass', bars, ...rest });
const n = (t, s, f, d = 1, extra = {}) => ({ t, s, f, d, ...extra });
const p = (t, s, f, d = 1, extra = {}) => ({ t, s, f, d, voice: 'p', ...extra });
const brush = (t, frets) => frets.map((f, i) => ({ t, s: i + 1, f, d: 0.75, r: 'i' }));
const red = SONGS.find((s) => s.id === 'red-river').guitar;

export const GUITAR_COURSE = [
  { id: 'g1', title: 'Thumb on its own', bpm: 66, goal: 96, score: pickProgression(['C', 'C'], { pattern: 'thumb' }),
    why: 'Travis picking is a drummer in your thumb with a tune on top. Build the drummer first.',
    listen: 'Four notes, equally loud, equally long.', slip: 'Leaning on beat one. Every beat gets the same weight.' },
  { id: 'g2', title: 'Three strings, one thumb', bpm: 66, goal: 100, score: pickProgression(['G', 'E'], { pattern: 'thumb' }),
    why: 'Root, middle, fifth, middle. This is the bass line behind most country picking.',
    listen: 'The lowest string should not boom louder than the others.', slip: 'Looking at your thumb. Try the second lap with your eyes shut.' },
  { id: 'g3', title: 'Damp the bass', bpm: 70, goal: 104, score: pickProgression(['E', 'A'], { pattern: 'thumb', mute: true }),
    why: 'Rest the heel of your hand on the strings right at the bridge. The bass turns from a ring into a thump.',
    listen: 'You can still hear the pitch. If not, move your palm back toward the bridge.', slip: 'Damping the thin strings too. They need to ring.' },
  { id: 'g4', title: 'The pinch', bpm: 63, goal: 96, score: pickProgression(['C', 'C'], { pattern: 'pinch' }),
    why: 'Thumb and middle finger squeeze together on beat one. The thumb carries on alone.',
    listen: 'One sound on beat one, not two.', slip: 'The thumb pausing after the pinch to admire it.' },
  { id: 'g5', title: 'First note between the beats', bpm: 58, goal: 92, score: pickProgression(['C', 'C'], { pattern: 'answer' }),
    why: 'Now the index finger lands on the "and" after two. This is the moment the style starts to swing.',
    listen: 'Thumb, thumb, finger, thumb. The finger falls exactly halfway.', slip: 'Dragging the thumb along with the finger.' },
  { id: 'g6', title: 'The full roll', bpm: 56, goal: 100, score: pickProgression(['C', 'C'], { pattern: 'travis' }),
    why: 'Pinch, then finger, finger, finger, each one between thumb beats. Learn this and half the genre opens up.',
    listen: 'Hum the thumb line while you play. If you can, it is truly separate.', slip: 'Going fast before it is even. Slow and level beats quick and lumpy.' },
  { id: 'g7', title: 'Change chords, keep the thumb', bpm: 56, goal: 92, score: pickProgression(['C', 'Am', 'C', 'Am'], { pattern: 'travis' }),
    why: 'C to A minor moves one finger. The bass must not notice.',
    listen: 'Beat one of each bar arrives on time, even if the chord is not perfect.', slip: 'Stopping to fix the chord. Let it buzz and keep going.' },
  { id: 'g8', title: 'Three chords and the truth', bpm: 54, goal: 88, score: pickProgression(['G', 'C', 'D', 'G'], { pattern: 'travis' }),
    why: 'The thumb starts on a different string for each chord: sixth for G, fifth for C, fourth for D.',
    listen: 'The root lands on beat one every time.', slip: 'Hitting the low string under D.' },
  { id: 'g9', title: 'Hammer it on', bpm: 54, goal: 88,
    score: g([
      { chord: 'C', notes: [p(0, 5, 3), n(0, 1, 0, 0.5), p(1, 4, 0, 0.5), n(1.5, 4, 2, 0.5, { tech: 'h' }), p(2, 5, 3), n(2.5, 2, 1, 0.5), p(3, 4, 2), n(3.5, 1, 0, 0.5)] },
      { chord: 'Am', notes: [p(0, 5, 0), n(0, 1, 0, 0.5), p(1, 4, 0, 0.5), n(1.5, 4, 2, 0.5, { tech: 'h' }), p(2, 5, 0), n(2.5, 2, 1, 0.5), p(3, 4, 2), n(3.5, 1, 0, 0.5)] },
    ]),
    why: 'Pick the open fourth string, then drop your middle finger on it. Two notes, one pick.',
    listen: 'The hammered note falls right on the "and".', slip: 'Rushing the hammer so it sounds like a slide.' },
  { id: 'g10', title: 'Walk between chords', bpm: 60, goal: 96,
    score: g([
      pickBar('G', 'answer'),
      { chord: 'G', notes: [p(0, 6, 3), n(0, 1, 3, 0.5), p(1, 6, 3), p(2, 5, 0), p(3, 5, 2)] },
      pickBar('C', 'answer'),
      { chord: 'C', notes: [p(0, 5, 3), n(0, 1, 0, 0.5), p(1, 5, 3), p(2, 5, 2), p(3, 5, 0)] },
    ]),
    why: 'G, A, B, C. Three bass notes that tell the ear where the song is going.',
    listen: 'The run is part of the beat, not a gap in it.', slip: 'Letting go of the whole chord too early.' },
  { id: 'g11', title: 'The Carter scratch', bpm: 66, goal: 104,
    score: g([
      { chord: 'C', notes: [p(0, 4, 2), ...brush(1, [0, 1, 0]), p(2, 4, 2), p(3, 4, 0, 0.5), p(3.5, 4, 2, 0.5)] },
      { chord: 'C', notes: [p(0, 4, 0), p(1, 5, 3), ...brush(2, [0, 1, 0]), p(3, 4, 2, 0.5), p(3.5, 4, 2, 0.5)] },
      { chord: 'C', notes: [p(0, 4, 2), ...brush(1, [0, 1, 0]), p(2, 3, 0), p(3, 4, 3, 0.5), p(3.5, 4, 2, 0.5)] },
      { chord: 'G7', notes: [p(0, 4, 0), ...brush(1, [1, 0, 0]), p(2, 4, 0), ...brush(3, [1, 0, 0])] },
    ]),
    why: 'Maybelle Carter flipped it round: the thumb plays the tune down low and the fingers brush the chord. The tune here is Red River Valley.',
    listen: 'The melody is louder than the brush.', slip: 'Brushing all six strings. Three is plenty.' },
  { id: 'g12', title: 'Melody on top', bpm: 60, goal: 92, score: { ...red, bars: red.bars.slice(0, 5), title: 'Melody on top' },
    why: 'Everything at once: the thumb you built in lesson one, with a real tune above it.',
    listen: 'Someone in the next room should be able to name the song.', slip: 'Playing the melody and the bass at the same volume.' },
];

export const BASS_COURSE = [
  { id: 'b1', title: 'Four big strings', bpm: 70, goal: 100,
    score: b([[4, 0], [3, 0], [2, 0], [1, 0]].map(([s, f]) => ({ chord: null, notes: [0, 1, 2, 3].map((t) => n(t, s, f)) }))),
    why: 'E, A, D, G. Thickest to thinnest. Give each one four beats.',
    listen: 'Every note the same size.', slip: 'Plucking up and away. Pull across and let your finger rest on the next string.' },
  { id: 'b2', title: 'Walk your fingers', bpm: 60, goal: 92,
    score: b([[4, 0], [3, 0]].map(([s, f]) => ({ chord: null, notes: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((t) => n(t, s, f, 0.5)) }))),
    why: 'Index, middle, index, middle. Like walking. Never hop on one foot.',
    listen: 'You should not be able to hear which finger is which.', slip: 'Using the strong finger twice in a row.' },
  { id: 'b3', title: 'Find the root', bpm: 66, goal: 96,
    score: b([{ chord: 'G', notes: [0, 1, 2, 3].map((t) => n(t, 4, 3)) }, { chord: 'C', notes: [0, 1, 2, 3].map((t) => n(t, 3, 3)) }, { chord: 'D', notes: [0, 1, 2, 3].map((t) => n(t, 3, 5)) }, { chord: 'G', notes: [0, 1, 2, 3].map((t) => n(t, 4, 3)) }]),
    why: 'The root is the note the chord is named after. Play it and you are in the band.',
    listen: 'Change exactly on beat one.', slip: 'Pressing in the middle of the fret. Press right behind the metal and it stops buzzing.' },
  { id: 'b4', title: 'Root and five', bpm: 72, goal: 108,
    score: b([{ chord: 'G', notes: [n(0, 4, 3, 2), n(2, 3, 5, 2)] }, { chord: 'C', notes: [n(0, 3, 3, 2), n(2, 2, 5, 2)] }]),
    why: 'One string over, two frets up. That shape is the fifth, and it works from any root.',
    listen: 'Boom on one, boom on three. Leave the rest for the guitar.', slip: 'Filling the gaps. The gaps are the groove.' },
  { id: 'b5', title: 'Country two-step', bpm: 80, goal: 120,
    score: b(['G', 'C', 'D', 'G'].map((c) => ({ chord: c, notes: { G: [n(0, 4, 3, 2), n(2, 3, 5, 2)], C: [n(0, 3, 3, 2), n(2, 2, 5, 2)], D: [n(0, 3, 5, 2), n(2, 4, 5, 2)] }[c] }))),
    why: 'Real country bass. Hundreds of songs are exactly this.',
    listen: 'Sit right on top of the kick drum.', slip: 'Rushing the chord change.' },
  { id: 'b6', title: 'Walk it up', bpm: 72, goal: 108,
    score: b([{ chord: 'G', notes: [n(0, 4, 3, 2), n(2, 3, 0), n(3, 3, 2)] }, { chord: 'C', notes: [n(0, 3, 3, 2), n(2, 3, 2), n(3, 3, 0)] }]),
    why: 'G, A, B, C and back down. You are telling everyone the chord is about to change.',
    listen: 'The walk speeds nothing up.', slip: 'Starting the walk late.' },
  { id: 'b7', title: 'Boogie', bpm: 76, goal: 120,
    score: b([{ chord: 'G', notes: [n(0, 4, 3), n(1, 3, 2), n(2, 3, 5), n(3, 2, 2)] }, { chord: 'G', notes: [n(0, 2, 3), n(1, 2, 2), n(2, 3, 5), n(3, 3, 2)] }]),
    why: 'Up the chord and back down: 1, 3, 5, 6, flat 7. Move the shape and you have a whole blues.',
    listen: 'One finger per fret. Your hand hardly travels.', slip: 'Flying fingers. Keep them close to the strings.' },
  { id: 'b8', title: 'Leave a hole', bpm: 76, goal: 112,
    score: b([{ chord: 'Em', notes: [n(0, 4, 0), n(1.5, 4, 0, 0.5), n(2, 4, 3, 0.5), n(3, 3, 0, 0.5)] }, { chord: 'Em', notes: [n(0, 4, 0), n(1.5, 4, 0, 0.5), n(2.5, 3, 2, 0.5), n(3, 3, 0, 0.5)] }]),
    why: 'A riff is notes plus silence. Stop the string with your fretting hand to make the hole.',
    listen: 'The quiet parts are really quiet.', slip: 'Letting the open string ring through the rest.' },
];

const plus = (basics, hard) => [...basics, ...hard.map((l) => ({ ...l, adv: true }))];
/** way: how songs are played when this course is the one in hand. say: the words that open it. A course holds both levels; courseAt picks one. */
export const COURSES = [
  { id: 'fingers', inst: 'guitar', short: 'Fingers', name: 'Fingerpicking', act: 'picking', way: 'fingers', say: 'fingerpicking', lessons: plus(GUITAR_COURSE, ADV_FINGERS),
    about: 'Travis picking: a steady thumb with a tune on top. No pick needed.',
    hard: 'For a thumb that already runs by itself. Anticipated melodies, closed chords with the left thumb, contrary motion, a walking bass, harp harmonics, and a full strain of The Entertainer.' },
  { id: 'strum', inst: 'guitar', short: 'Strum', name: 'Strumming', act: 'strumming', way: 'strum', say: 'strumming', lessons: plus(STRUM_COURSE, ADV_STRUM),
    about: 'Rhythm guitar, from four plain strokes to boom-chuck, bass runs, waltz and shuffle. If you are new to a pick, start here.',
    hard: 'Two chords to the bar and nothing wasted. Western swing comping, ninths and thirteenths, bass runs at bluegrass speed, a sixteenth-note train beat and accents that fight the beat.' },
  { id: 'flat', inst: 'guitar', short: 'Flatpick', name: 'Flatpicking', act: 'flatpicking', way: 'pick', say: 'flatpicking', lessons: plus(FLAT_COURSE, ADV_FLAT),
    about: 'Single notes with a pick, bluegrass style: scales, the G run and three fiddle tunes. It helps to have boom-chuck in your hands first.',
    hard: 'Five fiddle tunes, whole, at jam speed. In between: open strings up the neck, down-down-up crosspicking, one line from the third fret to the twelfth, and an eight-bar break.' },
  { id: 'lead', inst: 'guitar', short: 'Lead', name: 'Country lead', act: 'lead guitar', way: 'pick', say: 'lead guitar', lessons: plus(LEAD_COURSE, ADV_LEAD),
    about: 'The Telecaster course: the country scale, slides, bends, sixths and chicken picking, ending in an eight-bar solo. Light strings help with the bends.',
    hard: 'Banjo rolls, open-string cascades, chicken picking in sixteenths, chromatic double-stops, sixths that follow the changes, steel bends with a release, swing enclosures, and a sixteen-bar solo that uses them all.' },
  { id: 'licks', inst: 'guitar', short: 'Licks', name: 'Scale licks', act: 'licks', way: 'pick', say: 'licks', unit: 'licks', lessons: GUITAR_LICKS,
    about: 'One short lick for each of six scales, two bars long. They all move to other keys.',
    hard: 'All eight scales from the neck, turned into music: both thirds, swing lines, blues triplets, bends, a pedal note, groups of five, wide skips and three-note-per-string slurs. Most move to any key.' },
  { id: 'bass', inst: 'bass', short: 'Lessons', name: 'Bass', act: 'bass', way: null, say: 'bass lessons', lessons: plus(BASS_COURSE, ADV_BASS), about: '',
    hard: 'For when the eight basics are easy. It starts with runs and a twelve-bar walk, then shuffle, octaves, ghost notes, one-finger soul bass, rakes, slap, tenths and a fiddle tune. The last lesson is a twelve-bar solo with all of it.' },
  { id: 'bass-licks', inst: 'bass', short: 'Licks', name: 'Bass licks', act: 'bass', way: null, say: 'licks', unit: 'licks', lessons: BASS_LICKS,
    about: 'Short tunes made from scales, easiest first. Pick any one and loop it.',
    hard: 'All eight scales from the neck, at working speed: groups of four, broken thirds, ghosts, hammers and pull-offs, triplets. No open strings, so every one moves to other keys.' },
];
export const coursesFor = (inst) => COURSES.filter((c) => c.inst === inst);
/** The course being followed: the chosen one if it suits the instrument, otherwise that instrument's first. */
export const courseFor = (inst, id) => COURSES.find((c) => c.inst === inst && c.id === id) ?? COURSES.find((c) => c.inst === inst);
/** One level of a course. A course without advanced lessons has only the one. */
export const courseAt = (course, level) => {
  if (!course.hard) return { ...course, level: null };
  const hard = level === 'advanced';
  return { ...course, level: hard ? 'advanced' : 'basics', about: hard ? course.hard : course.about, lessons: course.lessons.filter((l) => Boolean(l.adv) === hard) };
};
export const courseOf = (lessonId) => COURSES.find((c) => c.lessons.some((l) => l.id === lessonId)) ?? null;
