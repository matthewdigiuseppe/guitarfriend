// Turns an id into something the practice screen can play, with a band to match.
// Song ids carry the way they are played: s-red-river is fingerpicked, s-red-river--strum is strummed.
import { parseTab } from '../music/tabparse.js';
import { rhythmWords } from '../music/rhythm.js';
import { SONGS } from './songs.js';
import { TRACKS } from './hiphop.js';
import { COURSES } from './lessons.js';
import { inKey, inWords, keysOf } from './licks.js';
import { pickProgression, bassLine } from '../music/score.js';
import { STRUMS, strumProgression } from '../music/strum.js';
import { swung } from './write.js';
import { annotate } from '../music/fingering.js';
import { paceAt } from '../music/score.js';
import { stepIn } from '../coach/plan.js';
import { cutScore, ladder, readSection, sectionId, sectionsOf } from '../music/sections.js';

export const WAYS = { fingers: 'Fingerpicked', strum: 'Strummed', pick: 'Melody with a pick', easy: 'Simple part', full: 'Full part' };
const withWay = (id, way) => (way && way !== 'fingers' && way !== 'easy' ? `${id}--${way}` : id);
/** Everything in the song list for an instrument. The hip hop tracks are bass parts, so guitar does not see them. */
export const shelfFor = (inst) => (inst === 'bass' ? [...TRACKS, ...SONGS] : SONGS);
/** How hard a piece is for somebody in this course: the hip hop tracks have a part for each level. */
export const levelFor = (song, course) => (song.track && course.level === 'advanced' ? song.hard : song.level);
const split = (id) => { const m = /^(.+)--(strum|pick|full)$/.exec(id); return m ? { base: m[1], way: m[2] } : { base: id, way: 'fingers' }; };

/** The id that plays a built-in song the way a course would, or the nearest way it has. */
export const songRef = (song, course) => (song.track ? withWay('s-' + song.id, course.level === 'advanced' ? 'full' : 'easy') : withWay('s-' + song.id, course.inst === 'bass' ? null : bestWay(song.ways, course.way)));
const bestWay = (ways, want) => (ways.includes(want) ? want : want === 'fingers' && ways.includes('pick') ? 'pick' : ways[0]);

/** Who plays along. A single line needs chords under it as well as a bass; a guitar part with its own chords only needs the bass. */
export function bandFor(chords, { inst, hand = 'fingers', beats = 4, bpm, title, comp, swing = false }) {
  const o = { beats, bpm, title };
  if (inst === 'bass' && comp === null) return []; // the bass plays the chords itself
  if (inst === 'bass' && comp) { const guitar = strumProgression(chords, { pattern: comp, bpm, title }); return [swing ? swung(guitar) : guitar]; }
  if (inst === 'bass') return [pickProgression(chords.map((c) => (Array.isArray(c) ? c[0] : c)), { pattern: 'answer', ...o })];
  const bass = bassLine(chords, o);
  return hand === 'pick' || hand === 'hybrid' ? [bass, strumProgression(chords, { pattern: beats === 3 ? 'waltz' : 'boom', bpm, title })] : [bass];
}
const chordsOf = (score) => score.bars.map((b) => { const c = b.chord?.split(' ') ?? [null]; return c.length > 1 ? c : c[0]; });

/** A lick can be asked for in another key: ak1@A. It keeps the plain id, so progress belongs to the lick and not to the key. */
export function findLesson(ref, inst) {
  const [id, root] = ref.split('@');
  const course = COURSES.find((c) => c.inst === inst && c.lessons.some((l) => l.id === id));
  if (!course) return null;
  const written = course.lessons.find((l) => l.id === id); const isLick = course.unit === 'licks';
  const lesson = isLick ? inWords((root && inKey(written, root)) || written) : written; const { score } = lesson;
  const band = score.bars.every((b) => b.chord) ? bandFor(chordsOf(score), { inst, hand: score.hand, beats: score.beats, bpm: lesson.goal, title: lesson.title, comp: lesson.comp, swing: score.swing }) : [];
  return { ...lesson, built: true, band, course: course.id, ...(isLick ? { lick: true, ref, keys: keysOf(written) } : {}) };
}

export function findSong(id, inst) {
  const { base, way: asked } = split(id.replace(/^s-/, ''));
  const track = inst === 'bass' && TRACKS.find((x) => x.id === base); if (track) return trackItem(track, asked === 'full' ? 'full' : 'easy');
  const song = SONGS.find((x) => x.id === base);
  if (!song) return null;
  const way = inst === 'bass' ? null : bestWay(song.ways, asked);
  const score = inst === 'bass' ? song.bass : song[way === 'fingers' ? 'guitar' : way];
  const band = inst === 'bass' ? [song.guitar] : bandFor(song.chords, { inst, hand: score.hand, bpm: song.bpm, title: song.title });
  return { id: withWay('s-' + song.id, way), title: song.title, score, band, goal: song.bpm, bpm: Math.round(song.bpm * 0.65), note: way === 'strum' ? null : song.note, built: true, way, ways: way && waysFor('s-' + song.id, song.ways) };
}
function trackItem(t, way) {
  const grown = way === 'full'; const id = 's-' + t.id;
  return { id: withWay(id, way), title: t.title, score: grown ? t.full : t.bass, band: t.band, goal: t.bpm, bpm: Math.round(t.bpm * (grown ? 0.65 : 0.7)), key: t.key, groove: t.groove, plan: t.plan, adv: grown,
    note: grown ? t.fullNote : t.note, listen: grown ? t.fullListen : t.listen, slip: grown ? t.fullSlip : t.slip, built: true, way, ways: waysFor(id, ['easy', 'full']) };
}
const waysFor = (id, ways) => ways.map((w) => ({ way: w, name: WAYS[w], id: withWay(id, w) }));

