// What to practise and when. Pure functions of the saved progress and the clock.
const DAY = 86400000;
const INTERVALS = [1, 2, 4, 8, 16, 32];

export const freshProgress = (lesson) => ({ bpm: lesson.bpm, streak: 0, box: 0, runs: 0, dueAt: 0, lastAt: 0, updatedAt: 0 });
export const isLearned = (p, lesson) => Boolean(p) && p.bpm >= lesson.goal;

/** Grade one run-through. Speed is only ever earned: three clean runs in a row, then six percent. */
export function grade(progress, lesson, mark, now) {
  const p = { ...(progress ?? freshProgress(lesson)), runs: (progress?.runs ?? 0) + 1, lastAt: now, updatedAt: now };
  let message;
  if (mark === 'clean') {
    p.streak += 1;
    if (p.streak >= 3) {
      const up = Math.min(lesson.goal, Math.max(p.bpm + 2, Math.round(p.bpm * 1.06)));
      p.streak = 0;
      p.box = Math.min(INTERVALS.length - 1, p.box + 1);
      message = up > p.bpm ? `Three clean in a row. Up to ${up}.` : 'Three clean at full speed. This one is yours.';
      p.bpm = up;
    } else message = p.streak === 2 ? 'Clean. One more and the tempo goes up.' : 'Clean. Do that twice more.';
  } else if (mark === 'shaky') {
    p.streak = 0;
    message = 'Stay at this speed and get it level.';
  } else {
    p.streak = 0;
    p.box = 0;
    p.bpm = Math.max(40, Math.round(p.bpm * 0.88));
    message = `Down to ${p.bpm}. Fix the spot that broke, then run it.`;
  }
  p.dueAt = now + INTERVALS[p.box] * DAY;
  return { progress: p, message };
}

/**
 * Today's five blocks. others: lessons from the player's other courses, which come back for review when they are due. The current lesson appears twice with something else in between,
 * because short, interleaved returns did better than one long block in the (few, small) studies of musicians.
 */
export function planSession({ course, others = [], progress, songs, now, minutes = 3 }) {
  const at = course.findIndex((l) => !isLearned(progress[l.id], l));
  const current = course[at === -1 ? course.length - 1 : at];
  const known = course.filter((l) => l !== current && progress[l.id]?.runs);
  const due = known.filter((l) => progress[l.id].dueAt <= now).sort((a, b) => progress[a.id].dueAt - progress[b.id].dueAt);
  const oldest = [...known].sort((a, b) => progress[a.id].lastAt - progress[b.id].lastAt);
  const warm = due[0] ?? oldest[0] ?? course[0];
  const away = others.filter((l) => progress[l.id]?.runs && progress[l.id].dueAt <= now).sort((a, b) => progress[a.id].dueAt - progress[b.id].dueAt)[0];
  const review = due.find((l) => l !== warm) ?? away ?? oldest.find((l) => l !== warm) ?? null;
  const reach = songs.filter((s) => s.level <= 1 + Math.floor(Math.max(0, at === -1 ? course.length : at) / 4));
  const song = reach.length ? reach[Math.floor(now / DAY) % reach.length] : songs[0];
  const blocks = [];
  const add = (kind, item, label) => blocks.push({ id: `${kind}-${item.id}-${blocks.length}`, kind: item.why ? 'lesson' : 'song', ref: item.id, title: item.title, label, minutes });
  const upNext = course[course.indexOf(current) + 1] ?? null;
  if (warm !== current) add('warm', warm, 'Warm up with one you know');
  add('new', current, progress[current.id]?.runs ? 'Pick up where you left off' : 'New today');
  if (review) add('review', review, review === away ? 'From your other course' : 'Not seen for a while');
  else if (upNext) add('next', upNext, 'Something different, on purpose');
  else add('song', song, 'A tune in between');
  add('new', current, 'Back to it, after the gap');
  if (warm === current && !review && upNext) add('next', upNext, 'A second look');
  if (review || upNext) add('song', song, 'Finish with a tune');
  return blocks;
}

export const sessionMinutes = (blocks) => blocks.reduce((s, b) => s + b.minutes, 0);
