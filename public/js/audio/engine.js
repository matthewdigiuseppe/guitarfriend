// Web Audio output and the transport clock.
import { renderPluck, renderDrum, renderTone } from './synth.js';
import { midiToFreq } from '../music/theory.js';
import { flatNotes, soundNotes, noteMidi, scoreBeats, paceAt } from '../music/score.js';
import { GROOVES, drumHits, swingAt } from '../music/grooves.js';

/** Thumb and pop ring brighter than a plucked bass string. */
const isSlapped = (score, n) => score.hand === 'slap' && n.tech !== 'x' && (n.r === 'p' || n.r === 'i');

export class Engine {
  constructor() { this.cache = new Map(); this.strings = new Map(); this.volume = 0.8; }
  get ctx() {
    if (!this._ctx) {
      const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      const ctx = new Ctx({ latencyHint: 'interactive' });
      this._ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.volume;
      const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 190; body.Q.value = 0.9; body.gain.value = 3.5;
      const air = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 5200; air.gain.value = -5;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
      this.bus = body;
      body.connect(air); air.connect(comp); comp.connect(this.master);
      // A full band plus six ringing strings can go over the top, so the last stage catches the peaks.
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -4; limit.knee.value = 2; limit.ratio.value = 20; limit.attack.value = 0.002; limit.release.value = 0.12;
      this.out = limit; this.master.connect(limit); limit.connect(ctx.destination);
    }
    return this._ctx;
  }
  async wake() { if (this.ctx.state !== 'running') await this.ctx.resume(); }
  setVolume(v) { this.volume = v; if (this._ctx) this.master.gain.setTargetAtTime(v, this._ctx.currentTime, 0.02); }
  get now() { return this.ctx.currentTime; }
  /** The moment currently leaving the speaker, which is what the eyes should follow. */
  get heard() { return this.ctx.currentTime - Math.min(0.25, this.ctx.outputLatency || this.ctx.baseLatency || 0); }

  buffer(key, make) {
    let b = this.cache.get(key);
    if (!b) {
      const data = make(this.ctx.sampleRate);
      b = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate);
      b.copyToChannel(data, 0);
      this.cache.set(key, b);
    }
    return b;
  }
  prepare(score) {
    for (const n of flatNotes(score)) this.note(noteMidi(score, n), score.inst, n.tech, isSlapped(score, n), score.sound);
  }
  /** sound: something other than a string, which still leaves damped and dead notes to the string. */
  note(midi, inst, tech, slap = false, sound = null) {
    const tone = tech === 'mute' ? 'mute' : tech === 'x' ? 'dead' : 'open';
    if (sound && tone === 'open') return this.buffer(sound + midi, (sr) => renderTone(sound, midiToFreq(midi), sr));
    return this.buffer(`${inst}${midi}${tone}${slap ? 'slap' : ''}`, (sr) => renderPluck(midiToFreq(midi), sr, { tone, dark: slap ? 0.3 : inst === 'bass' ? 0.62 : midi < 55 ? 0.42 : 0.3, seconds: tone === 'open' ? 3 : 0.9, seed: midi + 3 }));
  }
  /** voice identifies the physical string, so a new note stops the old one the way a real string does. */
  pluck(midi, when = 0, { gain = 0.5, inst = 'guitar', tech = null, voice = null, hold = null, by = 0, from = 0, slap = false, sound = null, len = 1, picked = false } = {}) {
    const ctx = this.ctx;
    const at = Math.max(when, ctx.currentTime);
    const src = ctx.createBufferSource();
    src.buffer = this.note(midi, inst, tech, slap, sound);
    const g = ctx.createGain();
    // Hammer-ons and pull-offs have no pick attack.
    const soft = !picked && (tech === 'h' || tech === 'p' || tech === '/' || tech === '\\' || tech === 'r');
    g.gain.setValueAtTime(soft ? 0.0001 : gain, at);
    if (soft) g.gain.exponentialRampToValueAtTime(gain * 0.75, at + 0.018);
    // Bends and slides move the pitch of a string that is already ringing.
    const rate = src.playbackRate;
    if (tech === 'vib') rate.setValueCurveAtTime(SHAKE, at + 0.1, 1.6);
    else if (tech === 'dip' || tech === 'dive') { // the arm goes down, and for a dip it comes back
      const low = 2 ** (-(by || 1) / 12); rate.setValueAtTime(1, at + 0.06);
      if (tech === 'dive') rate.linearRampToValueAtTime(low, at + Math.max(0.5, len)); else { rate.linearRampToValueAtTime(low, at + 0.2); rate.linearRampToValueAtTime(1, at + 0.38); }
    } else if (by) { rate.setValueAtTime(1, at + 0.05); rate.exponentialRampToValueAtTime(2 ** (by / 12), at + 0.05 + 0.09 * by); }
    if (from) { rate.setValueAtTime(2 ** (from / 12), at); rate.exponentialRampToValueAtTime(1, at + 0.04 + 0.02 * Math.abs(from)); }
    src.connect(g); g.connect(this.bus);
    src.start(at);
    if (voice) {
      const old = this.strings.get(voice);
      if (old) { old.gain.cancelScheduledValues(at); old.gain.setTargetAtTime(0, at, 0.012); }
      this.strings.set(voice, g);
    }
    if (hold) g.gain.setTargetAtTime(0, at + hold, 0.045);
    return at;
  }
  drumSound(kind) { return this.buffer('drum' + kind, (sr) => renderDrum(kind, sr)); }
  prepareDrums(hits) { for (const kind of new Set(hits.map((h) => h.kind))) this.drumSound(kind); }
  drum(kind, when, gain) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.drumSound(kind);
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(g); g.connect(this.master);
    src.start(Math.max(when, this.ctx.currentTime));
  }
  hush() {
    const t = this.ctx.currentTime;
    for (const g of this.strings.values()) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.03); }
    this.strings.clear();
  }
}

