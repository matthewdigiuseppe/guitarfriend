import { h, s, fill } from '../ui/dom.js';
import { chordBox } from '../ui/neck.js';
import { KEYS, keyChords, fromNashville, capoOptions, parseChord, scaleNotes, chordInWords } from '../music/theory.js';
import { chordShape } from '../music/shapes.js';
import { choice } from '../ui/controls.js';
import { PATTERNS } from '../music/score.js';

const IDEAS = [
  ['1 4 1 5', 'A great deal of country music. Three chords, all major.'],
  ['1 6m 4 5', 'Adds the sad cousin of home. Fifties slow dances live here.'],
  ['1 5 6m 4', 'The modern radio loop. Starts at home and never quite lands.'],
  ['1 1 4 1 5 4 1 5', 'A short blues. Make every chord a 7 to roughen it up.'],
  ['2m 5 1 1', 'The strongest way home. Listen to the 5 lean.'],
];
const WHY = {
  1: 'Home. Songs start and end here because it sounds finished.',
  '2m': 'Leads into the 5. Often stands in for the 4.',
  '3m': 'Shares two notes with the 1, so it softens without leaving.',
  4: 'Away from home but relaxed. The chorus often starts here.',
  5: 'Pulls back to the 1. Its third is one fret below home, and your ear wants that fret closed.',
  '6m': 'Relative minor. Same notes as the key, different home, sadder.',
  '7dim': 'All tension. In country you will usually meet it as a passing chord.',
};
export function theoryView(app) {
  const { inst, engine } = app; const st = app.theoryState;
  const ring = h('div', { class: 'ring' }); const table = h('div', { class: 'numbers' }); const detail = h('div', { class: 'detail' }); const capo = h('div', { class: 'capo-side' });
  let current = '1';

  function strum(name) {
    engine.wake();
    if (inst === 'bass') { const c = parseChord(name); const root = scaleNotes(c.root, 'major')[0].pc; engine.pluck(28 + ((root - 4 + 12) % 12), 0, { inst: 'bass', voice: 'x', gain: 0.8 }); return; }
    const sh = chordShape(name); const open = [64, 59, 55, 50, 45, 40]; let i = 0; const t = engine.now + 0.05;
    for (let k = 5; k >= 0; k--) if (sh.frets[k] !== null) engine.pluck(open[k] + sh.frets[k], t + i++ * 0.022, { voice: 'st' + k, gain: 0.42 });
  }
  function drawRing() {
    const R = 150; const svg = s('svg', { viewBox: '-190 -190 380 380', class: 'fifths', role: 'group', 'aria-label': 'Circle of fifths. Neighbours share the most chords.' });
    const at = KEYS.indexOf(st.key);
    svg.append(s('circle', { r: 184, class: 'plate-edge' }), s('circle', { r: 104, class: 'skirt' }), s('circle', { r: 74, class: 'cap' }));
    svg.append(s('rect', { x: -3, y: -98, width: 6, height: 40, rx: 3, class: 'pointer', transform: `rotate(${at * 30})` }));
    KEYS.forEach((k, i) => {
      const a = (i * 30 - 90) * (Math.PI / 180); const x = Math.cos(a) * R; const y = Math.sin(a) * R;
      const d = Math.min((i - at + 12) % 12, (at - i + 12) % 12);
      svg.append(s('g', { role: 'button', tabindex: 0, 'aria-label': `Key of ${k}`, 'aria-pressed': String(i === at), class: `key ${d === 0 ? 'home' : d === 1 ? 'near' : ''}`, onclick: () => setKey(k), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setKey(k); } } },
        s('circle', { cx: x, cy: y, r: 27 }), s('text', { x, y: y + 7, 'text-anchor': 'middle' }, k)));
    });
    svg.append(s('text', { y: 9, 'text-anchor': 'middle', class: 'ringkey' }, st.key));
    fill(ring, svg);
  }
  function drawNumbers() {
    fill(table, keyChords(st.key).map((c) => h('button', { type: 'button', 'aria-pressed': String(c.number === current), class: /m|dim/.test(c.number) ? 'minor' : '', onclick: () => { current = c.number; strum(c.chord); drawNumbers(); } }, h('b', {}, c.number), h('span', {}, c.chord), h('i', {}, c.role))));
    const c = keyChords(st.key).find((x) => x.number === current); const p = parseChord(c.chord); const sh = chordShape(c.chord);
    fill(detail, inst === 'guitar' && sh && chordBox({ name: c.chord, ...sh }), h('div', {}, h('h3', {}, chordInWords(c.chord)), h('p', {}, WHY[current]), h('p', { class: 'tones' }, `Made of ${p.tones.map((t) => t.name).join(', ')}.`), inst === 'guitar' && h('button', { type: 'button', class: 'quiet', onclick: () => app.showChord(c.chord) }, 'All the ways to play it')));
  }
  function drawCapo() {
    const opts = capoOptions(st.key).slice(0, 3);
    fill(capo, h('h2', {}, 'Easy shapes for this key'), h('ul', { class: 'capo' }, opts.map((o) => h('li', {}, o.capo === 0 ? `Play ${o.shape} shapes with no capo.` : `Capo at fret ${o.capo}, then play ${o.shape} shapes.`))));
  }
  function setKey(k) { st.key = k; drawRing(); drawNumbers(); drawCapo(); look(); }

  const input = h('input', { id: 'prog', type: 'text', value: st.prog, autocomplete: 'off', spellcheck: 'false', oninput: () => { st.prog = input.value; look(); } });
  const pattern = choice({ id: 'prog-pattern', label: 'Picking pattern', options: Object.entries(PATTERNS).map(([k, p]) => [k, p.name]), value: 'travis', onchange() {} });
  const reading = h('p', { class: 'reading', role: 'status' });
  const go = h('button', { type: 'button', class: 'big', id: 'prog-play', onclick: play }, 'Practise this');
  const chords = () => input.value.trim().split(/[\s,|-]+/).filter(Boolean).map((n) => fromNashville(n, st.key) ?? parseChord(n)?.name ?? null);
  function look() {
    const c = chords(); const bad = c.indexOf(null); go.disabled = !c.length || bad >= 0 || c.length > 32;
    reading.textContent = !c.length ? 'Type numbers from 1 to 7 with spaces between.' : bad >= 0 ? `I can’t read “${input.value.trim().split(/[\s,|-]+/)[bad]}”. Use 1 to 7, with m for minor or 7 for a seventh.` : `In ${st.key}: ${c.join(', ')}`;
  }
  function play() {
    const c = chords(); if (go.disabled) return;
    const song = { id: `u-prog-${st.key}-${input.value.trim().replace(/\W+/g, '')}`, kind: 'chart', chords: c, pattern: pattern.input.value, title: `${input.value.trim()} in ${st.key}`, bpm: 88 };
    app.openItem(app.customItem(song));
  }

  const el = h('div', { class: 'theoryview' },
    h('div', { class: 'marquee' }, h('h1', {}, 'How songs fit together')),
    h('div', { class: 'guard' },
      h('div', { class: 'twocol keycol' },
        h('div', {}, ring, h('p', { class: 'cap-note' }, 'Turn to a key. The keys on either side share all but one note with it.')),
        h('div', {}, h('h2', {}, 'The chords, by number'), h('p', {}, 'Nashville players call chords by number so a song can change key without a new chart. Tap to hear each one.'), table, detail)),
      h('div', { class: 'twocol' },
        h('div', {}, h('h2', {}, 'Build a song from numbers'), h('label', { class: 'field' }, h('span', {}, 'Numbers'), input), reading, h('div', { class: 'opts' }, inst === 'guitar' && pattern.el, go),
          inst === 'guitar' ? capo : h('div', { class: 'capo-side' }, h('h2', {}, 'What the bass does with it'), h('p', {}, 'Play the root on beat one and the fifth on beat three. The fifth is one string over and two frets up, whatever the chord. When the number changes, move the whole shape.'))),
        h('div', {}, h('h2', {}, 'Ones worth knowing'), h('ul', { class: 'ideas' }, IDEAS.map(([n, t]) => h('li', {}, h('button', { type: 'button', onclick: () => { input.value = n; st.prog = n; look(); } }, h('b', {}, n), h('span', {}, t)))))))));
  return {
    el, hints: ['key of D', 'key of B flat', 'show me F sharp minor', 'play'], enter: () => setKey(st.key), context: () => ({ screen: 'theory', instrument: inst, key: st.key, progression: st.prog }),
    run(c) { if (c.type === 'key') { setKey(c.root); return `Key of ${c.root}`; } if (c.type === 'play') { play(); return true; } return false; },
  };
}
