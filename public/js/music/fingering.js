// Fingering engine. Finds the least-effort path through every way the left hand could play a passage
// (dynamic programming over hand shapes, after Sayegh 1989), then assigns picking fingers by rule.
// Nothing here is guessed by a language model: every suggestion can be traced to a cost below.
import { parseChord } from './theory.js';
import { chordShape } from './shapes.js';
import { barNo, isSlur } from './score.js';

const FINGER_COST = [0, 0, 0.1, 0.25, 0.7]; // index is free, little finger is not

/** All sensible ways to finger a set of fretted notes. Returns [{ fingers: Map(string -> finger), pos, cost, barre }]. */
export function handShapes(notes, inst = 'guitar') {
  const fretted = notes.filter((n) => n.f > 0).sort((a, b) => a.f - b.f || b.s - a.s);
  if (!fretted.length) return [];
  const openStrings = new Set(notes.filter((n) => n.f === 0).map((n) => n.s));
  const out = [];
  const walk = (i, used) => {
    if (i === fretted.length) {
      const shape = score(fretted, used, inst);
      if (shape) out.push(shape);
      return;
    }
    const n = fretted[i];
    const prev = i ? fretted[i - 1] : null;
    const prevFinger = i ? used[i - 1] : 0;
    for (let g = 1; g <= 4; g++) {
      if (prev) {
        if (n.f > prev.f && g <= prevFinger) continue;
        if (n.f === prev.f && g < prevFinger) continue;
        if (n.f === prev.f && g === prevFinger) {
          // a barre: nothing underneath may need to ring open, or be held at a lower fret
          const lo = Math.min(n.s, ...fretted.slice(0, i).filter((_, k) => used[k] === g).map((x) => x.s));
          const hi = Math.max(n.s, ...fretted.slice(0, i).filter((_, k) => used[k] === g).map((x) => x.s));
          if ([...openStrings].some((s) => s > lo && s < hi)) continue;
          if (fretted.slice(0, i).some((x) => x.f < n.f && x.s > lo && x.s < hi)) continue;
          if (g === 2 || g === 4) continue;
        }
      }
      walk(i + 1, [...used, g]);
    }
  };
  walk(0, []);
  return out.sort((a, b) => a.cost - b.cost);
}

function score(notes, fingers, inst) {
  let cost = 0;
  const byFinger = new Map();
  notes.forEach((n, i) => {
    const g = fingers[i];
    if (!byFinger.has(g)) byFinger.set(g, []);
    byFinger.get(g).push(n);
  });
  let barre = 0;
  for (const [g, ns] of byFinger) {
    cost += FINGER_COST[g];
    if (ns.length > 1) {
      if (new Set(ns.map((n) => n.f)).size > 1) return null;
      cost += (g === 1 ? 1.6 : 2.2) + ns.length * 0.2;
      barre = ns[0].f;
    }
  }
  const used = [...byFinger.keys()].sort((a, b) => a - b);
  for (let i = 1; i < used.length; i++) {
    const a = byFinger.get(used[i - 1])[0];
    const b = byFinger.get(used[i])[0];
    const gap = b.f - a.f - (used[i] - used[i - 1]);
    // Bass frets are wider, and so are frets near the nut.
    const wide = (inst === 'bass' ? 1.5 : 1) * (Math.min(a.f, b.f) <= 3 ? 1.15 : 1);
    if (gap > 0) cost += [0, 1.8, 6, 18][Math.min(gap, 3)] * wide;
    else cost += -gap * 0.35;
    if (gap > 2) return null;
  }
  // Hand position is read from the lowest finger in use. Reaching "behind" the nut is penalised, not hidden.
  const raw = Math.min(...byFinger.get(used[0]).map((n) => n.f)) - (used[0] - 1);
  if (raw < 1) cost += (1 - raw) * 0.8;
  const pos = Math.max(1, raw);
  return { fingers: new Map(notes.map((n, i) => [n.s, { g: fingers[i], f: n.f }])), pos, cost, barre };
}