/** A finger shaking a string: a quarter of a semitone either way, five and a half times a second, settling in and dying off. */
const SHAKE = Float32Array.from({ length: 160 }, (_, i) => 2 ** ((0.25 * Math.sin((i / 100) * 5.5 * 2 * Math.PI) * Math.min(1, i / 30, (159 - i) / 40)) / 12));
const AHEAD = 0.14;
/** Fast enough for a bluegrass breakdown counted in quarter notes. */
export const MAX_BPM = 280;
/** Plays a score with its band. Beats are positions in the score; the loop wraps them. */
export class Player {
  constructor(engine) {
    this.engine = engine;
    this.mix = { thumb: true, finger: true, band: false, click: true, countIn: true };
    this.bpm = 80; this.playing = false; this.listeners = new Set();
    this.score = null; this.band = []; this.loop = [0, 1]; this.cursor = 0; this.slices = []; this.rest = 0; this.lap = 0;
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(type, data = {}) { for (const fn of this.listeners) fn({ type, ...data }); }

  load(score, band = []) {
    this.stop();
    this.score = score; this.band = band;
    this.notes = soundNotes(score); this.setBeat(null);
    this.bandNotes = band.flatMap((b, i) => soundNotes(b).map((n) => ({ ...n, src: b, idx: i })));
    this.loop = [0, scoreBeats(score)];
    this.looped = false;
    this.rest = 0;
    this.emit('load');
  }
  /** Which drums play: the name of a groove, or null for the plain country kick and brush. Takes effect at once. */
  setBeat(id, plan = '') {
    const { score } = this; const g = GROOVES[id];
    this.beat = g ? { id, swing: score.swing ? 0.5 : g.swing, hits: drumHits(id, { bars: score.bars.length, beats: score.beats, plan, shuffle: Boolean(score.swing) }) } : null;
    if (this.playing && this.beat) this.engine.prepareDrums(this.beat.hits);
  }
  setLoop(fromBar, toBar) {
    const total = this.score.bars.length;
    const was = this.playing;
    if (fromBar === null) { this.loop = [0, scoreBeats(this.score)]; this.looped = false; }
    else {
      const a = Math.min(Math.max(0, fromBar), total - 1); const b = Math.min(Math.max(a, toBar), total - 1);
      this.loop = [a * this.score.beats, (b + 1) * this.score.beats]; this.looped = true;
    }
    if (was) this.stop();
    if (this.rest < this.loop[0] || this.rest >= this.loop[1]) this.rest = this.loop[0];
    this.emit('loop');
    if (was) this.play();
  }
  setBpm(bpm) {
    this.bpm = Math.min(MAX_BPM, Math.max(30, Math.round(bpm)));
    this.emit('tempo');
  }
  /** Pieces can change tempo on the way. The dial sets the speed they start at. */
  rateAt(beat) { return this.score ? paceAt(this.score, beat) : 1; }
  get topRate() { return Math.max(1, ...(this.score?.pace ?? []).map(([, r]) => r)); }
  seek(beat) {
    if (this.playing) return;
    this.rest = Math.min(this.loop[1] - 0.01, Math.max(this.loop[0], beat));
    this.emit('seek');
  }

  /** laps: stop by itself after that many times round, once the last notes have had `tail` seconds to ring. */
  async play({ from = null, silentAfter = null, laps = 0, tail = 0.4 } = {}) {
    if (this.playing || !this.score) return;
    this.playing = true;
    try { await this.engine.wake(); } catch { this.playing = false; this.emit('blocked'); return; }
    if (!this.playing) return;
    this.engine.prepare(this.score);
    for (const b of this.band) this.engine.prepare(b);
    if (this.beat) this.engine.prepareDrums(this.beat.hits);
    if (from !== null) this.rest = from;
    const lead = this.mix.countIn ? this.score.beats : 0;
    this.cursor = this.rest - lead; this.gate = this.rest; this.lap = 0; this.silentAfter = silentAfter; this.laps = laps; this.tail = tail; this.closing = null;
    this.clock = this.engine.now + 0.12;
    this.slices = [];
    this.timer = setInterval(() => this.fill(), 25);
    this.fill();
    this.emit('play');
  }
  stop(ended = false) {
    if (!this.playing) return;
    const at = this.position().beat;
    this.playing = false;
    clearInterval(this.timer); clearTimeout(this.closing); this.closing = null;
    this.engine.hush();
    this.rest = this.score ? Math.min(this.loop[1], Math.max(this.loop[0], Math.floor(at / this.score.beats) * this.score.beats)) : 0;
    if (ended === true || this.rest >= this.loop[1]) this.rest = this.loop[0];
    this.emit('stop', { laps: this.lap, ended: ended === true });
  }
  toggle() { return this.playing ? this.stop() : this.play(); }
  restart() { const was = this.playing; this.stop(); this.rest = this.loop[0]; this.emit('seek'); return was || true ? this.play() : null; }

  fill() {
    const step = 0.25;
    while (this.playing && !this.closing && this.clock < this.engine.now + AHEAD) {
      const b0 = this.cursor;
      const end = b0 < this.gate ? this.gate : this.loop[1];
      const b1 = Math.min(end, (Math.floor(b0 / step + 1e-6) + 1) * step);
      const spb = 60 / (this.bpm * this.rateAt(Math.max(b0, this.gate))); // the count-in is at the speed of what follows
      this.schedule(b0, b1, this.clock, spb);
      this.slices.push({ t0: this.clock, t1: this.clock + (b1 - b0) * spb, b0, spb, lap: this.lap });
      if (this.slices.length > 60) this.slices.splice(0, 20);
      this.clock += (b1 - b0) * spb;
      this.cursor = b1;
      if (b1 >= this.loop[1] - 1e-6) {
        this.lap++;
        if (this.laps && this.lap >= this.laps) { this.closing = setTimeout(() => this.stop(true), (this.clock - this.engine.heard + this.tail) * 1000); return; }
        this.cursor = this.loop[0]; this.gate = this.loop[0];
        this.emit('lap', { lap: this.lap });
      }
    }
  }
  schedule(b0, b1, t0, spb) {
    const { engine: e, mix, score } = this;
    const inside = (at) => at >= b0 - 1e-6 && at < b1 - 1e-6;
    const when = (at) => t0 + (at - b0) * spb;
    const felt = this.beat ? (at) => when(swingAt(at, this.beat.swing)) : when; // every player leans the same way as the drums
    const counting = b0 < this.gate - 1e-6;
    const beat = Math.ceil(b0 - 1e-6);
    if (inside(beat)) {
      const down = ((beat % score.beats) + score.beats) % score.beats === 0;
      if (counting || mix.click) e.drum(down ? 'clickHi' : 'click', when(beat), counting ? 0.75 : 0.42);
      if (!counting && mix.band && !this.beat) e.drum(down || (score.beats === 4 && beat % 2 === 0) ? 'kick' : 'brush', when(beat), 0.7);
    }
    if (counting) return;
    if (mix.band) {
      const late = score.swing ? 2 / 3 : 0.5; const half = Math.ceil((b0 - late) - 1e-6) + late;
      if (this.beat) { for (const h of this.beat.hits) if (inside(h.at)) e.drum(h.kind, when(h.at) + h.push, h.gain); } else if (inside(half)) e.drum('tick', when(half), 0.5);
      for (const n of this.bandNotes) if (inside(n.at)) e.pluck(noteMidi(n.src, n), felt(n.at) + (n.lag ?? 0), n.src.sound ? { gain: (n.src.gain ?? 0.12) * (n.acc ? 1.3 : 1), inst: n.src.inst, sound: n.src.sound, tech: n.tech, voice: `band${n.idx}-${n.s}`, from: n.from ?? 0, hold: n.d * spb } : { gain: n.src.gain ?? (n.src.inst === 'bass' ? 0.62 : n.sweep ? 0.13 : 0.2), inst: n.src.inst, tech: n.tech, voice: `band${n.idx}-${n.s}`, hold: n.src.inst === 'bass' ? n.d * spb * 0.9 : n.sweep ? spb * 0.55 : null });
    }
    for (const n of this.notes) {
      if (!inside(n.at)) continue;
      const thumb = n.part === 'thumb';
      if (score.inst === 'bass' ? !mix.finger : thumb ? !mix.thumb : !mix.finger) continue;
      // A strum is many strings, so each one is quieter. Picked lines stop when the written note does; chords ring on.
      const line = score.hand === 'pick' || score.hand === 'hybrid';
      const base = score.inst === 'bass' ? 0.8 : n.sweep ? 0.5 * Math.sqrt(2 / n.sweep) : thumb && !line ? 0.46 : n.voice === 'melody' || line ? 0.62 : 0.5;
      e.pluck(noteMidi(score, n), felt(n.at) + (n.lag ?? 0) + (score.behind ?? 0), { sound: score.sound, gain: base * (n.acc ? 1.35 : n.soft ? 0.45 : 1), inst: score.inst, tech: n.tech, len: n.d * spb, picked: n.grace !== undefined, voice: 'me' + n.s, slap: isSlapped(score, n), by: n.by ?? 0, from: n.from ?? 0, hold: score.inst === 'bass' ? n.d * spb * 0.92 : line || n.cut ? n.d * spb : null });
    }
  }
  /** Where the ear is right now. counting is how many beats remain before the music starts, or 0. */
  position() {
    if (!this.playing || !this.slices.length) return { beat: this.rest, counting: 0, lap: 0 };
    const t = this.engine.heard;
    let s = this.slices[0];
    for (const x of this.slices) { if (x.t0 <= t) s = x; else break; }
    const beat = Math.min(this.loop[1] - 1e-4, s.b0 + Math.min(s.t1 - s.t0, Math.max(0, t - s.t0)) / s.spb);
    const counting = s.lap === 0 && beat < this.rest ? this.rest - beat : 0;
    return { beat, counting, lap: s.lap };
  }
}
