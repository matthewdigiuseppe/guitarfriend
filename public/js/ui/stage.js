// The tab stage. The strings stay put and ring; the tab slides along them at the speed of the music
// and passes over a pickup, which is the moment to play it.
import { cssVar, calm } from './dom.js';
import { flatNotes, techWord, shortWord, signOwner, fretText, isStroke } from '../music/score.js';

const ZOOMS = [0.7, 0.85, 1, 1.25, 1.55];
export class Stage {
  constructor(canvas, player, { onscrub }) {
    Object.assign(this, { canvas, player, onscrub });
    this.g = canvas.getContext('2d');
    this.hands = 'both'; this.zoom = 0;
    this.buzz = [];
    this.last = null;
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(canvas);
    this.bind();
  }
  destroy() { cancelAnimationFrame(this.raf); this.raf = 0; this.ro.disconnect(); }
  setScore(score) {
    this.score = score; this.notes = flatNotes(score); this.strings = score.tuning.length;
    for (const n of this.notes) {
      const mates = this.notes.filter((m) => m.at === n.at);
      // One stroke across several strings gets one arrow, under the lowest of them.
      n.sign = n.r && !mates.some((m) => m.r === n.r && m.s > n.s) ? n.r : null;
      n.roof = mates.some((m) => m.s === n.s + 1); // another note right below, so nothing fits between
      n.stack = new Set(mates.filter((m) => m.r && m.r !== n.r && m.s > n.s).map((m) => m.r)).size;
      n.word = signOwner(n, mates) ? techWord(n) : null; n.says = fretText(n); n.brief = n.word && shortWord(n);
    }
    this.misses = score.bars.flatMap((b, i) => (b.miss ?? []).map((m) => ({ at: i * score.beats + m.t, sign: m.r })));
    const starts = [...new Set(this.notes.map((n) => n.at))].sort((x, y) => x - y);
    this.finest = starts.slice(1).reduce((m, t, i) => Math.min(m, t - starts[i]), 1);
    this.over = this.notes.some((n) => n.s === 1 && n.word) ? 13 : 0; // words above the first string need a row of their own
    this.under = this.finest <= 0.5 && this.notes.some((n) => n.s === this.strings && n.f > 0 && n.l) ? 13 : 0; // and so do finger numbers below the last
    this.late = score.swing ? 2 / 3 : 0.5;
    this.buzz = Array.from({ length: this.strings }, () => ({ amp: 0, at: 0 }));
    this.size();
  }
  get height() { return this.lane.top + this.gap * (this.strings - 1) + this.lane.bottom; }
  size() {
    if (!this.score) return;
    const w = this.canvas.clientWidth || 360;
    const wide = w >= 700;
    this.gap = this.strings === 4 ? (wide ? 50 : 42) : wide ? 40 : 34;
    this.lane = { top: (wide ? 70 : 62) + this.over, bottom: (wide ? 58 : 52) + this.under };
    const least = wide ? 30 : 27; this.least = this.lane.top + this.lane.bottom + least * (this.strings - 1);
    if (this.room) this.gap = Math.max(least, Math.min(this.gap, (this.room - this.lane.top - this.lane.bottom) / (this.strings - 1))); // sharing the screen with the walkthrough
    this.r = Math.min(this.gap * 0.42, wide ? 17 : 14.5) * (this.finest < 0.4 ? (wide ? 0.9 : 0.84) : 1); // smaller for triplets and sixteenths, so more of them fit
    this.w = w; this.x0 = Math.max(74, Math.min(260, w * 0.24));
    this.base = wide ? 104 : 78;
    const dpr = Math.min(3, devicePixelRatio || 1);
    this.canvas.style.height = this.height + 'px';
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(this.height * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.theme();
    this.draw(performance.now());
  }
  theme() {
    const v = (n) => cssVar(n);
    // light-dark() only resolves on a real property, so read colours back off a probe.
    const probe = document.createElement('i'); this.canvas.parentNode?.append(probe);
    const read = (n) => { probe.style.color = `var(${n})`; return getComputedStyle(probe).color; };
    this.c = { ink: read('--ink'), soft: read('--soft'), line: read('--line'), thumb: read('--thumb'), finger: read('--finger'), onMark: read('--on-mark'), guard: read('--guard'), string: read('--string'), gold: read('--gold') };
    probe.remove();
    this.font = v('--sans') || 'sans-serif';
  }
  start() { if (!this.raf) { const tick = (t) => { this.raf = requestAnimationFrame(tick); this.draw(t); }; this.raf = requestAnimationFrame(tick); } }
  /** Pixels to a beat. Fast tunes are drawn closer together so you can read further ahead, but never so close that one note covers another. */
  get ppb() { const close = (2 * this.r + 3.5) / this.finest; return Math.max(close, this.base * Math.min(1, 160 / (this.player.bpm * this.player.topRate))) * ZOOMS[Math.min(4, Math.max(0, 2 + this.zoom))]; }
  y(s) { return this.lane.top + (s - 1) * this.gap; }

  bind() {
    const c = this.canvas; let drag = null;
    c.addEventListener('pointerdown', (e) => { if (this.player.playing) return; drag = { x: e.clientX, beat: this.player.rest }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (drag) this.player.seek(drag.beat - (e.clientX - drag.x) / this.ppb); });
    const up = () => { if (drag) { drag = null; this.onscrub?.(); } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }

  draw(time) {
    const { g, w, c, player, score } = this;
    if (!score || !c || !w) return;
    const { beat, counting, lap } = player.position();
    const [a, b] = player.loop; const L = b - a; const ppb = this.ppb; const H = this.height;
    const X = (at) => this.x0 + (at - beat) * ppb;
    g.clearRect(0, 0, w, H);
    const mono = (px, wt = 700) => `${wt} ${px}px ${this.font}`;
    const first = this.y(1); const last = this.y(this.strings);

    // bars, beats and chord names for every visible lap
    const kMin = lap > 0 || (!player.playing && beat > a + 0.01) ? -1 : 0;
    const kMax = Math.ceil((w / ppb + 2) / L) + 1;
    const beats = score.beats;
    const chordSpots = [];
    for (let k = kMin; k <= kMax; k++) {
      for (let bar = Math.floor(a / beats); bar < b / beats; bar++) {
        const at = bar * beats + k * L; const x = X(at);
        if (x > w + 40 || x + beats * ppb < -40) continue;
        g.strokeStyle = c.line; g.lineWidth = bar * beats === a && player.loop[1] ? 3 : 1.5;
        g.beginPath(); g.moveTo(x - ppb * 0.32, first - 12); g.lineTo(x - ppb * 0.32, last + 12); g.stroke();
        chordSpots.push({ x, end: x + beats * ppb, chord: score.bars[bar].chord, bar });
        g.font = mono(13, 600); g.textAlign = 'center';
        for (let i = 0; i < beats; i++) {
          const bx = X(at + i); const now = !counting && Math.floor(beat) === at + i;
          g.fillStyle = now ? c.ink : c.soft; g.fillText(i + 1, bx, first - 24 - this.over);
          g.fillStyle = c.line; g.fillRect(X(at + i + this.late) - 1, first - 30 - this.over, 2, 5);
        }
      }
    }
    // The current chord stays pinned at the left until the next one pushes it off.
    g.font = mono(w >= 700 ? 23 : 20, 800); g.textAlign = 'left'; g.fillStyle = c.ink;
    let prev = null;
    chordSpots.forEach((s, i) => {
      if (!s.chord || (s.chord === prev && s.x > 16)) { prev = s.chord; return; }
      prev = s.chord;
      let j = i; while (chordSpots[j + 1]?.chord === s.chord) j++;
      const tw = g.measureText(s.chord).width;
      const x = Math.min(Math.max(s.x - ppb * 0.2, 16), chordSpots[j].end - ppb * 0.32 - tw - 10);
      if (x > -tw && x < w) g.fillText(s.chord, x, 25);
    });

    // strings
    const still = calm();
    for (let s = 1; s <= this.strings; s++) {
      const y = this.y(s); const z = this.buzz[s - 1];
      const amp = still ? 0 : z.amp * Math.exp(-(time - z.at) / (score.inst === 'bass' ? 520 : 380));
      g.lineWidth = score.inst === 'bass' ? 2.2 + s * 0.8 : 0.9 + s * 0.42;
      g.strokeStyle = c.string;
      if (amp < 0.25) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); continue; }
      for (const phase of [0, 1]) {
        const d = amp * Math.sin(time * (0.085 + s * 0.004) + phase * 2.2);
        g.globalAlpha = 0.55; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(w * 0.42, y + d * 2, w, y); g.stroke();
      }
      g.globalAlpha = 1;
    }
    this.pickup(first, last, player.playing);

    // notes
    const room = ppb * this.finest; const tight = room < 36; const below = room < 2 * this.r + 14; // short words, and finger numbers under the note instead of beside it
    const showR = (this.hands === 'both' || this.hands === 'right');
    const showL = (this.hands === 'both' || this.hands === 'left');
    for (let k = kMin; k <= kMax; k++) for (const n of this.notes) {
      if (n.at < a - 1e-6 || n.at >= b - 1e-6) continue;
      const at = n.at + k * L; const x = X(at);
      if (x < -60 || x > w + 40) continue;
      const age = beat - at; // beats since it was due
      const live = player.playing && !counting;
      if (live && age >= 0 && this.last !== null && this.last < at + 1e-6 && this.last <= beat) this.buzz[n.s - 1] = { amp: score.inst === 'bass' ? 7 : 5, at: time };
      const thumb = n.part === 'thumb'; const col = thumb ? c.thumb : c.finger;
      const hit = live && age >= 0 && age < 0.3 ? 1 - age / 0.3 : 0;
      g.globalAlpha = age > 0.3 ? Math.max(0.22, 0.75 - age * 0.35) : 1;
      const y = this.y(n.s); const r = this.r * (1 + (still ? 0 : hit * 0.24));
      if (score.inst === 'bass' && n.d > 0.5) { g.globalAlpha *= 0.32; g.fillStyle = col; g.beginPath(); g.roundRect(x, y - 5, n.d * ppb * 0.88, 10, 5); g.fill(); g.globalAlpha /= 0.32; }
      g.fillStyle = col; g.beginPath();
      if (thumb) g.roundRect(x - r, y - r, r * 2, r * 2, r * 0.38); else g.arc(x, y, r, 0, 7);
      g.fill();
      g.strokeStyle = hit > 0 ? c.gold : c.guard; g.lineWidth = hit > 0 ? 3.5 : 2; g.stroke();
      g.fillStyle = c.onMark; g.textAlign = 'center'; g.font = mono(Math.round(this.r * (n.says.length > 2 ? 0.86 : 1.18)), 800);
      g.fillText(n.says, x, y + this.r * (n.says.length > 2 ? 0.3 : 0.42));
      if (showL && n.l && n.f > 0) { g.font = mono(13, 700); g.fillStyle = c.ink; if (below && !n.roof) g.fillText(n.l, x, y + this.r + 11); else g.fillText(n.l, x + this.r + 6, n.word ? y + this.r * 0.95 : y - this.r * 0.55); }
      if (n.word) { g.font = mono(n.word === '>' ? 17 : 13, 700); g.fillStyle = c.ink; g.fillText(tight ? n.brief : n.word, x, y - this.r - 5); }
      if (showR && n.sign) this.sign(n.sign, x, last + 28 + this.under + n.stack * 17, col, mono(15, 700));
      g.globalAlpha = 1;
    }
    if (showR) for (let k = kMin; k <= kMax; k++) for (const m of this.misses) {
      const x = X(m.at + k * L);
      if (m.at < a - 1e-6 || m.at >= b - 1e-6 || x < -20 || x > w + 20) continue;
      g.globalAlpha = 0.45; this.sign(m.sign, x, last + 28 + this.under, c.soft); g.globalAlpha = 1;
    }
    this.last = player.playing ? beat : null;

    if (counting) {
      const left = Math.ceil(counting - 1e-6); const said = Math.min(beats, beats - left + 1);
      g.font = `${Math.round(H * 0.5)}px ${cssVar('--display')}`; g.textAlign = 'center'; g.fillStyle = c.gold;
      g.fillText(said, this.x0, (first + last) / 2 + H * 0.17);
    }
  }
  /** What the picking hand does: an arrow for a stroke, a letter for a finger. */
  sign(r, x, y, col, font) {
    const g = this.g;
    if (!isStroke(r)) { g.font = font; g.textAlign = 'center'; g.fillStyle = col; g.fillText(r, x, y + 5); return; }
    const k = r === 'd' ? 1 : -1;
    g.strokeStyle = col; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x, y - 8 * k); g.lineTo(x, y + 8 * k); g.moveTo(x - 5, y + 3 * k); g.lineTo(x, y + 8 * k); g.lineTo(x + 5, y + 3 * k); g.stroke();
    g.lineCap = 'butt'; g.lineJoin = 'miter';
  }
  pickup(first, last, on) {
    const g = this.g; const w = 40; const x = this.x0 - w / 2; const y = first - 17; const h = last - first + 34;
    const chrome = g.createLinearGradient(x, 0, x + w, 0);
    for (const [o, col] of [[0, '#8d929c'], [0.18, '#f4f6f9'], [0.42, '#c3c8d1'], [0.7, '#eef0f4'], [1, '#777c87']]) chrome.addColorStop(o, col);
    g.globalAlpha = on ? 0.62 : 0.8; g.fillStyle = chrome;
    g.beginPath(); g.roundRect(x, y, w, h, w / 2); g.fill();
    g.globalAlpha = 1; g.strokeStyle = 'rgba(30,20,30,.35)'; g.lineWidth = 1; g.stroke();
  }
}
