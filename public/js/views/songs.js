import { h, fill } from '../ui/dom.js';
import { SONGS, TAB_SITES } from '../content/songs.js';
import { PATTERNS, pickProgression, bassLine } from '../music/score.js';
import { detectKind, parseTab, extractChords, parseCapo } from '../music/tabparse.js';
import { annotate } from '../music/fingering.js';
import { coachProblem } from '../coach/coach.js';

const EXAMPLE = `[Verse]
G        C        G        G
Paste the words with chords above them
G        Em       D7       D7
or paste a six-line tab instead`;

export function songsView(app) {
  const { inst, store } = app;
  const list = h('ul', { class: 'songs' });
  function draw() {
    const row = (id, title, meta, extra) => h('li', {}, h('button', { type: 'button', class: 'song', onclick: () => app.open(id) }, h('strong', {}, title), h('span', {}, meta)), extra);
    const mine = store.songs.filter((x) => x.kind === 'chart' || x.inst === inst);
    const level = { 1: 'Gentle', 2: 'Middling', 3: 'Busy' };
    fill(list,
      mine.map((x) => row(x.id, x.title, x.kind === 'chart' ? `Your chord chart, ${x.chords.length} bars` : x.kind === 'coach' ? 'Written by the coach' : 'Your tab', h('button', { type: 'button', class: 'quiet', 'aria-label': `Remove ${x.title}`, onclick: () => { store.removeSong(x.id); draw(); app.toast(`Removed ${x.title}.`, { action: ['Undo', () => { store.addSong(x); draw(); }] }); } }, 'Remove'))),
      SONGS.map((x) => row('s-' + x.id, x.title, `${x.credit}. ${level[x.level]}, key of ${x.key}, ${x.bpm} beats a minute`)));
  }
  draw();

  // --- import ---
  const box = h('textarea', { id: 'tab-text', rows: 9, spellcheck: 'false', autocapitalize: 'off', placeholder: EXAMPLE, oninput: look });
  const title = h('input', { id: 'tab-title', type: 'text', maxlength: 60, placeholder: 'Untitled', autocomplete: 'off' });
  const bpm = h('input', { id: 'tab-bpm', type: 'number', min: 40, max: 220, value: 90, inputmode: 'numeric' });
  const pattern = h('select', { id: 'tab-pattern' }, Object.entries(PATTERNS).map(([k, p]) => h('option', { value: k }, p.name))); pattern.value = 'travis';
  const patternRow = h('label', { class: 'field' }, h('span', {}, 'Picking pattern'), pattern);
  const report = h('p', { class: 'report', role: 'status' });
  const save = h('button', { type: 'button', class: 'big', id: 'tab-save', disabled: true, onclick: add }, 'Add and play');
  let ready = null;
  function look() {
    const text = box.value; ready = null; save.disabled = true;
    const kind = text.trim() ? detectKind(text) : null;
    patternRow.hidden = kind !== 'chords' || inst === 'bass';
    if (!text.trim()) { report.textContent = ''; return; }
    if (!kind) { report.textContent = 'No tab or chords in there that I can read yet.'; return; }
    const capo = parseCapo(text);
    if (kind === 'chords') {
      const chords = extractChords(text);
      if (!chords.length) { report.textContent = 'That looks like a chord sheet, but I could not find any chords I know.'; return; }
      ready = { kind: 'chart', chords, capo };
      report.textContent = `Found ${chords.length} chords: ${[...new Set(chords)].slice(0, 8).join(', ')}. I will give each one a bar, so check that against the recording.${capo ? ` Capo at fret ${capo}.` : ''}`;
    } else {
      const score = parseTab(text, { title: title.value || 'Imported tab', bpm: Number(bpm.value) || 90 });
      if (!score?.bars?.length) { report.textContent = 'That looks like tab, but the lines do not match up. Paste it with its line breaks.'; return; }
      const a = annotate(score); const notes = score.bars.reduce((n, b) => n + b.notes.length, 0);
      const bad = a.report.impossible.length;
      ready = { kind: 'tab', inst: score.inst, score };
      report.textContent = `Read ${score.bars.length} bars and ${notes} notes for ${score.inst}. Plain tab does not carry rhythm, so the timing is worked out from the spacing.${bad ? ` Bar ${a.report.impossible[0].bar + 1} has a stretch no hand can make, so the tab may be wrong there.` : ''}`;
    }
    save.disabled = false;
  }
  function add() {
    if (!ready) return;
    const song = { id: 'u' + Date.now().toString(36), title: title.value.trim() || (ready.kind === 'tab' ? 'Imported tab' : 'Chord chart'), bpm: Math.min(220, Math.max(40, Number(bpm.value) || 90)), ...ready, ...(ready.kind === 'chart' ? { pattern: pattern.value } : {}) };
    store.addSong(song);
    if (song.kind === 'tab' && song.inst !== inst) app.setInstrument(song.inst);
    app.open(song.id);
  }

  // --- search ---
  const q = h('input', { id: 'tab-search', type: 'search', placeholder: 'Freight Train', autocomplete: 'off', oninput: links });
  const out = h('p', { class: 'sites' });
  function links() { const v = q.value.trim(); fill(out, v ? TAB_SITES.map((t) => h('a', { href: t.url(v), target: '_blank', rel: 'noopener noreferrer' }, `Look on ${t.name}`)) : 'Type a title to get links.'); }
  links();

  // --- coach writes one ---
  const ask = h('input', { id: 'piece-ask', type: 'text', maxlength: 300, placeholder: 'Eight easy bars in G with a walk down to E minor', autocomplete: 'off' });
  const askSay = h('p', { class: 'report', role: 'status' });
  const askGo = h('button', { type: 'button', id: 'piece-go', onclick: write }, 'Write it');
  let busy = null;
  async function write() {
    if (!ask.value.trim()) { ask.focus(); return; }
    if (busy) { busy.abort(); return; }
    busy = new AbortController(); askGo.textContent = 'Stop'; askSay.textContent = 'Writing. This takes a little while.';
    try {
      const { score, tip, checked } = await app.coach.compose(ask.value, inst, app.levelWords(), busy.signal);
      const song = store.addSong({ id: 'u' + Date.now().toString(36), kind: 'coach', inst, title: score.title, bpm: score.bpm, note: tip, score, warn: checked.dropped || checked.outside ? `Checked by the app: ${[checked.dropped && `${checked.dropped} impossible note${checked.dropped === 1 ? '' : 's'} removed`, checked.outside && `${checked.outside} of ${checked.total} notes outside ${checked.key}, which may be on purpose`].filter(Boolean).join(', ')}.` : null });
      app.open(song.id);
    } catch (e) { askSay.textContent = busy.signal.aborted ? 'Stopped.' : coachProblem(e); }
    busy = null; askGo.textContent = 'Write it';
  }

  const el = h('div', { class: 'songsview' },
    h('div', { class: 'marquee' }, h('h1', {}, 'Songs')),
    h('div', { class: 'guard two' },
      h('section', {}, h('h2', {}, inst === 'bass' ? 'Play the bass part' : 'Pick one'), list),
      h('section', { class: 'import' },
        h('h2', {}, 'Bring your own'),
        h('p', {}, 'Paste a tab or a chord sheet. You get finger positions, a picking pattern and a band. Tab sites don’t let apps copy from them, so the copying is yours to do.'),
        h('label', { class: 'field' }, h('span', {}, 'Find a tab'), q), out,
        h('label', { class: 'field' }, h('span', {}, 'Tab or chords'), box),
        h('div', { class: 'fields' }, h('label', { class: 'field' }, h('span', {}, 'Title'), title), h('label', { class: 'field short' }, h('span', {}, 'Tempo'), bpm), patternRow),
        report, save,
        app.coach.provider && h('div', { class: 'compose' }, h('h2', {}, 'Have the coach write one'), h('p', {}, 'Claude drafts it. The app then checks that every note exists, fits the key and can be reached by a human hand.'), h('label', { class: 'field' }, h('span', {}, 'What would help you?'), ask), askGo, askSay))));
  look();
  return { el, hints: ['open Red River Valley', 'open Back Porch Roll', 'today'], context: () => ({ screen: 'songs', instrument: inst }), run: () => false };
}

/** A saved song turned into something the practice screen can play. */
export function customItem(song, inst) {
  if (song.kind === 'chart') {
    const guitar = pickProgression(song.chords, { pattern: song.pattern ?? 'travis', title: song.title, bpm: song.bpm });
    const bass = bassLine(song.chords, { title: song.title, bpm: song.bpm });
    return { id: song.id, song, title: song.title, score: inst === 'bass' ? bass : guitar, band: [inst === 'bass' ? guitar : bass], goal: song.bpm, bpm: Math.max(40, Math.round(song.bpm * 0.7)), note: song.capo ? `Capo at fret ${song.capo}.` : null, warn: 'One bar per chord, guessed from the sheet. Check it against the recording.', built: true };
  }
  return { id: song.id, title: song.title, score: song.score, band: [], goal: song.bpm, bpm: Math.max(40, Math.round(song.bpm * 0.7)), note: song.note ?? (song.score.capo ? `Capo at fret ${song.score.capo}.` : null), warn: song.kind === 'tab' ? 'The rhythm is estimated from the spacing of the tab. Trust your ear over it.' : song.warn };
}
