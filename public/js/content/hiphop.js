// Hip hop for bass. Every line here is original, apart from the two remixes, which put new bass and drums under
// tunes that are out of copyright. The famous records are not: RECORDS only says what they are and where to look.
// Each track comes twice. The simple part is roots and space, in the first five frets. The full part is the grown-up one.
// Notes are written on an even grid; the beat's swing is added when it plays (see music/grooves.js).
import { makeScore } from '../music/score.js';
import { parseChord } from '../music/theory.js';
import { SONGS } from './songs.js';
import { bar, line } from './write.js';

const FINE = { step: 0.25 };
/** Lines of [chord, notes], under the name of the section they belong to. */
const part = (name, rows, opts) => rows.map(([chord, notes], i) => ({ ...bar(chord, notes, opts), ...(i ? {} : { part: name }) }));
const simple = (name, rows) => part(name, rows);
const full = (name, rows) => part(name, rows, FINE);
const bass = (...sections) => sections.flat();

// --- the rest of the band: a part is a score whose "strings" are voices and whose "frets" are midi notes ---
const VOICES = [0, 0, 0, 0, 0, 0];
const chordsIn = (b) => b.chord.split(' ');
/** The notes of a chord gathered between G below middle C and the F sharp above it, so one chord slides into the next. */
export const voicing = (chord) => parseChord(chord).tones.map((t) => 55 + ((t.pc - 7 + 12) % 12)).sort((a, b) => a - b);
/** rhythm: [[beat, length], ...] for one bar, or a list of such bars to go round. */
const comp = (bars, rhythm, { sound = 'keys', gain = 0.1 } = {}) => {
  const turns = Array.isArray(rhythm[0][0]) ? rhythm : [rhythm];
  return makeScore({ inst: 'keys', sound, gain, tuning: VOICES, bars: bars.map((b, i) => {
    const cs = chordsIn(b); const at = (t) => cs[Math.min(cs.length - 1, Math.floor((t / 4) * cs.length))];
    return { chord: b.chord, notes: turns[i % turns.length].flatMap(([t, d]) => voicing(at(t)).map((f, v) => ({ t, d, s: v + 1, f }))) };
  }) });
};
/** A tune for one voice. "67" is a midi note a half beat long, "67/" glides up or down to it, "-" holds and "." rests. */
const tune = (bars, rows, { sound = 'lead', gain = 0.09 } = {}) => makeScore({ inst: 'keys', sound, gain, tuning: VOICES, bars: bars.map((b, i) => ({ chord: b.chord, notes: line(rows[i % rows.length].replace(/(\d+)/g, '1:$1')) })) });
/** Somebody else's tune, chopped off an old record. */
const sample = (id, o) => ({ ...SONGS.find((s) => s.id === id).pick, ...o });

const STAB = [[0, 0.75], [1.5, 0.5], [2.5, 1]]; const HOLD = [[0, 3.8]]; const OFF = [[0.5, 0.3], [1.5, 0.3], [2.5, 0.3], [3.5, 0.3]];

