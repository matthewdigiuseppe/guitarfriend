// Advanced bass: runs, walking lines, ghost notes, rakes, slap and tenths. The techniques follow the lessons listed
// in docs/RESEARCH.md. The lines are original, apart from the fiddle tune, which is traditional.
// comp: how the guitar plays along (a strumming pattern), or null for drums alone.
import { makeScore } from '../music/score.js';
import { bar, swung } from './write.js';

const low = (bars, rest) => makeScore({ inst: 'bass', bars, ...rest });
const SLOW = { step: 1 }; const FINE = { step: 0.25 }; const TRIP = { step: 1 / 3 };

/** Two strings, two frets up: the octave, galloping. One bar of low and high. */
const gallop = (chord, s, f) => { const L = `${s}:${f}=1`; const H = `${s - 2}:${f + 2}=4`; return bar(chord, `${L}! - ${H}! - ${L} ${L} ${H}! - ${L} - ${H}! ${L} - ${L} ${H}! -`, FINE); };

/** Root on the E string, third on the G string, octave between them. Both outside notes ring for the whole span. */
const tenth = (f, minor, t = 0, d = 4) => {
  const hold = { root: { s: 4, f, l: 1 }, top: { s: 1, f: minor ? f : f + 1, l: minor ? 1 : 2 }, mid: { s: 2, f: f + 2, l: 3 } };
  const inside = d === 4 ? [[1, 'mid'], [1.5, 'top'], [2.5, 'mid'], [3, 'top'], [3.5, 'mid']] : [[1, 'mid'], [1.5, 'top']];
  const next = (from, k) => inside.find(([x, w]) => x > from && w === k)?.[0] ?? d;
  return [{ ...hold.root, t, d, r: 'p' }, { ...hold.top, t, d: next(0, 'top'), r: 'm' }, ...inside.map(([x, k]) => ({ ...hold[k], t: t + x, d: next(x, k) - x, r: k === 'mid' ? 'i' : 'm' }))];
};
const ring = (f) => [{ t: 0, d: 4, s: 4, f, l: 1, r: 'p' }, { t: 0, d: 4, s: 1, f: f + 1, l: 2, r: 'm' }, { t: 0, d: 4, s: 2, f: f + 2, l: 3, r: 'i' }];

