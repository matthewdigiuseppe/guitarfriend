// Advanced flatpicking: complete fiddle tunes at jam speed, and what a player needs to leave first position.
// The tunes are traditional and live in songs.js. The studies are original.
import { makeScore } from '../music/score.js';
import { bar } from './write.js';
import { SONGS } from './songs.js';

const f = (bars, rest) => makeScore({ hand: 'pick', bars, ...rest });
const whole = (id) => SONGS.find((s) => s.id === id).pick;
const three = (chord, text) => { const b = bar(chord, text); return { ...b, notes: b.notes.map((n) => ([0, 1.5, 3].includes(n.t) ? { ...n, acc: true } : n)) }; };

export const ADV_FLAT = [
  { id: 'af1', title: 'Soldier’s Joy', bpm: 140, goal: 220, key: ['D', 'major'], score: whole('soldiers-joy'),
    why: 'Both halves, sixteen bars, no simplifying. The first half is a string-crossing drill in disguise. The second half climbs to the fifth fret and comes straight back down.',
    listen: 'Every beat is a down-stroke, including the quarter notes. The hand keeps swinging through them.', slip: 'Letting an up-stroke start a bar after the long notes. One wrong turn there and the whole phrase is backwards.' },
  { id: 'af2', title: 'Open strings up the neck', bpm: 104, goal: 180, key: ['G', 'major'],
    score: f([
      bar('G', '1:10=4 1:8=2 1:7=1 2:10=4 2:8=2 2:7=1 1:0 3:7=3'),
      bar('C', '3:5=1 2:0 4:7=3 3:0 5:9=3 5:7=1 4:0 6:8=2'),
      bar('G', '6:7=1 4:0 5:7=1 5:9=3 3:0 4:7=3 2:0 3:5=1'),
      bar('D7 G', '3:7=3 1:0 2:7=1 2:8=2 1:7=1 1:10=4 2:8=2 -'),
    ]),
    why: 'Two octaves of G major from the tenth fret, with an open string wherever the hand has to move. Bluegrass players call these floaties. The open string buys you a free shift, and the notes run together like a mandolin.',
    listen: 'You cannot hear the shifts, because an open string is ringing over each one.', slip: 'Lifting the last fretted note early. Let it overlap the open string.' },
  { id: 'af3', title: 'Down, down, up', bpm: 116, goal: 192, key: ['G', 'major'],
    score: f([
      three('G', '4:0d 3:0d 2:3=4u 5:2=1d 3:0d 2:3=4u 4:0d 2:3=4u'),
      three('C', '4:2=2d 3:0d 2:1=1u 4:0d 3:0d 2:1=1u 4:2=2d 2:1=1u'),
      three('G', '3:0d 2:0d 1:3=4u 3:0d 2:0d 1:3=4u 3:2=1d 1:3=4u'),
      three('Em', '4:2=2d 3:0d 2:0u 4:2=2d 3:0d 2:0u 4:4=4d 3:0u'),
      three('C', '3:0d 2:1=1d 1:0u 3:0d 2:1=1d 1:0u 4:2=2d 1:0u'),
      three('D', '3:2=1d 2:3=3d 1:2=2u 3:2=1d 2:3=3d 1:2=2u 4:0d 1:2=2u'),
      three('G', '4:0d 3:0d 2:0u 5:2=1d 4:0d 3:0u 5:0d 3:0u'),
      three('G', '6:3=3d 4:0d 3:0u 2:0d 1:3=4u - - -'),
    ]),
    why: 'George Shuffler’s crosspicking roll. Two downs and an up across three strings, so the pick falls through the group instead of hopping. The bottom note of each group carries a tune.',
    listen: 'The accents make a slow three over the four in your foot.', slip: 'Playing the second down as a separate stroke. It is one fall through two strings.' },
  { id: 'af4', title: 'Red Haired Boy', bpm: 136, goal: 216, key: ['A', 'mixolydian'], score: whole('red-haired-boy'),
    why: 'A jam standard, both halves. The key is A but the seventh note is G natural, with a plain G chord dropped into the middle. Played in open A here. Most people play it out of G shapes with a capo at two, so learn both.',
    listen: 'Bar four of each half is a G chord. Let the line say so.', slip: 'Playing G sharp on autopilot.' },
  { id: 'af5', title: 'First fret to twelfth', bpm: 100, goal: 172, key: ['G', 'major'],
    score: f([
      bar('G', '6:3=2 5:0 5:2=1 5:3=2 4:0 4:2=1 4:4=3 3:0'),
      bar('G', '3:2=1 3:4=3 3:5=1 3:7=3 2:5=1 2:7=3 2:8=4 1:5=1'),
      bar('C', '1:7=1 1:8=2 1:10=4 1:12=4/ 1:10=2 2:12=4 2:10=2 2:8=1'),
      bar('D7', '3:11=4 3:9=2 4:12=4 4:10=2 4:9=1 5:12=4 5:10=2 5:9=1'),
      bar('C', '6:12=4 6:10=2 6:8=2\\ 6:7=1 6:5=3 6:3=1 5:5=3 5:3=1'),
      bar('G', '5:2=1 5:0 6:3=2 - - - - -'),
    ]),
    why: 'One unbroken scale line from the low G to the E at the twelfth fret and all the way home. Three octaves near enough, four positions, one slide up and one down.',
    listen: 'The tone stays the same when the position changes. Up the neck, pick nearer the bridge.', slip: 'Arriving at the twelfth fret with a tight hand. Aim the arm, not the finger.' },
  { id: 'af6', title: 'Devil’s Dream', bpm: 144, goal: 232, key: ['G', 'major'], score: whole('devils-dream'),
    why: 'Relentless. A string crossing on almost every stroke, and the only long notes come at the end of each half. Bars three and four go across three strings, so check those first.',
    listen: 'Even. This one is a sewing machine, and accents only get in the way.', slip: 'Tension in the forearm by bar ten. If it burns, stop, shake it out and drop ten beats a minute.' },
  { id: 'af7', title: 'Fisher’s Hornpipe', bpm: 128, goal: 208, key: ['D', 'major'], score: whole('fishers'),
    why: 'Octave leaps, triplets leading into the repeats and a turn in sixteenths at the end of the first half.',
    listen: 'The triplets sit inside one beat, and the next bar is not late.', slip: 'Slowing for the turn in bar eight. Loop it, then loop bars seven to nine.' },
  { id: 'af8', title: 'Billy in the Lowground', bpm: 144, goal: 224, key: ['C', 'major'], score: whole('billy'),
    why: 'From the lowest G on the guitar to the B at the seventh fret. The second half pushes against the beat: short, long, short, long. The pick has to keep swinging through it.',
    listen: 'The first long note of the second half is an up-stroke and the next one is a down. They should sound the same.', slip: 'Flipping the pick so that every long note is a down.' },
  { id: 'af9', title: 'Take a break', bpm: 124, goal: 208, key: ['G', 'country'],
    score: f([
      bar('G', '4:0 4:2=1H 4:4=3* 3:0 2:0 3:0 3:2=1 3:3=2'),
      bar('G', '2:0 2:3=4 1:0 1:3=4 1:0 2:3=4 2:0 3:0'),
      bar('C', '2:1=1! 3:0 1:0 2:1=1! 3:0 1:0 2:1=1! 2:3=4'),
      bar('C', '1:0 1:1=1* 1:0 2:3=4 2:1=1 2:0 3:2=2 3:0'),
      bar('G', '1:3=1 1:5=3H 1:7=3/ 1:5=1 2:8=4 2:7=3* 1:0 3:7=3'),
      bar('D7', '3:5=1 2:0 4:7=3 3:0 4:4=3 3:2=1 4:0 4:1=1*'),
      bar('G', '4:2=2 2:0 3:0 4:0 4:2=2 4:0 5:2=1 5:0'),
      bar('G', '6:3=3 5:0 5:1=1 5:2=2H 4:0 4:2=2H 3:0 -'),
    ]),
    why: 'An eight-bar bluegrass break that uses the lot: hammers, a crosspicked bar, a slide to the seventh fret, open strings to get back down, and the G run to sign off.',
    listen: 'Bar three changes the feel without changing the speed.', slip: 'Treating it as fixed. Once it is up to tempo, keep bars one and eight and make up the middle.' },
];
