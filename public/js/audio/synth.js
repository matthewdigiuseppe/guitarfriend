// Plucked strings by the Karplus-Strong method, plus a small brush kit. Pure number crunching, no Web Audio.

/** Render one plucked note. tone: 'open' | 'mute' | 'dead'; body 0..1 makes it darker (bass). */
export function renderPluck(freq, sampleRate, { seconds = 2.6, tone = 'open', dark = 0.35, seed = 1 } = {}) {
  const n = Math.floor(seconds * sampleRate);
  const out = new Float32Array(n);
  // One-pole loss in the loop; its delay is compensated so the note stays in tune.
  const b = tone === 'mute' ? 0.62 : tone === 'dead' ? 0.75 : dark * 0.9;
  const w = (2 * Math.PI * freq) / sampleRate;
  const phase = Math.atan2(b * Math.sin(w), 1 - b * Math.cos(w)) / w;
  const total = sampleRate / freq - phase;
  let len = Math.floor(total - 0.2);
  let frac = total - len;
  const c = (1 - frac) / (1 + frac); // all-pass for the fractional part
  const t60 = tone === 'mute' ? 0.5 : tone === 'dead' ? 0.08 : Math.min(7, 2.2 + 440 / freq);
  const rho = 10 ** (-3 / (freq * t60));
  const line = new Float32Array(len);
  let rnd = (seed * 2654435761) >>> 0;
  const noise = () => { rnd ^= rnd << 13; rnd >>>= 0; rnd ^= rnd >>> 17; rnd ^= rnd << 5; rnd >>>= 0; return rnd / 2147483648 - 1; };
  let lp = 0;
  const soft = tone === 'open' ? 0.45 + dark * 0.4 : 0.8;
  for (let i = 0; i < len; i++) { lp = lp * soft + noise() * (1 - soft); line[i] = lp; }
  // Pluck a fifth of the way along the string, which thins out every fifth harmonic.
  const pick = Math.max(1, Math.round(len * 0.2));
  const ex = Float32Array.from(line, (v, i) => v - line[(i - pick + len) % len] * 0.85);
  let mean = 0;
  for (const v of ex) mean += v / len;
  for (let i = 0; i < len; i++) line[i] = ex[i] - mean;
  let k = 0; let s1 = 0; let apIn = 0; let apOut = 0; let peak = 1e-6;
  for (let i = 0; i < n; i++) {
    const x = line[k];
    out[i] = x;
    if (Math.abs(x) > peak) peak = Math.abs(x);
    s1 = (1 - b) * x + b * s1;
    const y = c * (s1 - apOut) + apIn;
    apIn = s1; apOut = y;
    line[k] = y * rho;
    k = (k + 1) % len;
  }
  const fade = Math.floor(sampleRate * 0.05);
  for (let i = 0; i < n; i++) {
    let g = 0.9 / peak;
    if (i > n - fade) g *= (n - i) / fade;
    out[i] *= g;
  }
  return out;
}

export function renderDrum(kind, sampleRate) {
  const secs = { kick: 0.28, brush: 0.16, tick: 0.05, click: 0.045, clickHi: 0.045 }[kind];
  const n = Math.floor(secs * sampleRate);
  const out = new Float32Array(n);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    if (kind === 'kick') out[i] = Math.sin(2 * Math.PI * (52 * t + 9 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 13) * 0.9;
    else if (kind === 'click' || kind === 'clickHi') {
      const f = kind === 'clickHi' ? 1760 : 1175; // a woodblock, not a beep
      out[i] = (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 2.7 * t)) * Math.exp(-t * 130) * 0.6;
    } else {
      const w = Math.random() * 2 - 1;
      const hp = w - prev; prev = w;
      out[i] = hp * Math.exp(-t * (kind === 'tick' ? 120 : 34)) * (kind === 'brush' ? Math.min(1, t * 220) * 0.34 : 0.22);
    }
  }
  return out;
}
