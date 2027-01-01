import { h, fill } from './ui/dom.js';
import { finishTile } from './ui/finish.js';
import { chordBox, describeShape } from './ui/neck.js';
import { Engine, Player } from './audio/engine.js';
import { Store, hostedCloud } from './store.js';
import { Voice } from './voice/voice.js';
import { parseCommand, HELP } from './voice/commands.js';
import { Coach, coachProblem } from './coach/coach.js';
import { COURSES, courseAt, courseFor, courseOf, coursesFor } from './content/lessons.js';
import { findLesson, findSong, findCustom, customItem, songRef, shelfFor, upNext } from './content/find.js';
import { grade, isLearned } from './coach/plan.js';
import { chordShapes } from './music/shapes.js';
import { parseChord, chordInWords } from './music/theory.js';
import { todayView, planFor } from './views/today.js';
import { practiceView } from './views/practice.js';
import { songsView } from './views/songs.js';
import { neckView } from './views/neck.js';
import { theoryView } from './views/theory.js';
import { tuneView } from './views/tune.js';

const VIEWS = { today: todayView, songs: songsView, neck: neckView, theory: theoryView, tune: tuneView };
const NAV = [['today', 'Today'], ['songs', 'Songs'], ['neck', 'Neck'], ['theory', 'Theory'], ['tune', 'Tuner']];
const $ = (id) => document.getElementById(id);

