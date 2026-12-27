// Pitch and onset detection on raw samples. Pure functions so they can be tested against known audio.

/** YIN pitch detector. Returns { freq, clarity } or null when nothing is clearly ringing. */
export function detectPitch(buf, sampleRate, { min = 35, max = 1000, threshold = 0.15 } = {}) {
  const maxLag = Math.min(Math.floor(sampleRate / min), Math.floor(buf.length / 2));
  const minLag = Math.max(2, Math.floor(sampleRate / max));
  const size = buf.length - maxLag;
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  if (Math.sqrt(rms / buf.length) < 0.003) return null;
  const d = new Float32Array(maxLag + 1);
  let sum = 0;
  d[0] = 1;
  for (let lag = 1; lag <= maxLag; lag++) {
    let acc = 0;
    for (let i = 0; i < size; i++) { const x = buf[i] - buf[i + lag]; acc += x * x; }
    sum += acc;
    d[lag] = sum ? (acc * lag) / sum : 1;
  }
  let lag = -1;
  for (let i = minLag; i < maxLag; i++) {
    if (d[i] < threshold) { while (i + 1 < maxLag && d[i + 1] < d[i]) i++; lag = i; break; }
  }
  if (lag < 0) return null;
  const [a, b, c] = [d[lag - 1], d[lag], d[lag + 1]];
  const shift = a + c - 2 * b ? (a - c) / (2 * (a + c - 2 * b)) : 0;
  return { freq: sampleRate / (lag + shift), clarity: 1 - b };
}

/** Streaming onset detector: push samples, get attack times in seconds. */
export class OnsetDetector {
  constructor(sampleRate, { hop = 256, gap = 0.09, sensitivity = 1 } = {}) {
    Object.assign(this, { sampleRate, hop, gap, sensitivity });
    this.rest = new Float32Array(0);
    this.time = 0; this.prev = 0; this.prevLog = -12; this.flux = []; this.last = -1; this.floor = 1e-5;
  }
  push(samples, startTime = null) {
    const buf = new Float32Array(this.rest.length + samples.length);
    buf.set(this.rest); buf.set(samples, this.rest.length);
    if (startTime !== null) this.time = startTime - this.rest.length / this.sampleRate;
    const found = [];
    let at = 0;
    for (; at + this.hop <= buf.length; at += this.hop) {
      let e = 0;
      for (let i = at; i < at + this.hop; i++) { const hp = buf[i] - 0.95 * this.prev; this.prev = buf[i]; e += hp * hp; }
      e = e / this.hop;
      this.floor = Math.min(this.floor * 1.002 + 1e-9, Math.max(e, 1e-9) * 4 + 1e-9);
      const log = Math.log(e + 1e-7);
      const rise = Math.max(0, log - this.prevLog);
      this.prevLog = Math.max(log, this.prevLog - 0.35); // slow release so string beating is not an attack
      const recent = this.flux.slice(-40);
      const mean = recent.reduce((a, b) => a + b, 0) / (recent.length || 1);
      this.flux.push(rise);
      if (this.flux.length > 80) this.flux.shift();
      const t = this.time + (at + this.hop / 2) / this.sampleRate;
      if (rise > 0.9 / this.sensitivity + mean * 1.5 && e > 2e-6 && t - this.last > this.gap) {
        found.push(t);
        this.last = t;
      }
    }
    this.rest = buf.slice(at);
    this.time += at / this.sampleRate;
    return found;
  }
}
