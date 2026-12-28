// Drum beats, written as patterns: sixteen steps to a bar, or thirty-two for a pattern two bars long.
//   X loud   x normal   o ghost   . nothing   2 two even hits inside the step   3 three hits spread over this step and the next
// Each beat has versions: m the main one, h for a hook, f with a fill at the end, i an intro without the snare, d the
// drop, where the drums stop and leave one hit on beat one. A piece names one letter per bar in its plan.
// swing: where the second of two sixteenths lands, 0.5 being even. push: seconds early (-) or late (+) for one drum.

export const GROOVES = {
  boombap: { name: 'Boom bap', swing: 0.58, say: 'Kick and snare up front, hats that lean.',
    m: { boom: 'X.....x...X.....X.....x..xX.....', snare: '....X.......X...', hat: 'x.xox.x.x.xox.xo' },
    h: { boom: 'X.....x...X.....X.....x..xX.....', snare: '....X.......X..o', hat: 'x.xox...x.xox.xo', open: '......x.........' },
    f: { boom: 'X.....x...X..x..', snare: '....X..o.o..X.xX', hat: 'x.xox.x.x.x.....' },
    i: { boom: 'X...............', hat: 'x.xox.x.x.xox.xo' } },
  breaks: { name: 'Breakbeat', swing: 0.54, say: 'A funk drummer, looped.',
    m: { boom: 'X.x.......x..x..', snare: '....X..o.o..X..o', hat: 'x.x.x.x.x.x.x.x.' },
    h: { boom: 'X.x.......x..x..X.x...x...x..x..', snare: '....X..o.o..X..o', hat: 'x.x.x.x...x.x.x.', open: '........x.......' },
    f: { boom: 'X.x.......x.....', snare: '....X..o.oX.XoXX', hat: 'x.x.x.x.x.......' },
    i: { boom: 'X.x.............', hat: 'x.x.x.x.x.x.x.x.' } },
  party: { name: 'Block party', swing: 0.5, say: 'Four to the floor with claps, the way it was in 1979.',
    m: { boom: 'X...x...X...x...', clap: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.', open: '..x...x...x...x.' },
    h: { boom: 'X...x...X...x...', clap: '....X.......X..x', hat: 'xoxoxoxoxoxoxoxo', open: '..x...x...x...x.', cow: 'x..x..x...x.x...' },
    f: { boom: 'X...x...X...x...', clap: '....X.......X...', snare: '..........x.xxXX', hat: 'x.o.x.o.x.......' },
    i: { boom: 'X...x...X...x...', hat: 'x.o.x.o.x.o.x.o.' } },
  gfunk: { name: 'G-funk', swing: 0.54, say: 'Slow, wide and rolling, for driving with the windows down.',
    m: { boom: 'X..x....x.X.....X..x....x.X..x..', snare: '....X.......X...', clap: '....x.......x...', hat: 'x.xox.xox.xox.xo' },
    h: { boom: 'X..x....x.X.....X..x....x.X..x..', snare: '....X.......X...', clap: '....x.......x...', hat: 'x.xox.xox.xox.xo', shake: 'oxoxoxoxoxoxoxox', open: '..............x.' },
    f: { boom: 'X..x....x.X.....', snare: '....X.......X.xx', clap: '....x.......x...', hat: 'x.xox.xox.xo....' },
    i: { boom: 'X...............', hat: 'x.xox.xox.xox.xo', shake: 'oxoxoxoxoxoxoxox' } },
  trap: { name: 'Trap', swing: 0.5, say: 'One big clap on beat three and hats that stutter.',
    m: { boom: 'X.............X...X.......x.....', clap: '........X.......', hat: 'x.x.x.x.x.x.x.x.x.x.x.3.x.x.x222' },
    h: { boom: 'X.............X...X.......x.....', clap: '........X.......', hat: 'x.x.3.x.x.x.x222x.x.x.3.x.3.x222', open: '................x...............' },
    f: { boom: 'X.....x.........', clap: '........X.......', snare: '..........x.x222', hat: 'x.x.x.x.x.......' },
    i: { hat: 'x.x.x.x.x.x.x.x.x.x.x.3.x.x.x222' } },
  electro: { name: 'Electro', swing: 0.5, say: 'A drum machine with a cowbell, for robots.',
    m: { boom: 'X.....x...X.....X..x..x...X.....', clap: '....X.......X...', hat: 'xoxoxoxoxoxoxoxo' },
    h: { boom: 'X.....x...X.....X..x..x...X.....', clap: '....X.......X...', hat: 'xoxoxoxoxoxoxoxo', cow: 'x.x..x.xx.x..x..' },
    f: { boom: 'X.....x...X.....', clap: '....X.....x.XxXx', hat: 'xoxoxoxoxoxoxoxo' },
    i: { hat: 'xoxoxoxoxoxoxoxo', cow: 'x.x..x.xx.x..x..' } },
  lazy: { name: 'Lazy', swing: 0.6, say: 'Nothing quite lines up, on purpose.', push: { boom: 0.012, snare: -0.016, hat: 0.006 },
    m: { boom: 'X......x.x......X.....x..x.x....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    h: { boom: 'X......x.x......X.....x..x.x....', snare: '....X.......X..o', hat: 'x.x.x.x.x.x.x...', open: '..............x.', shake: 'o.x.o.x.o.x.o.x.' },
    f: { boom: 'X......x.x......', snare: '....X..o..o.X.oX', hat: 'x.x.x.x.x.x.....' },
    i: { hat: 'x.x.x.x.x.x.x.x.' } },
};

const LOUD = { X: 1, x: 0.72, o: 0.3, 2: 0.6, 3: 0.6 };
/** How loud each drum sits in the mix. */
const LEVEL = { boom: 0.95, snare: 0.62, clap: 0.5, hat: 0.3, open: 0.26, cow: 0.2, shake: 0.16 };

/** One letter per bar. A piece without a plan gets the main beat, with a fill at the end of every eight bars, or of its last. */
export const planFor = (bars, plan = '') => Array.from({ length: bars }, (_, i) => plan[i] ?? (bars >= 4 && (i % 8 === 7 || i === bars - 1) ? 'f' : 'm')).join('');

/**
 * Every hit in a piece: [{ at, kind, gain, push }]. at is in beats from the start and already swung.
 * shuffle: the piece itself is played with long and short eighth notes, so the drums have to lope along.
 */
export function drumHits(id, { bars, beats = 4, plan = '', shuffle = false }) {
  const g = GROOVES[id]; if (!g) return null;
  const hits = []; const steps = beats * 4;
  const place = (step) => { // step may be a fraction
    const beat = Math.floor(step / 4 + 1e-9); const x = step / 4 - beat;
    if (shuffle) return beat + (x <= 0.5 ? x * 4 / 3 : 2 / 3 + (x - 0.5) * 2 / 3);
    return swingAt(beat + x, g.swing);
  };
  [...planFor(bars, plan)].forEach((letter, bar) => {
    const at0 = bar * beats;
    const add = (kind, step, loud) => hits.push({ at: at0 + place(step), kind, gain: Math.round(LEVEL[kind] * loud * 1000) / 1000, push: g.push?.[kind] ?? 0 });
    if (letter === 'd') { add('boom', 0, 1); return; }
    for (const [kind, pattern] of Object.entries(g[letter] ?? g.m)) {
      const from = (bar * 16) % pattern.length;
      for (let i = 0; i < Math.min(16, steps); i++) {
        const c = pattern[from + i]; if (c === '.') continue;
        if (c === '2') { add(kind, i, LOUD[2]); add(kind, i + 0.5, LOUD[2] * 0.8); } else if (c === '3') for (const k of [0, 2 / 3, 4 / 3]) add(kind, i + k, LOUD[3]); else add(kind, i, LOUD[c]);
      }
    }
  });
  return hits.sort((a, b) => a.at - b.at);
}

/** Where a beat position lands once the sixteenths swing. Only the second of each pair moves. */
export function swingAt(at, swing = 0.5) {
  const half = Math.floor(at * 2 + 1e-9) / 2; const x = (at - half) * 2; // 0 to 1 inside this eighth note
  return half + (Math.abs(x - 0.5) < 1e-6 ? swing : x < 0.5 ? x * 2 * swing : swing + (x - 0.5) * 2 * (1 - swing)) / 2;
}
