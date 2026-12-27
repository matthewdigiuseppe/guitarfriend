// Speech in and speech out. Recognition is the browser's own; the grammar decides what counts as a command.
import { parseCommand } from './commands.js';

const plain = (t) => t.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

export class Voice {
  constructor({ onCommand, onHear, onState }) {
    Object.assign(this, { onCommand, onHear, onState });
    this.Rec = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition ?? null;
    this.state = this.Rec ? 'off' : 'missing';
    this.wanted = false; this.held = 0; this.deafUntil = 0; this.fails = 0; this.tts = null;
  }
  set(state) { this.state = state; this.onState(state); }

  start() {
    if (!this.Rec || this.rec) return;
    this.wanted = true;
    const rec = new this.Rec();
    this.rec = rec; this.quick = -1;
    rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 4;
    rec.lang = /^en/i.test(navigator.language) ? navigator.language : 'en-US';
    rec.onstart = () => { this.fails = 0; this.set('on'); };
    rec.onresult = (ev) => this.hear(ev);
    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { this.wanted = false; this.set('blocked'); }
      else if (ev.error === 'audio-capture') { this.wanted = false; this.set('nomic'); }
      else if (ev.error === 'network' && ++this.fails > 2) { this.wanted = false; this.set('network'); }
    };
    // Browsers end recognition every minute or so. Pick it straight back up.
    rec.onend = () => {
      this.rec = null;
      if (this.wanted && !this.held) setTimeout(() => this.wanted && !this.held && this.start(), 250 + this.fails * 800);
      else if (this.state === 'on') this.set('off');
    };
    try { rec.start(); } catch { this.rec = null; }
  }
  stop() { this.wanted = false; this.rec?.stop(); if (this.state === 'on') this.set('off'); }
  toggle() { this.wanted ? this.stop() : this.start(); }
  /** Let the tuner or timing check have the microphone to itself. */
  hold() { this.held++; this.rec?.abort(); }
  release() { this.held = Math.max(0, this.held - 1); if (this.wanted && !this.held) this.start(); }

  hear(ev) {
    const now = performance.now();
    const deaf = now < this.deafUntil;
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const res = ev.results[i];
      const options = Array.from(res, (a) => a.transcript.trim()).filter(Boolean);
      if (!options.length) continue;
      if (this.isEcho(options[0], now)) continue;
      // While the app is talking, the only thing it listens for is being told to stop.
      if (deaf) { if (parseCommand(options[0])?.type === 'stop' && !this.last?.text.includes('stop') && this.quick !== i) { this.quick = i; this.onCommand({ type: 'stop' }, options[0]); } continue; }
      if (!res.isFinal) {
        this.onHear(options[0], false);
        // Stopping has to be instant, so do not wait for the recogniser to make up its mind.
        const quick = parseCommand(options[0]);
        if (quick?.type === 'stop' && this.quick !== i) { this.quick = i; this.onCommand(quick, options[0]); }
        continue;
      }
      if (this.quick === i) { this.quick = -1; continue; }
      const hit = options.map((o) => [parseCommand(o), o]).find(([c]) => c);
      this.onHear(hit ? hit[1] : options[0], true, Boolean(hit));
      if (hit) this.onCommand(hit[0], hit[1]);
    }
  }

  /** The recogniser can hand back our own sentence a moment after we finish saying it. */
  isEcho(heard, now) {
    if (!this.last || now - this.last.end > 3000) return false;
    const words = plain(heard);
    return words.split(' ').length >= 3 && this.last.text.includes(words);
  }

  /** From here until the function it returns is called, what the microphone hears is us. */
  open(text) {
    const last = (this.last = { text: plain(text), end: Infinity });
    this.deafUntil = performance.now() + 60000; // do not take orders from our own voice
    return () => {
      if (last.end !== Infinity || this.last !== last) return; // only the current sentence, and only once
      last.end = performance.now(); this.deafUntil = last.end + 350;
    };
  }
  async say(text) {
    if (!text) return;
    this.finish?.();
    const done = this.open(text);
    if (this.tts) {
      // If the player has turned reading aloud off, stay quiet. Using another voice would override that choice.
      try { if (!this.muted) await this.tts.speak(text.slice(0, 1900), { language: 'en' }); } catch (e) { if (e?.code === 'not_granted') this.muted = true; }
      return done();
    }
    const synth = globalThis.speechSynthesis;
    if (!synth) return done();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = 1.03;
    u.onend = u.onerror = done;
    synth.speak(u);
    setTimeout(() => { if (!synth.speaking) done(); }, 1500);
  }
  /**
   * Say it and wait until it has been said. Resolves early if hushed, and with no voice at all it waits as long as reading takes.
   * Call it straight from a tap: some browsers only let a page speak then.
   */
  tell(text, { quiet = false } = {}) {
    this.finish?.();
    return new Promise((resolve) => {
      let over = false; let watch = 0; const shut = quiet ? () => {} : this.open(text); const began = performance.now();
      const finish = (this.finish = () => { if (over) return; over = true; clearTimeout(watch); if (this.finish === finish) this.finish = null; shut(); resolve(); });
      const later = (ms, fn) => { clearTimeout(watch); watch = setTimeout(() => over || fn(), ms); };
      const reading = 700 + text.split(/\s+/).length * 270;
      const read = () => { shut(); later(Math.max(300, reading - (performance.now() - began)), finish); };
      if (quiet) return read();
      if (this.tts) {
        if (this.muted) return read();
        later(reading * 3 + 15000, finish);
        this.tts.speak(text.slice(0, 1900), { language: 'en' }).then(finish, (e) => { if (over) return; if (e?.code === 'not_granted') this.muted = true; read(); });
        return;
      }
      const synth = globalThis.speechSynthesis; if (!synth || this.dumb) return read();
      if (synth.speaking || synth.pending) synth.cancel(); // only then: on some phones a needless cancel swallows what follows
      // One sentence at a time: some voices fall silent part-way through a long text and never say so.
      const parts = text.match(/[^.!?]+(?:[.!?]+["”’)]*|$)/g).map((x) => x.trim()).filter(Boolean); let spoke = false;
      const next = () => {
        if (over) return; const part = parts.shift(); if (!part) return finish();
        const u = new SpeechSynthesisUtterance(part); u.lang = 'en-US'; u.rate = 1.03;
        let once = false; const on = () => { if (!once && !over) { once = true; next(); } };
        u.onstart = () => { spoke = true; later(4000 + part.length * 160, on); };
        u.onend = on; u.onerror = () => (spoke ? on() : read());
        later(spoke ? 4000 + part.length * 160 : 2500, () => { if (spoke) return on(); this.dumb = true; synth.cancel(); read(); }); // no voice on this device
        this.saying = u; synth.speak(u); // kept, or the browser may drop it and its end with it
      };
      next();
    });
  }
  hush() { this.finish?.(); this.tts?.stop?.()?.catch?.(() => {}); globalThis.speechSynthesis?.cancel(); if (this.last?.end === Infinity) this.last.end = performance.now(); this.deafUntil = 0; }
}