const defs = [
  { id: 'corner-store', title: 'Corner Store', key: ['E', 'minor'], bpm: 90, level: 1, hard: 4, groove: 'boombap', plan: 'immfhhhf',
    note: 'Boom bap, the sound of New York in the nineties. Two hits on the root, one more note, then get out of the way.',
    listen: 'Your first two notes land with the kick drum.', slip: 'Filling the end of the bar. The hole there is where the rapper goes.',
    fullNote: 'Boom bap with ghost notes and an answer in the second half of each bar. The sixteenths lean, so play them long, short, long, short.',
    fullListen: 'The answer drops away under the snare on four.', fullSlip: 'Straight sixteenths. If it sounds like a typewriter, let the hats pull you back.',
    bass: bass(
      simple('Verse', [['Em7', '4:0 - . 4:0 4:3 - . .'], ['Em7', '4:0 - . 4:0 3:0 - 4:3 .'], ['Am7', '3:0 - . 3:0 3:3 - . .'], ['Bm7', '3:2 - . 3:2 4:3 - 4:2 .']]),
      simple('Hook', [['Cmaj7', '3:3 - . 3:3 3:2 - . .'], ['Bm7', '3:2 - . 3:2 3:0 - . .'], ['Am7', '3:0 - . 3:0 4:3 - . .'], ['Em7', '4:0 - . . 4:3 4:2 4:0 .']])),
    full: bass(
      full('Verse', [['Em7', '4:0! - - 4:0X . . 4:3 4:0 . . 3:0 3:2 . 2:0 - .'], ['Em7', '4:0! - - 4:0X . . 4:3 4:0 . . 2:2 2:0 3:2 3:0 4:3 .'],
        ['Am7', '3:0! - - 3:0X . . 3:3 3:0 . . 2:2 - 2:0 3:3 3:0 .'], ['Bm7', '3:2! - - 3:2X . . 2:0 3:2 . . 4:2 - 4:3 3:0 3:2 .']]),
      full('Hook', [['Cmaj7', '3:3! - - 3:3 . 3:3X 2:2 2:5 . . 2:2 - 3:3 - 3:2 .'], ['Bm7', '3:2! - - 3:2 . 3:2X 2:0 2:4 . . 2:0 - 3:2 - 4:4* .'],
        ['Am7', '3:0! - - 3:0 . 3:0X 3:3 2:2 . . 3:3 - 3:0 - 4:3 .'], ['Em7', '4:0! - - - . . 1:0 2:4 2:2 2:0 3:2 3:0 4:3 4:2 4:0 .']])),
    band: (b) => [comp(b, STAB), tune(b, ['. . . . . . . .', '. . . . 71 - 74 71', '. . . . . . . .', '. . . . 74 73* 71 -', '76 - - 74 71 - - .', '74 - - 71 69 - - .', '72 - - 71 69 - 67 .', '71 - - - - - . .'], { gain: 0.07 })] },

  { id: 'river-remix', title: 'Red River Remix', key: ['C', 'major'], bpm: 84, level: 1, hard: 4, groove: 'boombap', plan: 'immmmhhhf', credit: 'Remix of a traditional tune',
    note: 'Red River Valley with a hip hop beat under it. Same key, same length and same speed as the guitar version, so a guitar player can sit in.',
    listen: 'The old tune floats and your bass walks underneath.', slip: 'Following the tune. You are with the drums, not the singer.',
    fullNote: 'The same remix with the holes filled. Most bars get a low root, a ghost note and an answer. The last note before each change leans on the next chord.',
    fullListen: 'It still sounds like Red River Valley.', fullSlip: 'Crowding the tune. Keep the answers quieter than the melody.',
    bass: simple('Pickup', [['C', '3:3 - - - . . . .'], ['C', '3:3 - . 3:3 4:0 - 4:3 .'], ['C', '3:3 - . 3:3 4:3 - . .'], ['C', '3:3 - . 3:3 3:2 - 3:0 .'], ['G7', '4:3 - . 4:3 2:0 - . .'],
      ['C', '3:3 - . 3:3 4:3 - . .'], ['F', '4:1 - . 4:1 3:0 - . .'], ['G7', '4:3 - . 4:3 3:0 - 3:2 .'], ['C', '3:3 - - - . . . .']]),
    full: full('Pickup', [['C', '3:3! - - - . . . . . . . . 4:3 3:0 3:2 .'], ['C', '3:3! - - 3:3X . . 3:3 2:2 . . 2:5 2:2 . 3:3 3:0 .'], ['C', '3:3! - - 3:3X . . 3:3 2:2 . . 2:7 2:5 . 2:2 3:3 .'],
      ['C', '3:3! - - 3:3X . . 3:3 2:2 . . 2:5 2:2 . 3:3 4:4* .'], ['G7', '4:3! - - 4:3X . . 4:3 3:2 . . 2:0 2:3 . 2:0 3:2 .'], ['C', '3:3! - - 3:3X . . 3:3 2:2 . . 2:7 2:5 . 2:2 3:3 .'],
      ['F', '4:1! - - 4:1X . . 4:1 3:0 . . 3:3 3:0 . 4:1 4:2* .'], ['G7', '4:3! - - 4:3X . . 4:3 3:2 . . 2:0 3:2 . 3:0 3:2 .'], ['C', '3:3! - - - 2:2 - 2:5 - 1:5! - - - . . . .']]),
    band: (b) => [sample('red-river', { gain: 0.2 }), comp(b, HOLD, { sound: 'pad', gain: 0.04 })] },

  { id: 'night-bus', title: 'Night Bus', key: ['E', 'minor'], bpm: 140, level: 1, hard: 5, groove: 'trap', plan: 'mmmmmmmfhhhhhhhd', sound: 'sub',
    note: 'Trap. Long low notes and a lot of nothing. The clap comes once a bar, on three, so 140 feels like 70.',
    listen: 'The second bar of each pair starts after the beat, not on it.', slip: 'Rushing because the hats are busy. Count the claps instead.',
    fullNote: 'Trap with slides, the way a bass drum machine is bent up to a higher note. Pluck once, then drag the finger up the string without letting go.',
    fullListen: 'One pluck, two notes, and a swoop between them.', fullSlip: 'Easing off during the slide. Keep pressing or the note dies halfway.',
    bass: bass(
      simple('Verse', [['Em', '4:0 - - - - - . 4:0'], ['Em', '. 4:0 - - 4:3 - - .'], ['C', '3:3 - - - - - . 3:3'], ['C', '. 3:3 - - 3:2 - - .'], ['Am', '3:0 - - - - - . 3:0'], ['Am', '. 3:0 - - 3:3 - - .'], ['Bm', '3:2 - - - - - . 3:2'], ['Bm', '. 3:2 - - 4:2 - - .']]),
      simple('Hook', [['Em', '4:0 - - - - - . 4:0'], ['Em', '. 4:0 - - 4:3 - - .'], ['D', '3:5 - - - - - . 3:5'], ['D', '. 3:5 - - 3:0 - - .'], ['C', '3:3 - - - - - . 3:3'], ['C', '. 3:3 - - 4:3 - - .'], ['Bm', '3:2 - - - - - . 3:2'], ['Em', '4:0 - - - - - - .']])),
    full: bass(
      full('Verse', [['Em', '4:0! - - - - - . 3:7 - 3:10/ - - . . 4:0 4:0'], ['Em', '. . 4:0! - - - . . 3:7 3:5 3:7 . 4:3 - 4:0 .'], ['C', '3:3! - - - - - . 2:5 - 2:10/ - - . . 3:3 3:3'], ['C', '. . 3:3! - - - . . 2:5 2:2 2:5 . 3:3 - 3:2 .'],
        ['Am', '3:0! - - - - - . 2:7 - 2:10/ - - . . 3:0 3:0'], ['Am', '. . 3:0! - - - . . 2:2 2:5 2:7 . 3:3 - 3:0 .'], ['Bm', '3:2! - - - - - . 2:4 - 2:9/ - - . . 3:2 3:2'], ['Bm', '. . 3:2! - - - . . @2 2:4~0.3333 2:0~0.3333 3:2~0.3333 @3 4:2 - 4:3 .']]),
      full('Hook', [['Em', '4:0! - - - 4:0X . 4:0 - . . 3:7! - 3:10/ - 3:7 .'], ['Em', '. . 4:0! - - - . . 2:2 2:5 2:9/ - - . 4:0 .'], ['D', '3:5! - - - 3:5X . 3:5 - . . 2:7! - 2:12/ - 2:7 .'], ['D', '. . 3:5! - - - . . 2:4 2:7 2:4 . 3:5 - 3:5 .'],
        ['C', '3:3! - - - 3:3X . 3:3 - . . 2:5! - 2:10/ - 2:5 .'], ['C', '. . 3:3! - - - . . 2:2 2:5 2:2 . 3:3 - 3:3 .'], ['Bm', '3:2! - - - 3:2X . 3:2 - . . 2:4! - 2:9/ - 2:4 .'], ['Em', '4:0! - - - - - - - - - - - . . . .']])),
    band: (b) => [tune(b, ['76 - 71 - 74 - 71 -', '76 - 71 - 74 - 79 -', '76 - 72 - 74 - 72 -', '76 - 72 - 74 - 71 -', '76 - 72 - 74 - 69 -', '76 - 72 - 74 - 72 -', '74 - 71 - 73* - 71 -', '74 - 71 - 78 - 74 -', '76 - 71 - 74 - 71 -', '76 - 71 - 74 - 79 -', '74 - 69 - 78 - 74 -', '74 - 69 - 78 - 76 -', '76 - 72 - 74 - 72 -', '76 - 72 - 79 - 76 -', '74 - 71 - 78 - 74 -', '76 - - - - - . .'], { sound: 'keys', gain: 0.12 }), comp(b, HOLD, { sound: 'pad', gain: 0.045 })] },

  { id: 'block-party', title: 'Block Party', key: ['A', 'dorian'], bpm: 108, level: 2, hard: 4, groove: 'party', plan: 'mmmfhhhf',
    note: 'The first rap records were made over disco bands. The kick is on every beat and you bounce on top of it.',
    listen: 'Two short ones, a gap, one short one. That is the whole idea.', slip: 'Letting the first two notes run together. Two plucks, two sounds.',
    fullNote: 'Disco octaves in sixteenths. The first low note lands with the kick, and the high ones answer between the beats.',
    fullListen: 'The high notes are as short as a hand clap.', fullSlip: 'Moving the whole hand for each octave. The shape stays put and only the fingers work.',
    bass: bass(
      simple('Verse', [['Am7', '3:0 3:0 . 3:0 2:0 - 2:2 .'], ['D7', '2:0 2:0 . 2:0 3:3 - 3:0 .'], ['Am7', '3:0 3:0 . 3:0 2:0 - 2:2 .'], ['D7', '2:0 2:0 . 2:0 2:4 2:2 2:0 3:3']]),
      simple('Hook', [['Fmaj7', '4:1 4:1 . 4:1 3:0 - 3:3 .'], ['G7', '4:3 4:3 . 4:3 3:2 - 2:0 .'], ['Am7', '3:0 3:0 . 3:0 3:3 - 2:0 .'], ['Em7', '2:2 2:0 3:2 3:0 4:3 - 4:0 .']])),
    full: bass(
      full('Verse', [['Am7', '4:5! - 4:5X 2:7 . 4:5 2:7 . 2:5 2:7 . 2:5 3:7 . 3:5 -'], ['D7', '3:5! - 3:5X 1:7 . 3:5 1:7 . 1:5 1:7 . 1:5 2:7 . 2:4 -'], ['Am7', '4:5! - 4:5X 2:7 . 4:5 2:7 . 2:5 2:7 . 2:5 3:7 . 3:5 -'], ['D7', '3:5! - 3:5X 1:7 . 3:5 1:7 . 1:5 2:7 1:4 1:5 2:7 2:5 3:7 .']]),
      full('Hook', [['Fmaj7', '4:1! - 4:1X 2:3 . 4:1 2:3 . 3:3 2:3 . 2:2 2:3 . 3:3 -'], ['G7', '4:3! - 4:3X 2:5 . 4:3 2:5 . 3:5 2:5 . 2:3 2:5 . 3:5 -'], ['Am7', '4:5! - 4:5X 2:7 . 4:5 2:7 . 3:7 2:7 . 2:5 2:7 . 3:7 -'], ['Em7', '3:7! - 3:7X 1:9 . 3:7 1:9 . 1:7 1:9 . 1:7 2:9 . 2:5 3:7']])),
    band: (b) => [comp(b, OFF, { gain: 0.09 }), tune(b, ['. . . . . . 81 -', '78 - . 76 - . . .', '. . . . . . 81 -', '78 - 81 84 83 - 81 -', '76 - - - 77 - 76 -', '74 - - - 76 - 74 -', '72 - - - 74 - 72 -', '71 - - - - - . .'], { sound: 'keys', gain: 0.1 })] },

  { id: 'sunday-cruise', title: 'Sunday Cruise', key: ['G', 'minor'], bpm: 94, level: 2, hard: 4, groove: 'gfunk', plan: 'mmmmhhhf', sound: 'sub',
    note: 'G-funk, from the West Coast. Wide, slow and low, with a thin synth singing over the top. Let every note roll into the next.',
    listen: 'Long notes with rounded ends. Nothing is in a hurry.', slip: 'Playing on top of the beat. Sit back in the seat.',
    fullNote: 'G-funk with the slides in. In the verse you reach the high note from two frets below. In the hook the line falls back down instead.',
    fullListen: 'The slide talks. It should sound like a word.', fullSlip: 'Arriving late. Start the slide just before beat three, so that you land on it.',
    bass: bass(
      simple('Verse', [['Gm7', '4:3 - - 4:3 . 4:3 3:1 -'], ['Gm7', '4:3 - - 4:3 . 3:3 3:1 -'], ['Cm7', '3:3 - - 3:3 . 3:3 2:1 -'], ['D7', '3:5 - - 3:5 . 3:3 3:1 3:0']]),
      simple('Hook', [['Ebmaj7', '2:1 - - 2:1 . 2:1 3:5 -'], ['Dm7', '3:5 - - 3:5 . 3:5 3:3 -'], ['Cm7', '3:3 - - 3:3 . 3:3 3:1 -'], ['D7', '3:5 - - . 3:0 - 4:2 .']])),
    full: bass(
      full('Verse', [['Gm7', '4:3! - - 4:3 . . 2:3 2:5/ - . 2:3 3:5 . 3:3 3:5 .'], ['Gm7', '4:3! - - 4:3 . . 2:3 2:5/ - . 1:3 2:5 . 2:3 3:5 3:3'], ['Cm7', '3:3! - - 3:3 . . 1:3 1:5/ - . 1:3 2:5 . 2:3 2:5 .'], ['D7', '3:5! - - 3:5 . . 1:5 1:7/ - . 1:5 2:7 . 2:4 3:5 .']]),
      full('Hook', [['Ebmaj7', '3:6! - - 3:6 . . 2:8 2:5 - . 2:8 2:5 . 3:6 3:5 .'], ['Dm7', '3:5! - - 3:5 . . 2:7 2:3 - . 2:7 2:3 . 3:5 3:3 .'], ['Cm7', '3:3! - - 3:3 . . 2:5 2:1 - . 2:5 2:1 . 3:3 3:1 .'], ['D7', '3:5! - - - . . 2:4 - 2:7 - 1:5 - 2:7 2:4 3:5 .']])),
    band: (b) => [comp(b, [[0, 1.4], [2.5, 1.2]], { gain: 0.08 }), tune(b, ['86 - - - - - 84 82', '79 - - - - - . .', '84 - - - - - 82 79', '78 - - - 74 - . .', '82 - - 81* 79 - 82 -', '81* - - 79 77 - 81* -', '79 - - 77 75 - 79 -', '78 - - - 81* - - -'], { gain: 0.075 })] },

  { id: 'rag-remix', title: 'Ragtime Remix', key: ['C', 'major'], bpm: 160, level: 2, hard: 4, groove: 'trap', plan: 'immmmmmmfhhhhhhhd', sound: 'sub', credit: 'Remix of Scott Joplin, 1902',
    note: 'The Entertainer with a trap beat. Joplin’s bass walks down near the end, C, B flat, A, A flat, G, and you get to play it.',
    listen: 'From bar thirteen to bar sixteen, every new note is lower than the last.', slip: 'Counting to 160. Feel the claps and count to 80.',
    fullNote: 'The same tune with the drops filled in. The octaves in bars fourteen and fifteen walk down, low then high.',
    fullListen: 'Each high note is a copy of the low one before it.', fullSlip: 'Letting the octaves ring together. Short and square.',
    bass: simple('Pickup', [['C', '3:3 - - - - - . .'], ['C', '3:3 - - - - - . 3:3'], ['F C/E', '4:1 - - - 4:0 - - .'], ['C/G G7', '4:3 - - - 4:3 - - .'], ['C G7', '3:3 - - - 4:3 - . .'], ['C', '3:3 - - - - - . 3:3'], ['F', '4:1 - - - - - . 4:1'], ['D7', '3:5 - - - - - . 3:5'], ['G', '4:3 - - - - - 3:0 3:2'],
      ['C', '3:3 - - - - - . 3:3'], ['F C/E', '4:1 - - - 4:0 - - .'], ['C/G G7', '4:3 - - - 4:3 - - .'], ['C', '3:3 - - - - - . .'], ['C C7', '3:3 - - - 3:1 - - .'], ['F/A Fm', '3:0 - - - 4:4 - - .'], ['C/G G7', '4:3 - - - 4:3 - 3:0 3:2'], ['C', '3:3 - - - . . . .']]),
    full: simple('Pickup', [['C', '3:3! - - - - - 3:2 3:3'], ['C', '3:3! - - 3:3 . 2:5 2:2 3:3'], ['F C/E', '4:1! - 2:3 . 4:0! - 2:2 .'], ['C/G G7', '4:3! - 2:5 . 4:3 3:2 2:0 2:3'], ['C G7', '3:3! - 2:5 3:3 4:3! 2:0 3:2 4:3'], ['C', '3:3! - - 3:3 . 2:5 2:2 3:3'], ['F', '4:1! - - 4:1 . 3:3 3:0 4:1'], ['D7', '3:5! - - 3:5 . 2:7 2:4 3:5'], ['G', '4:3! - 2:5 2:4* 2:3 2:0 3:2 3:0'],
      ['C', '3:3! - - 3:3 . 2:5 2:2 3:3'], ['F C/E', '4:1! - 2:3 . 4:0! - 2:2 .'], ['C/G G7', '4:3! - 2:5 . 4:3 3:2 2:0 2:3'], ['C', '3:3! - - - 2:5 2:2 3:3 .'], ['C C7', '3:3! . 1:5 . 3:1! . 1:3 .'], ['F/A Fm', '3:0! . 1:2 . 4:4! . 2:6 .'], ['C/G G7', '4:3! . 2:5 . 4:3 3:2 2:0 2:3'], ['C', '3:3! - - - . . . .']]),
    band: () => [sample('entertainer', { sound: 'keys', gain: 0.2 })] },

  { id: 'robot-lunch', title: 'Robot Lunch', key: ['C', 'minor'], bpm: 122, level: 2, hard: 5, groove: 'electro', plan: 'mmmfhhhf', sound: 'sub',
    note: 'Electro: early hip hop made on machines. Be one. Every note the same length and the same loudness.',
    listen: 'It could have been typed.', slip: 'Adding feeling. Robots do not have any.',
    fullNote: 'The robot part in sixteenths, jumping octaves. Your right hand never changes its order, whatever the left one does.',
    fullListen: 'The high notes pop out in the same three places in each bar.', fullSlip: 'Tension in the plucking hand. Small strokes, near the bridge.',
    bass: bass(
      simple('Verse', [['Cm', '3:3 3:3 . 3:3 . 3:3 2:1 .'], ['Cm', '3:3 3:3 . 3:3 . 3:1 4:3 .'], ['Ab', '4:4 4:4 . 4:4 . 4:4 3:3 .'], ['Bb', '3:1 3:1 . 3:1 . 3:1 2:0 .']]),
      simple('Hook', [['Fm', '4:1 4:1 . 4:1 . 4:1 4:4 .'], ['Cm', '3:3 3:3 . 3:3 . 3:3 4:3 .'], ['Ab', '4:4 4:4 . 4:4 . 4:4 3:3 .'], ['G7', '4:3 4:3 . 4:3 . 3:2 2:0 .']])),
    full: bass(
      full('Verse', [['Cm', '3:3 3:3 1:5! 3:3 . 3:3 1:5! . 3:3 3:3 1:3! 3:3 . 2:5 1:3 .'], ['Cm', '3:3 3:3 1:5! 3:3 . 3:3 1:5! . 3:3 3:3 1:3! 3:3 . 2:5 2:3 2:1'], ['Ab', '4:4 4:4 2:6! 4:4 . 4:4 2:6! . 4:4 4:4 3:6! 4:4 . 3:3 3:6 .'], ['Bb', '4:6 4:6 2:8! 4:6 . 4:6 2:8! . 4:6 4:6 3:8! 4:6 . 3:5 3:8 .']]),
      full('Hook', [['Fm', '4:1 4:1 2:3! 4:1 . 4:1 2:3! . 4:1 4:1 2:1! 4:1 . 3:3 2:1 .'], ['Cm', '3:3 3:3 1:5! 3:3 . 3:3 1:5! . 3:3 3:3 1:3! 3:3 . 2:5 1:3 .'], ['Ab', '4:4 4:4 2:6! 4:4 . 4:4 2:6! . 4:4 4:4 3:6! 4:4 . 3:3 3:6 .'], ['G7', '4:3 4:3 2:5! 4:3 . 4:3 2:5! . 4:3 4:3 2:3! 4:3 3:5 2:3 1:4 2:5']])),
    band: (b) => [tune(b, ['84 . 84 . 87 . 82 .', '84 . 84 . 79 - - .', '80 . 80 . 84 . 87 .', '82 . 82 . 86 - 82 .', '80 . 84 . 87 . 84 .', '79 . 84 . 87 . 84 .', '80 . 84 . 87 . 84 .', '79 . 83 . 86 - 83 .'], { gain: 0.06 }), comp(b, HOLD, { sound: 'pad', gain: 0.045 })] },

  { id: 'library-card', title: 'Library Card', key: ['C', 'major'], bpm: 92, level: 3, hard: 4, groove: 'breaks', plan: 'mmmfhhhf',
    note: 'Jazz rap. A walking bass off a jazz record, under a funk drummer. One note a beat, and beat four always points at the next chord.',
    listen: 'You can hear the chords change with the piano turned off.', slip: 'Letting go of notes early. Walking notes are long.',
    fullNote: 'Jazz rap at double time. It climbs through the chord, turns over on three, and creeps into each new chord from a half step away.',
    fullListen: 'Beat four sounds slightly wrong until beat one explains it.', fullSlip: 'Leaning on the passing notes. They are quiet and quick.',
    bass: bass(
      part('Verse', [['Dm7', '2:0 2:3 3:0 4:4*'], ['G7', '4:3 2:0 3:0 3:2'], ['Cmaj7', '3:3 2:2 4:3 4:4*'], ['A7', '3:0 3:4 4:3 2:2']], { step: 1 }),
      part('Hook', [['Fmaj7', '2:3 3:0 3:3 2:1*'], ['Em7', '2:2 4:3 3:2 2:1*'], ['Dm7', '2:0 2:3 3:0 4:4*'], ['G7', '4:3 3:2 2:0 3:4*']], { step: 1 })),
    full: bass(
      full('Verse', [['Dm7', '3:5! - - 3:5X 2:3 - 2:5 2:7 . 2:7X 1:5 - 2:7 - 2:6* -'], ['G7', '2:5! - - 2:5X 1:4 - 2:7 2:5 . 2:5X 2:3 - 3:5 - 3:2 -'], ['Cmaj7', '3:3! - - 3:3X 2:2 - 2:5 1:4 . 1:4X 2:5 - 2:2 - 4:4* -'], ['A7', '4:5! - - 4:5X 3:4 - 3:7 2:5 . 2:5X 3:7 - 3:4 - 4:0 -']]),
      full('Hook', [['Fmaj7', '4:1! - - 4:1X 3:0 - 3:3 2:2 . 2:2X 3:3 - 3:0 - 2:1* -'], ['Em7', '2:2! - - 2:2X 2:5 - 1:4 1:7 . 1:7X 1:4 - 2:5 - 3:6* -'], ['Dm7', '3:5! - - 3:5X 2:3 - 2:7 1:5 . 1:5X 2:7 - 2:3 - 2:6* -'], ['G7', '2:5! - - . 1:4 2:7 2:5 2:3 3:5 3:2 3:0 4:3 3:2 - 3:4* .']])),
    band: (b) => [comp(b, [[[0, 1.2], [1.5, 0.4]], [[0.5, 0.4], [2.5, 1.2]]], { gain: 0.11 })] },

  { id: 'half-asleep', title: 'Half Asleep', key: ['G', 'major'], bpm: 82, level: 3, hard: 5, groove: 'lazy', plan: 'mmmfhhhf', behind: 0.022,
    note: 'Slow and lopsided. The snare is a hair early, the kick is a hair late, and the bass is later still. Play with the bass you hear, not with the click.',
    listen: 'It limps, but it limps the same way each time.', slip: 'Slowing down. Late is a place in the beat. It is not a tempo.',
    fullNote: 'Behind the beat with chords in it. In the hook, the root and a high note go down together and the rest falls out of them. Turn the click off once you know it.',
    fullListen: 'The gap between the snare and you stays the same size.', fullSlip: 'Catching up in the busy bars. Bar four is where everybody does it.',
    bass: bass(
      simple('Verse', [['Cmaj7', '3:3 - - . 2:2 . 1:0 .'], ['Bm7', '3:2 - - . 2:0 . 2:4 .'], ['Am7', '3:0 - - . 3:3 . 2:2 .'], ['D7', '2:0 - - . 3:0 . 4:2 .']]),
      simple('Hook', [['Em7', '4:0 - - . 4:3 . 3:2 .'], ['Am7', '3:0 - - . 3:3 . 2:2 .'], ['D7', '2:0 - - . 2:4 . 3:0 .'], ['Gmaj7', '4:3 - - . 3:2 - . .']])),
    full: bass(
      full('Verse', [['Cmaj7', '3:3! - - . . 2:2 2:5 - 1:4 - . 2:5 . 2:2 3:3 -'], ['Bm7', '3:2! - - . . 2:0 2:4 - 2:7 - . 2:4 . 2:0 3:2 -'], ['Am7', '3:0! - - . . 3:3 2:2 - 2:5 - . 2:2 . 3:3 3:0 -'], ['D7', '2:0! - - . 3:0 . 1:2 1:4 1:5 - 1:2 2:4 . 3:5 3:4* -']]),
      full('Hook', [['Em7', '4:0! +1:0 - - . . 4:3 3:0 3:2 . . 2:0 2:2 . 3:2 2:0 .'], ['Am7', '3:0! +1:5 - - . . 3:0 2:2 2:5 . . 2:7 2:5 . 2:2 3:3 .'], ['D7', '2:0! +1:5 - - . . 2:0 2:4 1:2 . . 1:5 1:4 . 1:2 2:4 .'], ['Gmaj7', '4:3! +1:4 - - . . 3:5 2:4 2:5 . . 1:4 1:7 . 2:5 2:4 .']])),
    band: (b) => [comp(b, [[[0, 2.2], [2.75, 1]], [[0, 1.5], [1.75, 2]]], { gain: 0.13 })] },
];

