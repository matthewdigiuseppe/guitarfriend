// The "Show me" panel: says a step, plays it, hands over, moves on. Your hands are on the instrument, so it runs by itself.
import { h, calm } from './dom.js';
import { toggle } from './controls.js';

const TURN = { hear: 'Listen', me: 'Watch', you: 'Your turn' };

export class Walk {
  /** onclose(reason): 'play' to go on and play it, 'done' to go back to where you were. */
  constructor({ app, steps, onclose }) {
    Object.assign(this, { app, steps, onclose }); this.player = app.player; this.i = 0; this.pace = 1; this.run = 0; this.state = 'idle';
    this.talk = app.store.data.settings.talk !== false;
    const button = (id, label, fn, cls = '') => h('button', { type: 'button', id, class: cls, onclick: fn }, label);
    this.nav = h('ol', { class: 'walk-steps' }, steps.map((s, i) => h('li', {}, h('button', { type: 'button', onclick: () => this.go(i) }, s.title))));
    this.turn = h('p', { class: 'walk-turn' }); this.text = h('p', { class: 'walk-say' });
    this.pauseB = button('walk-pause', 'Pause', () => this.toggle(), 'walk-main');
    this.backB = button('walk-back', 'Back', () => this.go(this.i - 1)); this.nextB = button('walk-next', 'Next', () => this.next());
    this.talkT = toggle({ id: 'walk-talk', label: 'Speak', value: this.talk, onchange: (on) => { this.talk = on; app.store.setting({ talk: on }); this.text.setAttribute('aria-live', on ? 'off' : 'polite'); if (this.state === 'say') this.go(this.i); } });
    this.el = h('section', { class: 'walk', 'aria-label': 'Show me', tabindex: '-1' },
      h('div', { class: 'walk-top' }, this.nav, this.talkT.el, button('walk-done', 'Close', () => this.close('done'))),
      h('div', { class: 'walk-words' }, this.turn, this.text),
      h('div', { class: 'walk-keys' }, this.backB, button('walk-again', 'Again', () => this.go(this.i)), this.pauseB, this.nextB));
    this.text.addEventListener('pointerdown', () => { this.scrolled = true; });
    this.text.setAttribute('aria-live', this.talk ? 'off' : 'polite');
    this.off = this.player.on((e) => this.heard(e));
  }
  get step() { return this.steps[this.i]; }
  get busy() { return this.state === 'say' || this.state === 'play'; }
  get last() { return this.i === this.steps.length - 1; }

  draw() {
    const { state, step } = this;
    [...this.nav.children].forEach((li, i) => { const b = li.firstChild; b.classList.toggle('done', i < this.i); if (i === this.i) { b.setAttribute('aria-current', 'step'); const box = this.nav; box.scrollLeft = Math.max(0, li.offsetLeft - box.offsetLeft - 60); } else b.removeAttribute('aria-current'); });
    this.text.textContent = step.say; this.backB.disabled = this.i === 0;
    this.pauseB.textContent = this.busy ? 'Pause' : 'Go on'; this.nextB.textContent = this.last ? 'Play along' : 'Next'; this.nextB.classList.toggle('walk-go', this.last);
    if (state !== 'play') this.show(state === 'paused' ? 'Paused' : null);
  }
  show(word, kind = '') { if (this.shown === word + kind) return; this.shown = word + kind; this.turn.textContent = word ?? ''; this.turn.dataset.turn = kind; this.turn.hidden = !word; }
  /** Called every frame, because the turn changes when you hear it and not when it is scheduled. */
  tick() {
    const extra = this.text.scrollHeight - this.text.clientHeight; // a long text on a small screen moves up as it is read
    if (extra > 4 && this.state === 'say' && !this.scrolled && !calm()) this.text.scrollTop = extra * Math.min(1, Math.max(0, (performance.now() - this.began) / (this.step.say.split(' ').length * 330) - 0.3) / 0.5);
    if (this.state !== 'play' || !this.player.playing) return;
    const { counting, lap } = this.player.position(); const turn = this.step.turns[Math.min(lap, this.step.turns.length - 1)];
    if (counting > 0) this.show(String(this.player.score.beats - Math.ceil(counting) + 1), 'count'); else this.show(TURN[turn], turn);
  }

  /** Must be reached straight from a tap the first time, or some browsers will not speak. */
  async go(i, { mute = false } = {}) {
    if (i < 0 || i >= this.steps.length) return;
    const me = ++this.run; const { app, player } = this;
    this.state = 'idle'; player.stop(); this.i = i; const { step } = this;
    player.setLoop(step.from, step.to); player.rest = player.loop[0]; player.setBpm(step.bpm * this.pace);
    this.state = 'say'; this.began = performance.now(); this.scrolled = false; this.text.scrollTop = 0; this.draw();
    if (!mute) await app.voice.tell(step.say, { quiet: !this.talk });
    if (me !== this.run) return;
    if (step.turns.length === 0) return this.close('play');
    Object.assign(player.mix, { band: Boolean(step.band && this.app.wantsBand), click: step.turns[0] !== 'hear', countIn: true }); this.give(step.turns[0]);
    this.state = 'play'; const ended = new Promise((ok) => { this.ended = ok; }); this.draw();
    player.play({ laps: step.turns.length, tail: step.turns[0] === 'hear' ? 1 : 0.35 });
    await ended; if (me !== this.run) return;
    this.state = 'say'; await new Promise((ok) => setTimeout(ok, 450));
    if (me === this.run) this.go(this.i + 1);
  }
  give(turn) { this.player.mix.thumb = this.player.mix.finger = turn !== 'you'; }
  heard(e) {
    if (this.state !== 'play') return;
    if (e.type === 'lap' && this.step.turns[e.lap]) this.give(this.step.turns[e.lap]);
    if (e.type === 'stop') { if (e.ended) this.ended(); else this.pause(); }
    if (e.type === 'blocked') this.pause();
  }
  pause() { if (!this.busy) return; this.where = this.state; this.run++; this.state = 'paused'; this.app.voice.hush(); this.player.stop(); this.draw(); }
  /** Going on picks up at the playing if the talking was over. */
  resume() { if (!this.busy) this.go(this.i, { mute: this.where === 'play' }); }
  toggle() { if (this.busy) this.pause(); else this.resume(); }
  next() { if (this.last) this.close('play'); else this.go(this.i + 1); }

  /** Commands while the panel is up. undefined means the practice screen should deal with it. */
  command(c) {
    const speed = (bpm) => { this.player.setBpm(bpm); this.pace = this.player.bpm / this.step.bpm; return `${this.player.bpm}`; };
    switch (c.type) {
      case 'play': if (!this.busy) this.resume(); return true;
      case 'stop': this.pause(); return true;
      case 'next': this.next(); return true;
      case 'back': if (this.i > 0) this.go(this.i - 1); else this.close('done'); return true;
      case 'restart': this.go(this.i); return true;
      case 'nudge': return speed(this.player.bpm + c.by);
      case 'tempo': return speed(c.bpm);
      case 'zoom': case 'layout': case 'hands': return undefined;
      case 'watch': return true;
      case 'help': case 'coach': case 'ask': case 'chord': case 'micOff': this.pause(); return undefined;
      default: this.close('done'); return undefined;
    }
  }
  close(reason) { this.run++; this.state = 'idle'; this.off(); this.player.stop(); if (reason !== 'play') this.app.voice.hush(); this.el.remove(); this.onclose(reason); }
}
