// Saved state. Local first, so the app opens instantly and works offline. Where the page is hosted with a
// private per-person database, every item is also mirrored there so progress follows you between devices.
const KEY = 'guitarfriend.v1';
// Bass keeps a level of its own and starts on the basics: guitar and bass may well be two different people.
const empty = () => ({ settings: { inst: 'guitar', course: 'fingers', bassCourse: 'bass', level: 'advanced', bassLevel: 'basics', layout: 'moving', zoom: 0, hands: 'both', volume: 0.8, say: true, watch: null, talk: true, updatedAt: 0 }, progress: { guitar: {}, bass: {} }, songs: {}, timing: {}, session: { guitar: null, bass: null } });

export class Store {
  constructor(storage = safeStorage()) {
    this.storage = storage;
    this.data = empty();
    this.listeners = new Set();
    this.cloud = null;
    try {
      const saved = JSON.parse(storage?.getItem(KEY) ?? 'null');
      if (saved) for (const k of Object.keys(this.data)) this.data[k] = { ...this.data[k], ...saved[k] };
    } catch { /* unreadable save: start clean, do not overwrite until something changes */ }
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  write() { try { this.storage?.setItem(KEY, JSON.stringify(this.data)); } catch { /* storage full or blocked */ } }

  setting(patch) { Object.assign(this.data.settings, patch, { updatedAt: Date.now() }); this.write(); this.push('settings', this.data.settings); }
  setProgress(inst, id, p) { this.data.progress[inst][id] = p; this.write(); this.push(`p-${inst}-${id}`, p); }
  addSong(song) { const s = { ...song, updatedAt: Date.now() }; this.data.songs[s.id] = s; this.write(); this.push(`song-${s.id}`, s); return s; }
  removeSong(id) { const s = { id, removed: true, updatedAt: Date.now() }; this.data.songs[id] = s; this.write(); this.push(`song-${id}`, s); }
  get songs() { return Object.values(this.data.songs).filter((s) => !s.removed).sort((a, b) => b.updatedAt - a.updatedAt); }
  addTiming(t) { const id = String(t.at); this.data.timing[id] = { ...t, updatedAt: t.at }; this.write(); this.push(`time-${id}`, this.data.timing[id]); }
  timings(inst) { return Object.values(this.data.timing).filter((t) => t.inst === inst).sort((a, b) => a.at - b.at); }
  setSession(inst, s) { this.data.session[inst] = s; this.write(); }

  items() {
    const out = new Map([['settings', this.data.settings]]);
    for (const inst of ['guitar', 'bass']) for (const [id, p] of Object.entries(this.data.progress[inst])) out.set(`p-${inst}-${id}`, p);
    for (const [id, s] of Object.entries(this.data.songs)) out.set(`song-${id}`, s);
    for (const [id, t] of Object.entries(this.data.timing)) out.set(`time-${id}`, t);
    return out;
  }
  take(id, v) {
    let m;
    if (id === 'settings') Object.assign(this.data.settings, v);
    else if ((m = /^p-(guitar|bass)-(.+)$/.exec(id))) this.data.progress[m[1]][m[2]] = v;
    else if ((m = /^song-(.+)$/.exec(id))) this.data.songs[m[1]] = v;
    else if ((m = /^time-(.+)$/.exec(id))) this.data.timing[m[1]] = v;
  }
  /** cloud: { read(): Promise<Map>, write(id, value) }. The better copy of each item wins; nothing is written before a real read. */
  async connect(cloud) {
    const remote = await cloud.read();
    const mine = this.items();
    let changed = false;
    for (const [id, v] of remote) if (beats(id, v, mine.get(id))) { this.take(id, structuredClone(v)); changed = true; }
    this.cloud = cloud;
    for (const [id, v] of mine) if (beats(id, v, remote.get(id))) this.push(id, v);
    if (changed) { this.write(); for (const fn of this.listeners) fn(); }
  }
  push(id, v) {
    if (!this.cloud) return;
    this.queue ??= new Map();
    this.queue.set(id, v);
    if (!this.flushing) this.flushing = this.flush();
  }
  async flush() {
    await new Promise((r) => setTimeout(r, 600));
    while (this.queue.size) {
      const [id, v] = this.queue.entries().next().value;
      this.queue.delete(id);
      const copy = JSON.parse(JSON.stringify(v));
      try { await this.cloud.write(id, copy); } catch {
        await new Promise((r) => setTimeout(r, this.retry ?? 1500));
        try { if (!this.queue.has(id)) await this.cloud.write(id, copy); } catch { /* the local copy stands; the next visit retries */ }
      }
    }
    this.flushing = null;
  }
}
/** Progress with more runs behind it wins, so a blank start on a new device never replaces weeks of practice. Otherwise the newest wins. */
function beats(id, a, b) {
  if (!b) return (a.updatedAt ?? 0) > 0;
  if (id.startsWith('p-') && (a.runs ?? 0) !== (b.runs ?? 0)) return (a.runs ?? 0) > (b.runs ?? 0);
  return (a.updatedAt ?? 0) > (b.updatedAt ?? 0);
}
function safeStorage() { try { return globalThis.localStorage ?? null; } catch { return null; } }

/** Private per-person documents on a hosted page. */
export async function hostedCloud() {
  const claude = globalThis.claude;
  if (!claude?.use) return null;
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
  const id = db && user ? await user.id() : null;
  if (!id) return null;
  const col = db.collection(`data/users/${id}`);
  return {
    // A cached answer can be out of date, so wait for the one the store has confirmed, however long that takes.
    read: () => new Promise((resolve, reject) => {
      let off = null; let done = false;
      const end = () => { done = true; off?.(); };
      off = col.onSnapshot((snap) => {
        if (done || snap.metadata?.fromCache) return;
        end(); resolve(new Map(snap.docs.map((d) => [d.id, d.data()])));
      }, (e) => { end(); reject(e); });
      if (done) off();
    }),
    write: (key, value) => db.doc(`data/users/${id}/${key}`).set(value),
  };
}
