// Plucked strings by the Karplus-Strong method, a brush kit, a drum machine and a few keys. Pure number crunching, no Web Audio.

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

const SECONDS = { kick: 0.28, brush: 0.16, tick: 0.05, click: 0.045, clickHi: 0.045, boom: 0.32, snare: 0.24, clap: 0.26, hat: 0.07, open: 0.34, cow: 0.24, shake: 0.09 };
/** The six clashing square waves inside an old drum machine's cymbal. */
const metal = (t) => { let v = 0; for (const f of [205.3, 304.4, 369.6, 522.7, 540, 800]) v += Math.sin(2 * Math.PI * f * 5.1 * t) > 0 ? 1 : -1; return v / 6; };

export function renderDrum(kind, sampleRate) {
  const secs = SECONDS[kind];
  const n = Math.floor(secs * sampleRate);
  const out = new Float32Array(n);
  let prev = 0; let lo = 0; let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const end = Math.min(1, (n - i) / (0.01 * sampleRate)); // no click where the sample stops
    if (kind === 'boom') { // a tone that drops fast and gets out of the bass player's way
      phase += (2 * Math.PI * (54 + 150 * Math.exp(-t * 42))) / sampleRate;
      const knock = (Math.random() * 2 - 1) * Math.exp(-t * 420) * 0.25;
      out[i] = (Math.tanh(1.7 * Math.sin(phase) * Math.exp(-t * 11)) + knock) * 0.8 * end;
    } else if (kind === 'snare') {
      const w = Math.random() * 2 - 1; lo += 0.55 * (w - lo); const crack = lo - prev; prev += 0.12 * (lo - prev);
      out[i] = ((Math.sin(2 * Math.PI * 186 * t) + 0.6 * Math.sin(2 * Math.PI * 331 * t)) * Math.exp(-t * 30) * 0.42 + crack * Math.exp(-t * 19) * 0.95) * end;
    } else if (kind === 'clap') { // three quick ones and a tail
      const w = Math.random() * 2 - 1; lo += 0.42 * (w - lo); prev += 0.09 * (lo - prev);
      const burst = [0, 0.011, 0.022].reduce((a, s) => a + (t >= s ? Math.exp(-(t - s) * 210) : 0), 0) + (t > 0.03 ? 0.55 * Math.exp(-(t - 0.03) * 20) : 0);
      out[i] = (lo - prev) * burst * 0.95 * end;
    } else if (kind === 'hat' || kind === 'open') {
      const m = metal(t) * 0.6 + (Math.random() * 2 - 1) * 0.5; const hp = m - prev; prev = m;
      out[i] = hp * Math.exp(-t * (kind === 'hat' ? 75 : 11)) * 0.6 * end;
    } else if (kind === 'cow') {
      out[i] = ((Math.sin(2 * Math.PI * 562 * t) > 0 ? 1 : -1) + (Math.sin(2 * Math.PI * 845 * t) > 0 ? 1 : -1)) * (0.75 * Math.exp(-t * 60) + 0.25 * Math.exp(-t * 11)) * 0.5 * end;
    } else if (kind === 'shake') {
      const w = Math.random() * 2 - 1; const hp = w - prev; prev = w;
      out[i] = hp * Math.sin(Math.PI * Math.min(1, t / 0.08)) * 0.4;
    } else if (kind === 'kick') out[i] = Math.sin(2 * Math.PI * (52 * t + 9 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 13) * 0.9;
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

/** Things in the band that are not strings: an electric piano, a thin gliding synth, a soft pad, and a bass with no string in it. */
export function renderTone(sound, freq, sampleRate) {
  const secs = { keys: 2.6, lead: 2.4, pad: 4, sub: 3.6 }[sound];
  const n = Math.floor(secs * sampleRate); const out = new Float32Array(n); const w = 2 * Math.PI * freq;
  let lp = 0; let peak = 1e-6; let phase = 0;
  const saw = (p) => { let v = 0; for (let k = 1; k <= Math.min(12, Math.floor(9000 / freq)); k++) v += Math.sin(k * p) / k; return v; };
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate; let v;
    if (sound === 'keys') { // two sine waves, one bending the other, and the small bell of the tine
      const bark = 1.5 * Math.exp(-t * 5) + 0.25;
      v = (Math.sin(w * t + bark * Math.sin(w * t)) + 0.16 * Math.sin(w * 14 * t) * Math.exp(-t * 26)) * Math.exp(-t * (1.1 + freq / 700)) * (1 + 0.12 * Math.sin(2 * Math.PI * 4.6 * t));
    } else if (sound === 'lead') {
      phase += (w * (1 + 0.006 * Math.sin(2 * Math.PI * 5.4 * t) * Math.min(1, t * 3))) / sampleRate;
      v = (Math.sin(phase) + 0.22 * Math.sin(2 * phase) + 0.1 * Math.sin(3 * phase)) * Math.exp(-t * 0.5);
    } else if (sound === 'pad') {
      lp += 0.09 * (saw(w * 1.003 * t) + saw(w * 0.997 * t) - lp); v = lp * Math.min(1, t * 5) * Math.exp(-t * 0.35);
    } else { // sub: pushed a little, so that small speakers have something to work with
      v = Math.tanh(2.1 * (Math.sin(w * t) + 0.18 * Math.sin(2 * w * t))) * Math.exp(-t * 0.75);
    }
    v *= Math.min(1, t * (sound === 'sub' ? 260 : 500)) * Math.min(1, (n - i) / (0.04 * sampleRate));
    out[i] = v; peak = Math.max(peak, Math.abs(v));
  }
  const top = sound === 'sub' ? 0.34 : 0.9; // it never dies away like a string does, so it needs less to sound as loud
  for (let i = 0; i < n; i++) out[i] *= top / peak;
  return out;
}
