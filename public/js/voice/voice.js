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

  async say(text) {
    if (!text) return;
    const last = (this.last = { text: plain(text), end: Infinity });
    this.deafUntil = performance.now() + 60000; // do not take orders from our own voice
    const done = () => {
      if (last.end !== Infinity || this.last !== last) return; // only the current sentence, and only once
      last.end = performance.now(); this.deafUntil = last.end + 350;
    };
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
  hush() { this.tts?.stop?.()?.catch?.(() => {}); globalThis.speechSynthesis?.cancel(); if (this.last?.end === Infinity) this.last.end = performance.now(); this.deafUntil = 0; }
}
