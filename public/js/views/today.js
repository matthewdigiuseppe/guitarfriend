// The start screen is a neck. Today's blocks are its block inlays, and the blade switch above it picks the course.
import { h, fill } from '../ui/dom.js';
import { blade } from '../ui/controls.js';
import { planSession, sessionMinutes, isLearned, stepIn } from '../coach/plan.js';
import { songRef, shelfFor, levelFor, stepsOf } from '../content/find.js';
import { HINTS } from '../voice/commands.js';
import { coursesFor, courseAt } from '../content/lessons.js';

export function todayView(app) {
  const { inst } = app; const courses = coursesFor(inst);
  const top = h('div', { class: 'marquee' }); const neck = h('div', { class: 'longneck' }); const path = h('section', { class: 'guard path', id: 'course' });
  const sw = courses.length > 1 && blade({ label: 'Course', options: courses.map((c) => [c.id, c.short]), value: app.course.id, onchange: (id) => app.setCourse(id) });
  const levels = app.course.level && [['basics', 'Basics'], ['advanced', 'Advanced']].map(([id, t]) => h('button', { type: 'button', class: 'speed', id: `level-${id}`, onclick: () => app.setLevel(id) }, t));

  function redraw() {
    const { course } = app; const { lessons } = course; const progress = app.store.data.progress[inst];
    const session = app.session();
    const blocks = session.blocks; const done = session.index;
    const minutes = sessionMinutes(blocks);
    const fresh = done === 0; const finished = done >= blocks.length;
    const learned = lessons.filter((l) => isLearned(progress[l.id], l)).length;
    const next = blocks[done];
    sw?.set?.(course.id);
    if (levels) for (const b of levels) b.setAttribute('aria-pressed', String(b.id === `level-${course.level}`));
    fill(top,
      h('h1', {}, finished ? 'That’s today done.' : fresh ? (inst === 'bass' ? `${minutes} minutes on the low end` : `${minutes} minutes of ${course.act}`) : 'Pick up where you were'),
      h('p', {}, finished ? 'Come back tomorrow. The gap between sessions is where it sinks in.' : inst === 'bass' && course.level !== 'advanced' ? 'Short turns. Play the new thing twice, with something else in between.' : 'Short blocks. The new skill comes round twice, with something else between, because picking it up again after a gap seems to help.'),
      h('div', { class: 'row' },
        h('button', { class: 'big', type: 'button', id: 'start-session', onclick: () => (finished ? app.newSession() : app.startSession()) }, finished ? 'Plan another round' : fresh ? 'Start practice' : `Carry on: ${next.title}`),
        !fresh && !finished && h('button', { class: 'quiet', type: 'button', onclick: () => app.newSession() }, 'Start over')));
    fill(neck, h('ol', { class: 'frets', style: { '--count': blocks.length } }, blocks.map((b, i) => h('li', { class: i < done ? 'played' : i === done ? 'now' : '', style: { '--n': i } },
      h('button', { type: 'button', onclick: () => app.openBlock(i) },
        h('span', { class: 'slot' }, h('strong', {}, b.title), h('span', {}, b.label), h('span', { class: 'mins' }, i < done ? 'Done' : `${b.minutes} min`)))))));
    fill(path,
      h('div', {}, h('h2', {}, course.level === 'advanced' ? `Advanced ${course.name.toLowerCase()}` : `The ${course.name.toLowerCase()} course`),
        course.about && h('p', {}, course.about),
        h('p', {}, learned ? `${learned} of ${lessons.length} at full speed. ` : `${lessons.length} ${course.unit ?? 'lessons'}. `, inst === 'bass' && course.level !== 'advanced' ? 'Three clean runs in a row raise the tempo.' : 'Three clean runs in a row raise the tempo a little, “too easy” raises it a lot, and “I know this one” skips the lesson.')),
      h('ol', { class: 'lessons' }, lessons.map((l) => {
        const p = progress[l.id]; const share = p ? Math.max(0.04, Math.min(1, (p.bpm - l.bpm) / (l.goal - l.bpm))) : 0;
        return h('li', {}, h('button', { type: 'button', onclick: () => app.open(l.id) }, h('span', { class: 'lt' }, l.title, course.unit === 'licks' && h('small', {}, `${l.key[0]} ${l.key[1]}`)), h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: { width: `${share * 100}%` } })), h('span', { class: 'lb' }, p ? (isLearned(p, l) ? 'Full speed' : `${p.bpm} of ${l.goal}`) : `from ${l.bpm}`)));
      })));
  }
  redraw();
  return {
    el: h('div', { class: 'today' }, top, sw && h('div', { class: 'plate selector' }, sw.el, levels && h('div', { class: 'plate-speeds levels', role: 'group', 'aria-label': 'Level' }, levels)), neck, path), redraw,
    get hints() { return (inst === 'bass' ? HINTS.todayBass : HINTS.today).filter((t) => t !== app.course.say && t !== (app.course.level === 'advanced' ? 'harder' : 'basics')); },
    context: () => { const s = app.session(); return { screen: 'today', instrument: inst, todays_blocks: s.blocks.map((b) => b.title), blocks_done: s.index }; },
  };
}

export function planFor(app) {
  const { course, inst } = app;
  const hard = course.level === 'advanced';
  // The planner starts everyone at song level one, so the hard songs, four and five, are handed over as one and two.
  const songs = shelfFor(inst).filter((s) => inst === 'bass' || s.ways.includes(course.way)).map((s) => ({ id: songRef(s, course).replace(/^s-/, ''), title: s.title, level: levelFor(s, course) })).filter((s) => (hard ? s.level >= 4 : s.level <= 3)).map((s) => ({ ...s, level: hard ? s.level - 3 : s.level }));
  const others = coursesFor(inst).filter((c) => c.id !== course.id).map((c) => courseAt(c, course.level));
  // A long piece of the player's own gets a turn every day: the one practised last, or else the newest.
  const progress = app.store.data.progress[inst]; const lastAt = (steps) => Math.max(0, ...steps.map((x) => progress[x.id]?.lastAt ?? 0));
  const own = (app.store.songs ?? []).filter((x) => x.kind !== 'chart' && x.inst === inst).map((x) => app.find(x.id)).filter((x) => x?.sections).map((x) => stepsOf(x, app.find)).sort((a, b) => lastAt(b) - lastAt(a));
  const at = own.findIndex((steps) => stepIn(steps, progress)); const piece = at < 0 ? null : stepIn(own[at], progress);
  return planSession({ course: course.lessons, piece, others: [...own.flat().filter((x) => x !== piece), ...others.flatMap((c) => c.lessons)], licks: others.find((c) => c.unit === 'licks')?.lessons, progress, songs, now: Date.now(), minutes: hard ? 5 : inst === 'bass' ? 2 : 3 });
}