function writtenShape(notes) {
  const fingers = notes.filter((n) => n.l !== 'T');
  const low = fingers.length ? Math.min(...fingers.map((n) => n.f - (n.l - 1))) : notes[0].f;
  const reach = fingers.length ? Math.max(...fingers.map((n) => n.f)) - Math.min(...fingers.map((n) => n.f)) : 0;
  const barre = notes.find((n) => notes.some((m) => m !== n && m.l === n.l && m.f === n.f));
  return { fingers: new Map(notes.map((n) => [n.s, { g: n.l, f: n.f }])), pos: Math.max(1, low), cost: Math.max(0, reach - 2) * 1.8 + (barre ? 1.6 : 0), barre: barre?.f ?? 0 };
}

/** Effort of moving the hand from one shape to the next. */
export function moveCost(a, b, throughOpen = false) {
  if (!a) return 0;
  let cost = Math.abs(a.pos - b.pos) * (throughOpen ? 0.6 : 1.1);
  const where = new Map([...a.fingers].map(([s, x]) => [x.g, { s, f: x.f }]));
  for (const [s, x] of b.fingers) {
    const from = where.get(x.g);
    if (!from) continue;
    if (from.s === s && from.f === x.f) cost -= 0.8; // anchor: the finger never leaves
    else cost += 0.5 + 0.35 * Math.abs(from.f - x.f) + 0.15 * Math.abs(from.s - s);
  }
  return Math.max(0, cost);
}

/** Group a score into the hand shapes that can be held, splitting only when a string needs two frets or the hand runs out. */
export function frames(score) {
  const out = [];
  let cur = null;
  const flush = () => { if (cur?.notes.size) out.push(cur); cur = null; };
  score.bars.forEach((bar, bi) => {
    const names = (bar.chord ?? '').split(' ').filter(Boolean);
    const times = [...new Set(bar.notes.map((n) => n.t))].sort((a, b) => a - b);
    for (const t of times) {
      const hint = names[Math.min(names.length - 1, Math.floor((t / score.beats) * names.length))] ?? null;
      const group = bar.notes.filter((n) => n.t === t);
      const merged = cur && cur.hint === hint ? new Map(cur.notes) : null;
      let ok = Boolean(merged);
      if (merged) for (const n of group) {
        if (merged.has(n.s) && merged.get(n.s).f !== n.f) ok = false;
        merged.set(n.s, n);
      }
      if (ok) {
        const best = handShapes([...merged.values()], score.inst)[0];
        const fretted = [...merged.values()].some((n) => n.f > 0);
        if (fretted && (!best || best.cost > 7)) ok = false;
      }
      if (ok) { cur.notes = merged; cur.refs.push(...group); }
      else {
        flush();
        cur = { bar: bi, t, hint, shape: bar.shape ?? null, notes: new Map(group.map((n) => [n.s, n])), refs: [...group] };
      }
    }
  });
  flush();
  return out;
}

/**
 * Suggest a left-hand finger for every fretted note and report where the hand works hardest.
 * Mutates nothing: returns { fingers: Map(note -> finger), frames, effort, hardest, impossible }.
 */