function start(kept) {
  const store = new Store();
  const engine = new Engine(); engine.volume = store.data.settings.volume;
  const app = {
    store, engine, player: new Player(engine), coach: new Coach(), inst: store.data.settings.inst,
    neckState: { root: 'G', scale: 'major pentatonic', labels: 'names', bpm: 84 }, theoryState: { key: 'G', prog: '1 4 1 5' },
    view: null, name: '', back: [],
  };
  const own = (what) => (app.inst === 'bass' ? { course: 'bassCourse', level: 'bassLevel' }[what] : what); // each instrument has its own course and level
  Object.defineProperty(app, 'level', { get: () => store.data.settings[own('level')] });
  Object.defineProperty(app, 'course', { get: () => courseAt(courseFor(app.inst, store.data.settings[own('course')]), app.level) });
  if (kept?.neck) Object.assign(app.neckState, kept.neck);
  if (kept?.theory) Object.assign(app.theoryState, kept.theory);

  // --- moving about ---
  app.go = (name, arg) => show(name, () => VIEWS[name](app, arg));
  function show(name, make) {
    app.view?.leave?.();
    app.name = name; app.item = null; app.block = null;
    app.view = make();
    fill($('view'), app.view.el); app.view.enter?.();
    document.body.dataset.view = name;
    for (const a of $('nav').children) a.toggleAttribute('aria-current', a.dataset.v === name);
    drawHints(); scrollTo(0, 0);
    const hash = '#' + name; if (location.hash !== hash) history.replaceState(null, '', hash);
    remember();
  }
  app.openItem = (item, block = null) => { const from = app.name === 'practice' ? app.from : app.name; show('practice', () => practiceView(app, item, block)); app.item = item; app.block = block; app.from = from; remember(); };
  app.find = (id, inst = app.inst) => findLesson(id, inst) ?? findSong(id, inst) ?? findCustom(id, inst, store.data.songs);
  app.customItem = (song) => customItem(song, app.inst);
  app.open = (id) => { const item = app.find(id); if (item) app.openItem(item.sections && !item.span ? app.find(upNext(item, store.data.progress[app.inst], app.find)) : item); }; // a long piece opens where you are in it

  // --- sessions ---
  // Each course and level keeps its own plan for the day, so switching over and back loses nothing.
  const planKey = () => (app.course.id === 'fingers' || app.course.id === 'bass' ? app.inst : `${app.inst}-${app.course.id}`) + (app.course.level === 'advanced' ? '-advanced' : '');
  app.session = () => {
    let s = store.data.session[planKey()]; const day = new Date().toDateString();
    if (!s || s.day !== day) { s = { day, index: 0, blocks: planFor(app) }; store.setSession(planKey(), s); }
    return s;
  };
  app.newSession = () => { store.setSession(planKey(), { day: new Date().toDateString(), index: 0, blocks: planFor(app) }); app.go('today'); };
  app.startSession = () => app.openBlock(Math.min(app.session().index, app.session().blocks.length - 1));
  app.openBlock = (i) => {
    const s = app.session(); const b = s.blocks[i]; const item = app.find(b.kind === 'song' ? 's-' + b.ref : b.ref);
    if (!item) return app.newSession();
    app.openItem(item, { index: i, total: s.blocks.length, minutes: b.minutes, label: b.label });
    app.speak(`${b.label}. ${item.title}.`);
  };
  function nextBlock(by) {
    const s = app.session(); const i = app.block.index + by;
    if (by > 0) store.setSession(planKey(), { ...s, index: Math.max(s.index, i) });
    if (i >= s.blocks.length) { app.go('today'); app.say('That’s today done. Well played.'); } else if (i >= 0) app.openBlock(i); else app.go('today');
  }
  const count = () => `${app.course.lessons.length} ${app.course.unit ?? 'lessons'}`;
  app.levelWords = () => { const { lessons: c, name, level } = app.course; const pre = level === 'advanced' ? 'advanced: an experienced player, ' : ''; const n = c.findIndex((l) => !isLearned(store.data.progress[app.inst][l.id], l)); return pre + (n === -1 ? `has finished the ${name.toLowerCase()} course` : `${name.toLowerCase()} course, working on lesson ${n + 1} of ${c.length}, "${c[n].title}"`); };
  app.setCourse = (id) => {
    const c = COURSES.find((x) => x.id === id); if (!c) return;
    if (c.inst !== app.inst) app.setInstrument(c.inst);
    store.setting({ [own('course')]: id });
    if (app.name === 'today') { app.view.redraw(); drawHints(); } else app.go('today');
  };

  app.setLevel = (level) => {
    store.setting({ [own('level')]: level });
    if (app.name === 'today') { app.view.redraw(); drawHints(); } else app.go('today');
    return app.say(level === 'advanced' ? `Advanced ${app.course.name.toLowerCase()}. ${count()}.` : `Basics. ${count()}.`);
  };
  /** The player knows this lesson already: drop it from today's plan and open what comes next. */
  app.known = () => {
    const { item, block } = app; const course = item && courseOf(item.id);
    if (!course || app.name !== 'practice') return app.say('Open a lesson first, then say that.');
    const { progress, message } = grade(store.data.progress[app.inst][item.id], item, 'known', Date.now());
    store.setProgress(app.inst, item.id, progress);
    const s = app.session(); const plan = planFor(app); const at = Math.max(0, plan.findIndex((b) => b.id.startsWith('new-')));
    if (block || s.blocks.slice(s.index).some((b) => b.ref === item.id)) store.setSession(planKey(), { day: new Date().toDateString(), index: block ? at : 0, blocks: plan });
    const list = courseAt(course, item.adv ? 'advanced' : 'basics').lessons; const i = list.findIndex((l) => l.id === item.id);
    const next = [...list.slice(i + 1), ...list.slice(0, i)].find((l) => !isLearned(store.data.progress[app.inst][l.id], l));
    if (!next) app.go('today'); else if (block) app.openBlock(at); else app.open(next.id);
    app.toast(next ? `${message} Next: ${app.item.title}.` : `${message} That was the last one in this course.`, { say: !block });
  };

  // --- instrument ---
  app.setInstrument = (inst) => {
    if (inst === app.inst) return;
    app.inst = inst; store.setting({ inst }); dress();
    const it = app.item?.id;
    if (app.name === 'practice') { const same = it && !courseOf(it) && app.find(it); if (same && !app.block) app.openItem(same); else app.go('today'); } else app.go(app.name);
  };
  const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  function dress() {
    document.documentElement.dataset.inst = app.inst;
    document.documentElement.style.setProperty('--finish', finishTile(app.inst, isDark()));
    for (const b of $('inst').children) b.setAttribute('aria-pressed', String(b.dataset.i === app.inst));
    app.view?.theme?.();
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', dress);
  new MutationObserver(dress).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // --- talking back ---
  app.speak = (text) => { if (store.data.settings.say && voice.state === 'on') voice.say(text); };
  let toastT = 0;
  app.toast = (text, { say = false, action = null } = {}) => {
    clearTimeout(toastT); const t = $('toast');
    fill(t, h('span', {}, text), action && h('button', { type: 'button', onclick: () => { t.hidden = true; action[1](); } }, action[0]));
    t.hidden = false; toastT = setTimeout(() => { t.hidden = true; }, 2600 + text.length * 55);
    if (say) app.speak(text);
  };
  app.say = (text) => app.toast(text, { say: true });

  // --- one place where every command lands, spoken, typed, tapped or suggested by the coach ---
  app.run = (c) => {
    if (c.type === 'stop') { voice.hush(); app.view.run?.(c); if (app.player.playing) app.player.stop(); return; }
    if (c.type === 'rate' && c.grade === 'known') return app.known();
    const done = app.view.run?.(c);
    if (done) { if (typeof done === 'string') { if (!/^\d+$/.test(done)) app.toast(done); if (!app.player.playing) app.speak(done); } return; }
    switch (c.type) {
      case 'view': return app.go(c.view);
      case 'session': return app.startSession();
      case 'next': return app.block ? nextBlock(1) : app.name === 'practice' ? nextItem(1) : app.startSession();
      case 'back': return app.block && app.block.index > 0 ? nextBlock(-1) : app.go(app.name === 'practice' ? (VIEWS[app.from] ? app.from : 'today') : 'today');
      case 'course': app.setCourse(c.course === 'licks' && app.inst === 'bass' ? 'bass-licks' : c.course); return app.say(`${app.course.name}. ${count()}.`);
      case 'lick': { const list = coursesFor(app.inst).find((x) => x.unit === 'licks'); const all = courseAt(list, app.level).lessons; const l = all[c.n - 1]; return l ? app.open(l.id) : app.say(`There are ${all.length} licks here.`); }
      case 'hiphop': { const from = app.inst; app.setInstrument('bass'); app.go('songs'); app.view.hiphop(); return app.say(from === 'bass' ? 'Hip hop tracks.' : 'The hip hop tracks are for bass, so this is bass mode.'); }
      case 'beat': return app.toast('Open a song or a lesson first, then pick a beat.');
      case 'section': return app.toast('Open a long piece first. Pieces of your own over 16 bars come in sections.');
      case 'nextKey': return app.toast('Open a lick first, then ask for the next key.');
      case 'level': return app.setLevel(c.level);
      case 'rate': return app.course.level === 'basics' && c.grade === 'easy' ? app.setLevel('advanced') : app.toast('Rate a run on the practice screen. Open a song or a lesson first.');
      case 'lesson': { const l = app.course.lessons[c.n - 1]; return l ? app.open(l.id) : app.say(`This course has ${count()}.`); }
      case 'paste': app.go('songs'); return app.view.bring();
      case 'way': return app.toast('Open a song first, then say how you want to play it.');
      case 'instrument': app.setInstrument(c.inst); return app.say(c.inst === 'bass' ? 'Bass it is.' : 'Back to guitar.');
      case 'chord': return app.showChord(c.name);
      case 'scale': return app.go('neck', { root: c.root, scale: c.scale });
      case 'jam': app.go('neck'); return app.view.run(c);
      case 'key': if (c.move) return app.toast('Open a lick first, then say the key.'); app.theoryState.key = c.root; return app.go('theory');
      case 'timing': return app.go('tune', { timing: true });
      case 'open': return openByName(c.query);
      case 'help': return showHelp();
      case 'micOff': voice.stop(); return app.toast('Voice is off.');
      case 'coach': return app.openCoach();
      case 'ask': return app.openCoach(c.text);
      case 'play': return app.name === 'today' ? app.startSession() : app.toast('Open a song or a lesson first.');
      case 'walk': return app.name === 'today' && !c.from ? (app.startSession(), app.run(c)) : app.toast('Open a song or a lesson first, then say that.');
      case 'tip': return app.coach.provider ? app.openCoach() : app.toast('Open a lesson and ask again.');
      default: return app.toast('That works on the practice screen. Open a song or a lesson first.');
    }
  };
  function nextItem(by) {
    const home = courseOf(app.item?.id); const course = home ? courseAt(home, app.item.adv ? 'advanced' : 'basics').lessons : []; const i = course.findIndex((l) => l.id === app.item?.id);
    if (i >= 0) return app.open(course[(i + by + course.length) % course.length].id);
    const shelf = shelfFor(app.inst); const j = shelf.findIndex((x) => 's-' + x.id === app.item?.id?.split('--')[0]); return app.open(songRef(shelf[(j + by + shelf.length) % shelf.length], app.course));
  }
  const plain = (t) => t.toLowerCase().replace(/[^a-z0-9 ]/g, '');
  function openByName(q) {
    const said = plain(q).trim(); const words = said.split(' ').filter((w) => !['the', 'a', 'to', 'song', 'lesson'].includes(w));
    const all = [...store.songs.map((x) => [x.id, x.title]), ...shelfFor(app.inst).map((x) => [songRef(x, app.course), x.title]), ...[app.course, ...COURSES.filter((c) => c.inst === app.inst)].flatMap((c) => c.lessons).map((x) => [x.id, x.title])];
    const best = all.map(([id, t]) => [id, (plain(t) === said ? 1 : 0) + words.filter((w) => plain(t).split(' ').some((x) => x === w || (w.length > 3 && x.startsWith(w)))).length / Math.max(1, words.length)]).sort((a, b) => b[1] - a[1])[0];
    if (best?.[1] >= 0.5) return app.open(best[0]);
    app.say(`I don’t have ${q}. Paste a tab for it under Songs.`); return app.name === 'songs' ? null : app.go('songs');
  }

  // --- sheets ---
  const sheet = $('sheet');
  function openSheet(...kids) { fill($('sheet-body'), kids); if (!sheet.open) sheet.showModal(); }
  sheet.addEventListener('click', (e) => { if (e.target === sheet) shut(); });
  function shut() { voice.hush(); sheet.close(); }
  sheet.addEventListener('close', () => { app.asking?.abort(); voice.hush(); });
  $('sheet-close').addEventListener('click', shut);

  app.showChord = (name) => {
    const chord = parseChord(name); if (!chord) return;
    const tones = `Made of ${chord.tones.map((t) => t.name).join(', ')}.`;
    if (app.inst === 'bass') { openSheet(h('h2', {}, chordInWords(chord.name)), h('p', {}, `${tones} On bass, play the root, ${chord.tones[0].name}, on beat one.`)); return app.speak(`${chordInWords(chord.name)}. Root is ${chord.tones[0].name}.`); }
    const shapes = chordShapes(name).slice(0, 4);
    const strum = (sh) => { engine.wake(); const t = engine.now + 0.05; let i = 0; for (let k = 5; k >= 0; k--) if (sh.frets[k] !== null) engine.pluck([64, 59, 55, 50, 45, 40][k] + sh.frets[k], t + i++ * 0.024, { voice: 'st' + k, gain: 0.42 }); };
    openSheet(h('h2', {}, chordInWords(chord.name)), h('p', {}, tones), h('div', { class: 'shapes' }, shapes.map((sh) => h('button', { type: 'button', class: 'shape', 'aria-label': `Hear it. ${describeShape(name, sh.frets, sh.fingers)}`, onclick: () => strum(sh) }, chordBox({ name, ...sh }, { size: 170 })))), h('p', { class: 'say' }, describeShape(name, shapes[0].frets, shapes[0].fingers)));
    app.speak(describeShape(chordInWords(name), shapes[0].frets, shapes[0].fingers));
  };
  function showHelp() {
    openSheet(h('h2', {}, 'Things you can say'), h('p', {}, 'Tap one to try it. The same words work typed.'),
      h('dl', { class: 'help' }, HELP.filter(([t]) => t !== 'Coach' || app.coach.provider).map(([t, list]) => [h('dt', {}, t), h('dd', {}, list.map((w) => h('button', { type: 'button', class: 'chip', onclick: () => { shut(); said(w); } }, w)))])),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'say-back', checked: store.data.settings.say, onchange: (e) => store.setting({ say: e.target.checked }) }), 'Answer out loud when voice is on'),
      h('p', {}, 'Page-turner pedals and keyboards work too: space plays and stops, page down moves on, up and down arrows change the tempo.'));
  }
  app.openCoach = (question) => {
    if (!app.coach.provider) { openSheet(h('h2', {}, 'The coach is off'), h('p', {}, 'Asking questions needs Claude, and this copy of the app has no connection to it. Finger positions, scales, timing and voice all work without it.')); return; }
    const log = h('div', { class: 'answer', role: 'status' });
    const input = h('input', { id: 'coach-q', type: 'text', maxlength: 500, placeholder: 'Why does my thumb speed up?', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') ask(); } });
    const go = h('button', { type: 'button', class: 'big', id: 'coach-go', onclick: () => (app.asking ? app.asking.abort() : ask()) }, 'Ask');
    const starts = ['What should I fix first?', 'Which fingers should I use here?', 'What scale fits this?'];
    async function ask(q = input.value) {
      if (!q.trim() || app.asking) return; input.value = q;
      const ac = (app.asking = new AbortController()); go.textContent = 'Stop'; fill(log, h('p', { class: 'thinking' }, 'Thinking it over…'));
      try {
        const a = await app.coach.ask(q, { ...app.view.context?.(), course: app.course.name, level: app.levelWords(), timing: store.timings(app.inst).slice(-5).map((t) => ({ bpm: t.bpm, spread_ms: t.steadiness, drift_percent: t.drift })) }, ac.signal);
        fill(log, h('p', { class: 'lead' }, a.say), a.commands.length > 0 && h('div', { class: 'row' }, a.commands.map((c) => h('button', { type: 'button', class: 'chip', onclick: () => { shut(); app.run(c.command); } }, c.text))),
          app.inst === 'guitar' && a.chords.length > 0 && h('div', { class: 'shapes' }, a.chords.map((n) => h('figure', {}, chordBox({ name: n, ...chordShapes(n)[0] }, { size: 130 }), h('figcaption', {}, n)))));
        app.speak(a.say);
      } catch (e) { fill(log, h('p', {}, ac.signal.aborted ? 'Stopped.' : coachProblem(e))); }
      app.asking = null; go.textContent = 'Ask';
    }
    openSheet(h('h2', {}, 'Ask the coach'), h('p', {}, 'Claude can see what you are working on, your tempo and your timing results, but it cannot hear you play.'), h('div', { class: 'askrow' }, input, go), h('div', { class: 'row' }, starts.map((t) => h('button', { type: 'button', class: 'chip', onclick: () => ask(t) }, t))), log);
    if (question) ask(question); else input.focus();
  };

  // --- voice ---
  const STATES = { off: ['Voice', 'Turn voice control on'], on: ['Listening', 'Turn voice control off'], missing: ['Type it', 'This browser has no speech recognition. Type a command instead.'], blocked: ['Voice', 'Voice is blocked. Allow the microphone and try again.'], nomic: ['Voice', 'No microphone found.'], network: ['Voice', 'Speech recognition lost its connection. Try again.'] };
  const voice = (app.voice = new Voice({
    onCommand: (c) => { app.run(c); },
    onHear: (text, final, known) => { const el = $('heard'); el.textContent = final && !known ? `“${text}” is not a command I know` : `“${text}”`; el.classList.toggle('dim', !final); el.hidden = false; clearTimeout(app.heardT); app.heardT = setTimeout(() => { el.hidden = true; }, 3500); },
    onState: (st) => {
      const mic = $('mic'); const [t, l] = STATES[st]; mic.dataset.state = st; mic.setAttribute('aria-label', l); mic.setAttribute('aria-pressed', String(st === 'on')); $('mic-word').textContent = t;
      if (st === 'on') app.toast('Listening. Try “play”, “slower” or “help”.');
      if (st === 'blocked') app.toast('Voice is blocked here. In the Claude app it cannot run, so open this page in Chrome, Edge or Safari. You can type commands instead.');
      if (st === 'nomic') app.toast('No microphone found. You can type commands instead.');
      if (st === 'network') app.toast('Speech recognition lost its connection. Tap Voice to try again.');
    },
  }));
  $('mic').dataset.state = voice.state; if (voice.state === 'missing') { $('mic-word').textContent = 'Type it'; $('mic').setAttribute('aria-label', STATES.missing[1]); }
  $('mic').addEventListener('click', () => { if (voice.state === 'missing') { openType(); app.toast('This browser has no speech recognition. Chrome, Edge and Safari do. Typed commands work everywhere.'); } else voice.toggle(); });
  function said(text) { const c = parseCommand(text); if (c) app.run(c); else if (app.coach.provider && text.trim().split(/\s+/).length > 3) app.openCoach(text); else app.toast(`I don’t know “${text}”. Try “help”.`); }
  function openType() { $('typed-form').hidden = false; $('hints').hidden = true; $('typed').focus(); }
  function closeType() { $('typed-form').hidden = true; $('hints').hidden = false; }
  $('type-toggle').addEventListener('click', () => ($('typed-form').hidden ? openType() : closeType()));
  $('typed-form').addEventListener('submit', (e) => { e.preventDefault(); const v = $('typed').value; $('typed').value = ''; if (v.trim()) said(v); });
  $('typed').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeType(); });
  $('help').addEventListener('click', showHelp);
  app.drawHints = () => app.view && drawHints();
  function drawHints() { fill($('hints'), (app.view.hints ?? ['today']).map((t) => h('button', { type: 'button', class: 'chip', onclick: () => said(t) }, t))); $('hints').scrollLeft = 0; }

  // --- keys and pedals ---
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select, dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === ' ' && !e.target.closest('button, a, [role=button], [role=slider]')) { e.preventDefault(); app.run(app.player.playing || app.view.busy?.() ? { type: 'stop' } : { type: 'play' }); }
    if (app.name !== 'practice') return;
    if (e.key === 'PageDown') { e.preventDefault(); app.run({ type: 'next' }); }
    if (e.key === 'PageUp') { e.preventDefault(); app.run({ type: 'restart' }); }
    if (e.key === 'ArrowUp') { e.preventDefault(); app.run({ type: 'nudge', by: 5 }); }
    if (e.key === 'ArrowDown') { e.preventDefault(); app.run({ type: 'nudge', by: -5 }); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) return; app.view?.away?.(); if (app.player.playing) app.player.stop(); });
  // Keep the screen awake while the music runs; hands are busy.
  let lock = null;
  app.player.on(async (e) => { if (e.type === 'play') { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not allowed here */ } } if (e.type === 'stop') { lock?.release().catch(() => {}); lock = null; } });

  // --- boot ---
  fill($('nav'), NAV.map(([v, t]) => h('a', { href: '#' + v, 'data-v': v }, t)));
  for (const b of $('inst').children) b.addEventListener('click', () => app.setInstrument(b.dataset.i));
  addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS[v] && v !== app.name) app.go(v); });
  const HERE = 'guitarfriend.here';
  const state = () => ({ view: app.name, item: app.item?.ref ?? app.item?.id ?? null, song: app.item?.song ?? null, block: app.block?.index ?? null, neck: { root: app.neckState.root, scale: app.neckState.scale }, theory: { key: app.theoryState.key, prog: app.theoryState.prog } });
  function remember() { try { sessionStorage.setItem(HERE, JSON.stringify(state())); } catch { /* private mode */ } }
  globalThis.claude?.hot?.snapshot?.(state);
  let here = kept?.view ? kept : null;
  if (!here) try { here = JSON.parse(sessionStorage.getItem(HERE) ?? 'null'); } catch { here = null; }
  dress();
  const want = location.hash.slice(1);
  if ((want === 'practice' || (!want && here?.view === 'practice')) && here?.item && (app.find(here.item) || here.song)) { if (here.block !== null && app.session().blocks[here.block]) app.openBlock(here.block); else app.openItem(app.find(here.item) ?? customItem(here.song, app.inst)); } else app.go(VIEWS[want] ? want : VIEWS[here?.view] && !want ? here.view : 'today');

  store.on(() => { if (store.data.settings.inst !== app.inst) app.setInstrument(store.data.settings.inst); else if (app.name === 'today' || app.name === 'songs') app.go(app.name); });
  hostedCloud().then((cloud) => cloud && store.connect(cloud)).catch(() => { /* saved on this device only */ });
  globalThis.claude?.use?.('tts').then((t) => { voice.tts = t; }).catch(() => {});
  app.coach.ready.then((p) => { $('coach-btn').hidden = !p; if (p && app.name === 'songs') app.go('songs'); });
  $('coach-btn').addEventListener('click', () => app.openCoach());
  globalThis.guitarfriend = app; // for poking at from the console and for the browser tests
}

const hot = globalThis.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
