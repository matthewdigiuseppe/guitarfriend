import { h, fill } from '../ui/dom.js';
import { drawNeck } from '../ui/neck.js';
import { choice, toggle } from '../ui/controls.js';
import { KEYS, SCALES, TUNINGS, scaleNotes, parseChord, neckPositions, pitchAt, transposeChord, mod, pitchClass } from '../music/theory.js';
import { bassLine, pickProgression } from '../music/score.js';
import { licksFor, shiftTo } from '../content/licks.js';

// What a band plays behind each kind of scale, written in C or C minor.
const JAMS = {
  major: ['C', 'C', 'F', 'C', 'C', 'C', 'G7', 'G7', 'C', 'C7', 'F', 'F', 'C', 'G7', 'C', 'C'],
  blues: ['C7', 'C7', 'C7', 'C7', 'F7', 'F7', 'C7', 'C7', 'G7', 'F7', 'C7', 'G7'],
  minor: ['Cm', 'Cm', 'Fm', 'Cm', 'Cm', 'Ab', 'G7', 'Cm'],
  dorian: ['Cm7', 'Cm7', 'F7', 'F7'],
  mixo: ['C7', 'C7', 'Bb', 'F', 'C7', 'C7', 'Bb', 'C7'],
};
const JAM_FOR = { major: 'major', 'major pentatonic': 'major', country: 'major', mixolydian: 'mixo', minor: 'minor', 'minor pentatonic': 'blues', blues: 'blues', dorian: 'dorian' };