export const ADV_BASS = [
  { id: 'ab1', title: 'Runs between everything', bpm: 120, goal: 232, key: ['G', 'major'], comp: 'boom',
    score: low([
      bar('G', '4:3=2 - 2:0 -', SLOW), bar('G', '4:3=2 3:0 3:1=1* 3:2=2', SLOW),
      bar('C', '3:3=3 - 4:3=3 -', SLOW), bar('C', '3:3=2 - 3:3=2 3:4=3*', SLOW),
      bar('D', '3:5=4 - 3:0 -', SLOW), bar('D', '2:0 2:2=1 2:3=2* 2:4=3', SLOW),
      bar('G', '1:0 2:4=3 2:2=1 2:0', SLOW), bar('G', '3:2=1 3:0 4:3=2 4:2=1', SLOW),
    ]),
    why: 'Bluegrass bass is root and fifth until a chord is about to change. Then you walk there, and you arrive on beat one. Every change here has its own run, up or down.',
    listen: 'You could name the next chord before it comes.', slip: 'Playing the runs louder than the plain bars. They are signposts, not solos.' },
  { id: 'ab2', title: 'Twelve-bar walk', bpm: 84, goal: 176, key: ['G', 'mixolydian'], comp: 'downs',
    score: swung(low([
      bar('G7', '4:3=2 3:2=1 3:5=4 2:2=1', SLOW), bar('G7', '2:3=2 2:2=1 3:5=4 3:2=1', SLOW), bar('G7', '4:3=1 4:5=3 3:1=1* 3:2=2', SLOW), bar('G7', '3:5=3 2:3=1 3:5=3 3:4=2*', SLOW),
      bar('C7', '3:3=2 2:2=1 2:5=4 1:2=1', SLOW), bar('C7', '1:3=2 1:2=1 2:5=4 2:4=3*', SLOW), bar('G7', '2:5=4 2:3=2 2:2=1 3:5=4', SLOW), bar('G7', '3:2=1 4:3=2 3:2=1 3:4=3*', SLOW),
      bar('D7', '3:5=4 2:4=3 3:5=4 3:4=3*', SLOW), bar('C7', '3:3=2 2:2=1 2:5=4 2:4=3*', SLOW), bar('G7', '2:5=4 2:3=2 2:2=1 2:1=1*', SLOW), bar('D7', '2:0 3:3=3 3:0 4:4=2*', SLOW),
    ])),
    why: 'One note a beat for twelve bars and never the same bar twice. A new chord always starts on its root. The middle beats spell it out. When the next change is coming, beat four sits one fret away from where you are going.',
    listen: 'Even, long notes. With the guitar off you can still hear the blues go round.', slip: 'Thinking one bar at a time. Aim for the next beat one.' },
  { id: 'ab3', title: 'Texas shuffle', bpm: 88, goal: 144, key: ['A', 'mixolydian'], comp: 'boomer',
    score: swung(low([
      bar('A7', '4:5=2 4:5=2 3:4=1 3:4=1 3:7=4 3:7=4 2:4=1 2:4=1'), bar('A7', '2:5=2 2:5=2 2:4=1 2:4=1 3:7=4 3:7=4 3:4=1 3:4=1'),
      bar('D7', '3:5=2 3:5=2 2:4=1 2:4=1 2:7=4 2:7=4 1:4=1 1:4=1'), bar('D7', '1:5=2 1:5=2 1:4=1 1:4=1 2:7=4 2:7=4 2:6=3* 2:6=3*'),
      bar('A7', '2:7=4 2:7=4 2:5=2 2:5=2 2:4=1 2:4=1 3:7=4 3:6=3*'), bar('E7', '3:7=2 3:7=2 2:6=1 2:6=1 2:9=4 2:9=4 1:6=1 1:6=1'),
      bar('D7', '3:5=2 3:5=2 2:4=1 2:4=1 3:5=2 3:5=2 4:4=1* 4:4=1*'), bar('A7', '4:5=2 4:5=2 3:4=1 3:4=1 3:5=2 3:6=3* 3:7=4 -'),
    ])),
    why: 'Two plucks on nearly every note, long and short. The left hand stays in one box and moves it for the E chord. The last bar is the turnaround everybody knows: one, three, four, sharp four, five.',
    listen: 'It lopes. The second note of each pair is lighter and shorter.', slip: 'Straightening out as you get tired. Slow down before it turns into a march.' },
  { id: 'ab4', title: 'Octave gallop', bpm: 66, goal: 112, key: ['A', 'minor'], comp: 'chop',
    score: low([
      gallop('Am', 4, 5), gallop('F', 4, 1), gallop('C', 3, 3), gallop('G', 4, 3), gallop('Dm', 3, 5), gallop('Am', 4, 5), gallop('F', 4, 1),
      bar('E7', '3:7=1! - 1:9=4! 3:7=1 3:5=1! - 1:7=4! 3:5=1 3:2=1! - 1:4=4! 3:2=1 4:4=1! - 2:6=4! 4:4=1', FINE),
    ]),
    why: 'Low, high, with a sixteenth-note kick before some beats. The hand keeps one shape the whole time, so all the work is in the jumps. The last bar has four of them.',
    listen: 'The high notes are short and bright, like a hi-hat.', slip: 'Letting low and high ring together. Lift the first finger the moment the high note sounds.' },
  { id: 'ab5', title: 'Ghosts', bpm: 60, goal: 100, key: ['A', 'dorian'], comp: 'chop',
    score: low([
      bar('Am7', '4:5=1! 4:5=1X 4:5=1X 4:5=1 4:5=1X 3:5=1X 2:5=1! 2:7=3 3:5=1X 4:5=1 4:5=1X 4:5=1X 3:7=3! 3:5=1X 2:5=1 3:5=1X', FINE),
      bar('D7', '3:5=1! 3:5=1X 3:5=1X 3:5=1 3:5=1X 2:5=1X 1:5=1! 1:7=3 2:5=1X 3:5=1 3:5=1X 3:5=1X 2:4=1! 3:7=4 3:5=2 4:4=1*', FINE),
      bar('Am7', '4:5=1! 4:5=1X 4:5=1X 4:5=1 4:5=1X 3:5=1X 2:5=1! 2:7=3 3:5=1X 4:5=1 4:8=4! 4:5=1X 3:5=1! 3:5=1X 3:7=3 2:5=1', FINE),
      bar('D7', '3:5=1! 3:5=1X 3:5=1X 3:5=1 3:5=1X 2:5=1X 1:5=1! 1:7=3 1:5=2! 2:7=4 2:4=1 3:7=4 3:5=2! 3:5=2X 3:5=2X 4:4=1*', FINE),
    ]),
    why: 'Sixteen plucks to the bar, and nearly half of them have no pitch. For a ghost note the left hand lifts until the string goes dead but stays touching it. The right hand never stops alternating.',
    listen: 'A shaker with a bass line inside it.', slip: 'Muting with one finger only, which makes the string chime. Lay two or more across it.' },
  { id: 'ab6', title: 'One finger only', bpm: 66, goal: 108, key: ['C', 'major'], comp: 'chop',
    score: low([
      bar('C', '3:3=2! - - 3:3=2 . 2:2=1 2:5=4 - 1:2=1 - 2:5=4 2:2=1 2:3=2 2:4=3* 2:5=4 -', { ...FINE, alt: ['i'] }),
      bar('Am', '3:0! - - 3:0 . 3:3=2 2:2=1 - 2:5=4 - 2:2=1 3:3=2 3:0 3:3=2 3:3=2 3:4=3*', { ...FINE, alt: ['i'] }),
      bar('Dm7', '2:0! - - 2:0 . 2:3=2 1:2=1 - 1:5=4 - 1:2=1 2:3=2 2:2=1 2:3=2 2:4=3* -', { ...FINE, alt: ['i'] }),
      bar('G7', '2:5=4! - - 2:5=4 . 2:3=2 2:2=1 2:0 3:2=1 - 3:0 3:2=1 4:3=3 3:0 3:1=1* 3:2=2', { ...FINE, alt: ['i'] }),
    ]),
    why: 'Sixties soul bass with the index finger alone, after James Jamerson, whose one hooked finger was his trademark. Beat two is empty at the front, so the line pushes off the beat. Every bar ends by creeping up to the next chord.',
    listen: 'The hole on beat two is as clear as a note.', slip: 'Bringing in the middle finger when it gets quick. Use a smaller stroke instead.' },
  { id: 'ab7', title: 'Rake it', bpm: 80, goal: 152, key: ['C', 'mixolydian'], comp: 'downs',
    score: low([
      bar('C7', '3:3=2i - - 2:2=1m - - 2:5=4i - - 1:3=2i! 2:3=2Xi 3:3=2Xi', TRIP), bar('F7', '4:1=1i - - 3:0m - - 3:3=3i - - 2:1=1m 1:1=1Xi 2:1=1Xi', TRIP),
      bar('C7', '3:3=2i - - 2:2=1m - - 2:5=4i - - 1:2=1i! 2:2=1Xi 3:2=1Xi', TRIP), bar('C7', '4:0i - - 4:3=2m - - 3:3=2i - - 1:3=2i! 2:3=2Xi 3:3=2Xi', TRIP),
      bar('F7', '4:1=1i - - 3:0m - - 3:3=3i - - 2:0m 1:0Xi 2:0Xi', TRIP), bar('C7', '3:3=3i - - 3:1=1m - - 3:0i - - 1:1=1i!* 2:1=1Xi 3:1=1Xi', TRIP),
      bar('G7', '4:3=2i - - 3:2=1m - - 3:5=4i - - 2:3=2m 1:3=2Xi 2:3=2Xi', TRIP), bar('C7', '3:3=2i - - 4:3=2m - - 3:3=2i - - - - -', TRIP),
    ], { swing: true }),
    why: 'A walking line with a skip in it. On beat four the index finger falls through the strings in one stroke, clicks on two dead ones and lands on beat one of the next bar. In four of the bars the stroke begins with a real note, so you get four sounds from one movement.',
    listen: 'Three even sounds that tip over into beat one.', slip: 'Plucking the dead notes one by one. The finger drags. It does not pluck.' },
  { id: 'ab8', title: 'Thumb and pop', bpm: 56, goal: 96, key: ['E', 'minor'], comp: 'chop',
    score: low([
      bar('Em7', '4:0p! - 4:0Xp 2:2=2i! 4:0Xp 4:0p 2:2=2i! - 4:0p - 3:0p 3:2=2H 2:0i! 2:2=2H 4:0Xp 4:0Xp', FINE),
      bar('Em7', '4:0p! - 4:0Xp 2:2=2i! 4:0Xp 4:0p 2:2=2i! - 4:3=3p - 4:0Xp 2:0i! 3:0p 3:2=2H 2:0i! -', FINE),
      bar('A7', '3:0p! - 3:0Xp 1:2=2i! 3:0Xp 3:0p 1:2=2i! - 3:0p - 2:0p 2:2=2H 1:0i! 1:2=2H 3:0Xp 3:0Xp', FINE),
      bar('Em7', '3:2=1p! 3:2=1Xp 1:4=4i! 3:2=1Xp 3:0p! 3:0Xp 1:2=2i! 3:0Xp 4:3=1p! 4:3=1Xp 2:5=4i! 4:3=1Xp 4:2=1p! 4:2=1Xp 2:4=4i! 4:2=1Xp', FINE),
    ], { hand: 'slap' }),
    why: 'Slap. Under the notes, p is the thumb and i is the index finger. The bony side of the thumb bounces off the string at the end of the neck. The index hooks under a thin string and lets it snap. The x notes are the thumb on a dead string.',
    listen: 'Thumb like a kick drum, pop like a snare.', slip: 'Hitting harder to get louder. The bounce makes the sound, and the wrist turns like a door handle.' },
  { id: 'ab9', title: 'Tenths', bpm: 66, goal: 108, key: ['G', 'major'], comp: null,
    score: low([
      { chord: 'G', notes: tenth(3, false) }, { chord: 'Bm', notes: tenth(7, true) }, { chord: 'C', notes: tenth(8, false) }, { chord: 'D', notes: tenth(10, false) },
      { chord: 'C Bm', notes: [...tenth(8, false, 0, 2), ...tenth(7, true, 2, 2)] }, { chord: 'Am Bm', notes: [...tenth(5, true, 0, 2), ...tenth(7, true, 2, 2)] },
      { chord: 'C D', notes: [...tenth(8, false, 0, 2), ...tenth(10, false, 2, 2)] }, { chord: 'G', notes: ring(3) },
    ]),
    why: 'Chords, on a bass. The root is on the thick string and the third is on the thin one, ten notes up, far enough apart to stay clear. Major is one fret higher on the thin string, minor is straight across. No guitar here. You are both.',
    listen: 'Two voices moving together, one deep and one singing.', slip: 'Lifting the whole hand to move. The first finger stays on the thick string and slides.' },
  { id: 'ab10', title: 'Two chords to the bar', bpm: 100, goal: 188, key: ['F', 'major'], comp: 'downs',
    score: swung(low([
      bar('F D7', '4:1=1 2:1=1* 2:0 4:4=4*', SLOW), bar('Gm7 C7', '4:3=2 3:4=3* 3:3=2 4:2=1*', SLOW), bar('F D7', '4:1=1 3:0 2:0 4:2=1', SLOW), bar('Gm7 C7', '4:3=3 3:1=1 3:3=3 2:2=2', SLOW),
      bar('F F7', '2:3=3 2:1=1 3:3=3 3:2=2*', SLOW), bar('Bb Bdim7', '3:1=1 2:0 3:2=2 2:0', SLOW), bar('F/C D7', '3:3=3 3:4=4* 2:0 4:2=1', SLOW), bar('Gm7 C7', '4:3=3 2:0 3:3=3 4:0', SLOW),
    ])),
    why: 'Western swing and jazz go by at two beats a chord, so there is time for a root and one more note. That second note has one job: to lean on the next root, from a fret above, a fret below, or through the third.',
    listen: 'In the first two bars every new chord is reached from one fret above. After that, mostly from below.', slip: 'Looking at the chord you are on. By beat two it is already gone.' },
  { id: 'ab11', title: 'Fiddle tune down low', bpm: 110, goal: 192, key: ['D', 'major'], comp: 'boom',
    score: low([
      bar('D', '2:7=4 2:4=1 3:5=2 2:4=1 2:7=4 2:4=1 3:5=2 2:4=1'), bar('D G', '2:7=4 - 1:7=4 - 1:7=4 - 1:6=3 1:4=1'),
      bar('D', '2:7=4 2:4=1 3:5=2 2:4=1 2:7=4 2:4=1 3:5=2 2:4=1'), bar('E7 A7', '2:5=2 - 3:7=4 - 3:7=4 - 2:4=1 2:5=2'),
      bar('D', '2:7=4 2:4=1 3:5=2 2:4=1 2:7=4 2:4=1 3:5=2 2:4=1'), bar('D G', '2:7=1 - 1:7=1 - 1:7=1 - 1:9=3 1:12=4'),
      bar('D A7', '1:11=1 1:14=4 1:11=1 2:12=2 2:14=4 1:12=2 2:14=4 2:11=1'), bar('D', '2:14=4 - 2:12=2 - 2:12=2 - 2:4=1 2:5=2'),
    ]),
    why: 'The first half of Soldier’s Joy, every note, an octave below the guitar. Fiddlers do not expect this from a bass player. Bar six climbs from the seventh fret to the twelfth, and bar seven is broken chords up at the fourteenth.',
    listen: 'A tune, not an exercise. Someone could dance to it.', slip: 'Arriving late at the top. Leave during the held notes in bar six.' },
  { id: 'ab12', title: 'Your twelve bars', bpm: 60, goal: 100, key: ['A', 'mixolydian'], comp: 'chop',
    score: low([
      bar('A7', '4:5=2! 4:5=2X 4:5=2X 4:5=2 4:5=2X 3:7=4 2:5=2! 3:7=4 2:4=1 2:4=1X 2:7=4! 2:7=4X 2:5=2 2:4=1 3:7=4 3:4=1', FINE),
      bar('D7', '3:5=2! 3:5=2X 3:5=2X 3:5=2 3:5=2X 2:7=4 1:5=2! 2:7=4 1:4=1 1:4=1X 1:7=4! 1:7=4X 1:5=2 1:4=1 2:7=4 2:4=1', FINE),
      bar('A7', '4:5=1! - 2:7=4! 4:5=1 - 4:5=1 2:7=4! - 4:3=1 - 2:5=4! 4:3=1 4:4=1* - 2:6=4!* -', FINE),
      bar('A7', '4:5=1p! +1:6=2m! - - - - - 4:3=1p +1:4=2m - 4:5=1p! +1:6=2m! - - - . . . .', FINE),
      bar('D7', '3:5=2! 3:5=2X 2:4=1 2:4=1X 2:7=4 2:7=4X 1:4=1 1:5=2'), bar('D7', '1:7=4! 1:5=2 1:4=1 2:7=4 2:4=1 3:7=4 3:5=2 4:4=1*'),
      bar('A7', '2:7=4i! 3:7=4Xi 4:5=2i 2:5=2i! 3:5=2Xi 4:5=2i 2:4=1i! 3:4=1Xi 4:5=2i 3:7=4m! 4:5=2Xi 4:5=2m', TRIP),
      bar('F#7', '4:2=2! 4:2=2X 3:1=1 3:4=4 2:2=2 3:4=4 3:1=1 3:3=3*'),
      bar('Bm7', '3:2=1! 3:2=1X 3:2=1X 3:2=1 3:2=1X 2:4=3 1:2=1! 1:4=3 2:2=1X 2:4=3 2:2=1 3:5=4 3:2=1 3:5=4 2:4=3 2:3=2*', FINE),
      bar('E7', '2:2=1! 2:2=1X 2:2=1X 2:2=1 2:2=1X 3:2=1 2:0! 3:2=1 2:2=1 2:0 3:2=1 3:0 4:0 4:2=1 4:3=2 4:4=3', FINE),
      bar('A7', '4:5=2! 3:4=1 3:5=2 3:6=3* 3:7=4! 2:5=2 2:4=1 3:7=4'),
      bar('A7', '4:5=1p! +1:6=2m! - - - - - . . 3:7=4! 3:7=4X 3:5=2 3:4=1 4:7=4 4:7=4X 4:4=1* -', FINE),
    ]),
    why: 'A bass solo that still keeps the blues going. Ghosts, octaves, tenths, a downhill walk, raked triplets over a low A, a quick trip through F sharp seven, and a turnaround. Each bar is something from earlier in this course.',
    listen: 'The form. With the band off, a listener should still know where bar five is.', slip: 'Hurrying from the sixteenths into the triplets in bar seven. Tap your foot through that join.' },
];
