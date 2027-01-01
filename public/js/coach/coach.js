// The AI coach. It chooses words; the app's own engine chooses frets.
// Every command, chord and note it returns is checked before anything is shown or played.
import { parseChord, scaleNotes, pitchClass, KEYS, mod } from '../music/theory.js';
import { makeScore } from '../music/score.js';
import { annotate } from '../music/fingering.js';
import { parseCommand } from '../voice/commands.js';
import { readTab } from '../music/tabparse.js';
import { applyRhythm, joinLines, listBars, looksTorn, numberLines } from '../music/rhythm.js';
import { QUESTIONS } from './prompt.js';

const SAFE = new Set(['tempo', 'nudge', 'speed', 'loop', 'loopHard', 'section', 'parts', 'toggle', 'timing', 'easier', 'chord', 'scale', 'key', 'jam', 'open']);

export class Coach {
  constructor() { this.provider = null; this.ready = this.find(); }
  async find() {
    if (globalThis.claude?.use) {
      const sample = await globalThis.claude.use('sample');
      if (sample) this.provider = { name: 'hosted', run: (mode, body, signal, onText) => { const q = QUESTIONS[mode]; return sample.json(q.prompt(body), { cache: false, signal, ...(q.tier === 'default' ? {} : { modelTier: q.tier }), ...(onText ? { onText: ({ text }) => onText(text) } : {}) }); } };
      return this.provider;
    }
    try {
      const r = await fetch('api/coach', { method: 'GET' });
      if (r.ok && (await r.json()).ready) {
        this.provider = { name: 'server', run: async (mode, body, signal) => {
          const res = await fetch('api/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode, ...body }), signal });
          const data = await res.json().catch(() => null);
          if (!res.ok) throw { code: data?.code ?? 'upstream_error' };
          return data;
        } };
      }
    } catch { /* no server: the rest of the app does not need one */ }
    return this.provider;
  }
  async ask(question, context, signal) { return checkAnswer(await this.provider.run('ask', { question, context }, signal)); }
  /**
   * A pasted tab with its rhythm worked out. The frets come from the paste and only the timing comes from Claude.
   * step(what, done, of) reports progress: 'lines' while a torn tab is put together, then 'rhythm'.
   */
  async readTab(text, { title, bpm = null, hint = '' }, signal, step = () => {}) {
    let tab = readTab(text); let source = text; let left = tab?.left ?? 0;
    if ((!tab || left > tab.strings) && looksTorn(text)) {
      step('lines');
      try {
        const joined = joinLines(text, await this.provider.run('lines', { text: numberLines(text) }, signal));
        const better = readTab(joined.text);
        if (better && (!tab || joined.left < left)) { tab = better; source = joined.text; left = joined.left; }
      } catch (e) { if (!tab) throw e; } // the part that could be read is still worth timing
    }
    if (!tab) throw { code: 'unreadable' };
    const bars = listBars(tab); const of = (bars.match(/^bar /gm) ?? []).length;
    step('rhythm', 0, of);
    const raw = await this.provider.run('rhythm', { text: source, title, hint, inst: tab.inst, bars }, signal, (t) => step('rhythm', (t.match(/"on"/g) ?? []).length, of));
    return { ...applyRhythm(tab, raw, { title: title || 'Imported tab', bpm }), text: source, left };
  }
  async compose(request, inst, level, signal, style = 'fingers') { return checkPiece(await this.provider.run('compose', { request, inst, level, style }, signal), inst, style); }
}

export function checkAnswer(raw) {
  const say = typeof raw?.say === 'string' ? raw.say.trim().slice(0, 900) : '';
  if (!say) throw { code: 'invalid_json' };
  const list = (x) => (Array.isArray(x) ? x.filter((v) => typeof v === 'string') : []);
  const commands = list(raw.commands).map((text) => ({ text, command: parseCommand(text) })).filter((c) => c.command && SAFE.has(c.command.type)).slice(0, 3);
  const chords = [...new Set(list(raw.chords).map((c) => parseChord(c)?.name).filter(Boolean))].slice(0, 4);
  return { say, commands, chords };
}

/** Throws when a generated piece is unusable; otherwise returns it with a plain report of what was checked. */
const HANDS = { strum: 'strum', flat: 'pick', lead: 'pick' };
export function checkPiece(raw, inst, style = 'fingers') {
  const strings = inst === 'bass' ? 4 : 6;
  if (!Array.isArray(raw?.bars) || !raw.bars.length) throw { code: 'invalid_json' };
  let dropped = 0;
  const bars = raw.bars.slice(0, 12).map((b) => {
    const seen = new Set();
    const notes = [];
    for (const n of Array.isArray(b?.notes) ? b.notes : []) {
      const t = Math.round(Number(n?.beat) * 4) / 4; const s = Number(n?.string); const f = Number(n?.fret);
      const ok = t >= 0 && t < 4 && Number.isInteger(s) && s >= 1 && s <= strings && Number.isInteger(f) && f >= 0 && f <= 15 && !seen.has(`${t}:${s}`);
      if (!ok) { dropped++; continue; }
      seen.add(`${t}:${s}`);
      notes.push({ t, s, f, d: 0.5 });
    }
    return { chord: parseChord(b?.chord)?.name ?? null, notes };
  });
  const score = annotate(makeScore({
    inst, bars, ...(inst === 'guitar' && HANDS[style] ? { hand: HANDS[style] } : {}), title: String(raw.title ?? 'New piece').slice(0, 60), bpm: Math.min(240, Math.max(40, Math.round(Number(raw.bpm)) || 72)), source: 'coach',
  }));
  const total = bars.reduce((s, b) => s + b.notes.length, 0);
  if (total < 4) throw { code: 'invalid_json' };
  if (score.report.impossible.length) throw { code: 'unplayable', bar: score.report.impossible[0].bar + 1 };
  const key = KEYS.find((k) => pitchClass(k) === pitchClass(String(raw.key ?? '').replace(/m.*$/, ''))) ?? null;
  const minor = /m(in|$)/.test(String(raw.key ?? ''));
  let outside = 0;
  if (key) {
    const scale = scaleNotes(key, minor ? 'minor' : 'major').map((n) => n.pc);
    for (const b of score.bars) {
      const tones = b.chord ? parseChord(b.chord).tones.map((t) => t.pc) : [];
      for (const n of b.notes) { const pc = mod(score.tuning[n.s - 1] + n.f, 12); if (!scale.includes(pc) && !tones.includes(pc)) outside++; }
    }
  }
  return { score, tip: typeof raw.tip === 'string' ? raw.tip.slice(0, 300) : '', checked: { total, dropped, outside, key: key ? key + (minor ? ' minor' : ' major') : null } };
}

export const coachProblem = (e) => ({
  not_granted: 'Claude is switched off for this page. Everything else still works.',
  sampling_disabled: 'Claude is not available on this account. Everything else still works.',
  rate_limited: 'Claude is busy or you have hit your usage limit. Try again in a few minutes.',
  invalid_json: 'The answer came back garbled. Ask again.',
  mismatch: 'Claude’s timing did not match the notes in this tab, so it was thrown away. Try once more, or keep the rhythm from the spacing.',
  unreadable: 'Neither the app nor Claude could line this tab up. Copy it again with its line breaks.',
  prompt_too_large: 'That is too much tab for one go. Paste one section at a time.',
  unplayable: `The piece had a stretch no hand can make in bar ${e?.bar ?? '?'}, so it was thrown away. Ask again.`,
  refused: 'Claude would not answer that one. Try asking it another way.',
  session_expired: 'Sign in to Claude again, then ask once more.',
}[e?.code] ?? 'The coach did not answer. Check your connection and ask again.');
