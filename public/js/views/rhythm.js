// The button that hands a pasted tab to Claude for its rhythm, on the Songs page and under a saved tab.
import { h } from '../ui/dom.js';
import { coachProblem } from '../coach/coach.js';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What a song keeps once its rhythm is known. The text stays with it, so the spacing can always be read again. */
export const timedSong = ({ score, text, ...timed }) => ({ inst: score.inst, score, bpm: score.bpm, text, timed });

/** ask() gives { text, title, bpm, hint } or null; done(result) runs once with a checked rhythm. */
export function rhythmButton(app, { id, label, ask, done, say }) {
  let busy = null;
  const el = h('button', { type: 'button', id, onclick: go }, label);
  async function go() {
    if (busy) { busy.abort(); return; }
    const q = ask(); if (!q) return;
    const ac = busy = new AbortController(); el.textContent = 'Stop';
    say.textContent = 'Claude is looking at the tab. This can take a minute or two.';
    let got = null;
    try {
      got = await app.coach.readTab(q.text, q, ac.signal, (what, n, of) => {
        if (what === 'lines') say.textContent = 'The lines of this tab have come apart. Claude is putting them back in order.';
        else if (n) say.textContent = `Working out the rhythm: ${n} of ${plural(of, 'different bar')}.`;
        else say.textContent = 'Claude is working out the rhythm. This can take a minute or two.';
      });
      if (ac.signal.aborted) throw { code: 'cancelled' };
      say.textContent = '';
    } catch (e) { say.textContent = ac.signal.aborted ? 'Stopped.' : coachProblem(e); got = null; }
    busy = null; el.textContent = label;
    if (got) done(got);
  }
  return el;
}

/** Opens a song Claude has finished with, unless the player has moved on or is in the middle of a run. */
export function showWhenFree(app, el, song) {
  const open = () => { if (song.inst !== app.inst) app.setInstrument(song.inst); app.openItem(app.find(song.id)); };
  if (el.isConnected && !app.player.playing) open();
  else app.toast(`Claude has worked out the rhythm of ${song.title}.`, { action: ['Open', open] });
}