export function fingerScore(score) {
  const fs = frames(score).map((fr) => {
    const notes = [...fr.notes.values()];
    // Where the arrangement spells out every finger, thumb included, that is the shape.
    const written = notes.filter((n) => n.f > 0);
    let shapes = written.length && written.every((n) => n.l) ? [writtenShape(written)] : handShapes(notes, score.inst).slice(0, 24);
    // Someone picking a line is not holding the chord, so its fingering is no guide.
    const holds = score.hand !== 'pick' && score.hand !== 'hybrid';
    const hint = holds && fr.hint && score.inst === 'guitar' && parseChord(fr.hint) ? fr.shape ?? chordShape(fr.hint) : null;
    if (hint?.fingers) {
      shapes = shapes.map((sh) => {
        // A named chord carries its usual fingering; fighting that habit costs more than one awkward move.
        let against = 0;
        for (const [s, x] of sh.fingers) if (hint.frets[s - 1] === x.f && hint.fingers[s - 1] !== x.g) against += 2.5;
        return { ...sh, habit: against };
      });
    }
    return { ...fr, shapes, fretted: notes.some((n) => n.f > 0) };
  });
  const impossible = fs.filter((f) => f.fretted && !f.shapes.length).map((f) => ({ bar: f.bar, t: f.t }));
  const active = fs.filter((f) => f.shapes.length);
  let prev = [];
  active.forEach((fr, i) => {
    fr.best = fr.shapes.map((sh) => {
      const own = sh.cost + (sh.habit ?? 0);
      if (!i) return { sh, total: own, from: -1, move: 0 };
      let pick = null;
      prev.forEach((p, k) => {
        const gap = fs.indexOf(fr) - fs.indexOf(active[i - 1]) > 1;
        const move = moveCost(p.sh, sh, gap);
        const total = p.total + move + own;
        if (!pick || total < pick.total) pick = { sh, total, from: k, move };
      });
      return pick;
    });
    prev = fr.best;
  });
  const fingers = new Map();
  let hardest = null;
  let effort = 0;
  if (active.length) {
    let k = prev.reduce((b, p, i) => (p.total < prev[b].total ? i : b), 0);
    for (let i = active.length - 1; i >= 0; i--) {
      const { sh, from, move } = active[i].best[k];
      active[i].chosen = sh;
      active[i].move = move;
      effort += move + sh.cost;
      for (const n of active[i].refs) if (n.f > 0) fingers.set(n, sh.fingers.get(n.s)?.g ?? null);
      if (i > 0 && (!hardest || move + sh.cost * 0.3 >= hardest.cost)) {
        hardest = { cost: move + sh.cost * 0.3, bar: active[i].bar, t: active[i].t, fromBar: active[i - 1].bar, from: active[i - 1].hint, to: active[i].hint };
      }
      k = from;
    }
  }
  return { fingers, frames: active, effort: active.length ? effort / active.length : 0, hardest, impossible };
}

/**
 * Pick direction. The hand swings like a pendulum: down on the beat, up between beats, whether or not a string is hit.
 * With sixteenths in the beat it swings twice as fast. Slurred notes use up a swing without a stroke.
 */
export function pickStroke(t, times) {
  const beat = Math.floor(t + 1e-6);
  const frac = t - beat;
  const fine = times.some((x) => Math.floor(x + 1e-6) === beat && [1, 3].includes(Math.round((x - beat) * 4)) && Math.abs((x - beat) * 4 - Math.round((x - beat) * 4)) < 0.05);
  if (fine) return Math.round(frac * 4) % 2 ? 'u' : 'd';
  const triplet = times.filter((x) => Math.floor(x + 1e-6) === beat).length === 3;
  if (triplet) return Math.abs(frac - 1 / 3) < 0.05 ? 'u' : 'd';
  return frac < 0.05 ? 'd' : 'u';
}

