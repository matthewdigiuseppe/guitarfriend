import test from 'node:test';
import assert from 'node:assert/strict';
import { Store, hostedCloud } from '../public/js/store.js';

const cloudOf = (entries) => { const docs = new Map(entries); return { docs, read: async () => new Map(docs), write: async (id, v) => { docs.set(id, v); } }; };
const settle = async (s) => { while (s.flushing) await s.flushing; };

test('store: works with no browser storage at all, and still reaches the private store', async () => {
  const s = new Store(null); const cloud = cloudOf([]);
  s.setProgress('guitar', 'g1', { bpm: 70, runs: 1, updatedAt: 5 });
  await s.connect(cloud); await settle(s);
  assert.deepEqual([...cloud.docs.keys()], ['p-guitar-g1'], 'untouched default settings are not saved');
});

test('store: a blank start on a new device never replaces a longer history', async () => {
  const s = new Store(null); const cloud = cloudOf([['p-guitar-g1', Object.freeze({ bpm: 96, runs: 40, updatedAt: 100 })]]);
  s.setProgress('guitar', 'g1', { bpm: 66, runs: 1, updatedAt: 999 });
  await s.connect(cloud); await settle(s);
  assert.equal(s.data.progress.guitar.g1.bpm, 96);
  assert.equal(cloud.docs.get('p-guitar-g1').runs, 40);
});

test('store: a failed write is tried again', async () => {
  const s = new Store(null); s.retry = 5; const cloud = cloudOf([]); let tries = 0;
  const write = cloud.write; cloud.write = async (...a) => { if (++tries === 1) throw { code: 'unavailable' }; return write(...a); };
  await s.connect(cloud); s.setting({ volume: 0.5 }); await settle(s);
  assert.equal(tries, 2); assert.equal(cloud.docs.get('settings').volume, 0.5);
});

test('store: a cached answer is not trusted; the confirmed one is', async () => {
  const snap = (fromCache, docs) => ({ metadata: { fromCache }, docs: docs.map(([id, v]) => ({ id, data: () => v })) });
  let path; let offs = 0;
  const db = { collection: (p) => { path = p; return { onSnapshot(next) { setTimeout(() => next(snap(true, [])), 1); setTimeout(() => next(snap(false, [['settings', { inst: 'bass', updatedAt: 9 }]])), 5); return () => { offs++; }; } }; }, doc: () => ({ set: async () => {} }) };
  globalThis.claude = { use: async (n) => ({ db, user: { id: async () => 'u1' } })[n] ?? null };
  const s = new Store(null); await s.connect(await hostedCloud());
  delete globalThis.claude;
  assert.equal(path, 'data/users/u1'); assert.equal(s.data.settings.inst, 'bass'); assert.equal(offs, 1);
});
