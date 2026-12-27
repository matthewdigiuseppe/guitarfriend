// The body finish. In 1968 Fender put paisley on the Telecaster and blue flowers on the Telecaster Bass;
// the app wears one or the other. Drawn from scratch as a repeating tile.
const T = 460;
const boteh = 'M50 140C14 140 2 106 9 78 17 47 43 40 49 17 52 3 64-1 74 6 63 11 64 23 71 33 88 55 99 75 95 102 91 127 73 140 50 140Z';

function drop(x, y, turn, size, c, flip = 1) {
  const pearls = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2;
    return `<circle cx="${(51 + Math.cos(a) * 55).toFixed(1)}" cy="${(92 + Math.sin(a) * 60).toFixed(1)}" r="3.2"/>`;
  }).join('');
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size * flip} ${size}) translate(-50 -80)">
    <g fill="${c.gold}" opacity=".5">${pearls}</g>
    <path d="${boteh}" fill="${c.deep}"/><path d="${boteh}" fill="none" stroke="${c.pale}" stroke-width="3"/>
    <path d="${boteh}" transform="translate(13 27) scale(.74)" fill="${c.mid}" stroke="${c.gold}" stroke-width="2.6"/>
    <path d="${boteh}" transform="translate(27 57) scale(.46)" fill="${c.pale}"/>
    <g transform="translate(50 101)">${petals(5, 13, c.deep)}<circle r="4" fill="${c.gold}"/></g></g>`;
}
const petals = (n, r, col) => Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${-r * 0.62}" rx="${r * 0.36}" ry="${r * 0.6}" fill="${col}" transform="rotate(${(i * 360) / n})"/>`).join('');
function flower(x, y, r, turn, c) {
  return `<g transform="translate(${x} ${y}) rotate(${turn})">
    <path d="M0 0C${r * 0.9} ${r * 0.7} ${r * 0.9} ${r * 1.5} ${r * 0.3} ${r * 2}" fill="none" stroke="${c.leaf}" stroke-width="${r * 0.09}"/>
    <path d="M${r * 0.72} ${r * 1.05}q${r * 0.7} ${-r * 0.35} ${r * 0.95} ${r * 0.25}q${-r * 0.6} ${r * 0.3} ${-r * 0.95} ${-r * 0.25}Z" fill="${c.leaf}"/>
    ${petals(8, r * 1.12, c.deep)}${petals(8, r, c.pale)}<g transform="rotate(22)">${petals(8, r * 0.62, c.mid)}</g>
    <circle r="${r * 0.22}" fill="${c.gold}"/><circle r="${r * 0.09}" fill="${c.deep}"/></g>`;
}

export function finishTile(inst, dark) {
  const c = inst === 'bass'
    ? dark ? { field: '#12306b', deep: '#0d2350', mid: '#1b448f', pale: '#4f7fc4', gold: '#b99a45', leaf: '#1d6675' } : { field: '#1f57ad', deep: '#174488', mid: '#2e6cc7', pale: '#8db8ea', gold: '#eac45c', leaf: '#2a8a92' }
    : dark ? { field: '#7d1038', deep: '#5e0a29', mid: '#971c49', pale: '#c65a80', gold: '#b58a3a' } : { field: '#c9285e', deep: '#a81a4b', mid: '#d9427a', pale: '#f19bb8', gold: '#f0c25a' };
  const items = inst === 'bass'
    ? [[95, 100, 58, 10], [330, 60, 40, 80], [250, 235, 66, -30], [430, 290, 44, 150], [80, 330, 48, 200], [330, 420, 36, 40], [175, 440, 26, 100], [400, 160, 24, 0]].map(([x, y, r, a]) => [x, y, r * 2.2, () => flower(x, y, r, a, c)])
    : [[95, 95, 24, 1.05, 1], [300, 70, 140, 0.8, -1], [240, 250, -38, 1.2, 1], [415, 250, 70, 0.82, 1], [75, 320, 160, 0.9, -1], [370, 405, 12, 0.98, -1], [190, 420, -80, 0.58, 1], [175, 165, 210, 0.42, 1], [320, 170, 0, 0.4, -1]].map(([x, y, a, z, f]) => [x, y, z * 95, () => drop(x, y, a, z, c, f)]);
  // Vines and small blossoms fill the ground between the big shapes.
  const vine = (x, y, turn, z) => [x, y, 80 * z, () => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${z})" fill="none" stroke="${c.vine ?? c.mid}" stroke-width="4" stroke-linecap="round"><path d="M-58 22C-30-24 6-26 14 2 18 20-6 24-6 8M14 2C24-26 48-30 60-12"/><g fill="${c.vine ?? c.mid}" stroke="none"><path d="M-32-6q-4-22 14-28q6 20-14 28ZM30-20q2-22 22-22q0 20-22 22Z"/><circle cx="62" cy="-12" r="6"/></g></g>`];
  const bloom = (x, y, r) => [x, y, r * 2, () => `<g transform="translate(${x} ${y})">${petals(6, r, c.mid)}<circle r="${r * 0.24}" fill="${c.gold}" opacity=".8"/></g>`];
  if (inst === 'bass') items.unshift(vine(190, 60, 20, 0.7), vine(410, 60, 100, 0.8), vine(150, 230, 80, 0.7), vine(360, 190, -20, 0.8), vine(200, 350, 0, 0.8), vine(430, 400, 60, 0.7), bloom(20, 200, 15), bloom(300, 150, 13), bloom(255, 400, 14));
  else items.unshift(vine(190, 60, 20, 0.95), vine(395, 130, 70, 0.9), vine(130, 215, -30, 0.85), vine(330, 320, 25, 0.95), vine(150, 340, 95, 0.8), vine(255, 440, -10, 0.8), vine(20, 200, 80, 0.8), vine(300, 235, 100, 0.65), bloom(35, 25, 20), bloom(385, 30, 17), bloom(345, 230, 16), bloom(20, 430, 18), bloom(270, 350, 14), bloom(160, 285, 13), bloom(440, 330, 17));
  // Repeat anything that crosses an edge on the opposite side so the tile joins up.
  const parts = items.flatMap(([x, y, r, draw]) => {
    const out = [];
    for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) if (x + dx > -r && x + dx < T + r && y + dy > -r && y + dy < T + r) out.push(`<g transform="translate(${dx} ${dy})">${draw()}</g>`);
    return out;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="0 0 ${T} ${T}"><rect width="${T}" height="${T}" fill="${c.field}"/>${parts.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
