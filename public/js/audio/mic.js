// Microphone input for the tuner and the timing check. Audio is analysed here and never stored or sent.
import { detectPitch, OnsetDetector } from './pitch.js';

export class Mic {
  constructor(engine) { this.engine = engine; }
  static get possible() { return Boolean(navigator.mediaDevices?.getUserMedia); }
  async open() {
    if (this.stream) return;
    if (!Mic.possible) throw Object.assign(new Error('no microphone support'), { name: 'NotFoundError' });
    // Voice-call processing eats guitar notes, so turn all of it off.
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    await this.engine.wake();
    const ctx = this.engine.ctx;
    this.source = ctx.createMediaStreamSource(this.stream);
    this.tap = ctx.createAnalyser();
    this.tap.fftSize = 16384;
    this.source.connect(this.tap);
    this.buf = new Float32Array(this.tap.fftSize);
  }
  close() {
    clearInterval(this.timer);
    this.source?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = this.source = this.tap = null;
  }
  tune(inst, cb) {
    clearInterval(this.timer);
    const sr = this.engine.ctx.sampleRate;
    const size = inst === 'bass' ? 8192 : 4096;
    this.timer = setInterval(() => {
      if (!this.tap) return;
      this.tap.getFloatTimeDomainData(this.buf);
      cb(detectPitch(this.buf.subarray(this.buf.length - size), sr, inst === 'bass' ? { min: 28, max: 420 } : { min: 60, max: 1000 }));
    }, 70);
  }
  /** Stitch analyser snapshots into a continuous stream, so onsets are timed to the sample and not to the timer. */
  onsets(cb) {
    clearInterval(this.timer);
    const ctx = this.engine.ctx;
    const sr = ctx.sampleRate;
    const det = new OnsetDetector(sr);
    let last = Math.round(ctx.currentTime * sr);
    this.timer = setInterval(() => {
      if (!this.tap) return;
      const now = Math.round(ctx.currentTime * sr);
      const fresh = Math.min(this.buf.length, now - last);
      if (fresh <= 0) return;
      this.tap.getFloatTimeDomainData(this.buf);
      for (const t of det.push(this.buf.slice(this.buf.length - fresh), (now - fresh) / sr)) cb(t);
      last = now;
    }, 30);
  }
}

export function micProblem(e) {
  if (e?.name === 'NotFoundError') return 'No microphone found on this device.';
  if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') return 'The microphone is blocked here. If you just allowed it, the page may have reloaded: press the button again. In the Claude app it stays off, so open this page in a browser tab.';
  return 'The microphone did not start. Close other apps that use it and try again.';
}
