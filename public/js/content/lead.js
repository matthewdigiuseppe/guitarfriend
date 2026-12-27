// Country lead course, all in G except the steel bend. The phrases are original. Sources in docs/RESEARCH.md.
import { makeScore } from '../music/score.js';

const n = (t, s, f, l, d = 0.5, extra = {}) => ({ t, s, f, d, ...(f ? { l } : {}), ...extra });
const x = (bars, rest) => makeScore({ hand: 'pick', bars, ...rest });
const run = (list, t0 = 0) => list.map(([s, f, l, extra], i) => n(t0 + i / 2, s, f, l, 0.5, extra));
const H = { tech: 'h' }; const P = { tech: 'p' }; const UP = { tech: '/' }; const DN = { tech: '\\' };
const bend = (by) => ({ tech: 'b', by });
const sixth = (t, low, high, d = 1) => [n(t, 3, low, 2, d), n(t, 1, high, high === low ? 3 : 1, d)];
/** Middle and ring fingers together on the open third string and the second. */
const pluck = (t, f) => [n(t, 3, 0, 0, 1, { r: 'm' }), n(t, 2, f, 1, 1, { r: 'a' })];
const steel = (t, fret) => [n(t, 3, fret, 2, 4, bend(2)), n(t + 1, 2, fret + 1, 3, 3), n(t + 2, 1, fret + 1, 4, 2)];

// G major pentatonic in second position, from the fourth string up.
const BOX = [[4, 2, 1], [4, 5, 4], [3, 2, 1], [3, 4, 3], [2, 3, 2], [2, 5, 4], [1, 3, 2], [1, 5, 4]];
const down = [...BOX].reverse();

