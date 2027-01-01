// Both hands on the instrument, moving with the music. The view is the player's own, looking down: the thin strings
// are farthest away and so at the top, which is also how tab is written.
import { cssVar, calm } from './dom.js';
import { planHands, poseAt } from '../music/motion.js';

const DOTS = [3, 5, 7, 9, 12, 15, 17];
const mix = (a, b, u) => a + (b - a) * u;
const tiles = new Map(); // the finish as an image, once per instrument and theme

export class Hands {
  constructor(canvas, player) {
    Object.assign(this, { canvas, player }); this.g = canvas.getContext('2d'); this.layer = document.createElement('canvas'); this.cam = null; this.shown = 0;
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(canvas);
  }
  destroy() { cancelAnimationFrame(this.raf); this.raf = 0; this.ro.disconnect(); }
  start() { if (!this.raf) { const tick = (t) => { this.raf = requestAnimationFrame(tick); if (this.canvas.offsetParent) this.draw(t); }; this.raf = requestAnimationFrame(tick); } }
  setScore(score) { this.score = score; this.plan = null; this.cam = null; this.size(); }

  size() {
    const w = this.canvas.clientWidth; if (!this.score || !w) return;
    const wide = (this.wide = w >= 700 && !this.small); const bass = this.score.inst === 'bass';
    this.w = w; this.n = this.score.tuning.length; this.gap = bass ? (wide ? 33 : 27) : wide ? 23 : 18; this.fw = bass ? this.gap * (wide ? 0.88 : 0.86) : this.gap * 1.22;
    this.top = wide ? 80 : 58; this.edge = wide ? 15 : 12; this.H = this.top + this.gap * (this.n - 1) + (wide ? 66 : 52);
    this.bodyX = Math.round(w * (w >= 700 ? 0.66 : 0.6)); this.cell = w >= 700 ? Math.min(96, this.bodyX / 7.5) : this.bodyX / 4.7;
    this.xc = this.bodyX + (w - this.bodyX) * (w >= 700 ? 0.38 : 0.37);
    const dpr = Math.min(3, devicePixelRatio || 1); this.canvas.style.height = this.H + 'px';
    for (const c of [this.canvas, this.layer]) { c.width = Math.round(w * dpr); c.height = Math.round(this.H * dpr); c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
    this.dpr = dpr; this.theme(); this.draw(performance.now());
  }
  theme() {
    const probe = document.createElement('i'); this.canvas.parentNode?.append(probe);
    const read = (n) => { probe.style.color = `var(${n})`; return getComputedStyle(probe).color; };
    this.c = Object.fromEntries(['ink', 'soft', 'guard', 'thumb', 'finger', 'on-mark', 'gold', 'maple', 'grain', 'fret', 'nut', 'dot', 'string', 'deep', 'hand', 'hand-line'].map((n) => [n, read('--' + n)]));
    probe.remove(); this.font = cssVar('--sans') || 'sans-serif';
    const url = cssVar('--finish'); this.tile = tiles.get(url) ?? null;
    if (!this.tile && url) { const img = new Image(); img.onload = () => { tiles.set(url, img); if (cssVar('--finish') === url) { this.tile = img; this.draw(performance.now()); } }; img.src = url.replace(/^url\(["']?|["']?\)$/g, ''); }
  }

  y(s) { return this.top + (s - 1) * this.gap; }
  wire(f) { return (f - this.cam) * this.cell; }
  /** Fingers go just behind the wire, not in the middle of the space. */
  spot(f) { return this.wire(f) - this.cell * 0.32; }

  aim(pose) {
    const room = this.bodyX / this.cell; const { low, high } = this.plan;
    if (high + 1.1 <= room) return -0.7; // everything fits with the nut in view
    if (high - low + 2 <= room) return Math.max(-0.7, (low + high - 1 - room) / 2);
    return Math.min(high + 0.5 - room, Math.max(-0.7, pose.pos - 1 - (room - 4) / 2));
  }

  draw(time) {
    const { g, w, H, score, player, c } = this; if (!score || !w || !c) return;
    const [a, b] = player.loop; if (!this.plan || this.plan.from !== a || this.plan.to !== b) this.plan = planHands(score, a, b);
    const { beat, counting } = player.position(); const quiet = calm(); const still = !player.playing || counting > 0;
    let at = Math.min(b - 1e-4, Math.max(a, counting ? player.rest : beat));
    if (quiet) { let last = a; for (const list of this.plan.perString) for (const n of list) if (n.at <= at + 1e-6 && n.at > last) last = n.at; at = last; } // note to note, without the travel in between
    const pose = poseAt(this.plan, at, player.bpm * player.rateAt(at), { still: still || quiet });
    const aim = this.aim(pose); const dt = Math.min(100, time - (this.shown || time)); this.shown = time;
    this.cam = this.cam === null || quiet ? aim : mix(this.cam, aim, 1 - Math.exp(-dt / 190));
    g.clearRect(0, 0, w, H);
    this.instrument(); this.strings(pose, time);
    this.targets(pose);
    const p = this.layer.getContext('2d'); p.clearRect(0, 0, w, H);
    const marks = [...this.fretting(p, pose), ...this.picking(p, pose)];
    g.globalAlpha = 0.93; g.drawImage(this.layer, 0, 0, w, H); g.globalAlpha = 1;
    for (const m of marks) this.mark(m);
  }

  instrument() {
    const { g, w, H, c, bodyX, cell, edge, n } = this; const t = this.y(1) - edge; const h = this.y(n) - this.y(1) + edge * 2;
    // the body
    g.save(); g.beginPath(); g.roundRect(bodyX - 26, -40, w - bodyX + 80, H + 80, 46); g.clip(); g.fillStyle = c.deep; g.fillRect(bodyX - 30, 0, w, H);
    if (this.tile) { const pat = g.createPattern(this.tile, 'repeat'); pat.setTransform(new DOMMatrix().translate(bodyX - 60, -20).scale(0.5)); g.fillStyle = pat; g.fillRect(bodyX - 30, 0, w, H); }
    g.fillStyle = c.deep; g.globalAlpha = 0.28; g.fillRect(bodyX - 30, 0, w, H); g.globalAlpha = 1; g.restore();
    // the neck
    const nut = Math.max(0, this.wire(0)); g.save(); g.beginPath(); g.roundRect(nut, t, bodyX - nut, h, [0, 9, 9, 0]); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 9; g.shadowOffsetY = 3; g.fillStyle = c.maple; g.fill(); g.shadowColor = 'transparent'; g.clip();
    g.strokeStyle = c.grain; g.lineWidth = 5; for (const k of [0.3, 0.72]) { g.beginPath(); g.moveTo(0, t + h * k); g.bezierCurveTo(bodyX * 0.3, t + h * (k - 0.1), bodyX * 0.6, t + h * (k + 0.12), bodyX, t + h * k); g.stroke(); }
    const first = Math.max(1, Math.floor(this.cam)); const last = Math.ceil(this.cam + bodyX / cell) + 1; const mid = t + h / 2;
    for (let f = first; f <= last; f++) {
      if (DOTS.includes(f)) { g.fillStyle = c.dot; for (const off of f === 12 ? [-this.gap, this.gap] : [0]) { g.beginPath(); g.arc(this.wire(f) - cell / 2, mid + off, 6, 0, 7); g.fill(); } }
      g.fillStyle = c.fret; g.fillRect(this.wire(f) - 2, t, 4, h);
    }
    g.restore();
    if (this.wire(0) > -8) { g.fillStyle = c.nut; g.fillRect(this.wire(0) - 5, t, 8, h); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.strokeRect(this.wire(0) - 5, t, 8, h); }
    g.font = `650 14px ${this.font}`; g.textAlign = 'center'; g.fillStyle = c.soft;
    for (let f = first; f <= last; f++) { const x = this.wire(f) - cell / 2; if ((DOTS.includes(f) || f === 1) && x > 8 && x < bodyX - 40) g.fillText(f, x, t + h + 18); }
    // a pickup under the strings
    const px = bodyX + (w - bodyX) * 0.1; const pw = Math.min(30, (w - bodyX) * 0.12); const chrome = g.createLinearGradient(px, 0, px + pw, 0);
    for (const [o, col] of [[0, '#8d929c'], [0.2, '#f4f6f9'], [0.5, '#c3c8d1'], [0.75, '#eef0f4'], [1, '#777c87']]) chrome.addColorStop(o, col);
    g.fillStyle = chrome; g.beginPath(); g.roundRect(px, t + 2, pw, h - 4, pw / 2); g.fill(); g.strokeStyle = 'rgba(20,10,20,.5)'; g.lineWidth = 1; g.stroke();
  }

  strings(pose, time) {
    const { g, w, c, n } = this; const bass = this.score.inst === 'bass';
    for (let s = 1; s <= n; s++) {
      const z = pose.strings[s - 1]; const y = this.y(s); const from = z.f > 0 ? this.spot(z.f) : this.wire(0); const push = z.bend * this.gap * 0.42 * (s <= 3 ? 1 : -1);
      g.lineWidth = bass ? 2.4 + s * 0.8 : 1 + s * 0.42;
      for (const [col, dy] of [['rgba(0,0,0,.28)', 2], [c.string, 0]]) {
        g.strokeStyle = col; const x0 = Math.max(-5, from);
        g.beginPath(); g.moveTo(-5, y + dy); g.lineTo(x0, y + push + dy); if (z.amp < 0.03) { g.lineTo(w + 5, y + dy); g.stroke(); continue; }
        g.stroke(); if (dy) continue;
        for (const phase of [0, 1]) { const d = z.amp * (bass ? 7 : 5) * Math.sin(time * (0.085 + s * 0.004) + phase * 2.2); g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x0, y + push); g.quadraticCurveTo((x0 + w) / 2, y + push / 2 + d * 2, w + 5, y); g.stroke(); } g.globalAlpha = 1;
      }
    }
  }

  /** A ring where a finger is about to land. */
  targets(pose) {
    const { g, c } = this;
    for (const x of Object.values(pose.left)) if (x?.to && this.spot(x.to.f) < this.bodyX - 6) { g.strokeStyle = c.finger; g.lineWidth = 2.5; g.setLineDash([4, 4]); g.beginPath(); g.arc(this.spot(x.to.f), this.y(x.to.s), this.fw * 0.46, 0, 7); g.stroke(); g.setLineDash([]); }
  }

  /** A finger: a bent tube from knuckle to tip, a little thinner at the end. */
  limb(p, [x0, y0], [cx, cy], [x1, y1], w0, w1, creases = [0.5, 0.76]) {
    const at = (u) => [(1 - u) ** 2 * x0 + 2 * u * (1 - u) * cx + u * u * x1, (1 - u) ** 2 * y0 + 2 * u * (1 - u) * cy + u * u * y1];
    const side = (u) => { const dx = 2 * (1 - u) * (cx - x0) + 2 * u * (x1 - cx); const dy = 2 * (1 - u) * (cy - y0) + 2 * u * (y1 - cy); const l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
    const N = 12; const wide = (u) => mix(w0, w1, u) / 2 * (1 + 0.05 * Math.sin(u * Math.PI * 2)); const l = []; const r = [];
    for (let i = 0; i <= N; i++) { const u = i / N; const [x, y] = at(u); const [nx, ny] = side(u); const k = wide(u); l.push([x + nx * k, y + ny * k]); r.push([x - nx * k, y - ny * k]); }
    const [nx, ny] = side(1); const turn = Math.atan2(ny, nx);
    p.beginPath(); p.moveTo(...l[0]); for (const q of l.slice(1)) p.lineTo(...q); p.arc(x1, y1, w1 / 2, turn, turn - Math.PI, true); for (const q of r.reverse()) p.lineTo(...q);
    p.fillStyle = this.c.hand; p.fill(); p.strokeStyle = this.c['hand-line']; p.lineWidth = 2; p.lineJoin = 'round'; p.stroke();
    p.lineWidth = 1.3; p.globalAlpha = 0.45;
    for (const u of creases) { const [x, y] = at(u); const [mx, my] = side(u); const k = wide(u) * 0.55; p.beginPath(); p.moveTo(x + mx * k, y + my * k); p.quadraticCurveTo(x - my * 3, y + mx * 3, x - mx * k, y - my * k); p.stroke(); }
    p.globalAlpha = 1;
  }
  /** The palm goes over the roots of the fingers without a line between them. */
  palm(p, pts) {
    p.beginPath(); p.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 2 ? p.lineTo(...q) : p.quadraticCurveTo(...q);
    p.fillStyle = this.c.hand; p.fill(); p.strokeStyle = this.c['hand-line']; p.lineWidth = 2; p.stroke();
  }

  fretting(p, pose) {
    const { fw, H } = this; const ky = this.y(1) - this.edge - fw * 0.55; const marks = []; const knuckle = (g) => this.spot(pose.pos) + (g - 1) * Math.min(this.cell * 0.72, fw * 1.32) + fw * 0.2;
    const edge = this.bodyX - fw * 0.7;
    const tip = (x) => { const bend = pose.strings[Math.round(x.s) - 1]?.bend ?? 0; const push = x.down ? bend * this.gap * 0.42 * (x.s <= 3 ? 1 : -1) : 0; const y = this.y(x.s) + push + (x.down && x.top < x.s ? this.gap * 0.18 : 0); return [mix(this.spot(x.f), Math.min(edge, this.spot(x.f)), x.lift), mix(y, ky + fw * 1.1, x.lift * 0.22)]; };
    if (pose.left.T) { const x = pose.left.T; const tx = this.spot(x.f); const ty = mix(this.y(x.s), H, x.lift * 0.6); this.limb(p, [tx - fw * 1.6, H + 26], [tx - fw * 0.5, this.y(this.n) + fw * 1.4], [tx, ty], fw * 1.35, fw * 1.05, [0.7]); marks.push({ at: [tx, ty], word: 'T', on: x.down, thumb: true, lit: this.lit(pose, x) }); }
    for (const g of [4, 3, 2, 1]) {
      const x = pose.left[g]; const [tx, ty] = tip(x); const kx = mix(knuckle(g), tx, 0.45);
      this.limb(p, [kx, ky - fw * 0.8], [mix(kx, tx, 0.2) + fw * 0.12, mix(ky, ty, 0.5)], [tx, ty], fw * 1.12, fw * 0.94);
      marks.push({ at: [tx, ty], word: String(g), on: x.down, light: x.light, lit: this.lit(pose, x), bar: x.down && x.top < x.s ? this.y(x.top) : null, faint: !x.used });
    }
    const l = mix(knuckle(1), tip(pose.left[1])[0], 0.45) - fw * 0.62; const r = mix(knuckle(4), tip(pose.left[4])[0], 0.45) + fw * 0.62;
    this.palm(p, [[l - fw * 0.5, -20], [l - fw * 0.1, ky - fw * 0.9, l + fw * 0.35, ky - fw * 0.35], [(l + r) / 2, ky - fw * 0.75, r - fw * 0.3, ky - fw * 0.3], [r + fw * 0.2, ky - fw, r + fw * 0.35, -20]]);
    return marks;
  }
  lit(pose, x) { if (!x.down || x.light) return 0; for (let s = x.top; s <= x.s; s++) if (pose.strings[s - 1].f === x.f && pose.strings[s - 1].amp > 0.25) return pose.strings[s - 1].amp; return 0; }

  picking(p, pose) {
    const { fw, H, gap, xc, n } = this; const { right, pick } = pose; const marks = []; const out = gap * (this.score.inst === 'bass' ? 0.34 : 0.55);
    const base = this.y(n) + fw * 0.35;
    if (pick) {
      const py = this.y(pick.y); const lift = pick.lift * 7; const X = (k) => xc + lift + k * fw; const Y = (k) => py + lift + k * fw;
      this.limb(p, [this.w + 40, H + 70], [X(4.6), Y(3.2)], [X(3.4), Y(1.7)], fw * 3, fw * 2.4, []);
      for (const [g, k] of [['a', 2.5], ['m', 1.75]]) {
        const x = right[g]; if (!x.used) { this.limb(p, [X(3.6), Y(0.7 + (k - 1.75))], [X(2.7), Y(-0.5 + (k - 1.75) * 0.8)], [X(2.1 + (k - 1.75) * 0.5), Y(0.35 + (k - 1.75) * 0.8)], fw * 1.05, fw * 0.9, [0.55]); continue; }
        const ty = this.y(x.s) + x.k * out; const tx = xc + k * fw; this.limb(p, [X(3.7), Y(0.9)], [tx + fw * 0.7, mix(Y(0.2), ty, 0.4)], [tx, ty], fw * 1.05, fw * 0.88); marks.push({ at: [tx, ty], word: g, on: true, lit: x.hit });
      }
      this.limb(p, [X(3.6), Y(0.75)], [X(1.9), Y(-0.55)], [X(0.85), Y(0.42)], fw * 1.08, fw * 0.92, [0.5]);
      // the pick itself, held between thumb and index
      p.save(); p.translate(xc + lift, py + lift); p.rotate(-0.72); p.beginPath(); p.moveTo(0, -2); p.bezierCurveTo(fw * 0.3, fw * 0.2, fw * 0.62, fw * 0.75, fw * 0.42, fw * 1.05); p.quadraticCurveTo(0, fw * 1.32, -fw * 0.42, fw * 1.05); p.bezierCurveTo(-fw * 0.62, fw * 0.75, -fw * 0.3, fw * 0.2, 0, -2); p.fillStyle = this.c.gold; p.fill(); p.strokeStyle = this.c['hand-line']; p.lineWidth = 1.8; p.stroke(); p.restore();
      this.limb(p, [X(3.3), Y(2.6)], [X(1.9), Y(2.1)], [X(0.92), Y(1)], fw * 1.2, fw * 0.98, [0.55]);
      this.palm(p, [[X(2.9), Y(3.3)], [X(2.5), Y(2.2), X(3), Y(1.5)], [X(3.1), Y(0.6), X(3.9), Y(0.35)], [X(4.8), Y(0.6), X(4.9), Y(1.6)], [X(4.9), Y(3.2), X(3.9), Y(3.5)], [X(3.3), Y(3.6), X(2.9), Y(3.3)]]);
      marks.push({ stroke: pick.miss ? 'miss' : pick.dir === 'd' ? 'down' : 'up', x: xc - fw * 1.15, y: py + 5, lit: pick.hit, miss: pick.miss });
      return marks;
    }
    const tipX = { i: xc, m: xc + fw * 1.06, a: xc + fw * 2.1 }; const root = (g) => tipX[g] + fw * 0.85;
    const little = tipX.a + fw * 1.02; this.limb(p, [little + fw * 0.7, base + fw], [little + fw * 0.95, base - fw * 0.8], [little, this.y(n) - gap * (n === 4 ? 0.5 : 1.4)], fw * 0.98, fw * 0.8, [0.6]);
    for (const g of ['a', 'm', 'i']) {
      const x = right[g]; const ty = this.y(x.used ? x.s : n === 4 ? 3.2 : { i: 3.6, m: 3.4, a: 3.6 }[g]) + x.k * out;
      this.limb(p, [root(g), base + fw], [root(g) + fw * 0.35, mix(base, ty, 0.55)], [tipX[g], ty], fw * 1.1, fw * 0.9);
      if (x.used) marks.push({ at: [tipX[g], ty], word: g, on: true, lit: x.hit });
    }
    const t = right.p; const tx = xc - fw * 1.3; const ty = t.used ? this.y(t.s) - t.k * out : this.y(n) + gap * (n === 4 ? 0.62 : 0.4);
    this.limb(p, [root('i') + fw * 0.1, base + fw * 1.9], [xc - fw * 0.5, base + fw * 0.75], [tx, ty], fw * 1.4, fw * 1.05, [0.62]);
    if (t.used) marks.push({ at: [tx, ty], word: 'p', on: true, thumb: true, lit: t.hit });
    this.palm(p, [[root('i') - fw * 0.4, H + 24], [root('i') - fw * 0.75, base + fw * 1.1, root('i') - fw * 0.15, base + fw * 0.62], [root('m'), base + fw * 0.2, little + fw * 0.8, base + fw * 0.7], [little + fw * 1.6, base + fw * 1.3, little + fw * 2.4, H + 24]]);
    return marks;
  }

  mark(m) {
    const { g, c, fw } = this; g.textAlign = 'center';
    if (m.stroke) {
      g.font = `800 ${this.wide ? 19 : 16}px ${this.font}`; g.textAlign = 'right'; g.lineJoin = 'round'; g.globalAlpha = m.miss ? 0.6 : 0.55 + 0.45 * m.lit; g.strokeStyle = c.deep; g.lineWidth = 5; g.strokeText(m.stroke, m.x, m.y); g.fillStyle = m.lit > 0.4 ? c.gold : '#fff'; g.fillText(m.stroke, m.x, m.y); g.globalAlpha = 1; return;
    }
    const [x, y] = m.at; const r = fw * 0.4; const col = m.thumb ? c.thumb : c.finger;
    if (m.lit > 0.05) { g.strokeStyle = c.gold; g.globalAlpha = Math.min(1, m.lit * 1.3); g.lineWidth = 4; g.beginPath(); if (m.bar) g.roundRect(x - r - 3, m.bar - r - 3, r * 2 + 6, y - m.bar + r * 2 + 6, r + 3); else g.arc(x, y, r + 3 + (1 - m.lit) * 5, 0, 7); g.stroke(); g.globalAlpha = 1; }
    g.beginPath(); if (m.bar) g.roundRect(x - r, m.bar - r, r * 2, y - m.bar + r * 2, r); else g.arc(x, y, r, 0, 7);
    if (m.on && !m.light) { g.fillStyle = col; g.fill(); } else { g.globalAlpha = m.faint ? 0.35 : 0.85; g.strokeStyle = col; g.lineWidth = 2; g.stroke(); }
    g.fillStyle = m.on && !m.light ? c['on-mark'] : col; g.font = `800 ${Math.round(Math.max(13, r * 1.35))}px ${this.font}`; g.fillText(m.word, x, y + Math.max(13, r * 1.35) * 0.36); g.globalAlpha = 1;
  }
}
