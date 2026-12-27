// Advanced fingerstyle, for someone whose thumb already runs by itself. The order (closed thumb-fretted chords,
// anticipation, inversions, open strings against fretted ones, harmonics) draws on the Atkins and Travis lessons
// listed in docs/RESEARCH.md. The studies themselves are original, except for the Joplin.
import { makeScore } from '../music/score.js';
import { bar, two, swung } from './write.js';
import { SONGS } from './songs.js';

const g = (bars, rest) => makeScore({ inst: 'guitar', bars, ...rest });
const LINE = { alt: ['i', 'm'] };

const A1 = '6:5=T 4:7=3 6:5=T 4:7=3'; const D1 = '5:5=2 4:4=1 6:5=T 4:4=1'; const E1 = '5:7=2 4:6=1 6:7=T 4:6=1';
const AE = '5:0 6:0 5:0 6:0'; const DA = '4:0 5:0 4:0 5:0'; const EE = '6:0 4:0 6:0 4:0';
const CB = '5:3=3 4:2=2 5:3=3 4:2=2'; const GB = '6:3=3 4:0 5:2=2 4:0';

/** Harp harmonics over a barre: the thumb plays the harmonic, the ring finger the ordinary note between. */
const harp = (chord, f) => ({ chord, notes: [6, 3, 5, 2, 4, 1, 3, 1].map((s, i) => ({ t: i / 2, d: 0.5, s, f, ...(f ? { l: 1 } : {}), ...(i % 2 ? { r: 'a' } : { r: 'p', voice: 'p', tech: 'o' }) })) });

