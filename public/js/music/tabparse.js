// Reads what people paste from public tab sites: ASCII tab, chords over lyrics, ChordPro and bar charts.
import { TUNINGS, parseChord, pitchClass, mod } from './theory.js';
import { makeScore } from './score.js';

const TAB_LINE = /^\s*(?:[A-Ga-g][#b]?\s*)?[|:\]]?[-—–0-9hpbrstxXvV~/\\()<>^*=.|: ]{6,}$/;
const isTabLine = (l) => TAB_LINE.test(l) && (l.match(/[-—–]/g) ?? []).length >= 4;

const CHORD_TOKEN = /^\(?[A-G][#b]?(?:maj|min|m|M|sus|add|dim|aug|[0-9]|\+|°|-)*(?:\([^)]*\))?(?:\/[A-G][#b]?)?\)?\*?$/;
const cleanChord = (t) => parseChord(t.replace(/[()*]/g, ''))?.name ?? null;

export function detectKind(text) {
  const lines = text.split(/\r?\n/);
  if (lines.filter(isTabLine).length >= 4) return 'tab';
  if (extractChords(text).length >= 2) return 'chords';
  return null;
}

export function parseCapo(text) {
  const m = /capo\s*(?:on\s*|at\s*|:|=)?\s*(?:the\s*)?(?:fret\s*)?(\d{1,2})/i.exec(text);
  return m ? Number(m[1]) : 0;
}

/** ASCII tab to score. Rhythm is read from the spacing, so it is an estimate and is flagged as one. */
export function parseTab(text, { title = 'Imported tab', beats = 4, bpm = 80 } = {}) {
  const lines = text.replace(/\t/g, '    ').split(/\r?\n/);
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    if (!isTabLine(lines[i])) continue;
    let j = i;
    while (j < lines.length && isTabLine(lines[j])) j++;
    const count = j - i;
    if (count >= 4) {
      const size = count % 6 === 0 ? 6 : count % 4 === 0 ? 4 : count >= 6 ? 6 : 4;
      for (let k = i; k + size <= j; k += size) blocks.push({ rows: lines.slice(k, k + size), above: k === i ? lines[i - 1] ?? '' : '' });
    }
    i = j;
  }
  if (!blocks.length) return null;
  const strings = blocks[0].rows.length;
  const inst = strings === 4 ? 'bass' : 'guitar';
  const tuning = readTuning(blocks[0].rows, inst);
  const bars = [];
  for (const block of blocks) {
    if (block.rows.length !== strings) continue;
    const rows = block.rows.map((r) => r.replace(/[—–]/g, '-'));
    const starts = rows.map((r) => /^\s*(?:[A-Ga-g][#b]?\s*)?/.exec(r)[0].length);
    const start = Math.max(...starts);
    const width = Math.max(...rows.map((r) => r.length));
    const isBar = (c) => rows.filter((r) => r[c] === '|').length >= Math.ceil(strings * 0.7);
    const edges = [];
    for (let c = start; c < width; c++) if (isBar(c)) edges.push(c);
    if (!edges.length || edges[0] > start + 1) edges.unshift(start - 1);
    if (width - 1 - edges.at(-1) > 3) edges.push(width);
    const chordsAbove = [...block.above.matchAll(/\S+/g)].map((m) => ({ at: m.index, name: CHORD_TOKEN.test(m[0]) ? cleanChord(m[0]) : null })).filter((c) => c.name);
    for (let e = 0; e + 1 < edges.length; e++) {
      const from = edges[e] + 1;
      const to = edges[e + 1];
      if (to - from < 2) continue;
      const hits = [];
      rows.forEach((row, si) => {
        for (let c = from; c < to; c++) {
          const ch = row[c];
          if (/[0-9]/.test(ch ?? '')) {
            const two = /[0-9]/.test(row[c + 1] ?? '') && c + 1 < to && Number(ch + row[c + 1]) <= 24;
            const f = Number(two ? ch + row[c + 1] : ch);
            const before = row[c - 1];
            const tech = 'hp/\\'.includes(before ?? ' ') && before !== undefined ? before : null;
            const hit = { c, s: si + 1, f, tech };
            hits.push(hit);
            if (two) c++;
            // 7b9 is one note, bent from the seventh fret until it sounds like the ninth.
            const bend = /^b(\d{1,2})?(?:r\d{0,2})?/.exec(row.slice(c + 1, to));
            if (bend) { hit.tech = 'b'; hit.by = Math.min(3, Math.max(1, bend[1] ? Number(bend[1]) - f : 2)); c += bend[0].length; }
          } else if (/[xX]/.test(ch ?? '')) hits.push({ c, s: si + 1, f: 0, tech: 'x' });
        }
      });
      const chord = chordsAbove.filter((c) => c.at >= from - 2 && c.at < to).map((c) => c.name).join(' ') || null;
      bars.push({ chord, notes: quantise(hits, from, to, beats) });
    }
  }
  while (bars.length && !bars.at(-1).notes.length) bars.pop();
  if (!bars.some((b) => b.notes.length)) return null;
  return makeScore({ title, inst, beats, bpm, bars, tuning, capo: parseCapo(text), rhythm: 'estimated', source: 'tab' });
}

function readTuning(rows, inst) {
  const base = TUNINGS[inst];
  const names = rows.map((r) => /^\s*([A-Ga-g][#b]?)/.exec(r)?.[1]);
  if (names.some((n) => !n)) return base;
  // Move each string to the nearest pitch with the written name, so "D" on the low string means drop D.
  return base.map((m, i) => {
    const pc = pitchClass(names[i][0].toUpperCase() + names[i].slice(1));
    const diff = mod(pc - m + 6, 12) - 6;
    return m + diff;
  });
}

function quantise(hits, from, to, beats) {
  if (!hits.length) return [];
  const cols = [...new Set(hits.map((h) => h.c))].sort((a, b) => a - b);
  const width = to - from;
  let best = null;
  for (const per of [2, 4, 3, 6, 12]) {
    const slots = per * beats;
    for (const lead of [0, 1, 2]) {
      if (cols[0] - from < lead) continue;
      const step = (width - lead) / slots;
      if (step < (per > 4 ? 2 : 0.9)) continue;
      const placed = cols.map((c) => (c - from - lead) / step);
      const err = placed.reduce((a, p) => a + Math.abs(p - Math.round(p)), 0) / cols.length;
      if (per > 4 && err > 0.02) continue; // eighths mixed with triplets: only believed when every column agrees
      const idx = placed.map((p) => Math.min(slots - 1, Math.round(p)));
      const collisions = idx.length - new Set(idx).size;
      const cost = err + collisions * 0.5 + ({ 2: 0, 4: 0.06, 3: 0.12, 6: 0.03, 12: 0.04 })[per];
      if (!best || cost < best.cost) best = { cost, per, at: new Map(cols.map((c, i) => [c, idx[i] / per])) };
    }
  }
  if (!best) best = { per: 4, at: new Map(cols.map((c) => [c, Math.round(((c - from) / width) * beats * 4) / 4])) };
  const times = [...new Set(best.at.values())].sort((a, b) => a - b);
  const notes = [];
  for (const h of hits) {
    const t = best.at.get(h.c);
    if (notes.some((n) => n.t === t && n.s === h.s)) continue;
    const next = times.find((x) => x > t) ?? beats;
    notes.push({ t, d: Math.max(0.25, Math.min(2, next - t)), s: h.s, f: h.f, ...(h.tech ? { tech: h.tech } : {}), ...(h.by ? { by: h.by } : {}) });
  }
  return notes;
}

/** Ordered chord names from ChordPro, a bar chart, or chords written over lyrics. */
export function extractChords(text) {
  const inline = [...text.matchAll(/\[([A-G][^\]\s]{0,9})\]/g)].map((m) => cleanChord(m[1])).filter(Boolean);
  if (inline.length >= 2) return inline;
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const tokens = line.replace(/[|:,–—-]+(?=\s|$)|[|:,]/g, ' ').split(/\s+/).filter(Boolean).filter((t) => t !== '%' && t !== '/' && !/^x\d+$/i.test(t));
    if (!tokens.length) continue;
    const chords = tokens.map((t) => (CHORD_TOKEN.test(t) ? cleanChord(t) : null));
    const good = chords.filter(Boolean).length;
    if (good && good / tokens.length >= 0.6) out.push(...chords.filter(Boolean));
  }
  return out;
}

/** Score back to ASCII tab, for copying out. */
export function toAscii(score) {
  const names = score.inst === 'bass' ? ['G', 'D', 'A', 'E'] : ['e', 'B', 'G', 'D', 'A', 'E'];
  // Each bar gets the coarsest grid its notes fit on: halves, thirds, quarters, or a mix with triplets.
  const grid = (b) => [2, 3, 4, 6, 12].find((per) => b.notes.every((n) => Math.abs(n.t * per - Math.round(n.t * per)) < 1e-6)) ?? 12;
  const cell = 2;
  const out = [];
  for (let i = 0; i < score.bars.length; i += 2) {
    const chunk = score.bars.slice(i, i + 2);
    const pers = chunk.map(grid);
    const widths = pers.map((per) => score.beats * per * cell + 1);
    out.push('   ' + chunk.map((b, k) => (b.chord ?? '').padEnd(widths[k] + 1)).join('').trimEnd());
    names.forEach((name, si) => {
      const cells = chunk.map((b, bi) => {
        const per = pers[bi]; const row = Array(widths[bi]).fill('-');
        for (const n of b.notes) if (n.s === si + 1) {
          const at = Math.round(n.t * per) * cell + 1;
          const txt = n.tech === 'x' ? 'x' : String(n.f);
          if (n.tech && 'hp/\\'.includes(n.tech)) row[at - 1] = n.tech;
          for (let k = 0; k < txt.length; k++) row[at + k] = txt[k];
        }
        return row.join('');
      });
      out.push(`${name}|${cells.join('|')}|`);
    });
    out.push('');
  }
  return out.join('\n').trimEnd();
}
