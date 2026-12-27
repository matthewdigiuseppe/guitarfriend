// Tiny element builder. Strings always become text nodes, never markup.
const SVG = 'http://www.w3.org/2000/svg';
function build(node, props, kids) {
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) node.style.setProperty(p, x);
    else if (k === 'value' || k === 'checked' || k === 'selected') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  add(node, kids);
  return node;
}
function add(node, kids) {
  for (const k of kids.flat(Infinity)) if (k !== null && k !== undefined && k !== false) node.append(k.nodeType ? k : String(k));
}
export const h = (tag, props, ...kids) => build(document.createElement(tag), props, kids);
export const s = (tag, props, ...kids) => build(document.createElementNS(SVG, tag), props, kids);
export const fill = (node, ...kids) => { node.textContent = ''; add(node, kids); return node; };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
