// Joins two readings of a pasted tab. Code reads the frets; Claude says when they fall. Every moment in the tab gets a
// number, the question goes out with those numbers, and only times come back, so no answer can change a fret or a string.
import { parseChord } from './theory.js';
import { makeScore } from './score.js';
import { quantise, tabbish } from './tabparse.js';

const MOST = 600; // moments in one question; past this the spacing has to do
const NAMES = { 6: ['e', 'B', 'G', 'D', 'A', 'E'], 4: ['G', 'D', 'A', 'E'] };
const columns = (cell) => [...new Set(cell.hits.map((h) => h.c))].sort((a, b) => a - b);
const snap = (x) => Math.round(x * 48) / 48;
const bad = (code) => Object.assign(new Error(code), { code });

/** Bars that are pasted twice only need timing once. same[i] is the first bar like bar i. */
export function distinct(tab) {
  const seen = new Map();
  const same = tab.cells.map((c, i) => {
    const key = `${c.to - c.from} ${c.hits.map((h) => `${h.c - c.from}:${h.s}:${h.f}:${h.tech ?? ''}`).join(' ')}`;
    if (!seen.has(key)) seen.set(key, i);
    return seen.get(key);
  });
  const ask = []; let total = 0; let end = tab.cells.length;
  for (const i of seen.values()) {
    const n = columns(tab.cells[i]).length;
    if (total + n > MOST) { end = i; break; }
    if (n) { ask.push(i); total += n; }
  }
  return { same, ask, end };
}

/** The bars as the question lists them: "bar 3, 16 wide, chord G: 1@0 E3 | 2@4 D0 B1". */
export function listBars(tab) {
  const names = NAMES[tab.strings]; const { same, ask, end } = distinct(tab);
  const note = (h) => `${{ h: 'h', p: 'p', '/': '/', '\\': '\\' }[h.tech] ?? ''}${names[h.s - 1]}${h.tech === 'x' ? 'x' : h.f}${h.tech === 'b' ? 'b' : ''}`;
  const lines = ask.map((i) => {
    const c = tab.cells[i];
    return `bar ${i + 1}, ${c.to - c.from} wide${c.chord ? `, chord ${c.chord}` : ''}: ${columns(c).map((x, k) => `${k + 1}@${x - c.from} ${c.hits.filter((h) => h.c === x).map(note).join(' ')}`).join(' | ')}`;
  });
  const order = same.slice(0, end).map((s, i) => (tab.cells[i].hits.length ? s + 1 : 'empty'));
  return `${lines.join('\n')}\n\nThe tune plays them in this order: ${order.join(' ')}`;
}

/**
 * Lays Claude's times over the frets. raw: { beats, bpm, feel, basis, why, bars: [{ bar, len, on, chord }], sections }.
 * A bar whose answer does not add up keeps the rhythm of its spacing. Throws when that would be most of them.
 */