/** Picking hand. Guitar: thumb owns the bass strings on the beat, fingers share the rest. Bass: strict index-middle alternation, carrying on from any finger the author wrote. */
export function pickingHand(score, { fingers = 3 } = {}) {
  const out = new Map();
  if (score.inst === 'bass') {
    let last = 'm';
    let end = -1;
    score.bars.forEach((bar, bi) => bar.notes.forEach((n) => {
      const at = bi * score.beats + n.t;
      if (at - end >= score.beats) last = 'm'; // a long rest resets to index
      if (isSlur(n)) return;
      const mates = bar.notes.filter((m) => m.t === n.t); const under = mates.filter((m) => m.s > n.s).length;
      if (n.r) { if (n.r === 'i' || n.r === 'm') last = n.r; }
      else if (mates.length > 1) { out.set(n, ['p', 'i', 'm', 'a'][under]); last = 'm'; end = at; return; } // several strings at once: the thumb takes the lowest
      else last = last === 'm' ? 'i' : 'm';
      out.set(n, n.r ?? last);
      end = at;
    }));
    return out;
  }
  if (score.hand && score.hand !== 'fingers') {
    for (const bar of score.bars) {
      const times = [...new Set(bar.notes.map((n) => n.t))];
      for (const n of bar.notes) {
        if (isSlur(n)) continue;
        // Hybrid: the pick takes the lowest string of a pair and the middle and ring fingers take the rest.
        const under = bar.notes.filter((m) => m.t === n.t && m.s > n.s).length;
        const pair = score.hand === 'hybrid' && bar.notes.some((m) => m !== n && m.t === n.t);
        out.set(n, n.r ?? (pair ? ['d', 'm', 'a'][under] ?? 'a' : pickStroke(n.t, times)));
      }
    }
    return out;
  }
  for (const bar of score.bars) {
    const isThumb = (n) => {
      if (n.r === 'p' || n.voice === 'p') return true;
      if (n.voice === 'melody') return false;
      if (n.s >= 5) return true;
      const lower = bar.notes.some((m) => m.t === n.t && m.s > n.s);
      const onBeat = Number.isInteger(n.t);
      if (n.s === 4) return !lower || onBeat;
      const drone = bar.notes.filter((m) => m.s >= 5).length === 0 && bar.notes.some((m) => m.s === 4);
      return n.s === 3 && onBeat && !lower && drone;
    };
    const treble = bar.notes.filter((n) => !isThumb(n));
    const strings = [...new Set(treble.map((n) => n.s))].sort((a, b) => b - a);
    const names = fingers === 2 ? ['i', 'm', 'm', 'm'] : strings.length <= 2 ? ['i', 'm'] : ['i', 'm', 'a', 'a'];
    for (const n of bar.notes) {
      if (isSlur(n)) continue;
      if (n.r) out.set(n, n.r);
      else if (isThumb(n)) out.set(n, 'p');
      else {
        // With one string in play the middle finger takes it if it is the first string, index otherwise.
        const g = strings.length === 1 ? (n.s === 1 ? 'm' : 'i') : names[strings.indexOf(n.s)];
        out.set(n, g ?? 'a');
      }
    }
    // In running eighths no finger plays twice in a row, if the strings leave it a choice.
    const run = treble.filter((n) => out.has(n)); const order = ['i', 'm', 'a'];
    run.forEach((n, i) => {
      const p = run[i - 1]; const next = run[i + 1];
      if (!p || n.r || p.t === n.t || next?.t === n.t || n.t - p.t > 0.5 + 1e-6 || out.get(n) !== out.get(p)) return;
      const k = order.indexOf(out.get(n));
      const to = n.s < p.s ? k + 1 : n.s > p.s ? k - 1 : k !== 1 ? 1 : next && next.s > n.s ? 2 : 0;
      if (order[to] && !(fingers === 2 && to === 2)) out.set(n, order[to]);
    });
  }
  return out;
}

/** The 'thumb' part is whatever plays underneath: the thumb itself, the bass notes of a boom-chuck, or the pick in hybrid picking. */
function lowPart(score, bar, n, r) {
  if (score.hand === 'hybrid') return r !== 'm' && r !== 'a';
  if (score.hand === 'strum') return n.s >= 4 && !bar.notes.some((m) => m !== n && m.t === n.t);
  return r === 'p';
}

/** Fill in r and l on every note of a score, keeping any the author wrote. */
export function annotate(score, opts) {
  const left = fingerScore(score);
  const right = pickingHand(score, opts);
  const bars = score.bars.map((b) => ({
    ...b,
    notes: b.notes.map((n) => {
      const own = n.part ?? (score.inst === 'guitar' && lowPart(score, b, n, right.get(n)) ? 'thumb' : 'finger');
      return { ...n, l: n.l ?? left.fingers.get(n) ?? null, r: n.r ?? right.get(n) ?? null, part: own };
    }),
  }));
  return { ...score, bars, report: { effort: left.effort, stretch: left.frames.some((f) => f.chosen.cost >= 5), hardest: left.hardest, impossible: left.impossible } };
}

/**
 * Same pitches, easier place on the neck. Works on single-note lines and small chords.
 * Returns a new score with frets moved, or null when the original is already the easiest path found.
 */
