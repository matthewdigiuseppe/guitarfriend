import { h, s, fill } from '../ui/dom.js';
import { Mic, micProblem } from '../audio/mic.js';
import { TUNINGS, STRING_NAMES, freqToMidi } from '../music/theory.js';
import { analyseTiming, describeTiming } from '../audio/timing.js';
import { choice } from '../ui/controls.js';

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export function tuneView(app, arg) {
  const { inst, engine, voice, store } = app; const mic = new Mic(engine);
  let on = null; let held = false; let recent = []; let run = null;
  const take = () => { if (!held) { held = true; voice.hold(); } };
  const free = () => { if (held) { held = false; voice.release(); } };

  // --- tuner ---
  const needle = s('g', { class: 'needle' }, s('path', { d: 'M-3 0L0 -168L3 0Z' }), s('circle', { r: 11 }));
  const zone = s('path', { d: arc(-5, 5, 158), class: 'zone' });
  const dial = s('svg', { viewBox: '-200 -190 400 214', class: 'dial', role: 'img', 'aria-label': 'Tuning needle' },
    s('path', { d: arc(-50, 50, 158), class: 'scale-arc' }), zone,
    [-50, -25, 0, 25, 50].map((c) => { const a = ((c * 1.2 - 90) * Math.PI) / 180; return s('line', { x1: Math.cos(a) * 146, y1: Math.sin(a) * 146, x2: Math.cos(a) * 170, y2: Math.sin(a) * 170, class: 'tickm' }); }), s('text', { x: -168, y: -98, class: 'neck-num' }, 'flat'), s('text', { x: 142, y: -98, class: 'neck-num' }, 'sharp'), needle);
  function arc(a, b, r) { const p = (c) => { const t = ((c * 1.2 - 90) * Math.PI) / 180; return `${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`; }; return `M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`; }
  const note = h('p', { class: 'heard' }, 'Play a string'); const advice = h('p', { class: 'advice', role: 'status' }, '');
  const pegs = h('div', { class: 'pegs' }, TUNINGS[inst].map((m, i) => h('button', { type: 'button', 'data-s': i + 1, 'aria-label': `Hear string ${i + 1}, ${STRING_NAMES[inst][i]}`, onclick: () => { engine.wake(); engine.pluck(m, 0, { inst, voice: 'ref' + i, gain: 0.8 }); } }, h('b', {}, STRING_NAMES[inst][i]), h('span', {}, i + 1))).reverse());
  const listenB = h('button', { type: 'button', class: 'big', id: 'tuner-on', onclick: () => (on === 'tune' ? off() : tune()) }, 'Listen to my strings');
  async function open(btn) {
    take();
    try { await mic.open(); return true; } catch (e) { mic.close(); free(); (btn === listenB ? advice : verdict).textContent = micProblem(e); return false; }
  }
  function off() { on = null; clearTimeout(run?.timer); run = null; mic.close(); free(); listenB.textContent = 'Listen to my strings'; checkB.textContent = 'Start the check'; lamp.hidden = true; }
  async function tune() {
    off(); if (!(await open(listenB))) return;
    on = 'tune'; listenB.textContent = 'Stop listening'; lamp.hidden = false; recent = [];
    mic.tune(inst, (r) => {
      const f = typeof r === 'number' ? r : r?.freq; if (!f) { recent.shift(); return; }
      recent.push(freqToMidi(f)); if (recent.length > 5) recent.shift();
      const m = [...recent].sort((a, b) => a - b)[recent.length >> 1];
      const target = TUNINGS[inst].reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)); const st = TUNINGS[inst].indexOf(target) + 1;
      const cents = (m - target) * 100; const shown = Math.max(-50, Math.min(50, cents));
      needle.style.transform = `rotate(${shown * 1.2}deg)`;
      const good = Math.abs(cents) <= 5; dial.classList.toggle('good', good);
      const nearest = Math.round(m); note.textContent = NAMES[((nearest % 12) + 12) % 12];
      for (const b of pegs.children) b.classList.toggle('on', Number(b.dataset.s) === st);
      const word = `String ${st}, ${STRING_NAMES[inst][st - 1]}`;
      advice.textContent = good ? `${word} is in tune.` : Math.abs(cents) > 250 ? `Closest is ${word.toLowerCase()}, but it is a long way off. ${cents < 0 ? 'Tighten' : 'Loosen'} it slowly.` : `${word} is ${cents < 0 ? 'flat. Tighten it.' : 'sharp. Loosen it.'}`;
    });
  }

  // --- timing ---
  const verdict = h('p', { class: 'verdict', role: 'status' }); const plot = h('div', { class: 'plot' }); const past = h('div', { class: 'plot' });
  const lamp = h('span', { class: 'lamp', hidden: true }, 'Microphone on');
  const bpmC = choice({ id: 'time-bpm', label: 'Tempo', options: [50, 60, 70, 80, 90, 100, 110, 120].map((b) => [String(b), String(b)]), value: '70', onchange() {} });
  const perC = choice({ id: 'time-per', label: 'Notes', options: [['1', 'One on each beat'], ['2', 'Two on each beat']], value: '1', onchange() {} });
  const checkB = h('button', { type: 'button', class: 'big', id: 'timing-go', onclick: () => (on === 'time' ? off() : check()) }, 'Start the check');
  async function check() {
    off(); app.player.stop(); if (!(await open(checkB))) return;
    on = 'time'; lamp.hidden = false; checkB.textContent = 'Stop'; fill(plot);
    const bpm = Number(bpmC.input.value); const per = Number(perC.input.value); const beat = 60 / bpm; const beats = 16; const t0 = engine.now + 0.4; const go = t0 + 4 * beat; const hits = [];
    for (let i = 0; i < 4; i++) engine.drum(i ? 'click' : 'clickHi', t0 + i * beat, 0.8);
    verdict.textContent = 'Four clicks, then you carry on alone.';
    mic.onsets((t) => { if (t > go - beat * 0.4 && t < go + (beats + 0.5) * beat) { hits.push(t); if (on === 'time') verdict.textContent = `Keep going. Heard ${hits.length}.`; } });
    run = { timer: setTimeout(() => {
      off(); const r = { ...analyseTiming(hits, { bpm, per }), bpm }; verdict.textContent = describeTiming(r, store.timings(inst)); app.speak(verdict.textContent);
      if (r.ok) { store.addTiming({ at: Date.now(), inst, bpm, per, steadiness: Math.round(r.steadiness * 10) / 10, drift: Math.round(r.drift * 10) / 10, playedBpm: Math.round(r.playedBpm * 10) / 10 }); drawPlot(r); drawPast(); }
    }, (go + (beats + 0.6) * beat - engine.now) * 1000) };
  }
  function drawPlot(r) {
    const W = 560; const H = 170; const top = Math.max(40, ...r.resid.map((p) => Math.abs(p.ms))) * 1.15; const X = (k) => 44 + (k / Math.max(1, r.steps - 1)) * (W - 60); const Y = (ms) => H / 2 - 8 + (ms / top) * (H / 2 - 18);
    fill(plot, h('h3', {}, 'Each note against your own beat'), s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Notes spread about ${Math.round(r.steadiness)} milliseconds either side of an even beat.` },
      s('rect', { x: 44, width: W - 60, y: Y(-r.steadiness), height: Y(r.steadiness) - Y(-r.steadiness), class: 'spread' }), s('line', { x1: 44, x2: W - 16, y1: Y(0), y2: Y(0), class: 'zero' }), s('text', { x: 0, y: 16, class: 'neck-num' }, 'early'), s('text', { x: 0, y: H - 18, class: 'neck-num' }, 'late'),
      r.resid.map((p) => s('circle', { cx: X(p.k), cy: Y(p.ms), r: 5.5, class: 'pt' }, s('title', {}, `Note ${p.k + 1}: ${Math.abs(Math.round(p.ms))} ms ${p.ms < 0 ? 'early' : 'late'}`)))), h('p', { class: 'cap-note' }, `The band covers ${Math.round(r.steadiness)} milliseconds either side.`));
  }
  function drawPast() {
    const t = store.timings(inst).slice(-24); if (t.length < 2) { fill(past, t.length ? h('p', { class: 'cap-note' }, 'One check saved. After a second you will see a line.') : ''); return; }
    const W = 560; const H = 150; const top = Math.max(...t.map((p) => p.steadiness)) * 1.15; const X = (i) => 44 + (i / (t.length - 1)) * (W - 66); const Y = (v) => H - 24 - (v / top) * (H - 44);
    fill(past, h('h3', {}, 'Steadiness over your last checks, lower is better'), s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `From ${t[0].steadiness} to ${t.at(-1).steadiness} milliseconds over ${t.length} checks.` },
      s('line', { x1: 44, x2: W - 16, y1: Y(0), y2: Y(0), class: 'zero' }), s('text', { x: 0, y: Y(0) + 4, class: 'neck-num' }, '0 ms'), s('text', { x: 0, y: Y(top / 1.15) + 4, class: 'neck-num' }, `${Math.round(top / 1.15)}`), s('polyline', { points: t.map((p, i) => `${X(i)},${Y(p.steadiness)}`).join(' '), class: 'trend' }),
      t.map((p, i) => s('circle', { cx: X(i), cy: Y(p.steadiness), r: 5, class: 'pt' }, s('title', {}, `${new Date(p.at).toLocaleDateString()}: ${p.steadiness} ms at ${p.bpm}`)))), h('p', { class: 'cap-note' }, 'Checks at different tempos are not strictly comparable.'));
  }

  const el = h('div', { class: 'tuneview' }, h('div', { class: 'marquee' }, h('h1', {}, 'In tune, in time')),
    h('div', { class: 'guard two' },
      h('section', { class: 'tuner' }, h('h2', {}, 'Tuner'), dial, note, advice, listenB, pegs, h('p', { class: 'cap-note' }, 'Tap a letter to hear the note. Voice control pauses while the microphone listens to your strings.')),
      h('section', { class: 'timing' }, h('h2', {}, 'Timing check'), h('p', {}, 'Four clicks, then silence. You keep the beat for four bars on one string. The click stops so that the result is about you, not about how well you follow.'), h('div', { class: 'opts' }, bpmC.el, perC.el), h('div', { class: 'row' }, checkB, lamp), verdict, plot, past)));
  return {
    el, hints: ['check my timing', 'today', 'songs'], enter() { drawPast(); if (arg?.timing) app.toast('Press Start the check, then play on the fifth click.', { say: true }); }, leave: off, context: () => ({ screen: 'tuner and timing', instrument: inst, last_checks: store.timings(inst).slice(-5) }),
    run(c) { if (c.type === 'timing') { check(); return true; } if (c.type === 'stop') { off(); return true; } if (c.type === 'tempo') { bpmC.input.value = String(Math.round(c.bpm / 10) * 10); return true; } return false; },
  };
}
