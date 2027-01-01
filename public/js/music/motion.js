// Where both hands are at any moment of a score. Pure sums, no drawing, so it can be tested against every lesson.
//
// planHands(score, from, to) works out what each finger has to do between two beats and treats that stretch as a loop.
// poseAt(plan, beat, bpm) answers for one instant. Places are given in strings and frets, not pixels:
//   pos     fret under the index finger
//   left    { 1..4, T: { s, top, f, lift, down, used, to } }   s to top is what the finger covers; lift 0 is on the string, 1 is hovering
//   right   { p, i, m, a: { s, k, hit, used } }   k runs from -1 (about to pluck) through 0 (on the string) to 1 (just been through it)
//   pick    { y, lift, hit, dir } or null         y counts strings, with halves between them
//   strings [{ f, amp, bend }]                    what each string is doing
import { chordShape } from './shapes.js';
import { flatNotes, isSlur, isStroke, scoreBeats } from './score.js';

const FINGERS = ['1', '2', '3', '4'];
const TRAVEL = 0.2; const RELEASE = 0.12; // seconds
const REACH = 2.6; // frets a finger can be away from where the hand puts it
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => { const u = clamp(x); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;
const E = 1e-6;

/** The chord grips really held in a bar. A chord name over the bar proves nothing: up the neck the hand is often somewhere else. */
export function heldShapes(score, bar) {
  if (score.inst !== 'guitar' || score.hand === 'pick' || score.hand === 'hybrid') return [];
  const names = bar.chord?.split(' ') ?? []; const span = score.beats / Math.max(1, names.length);
  return names.map((name, i) => {
    const from = i * span; const to = from + span;
    return { name, from, to, shape: bar.shapes?.[i] ?? (i ? null : bar.shape) ?? chordShape(name), notes: bar.notes.filter((n) => n.t >= from - E && n.t < to - E) };
  }).filter(({ shape, notes }) => {
    if (!shape) return false;
    const down = notes.filter((n) => n.f > 0);
    if (!down.length) return notes.every((n) => shape.frets[n.s - 1] === 0);
    return down.filter((n) => shape.frets[n.s - 1] === n.f).length >= down.length / 2;
  }).map((h) => ({ ...h, shape: { ...h.shape, fingers: agree(h.shape, h.notes) } })).filter((h) => h.shape.fingers);
}
/** The tab decides which finger frets a note. The rest of the grip follows the chord book, unless that finger is taken. Null if no one hand could hold it all. */
function agree({ frets, fingers }, notes) {
  if (!fingers) return frets.map(() => 0);
  const own = frets.map((f, k) => (f > 0 ? notes.find((n) => n.s === k + 1 && n.f === f && n.l)?.l ?? null : null));
  if (notes.some((n) => n.l && own[n.s - 1] && n.f === frets[n.s - 1] && n.l !== own[n.s - 1])) return null; // the hand changes grip on the way
  if (own.every((g, k) => !g || String(g) === String(fingers[k]))) return fingers;
  if (own.some((g, k) => g && own.some((x, j) => x === g && frets[j] !== frets[k]))) return null;
  const out = frets.map((f, k) => own[k] ?? 0); const placed = () => out.map((g, k) => ({ g, f: frets[k] })).filter((x) => x.g && x.g !== 'T');
  const fits = (g, f, k) => placed().every((x) => (x.g === g ? x.f === f && flat(g, f, k) : x.f === f || (x.f < f) === (x.g < g)));
  // One finger on two strings lies across everything between them, so nothing there can be open.
  const flat = (g, f, k) => { const all = [k, ...out.flatMap((x, j) => (x === g ? [j] : []))]; return frets.slice(Math.min(...all), Math.max(...all) + 1).every((x) => x >= f && x !== null); };
  frets.forEach((f, k) => { if (f > 0 && !out[k]) out[k] = [fingers[k], 1, 2, 3, 4].find((g, i) => g && (g === 'T' ? !out.includes('T') : fits(Number(g), f, k) && (i === 0 || !out.includes(g)))) ?? 0; });
  return frets.every((f, k) => !(f > 0) || out[k]) ? out : null;
}

/** Every stretch of time a finger spends in one place. */
function holds(score, notes, from, to) {
  const line = score.inst === 'bass' || score.hand === 'pick' || score.hand === 'hybrid';
  const touch = new Map();
  for (const n of notes) {
    if (!(n.f > 0) || !n.l) continue;
    const key = `${n.l}@${n.at}`; const had = touch.get(key);
    if (had && had.f === n.f) { had.s = Math.max(had.s, n.s); had.top = Math.min(had.top, n.s); had.to = Math.max(had.to, n.at + n.d); }
    else if (!had) touch.set(key, { g: String(n.l), from: n.at, last: n.at, to: n.at + n.d, s: n.s, top: n.s, f: n.f, slide: n.tech === '/' || n.tech === '\\', light: n.tech === 'x' });
  }
  let all = [...touch.values()].map((h) => ({ ...h, to: Math.min(h.to, to) }));
  score.bars.forEach((bar, i) => {
    const at = i * score.beats; if (at < from - E || at >= to - E) return;
    for (const h of heldShapes(score, bar)) {
      const a = at + h.from; const b = at + h.to;
      for (const g of [...FINGERS, 'T']) {
        const on = h.shape.frets.map((f, k) => (f > 0 && String(h.shape.fingers?.[k]) === g ? k + 1 : 0)).filter(Boolean);
        if (!on.length) continue;
        const grip = { g, from: a, last: a, to: b, s: Math.max(...on), top: Math.min(...on), f: h.shape.frets[on[0] - 1], slide: false, light: false };
        const own = all.filter((x) => x.g === g && x.from >= a - E && x.from < b - E); const inside = (x) => x.f === grip.f && x.s <= grip.s && x.top >= grip.top;
        if (!own.every(inside)) continue; // this finger has something else to do in the bar
        all = all.filter((x) => !own.includes(x)); grip.last = Math.max(a, ...own.map((x) => x.from)); all.push(grip);
      }
    }
  });
  // An open string, or a lower fret, only sounds once the finger is off it.
  all = all.flatMap((h) => {
    const out = []; let start = h.from;
    for (const n of notes) {
      if (n.s > h.s || n.s < h.top || n.f >= h.f || n.tech === 'x' || n.at < start - E || n.at >= h.to - E) continue;
      const back = notes.find((m) => m.s === n.s && m.f >= h.f && m.at > n.at + E)?.at ?? Infinity;
      if (n.at > start + E) out.push({ ...h, from: start, to: n.at, last: Math.max(start, sounded(notes, h, start, n.at)) });
      start = Math.min(back, n.at + Math.max(n.d, 0.5));
    }
    if (start < h.to - E) out.push({ ...h, from: start, last: Math.max(start, sounded(notes, h, start, h.to)) });
    return out;
  });
  const lists = {};
  for (const g of [...FINGERS, 'T']) {
    const list = [];
    for (const h of all.filter((x) => x.g === g).sort((x, y) => x.from - y.from)) {
      const last = list.at(-1);
      if (last && last.f === h.f && h.s <= last.s && h.top >= last.top && h.from < last.to - E) { last.last = h.last; last.to = Math.max(last.to, h.to); } // one string of a barre that is still down
      else if (last && same(last, h) && h.from - last.to <= (line ? 1 : score.beats) + E && !lifted(notes, h, last.to, h.from)) { last.to = Math.max(last.to, h.to); last.last = h.last; }
      else list.push({ ...h });
    }
    lists[g] = list;
  }
  return lists;
}
/** The last time a finger is needed in a stretch it holds. */
const sounded = (notes, h, a, b) => Math.max(a, ...notes.filter((n) => n.f === h.f && n.s <= h.s && n.s >= h.top && String(n.l) === h.g && n.at >= a - E && n.at < b - E).map((n) => n.at));
const same = (a, b) => a.f === b.f && a.s === b.s && a.top === b.top;
const lifted = (notes, h, a, b) => notes.some((n) => n.s <= h.s && n.s >= h.top && n.f < h.f && n.tech !== 'x' && n.at >= a - E && n.at < b - E);

export function planHands(score, from = 0, to = scoreBeats(score)) {
  const every = flatNotes(score); const notes = every.filter((n) => n.at >= from - E && n.at < to - E);
  const left = holds(score, notes, from, to);
  // The hand sits where its fingers point: finger 3 on fret 7 means fret 5 is under the index.
  const marks = [...new Set(FINGERS.flatMap((g) => left[g].map((h) => h.from)))].sort((a, b) => a - b); const spots = [];
  const at0 = [];
  for (const at of marks) {
    const on = FINGERS.flatMap((g) => left[g].filter((h) => h.from <= at + E && h.to > at + E)); if (!on.length) continue;
    const pos = Math.max(0.8, on.reduce((sum, h) => sum + h.f - (Number(h.g) - 1), 0) / on.length);
    at0.push({ from: at, pos });
  }
  // Reaching for one note is not a shift: the hand stays if it is needed back where it was within two beats.
  at0.forEach((x, i) => {
    const now = spots.at(-1)?.pos; const off = now === undefined ? Infinity : Math.abs(now - x.pos);
    if (off <= 0.3 || (off <= 1.3 && at0.slice(i + 1).some((y) => y.from - x.from <= 2 && Math.abs(y.pos - now) <= 0.5))) return;
    spots.push(x);
  });
  spots.forEach((x, i) => { // where the index finger is used, that is where it sits
    const own = left[1].filter((h) => h.from >= x.from - E && h.from < (spots[i + 1]?.from ?? Infinity) - E).map((h) => h.f); const often = (f) => own.filter((y) => y === f).length;
    if (own.length) x.pos = own.reduce((a, b) => (often(b) > often(a) ? b : a));
  });
  const right = { p: [], i: [], m: [], a: [] }; const strokes = [];
  const brush = score.inst === 'guitar' && (score.hand ?? 'fingers') === 'fingers'; // no pick in this hand: the thumb sweeps the strum
  for (const n of notes) {
    if (isSlur(n) || !n.r) continue;
    if (!isStroke(n.r)) {
      const list = right[n.r]; const had = list?.at(-1);
      if (list && had?.from !== n.at) list.push({ from: n.at, s: n.s, acc: Boolean(n.acc) });
      else if (brush && n.r === 'p') { const on = [had.s, had.end ?? had.s, n.s]; had.s = Math.max(...on); had.end = Math.min(...on); } // the thumb goes through two or three strings at once
      continue;
    }
    if (brush) {
      const had = right.p.at(-1); const down = n.r === 'd';
      if (had?.from !== n.at) right.p.push({ from: n.at, s: n.s, end: n.s, acc: Boolean(n.acc) });
      else if (had.end !== undefined) { const hi = Math.max(had.s, had.end, n.s); const lo = Math.min(had.s, had.end, n.s); had.s = down ? hi : lo; had.end = down ? lo : hi; }
      continue;
    }
    const last = strokes.at(-1);
    if (last?.from === n.at) { last.hi = Math.max(last.hi, n.s); last.lo = Math.min(last.lo, n.s); } else strokes.push({ from: n.at, dir: n.r, hi: n.s, lo: n.s });
  }
  score.bars.forEach((b, i) => (b.miss ?? []).forEach((m) => { const at = i * score.beats + m.t; if (at >= from - E && at < to - E) strokes.push({ from: at, dir: m.r, hi: 5, lo: 2, miss: true }); }));
  strokes.sort((a, b) => a.from - b.from);
  const perString = score.tuning.map((_, k) => notes.filter((n) => n.s === k + 1));
  for (const list of perString) list.forEach((n, i) => { if (n.tech === 'r') n.was = list[i - 1]?.by ?? 0; });
  const frets = [...Object.values(left).flat().map((h) => h.f)];
  return { from, to, len: to - from, inst: score.inst, hand: score.hand ?? 'fingers', left, spots, right, strokes, perString, low: frets.length ? Math.min(...frets) : 1, high: frets.length ? Math.max(...frets) : 4, line: score.inst === 'bass' || score.hand === 'pick' || score.hand === 'hybrid' };
}

/** What came before t and what comes after it, going round the loop. */
function around(list, t, len) {
  let i = -1;
  while (i + 1 < list.length && list[i + 1].from <= t + E) i++;
  const move = (x, by) => ({ ...x, from: x.from + by, ...(x.to === undefined ? {} : { to: x.to + by, last: x.last + by }) });
  return [i >= 0 ? list[i] : move(list.at(-1), -len), i + 1 < list.length ? list[i + 1] : move(list[0], len)];
}

function handSpot(plan, t, sec) {
  if (!plan.spots.length) return 2;
  const [a, b] = around(plan.spots, t, plan.len);
  const need = Math.min(TRAVEL * 1.3 * sec, (b.from - a.from) * 0.6);
  return mix(a.pos, b.pos, need > 0 ? ease((t - (b.from - need)) / need) : 0);
}

/** The beat at which the hand sets off for a place where this finger cannot reach the fret it holds. */
function handLeaves(plan, g, hold, sec) {
  if (!plan.spots.length || g === 'T') return Infinity;
  const turn = hold.last < plan.from - E ? plan.len : 0; const [a, b] = around(plan.spots, hold.last + turn, plan.len);
  if (Math.abs(hold.f - (b.pos + Number(g) - 1)) <= REACH) return Infinity;
  return Math.max(mix(hold.last, b.from - turn, 0.5), b.from - turn - Math.min(TRAVEL * 1.3 * sec, (b.from - a.from) * 0.6));
}

function finger(plan, g, t, sec, pos) {
  const list = plan.left[g]; const home = pos + Number(g) - 1;
  if (!list.length) return { s: plan.inst === 'bass' ? 2.5 : 3, top: null, f: home, lift: 1, down: false, used: false, to: null };
  const [a, b] = around(list, t, plan.len); const travel = TRAVEL * sec; const rel = RELEASE * sec;
  const stay = { s: a.s, top: a.top, f: a.f, lift: a.light ? 0.25 : 0, down: true, used: true, to: null, light: a.light };
  const near = same(a, b) && b.from - a.to < E;
  const gone = handLeaves(plan, g, a, sec); // no finger stays behind when the hand goes somewhere else
  // Leave in time to arrive, but never before the last note here has had its moment.
  const off = near ? Infinity : Math.min(Math.max(a.to, a.last), Math.max(b.from - travel, mix(a.last, b.from, 0.5)), gone);
  if (t < off - E) return stay;
  const gap = b.from - off; const target = { s: b.s, top: b.top, f: b.f };
  if (gap <= travel + rel) {
    const u = ease((t - off) / gap);
    return { s: mix(a.s, b.s, u), top: u < 0.5 ? null : b.top, f: mix(a.f, b.f, u), lift: b.slide ? 0 : Math.sin(Math.PI * u) * 0.8, down: false, used: true, to: target };
  }
  const away = ease((t - off) / rel); const near2 = ease((t - (b.from - travel)) / travel); const s = mix(a.s, b.s, ease((t - off) / gap));
  if (near2 > 0) return { s: mix(s, b.s, near2), top: null, f: mix(home, b.f, near2), lift: 1 - near2, down: false, used: true, to: target };
  return { s: mix(a.s, s, away), top: null, f: mix(a.f, home, away), lift: away, down: false, used: true, to: null };
}

const REST = { guitar: { p: 5, i: 3, m: 2, a: 1 }, bass: { p: 4, i: 3, m: 3, a: 1 } };
function plucker(plan, g, t, sec) {
  const list = plan.right[g];
  if (!list.length) return { s: REST[plan.inst][g], k: 0, hit: 0, used: false };
  const [a, b] = around(list, t, plan.len); const gap = b.from - a.from;
  const before = Math.min(0.17 * sec, gap * 0.45); const after = Math.min(0.3 * sec, gap * 0.5);
  const since = t - a.from; const until = b.from - t; let k = 0;
  if (since < after) { const u = since / after; k = u < 0.25 ? Math.sin((u / 0.25) * Math.PI * 0.5) : 1 - ease((u - 0.25) / 0.75); }
  else if (until < before) { const u = 1 - until / before; k = u < 0.6 ? -ease(u / 0.6) : -1 + ((u - 0.6) / 0.4) ** 2; }
  const swap = Math.max(gap - after - before, E); const end = a.end ?? a.s; const sweep = Math.min(0.1 * sec, after);
  return { s: since < sweep ? mix(a.s, end, since / sweep) : mix(end, b.s, ease((since - after) / swap)), k, hit: Math.exp(-since / (0.16 * sec)), used: true };
}

function pickAt(plan, t, sec) {
  if (!plan.strokes.length) return null;
  const path = (e, gap) => {
    const begin = e.dir === 'd' ? e.hi + 0.55 : e.lo - 0.55; const end = e.dir === 'd' ? e.lo - 0.55 : e.hi + 0.55;
    const time = Math.min((0.06 + 0.014 * (e.hi - e.lo)) * sec, gap * 0.5); const lead = (time * 0.55) / (e.hi - e.lo + 1.1);
    return { begin, end, start: e.from - lead, stop: e.from - lead + time };
  };
  let [a, b] = around(plan.strokes, t, plan.len); const gap = b.from - a.from;
  let from = path(a, gap); const to = path(b, gap);
  const hit = a.miss ? 0 : Math.exp(-(t - a.from) / (0.16 * sec));
  if (t >= to.start) { const u = clamp((t - to.start) / (to.stop - to.start)); return { y: mix(to.begin, to.end, u), lift: b.miss ? 1 : 0, hit: 0, dir: b.dir, miss: Boolean(b.miss) }; }
  if (t <= from.stop) { const u = clamp((t - from.start) / (from.stop - from.start)); return { y: mix(from.begin, from.end, u), lift: a.miss ? 1 : 0, hit, dir: a.dir, miss: Boolean(a.miss) }; }
  const u = (t - from.stop) / Math.max(to.start - from.stop, E); const far = Math.abs(from.end - to.begin) > 0.6;
  return { y: mix(from.end, to.begin, ease(u)), lift: Math.max(far ? Math.sin(Math.PI * clamp(u)) : 0, a.miss ? 1 - ease(u * 2) : 0, b.miss ? ease(u * 2 - 1) : 0), hit, dir: a.dir, miss: Boolean(a.miss) };
}

/** still: the music is not running, so nothing has just been struck. */
export function poseAt(plan, beat, bpm, { still = false } = {}) {
  const sec = bpm / 60; const t = beat; // beats in a second
  const pos = handSpot(plan, t, sec); const left = {};
  for (const g of FINGERS) left[g] = finger(plan, g, t, sec, pos);
  left.T = plan.left.T.length ? finger(plan, 'T', t, sec, pos) : null;
  if (left.T && !left.T.down && left.T.lift > 0) left.T.f = mix(left.T.f, plan.left.T[0].f, left.T.lift); // the thumb has no place in the row of fingers
  const right = {}; for (const g of ['p', 'i', 'm', 'a']) right[g] = plucker(plan, g, t, sec);
  const pick = pickAt(plan, t, sec);
  const strings = plan.perString.map((list) => {
    let n = null; for (const x of list) { if (x.at > t + E) break; n = x; }
    if (!n) return { f: 0, amp: 0, bend: 0 };
    const age = (t - n.at) / sec; const dull = n.tech === 'x' || n.tech === 'mute'; const over = plan.line && t > n.at + n.d;
    const up = n.tech === 'b' ? n.by * ease((age - 0.05) / (0.09 * n.by)) : n.tech === 'r' ? n.was * (1 - ease(age / (0.04 + 0.02 * n.was))) : 0;
    return { f: n.f, amp: still || over ? 0 : Math.exp(-age / (dull ? 0.05 : 0.55)) * (dull ? 0.4 : 1), bend: over ? 0 : up };
  });
  if (still) { for (const g of ['p', 'i', 'm', 'a']) { right[g].hit = 0; if (right[g].k > 0) right[g].k = 0; } if (pick) pick.hit = 0; }
  return { pos, left, right, pick, strings };
}