export const ADV_FINGERS = [
  { id: 'ag1', title: 'Get there early', bpm: 112, goal: 176, key: ['C', 'major'],
    score: g([
      two('C', '5:3=3 4:2=2 6:3=3 4:2=2', '1:0 - 2:1=1 2:3=4 - 2:1=1 - 3:1=1*'),
      two('E7', '6:0 4:2=2 6:0 4:2=2', '- 2:3=4 - 1:0 - 2:3=4 2:0 2:2=3*'),
      two('A7', '5:0 4:2=2 6:0 4:2=2', '- 3:0 - 1:0 - 2:2=3 - 1:3=4'),
      two('A7', '5:0 4:2=2 6:0 4:2=2', '- 2:2=3 1:0 1:3=4 - 2:2=3 - 1:2=3*'),
      two('D7', '4:0 3:2=2 5:0 3:2=2', '- 2:1=1 - 1:2=3 - 2:3=4 - 1:1=1'),
      two('G7', GB, '- 2:0 - 1:1=1 - 2:0 - 1:0'),
      two('C', '5:3=3 4:2=2 6:3=3 4:2=2', '- 2:1=1 - 1:0 1:3=4 2:1=1 - 2:3=4'),
      two('C G7', '5:3=3 4:2=2 6:3=3 4:0', '2:1=1 - - 3:0 - 2:0 - 1:0'),
    ]),
    why: 'The ragtime circle, C E7 A7 D7 G7, with the top voice landing on each new chord an eighth note before the thumb does. Your treble hand is in the next bar while the bass finishes this one.',
    listen: 'Beat one belongs to the thumb alone. The tune is already there, ringing.', slip: 'Letting the thumb jump early along with the melody. Loop two bars and count the bass out loud.' },
  { id: 'ag2', title: 'Shut the open strings', bpm: 104, goal: 168, key: ['A', 'mixolydian'],
    score: g([
      two('A7', A1, '1:5=1 2:5=1 - 2:7=4 1:5=1 2:7=4 - 2:8=4'),
      two('D9', D1, '2:7=4 3:5=3 - 2:5=3 1:5=3 2:5=3 - 3:5=3'),
      two('A7', A1, '- 2:8=4 1:5=1 2:7=4 - 2:5=1 3:6=2 -'),
      two('A', A1, '1:5=1 2:5=1 - 3:6=2 2:5=1 3:6=2 - 2:5=1'),
      two('D9', D1, '- 2:7=4 1:5=3 2:7=4 - 2:5=3 3:5=3 -'),
      two('A7', A1, '1:5=1 2:8=4 - 2:7=4 - 2:5=1 - 3:6=2'),
      two('E9', E1, '1:7=3 2:7=3 - 3:7=3 2:9=4 1:7=3 - 2:9=4'),
      two('A', A1, '1:5=1 2:5=1 - 3:6=2 2:5=1 1:5=1 - -'),
    ]),
    why: 'A blues with no open strings, so there is nowhere to hide a chord change. T is your left thumb, hooked over the neck on the sixth string. That frees the little finger for the tune, which is how Merle Travis held most of his chords. Palm-mute the bass.',
    listen: 'Every bass note is the same short thump, whichever finger is holding it.', slip: 'Gripping. If your thumb cramps, drop the neck lower and lighten the index finger.' },
  { id: 'ag3', title: 'Take the tune upstairs', bpm: 112, goal: 176, key: ['A', 'major'],
    score: g([
      two('A', AE, '1:9=1 +2:10=2 - - 1:7=1 +2:9=3 - 1:9=1 +2:10=2 - 1:10=1 +2:10=1'),
      two('D', DA, '- - - 1:9=1 +2:10=2 - 1:10=1 +2:10=1 - 1:7=1 +2:9=3'),
      two('E7', EE, '- - - 1:10=1 +2:12=3 - 1:7=1 +2:9=3 - 1:9=1 +2:10=2'),
      two('A', AE, '- - - 1:9=1 +2:10=2 - 1:7=1 +2:9=3 1:5=1 +2:7=3 1:9=1 +2:10=2'),
      two('D', DA, '1:14=1 +2:15=2 - - 1:10=1 +2:10=1 - 1:9=1 +2:10=2 - 1:12=1 +2:14=3'),
      two('A', AE, '- - - 1:9=1 +2:10=2 - 1:12=1 +2:14=3 - 1:10=1 +2:12=3'),
      two('E7', EE, '- - - 1:7=1 +2:9=3 1:5=1 +2:7=3 1:4=1 +2:5=2 - 1:5=1 +2:5=1'),
      two('A', AE, '- - - 1:9=1 +2:10=2 - 1:5=1 +2:5=1 - -'),
    ]),
    why: 'A tune in thirds from the fourth fret to the fifteenth, every other note pushed, over a bass that is all open strings. The left hand is free to travel, so the test is whether the thumb notices.',
    listen: 'The bass does not flinch on the jump to the fourteenth fret in bar five.', slip: 'Watching the neck and losing the thumb. Look at the target fret before the bar line, not after it.' },
  { id: 'ag4', title: 'Eighths over the thumb', bpm: 92, goal: 148, key: ['C', 'major'],
    score: g([
      two('C', CB, '2:1=1 2:3=4 1:0 1:1=1 1:3=4 1:1=1 1:0 2:3=4', LINE),
      two('G7', GB, '2:3=4 2:1=1 2:0 3:2=2 3:0 2:0 2:1=1 2:3=4', LINE),
      two('C', CB, '1:0 2:1=1 2:3=4 1:0 1:1=1 1:0 2:3=4 2:1=1', LINE),
      two('G7', GB, '2:0 3:0 2:0 2:1=1 2:3=4 1:1=1 1:0 2:3=4', LINE),
      two('F', '4:3=3 3:2=2 4:3=3 3:2=2', '1:1=1 1:0 2:3=4 2:1=1 2:3=4 1:0 1:1=1 1:3=4', LINE),
      two('C', CB, '1:0 1:3=4 1:1=1 1:0 2:3=4 2:1=1 2:0 2:1=1', LINE),
      two('G7', GB, '2:3=4 2:1=1 2:0 3:2=2 3:0 2:0 2:3=4 1:1=1', LINE),
      two('C', CB, '1:0 2:1=1 3:0 2:1=1 1:0 - - -', LINE),
    ]),
    why: 'No more hiding in syncopation. An unbroken eighth-note line on top, strictly alternating index and middle, against an unbroken bass. Every beat is a pinch and every "and" is a finger on its own.',
    listen: 'Two players. Mute one of them with the Parts switch and check that yours fits the gap.', slip: 'Accenting the pinches. The notes on the beat should be no louder than the ones between.' },
  { id: 'ag5', title: 'Three against four', bpm: 132, goal: 216, key: ['G', 'major'],
    score: g([
      bar('G', '6:3=3p! 3:0 2:0 4:0p! 3:0 2:0 5:2=2p! 2:0'),
      bar('C', '5:3=3p! 3:0 2:1=1 4:2=2p! 3:0 2:1=1 4:0p! 2:1=1'),
      bar('G', '5:2=2p! 3:0 2:3=4 4:0p! 3:0 2:3=4 4:2=3p! 2:3=4'),
      bar('D', '4:0p! 3:2=1 2:3=3 5:0p! 3:2=1 2:3=3 6:2=Tp! 2:3=3'),
      bar('Em', '6:0p! 3:0 2:0 4:2=2p! 3:0 2:0 5:2=1p! 2:0'),
      bar('C', '5:3=3p! 3:0 2:1=1 4:2=2p! 3:0 1:0 4:0p! 2:1=1'),
      bar('D', '4:0p! 3:2=1 2:3=3 5:0p! 3:2=1 1:2=2 6:2=Tp! 2:3=3'),
      bar('G', '6:3=3p! 3:0 2:0 4:0p! 3:0 1:3=4 6:3=3p! 2:0'),
    ]),
    why: 'The thumb leaves the beat. It plays on one, on the "and" of two and on four, while the fingers roll behind it in threes. The thumb has the tune.',
    listen: 'Only the thumb line, as a melody: three notes to the bar, the last one leaning into the next chord.', slip: 'Hearing it in three and losing the bar line. Keep the click on and tap your foot on all four.' },
  { id: 'ag6', title: 'Bass down, tune up', bpm: 76, goal: 122, key: ['C', 'major'],
    score: g([
      two('C G/B', '5:3=3 4:2=2 5:2=1 4:0', '2:1=1 3:0 - 3:0 2:3=4 3:0 - 3:0'),
      two('Am C/G', '5:0 4:2=2 6:3=3 4:2=2', '1:0 2:1=1 - 2:1=1 1:3=4 2:1=1 - 2:1=1'),
      two('F C/E', '4:3=1 4:3=1 6:0 3:9=2', '1:5=4 3:5=3 - 3:5=3 1:8=1 2:8=1 - 2:8=1'),
      two('D7 G7', '4:0 3:7=1 4:5=1 4:5=1', '1:8=2 2:7=1 - 2:7=1 1:7=3 2:6=2 - 2:6=2'),
      two('C', '6:8=1 4:10=4 5:10=3 4:10=4', '1:8=1 3:9=2 - 2:8=1 1:8=1 3:9=2 - 2:8=1'),
      two('Dm7 G7', '5:5=1 3:5=1 6:3=2 4:3=3', '1:5=1 2:6=2 - 2:6=2 2:3=1 3:4=4 - 3:4=4'),
    ]),
    why: 'Contrary motion. The bass walks C, B, A, G, F, E while the top voice climbs to the C at the eighth fret, one inversion every two beats. In bar three an open low E pays for the shift.',
    listen: 'Two scales moving apart. Sing either one while you play.', slip: 'Lifting the whole hand at each change. One finger usually stays down, so find out which.' },
  { id: 'ag7', title: 'The thumb goes walking', bpm: 84, goal: 138, key: ['G', 'major'],
    score: swung(g([
      two('G7 Am7 Bbdim7 G/B', '6:3=2 6:5=2 6:6=2 6:7=3', '. 4:3=3i +3:4=4m . 4:5=3i +3:5=4m . 4:5=1i +3:6=3m . 4:5=1i +3:7=4m'),
      two('C7 C#dim7', '6:8=2 5:7=1 6:9=2 5:10=4', '. 4:8=3i +3:9=4m . 4:8=3i +3:9=4m . 4:8=1i +3:9=3m . 4:8=1i +3:9=3m'),
      two('G/D E7', '5:5=2 5:6=4* 5:7=2 6:6=1*', '. 4:5=3i +3:4=1m . 4:5=3i +3:4=1m . 4:6=1i +3:7=3m . 4:6=1i +3:7=3m'),
      two('A7 D7', '6:5=2 5:4=1 5:5=2 6:2=1', '. 4:5=3i +3:6=4m . 4:5=3i +3:6=4m . 4:4=1i +3:5=3m . 4:4=3i +3:5=4m'),
    ])),
    why: 'A swing bass player and a rhythm guitarist in one pair of hands. The thumb walks a new note every beat and two fingers stab the third and seventh in between. Bar one harmonises the walk with a different chord on every beat.',
    listen: 'The stabs are short and late, on the back edge of the beat.', slip: 'Letting the bass go staccato too. It should be as long as you can hold it.' },
  { id: 'ag8', title: 'Cascade', bpm: 96, goal: 160, key: ['C', 'major'],
    score: g([
      bar('C', '6:8=2p 4:0i 5:7=1p 5:8=2i 3:0m 4:7=1p 2:0m 4:10=4p'),
      bar('C', '3:7=1i 1:0a 3:10=4i 2:8=2m 2:10=4i 1:7=1a 1:8=2m 1:10=4a'),
      bar('G7', '1:8=2m 1:7=1L 2:10=4m 2:8=2L 3:10=4i 1:0a 3:7=1i 4:10=4p'),
      bar('G7 C', '2:0m 4:7=1p 3:0i 5:8=2p 5:7=1L 4:0i 6:8=2p -'),
    ]),
    why: 'A C major scale that sounds like a harp. Consecutive notes sit on different strings wherever they can, open strings fill the gaps, and the whole two octaves stay in seventh position. Hold every finger down as long as possible.',
    listen: 'Notes overlapping. If you can hear where one stops, you let go too early.', slip: 'Arching too little, so a fingertip kills the open string next door.' },
  { id: 'ag9', title: 'Harp harmonics', bpm: 66, goal: 108, key: ['G', 'major'], score: g([harp('G', 0), harp('C', 5), harp('D', 7), harp('G', 0)]),
    why: 'The Chet Atkins and Lenny Breau trick. Lay a flat barre across all six strings. For each note marked "harm", touch the string twelve frets above the barre with your index fingertip and pluck it with the thumb behind. The ring finger plays an ordinary note in between.',
    listen: 'One rising ladder of notes. You should not be able to tell which ones are harmonics.', slip: 'Touching near the fret instead of right over it. A millimetre off and it goes dull.' },
  { id: 'ag10', title: 'The Entertainer', bpm: 104, goal: 160, key: ['C', 'major'], score: SONGS.find((s) => s.id === 'entertainer').guitar,
    why: 'The whole first strain of Scott Joplin’s 1902 rag, melody as he published it, over your own thumb. The tune dips onto the fourth string, so thumb and index keep trading places. In bar fourteen the bass slides down C, B flat, A, A flat, G under a held tune.',
    listen: 'Joplin marked it "Not fast". Ragtime is dignified. Swing comes from evenness, not speed.', slip: 'Dropping the bass when the melody reaches down for the low E. Loop bar two.' },
];
