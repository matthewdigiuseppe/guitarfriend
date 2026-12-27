// The start screen is a neck. Today's blocks are its block inlays, and the blade switch above it picks the course.
import { h, fill } from '../ui/dom.js';
import { blade } from '../ui/controls.js';
import { planSession, sessionMinutes, isLearned } from '../coach/plan.js';
import { SONGS } from '../content/songs.js';
import { songRef } from '../content/find.js';
import { HINTS } from '../voice/commands.js';
import { coursesFor } from '../content/lessons.js';

export function todayView(app) {
  const { inst } = app; const courses = coursesFor(inst);
  const top = h('div', { class: 'marquee' }); const neck = h('div', { class: 'longneck' }); const path = h('section', { class: 'guard path', id: 'course' });
  const sw = courses.length > 1 && blade({ label: 'Course', options: courses.map((c) => [c.id, c.short]), value: app.course.id, onchange: (id) => app.setCourse(id) });

  function redraw() {
    const { course } = app; const { lessons } = course; const progress = app.store.data.progress[inst];
    const session = app.session();
    const blocks = session.blocks; const done = session.index;
    const minutes = sessionMinutes(blocks);
    const fresh = done === 0; const finished = done >= blocks.length;
    const learned = lessons.filter((l) => isLearned(progress[l.id], l)).length;
    const next = blocks[done];
    sw?.set?.(course.id);
    fill(top,
      h('h1', {}, finished ? 'That’s today done.' : fresh ? (inst === 'bass' ? `${minutes} minutes on the low end` : `${minutes} minutes of ${course.act}`) : 'Pick up where you were'),
      h('p', {}, finished ? 'Come back tomorrow. The gap between sessions is where it sinks in.' : inst === 'bass' ? 'Short turns. Play the new thing twice, with something else in between.' : 'Short blocks. The new skill comes round twice, with something else between, because picking it up again after a gap seems to help.'),
      h('div', { class: 'row' },
        h('button', { class: 'big', type: 'button', id: 'start-session', onclick: () => (finished ? app.newSession() : app.startSession()) }, finished ? 'Plan another round' : fresh ? 'Start practice' : `Carry on: ${next.title}`),
        !fresh && !finished && h('button', { class: 'quiet', type: 'button', onclick: () => app.newSession() }, 'Start over')));
    fill(neck, h('ol', { class: 'frets', style: { '--count': blocks.length } }, blocks.map((b, i) => h('li', { class: i < done ? 'played' : i === done ? 'now' : '', style: { '--n': i } },
      h('button', { type: 'button', onclick: () => app.openBlock(i) },
        h('span', { class: 'slot' }, h('strong', {}, b.title), h('span', {}, b.label), h('span', { class: 'mins' }, i < done ? 'Done' : `${b.minutes} min`)))))));
    fill(path,
      h('div', {}, h('h2', {}, `The ${course.name.toLowerCase()} course`),
        course.about && h('p', {}, course.about),
        h('p', {}, learned ? `${learned} of ${lessons.length} at full speed. ` : `${lessons.length} lessons. `, 'Three clean runs in a row raise the tempo. Nothing else does.')),
      h('ol', { class: 'lessons' }, lessons.map((l) => {
        const p = progress[l.id]; const share = p ? Math.max(0.04, Math.min(1, (p.bpm - l.bpm) / (l.goal - l.bpm))) : 0;
        return h('li', {}, h('button', { type: 'button', onclick: () => app.open(l.id) }, h('span', { class: 'lt' }, l.title), h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: { width: `${share * 100}%` } })), h('span', { class: 'lb' }, p ? (isLearned(p, l) ? 'Full speed' : `${p.bpm} of ${l.goal}`) : `from ${l.bpm}`)));
      })));
  }
  redraw();
  return {
    el: h('div', { class: 'today' }, top, sw && h('div', { class: 'plate selector' }, sw.el), neck, path), redraw,
    get hints() { return inst === 'bass' ? HINTS.todayBass : HINTS.today.filter((t) => t !== app.course.say); },
    context: () => { const s = app.session(); return { screen: 'today', instrument: inst, todays_blocks: s.blocks.map((b) => b.title), blocks_done: s.index }; },
  };
}

export function planFor(app) {
  const { course, inst } = app;
  const songs = SONGS.filter((s) => inst === 'bass' || s.ways.includes(course.way)).map((s) => ({ id: songRef(s, course).replace(/^s-/, ''), title: s.title, level: s.level }));
  const others = coursesFor(inst).filter((c) => c !== course).flatMap((c) => c.lessons);
  return planSession({ course: course.lessons, others, progress: app.store.data.progress[inst], songs, now: Date.now(), minutes: inst === 'bass' ? 2 : 3 });
}