export const LEAD_COURSE = [
  { id: 'l1', title: 'Five notes that sound country', bpm: 60, goal: 104, key: ['G', 'major pentatonic'],
    score: x([{ chord: 'G', notes: run(BOX) }, { chord: 'G', notes: [...run(down.slice(0, 6)), n(3, 4, 5, 4, 1)] }]),
    why: 'G major pentatonic: G, A, B, D, E. The usual first scale for country lead. If you know the E minor pentatonic box, these are the same notes with a different home.',
    listen: 'It wants to rest on G, the last note.', slip: 'Letting notes run into each other. Lift each finger as the next one lands.' },
  { id: 'l2', title: 'Land on the chord', bpm: 60, goal: 100, key: ['G', 'major'],
    score: x([
      { chord: 'G', notes: [n(0, 3, 4, 3, 1), ...run([[2, 3, 2], [2, 5, 4], [2, 3, 2], [3, 4, 3], [3, 2, 1], [3, 4, 3]], 1)] },
      { chord: 'C', notes: [n(0, 3, 5, 4, 1), n(1, 2, 5, 4), n(1.5, 1, 3, 1), n(2, 2, 5, 4, 1), n(3, 3, 5, 4), n(3.5, 3, 4, 3)] },
      { chord: 'D', notes: [n(0, 3, 2, 1, 1), n(1, 2, 3, 2), n(1.5, 1, 2, 1), n(2, 2, 3, 2, 1), n(3, 3, 2, 1), n(3.5, 4, 4, 3)] },
      { chord: 'G', notes: [n(0, 4, 5, 4, 2)] },
    ]),
    why: 'The first note of every bar belongs to the chord underneath: B over G, C over C, A over D, then home to G. Do this and a solo follows the song instead of floating over it.',
    listen: 'You can hear the chords change with the band switched off.', slip: 'Aiming for the first note of the bar only when you get there. Think one beat ahead.' },
  { id: 'l3', title: 'Slide into it', bpm: 58, goal: 100, key: ['G', 'major pentatonic'],
    score: x([
      { chord: 'G', notes: [n(0, 3, 2, 2), n(0.5, 3, 4, 2, 0.5, UP), n(1, 2, 3, 1, 1), n(2, 2, 3, 2), n(2.5, 2, 5, 2, 0.5, UP), n(3, 1, 3, 1, 1)] },
      { chord: 'G', notes: [n(0, 1, 5, 3), n(0.5, 1, 7, 3, 0.5, UP), n(1, 1, 5, 3, 1, DN), n(2, 1, 3, 1), n(2.5, 2, 5, 3), n(3, 2, 3, 1, 1)] },
    ]),
    why: 'A slide moves the note and your hand at the same time. That is how players get from one part of the neck to the next without a jump.',
    listen: 'You hear the note arrive. You do not hear every fret on the way.', slip: 'Easing off the pressure, so the note dies before it gets there.' },
  { id: 'l4', title: 'Hammers and pulls', bpm: 58, goal: 104, key: ['G', 'major pentatonic'],
    score: x([
      { chord: 'G', notes: [...run([[3, 2, 1], [3, 4, 3, H], [2, 3, 2], [2, 5, 4, H], [1, 3, 2], [1, 5, 4, H]]), n(3, 1, 3, 2, 1)] },
      { chord: 'G', notes: [...run([[1, 5, 4], [1, 3, 2, P], [2, 5, 4], [2, 3, 2, P], [3, 4, 3], [3, 2, 1, P]]), n(3, 4, 5, 4, 1)] },
    ]),
    why: 'One stroke, two notes. Slurs make a line smooth and picked notes make it snap. Country lead mixes the two on purpose.',
    listen: 'Even time. Slurs like to rush.', slip: 'Hammering with a flat finger. Come down on the tip.' },
  { id: 'l5', title: 'The bluesy note', bpm: 58, goal: 100, key: ['G', 'country'],
    score: x([
      { chord: 'G', notes: [n(0, 3, 2, 1), n(0.5, 3, 3, 2, 0.5), n(1, 3, 4, 3, 1, H), n(2, 2, 3, 2), n(2.5, 3, 4, 3), n(3, 4, 5, 4, 1)] },
      { chord: 'G', notes: [n(0, 2, 5, 4), n(0.5, 2, 3, 2), n(1, 3, 3, 2), n(1.5, 3, 4, 3, 0.5, H), n(2, 3, 2, 1), n(2.5, 4, 5, 4), n(3, 4, 5, 4, 1)] },
    ]),
    why: 'Add one note: B flat, squeezed in just below B. Major and minor rubbing together is where the twang comes from.',
    listen: 'B flat is always on its way to B.', slip: 'Sitting on the B flat. Touch it and go.' },
  { id: 'l6', title: 'Bend it in tune', bpm: 56, goal: 84, key: ['G', 'major pentatonic'],
    score: x([
      { chord: 'G', notes: [n(0, 1, 7, 1, 2), n(2, 2, 10, 3, 2, bend(2))] },
      { chord: 'G', notes: [n(0, 2, 10, 3, 1, bend(2)), n(1, 1, 7, 1, 1), n(2, 2, 8, 1, 2)] },
    ]),
    why: 'Play the target first: seventh fret, first string. Then push the second string up until it sounds the same. "Bend 2" means it should sound two frets higher.',
    listen: 'The bent note and the target are the same pitch. Close is not good enough.', slip: 'Bending with one finger. Put the ring finger on the note and the middle finger behind it to help push.' },
  { id: 'l7', title: 'Cry like a steel guitar', bpm: 56, goal: 84, key: ['D', 'major'],
    score: x([{ chord: 'D', notes: steel(0, 9) }, { chord: 'A', notes: steel(0, 4) }]),
    why: 'Bend the third string and hold it there while two more notes ring on top. Pedal steel players do this with a foot. The same shape gives you D at the ninth fret and A at the fourth.',
    listen: 'The top two notes stay perfectly still while the bend holds.', slip: 'Letting the bend sag when you pick the next string.' },
  { id: 'l8', title: 'Pick and fingers', bpm: 60, goal: 104, key: ['G', 'major'],
    score: x([
      { chord: 'G', notes: [n(0, 6, 3, 3, 1), ...pluck(1, 0), n(2, 4, 0, 0, 1), ...pluck(3, 0)] },
      { chord: 'C', notes: [n(0, 5, 3, 3, 1), ...pluck(1, 1), n(2, 4, 2, 2, 1), ...pluck(3, 1)] },
    ], { hand: 'hybrid' }),
    why: 'Hold the pick between thumb and index as usual, and pluck the two thinner strings with your middle and ring fingers. This is called hybrid picking.',
    listen: 'The two plucked strings speak at exactly the same moment.', slip: 'Putting the pick down. Both jobs happen at once.' },
  { id: 'l9', title: 'Sixths', bpm: 60, goal: 100, key: ['G', 'major'],
    score: x([
      { chord: 'G', notes: [...sixth(0, 4, 3), ...sixth(1, 5, 5), ...sixth(2, 7, 7, 2)] },
      { chord: 'G', notes: [...sixth(0, 7, 7), ...sixth(1, 5, 5), ...sixth(2, 4, 3, 2)] },
    ], { hand: 'hybrid' }),
    why: 'Two notes a sixth apart, skipping the string between. Two shapes, sliding along the scale, and you have the end of a hundred country songs.',
    listen: 'The second string stays silent. Lean a finger on it.', slip: 'Strumming across the gap. Pick the third string and pluck the first.' },
  { id: 'l10', title: 'Cluck', bpm: 56, goal: 100, key: ['G', 'major pentatonic'],
    score: x([
      { chord: 'G', notes: [[2, 3, 2], [2, 5, 4], [2, 3, 2], [3, 4, 3]].flatMap(([s, f, l], b) => [n(b, s, f, l, 0.5, { tech: 'x', r: 'd' }), n(b + 0.5, s, f, l, 0.5, { r: 'm' })]) },
      { chord: 'G', notes: [[3, 4, 3], [3, 2, 1]].flatMap(([s, f, l], b) => [n(b, s, f, l, 0.5, { tech: 'x', r: 'd' }), n(b + 0.5, s, f, l, 0.5, { r: 'm' })]).concat([n(2, 4, 5, 4, 2, { r: 'd' })]) },
    ], { hand: 'hybrid' }),
    why: 'Chicken picking. Hit the string with the pick while your left finger only touches it, then press and snap the same note with your middle finger. Click, note. Click, note.',
    listen: 'The click has no pitch and the note has plenty.', slip: 'Plucking gently. Pull the string and let it slap back.' },
  { id: 'l11', title: 'An eight-bar solo', bpm: 56, goal: 96, key: ['G', 'country'],
    score: x([
      { chord: 'G', notes: [n(0, 3, 2, 2), n(0.5, 3, 4, 2, 0.5, UP), n(1, 2, 3, 1, 1), n(2, 2, 5, 3), n(2.5, 2, 3, 1), n(3, 3, 4, 2, 1)] },
      { chord: 'C', notes: [n(0, 3, 5, 3, 1), n(1, 2, 5, 4), n(1.5, 1, 3, 1), n(2, 2, 5, 4, 1), n(3, 1, 3, 1, 1)] },
      { chord: 'G', notes: [n(0, 1, 3, 1), n(0.5, 1, 5, 3, 0.5, H), n(1, 1, 3, 1, 0.5, P), n(1.5, 2, 5, 3), n(2, 2, 3, 1), n(2.5, 3, 3, 1), n(3, 3, 4, 2, 1, H)] },
      { chord: 'D', notes: [n(0, 3, 2, 1, 1), n(1, 2, 3, 3), n(1.5, 1, 2, 2), n(2, 1, 5, 4, 2)] },
      { chord: 'G', notes: [...sixth(0, 4, 3), ...sixth(1, 5, 5).map((q) => ({ ...q, pass: true })), ...sixth(2, 7, 7, 2)] },
      { chord: 'C', notes: steel(0, 7) },
      { chord: 'D', notes: steel(0, 9) },
      { chord: 'G', notes: [n(0, 1, 10, 4), n(0.5, 1, 7, 1, 0.5, P), n(1, 2, 10, 4), n(1.5, 2, 8, 2, 0.5, P), n(2, 3, 9, 3), n(2.5, 3, 7, 1, 0.5, P), n(3, 2, 8, 2, 1)] },
    ], { hand: 'hybrid' }),
    why: 'Everything in the course, once each: slide, chord tones, pull-offs, the bluesy note, sixths, two steel bends, and a run home to G. Learn it two bars at a time, then change something.',
    listen: 'Each bar starts on a note from its chord. The slide counts as the note it lands on.', slip: 'Playing it like an exercise. Leave more space than feels comfortable.' },
];