/** A saved song turned into something the practice screen can play. */
export function customItem(song, inst, asked = null) {
  if (song.kind === 'chart') {
    const own = STRUMS[song.pattern] ? 'strum' : 'fingers'; const way = asked ?? own;
    const beats = STRUMS[song.pattern]?.beats ?? 4; const o = { title: song.title, bpm: song.bpm };
    const guitar = way === 'strum' ? strumProgression(song.chords, { pattern: own === 'strum' ? song.pattern : 'boomer', ...o }) : pickProgression(song.chords, { pattern: own === 'fingers' ? song.pattern ?? 'travis' : 'travis', beats, ...o });
    const bass = bassLine(song.chords, { beats, ...o });
    return { id: way === own ? song.id : `${song.id}--${way === 'fingers' ? 'roll' : way}`, song, title: song.title, score: inst === 'bass' ? bass : guitar, band: [inst === 'bass' ? guitar : bass], groove: song.beat, goal: song.bpm, bpm: Math.max(40, Math.round(song.bpm * 0.7)), note: song.capo ? `Capo at fret ${song.capo}.` : null, warn: 'One bar per chord, guessed from the sheet. Check it against the recording.', built: true,
      ...(inst === 'guitar' ? { way, ways: ['fingers', 'strum'].map((w) => ({ way: w, name: WAYS[w], id: w === own ? song.id : `${song.id}--${w === 'fingers' ? 'roll' : w}` })) } : {}) };
  }
  // Claude's rhythm and the spacing's can be compared: same notes, read twice.
  const spaced = song.timed && asked === 'spaced' ? parseTab(song.text, { title: song.title, bpm: song.bpm }) : null;
  const score = spaced ?? song.score; const way = spaced ? 'spaced' : 'claude';
  return { id: spaced ? `${song.id}--spaced` : song.id, ...(song.kind === 'tab' ? { song } : {}), title: song.title, score, band: song.kind === 'score' ? bandFor(chordsOf(score), { inst, hand: score.hand, beats: score.beats, bpm: song.bpm, title: song.title, swing: score.swing }) : [], groove: song.beat, goal: song.bpm, bpm: Math.max(40, Math.round(song.bpm * 0.7)), note: song.note ?? (score.capo ? `Capo at fret ${score.capo}.` : null),
    ...(song.timed ? { way, ways: [{ way: 'claude', name: 'Claude’s rhythm', id: song.id }, { way: 'spaced', name: 'Rhythm from the spacing', id: `${song.id}--spaced` }] } : {}),
    warn: song.kind !== 'tab' ? song.warn : song.timed && !spaced ? rhythmWords(song.timed) : 'The rhythm is estimated from the spacing of the tab. Trust your ear over it.' };
}
const done = new WeakMap();
const fingered = (score) => { if (!done.has(score)) done.set(score, annotate(score)); return done.get(score); };

/** A long piece of one's own, in sections: the whole of it, or sections a to b as a piece in their own right. */
function inSections(item, song, a = null, b = a) {
  const sections = sectionsOf(item.score); if (!sections) return a === null ? item : null;
  const whole = { ...item, base: item.id, sections, wholeGoal: item.goal, goals: sections.map((x) => Math.round(item.goal * paceAt(item.score, x.from * item.score.beats))) }; if (a === null) return whole;
  const first = sections[a - 1]; const last = sections[b - 1]; if (!first || !last || b < a) return null;
  const { from } = first; const { to } = last; const rate = paceAt(item.score, from * item.score.beats); const goal = Math.round(item.goal * rate); const own = a === b ? song.about?.[a - 1] : null;
  const { note, listen, slip, ways, ...rest } = whole; // what was written about the whole is not about this section
  return { ...rest, id: sectionId(item.id, a, b), span: [a, b], title: `${item.title}, ${a === b ? `section ${a}` : `sections ${a} to ${b}`}`,
    score: cutScore(fingered(item.score), from, to), band: item.band.map((x) => cutScore(x, from, to)), goal, bpm: Math.max(40, Math.round(goal * 0.6)), // fingered as a whole, so the seams fit
    ...own, ...(a < b && b === a + 1 ? { note: `The seam between ${sections[a - 1].name ?? `section ${a}`} and ${sections[b - 1].name ?? `section ${b}`}.` } : {}) };
}
/** The steps of learning a long piece, in order, with what the planner has to know about each. */
export const stepsOf = (item, find) => ladder(item).map((id) => find(id));
/** The step to open now: where the player left off, or the whole piece once every step is at full speed. */
export const upNext = (item, progress, find) => (stepIn(stepsOf(item, find), progress) ?? item).id;
export function findCustom(id, inst, songs) {
  const { base, from, to } = readSection(id);
  const m = /^(.+)--(strum|roll|spaced)$/.exec(base); const song = songs[m ? m[1] : base];
  if (!song || song.removed) return null;
  const item = customItem(song, inst, m ? (m[2] === 'roll' ? 'fingers' : m[2]) : null);
  return song.kind === 'chart' ? (from ? null : item) : inSections(item, song, from ?? null, to);
}
