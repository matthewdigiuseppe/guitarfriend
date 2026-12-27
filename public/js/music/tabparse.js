// Reads what people paste from public tab sites: ASCII tab, chords over lyrics, ChordPro and bar charts.
import { TUNINGS, parseChord, pitchClass, mod } from './theory.js';
import { makeScore } from './score.js';

const TAB_LINE = /^\s*(?:[A-Ga-g][#b]?\s*)?[|:\]]?[-—–0-9hpbrstxXvV~/\\()<>^*=.|: ]{4,}$/;
// A bar with one note in it can be as short as "B|-1-|".
const isTabLine = (l) => TAB_LINE.test(l) && (l.match(/[-—–]/g) ?? []).length >= 2;

const CHORD_TOKEN = /^\(?[A-G][#b]?(?:maj|min|m|M|sus|add|dim|aug|[0-9]|\+|°|-)*(?:\([^)]*\))?(?:\/[A-G][#b]?)?\)?\*?$/;
const cleanChord = (t) => parseChord(t.replace(/[()*]/g, ''))?.name ?? null;

export function detectKind(text) {
  const lines = text.split(/\r?\n/);
  if (lines.filter(isTabLine).length >= 4) return 'tab';
  if (extractChords(text).length >= 2) return 'chords';
  return null;
}

/** The first line above the tab that reads like a title. */
export function guessTitle(text) {
  const pro = /^\s*\{\s*(?:title|t)\s*:\s*([^}]{2,60})\}/im.exec(text); if (pro) return pro[1].trim(); // ChordPro says so itself
  for (const l of text.split(/\r?\n/).map((x) => x.trim()).filter(Boolean)) {
    if (tabbish(l) || isTabLine(l)) return '';
    const name = l.replace(/^(?:song|title)\s*:\s*/i, '').replace(/\s*[-–—,(]*\s*(?:tabs?|tabbed|transcribed|arranged)\s*(?:by\b.*)?\)?$/i, '').trim();
    if (/[a-z]{2}/i.test(name) && name.length <= 60 && !/https?:|www\.|capo|tuning|^[[{]|^(?:artist|album|tabbed|tab by|difficulty|key|tempo|bpm)\b/i.test(name) && !extractChords(l).length) return name;
  }
  return '';
}

export function parseCapo(text) {
  const m = /capo\s*(?:on\s*|at\s*|:|=)?\s*(?:the\s*)?(?:fret\s*)?(\d{1,2})/i.exec(text);
  return m ? Number(m[1]) : 0;
}

/** ASCII tab to score. Rhythm is read from the spacing, so it is an estimate and is flagged as one. */
export function parseTab(text, options = {}) {
  const tab = readTab(text);
  return tab && spacedScore(tab, options);
}
export function spacedScore(tab, { title = 'Imported tab', beats = 4, bpm = 80 } = {}) {
  return makeScore({ title, inst: tab.inst, beats, bpm, bars: tab.cells.map((c) => ({ chord: c.chord, notes: quantise(c.hits, c.from, c.to, beats) })), tuning: tab.tuning, capo: tab.capo, rhythm: 'estimated', source: 'tab' });
}

const NAME = /^\s*(?:[A-Ga-g][#b]?\s*)?/;
/** "| x2" and other remarks after the last bar line are not music. */
const trim = (row) => {
  const end = row.lastIndexOf('|');
  return end > 0 && NAME_OR_BAR.test(row) && (row.slice(0, end).match(/[-—–]/g) ?? []).length >= 3 && !/-{2}/.test(row.slice(end)) && /[^-|\s]/.test(row.slice(end)) ? row.slice(0, end + 1) : row;
};
const NAME_OR_BAR = /^\s*(?:[A-Ga-g][#b]?\s*)?[|:\]-]/;
/** A line somebody meant as tab, whether or not it can be lined up with its neighbours. */
export const tabbish = (l) => (l.match(/[-—–]/g) ?? []).length >= 3 && /[|\d]/.test(l) && !/[a-z]{4,}/i.test(trim(l).replace(/^.*?[|]/, ''));

/** Some phones copy a whole tab as one long line. Start a new one at every string name. */
const unroll = (text) => (/[eE]\|-.*\|\s*[Bb]\|-/.test(text) ? text.replace(/\|\s*(?=[A-Ga-g][#b]?\|-)/g, '|\n') : text);

/** A narrow window wraps every string onto two lines or more. When they all broke the same way, put them back. */
const NAMED = /^\s*[A-Ga-g][#b]?\s*[|:\]-]/;
const REST = /^[-—–0-9hpbrsxX~/\\()<>^*=.|: ]*[-—–|][-—–0-9hpbrsxX~/\\()<>^*=.|: ]*$/;
function unwrap(lines) {
  const out = [];
  for (let i = 0; i < lines.length;) {
    const groups = []; let j = i;
    for (; j < lines.length; j++) {
      if (NAMED.test(lines[j]) && isTabLine(lines[j])) groups.push([lines[j].trimEnd()]);
      else if (groups.length && REST.test(lines[j])) groups.at(-1).push(lines[j].trim());
      else break;
    }
    const wrapped = groups.length >= 4 && (groups.length % 6 === 0 || groups.length % 4 === 0) && groups[0].length > 1 && groups.every((g) => g.length === groups[0].length);
    if (wrapped) out.push(...groups.map((g) => g.join(''))); else out.push(...lines.slice(i, Math.max(j, i + 1)));
    i = Math.max(j, i + 1);
  }
  return out;
}

/** Rows with the same number of bar lines in slightly different places are pushed back into line. */
function straighten(rows) {
  const cut = rows.map((r) => r.trimEnd().split('|'));
  if (cut[0].length < 2 || cut.some((c) => c.length !== cut[0].length)) return rows;
  const wide = cut[0].map((_, i) => Math.max(...cut.map((c) => c[i].length)));
  return cut.map((c) => c.map((x, i) => (i ? x.padEnd(wide[i], i === c.length - 1 && !x.trim() ? ' ' : '-') : x.padEnd(wide[0]))).join('|'));
}

/** Some strings named and some not: these are pieces of wrapped lines, and reading them as strings would put notes in the wrong place. */
const torn = (rows) => rows.some((r) => NAMED.test(r)) && rows.filter((r) => !/^\s*(?:[A-Ga-g]|\|)/.test(r)).length > 1;

/**
 * What the tab says and nothing it does not: which frets, on which strings, in which column, bar by bar.
 * left: lines that look like tab but could not be used.
 */
export function readTab(text) {
  const lines = unwrap(unroll(text).replace(/\t/g, '    ').split(/\r?\n/).map(trim));
  const blocks = []; const used = new Set();
  for (let i = 0; i < lines.length; i++) {
    if (!isTabLine(lines[i])) continue;
    let j = i;
    while (j < lines.length && isTabLine(lines[j])) j++;
    const count = j - i;
    if (count >= 4) {
      const size = count % 6 === 0 ? 6 : count % 4 === 0 ? 4 : count >= 6 ? 6 : 4;
      // Five lines that start at the thin E are a guitar tab with a string missing, not a bass.
      if (size === 6 || !/^\s*[eB]/.test(lines[i])) for (let k = i; k + size <= j; k += size) { blocks.push({ at: k, rows: lines.slice(k, k + size), above: k === i ? lines[i - 1] ?? '' : '' }); }
    }
    i = j;
  }
  if (!blocks.length) return null;
  // G D A E alone can be the lower half of a guitar tab with something written across it, so any six-string row settles it.
  const strings = Math.max(...blocks.map((b) => b.rows.length));
  const inst = strings === 4 ? 'bass' : 'guitar';
  const tuning = readTuning(blocks.find((b) => b.rows.length === strings).rows, inst);
  const cells = [];
  for (const block of blocks) {
    if (block.rows.length !== strings || torn(block.rows)) continue;
    block.rows.forEach((_, k) => used.add(block.at + k));
    const rows = straighten(block.rows.map((r) => r.replace(/[—–]/g, '-')));
    const starts = rows.map((r) => NAME.exec(r)[0].length);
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
            const last = hits.findLast((h) => h.s === si + 1);
            // Some tabs write a slide as 5s7.
            const tech = 'hp/\\'.includes(before ?? ' ') && before !== undefined ? before : before === 's' && last && last.f !== f ? (last.f < f ? '/' : '\\') : null;
            const hit = { c, s: si + 1, f, tech };
            hits.push(hit);
            if (two) c++;
            if (f === 12 && before === '<' && row[c + 1] === '>') { hit.f = 0; hit.tech = 'o'; }
            // 7b9 is one note, bent from the seventh fret until it sounds like the ninth.
            const bend = /^b(\d{1,2})?(?:r\d{0,2})?/.exec(row.slice(c + 1, to));
            if (bend) { hit.tech = 'b'; hit.by = Math.min(3, Math.max(1, bend[1] ? Number(bend[1]) - f : 2)); c += bend[0].length; }
          } else if (/[xX]/.test(ch ?? '')) hits.push({ c, s: si + 1, f: 0, tech: 'x' });
        }
      });
      const chord = chordsAbove.filter((c) => c.at >= from - 2 && c.at < to).map((c) => c.name).join(' ') || null;
      cells.push({ from, to, chord, hits });
    }
  }
  while (cells.length && !cells.at(-1).hits.length) cells.pop();
  if (!cells.some((c) => c.hits.length)) return null;
  return { inst, strings, tuning, capo: parseCapo(text), cells, left: lines.filter((l, i) => !used.has(i) && tabbish(l)).length };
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

export function quantise(hits, from, to, beats) {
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
