// What to practise and when. Pure functions of the saved progress and the clock.
const DAY = 86400000;
const INTERVALS = [1, 2, 4, 8, 16, 32];

export const freshProgress = (lesson) => ({ bpm: lesson.bpm, streak: 0, box: 0, runs: 0, dueAt: 0, lastAt: 0, updatedAt: 0 });
/** Learned means played at full speed, not only cleared for it. Saves from before that was recorded have no `proven` and keep their credit. */
export const isLearned = (p, lesson) => Boolean(p) && p.bpm >= lesson.goal && p.proven !== false;

/**
 * Grade one run-through, played at the tempo `at`. Three clean runs in a row earn six percent. A clean run at a higher
 * tempo is taken at its word, "easy" goes halfway to full speed or a fifth faster, and "known" skips the lesson.
 */
export function grade(progress, lesson, mark, now, at = null) {
  const old = progress ?? freshProgress(lesson);
  if (mark === 'known') return { progress: { ...old, bpm: Math.max(old.bpm, lesson.goal), streak: 0, box: INTERVALS.length - 1, proven: true, dueAt: now + INTERVALS.at(-1) * DAY, lastAt: now, updatedAt: now }, message: 'Marked as known.' };
  const p = { ...old, runs: old.runs + 1, lastAt: now, updatedAt: now };
  const ran = at ?? p.bpm; const under = ran < p.bpm * 0.95; const over = ran > p.bpm;
  const raise = (to) => { const was = p.bpm; p.bpm = Math.max(was, Math.min(lesson.goal, to)); if (p.bpm > was && p.bpm >= lesson.goal) p.proven = false; };
  const longer = () => { p.box = Math.min(INTERVALS.length - 1, p.box + 1); };
  let message;
  if (mark === 'easy') {
    raise(ran); p.streak = 0; longer();
    if (Math.min(ran, p.bpm) >= lesson.goal) { p.proven = true; message = 'Easy at full speed. This one is yours.'; } else {
      raise(Math.round(Math.max(p.bpm * 1.2, p.bpm + (lesson.goal - p.bpm) / 2)));
      message = p.bpm >= lesson.goal ? `Straight to full speed, ${p.bpm}.` : `Up to ${p.bpm}.`;
    }
  } else if (mark === 'clean' && under) message = `Clean, but that was ${ran}. Your working speed is ${p.bpm}, so try it there.`;
  else if (mark === 'clean') {
    if (over && ran > lesson.goal && p.bpm >= lesson.goal) message = null; // already at full speed and beyond: count it like any other
    else if (over) { raise(ran); p.streak = 0; message = `Clean at ${ran}, so ${p.bpm} is the new working speed. Twice more.`; }
    p.streak += 1;
    if (p.streak >= 3) {
      const was = p.bpm;
      p.streak = 0; longer();
      raise(Math.max(p.bpm + 2, Math.round(p.bpm * 1.06)));
      if (p.bpm === was) p.proven = true;
      message = p.bpm > was ? `Three clean in a row. Up to ${p.bpm}.` : 'Three clean at full speed. This one is yours.';
    } else message ??= p.streak === 2 ? 'Clean. One more and the tempo goes up.' : 'Clean. Do that twice more.';
  } else if (mark === 'shaky') {
    p.streak = 0;
    message = over ? `That was ${ran}. Back to ${p.bpm}, and get it level there.` : 'Stay at this speed and get it level.';
  } else if (over) {
    p.streak = 0;
    message = `That was ${ran}, faster than you have earned yet. Back to ${p.bpm}.`;
  } else {
    p.streak = 0;
    p.box = 0;
    p.bpm = Math.max(40, Math.round(ran * 0.88));
    message = `Down to ${p.bpm}. Fix the spot that broke, then run it.`;
  }
  p.dueAt = now + INTERVALS[p.box] * DAY;
  return { progress: p, message };
}

const NEAR = 0.8;
/**
 * Where somebody is in a piece that comes in sections. Once a section goes at four fifths of full speed the next one
 * opens, so nobody waits for perfection at the door, and after the last one the rest are brought up to full speed.
 * steps: [{ id, goal }] in learning order.
 */
export function stepIn(steps, progress) {
  return steps.find((x) => (progress[x.id]?.bpm ?? 0) < x.goal * NEAR || !progress[x.id]?.runs) ?? steps.find((x) => !isLearned(progress[x.id], x)) ?? null;
}

/**
 * Today's five blocks. others: lessons from the player's other courses, which come back for review when they are due. The current lesson appears twice with something else in between,
 * because short, interleaved returns did better than one long block in the (few, small) studies of musicians.
 * piece: the section to work on of a long piece of the player's own, which takes the place of the closing tune.
 * licks: when given, the first one not yet at full speed fills the gap, unless something is due for review.
 */
export function planSession({ course, others = [], licks = [], piece = null, progress, songs, now, minutes = 3 }) {
  const at = course.findIndex((l) => !isLearned(progress[l.id], l));
  const current = course[at === -1 ? course.length - 1 : at];
  const known = course.filter((l) => l !== current && progress[l.id]?.runs);
  const due = known.filter((l) => progress[l.id].dueAt <= now).sort((a, b) => progress[a.id].dueAt - progress[b.id].dueAt);
  const oldest = [...known].sort((a, b) => progress[a.id].lastAt - progress[b.id].lastAt);
  const warm = due[0] ?? oldest[0] ?? current;
  const away = others.filter((l) => progress[l.id]?.runs && progress[l.id].dueAt <= now).sort((a, b) => progress[a.id].dueAt - progress[b.id].dueAt)[0];
  const owed = due.find((l) => l !== warm) ?? away ?? null;
  const lick = owed ? null : licks.find((l) => !isLearned(progress[l.id], l)) ?? null;
  const review = owed ?? lick ?? oldest.find((l) => l !== warm) ?? null;
  const reach = songs.filter((s) => s.level <= 1 + Math.floor(Math.max(0, at === -1 ? course.length : at) / 4));
  const song = reach.length ? reach[Math.floor(now / DAY) % reach.length] : songs[0];
  const blocks = [];
  const add = (kind, item, label) => blocks.push({ id: `${kind}-${item.id}-${blocks.length}`, kind: item.base ? 'piece' : item.why ? 'lesson' : 'song', ref: item.id, title: item.title, label, minutes });
  const upNext = course[course.indexOf(current) + 1] ?? null;
  if (warm !== current) add('warm', warm, 'Warm up with one you know');
  add('new', current, progress[current.id]?.runs ? 'Pick up where you left off' : 'New today');
  if (review) add(review === lick ? 'lick' : 'review', review, review === lick ? 'A scale lick in between' : review === away ? (review.base ? 'A section you know' : 'From your other course') : 'Not seen for a while');
  else if (upNext) add('next', upNext, 'Something different, on purpose');
  else add('song', song, 'A tune in between');
  add('new', current, 'Back to it, after the gap');
  if (warm === current && (!review || review === lick) && upNext) add('next', upNext, lick ? 'A look ahead' : 'A second look');
  if (piece) add('piece', piece, progress[piece.id]?.runs ? 'Your own piece, where you left off' : 'Your own piece, next section');
  else if (review || upNext) add('song', song, 'Finish with a tune');
  return blocks;
}

export const sessionMinutes = (blocks) => blocks.reduce((s, b) => s + b.minutes, 0);
