// The start screen is a neck. Today's blocks are its block inlays.
import { h } from '../ui/dom.js';
import { planSession, sessionMinutes, isLearned } from '../coach/plan.js';
import { SONGS } from '../content/songs.js';
import { HINTS } from '../voice/commands.js';
import { courseFor } from '../content/lessons.js';

export function todayView(app) {
  const { inst } = app; const course = courseFor(inst); const progress = app.store.data.progress[inst];
  const session = app.session();
  const blocks = session.blocks; const done = session.index;
  const minutes = sessionMinutes(blocks);
  const fresh = done === 0; const finished = done >= blocks.length;
  const learned = course.filter((l) => isLearned(progress[l.id], l)).length;
  const next = blocks[done];
  const el = h('div', { class: 'today' },
    h('div', { class: 'marquee' },
      h('h1', {}, finished ? 'That’s today done.' : fresh ? (inst === 'bass' ? `${minutes} minutes on the low end` : `${minutes} minutes of picking`) : 'Pick up where you were'),
      h('p', {}, finished ? 'Come back tomorrow. The gap between sessions is where it sinks in.' : inst === 'bass' ? 'Short turns. Play the new thing twice, with something else in between.' : 'Short blocks. The new skill comes round twice, with something else between, because picking it up again after a gap seems to help.'),
      h('div', { class: 'row' },
        h('button', { class: 'big', type: 'button', id: 'start-session', onclick: () => (finished ? app.newSession() : app.startSession()) }, finished ? 'Plan another round' : fresh ? 'Start practice' : `Carry on: ${next.title}`),
        !fresh && !finished && h('button', { class: 'quiet', type: 'button', onclick: () => app.newSession() }, 'Start over'))),
    h('div', { class: 'longneck' }, h('ol', { class: 'frets', style: { '--count': blocks.length } }, blocks.map((b, i) => h('li', { class: i < done ? 'played' : i === done ? 'now' : '', style: { '--n': i } },
      h('button', { type: 'button', onclick: () => app.openBlock(i) },
        h('span', { class: 'slot' }, h('strong', {}, b.title), h('span', {}, b.label), h('span', { class: 'mins' }, i < done ? 'Done' : `${b.minutes} min`))))))),
    h('section', { class: 'guard path' },
      h('div', {}, h('h2', {}, inst === 'bass' ? 'The bass course' : 'The fingerpicking course'),
        h('p', {}, learned ? `${learned} of ${course.length} at full speed. ` : '', 'Three clean runs in a row raise the tempo. Nothing else does.')),
      h('ol', { class: 'lessons' }, course.map((l) => {
        const p = progress[l.id]; const share = p ? Math.max(0.04, Math.min(1, (p.bpm - l.bpm) / (l.goal - l.bpm))) : 0;
        return h('li', {}, h('button', { type: 'button', onclick: () => app.open(l.id) }, h('span', { class: 'lt' }, l.title), h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: { width: `${share * 100}%` } })), h('span', { class: 'lb' }, p ? (isLearned(p, l) ? 'Full speed' : `${p.bpm} of ${l.goal}`) : `from ${l.bpm}`)));
      }))));
  return { el, hints: HINTS[inst === 'bass' ? 'todayBass' : 'today'], context: () => ({ screen: 'today', instrument: inst, todays_blocks: blocks.map((b) => b.title), blocks_done: done }) };
}
export const planFor = (app) => planSession({ course: courseFor(app.inst), progress: app.store.data.progress[app.inst], songs: SONGS, now: Date.now() });
