// The script of a "Show me" walkthrough: what is said and what is played, step by step. Pure data, worked out from the
// lesson and its tab, so every lesson, lick, song and pasted tab has one. Everything in `say` is meant to be heard.
import { chordInWords, parseChord } from '../music/theory.js';
import { explain, fingerWord } from '../music/fingering.js';
import { heldShapes, planHands } from '../music/motion.js';
import { barNo, isSlur } from '../music/score.js';

const MAX_BARS = 4; const MAX_SECTION = 9; const MAX_LISTEN = 20; // bars taken one at a time, in a piece and in a section of one; seconds of listening
const TIMES = ['', '', 'twice', 'three times', 'four times'];
const BEAT = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const last = (list, join) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${join} ${list.at(-1)}`);
const upper = (t) => t[0].toUpperCase() + t.slice(1);
const chordWords = (name) => name.split(' ').map((c) => (parseChord(c) ? chordInWords(c).replace(/ major(?= over|$)/, '') : c)).filter((c, i, all) => c !== all[i - 1]).join(' then ');

/** A row of moves in as few words as it takes. Null when it cannot be said briefly. */
function sequence(moves) {
  if (new Set(moves).size === 1) return moves.length > 2 ? `${moves[0]} every time` : moves.join(', ');
  const [a, b] = moves;
  if (moves.length > 3 && a !== b && moves.every((m, i) => m === (i % 2 ? b : a))) return `${a} and ${b} in turn, starting with ${a}`;
  for (const n of [4, 3, 2]) { const k = moves.length / n; if (k >= 2 && Number.isInteger(k) && moves.every((m, i) => m === moves[i % k]) && k <= 8) return `${moves.slice(0, k).join(', ')}, ${TIMES[n]}`; }
  return moves.length <= 8 ? moves.join(', ') : null;
}

export function rightWords(score, bar) {
  const hand = score.hand ?? 'fingers'; const played = bar.notes.filter((n) => n.r && !isSlur(n));
  if (!played.length) return '';
  const name = { p: 'thumb', i: 'index', m: 'middle', a: 'ring', ...(hand === 'slap' ? { p: 'slap', i: 'pop', m: 'pop' } : {}), ...(hand === 'hybrid' ? { d: 'pick', u: 'pick up' } : hand === 'fingers' ? { d: 'strum down with the thumb', u: 'strum up' } : { d: 'down', u: 'up' }) };
  const at = new Map(); for (const n of played) at.set(n.t, (at.get(n.t) ?? new Set()).add(n.r));
  if (hand === 'strum') for (const m of bar.miss ?? []) if (!at.has(m.t)) at.set(m.t, new Set(['miss']));
  const moves = [...at].sort((x, y) => x[0] - y[0]).map(([, rs]) => ['d', 'u', 'p', 'i', 'm', 'a', 'miss'].filter((r) => rs.has(r)).map((r) => name[r] ?? r)).map(([first, ...more]) => (more.length ? `${first} with ${last(more, 'and')}` : first));
  const said = sequence(moves);
  if (said) return `${hand === 'pick' || hand === 'strum' ? 'Pick strokes' : 'Picking hand'}: ${said}.`;
  const twice = moves.findIndex((m, i) => i && m === moves[i - 1]);
  if (hand === 'pick' || hand === 'strum') return `${moves.length} strokes, starting ${moves[0]}${twice > 0 ? `, with two ${moves[twice]} strokes in a row on the way` : ''}. Watch the pick.`;
  if (hand === 'fingers' && score.inst === 'guitar') { const others = ['i', 'm', 'a'].filter((r) => played.some((n) => n.r === r)).map((r) => name[r]); if (played.some((n) => n.r === 'p') && others.length) return `The thumb keeps the bass going while ${last(others, 'and')} fill${others.length > 1 ? '' : 's'} in above it.`; }
  return `The picking hand starts ${moves.slice(0, 4).join(', ')}.`;
}

function grip(shape) {
  const by = new Map();
  shape.frets.forEach((f, k) => { const g = shape.fingers?.[k]; if (f > 0 && g) (by.get(g) ?? by.set(g, { f, strings: [] }).get(g)).strings.push(k + 1); });
  return [...by].map(([g, { f, strings }]) => ({ g, f, strings })).sort((a, b) => b.strings.at(-1) - a.strings.at(-1))
    .map(({ g, f, strings }) => (strings.length > 1 ? `${fingerWord(g)} laid flat across fret ${f}` : `${fingerWord(g)} on string ${strings[0]}, fret ${f}`));
}

function slurWords(score, i) {
  const all = score.bars.slice(0, i + 1).flatMap((b, k) => b.notes.map((n) => ({ ...n, at: k * score.beats + n.t }))).sort((a, b) => a.at - b.at); const out = [];
  for (const n of all.filter((x) => x.at >= i * score.beats - 1e-6)) {
    const was = all.filter((m) => m.s === n.s && m.at < n.at - 1e-6).at(-1); const on = `on string ${n.s}`;
    if (n.tech === 'h' && was) out.push(`hammer ${was.f ? `from fret ${was.f} to` : 'from the open string to fret'} ${n.f} ${on}`);
    if (n.tech === 'p' && was) out.push(`pull off from fret ${was.f} to ${n.f || 'the open string'}${n.f ? ` ${on}` : ` ${n.s}`}`);
    if ((n.tech === '/' || n.tech === '\\') && was && n.grace === undefined) out.push(`slide from fret ${was.f} to ${n.f} ${on}`);
    if (n.tech === 'b') out.push(`bend fret ${n.f} ${on} up by ${n.by < 1 ? 'a quarter tone, half a fret' : n.by === 1 ? 'one fret' : 'two frets'}`);
    if (n.grace !== undefined) out.push(`slide quickly from fret ${n.grace} to ${n.f} ${on}`);
    if (n.tech === 'o') out.push(`play a harmonic ${on}`);
    if (n.tech === 'vib') out.push('shake the strings to keep the chord alive');
    if (n.tech === 'dip') out.push('dip the vibrato arm a half step and let it straight back up');
    if (n.tech === 'dive') out.push('let the vibrato arm sink a half step while the chord dies away');
  }
  const each = [...new Set(out)]; if (!each.length) return '';
  return `${upper(last(each.slice(0, 2), 'and'))}${each.length > 2 ? ', and more like that' : ''}.`;
}

export function leftWords(score, i) {
  const bar = score.bars[i]; const held = heldShapes(score, bar).filter((h) => h.shape.frets.some((f) => f > 0) && h.shape.fingers?.some(Boolean)); const slurs = slurWords(score, i);
  if (held[0]?.from === 0) {
    const names = held.filter((h, k) => h.name !== held[k - 1]?.name); const [first, ...rest] = names;
    const moves = rest.map((h) => `change to ${chordWords(h.name)} on beat ${BEAT[Math.round(h.from)] ?? Math.round(h.from) + 1}`);
    return [`Hold ${chordWords(first.name)}: ${grip(first.shape).join(', ')}.`, moves.length && `${upper(last(moves, 'and'))}.`, slurs].filter(Boolean).join(' ');
  }
  const frets = bar.notes.filter((n) => n.f > 0 && n.tech !== 'x');
  if (!frets.length) return 'All open strings, so the left hand only keeps the others quiet.';
  const spots = planHands(score, i * score.beats, (i + 1) * score.beats).spots.map((x) => Math.max(1, Math.round(x.pos))); const lo = Math.min(...spots); const hi = Math.max(...spots);
  const where = !spots.length ? '' : hi - lo < 2 ? `Keep your index finger over fret ${spots[0]}.` : spots.at(-1) === spots[0] ? `Your index finger starts over fret ${spots[0]}, goes as far as fret ${hi === spots[0] ? lo : hi}, and comes back.` : `Your index finger starts over fret ${spots[0]} and ends over fret ${spots.at(-1)}.`;
  return [where, slurs].filter(Boolean).join(' ');
}

const same = (b) => JSON.stringify([b.chord, b.notes.map((n) => [n.t, n.s, n.f, n.r, n.tech ?? 0])]);

/** The bars worth taking one at a time: every different one, or if there are many, the first, the hardest and the busiest. */
export function keyBars(score, from = 0, to = score.bars.length - 1, most = MAX_BARS) {
  const seen = new Map();
  for (let i = from; i <= to; i++) { const k = same(score.bars[i]); if (!seen.has(k)) seen.set(k, { i, twins: [] }); else seen.get(k).twins.push(i); }
  const list = [...seen.values()].filter(({ i }) => score.bars[i].notes.length); if (list.length <= most) return list;
  const hard = score.report?.hardest?.bar; const picked = new Set([list[0], list.find((x) => x.i === hard || x.twins.includes(hard))].filter(Boolean));
  for (const x of [...list].sort((a, b) => score.bars[b.i].notes.length - score.bars[a.i].notes.length)) if (picked.size < most) picked.add(x);
  return list.filter((x) => picked.has(x));
}

/** The bars to loop for the hard part: the ones the writer named, by the numbers on the page, or else what the fingering says. */
export function hardBars(item, score) {
  const end = score.bars.length - 1; const fit = (x) => Math.min(end, Math.max(0, x));
  if (item.hard) return item.hard.map((x) => fit(x - barNo(score, 0)));
  const h = score.report?.hardest; const b = fit(h?.bar ?? 0);
  return [h && h.from !== h.to ? fit(b - 1) : b, b];
}

/** item is the lesson, score its annotated tab, working the tempo the player is at. from and to narrow it to a few bars. */
export function walkSteps(item, score, { working = item.bpm, from = 0, to = score.bars.length - 1 } = {}) {
  const part = from > 0 || to < score.bars.length - 1; const one = score.bars.length === 1; const steps = [];
  const slow = Math.min(working, Math.max(40, Math.round(working * 0.6)));
  const range = from === to ? `bar ${barNo(score, from)}` : `bars ${barNo(score, from)} to ${barNo(score, to)}`;
  const fits = Math.max(2, Math.floor(MAX_LISTEN / ((score.beats * 60) / item.goal))); const end = Math.min(to, from + fits - 1);
  const hear = `${part ? `Here ${from === to ? 'is' : 'are'} ${range}` : end < to ? `Here are the first ${end + 1} bars` : 'Here it is'} at full speed, ${item.goal} beats a minute.`;
  steps.push({ id: 'hear', title: part ? 'Full speed' : 'The idea', say: [!part && (item.why ?? item.note), !part && item.warn, !part && item.listen && `Listen for this: ${item.listen}`, hear].filter(Boolean).map(stopped).join(' '), from, to: end, bpm: item.goal, turns: ['hear'], band: true });
  let wasLeft = null; let wasFrets = null; let wasRight = null;
  keyBars(score, from, to, item.span ? MAX_SECTION : MAX_BARS).forEach(({ i, twins }, n) => {
    const { chord } = score.bars[i]; const again = twins.slice(0, 3).map((x) => barNo(score, x));
    const head = one ? 'The one bar there is.' : `Bar ${barNo(score, i)}${chord ? `, on ${chordWords(chord)}` : ''}.${again.length ? ` ${again.length > 1 ? `Bars ${last(again, 'and')} are` : `Bar ${again[0]} is`} the same.` : ''}`;
    const left = leftWords(score, i); const frets = JSON.stringify(score.bars[i].notes.filter((n) => n.f > 0).map((n) => [n.s, n.f, n.l]).sort()); const right = rightWords(score, score.bars[i]);
    steps.push({ id: `bar-${i + 1}`, title: `Bar ${barNo(score, i)}`, say: [head, left !== wasLeft ? left : frets === wasFrets ? 'Left hand as before.' : /^(Keep|Your) /.test(left) ? 'Same position on the neck.' : left, right && right === wasRight ? 'Same picking.' : right, n ? 'Watch, then you.' : 'Watch it once, then play it back while I stay quiet.'].filter(Boolean).join(' '), from: i, to: i, bpm: slow, turns: ['me', 'you', 'me', 'you'] });
    wasLeft = left; wasFrets = frets; wasRight = right;
  });
  const hard = score.report?.hardest?.cost >= 0.8 ? score.report.hardest : null;
  if (!part && (item.slip || hard)) {
    const [a, b] = hardBars(item, score);
    const spot = hard && !one && !item.hard ? explain({ ...score, report: { ...score.report, impossible: [], stretch: false } }) : '';
    steps.push({ id: 'slip', title: hard || item.hard ? 'The hard part' : 'The usual slip', say: [item.slip && `The usual slip. ${item.slip}`, spot, 'Watch, then you.'].filter(Boolean).map(stopped).join(' '), from: a, to: b, bpm: Math.max(slow, Math.round(working * 0.8)), turns: ['me', 'you'] });
  }
  steps.push({ id: 'done', title: 'Your turn', say: `Now ${part ? range : item.span ? 'the whole section' : 'the whole thing'} together, at ${working} beats a minute.`, from, to, bpm: working, turns: [] });
  return steps.map((x) => ({ ...x, say: aloud(x.say) }));
}
/** Signs a voice would stumble over, as words. */
const aloud = (t) => t.replace(/♯/g, '#').replace(/♭/g, 'b').replace(/\b[A-G](?:#|b(?![a-z]))[\w/#]*/g, (c) => (parseChord(c) ? chordWords(c) : c)).replace(/\b([A-G])#/g, '$1 sharp').replace(/\b([A-G])b(?![a-z])/g, '$1 flat').replace(/\b([A-G](?: sharp| flat)?m?7?)\/(?=[A-G])/g, '$1 over ').replace(/\s*\/\s*/g, ' or ');
const stopped = (t) => (/[.!?]["”’]?$/.test(t) ? t : `${t}.`);
