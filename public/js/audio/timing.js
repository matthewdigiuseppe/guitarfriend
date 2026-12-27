// Turns a list of note attacks into an honest account of someone's time.
//
// Onset k is modelled as t = a + b * beat(k) + error. The slope b gives the tempo actually played,
// the residual spread gives steadiness. The intercept is ignored on purpose: it mixes the player's
// early/late habit with microphone and speaker latency, and the two cannot be told apart.

export function analyseTiming(onsets, { bpm, per = 1 }) {
  const period = 60 / bpm / per;
  if (onsets.length < 6) return { ok: false, reason: 'few', heard: onsets.length };
  // Assign each onset to a grid step by following the player, so slow drift is not mistaken for a skipped beat.
  const pts = [{ k: 0, t: onsets[0] }];
  let step = period;
  for (let i = 1; i < onsets.length; i++) {
    const prev = pts.at(-1);
    const jump = Math.round((onsets[i] - prev.t) / step);
    if (jump < 1) continue; // two attacks inside one step: keep the first
    const off = Math.abs(onsets[i] - prev.t - jump * step) / step;
    if (off > 0.35) continue;
    pts.push({ k: prev.k + jump, t: onsets[i] });
    const seen = (onsets[i] - prev.t) / jump;
    step = Math.min(period * 1.35, Math.max(period * 0.7, step * 0.8 + seen * 0.2));
  }
  if (pts.length < 6) return { ok: false, reason: 'scattered', heard: onsets.length };
  const fit = ols(pts);
  const resid = pts.map((p) => ({ k: p.k, ms: (p.t - fit.a - fit.b * p.k) * 1000 }));
  const sd = Math.sqrt(resid.reduce((s, r) => s + r.ms ** 2, 0) / (pts.length - 2));
  const playedBpm = 60 / (fit.b * per);
  // Drift: compare the tempo of the first and last halves.
  const half = Math.floor(pts.length / 2);
  const drift = pts.length >= 8 ? (ols(pts.slice(0, half)).b / ols(pts.slice(half)).b - 1) * 100 : 0;
  const steps = pts.at(-1).k + 1;
  return {
    ok: true, heard: onsets.length, used: pts.length, steps, missed: steps - pts.length,
    playedBpm, tempoError: (playedBpm / bpm - 1) * 100, steadiness: sd, drift, resid,
  };
}

function ols(pts) {
  const n = pts.length;
  const mk = pts.reduce((s, p) => s + p.k, 0) / n;
  const mt = pts.reduce((s, p) => s + p.t, 0) / n;
  let sxy = 0; let sxx = 0;
  for (const p of pts) { sxy += (p.k - mk) * (p.t - mt); sxx += (p.k - mk) ** 2; }
  const b = sxy / sxx;
  return { a: mt - b * mk, b };
}

export function describeTiming(r, history = []) {
  if (!r.ok) {
    return r.reason === 'few'
      ? 'I heard too few notes to judge. Move the device closer to the guitar and try again.'
      : 'I heard notes but could not find a beat in them. Try one note per beat with the thumb only.';
  }
  const parts = [`Your notes typically landed within about ${Math.round(r.steadiness)} milliseconds of your own beat.`];
  if (Math.abs(r.tempoError) < 1.5) parts.push('The tempo held.');
  else parts.push(`Without the click you settled at ${Math.round(r.playedBpm)}, ${r.tempoError > 0 ? 'faster' : 'slower'} than you set out.`);
  if (Math.abs(r.drift) >= 3) parts.push(r.drift > 0 ? 'You sped up as you went.' : 'You slowed down as you went.');
  const past = history.filter((h) => Math.abs(h.bpm - r.bpm) <= 12).slice(-5).map((h) => h.steadiness).sort((a, b) => a - b);
  if (past.length >= 3) {
    const med = past[Math.floor(past.length / 2)];
    if (r.steadiness < med * 0.85) parts.push('That is steadier than your recent tries at this speed.');
    else if (r.steadiness > med * 1.2) parts.push('Looser than your recent tries at this speed.');
  }
  return parts.join(' ');
}
