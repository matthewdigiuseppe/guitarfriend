// Serves the app and, when Claude credentials exist, the coach. Binds to this machine only unless HOST says otherwise.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { coachReady, answer } from './coach.js';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const port = Number(process.env.PORT ?? 5173);
const host = process.env.HOST ?? '127.0.0.1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };

export const server = http.createServer(async (req, res) => {
  let url; let where;
  try { url = new URL(req.url, 'http://localhost'); where = decodeURIComponent(url.pathname); } catch { return json(res, 400, { code: 'address' }); }
  if (url.pathname === '/api/coach') {
    if (req.method === 'GET') return json(res, 200, { ready: await coachReady() });
    if (req.method !== 'POST') return json(res, 405, { code: 'method' });
    // Only this app's own page may spend your API credit.
    if (req.headers.origin && req.headers.origin.replace(/^https?:\/\//, '') !== req.headers.host) return json(res, 403, { code: 'origin' });
    if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return json(res, 415, { code: 'type' });
    let size = 0; const parts = [];
    for await (const c of req) { size += c.length; if (size > 131072) return json(res, 413, { code: 'prompt_too_large' }); parts.push(c); }
    try { return json(res, 200, await answer(JSON.parse(Buffer.concat(parts).toString('utf8')))); }
    catch (e) { console.error('coach:', e.code ?? e.name, e.message ?? ''); return json(res, e.http ?? 502, { code: e.code ?? 'upstream_error' }); }
  }
  const file = path.normalize(path.join(root, where === '/' ? '/index.html' : where));
  if (!file.startsWith(root) || file.includes('\0')) { res.writeHead(403); return res.end(); }
  try {
    if (!(await stat(file)).isFile()) throw 0;
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(await readFile(file));
  } catch { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Not found'); }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(port, host, async () => {
    console.log(`Guitarfriend is at http://localhost:${port}`);
    console.log((await coachReady()) ? 'Coach: ready.' : 'Coach: off. Sign in with "ant auth login" or set ANTHROPIC_API_KEY to turn it on.');
  });
}
