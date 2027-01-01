import { rhythmButton, showWhenFree, timedSong } from './rhythm.js';
import { h, fill, calm } from '../ui/dom.js';
import { Stage } from '../ui/stage.js';
import { Hands } from '../ui/hands.js';
import { Walk } from '../ui/walk.js';
import { hardBars, walkSteps } from '../coach/walk.js';
import { heldShapes } from '../music/motion.js';
import { drawPage } from '../ui/page.js';
import { chordBox, drawNeck, describeShape } from '../ui/neck.js';
import { knob, blade, toggle, choice } from '../ui/controls.js';
import { annotate, refret, explain, fingerWord } from '../music/fingering.js';
import { freshProgress, grade, isLearned } from '../coach/plan.js';
import { scoreBeats, barNo } from '../music/score.js';
import { sectionId } from '../music/sections.js';
import { MAX_BPM } from '../audio/engine.js';
import { GROOVES } from '../music/grooves.js';
import { KEYS, TUNINGS, neckPositions, pitchClass, scaleNotes } from '../music/theory.js';
import { keyName } from '../content/licks.js';

export function practiceView(app, item, block) {
  const { player, store, inst } = app; const { settings } = store.data;
  const progress = () => store.data.progress[inst][item.id] ?? freshProgress(item);
  let score = annotate(item.score);
  let layout = calm() && !settings.updatedAt ? 'page' : settings.layout;
  let page = null; let shownBar = -1; let playedBeats = 0; let picked = null;
  const band = item.band ?? [];

  // --- the drums ---
  // Every piece remembers the beat it was given. 'plain' is the country kick and brush.
  const beatKey = item.id.split('--')[0]; const beatNames = { plain: 'Country', ...Object.fromEntries(Object.entries(GROOVES).map(([k, g]) => [k, g.name])) };
  let beat = settings.beats?.[beatKey]; if (!beatNames[beat]) beat = beatNames[item.groove] ? item.groove : 'plain';
  const load = () => { player.load(score, band); player.setBeat(beat, item.plan); };
  function setBeat(id) {
    if (!beatNames[id]) return false;
    beat = id; player.setBeat(id, item.plan); beatT.set(id); store.setting({ beats: { ...settings.beats, [beatKey]: id } });
    if (!player.mix.band && !walk) { player.mix.band = true; store.setting({ band: true }); bandT.set(true); if (solo) partsSwitch.set(player.mix.finger ? 'both' : 'band'); }
    return id === 'plain' ? 'Country drums.' : `${GROOVES[id].name}. ${GROOVES[id].say}`;
  }
  const beatT = choice({ id: 'beat', label: 'Drums', options: Object.entries(beatNames), value: beat, onchange: (v) => app.run({ type: 'beat', beat: v }) });

  load();
  // A part with a bass half and a treble half can be split. A single line is either you or the band.
  const line = score.hand === 'pick' || score.hand === 'hybrid';
  const solo = inst === 'bass' || line || !['thumb', 'finger'].every((p) => score.bars.some((b) => b.notes.some((n) => n.part === p)));
  const [lowName, highName] = score.hand === 'strum' ? ['Bass', 'Strum'] : ['Thumb', 'Fingers'];
  player.mix.band = Boolean(settings.band ?? (inst === 'bass' || line)); // drums play even when there is no second part
  player.setBpm(progress().bpm);

  // --- stage ---
  const canvas = h('canvas', { class: 'tab', 'aria-label': `Moving tab for ${item.title}. Choose Page for a version a screen reader can follow.`, role: 'img' });
  const stageBox = h('div', { class: 'stage' }, canvas);
  const pageBox = h('div', { class: 'pagebox guard' });
  const stage = new Stage(canvas, player, {});
  stage.hands = settings.hands; stage.zoom = settings.zoom;
  stage.setScore(score);

  // --- the two hands, moving ---
  const handsCanvas = h('canvas', { class: 'moving-hands', role: 'img', 'aria-label': 'Both hands on the instrument, moving with the music, seen from where you sit. The words under Bar say the same.' });
  const handsBox = h('div', { class: 'stage hands-box' }, handsCanvas);
  const moving = new Hands(handsCanvas, player); moving.setScore(score);
  let watching = settings.watch ?? innerWidth >= 900; // on a phone the tab needs the room, so there it waits to be asked
  function watch(on, keep = true) { if (keep) { watching = on; store.setting({ watch: on }); watchT.set(on); } handsBox.hidden = !(on || walk); if (!handsBox.hidden) moving.size(); }
  const watchT = toggle({ id: 'watch', label: 'Moving hands', value: watching, onchange: (on) => watch(on) });

  // --- show me ---
  let walk = null;
  function showMe(from = 0, to = score.bars.length - 1) {
    if (player.playing) player.stop();
    app.engine.wake().catch(() => {}); // the sound has to be woken from the tap itself
    const keep = { bpm: player.bpm, mix: { ...player.mix }, loop: player.looped ? player.loop.map((x) => x / score.beats) : null, rest: player.rest };
    app.wantsBand = keep.mix.band; verdict.textContent = ''; rating.classList.remove('ask');
    walk = new Walk({ app, steps: walkSteps(item, score, { working: keep.bpm, from, to }), onclose: (why) => {
      const { pace } = walk; walk = null; document.body.classList.remove('walking'); app.drawHints(); stage.room = null; moving.small = false; if (el.isConnected && layout === 'moving') { stageBox.hidden = false; stage.size(); } Object.assign(player.mix, keep.mix);
      if (keep.loop) player.setLoop(keep.loop[0], keep.loop[1] - 1); else player.setLoop(null);
      player.rest = why === 'play' ? player.loop[0] : keep.rest; player.setBpm(why === 'play' ? keep.bpm * pace : keep.bpm); ranAt = null; watch(watching, false);
      if (!el.isConnected) return;
      if (why === 'play') player.play(); else showB.focus({ preventScroll: true });
    } });
    document.body.classList.add('walking'); handsBox.after(walk.el); watch(true, false); app.drawHints();
    walk.go(0); fitWalk(); walk.el.focus({ preventScroll: true });
  }
  /** Tab, hands and words on one screen: the tab gives way first. */
  function fitWalk() {
    if (!walk) return;
    const left = () => innerHeight - document.querySelector('.talk').offsetHeight - handsBox.offsetHeight - walk.el.offsetHeight - 58;
    moving.small = false; moving.size(); if (left() < stage.least) { moving.small = true; moving.size(); }
    stage.room = left();
    stageBox.hidden = layout !== 'moving' || stage.room < (innerWidth < 700 ? 190 : 170); // too short a screen for all three: the hands say more here
    if (!stageBox.hidden) stage.size();
    scrollTo(0, 0); if (walk.el.getBoundingClientRect().bottom > innerHeight - 74) walk.el.scrollIntoView({ block: 'end' });
  }
  const showB = h('button', { type: 'button', class: 'show-me', id: 'show-me', onclick: () => { if (!walk) app.run({ type: 'walk' }); } }, 'Show me');

  // --- transport ---
  const playBtn = h('button', { class: 'play', type: 'button', id: 'play', onclick: () => player.toggle() }, 'Play');
  const bpmOut = h('output', { class: 'bpm', for: 'tempo' });
  const perMinute = h('span', {}, 'beats a minute');
  const tempoKnob = knob({ label: 'Tempo', min: 30, max: MAX_BPM, value: player.bpm, oninput: (v) => player.setBpm(v), text: (v) => `${v} beats a minute` });
  const speeds = [50, 75, 100].map((p) => h('button', { type: 'button', class: 'speed', 'aria-label': `${p} percent of full speed`, onclick: () => app.run({ type: 'speed', percent: p }) }, `${p}%`));
  const partsSwitch = solo
    ? blade({ label: 'Who plays', options: [['fingers', 'Me'], ['both', 'Both'], ['band', 'Band']], value: 'both', onchange: (v) => setParts(v) })
    : blade({ label: 'Parts', options: [['thumb', lowName], ['both', 'Both'], ['fingers', highName]], value: 'both', onchange: (v) => setParts(v) });
  const bandT = toggle({ id: 'band', label: 'Band', value: player.mix.band, onchange: (on) => { player.mix.band = on; store.setting({ band: on }); } });
  const clickT = toggle({ id: 'click', label: 'Click', value: player.mix.click, onchange: (on) => { player.mix.click = on; } });
  const countT = toggle({ id: 'count-in', label: 'Count-in', value: player.mix.countIn, onchange: (on) => { player.mix.countIn = on; } });
  const volume = knob({ label: 'Volume', min: 0, max: 10, value: Math.round(settings.volume * 10), oninput: (v) => { app.engine.setVolume(v / 10); store.setting({ volume: v / 10 }); } });

  function setParts(which, update = true) {
    if (solo) {
      if (which === 'thumb') which = 'fingers';
      player.mix.finger = player.mix.thumb = which !== 'band';
      if (update) player.mix.band = which !== 'fingers';
    } else {
      player.mix.thumb = which === 'both' || which === 'thumb'; player.mix.finger = which === 'both' || which === 'fingers';
      if (which === 'band') player.mix.band = true;
    }
    if (update) { partsSwitch.set(which); bandT.set(player.mix.band); }
  }

  { const on = player.mix.band; setParts(solo && !on ? 'fingers' : 'both'); }
  if (!solo) { player.mix.band = Boolean(settings.band); bandT.set(player.mix.band); }

  // --- loop strip ---
  const strip = h('div', { class: 'strip', role: 'group', 'aria-label': 'Bars. Tap one to loop it, tap another to stretch the loop.' });
  const whole = h('button', { type: 'button', class: 'whole', onclick: () => { picked = null; player.setLoop(null); } }, item.span ? 'Whole section' : 'Whole tune');
  function loopTap(i) {
    if (picked === null || !player.looped) { picked = i; player.setLoop(i, i); }
    else { player.setLoop(Math.min(picked, i), Math.max(picked, i)); picked = null; }
  }
  function drawStrip() {
    let last = null;
    fill(strip, score.bars.map((b, i) => { const c = b.chord !== last ? b.chord : null; last = b.chord; return h('button', { type: 'button', 'aria-label': `Bar ${barNo(score, i)}${b.part ? ', ' + b.part : ''}${b.chord ? ', ' + b.chord : ''}`, onclick: () => loopTap(i) }, h('b', {}, barNo(score, i), b.part && !item.span && ` ${b.part}`), h('span', {}, c ?? '')); }));
  }

  // --- hand panel ---
  const hand = h('div', { class: 'hand' });
  function drawHand(bar) {
    shownBar = bar;
    const b = score.bars[bar]; const names = b.chord?.split(' ') ?? [];
    const boxes = heldShapes(score, b); // a chord box is only worth drawing if it is the shape being played
    const shape = boxes.length === 1 && names.length === 1 ? boxes[0].shape : null;
    const seen = new Map();
    for (const n of b.notes) if (!seen.has(`${n.s}-${n.f}`)) seen.set(`${n.s}-${n.f}`, { s: n.s, f: n.f, label: n.f > 0 ? n.l ?? '' : '', kind: n.part === 'thumb' ? 'thumb' : 'finger' });
    const marks = [...seen.values()]; const hi = Math.max(5, ...marks.map((m) => m.f)); const lo = marks.some((m) => m.f === 0) || hi <= 5 ? 0 : Math.min(...marks.filter((m) => m.f).map((m) => m.f));
    // A lick is a path through a scale, so show the rest of the scale around it.
    if (item.lick) for (const m of neckPositions(TUNINGS[inst], scaleNotes(...item.key), lo, hi)) if (!seen.has(`${m.s}-${m.f}`)) marks.push({ s: m.s, f: m.f, label: '', kind: 'ghost' });
    fill(hand,
      h('div', { class: 'hand-top' }, h('h2', {}, b.chord ? `Bar ${barNo(score, bar)}, ${b.chord}` : `Bar ${barNo(score, bar)}`), boxes.length > 0 && h('button', { type: 'button', class: 'quiet', onclick: () => app.showChord(boxes[0].name) }, 'Other ways to hold it')),
      h('div', { class: 'hand-body' }, boxes.length > 0 && h('div', { class: 'boxes' }, boxes.map((x) => chordBox({ ...x.shape, name: x.name }))), h('div', { class: 'hand-neck' }, drawNeck({ inst, from: lo, to: hi, marks, width: Math.max(280, Math.min(620, hand.clientWidth - (innerWidth > 620 ? 170 * boxes.length : 0) || 560)), rowH: inst === 'bass' ? 40 : 32, label: `Where bar ${barNo(score, bar)} sits on the neck, with left-hand fingers` }))),
      h('p', { class: 'say' }, shape ? describeShape(b.chord, shape.frets, shape.fingers) : handWords(b)));
  }
  function handWords(b) {
    if (!b.notes.length) return 'Nothing to play here. Let what is ringing ring.';
    const used = [...new Set(b.notes.filter((n) => n.f > 0 && n.l).map((n) => `${fingerWord(n.l)} on fret ${n.f}`))];
    return used.length ? `Left hand: ${used.join(', ')}.` : 'All open strings. Your left hand can rest, lightly touching the strings you are not playing.';
  }

  // --- rating ---
  const verdict = h('p', { class: 'verdict', role: 'status' });
  const pips = h('span', { class: 'pips', role: 'img' });
  function rate(mark) {
    const was = progress();
    const { progress: p, message } = grade(progress(), item, mark, Date.now(), player.looped ? null : ranAt); // one bar played fast says nothing about the whole piece
    store.setProgress(inst, item.id, p); drawSections();
    if (player.playing) player.stop();
    const more = item.span && sb < many && p.proven !== false && isLearned(p, item) && !isLearned(was, item) ? `${message} Now ${sa === sb ? `add section ${sb + 1}` : `on to section ${sb + 1}`}.` : message;
    player.setBpm(p.bpm); verdict.textContent = more; app.speak(more); drawPips(); rating.classList.remove('ask');
  }
  // The tempo of the last run, which is not always the working speed.
  let ranAt = null;
  function drawPips() { const p = progress(); fill(pips, [0, 1, 2].map((i) => h('i', { class: i < p.streak ? 'on' : '' }))); pips.setAttribute('aria-label', `${p.streak} of 3 clean runs in a row`); goal.textContent = isLearned(p, item) ? `Full speed is ${item.goal}, and you are there` : `Working speed ${p.bpm}, full speed ${item.goal}`; }
  const goal = h('span', { class: 'goal' });
  const rating = h('div', { class: 'rating' }, h('div', { class: 'rate-q' }, h('strong', {}, 'How was that run?'), h('span', { class: 'streak' }, pips, goal)),
    h('div', { class: 'rate-b' }, [['easy', 'Too easy'], ['clean', 'Clean'], ['shaky', 'Shaky'], ['lost', 'Lost it']].map(([m, t]) => h('button', { type: 'button', id: `rate-${m}`, onclick: () => rate(m) }, t))), item.course && (inst === 'guitar' || item.adv) && h('button', { type: 'button', class: 'quiet', id: 'known', onclick: () => app.known() }, 'I know this one'), verdict);

  // --- coach words ---
  // Where the writer named the hard bars, the button loops those, so the tip points at them too.
  const tip = item.hard ? `The hard part is ${item.hard[0] === item.hard[1] ? `bar ${item.hard[0]}` : `bars ${item.hard[0]} to ${item.hard[1]}`}.${score.report.stretch ? ' There is a real stretch in this section, so warm up first.' : ''}` : explain(score);
  const reading = inst === 'guitar' && ({
    strum: `An arrow down is a stroke toward the floor, an arrow up comes back.${score.bars.some((b) => b.miss) ? ' A pale arrow is a stroke that misses the strings.' : ''}`,
    pick: 'An arrow down is a pick stroke toward the floor, an arrow up comes back. No arrow means the left hand makes the note.',
    hybrid: 'Arrows are the pick. m is your middle finger and a is your ring finger. No sign means the left hand makes the note.',
  })[score.hand];
  const every = score.bars.flatMap((b) => b.notes);
  const slurs = ['h', 'p', 'b', 'r'].filter((t) => every.some((n) => n.tech === t));
  const thumbed = inst === 'bass' && every.some((n) => n.r === 'p'); const others = [['i', 'index'], ['m', 'middle']].filter(([r]) => every.some((n) => n.r === r)).map(([r, w]) => `${r} is the ${w} finger`);
  const signs = [reading, thumbed && `Under the notes, ${['p is the thumb', ...others].join(', ').replace(/, ([^,]*)$/, ' and $1')}.`, inst === 'bass' && every.some((n) => n.tech === 'x') && 'x is a dead note: a click with no pitch.', (inst === 'guitar' || item.adv) && slurs.length > 0 && `Where notes sit close together, words shrink to letters: ${slurs.map((t) => ({ h: 'h is hammer', p: 'p is pull', b: every.some((n) => n.tech === 'b' && n.by === 2) ? 'b2 is a bend of two frets' : 'b1 is a bend of one fret', r: 'r is release' })[t]).join(', ')}.`, every.some((n) => n.tech === 'o') && '“harm” is a harmonic: touch the string twelve frets above the one you are holding.', every.some((n) => n.tech === 'r') && '“release” lets the bend back down without picking again.', every.some((n) => n.soft) && 'A fret in brackets is a ghost note: hardly played.', every.some((n) => n.grace !== undefined) && '“3/” over a note is a grace note: pick fret 3 and slide up at once.', every.some((n) => n.tech === 'b' && n.by < 1) && 'b½ is a quarter-tone bend, half a fret: just enough to sound sour.', every.some((n) => ['dip', 'dive'].includes(n.tech)) && '“dip” pushes the vibrato arm down a half step and lets it back. “dive” lets the last chord sink. With no arm, let them ring.', every.some((n) => n.tech === 'vib') && '“~” or “shake” is vibrato.', (!score.hand || score.hand === 'fingers') && inst === 'guitar' && every.some((n) => n.r === 'd') && 'An arrow down is a strum toward the floor, with the thumb.', every.some((n) => n.l === 'T') && 'T is your left thumb, hooked over the top of the neck.', item.lick && 'On the neck, the pale dots without a number are the rest of the scale.'].filter(Boolean).join(' ');
  // A pasted tab can go to Claude for its rhythm now, or again with a hint.
  const pasted = item.song?.kind === 'tab' && item.song.text && app.coach.provider ? item.song : null;
  const hint = h('input', { id: 'rhythm-hint', type: 'text', maxlength: 300, placeholder: 'It’s a slow shuffle, bar 1 is a pickup', autocomplete: 'off' });
  const askSay = h('p', { class: 'report', role: 'status' });
  const askBtn = pasted && rhythmButton(app, { id: 'rhythm-go', label: pasted.timed ? 'Ask Claude again' : 'Let Claude read the rhythm', say: askSay, ask: () => ({ text: pasted.text, title: pasted.title, hint: hint.value.trim() }), done: (got) => {
    if (!store.songs.some((x) => x.id === pasted.id)) return;
    showWhenFree(app, askBtn, store.addSong({ ...pasted, ...timedSong(got) }));
  } });
  const retime = pasted && h('div', { class: 'compose' }, h('h2', {}, pasted.timed ? 'Rhythm still wrong?' : 'Rhythm sounds wrong?'), h('p', {}, pasted.timed ? 'Say what Claude should know and it will work the rhythm out again. The notes stay as pasted.' : 'Claude can work it out from the tune, the title and the notes. The notes stay as pasted.'), h('label', { class: 'field' }, h('span', {}, 'What should Claude know?'), hint), askBtn, askSay);
  const words = h('div', { class: 'words' },
    item.why && h('p', { class: 'lead' }, item.why), item.note && h('p', { class: 'lead' }, item.note),
    item.warn && h('p', { class: 'warn' }, item.warn),
    h('dl', {}, item.listen && [h('dt', {}, 'Listen for'), h('dd', {}, item.listen)], item.slip && [h('dt', {}, 'Common slip'), h('dd', {}, item.slip)], signs && [h('dt', {}, 'Signs on the tab'), h('dd', {}, signs)], [h('dt', {}, 'Left hand'), h('dd', {}, tip)]),
    h('div', { class: 'row' },
      item.key && h('button', { type: 'button', class: 'quiet', id: 'see-scale', onclick: () => app.go('neck', { root: KEYS.find((k) => pitchClass(k) === pitchClass(item.key[0])), scale: item.key[1] }) }, `See ${item.key[0]} ${item.key[1]} on the neck`),
      h('button', { type: 'button', class: 'quiet', id: 'loop-hard', onclick: () => app.run({ type: 'loopHard' }) }, 'Loop the hard part'),
      !(item.built && inst === 'guitar') && h('button', { type: 'button', class: 'quiet', id: 'easier', onclick: () => app.run({ type: 'easier' }) }, 'Find easier positions'),
      app.coach.provider && h('button', { type: 'button', class: 'quiet', id: 'ask-coach', onclick: () => app.openCoach() }, 'Ask the coach')), retime);

  // --- view options ---
  const layoutT = choice({ id: 'layout', label: 'Tab', options: [['moving', 'Moving'], ['page', 'Still page']], value: layout, onchange: (v) => app.run({ type: 'layout', layout: v }) });
  const handsT = choice({ id: 'hands', label: 'Fingers shown', options: [['both', 'Both hands'], ['right', 'Picking hand'], ['left', 'Fretting hand'], ['none', 'None']], value: settings.hands, onchange: (v) => app.run({ type: 'hands', show: v }) });
  const zoomRow = h('div', { class: 'zoom', role: 'group', 'aria-label': 'Tab size' }, h('button', { type: 'button', 'aria-label': 'Smaller tab', onclick: () => zoom(-1) }, '−'), h('button', { type: 'button', 'aria-label': 'Bigger tab', onclick: () => zoom(1) }, '+'));
  function zoom(by) { stage.zoom = Math.max(-2, Math.min(2, stage.zoom + by)); store.setting({ zoom: stage.zoom }); }

  function drawPageBox() {
    page = drawPage(score, { hands: stage.hands, width: pageBox.clientWidth || innerWidth - 32, onBar: loopTap });
    fill(pageBox, page.el);
  }
  function setLayout(v) {
    layout = v; layoutT.set(v); stageBox.hidden = v !== 'moving'; pageBox.hidden = v !== 'page'; zoomRow.hidden = v !== 'moving';
    if (v === 'page') drawPageBox(); else stage.size();
  }

  function playAs(way) {
    const to = item.ways?.find((w) => w.way === way);
    if (!to && item.span) return 'Go to the whole piece to change that.';
    if (!to) return item.ways ? 'This one is not written out that way.' : 'Lessons come one way only. Open a song and ask again.';
    if (way !== item.way) app.openItem(app.find(to.id) ?? item, block);
    return to.name;
  }

  // A lick with no open strings slides to other keys, round in fourths from where it was written.
  const nowIn = item.keys?.findIndex((k) => pitchClass(k) === pitchClass(item.key[0]));
  function toKey(root) {
    const k = item.keys?.find((x) => pitchClass(x) === pitchClass(root));
    if (!item.lick) return 'Only licks change key. This one stays as written.';
    if (!k) return item.keys.length > 1 ? 'That key runs off the end of the neck.' : `This one is built on open strings, so it stays in ${item.key[0]}.`;
    // Speed, loop and playing carry over: after a count-in the same bars come round in the new key.
    const { bpm, playing } = player; const looped = player.looped && player.loop.map((x) => x / score.beats);
    app.openItem(app.find(`${item.id}@${k}`), block); player.setBpm(bpm);
    if (looped) player.setLoop(looped[0], looped[1] - 1);
    if (playing) player.play();
    return `In ${keyName(k, item.key[1])}.`;
  }
  const keyRow = item.lick && h('div', { class: 'ways keys' }, item.keys.length > 1
    ? [choice({ id: 'lick-key', label: 'Key', options: item.keys.map((k) => [k, keyName(k, item.key[1])]), value: item.keys[nowIn], onchange: toKey }).el, h('button', { type: 'button', id: 'next-key', onclick: () => app.run({ type: 'nextKey' }) }, 'Next key')]
    : h('p', {}, `In ${item.key[0]} only, because it uses open strings.`));

  // --- sections of a long piece ---
  const [sa, sb] = item.span ?? [0, 0]; const many = item.sections?.length ?? 0; const sectionRow = h('div', { class: 'sections', role: 'group', 'aria-label': 'Sections of this piece' });
  const nameOf = (x) => x.name ?? `Bars ${x.from + 1} to ${x.to + 1}`;
  function toSection(a, b = a) {
    if (!many) return 'This piece is short enough to learn in one go.';
    if (a < 1 || b > many || b < a) return `There are ${many} sections.`;
    const to = app.find(sectionId(item.base, a, b)); app.openItem(to, null); // the plan for the day goes on from the Today screen
    return a === b ? `Section ${a}${to.sections[a - 1].name ? `, ${to.sections[a - 1].name}` : ''}.` : `Sections ${a} to ${b}.`;
  }
  function wholePiece() { app.openItem(app.find(item.base), null); return 'The whole piece.'; }
  function drawSections() {
    if (!many) return;
    const at = (id, goal) => { const p = store.data.progress[inst][id]; return p?.runs ? (isLearned(p, { goal }) ? 'done' : 'begun') : ''; };
    const chip = (id, goal, on, name, bars, go) => h('button', { type: 'button', 'aria-pressed': String(on), class: at(id, goal), 'aria-label': `${name}, ${bars}${{ done: ', at full speed', begun: ', started' }[at(id, goal)] ?? ''}`, onclick: go }, h('b', {}, name), h('span', {}, bars));
    fill(sectionRow,
      chip(item.base, item.wholeGoal ?? item.goal, !item.span, 'The whole piece', `${item.sections.at(-1).to + 1} bars`, wholePiece),
      item.sections.map((x) => chip(sectionId(item.base, x.n), item.goals[x.n - 1], x.n >= sa && x.n <= sb, x.name ? `${x.n}. ${x.name}` : `Section ${x.n}`, `Bars ${x.from + 1} to ${x.to + 1}`, () => toSection(x.n))),
      item.span && sb < many && h('button', { type: 'button', class: 'join', id: 'join-next', onclick: () => app.run({ type: 'section', join: true }) }, `Add section ${sb + 1}`));
    sectionRow.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  const el = h('div', { class: 'practice' },
    h('div', { class: 'title' }, h('button', { type: 'button', class: 'backb', 'aria-label': 'Back', onclick: () => app.run({ type: 'back' }) }, '‹'), h('h1', {}, item.title), showB, block && h('span', { class: 'inlays', role: 'img', 'aria-label': `Block ${block.index + 1} of ${block.total}` }, Array.from({ length: block.total }, (_, i) => h('i', { class: i < block.index ? 'done' : i === block.index ? 'now' : '' })))),
    item.ways?.length > 1 && h('div', { class: 'ways', role: 'group', 'aria-label': 'How to play it' }, item.ways.map((w) => h('button', { type: 'button', 'aria-pressed': String(w.way === item.way), onclick: () => playAs(w.way) }, w.name))),
    keyRow, many > 0 && sectionRow,
    stageBox, pageBox, handsBox,
    h('div', { class: 'plate' },
      h('div', { class: 'plate-blade' }, partsSwitch.el),
      h('div', { class: 'plate-tempo' }, h('button', { type: 'button', class: 'step', 'aria-label': 'Slower', onclick: () => player.setBpm(player.bpm - 4) }, '−'), tempoKnob.el, h('button', { type: 'button', class: 'step', 'aria-label': 'Faster', onclick: () => player.setBpm(player.bpm + 4) }, '+'), h('div', { class: 'readout' }, bpmOut, perMinute)),
      h('div', { class: 'plate-speeds', role: 'group', 'aria-label': 'Speed' }, speeds),
      playBtn),
    h('div', { class: 'under' }, h('div', { class: 'striprow' }, h('div', { class: 'stripwrap' }, strip), whole), h('details', { class: 'more', open: innerWidth >= 900 }, h('summary', {}, 'Tab and sound settings'), h('div', { class: 'opts' }, beatT.el, !solo && bandT.el, clickT.el, countT.el, watchT.el, layoutT.el, handsT.el, zoomRow, h('span', { class: 'volume' }, volume.el, h('span', {}, 'Volume'))))),
    h('div', { class: 'guard desk' }, rating, hand, words));

  const ui = {
    tempo() { if (player.playing) ranAt = player.bpm; bpmOut.textContent = player.bpm; tempoKnob.set(player.bpm); speeds.forEach((b, i) => b.setAttribute('aria-pressed', String(Math.round((item.goal * [50, 75, 100][i]) / 100) === player.bpm))); },
    play() { if (walk) return; ranAt = player.bpm; playBtn.textContent = 'Stop'; playBtn.classList.add('on'); stage.last = null; verdict.textContent = ''; rating.classList.remove('ask'); },
    stop(e) { if (walk) return; playBtn.textContent = 'Play'; playBtn.classList.remove('on'); if (e.laps > 0) rating.classList.add('ask'); },
    loop() { const [a, b] = player.loop.map((x) => x / score.beats); [...strip.children].forEach((c, i) => c.classList.toggle('in', player.looped && i >= a && i < b)); whole.disabled = !player.looped; },
    blocked() { app.toast('The browser is holding back sound. Tap Play once and it will start.'); playBtn.textContent = 'Play'; },
  };
  // Bars are asked for by the number on the page, which in a section does not start at one.
  const here = (c) => { const f = score.first ?? 0; const a = c.from - 1 - f; return a < 0 || a >= score.bars.length ? null : [a, Math.min(c.to - 1 - f, score.bars.length - 1)]; };
  const noBar = () => (item.span ? `This is bars ${barNo(score, 0)} to ${barNo(score, score.bars.length - 1)}.` : `There are only ${score.bars.length} bars.`);
  const off = player.on((e) => ui[e.type]?.(e));
  let raf = 0; let lastSeen = null; let wide = 0;
  const ro = new ResizeObserver(() => { if (layout === 'page' && pageBox.clientWidth && Math.abs(pageBox.clientWidth - wide) > 8) { wide = pageBox.clientWidth; drawPageBox(); } });
  const tick = () => {
    raf = requestAnimationFrame(tick);
    walk?.tick();
    const { beat, counting } = player.position();
    const at = Math.min(score.bars.length - 1, Math.max(0, Math.floor((counting ? player.rest : beat) / score.beats + 1e-6)));
    if (at !== shownBar) { drawHand(at); [...strip.children].forEach((c, i) => c.classList.toggle('at', i === at)); }
    if (score.pace) { const r = player.rateAt(counting ? player.rest : beat); const t = r === 1 ? 'beats a minute' : `${Math.round(player.bpm * r)} here`; if (perMinute.textContent !== t) perMinute.textContent = t; }
    if (layout === 'page') page?.update(counting ? player.rest : beat, player.playing);
    if (block && player.playing && !counting && !walk) {
      if (lastSeen) playedBeats += (performance.now() - lastSeen) / 1000;
      if (playedBeats > block.minutes * 60 && !block.told) { block.told = true; app.toast(`That’s ${block.minutes} minutes. Rate it, then move on.`, { say: true }); }
    }
    lastSeen = player.playing ? performance.now() : null;
  };

  return {
    el, get hints() { return walk ? ['next', 'again', 'stop', 'play', 'slower', 'faster', 'back'] : ['play', 'show me how', 'slower', 'half speed', ...(item.keys?.length > 1 ? ['next key', 'play it in A'] : []), ...(item.span ? [...(sb < many ? ['next section', 'add the next section'] : []), 'whole piece'] : many ? ['section 1'] : []), score.bars.length > 1 ? `loop bar ${barNo(score, 1)}` : 'loop off', solo ? 'band off' : score.hand === 'strum' ? 'just the bass' : 'just the thumb', ...(item.ways ?? []).filter((w) => w.way !== item.way).map((w) => ({ fingers: 'fingerpick it', strum: 'strum it', pick: 'pick the melody', easy: 'simple part', full: 'full part' })[w.way]).filter(Boolean), ...(inst === 'bass' ? ['next beat'] : []), 'clean', 'too easy', 'the hard part']; },
    context: () => ({ piece: item.title, instrument: inst, ...(item.lick ? { built_from_scale: item.key.join(' ') } : {}), technique: { strum: 'strumming with a pick', pick: 'single notes with a pick', hybrid: 'pick and fingers together' }[score.hand] ?? 'fingers', chords: score.bars.map((b) => b.chord), bars: score.bars.length, tempo_now: player.bpm, full_speed: item.goal, clean_runs_in_a_row: progress().streak, runs: progress().runs, ...(many ? { sections_of_this_piece: item.sections.map((x) => `${x.n}. ${nameOf(x)}`), section_now: item.span ? item.span.join(' to ') : 'all of it', first_bar_number: barNo(score, 0) } : {}), bar_now: barNo(score, shownBar), loop: player.looped ? player.loop.map((x) => x / score.beats + (score.first ?? 0)) : null, why: item.why ?? item.note, fingering_note: tip }),
    enter() { drawStrip(); drawSections(); setLayout(layout); watch(watching, false); ui.tempo(); ui.loop(); drawPips(); drawHand(0); stage.start(); moving.start(); tick(); addEventListener('resize', fitWalk); ro.observe(pageBox); },
    leave() { removeEventListener('resize', fitWalk); walk?.close('done'); player.stop(); off(); cancelAnimationFrame(raf); stage.destroy(); moving.destroy(); ro.disconnect(); },
    theme: () => { stage.theme(); moving.theme(); },
    /** Something is going on that a stop should stop, even when no music is playing. */
    busy: () => Boolean(walk?.busy),
    away: () => walk?.pause(),
    run(c) {
      if (walk) { const done = walk.command(c); if (done !== undefined) return done; }
      switch (c.type) {
        case 'play': player.play(); return true;
        case 'stop': player.stop(); return true;
        case 'restart': player.restart(); return true;
        case 'speed': player.setBpm((item.goal * c.percent) / 100); return `${player.bpm}`;
        case 'tempo': player.setBpm(c.bpm); return `${player.bpm}`;
        case 'nudge': player.setBpm(player.bpm + c.by); return `${player.bpm}`;
        case 'loop':
          if (c.from === null) { if (item.span && !player.looped) return wholePiece(); picked = null; player.setLoop(null); return item.span ? 'Whole section' : 'Whole tune'; }
          if (!here(c)) return noBar();
          player.setLoop(here(c)[0], here(c)[1]); return c.from === c.to ? `Looping bar ${c.from}` : `Looping ${c.from} to ${barNo(score, here(c)[1])}`;
        case 'loopHere': player.setLoop(shownBar, shownBar); return `Looping bar ${barNo(score, shownBar)}`;
        case 'loopHard': { const [from, to] = hardBars(item, score); player.setLoop(from, to); return from === to ? `Bar ${barNo(score, to)} is the hard one. Looping it.` : `Bars ${barNo(score, from)} to ${barNo(score, to)}${item.hard ? '' : ', over the change'}.`; }
        case 'walk': {
          const n = score.bars.length; if (c.from && !here(c)) return noBar();
          const [a, b] = c.from ? here(c) : player.looped ? [player.loop[0] / score.beats, player.loop[1] / score.beats - 1] : [0, n - 1];
          showMe(a, b); return true;
        }
        case 'section': {
          if (!many) return toSection(1);
          if (c.join) return !item.span ? 'Open a section first, then add to it.' : sb === many ? 'That was the last section.' : toSection(sa, sb + 1);
          if (c.step) return toSection(item.span ? (c.step > 0 ? sb + 1 : sa - 1) : 1);
          return toSection(c.from, c.to);
        }
        case 'next': return !block && item.span && sb < many ? toSection(sb + 1) : false;
        case 'watch': watch(c.on); return true;
        case 'beat': { const ids = Object.keys(beatNames); return setBeat(c.beat === 'next' ? ids[(ids.indexOf(beat) + 1) % ids.length] : c.beat); }
        case 'parts': setParts(c.parts); return true;
        case 'way': return playAs(c.way);
        case 'key': return item.lick || c.move ? toKey(c.root) : false;
        case 'nextKey': return item.keys?.length > 1 ? toKey(item.keys[(nowIn + 1) % item.keys.length]) : toKey('');
        case 'toggle': player.mix[c.what] = c.on; if (c.what === 'band' && solo) partsSwitch.set(c.on ? 'both' : 'fingers'); ({ band: bandT, click: clickT, countIn: countT })[c.what].set(c.on); return true;
        case 'layout': setLayout(c.layout); store.setting({ layout: c.layout }); return true;
        case 'zoom': zoom(c.by); return true;
        case 'hands': stage.hands = c.show; handsT.set(c.show); store.setting({ hands: c.show }); if (layout === 'page') drawPageBox(); return true;
        case 'rate': rate(c.grade); return true;
        case 'tip': return [item.why ?? item.note, item.listen && `Listen for this: ${item.listen}`].filter(Boolean).join(' ') || tip;
        case 'easier': {
          const r = item.built && inst === 'guitar' ? null : refret(score);
          if (!r) return item.built ? 'The positions here are part of the piece. This works on tabs you bring in.' : 'These positions are already the easiest I can find.';
          const looped = player.looped ? player.loop.map((x) => x / score.beats) : null; const bpm = player.bpm;
          score = annotate(r.score); load(); player.setBpm(bpm); if (looped) player.setLoop(looped[0], looped[1] - 1);
          stage.setScore(score); moving.setScore(score); drawStrip(); drawHand(0); ui.loop(); if (layout === 'page') drawPageBox();
          return `Moved ${r.moved} note${r.moved === 1 ? '' : 's'}. Same pitches, less travel.`;
        }
        default: return false;
      }
    },
    total: scoreBeats(score),
  };
}
