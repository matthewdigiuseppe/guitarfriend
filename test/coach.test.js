import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import Anthropic from '@anthropic-ai/sdk';
import { checkAnswer, checkPiece } from '../public/js/coach/coach.js';
import { answer, setClient } from '../server/coach.js';
import { server } from '../server/index.js';

test('coach answers: unknown commands and made-up chords are dropped', () => {
  const a = checkAnswer({ say: 'Slow down.', commands: ['tempo 60', 'delete everything', 'stop listening', 'loop bar 2'], chords: ['G7', 'Hq9', 'G7'] });
  assert.deepEqual(a.commands.map((c) => c.command.type), ['tempo', 'loop']);
  assert.deepEqual(a.chords, ['G7']);
  assert.throws(() => checkAnswer({ commands: [] }), (e) => e.code === 'invalid_json');
});

const roll = (chord, bass) => ({ chord, notes: [...bass.map(([string, fret], beat) => ({ beat, string, fret })), { beat: 1.5, string: 2, fret: 1 }, { beat: 2.5, string: 1, fret: 0 }] });
test('a generated piece is checked for notes that do not exist, impossible stretches and wrong keys', () => {
  const c = roll('C', [[5, 3], [4, 2], [5, 3], [4, 2]]);
  const good = checkPiece({ title: 'T', key: 'C', bpm: 70, tip: 'x', bars: [c, c] }, 'guitar');
  assert.equal(good.checked.dropped, 0);
  assert.equal(good.checked.outside, 0);
  assert.ok(good.score.bars[0].notes.every((n) => n.r));
  const bad = structuredClone(c); bad.notes.push({ beat: 9, string: 1, fret: 0 }, { beat: 1, string: 8, fret: 0 }, { beat: 3.5, string: 1, fret: 2 });
  const r = checkPiece({ title: 'T', key: 'C', bpm: 9000, tip: 'x', bars: [bad] }, 'guitar');
  assert.equal(r.checked.dropped, 2);
  assert.equal(r.checked.outside, 1);
  assert.equal(r.score.bpm, 180);
  const stretch = { chord: null, notes: [{ beat: 0, string: 6, fret: 1 }, { beat: 0, string: 4, fret: 14 }, { beat: 0, string: 1, fret: 7 }, { beat: 1, string: 6, fret: 1 }] };
  assert.throws(() => checkPiece({ title: 'T', key: 'C', bpm: 70, tip: '', bars: [stretch] }, 'guitar'), (e) => e.code === 'unplayable' && e.bar === 1);
});

test('the server sends the documented request shape and handles refusals', async (t) => {
  const seen = []; let reply;
  const api = http.createServer(async (req, res) => {
    let body = ''; for await (const c of req) body += c;
    seen.push({ url: req.url, headers: req.headers, body: body && JSON.parse(body) });
    res.writeHead(reply.status ?? 200, { 'content-type': 'application/json' }); res.end(JSON.stringify(reply.body));
  });
  await new Promise((r) => api.listen(0, '127.0.0.1', r));
  t.after(() => api.close());
  setClient(new Anthropic({ apiKey: 'test', baseURL: `http://127.0.0.1:${api.address().port}`, maxRetries: 0 }));
  const msg = (text, stop_reason = 'end_turn') => ({ body: { id: 'm', type: 'message', role: 'assistant', model: 'x', content: text ? [{ type: 'text', text }] : [], stop_reason, usage: { input_tokens: 1, output_tokens: 1 } } });

  reply = msg('{"say":"hi","commands":[],"chords":[]}');
  assert.equal((await answer({ mode: 'ask', question: 'why?', context: { bpm: 60 } })).say, 'hi');
  const { url, headers, body } = seen[0];
  assert.match(url, /^\/v1\/messages/);
  assert.match(headers['anthropic-beta'], /server-side-fallback-2026-07-01/);
  assert.equal(body.fallbacks, 'default');
  assert.equal(body.output_config.format.type, 'json_schema');
  for (const k of ['temperature', 'top_p', 'thinking', 'tool_choice', 'betas']) assert.ok(!(k in body), k);

  reply = msg('', 'refusal');
  await assert.rejects(answer({ mode: 'ask', question: 'x' }), (e) => e.code === 'refused');
  reply = msg('{"say":', 'max_tokens');
  await assert.rejects(answer({ mode: 'ask', question: 'x' }), (e) => e.code === 'invalid_json');
  reply = { status: 429, body: { type: 'error', error: { type: 'rate_limit_error', message: 'slow' } } };
  await assert.rejects(answer({ mode: 'ask', question: 'x' }), (e) => e.code === 'rate_limited');
  await assert.rejects(answer({ mode: 'ask', question: ' ' }), (e) => e.http === 400);
});

test('the local server serves only public files and only its own page may use the coach', async (t) => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`${base}/js/music/theory.js`)).status, 200);
  assert.notEqual((await fetch(`${base}/%2e%2e/package.json`)).status, 200);
  assert.notEqual((await fetch(`${base}/..%2fpackage.json`)).status, 200);
  const post = (headers) => fetch(`${base}/api/coach`, { method: 'POST', headers, body: '{}' });
  assert.equal((await post({ 'content-type': 'application/json', origin: 'https://evil.example' })).status, 403);
  assert.equal((await post({ 'content-type': 'text/plain' })).status, 415);
  assert.equal((await post({ 'content-type': 'application/json', origin: 'null' })).status, 403);
  assert.equal((await fetch(`${base}/%E0%A4%A`)).status, 400);
  assert.equal((await fetch(`${base}/`)).status, 200, 'still up after bad requests');
});
