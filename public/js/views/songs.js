import { h, fill, calm } from '../ui/dom.js';
import { SONGS, TAB_SITES } from '../content/songs.js';
import { PATTERNS } from '../music/score.js';
import { STRUMS } from '../music/strum.js';
import { WAYS, songRef } from '../content/find.js';
import { detectKind, readTab, spacedScore, extractChords, parseCapo, guessTitle } from '../music/tabparse.js';
import { looksTorn } from '../music/rhythm.js';
import { MAX_FILE, readTextFile } from '../music/textfile.js';
import { rhythmButton, showWhenFree, timedSong } from './rhythm.js';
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
    const level = { 1: 'Gentle', 2: 'Middling', 3: 'Busy', 4: 'Fast', 5: 'Flat out' };
    const shelf = app.course.level === 'advanced' ? [...SONGS].sort((a, b) => b.level - a.level) : SONGS;
    fill(list,
      mine.map((x) => row(x.id, x.title, x.kind === 'chart' ? `Your chord chart, ${x.chords.length} bars` : x.kind === 'coach' ? 'Written by the coach' : 'Your tab', h('button', { type: 'button', class: 'quiet', 'aria-label': `Remove ${x.title}`, onclick: () => { store.removeSong(x.id); draw(); app.toast(`Removed ${x.title}.`, { action: ['Undo', () => { store.addSong(x); draw(); }] }); } }, 'Remove'))),
      shelf.map((x) => row(songRef(x, app.course), x.title, [`${x.credit}. ${level[x.level]}, key of ${x.key}, ${x.bpm} beats a minute.`, inst === 'guitar' && ` ${x.ways.map((w, i) => (i ? WAYS[w].toLowerCase() : WAYS[w])).join(', ')}.`])));
  }
  draw();

  // --- import ---
  const box = h('textarea', { id: 'tab-text', rows: 9, spellcheck: 'false', autocapitalize: 'off', placeholder: EXAMPLE, oninput: look });
  const title = h('input', { id: 'tab-title', type: 'text', maxlength: 60, placeholder: 'Untitled', autocomplete: 'off' });
  const bpm = h('input', { id: 'tab-bpm', type: 'number', min: 40, max: 220, value: 90, inputmode: 'numeric', oninput: () => { tempoSet = true; } });
  const group = (label, list) => h('optgroup', { label }, Object.entries(list).map(([k, p]) => h('option', { value: k }, p.name)));
  const pattern = h('select', { id: 'tab-pattern' }, group('Fingerpicked', PATTERNS), group('Strummed', STRUMS)); pattern.value = app.course.way === 'fingers' ? 'travis' : 'boom';
  const patternRow = h('label', { class: 'field' }, h('span', {}, 'Pattern'), pattern);
  const report = h('p', { class: 'report', id: 'tab-say', role: 'status' });
  const save = h('button', { type: 'button', class: 'big', id: 'tab-save', disabled: true, onclick: add }, 'Add and play');
  box.addEventListener('paste', () => { if (box.selectionStart === 0 && box.selectionEnd === box.value.length) fileTitle = ''; }); // another tab over the whole of the file
  let fileTitle = ''; const named = () => title.value.trim() || guessTitle(box.value) || fileTitle;
  let tempoSet = false; const newId = () => 'u' + Date.now().toString(36);
  const claudeSay = h('p', { class: 'report', id: 'claude-say', role: 'status' });
  const claude = app.coach.provider && rhythmButton(app, { id: 'tab-claude', label: 'Let Claude read the rhythm', say: claudeSay, ask: () => ({ text: box.value, title: title.value.trim() || title.placeholder, bpm: tempoSet ? Number(bpm.value) || null : null }), done: (got) => {
    const song = store.addSong({ id: newId(), kind: 'tab', title: got.score.title, ...timedSong(got) });
    showWhenFree(app, claude, song);
  } });
  let ready = null;
  function look() {
    const text = box.value; ready = null; save.disabled = true; if (!text.trim()) fileTitle = '';
    title.placeholder = (text.trim() && guessTitle(text)) || fileTitle || 'Untitled';
    const torn = looksTorn(text); if (claude) claude.hidden = !torn;
    const kind = text.trim() ? detectKind(text) : null;
    patternRow.hidden = kind !== 'chords' || inst === 'bass';
    if (!text.trim()) { report.textContent = ''; return; }
    if (!kind) { report.textContent = torn ? `The lines of this tab do not match up. ${claude ? 'Claude may be able to put them back in order.' : 'Paste it with its line breaks.'}` : 'No tab or chords in there that I can read yet.'; return; }
    const capo = parseCapo(text);
    if (kind === 'chords') {
      const chords = extractChords(text);
      if (!chords.length) { report.textContent = 'That looks like a chord sheet, but I could not find any chords I know.'; return; }
      ready = { kind: 'chart', chords, capo };
      report.textContent = `Found ${chords.length} chords: ${[...new Set(chords)].slice(0, 8).join(', ')}. I will give each one a bar, so check that against the recording.${capo ? ` Capo at fret ${capo}.` : ''}`;
    } else {
      const tab = readTab(text);
      const score = tab && spacedScore(tab, { title: named() || 'Imported tab', bpm: Number(bpm.value) || 90 });
      if (!score?.bars?.length) { report.textContent = `That looks like tab, but the lines do not match up. ${claude ? 'Claude may be able to put them back in order.' : 'Paste it with its line breaks.'}`; return; }
      const a = annotate(score); const notes = score.bars.reduce((n, b) => n + b.notes.length, 0);
      const bad = a.report.impossible.length;
      ready = { kind: 'tab', inst: score.inst, score, text };
      report.textContent = `Read ${score.bars.length} bar${score.bars.length === 1 ? '' : 's'} and ${notes} note${notes === 1 ? '' : 's'} for ${score.inst}.${tab.left ? ` ${tab.left} more line${tab.left === 1 ? ' looks' : 's look'} like tab but would not line up, so part of it is missing${claude ? ' unless Claude sorts it out' : ''}.` : ''} Plain tab does not carry rhythm, so ${claude ? 'the app goes by the spacing. Claude can do better, more so with a title it knows' : 'the timing is worked out from the spacing'}.${bad ? ` Bar ${a.report.impossible[0].bar + 1} has a stretch no hand can make, so the tab may be wrong there.` : ''}`;
    }
    save.disabled = false;
  }
  function add() {
    if (!ready) return;
    const song = { id: newId(), title: named() || (ready.kind === 'tab' ? 'Imported tab' : 'Chord chart'), bpm: Math.min(220, Math.max(40, Number(bpm.value) || 90)), ...ready, ...(ready.kind === 'chart' ? { pattern: pattern.value } : {}) };
    store.addSong(song);
    if (song.kind === 'tab' && song.inst !== inst) app.setInstrument(song.inst);
    app.open(song.id);
  }

  // --- a tab saved as a file ---
  const fileSay = h('p', { class: 'report', id: 'file-say', role: 'status' });
  const file = h('input', { id: 'tab-file', type: 'file', hidden: true, onchange: () => { load(file.files[0]); file.value = ''; } });
  async function load(f) {
    if (!f) return;
    fileSay.textContent = '';
    try {
      const got = readTextFile(new Uint8Array(await f.slice(0, MAX_FILE + 1).arrayBuffer()), f.name);
      if (got.problem) { fileSay.textContent = got.problem; return; }
      box.value = got.text; box.scrollTop = 0; fileTitle = got.title; look();
    } catch { fileSay.textContent = 'That file would not open. Copy the tab out of it and paste it here.'; }
  }
  const dropped = (e) => (e.dataTransfer?.types.includes('Files') ? e : null);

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
      const { score, tip, checked } = await app.coach.compose(ask.value, inst, app.levelWords(), busy.signal, app.course.id);
      const song = store.addSong({ id: 'u' + Date.now().toString(36), kind: 'coach', inst, title: score.title, bpm: score.bpm, note: tip, score, warn: checked.dropped || checked.outside ? `Checked by the app: ${[checked.dropped && `${checked.dropped} impossible note${checked.dropped === 1 ? '' : 's'} removed`, checked.outside && `${checked.outside} of ${checked.total} notes outside ${checked.key}, which may be on purpose`].filter(Boolean).join(', ')}.` : null });
      app.open(song.id);
    } catch (e) { askSay.textContent = busy.signal.aborted ? 'Stopped.' : coachProblem(e); }
    busy = null; askGo.textContent = 'Write it';
  }

  const heading = h('h2', { id: 'bring-own', tabindex: '-1' }, 'Bring your own');
  /** To the paste box. On a phone the keyboard would cover it, so there the heading takes the focus and the box waits for a tap. */
  function bring() {
    heading.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
    (matchMedia('(pointer: fine)').matches ? box : heading).focus({ preventScroll: true });
  }
  const el = h('div', { class: 'songsview' },
    h('div', { class: 'marquee' }, h('h1', {}, 'Songs'), h('div', { class: 'row' }, h('button', { type: 'button', class: 'big', id: 'bring', onclick: bring }, 'Paste or open a tab'))),
    h('div', { class: 'guard two' },
      h('section', {}, h('h2', {}, inst === 'bass' ? 'Play the bass part' : 'Pick one'), list),
      h('section', { class: 'import', ondragover: (e) => dropped(e)?.preventDefault(), ondrop: (e) => { if (dropped(e)) { e.preventDefault(); load(e.dataTransfer.files[0]); } } },
        heading,
        h('p', {}, 'Paste a tab or a chord sheet, or open one saved as a text file. You get finger positions, a picking or strumming pattern and a band. Tab sites don’t let apps copy from them, so the copying is yours to do.'),
        h('label', { class: 'field' }, h('span', {}, 'Tab or chords'), box),
        h('div', { class: 'row' }, h('button', { type: 'button', id: 'tab-open', onclick: () => file.click() }, 'Open a text file'), file), fileSay,
        h('div', { class: 'fields' }, h('label', { class: 'field' }, h('span', {}, 'Title'), title), h('label', { class: 'field short' }, h('span', {}, 'Tempo'), bpm), patternRow),
        report, h('div', { class: 'row' }, save, claude), claudeSay,
        h('label', { class: 'field' }, h('span', {}, 'Need one? Find a tab'), q), out,
        app.coach.provider && h('div', { class: 'compose' }, h('h2', {}, 'Have the coach write one'), h('p', {}, 'Claude drafts it. The app then checks that every note exists, fits the key and can be reached by a human hand.'), h('label', { class: 'field' }, h('span', {}, 'What would help you?'), ask), askGo, askSay))));
  look();
  return { el, bring, hints: [...(app.course.level === 'advanced' ? ['open The Entertainer', 'open Red Haired Boy'] : ['open Red River Valley', 'open Back Porch Roll']), 'paste a tab', 'today'], context: () => ({ screen: 'songs', instrument: inst }), run: () => false };
}