export const TRACKS = defs.map((d) => {
  const o = { inst: 'bass', title: d.title, bpm: d.bpm, ...(d.sound ? { sound: d.sound } : {}), ...(d.behind ? { behind: d.behind } : {}) };
  return { ...d, track: true, credit: d.credit ?? 'Written for this app', bass: makeScore({ ...o, bars: d.bass }), full: makeScore({ ...o, bars: d.full }), band: d.band(d.bass) };
});

/**
 * Records worth learning. Their notes belong to somebody, so the app holds none: it opens a search on a tab site, fills in
 * the title, a rough tempo and a beat, and waits for the player to paste. Facts and sources are in docs/RESEARCH.md.
 */
export const RECORDS = [
  { title: 'Rapper’s Delight', by: 'The Sugarhill Gang, 1979', bpm: 111, beat: 'party', about: 'The bass line is Bernard Edwards’, from Chic’s Good Times.' },
  { title: 'Under Pressure', by: 'Queen and David Bowie, 1981', bpm: 114, beat: 'breaks', about: 'Not hip hop, but Ice Ice Baby samples John Deacon’s bass. Start here if you are new.' },
  { title: 'Can I Kick It?', by: 'A Tribe Called Quest, 1990', bpm: 97, beat: 'boombap', about: 'Built on Herbie Flowers’ bass on Lou Reed’s Walk on the Wild Side.' },
  { title: 'Verses from the Abstract', by: 'A Tribe Called Quest, 1991', bpm: 90, beat: 'boombap', about: 'Ron Carter, a jazz player, on double bass.' },
  { title: 'Rebirth of Slick', by: 'Digable Planets, 1992', bpm: 97, beat: 'breaks', about: 'A bass line cut up from an Art Blakey jazz record.' },
  { title: 'Feel Good Inc.', by: 'Gorillaz with De La Soul, 2005', bpm: 139, beat: 'breaks', about: 'The original is tuned a half step down.' },
];