export function neckView(app, arg = {}) {
  const { inst, player, engine } = app;
  const st = app.neckState; Object.assign(st, arg);
  const wide = () => innerWidth >= 760;
  if (st.area === undefined) st.area = 'open';
  let jamming = false; let walking = 0; let raf = 0; let shown = '';
  const board = h('div', { class: 'neckwrap' });
  const now = h('p', { class: 'jamnow', role: 'status' });
  const notesLine = h('p', { class: 'notesline' });
  const about = h('p', {});
  const licks = h('ol', { class: 'lessons', id: 'neck-licks' });
  /** Tunes made from the scale on screen, in the key on screen where the lick can move there. */
  function drawLicks() {
    fill(licks, licksFor(inst, st.scale).filter((l) => inst === 'guitar' || app.level === 'advanced' || !l.adv).map((l) => { const here = shiftTo(l, st.root) !== null; return h('li', {}, h('button', { type: 'button', onclick: () => app.open(here ? `${l.id}@${st.root}` : l.id) }, h('span', { class: 'lt' }, l.title), h('span', { class: 'lb' }, `in ${here ? st.root : l.key[0]}`))); }));
  }

  function window_() {
    if (st.area === 'all') return [0, 15];
    if (st.area === 'open') return [0, 4];
    const f = Number(st.area); return [f, f + 4];
  }
  function draw(chord = null) {
    const notes = scaleNotes(st.root, st.scale); const [from, to] = window_();
    const tones = chord ? parseChord(chord).tones : null;
    const pcs = notes.map((n) => ({ ...n, tone: tones?.find((t) => t.pc === n.pc) }));
    const extra = tones ? tones.filter((t) => !notes.some((n) => n.pc === t.pc)).map((t) => ({ pc: t.pc, name: t.name, degree: '', tone: t })) : [];
    const marks = neckPositions(TUNINGS[inst], [...pcs, ...extra], from, to).map((m) => ({
      ...m, label: st.labels === 'names' ? m.name : m.degree || m.name,
      kind: tones ? (m.tone ? (m.pc === tones[0].pc ? 'root' : 'tone') : 'ghost') : m.pc === notes[0].pc ? 'root' : 'scale',
    }));
    fill(board, drawNeck({ inst, from, to, marks, width: st.area === 'all' ? 1080 : wide() ? 900 : 420, rowH: inst === 'bass' ? 44 : wide() || st.area === 'all' ? 36 : 38, label: `${st.root} ${st.scale} on the ${inst} neck`, onTap: (s, f) => { engine.wake(); engine.pluck(pitchAt(TUNINGS[inst], s, f), 0, { inst, voice: 'tap' + s, gain: 0.7 }); flash(s, f); } }));
    board.classList.toggle('scrolls', st.area === 'all');
    fill(notesLine, notes.map((n) => h('span', {}, h('b', {}, n.name), h('i', {}, n.degree))));
    about.textContent = SCALES[st.scale].feel;
    if (!chord) drawLicks();
  }
  function flash(s, f) { const m = board.querySelector(`[data-at="${s}-${f}"]`); if (!m) return; m.classList.add('lit'); setTimeout(() => m.classList.remove('lit'), 260); }

  /** Up and back down the shape on screen. */
  async function walk() {
    stop(); await engine.wake();
    const notes = scaleNotes(st.root, st.scale); const [from, to] = window_();
    const all = neckPositions(TUNINGS[inst], notes, from, Math.min(to, from + 4)).map((p) => ({ ...p, midi: pitchAt(TUNINGS[inst], p.s, p.f) })).sort((a, b) => a.midi - b.midi || a.f - b.f).filter((p, i, a) => i === 0 || p.midi !== a[i - 1].midi);
    const run = [...all, ...all.slice(0, -1).reverse()]; const id = ++walking; const gap = 60 / st.bpm / 2; const t0 = engine.now + 0.08;
    walkB.textContent = 'Stop';
    run.forEach((p, i) => { engine.note(p.midi, inst); setTimeout(() => { if (walking !== id) return; engine.pluck(p.midi, t0 + i * gap, { inst, voice: 'me' + p.s, gain: 0.7 }); setTimeout(() => walking === id && flash(p.s, p.f), 60); if (i === run.length - 1) { walking = 0; walkB.textContent = 'Play the shape'; } }, Math.max(0, i * gap * 1000 - 10)); });
  }
  async function jam() {
    if (jamming) return stop();
    stop();
    const base = JAMS[JAM_FOR[st.scale]]; const chords = base.map((c) => transposeChord(c, 'C', st.root));
    const bpm = st.bpm; const bass = bassLine(chords, { bpm }); const gtr = pickProgression(chords, { pattern: 'answer', bpm });
    const silent = { ...gtr, bars: gtr.bars.map((b) => ({ chord: b.chord, notes: [] })) };
    player.load(silent, inst === 'bass' ? [gtr] : [bass, gtr]);
    Object.assign(player.mix, { band: true, click: false, countIn: true }); player.setBpm(bpm);
    jamming = true; shown = ''; jamB.textContent = 'Stop the band'; player.play();
    const tick = () => {
      if (!jamming) return; raf = requestAnimationFrame(tick);
      const { beat, counting } = player.position(); const i = Math.min(chords.length - 1, Math.max(0, Math.floor(beat / 4))); const c = counting ? chords[0] : chords[i];
      if (c !== shown) { shown = c; draw(c); const next = chords[(i + 1) % chords.length]; now.textContent = `${c}. The bright notes are inside this chord, so land on one.${next !== c ? ` ${next} is next.` : ''}`; }
    };
    tick();
  }
  function stop() { walking = 0; walkB.textContent = 'Play the shape'; if (jamming) { jamming = false; cancelAnimationFrame(raf); player.stop(); player.mix.click = true; jamB.textContent = 'Jam with a band'; now.textContent = ''; draw(); } }
  const again = () => { const was = jamming; stop(); draw(); if (was) jam(); };

  const rootC = choice({ id: 'neck-root', label: 'Key', options: KEYS.map((k) => [k, k]), value: st.root, onchange: (v) => { st.root = v; again(); } });
  const scaleC = choice({ id: 'neck-scale', label: 'Scale', options: Object.entries(SCALES).map(([k, s]) => [k, s.name]), value: st.scale, onchange: (v) => { st.scale = v; again(); } });
  const areaC = choice({ id: 'neck-area', label: 'Where on the neck', options: [['open', 'Open, frets 0 to 4'], ['2', 'Frets 2 to 6'], ['4', 'Frets 4 to 8'], ['7', 'Frets 7 to 11'], ['9', 'Frets 9 to 13'], ['all', 'Whole neck']], value: st.area, onchange: (v) => { st.area = v; draw(jamming ? shown : null); } });
  const labT = toggle({ id: 'neck-labels', label: 'Note names', value: st.labels === 'names', onchange: (on) => { st.labels = on ? 'names' : 'degrees'; draw(jamming ? shown : null); } });
  const bpmC = choice({ id: 'neck-bpm', label: 'Tempo', options: [60, 72, 84, 96, 108, 120, 140].map((b) => [String(b), String(b)]), value: String(st.bpm), onchange: (v) => { st.bpm = Number(v); if (jamming) player.setBpm(st.bpm); } });
  const walkB = h('button', { type: 'button', id: 'walk', onclick: () => (walking ? stop() : walk()) }, 'Play the shape');
  const jamB = h('button', { type: 'button', class: 'big', id: 'jam', onclick: jam }, 'Jam with a band');

  const el = h('div', { class: 'neckview' },
    h('div', { class: 'marquee' }, h('h1', {}, 'The neck')),
    h('div', { class: 'neckband' }, board),
    h('div', { class: 'guard' },
      h('div', { class: 'opts big-opts' }, rootC.el, scaleC.el, areaC.el, bpmC.el, labT.el),
      h('div', { class: 'row' }, jamB, walkB), now,
      h('div', { class: 'twocol' }, h('div', {}, h('h2', {}, 'What it sounds like'), about, notesLine),
        h('div', {}, h('h2', {}, 'How to use it'), h('p', {}, inst === 'bass' ? 'Start on the root, the bright note. Play it on beat one of every bar and add one other note. That is already a bass line.' : 'Start the band and play only the bright notes, one per bar. Then connect them with the others. That is how a solo follows the chords instead of floating over them.'))),
      h('div', { class: 'path neck-licks' }, h('div', {}, h('h2', {}, 'Licks from this scale'), h('p', {}, 'These open in the moving tab with a band behind them.')), licks)));
  return {
    el, hints: ['G major pentatonic', 'jam in A', 'E minor pentatonic', 'faster', 'stop'], enter: () => draw(), leave: stop, theme() {},
    context: () => ({ screen: 'neck', instrument: inst, root: st.root, scale: st.scale, notes: scaleNotes(st.root, st.scale).map((n) => n.name), jamming, chord_now: jamming ? shown : null }),
    run(c) {
      const speed = (v) => { st.bpm = Math.min(200, Math.max(40, v)); bpmC.input.value = String(st.bpm); if (jamming) player.setBpm(st.bpm); return `${st.bpm}`; };
      switch (c.type) {
        case 'scale': Object.assign(st, { root: c.root, scale: c.scale }); rootC.set(c.root); scaleC.set(c.scale); again(); return `${c.root} ${SCALES[c.scale].name.toLowerCase()}`;
        case 'jam': stop(); if (c.root) Object.assign(st, { root: c.root, scale: c.scale ?? st.scale }); if (c.bpm) st.bpm = c.bpm; rootC.set(st.root); scaleC.set(st.scale); draw(); jam(); return true;
        case 'key': st.root = KEYS.find((k) => pitchClass(k) === mod(pitchClass(c.root), 12)); rootC.set(st.root); again(); return true;
        case 'play': if (!jamming) jam(); return true;
        case 'stop': stop(); return true;
        case 'nudge': return speed(st.bpm + c.by);
        case 'tempo': return speed(c.bpm);
        case 'toggle': if (c.what === 'click') player.mix.click = c.on; else if (c.what === 'band' && c.on !== jamming) jam(); return true;
        default: return false;
      }
    },
  };
}