export function applyRhythm(tab, raw, { title = 'Imported tab', bpm = null } = {}) {
  const beats = Number(raw?.beats);
  if (!Number.isInteger(beats) || beats < 2 || beats > 12 || !Array.isArray(raw.bars)) throw bad('invalid_json');
  const { same, ask, end } = distinct(tab);
  const plans = new Map();
  for (const b of raw.bars) {
    const i = Number(b?.bar) - 1; if (!ask.includes(i) || plans.has(i) || !Array.isArray(b.on)) continue;
    const on = b.on.map((x) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x * 24) / 24 : NaN));
    const len = b.len === undefined ? beats * Math.max(1, Math.ceil((Math.floor(on.at(-1)) + 1) / beats)) : Number(b.len);
    const fits = on.length === columns(tab.cells[i]).length && on.every((x, k) => x >= 0 && x < len && Math.abs(x - b.on[k]) < 0.021 && (!k || x > on[k - 1]));
    if (fits && len > 0 && len <= 64 && Number.isInteger(len * 2)) plans.set(i, { on, len, chord: typeof b.chord === 'string' ? b.chord.split(/\s+/).map((c) => parseChord(c)?.name).filter(Boolean).slice(0, 4).join(' ') || null : null });
  }
  const count = (list) => list.reduce((n, i) => n + columns(tab.cells[i]).length, 0);
  if (!plans.size || count([...plans.keys()]) < count(ask) * 0.6) throw bad('mismatch');

  const swing = raw.feel === 'swing';
  const late = (on) => (swing && on.every((x) => Number.isInteger(x * 2)) ? on.map((x) => (Number.isInteger(x) ? x : Math.floor(x) + 2 / 3)) : on);
  const events = []; const heads = []; let at = 0; let kept = 0; let beyond = 0;
  tab.cells.forEach((cell, i) => {
    const plan = i < end ? plans.get(same[i]) : null; const len = plan?.len ?? beats;
    // Only bars pasted in pieces may start between bar lines. Anything else waits for the next one, so one slip cannot shift the rest.
    if (Number.isInteger(len / beats) && at % beats) at = Math.ceil(at / beats) * beats;
    heads.push({ at, cell: i, chord: cell.chord ?? plan?.chord ?? null });
    if (plan) { const on = late(plan.on); columns(cell).forEach((c, k) => events.push({ at: snap(at + on[k]), hits: cell.hits.filter((h) => h.c === c) })); }
    else if (cell.hits.length) {
      if (i >= end) beyond++; else kept++;
      const spaced = quantise(cell.hits, cell.from, cell.to, beats);
      for (const t of [...new Set(spaced.map((n) => n.t))].sort((a, b) => a - b)) events.push({ at: snap(at + t), hits: spaced.filter((n) => n.t === t) });
    }
    at += len;
  });
  const names = new Map(); for (const s of Array.isArray(raw.sections) ? raw.sections : []) if (typeof s?.name === 'string' && s.name.trim() && Number.isInteger(s.bar)) names.set(s.bar - 1, s.name.trim().slice(0, 24));
  const bars = Array.from({ length: Math.ceil(at / beats) }, () => ({ chord: null, notes: [] }));
  for (const h of heads) {
    const bar = bars[Math.floor(h.at / beats)]; if (h.chord && !bar.chord?.split(' ').includes(h.chord)) bar.chord = [bar.chord, h.chord].filter(Boolean).join(' ');
    if (names.has(h.cell)) bar.part ??= names.get(h.cell);
  }
  events.forEach((e, k) => {
    const b = Math.floor(e.at / beats + 1e-6); const next = events[k + 1]?.at ?? at;
    for (const h of e.hits) if (!bars[b].notes.some((n) => n.s === h.s && Math.abs(n.t - snap(e.at - b * beats)) < 1e-6)) bars[b].notes.push({ t: snap(e.at - b * beats), d: Math.max(0.125, Math.min(2, snap(next - e.at))), s: h.s, f: h.f, ...(h.tech ? { tech: h.tech } : {}), ...(h.by ? { by: h.by } : {}) });
  });
  while (bars.length > 1 && !bars.at(-1).notes.length) bars.pop();
  const speed = Math.round(Number(bpm ?? raw.bpm)) || 90;
  return {
    score: makeScore({ title, inst: tab.inst, beats, bpm: Math.min(280, Math.max(40, speed)), bars, tuning: tab.tuning, capo: tab.capo, rhythm: 'claude', source: 'tab', ...(swing ? { swing: true } : {}) }),
    basis: ['song', 'marks', 'style'].includes(raw.basis) ? raw.basis : 'style',
    why: typeof raw.why === 'string' ? raw.why.trim().slice(0, 240) : '',
    kept, beyond, of: tab.cells.filter((c) => c.hits.length).length,
  };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What the player should know about a rhythm Claude worked out. */
export function rhythmWords({ basis, why, kept, beyond, of, left }) {
  return [{ song: 'Claude says it knows this tune and used its rhythm.', marks: 'Claude followed the rhythm marks in the paste.' }[basis] ?? 'Claude did not know this tune, so the rhythm is an informed guess.',
    why, kept > 0 && `${kept} of ${plural(of, 'bar')} did not add up, so ${kept === 1 ? 'it keeps' : 'they keep'} the spacing.`,
    beyond > 0 && `This is more tab than Claude can take at once, so the last ${plural(beyond, 'bar')} ${beyond === 1 ? 'keeps' : 'keep'} the spacing.`,
    left > 0 && `${plural(left, 'line')} of the paste looked like tab but could not be used.`, 'The notes are exactly as pasted.'].filter(Boolean).join(' ');
}

// --- tabs whose lines have come apart ---

/** The paste with its lines numbered, for asking which line is which string. */
export const numberLines = (text) => text.split(/\r?\n/).map((l, i) => (l.trim() ? `${i + 1}: ${l.slice(0, 240)}` : null)).filter(Boolean).join('\n');
export const looksTorn = (text) => text.split(/\r?\n/).filter(tabbish).length >= 4;

/**
 * Puts a torn tab back together from line numbers alone. raw: { systems: [{ strings: [[line, ...], ...], chords: line | null }] },
 * thinnest string first, with the pieces of a wrapped line in order. The characters all come from the paste.
 */
export function joinLines(text, raw) {
  const lines = text.split(/\r?\n/); const used = new Set(); const out = [];
  const capo = lines.find((l) => /capo/i.test(l)); if (capo) out.push(capo, '');
  if (!Array.isArray(raw?.systems) || !raw.systems.length) throw bad('unreadable');
  const count = raw.systems[0]?.strings?.length;
  if (count !== 6 && count !== 4) throw bad('unreadable');
  for (const sys of raw.systems) {
    if (sys?.strings?.length !== count) throw bad('unreadable');
    const rows = sys.strings.map((ids) => {
      if (!Array.isArray(ids) || !ids.length) throw bad('unreadable');
      return ids.map((id) => {
        const l = lines[id - 1];
        if (!Number.isInteger(id) || l === undefined || !/[-—–|]/.test(l) || used.has(id)) throw bad('unreadable');
        used.add(id); return l.trim();
      }).join('');
    });
    const above = Number.isInteger(sys.chords) && !used.has(sys.chords) ? lines[sys.chords - 1] ?? '' : '';
    const wide = Math.max(...rows.map((r) => r.length));
    out.push(above, ...rows.map((r) => (r.endsWith('|') ? r : r.padEnd(wide, '-'))), '');
  }
  return { text: out.join('\n'), left: lines.filter((l, i) => tabbish(l) && !used.has(i + 1)).length };
}