export function refret(score, { maxFret = 12 } = {}) {
  const events = [];
  score.bars.forEach((bar, bi) => {
    for (const t of [...new Set(bar.notes.map((n) => n.t))]) events.push({ bi, t, notes: bar.notes.filter((n) => n.t === t) });
  });
  const placements = (notes) => {
    const each = notes.map((n) => {
      const midi = score.tuning[n.s - 1] + n.f;
      return score.tuning.map((o, i) => ({ s: i + 1, f: midi - o })).filter((p) => p.f >= 0 && p.f <= maxFret);
    });
    let combos = [[]];
    for (const list of each) combos = combos.flatMap((c) => list.filter((p) => !c.some((q) => q.s === p.s)).map((p) => [...c, p]));
    return combos;
  };
  let prev = null;
  const steps = [];
  for (const e of events) {
    const states = placements(e.notes).slice(0, 60).flatMap((c) => {
      const shapes = handShapes(c, score.inst).slice(0, 3);
      const open = c.filter((p) => p.f === 0).length * 0.15;
      return shapes.length ? shapes.map((sh) => ({ c, sh, cost: sh.cost + open + sh.pos * 0.08 })) : c.every((p) => p.f === 0) ? [{ c, sh: null, cost: open }] : [];
    });
    if (!states.length) return null;
    states.forEach((st) => {
      if (!prev) { st.total = st.cost; st.from = null; return; }
      let best = null;
      for (const p of prev) {
        // A hammer, pull or slide only exists on one string, going the way it was written.
        const broken = e.notes.some((n, k) => isSlur(n) && !p.c.some((q) => q.s === st.c[k].s && Math.sign(st.c[k].f - q.f) === (n.tech === 'r' ? 0 : n.tech === 'h' || n.tech === '/' ? 1 : -1)));
        const total = p.total + st.cost + (broken ? 1000 : 0) + (p.hand && st.sh ? moveCost(p.hand, st.sh) : 0);
        if (!best || total < best.total) best = { total, p };
      }
      st.total = best.total; st.from = best.p;
    });
    states.forEach((st) => { st.hand = st.sh ?? st.from?.hand ?? null; });
    prev = states;
    steps.push(states);
  }
  if (!prev) return null;
  let node = prev.reduce((a, b) => (b.total < a.total ? b : a));
  if (node.total >= 1000) return null;
  const chosen = [];
  while (node) { chosen.unshift(node.c); node = node.from; }
  let moved = 0;
  const bars = score.bars.map((b) => ({ ...b, notes: [] }));
  events.forEach((e, i) => e.notes.forEach((n, k) => {
    const p = chosen[i][k];
    if (p.s !== n.s || p.f !== n.f) moved++;
    bars[e.bi].notes.push({ t: n.t, d: n.d, s: p.s, f: p.f, ...(n.tech ? { tech: n.tech } : {}), ...(n.by ? { by: n.by } : {}) });
  }));
  if (!moved) return null;
  const next = { ...score, bars };
  const before = fingerScore(score).effort;
  const after = fingerScore(next).effort;
  return after < before - 0.05 ? { score: next, before, after, moved } : null;
}

const FINGER_WORD = { T: 'thumb, over the top,', 1: 'index', 2: 'middle', 3: 'ring', 4: 'little' };
/** Plain-language summary of what the engine found, for the coach line and for speech. */
export function explain(annotated) {
  const { hardest, impossible, stretch } = annotated.report;
  if (impossible.length) return `Bar ${barNo(annotated, impossible[0].bar)} asks for a stretch I can't find a fingering for. The tab may be wrong there, or it needs a capo or another tuning.`;
  if (!hardest || hardest.cost < 0.8) return `The left hand barely moves here. Put all your attention on the ${annotated.hand === 'strum' ? 'strumming' : 'picking'} hand.`;
  const bar = barNo(annotated, hardest.bar);
  const change = hardest.from && hardest.to && hardest.from !== hardest.to ? `the change from ${hardest.from} to ${hardest.to}` : 'the left-hand move';
  return `The hardest spot is bar ${bar}: ${change}.${stretch ? ' There is a real stretch in this piece, so warm up first.' : ''}`;
}
export const fingerWord = (g) => FINGER_WORD[g] ?? '';
