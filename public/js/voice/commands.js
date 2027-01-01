// The voice grammar. Text in, one command out, or null. The same grammar runs typed commands,
// and it is the only way the AI coach can act on the app, so nothing can happen that you could not say yourself.
import { KEYS, SCALES, parseChord, pitchClass } from '../music/theory.js';

const ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/** "one hundred and four" -> 104, "eighty five" -> 85, "one twenty" -> 120. Leaves other words alone. */
export function wordsToNumbers(text) {
  const out = [];
  const toks = text.split(' ');
  for (let i = 0; i < toks.length; i++) {
    let w = toks[i]; let val = null;
    if (w in ONES) val = ONES[w];
    else if (w in TENS) { val = TENS[w]; if (toks[i + 1] in ONES && ONES[toks[i + 1]] > 0 && ONES[toks[i + 1]] < 10) val += ONES[toks[++i]]; }
    else if (/^\d+$/.test(w)) val = Number(w);
    if (val !== null && toks[i + 1] === 'hundred') {
      val *= 100; i++;
      if (toks[i + 1] === 'and') i++;
      if (toks[i + 1] in TENS) { val += TENS[toks[++i]]; if (toks[i + 1] in ONES && ONES[toks[i + 1]] < 10) val += ONES[toks[++i]]; }
      else if (toks[i + 1] in ONES) val += ONES[toks[++i]];
    } else if (val === 1 && toks[i + 1] in TENS) {
      val = 100 + TENS[toks[++i]];
      if (toks[i + 1] in ONES && ONES[toks[i + 1]] < 10) val += ONES[toks[++i]];
    }
    out.push(val === null ? w : String(val));
  }
  return out.join(' ');
}

// What recognisers write when someone says a note name.
const LETTER_SOUNDS = { ay: 'a', eh: 'a', hey: 'a', be: 'b', bee: 'b', see: 'c', sea: 'c', dee: 'd', the: null, he: 'e', ef: 'f', eff: 'f', gee: 'g', jee: 'g', ji: 'g' };

function readRoot(toks, i, loose) {
  let t = toks[i];
  if (!t) return null;
  if (loose && LETTER_SOUNDS[t]) t = LETTER_SOUNDS[t];
  const m = /^([a-g])([#b♯♭]?)(.*)$/.exec(t);
  if (!m || (m[3] && !/^(m|m7|7|maj7|6|9|add9|sus[24]|dim7?|aug|5)?$/.test(m[3]))) return null;
  let acc = m[2].replace('♯', '#').replace('♭', 'b');
  let next = i + 1;
  if (!acc && !m[3] && (toks[next] === 'sharp' || toks[next] === 'flat')) acc = toks[next++] === 'sharp' ? '#' : 'b';
  return { root: m[1].toUpperCase() + acc, tail: m[3], next };
}

const QUALITIES = [
  ['half diminished', 'm7b5'], ['major seven', 'maj7'], ['major 7', 'maj7'], ['minor seven', 'm7'], ['minor 7', 'm7'], ['minor 6', 'm6'],
  ['diminished 7', 'dim7'], ['diminished', 'dim'], ['augmented', 'aug'], ['add 9', 'add9'], ['suspended 4', 'sus4'], ['suspended 2', 'sus2'], ['suspended', 'sus4'],
  ['sus 4', 'sus4'], ['sus 2', 'sus2'], ['dominant 7', '7'], ['major', ''], ['minor', 'm'], ['7th', '7'], ['7', '7'], ['6', '6'], ['9', '9'], ['5', '5'],
];

/** "g seven", "a minor", "f sharp minor seven", "C#m7" -> chord name */
export function spokenChord(text, loose = true) {
  const toks = text.trim().split(/\s+/);
  const r = readRoot(toks, 0, loose);
  if (!r) return null;
  let rest = toks.slice(r.next).join(' ').replace(/\b(chord|please|shape)\b/g, '').trim();
  let q = r.tail;
  if (!q && rest) {
    const hit = QUALITIES.find(([w]) => rest === w);
    if (!hit) return null;
    q = hit[1];
  }
  return parseChord(r.root + q)?.name ?? null;
}

const SCALE_WORDS = Object.keys(SCALES).sort((a, b) => b.length - a.length);
function spokenScale(text) {
  const toks = text.trim().split(/\s+/);
  const r = readRoot(toks, 0, true);
  if (!r) return null;
  const rest = toks.slice(r.next).join(' ').replace(/\bscale\b/g, '').replace('pentatonic major', 'major pentatonic').replace('pentatonic minor', 'minor pentatonic').replace('natural minor', 'minor').trim();
  const scale = rest === '' ? 'major' : rest === 'pentatonic' ? 'major pentatonic' : SCALE_WORDS.find((s) => rest === s);
  return scale ? { root: simplify(r.root), scale } : null;
}
const simplify = (root) => (KEYS.includes(root) ? root : KEYS.find((k) => pitchClass(k) === pitchClass(root)) ?? root);

const clean = (t) => t.toLowerCase().replace(/[’']/g, '').replace(/[.,!?;:]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
const FILLER = /^(ok|okay|um|uh|now|please|can you|could you|lets|let us|hey friend|hey|and)\s+/;

const BEATS = { boombap: 'boombap', hiphop: 'boombap', breakbeat: 'breaks', breaks: 'breaks', funk: 'breaks', blockparty: 'party', disco: 'party', oldschool: 'party', gfunk: 'gfunk', westcoast: 'gfunk', trap: 'trap', electro: 'electro', robot: 'electro', lazy: 'lazy', laidback: 'lazy', country: 'plain', plain: 'plain', normal: 'plain' };
const VIEWS = {
  today: /^(today|home|go home|my session|start screen)$/,
  songs: /^(songs?|open songs|song list|my songs|tunes)$/,
  neck: /^(scales?|open scales|the neck|neck|fretboard)$/,
  theory: /^(theory|music theory|nashville numbers?|open theory|numbers)$/,
  tune: /^(tuner|tune|tune up|tuning|open (the )?tuner|lets tune)$/,
};

/** ctx is optional; commands that need it say so in their type and the app decides. */
export function parseCommand(raw) {
  let t = wordsToNumbers(clean(raw));
  for (let i = 0; i < 3; i++) t = t.replace(FILLER, '');
  t = t.replace(/ please$/, '').replace(/\bbase\b/g, 'bass').replace(/\btemple\b/g, 'tempo').replace(/\b(guitar friend|guitarfriend)\b/g, '').trim();
  if (!t) return null;
  let m;

  if ((m = /^(?:hey )?(?:coach|teacher|claude)\b(?: tell me)?\s*(.*)$/.exec(t))) return m[1] ? { type: 'ask', text: raw.replace(/^\W*(hey\s+)?(coach|teacher|claude)\W*/i, '') } : { type: 'coach' };

  if (/^(stop|pause|wait|hold on|hold it|whoa|quiet|enough)$/.test(t)) return { type: 'stop' };
  if (/^(play|start|go|begin|resume|continue|keep going|play it|1 2 3 4|roll)$/.test(t)) return { type: 'play' };
  if (/^(again|restart|from the top|start over|play it again|1 more time|from the beginning|top)$/.test(t)) return { type: 'restart' };

  if ((m = /^(?:show me|walk (?:me )?through|teach me|demo)(?: just| only)? (?:bars?|measures?) (\d+)(?: (?:to|through|thru|and|until|2) (?:bar )?(\d+))?$/.exec(t))) { const a = Number(m[1]); const b = Number(m[2] ?? m[1]); return a >= 1 && b >= a ? { type: 'walk', from: a, to: b } : null; }
  if (/^(show me( how| this| this 1| it)?( (it|this) (goes|works|is played))?( how)?|show me how (to play (it|this)|its (done|played))|(walk|talk|take) me through( (it|this|this 1))?|walk ?through|demo|demonstrate|demonstration|teach me( this| it)?|(how do i|how do you) play (this|it)|how does (it|this) go)$/.test(t)) return { type: 'walk' };
  if ((m = /^(?:(show|hide|no|turn on|turn off) )?(?:the )?(?:animated|moving|animation of the) hands( on| off)?$/.exec(t)) || (m = /^(show|hide) (?:me )?(?:the |your )hands()$/.exec(t))) return { type: 'watch', on: !(/^(hide|no|turn off)$/.test(m[1] ?? '') || m[2] === ' off') };

  if (/^(half speed|half tempo|half time)$/.test(t)) return { type: 'speed', percent: 50 };
  if (/^(3 quarter speed|three quarter speed)$/.test(t)) return { type: 'speed', percent: 75 };
  if (/^(full speed|normal speed|song speed|up to speed|regular speed|original speed|original tempo)$/.test(t)) return { type: 'speed', percent: 100 };
  if ((m = /^(?:speed )?(\d{2,3}) ?(?:%|percent)(?: speed)?$/.exec(t))) return Number(m[1]) >= 25 && Number(m[1]) <= 200 ? { type: 'speed', percent: Number(m[1]) } : null;
  if ((m = /^(?:set )?(?:the )?(?:tempo|speed|bpm|metronome)(?: to| at)? (\d{2,3})$/.exec(t)) || (m = /^(\d{2,3}) (?:bpm|beats per minute|beats a minute)$/.exec(t)) || (m = /^(?:play |go )?at (\d{2,3})$/.exec(t))) return Number(m[1]) >= 30 && Number(m[1]) <= 280 ? { type: 'tempo', bpm: Number(m[1]) } : null;
  if (/^(a (bit|little) |little |much |way )?(slower|slow down|slow it down|too fast|slow)( down)?$/.test(t)) return { type: 'nudge', by: /much|way/.test(t) ? -15 : -5 };
  if (/^(a (bit|little) |little |much |way )?(faster|speed up|speed it up|too slow|quicker|fast)$/.test(t)) return { type: 'nudge', by: /much|way/.test(t) ? 15 : 5 };

  if (/^(loop off|stop looping|no loop|play it all|whole song|whole thing|whole tune|whole piece|the whole (?:song|thing|tune|piece)|clear loop|play the whole (?:thing|song|tune|piece)|all of it)$/.test(t)) return { type: 'loop', from: null, to: null };
  if ((m = /^(?:loop|repeat|practice|work on)(?: just| only)?(?: bars?| measures?)? (\d+)(?:(?: (?:to|through|thru|and|until|2) )(?:bar )?(\d+))?$/.exec(t))) {
    const a = Number(m[1]); const b = Number(m[2] ?? m[1]);
    return a >= 1 && b >= a ? { type: 'loop', from: a, to: b } : null;
  }
  if ((m = /^(?:(?:open|go to|play|practice|work on|learn|loop|do) )?(?:the )?sections? (\d+)(?:(?: (?:to|through|thru|and|until) )(?:section )?(\d+))?$/.exec(t))) { const a = Number(m[1]); const b = Number(m[2] ?? m[1]); return a >= 1 && b >= a ? { type: 'section', from: a, to: b } : null; }
  if ((m = /^(?:(?:open|go to|play) )?(?:the )?(next|previous|last) section$/.exec(t))) return { type: 'section', step: m[1] === 'next' ? 1 : -1 };
  if (/^((add|join|include|put in) (the )?next (section|1)|add (a|another|1 more) section|join (it|them)( up)?|put them together)$/.test(t)) return { type: 'section', join: true };
  if (/^(loop|repeat)( this| that)?( bar| measure)?$/.test(t)) return { type: 'loopHere' };
  if (/^(loop |practice |work on )?(the )?(hard|hardest|tricky|difficult) (part|bit|spot|bar|1)$/.test(t)) return { type: 'loopHard' };

  if (/^(just |only )?(the )?thumb( only| alone)?$/.test(t) || /^(just|only) (the )?(bass( notes)?|pick)$/.test(t)) return { type: 'parts', parts: 'thumb' };
  if (/^(just |only )?(the )?(fingers|melody|treble)( only| alone)?$/.test(t) || /^(just|only) (the )?(strums?|chords|chucks?)$/.test(t) || /^(just|only) me$/.test(t)) return { type: 'parts', parts: 'fingers' };
  if (/^(both|both parts|both hands|everything|all parts|together|thumb and fingers)$/.test(t)) return { type: 'parts', parts: 'both' };
  if (/^(just |only )?(the )?band( only| alone)?$/.test(t) || /^(mute me|leave me out|play without me)$/.test(t)) return { type: 'parts', parts: 'band' };
  if ((m = /^(band|backing|drums|click|metronome|count in|ghost)( on| off)$/.exec(t))) return { type: 'toggle', what: { band: 'band', backing: 'band', drums: 'band', click: 'click', metronome: 'click', 'count in': 'countIn' }[m[1]] ?? 'click', on: m[2] === ' on' };
  if (/^(add|bring in|start) (the )?(band|drums)$/.test(t)) return { type: 'toggle', what: 'band', on: true };
  if (/^(no|lose the|kill the) (band|drums)$/.test(t)) return { type: 'toggle', what: 'band', on: false };
  if (/^(no|lose the|kill the) (click|metronome)$/.test(t)) return { type: 'toggle', what: 'click', on: false };

  if (/^(moving|scrolling|moving tab|scrolling tab|scroll|scroll the tab|move the tab)( view)?$/.test(t)) return { type: 'layout', layout: 'moving' };
  if (/^(page|page view|still|still page|sheet|stop scrolling|dont scroll)$/.test(t)) return { type: 'layout', layout: 'page' };
  if (/^(bigger|zoom in|larger|wider|make it bigger)$/.test(t)) return { type: 'zoom', by: 1 };
  if (/^(smaller|zoom out|narrower|make it smaller)$/.test(t)) return { type: 'zoom', by: -1 };
  if ((m = /^(?:show )?(left|right|both|no) (?:hand )?(?:fingers|fingering|hand|hands)$/.exec(t))) return { type: 'hands', show: m[1] === 'no' ? 'none' : m[1] };

  if (/^(next|next 1|skip|next lesson|next block|move on|next song)$/.test(t)) return { type: 'next' };
  if (/^(back|previous|go back|last 1|previous lesson)$/.test(t)) return { type: 'back' };
  if (/^(i (already )?know (this|it)( 1| lesson)?|know (this|it)( 1)?|i can (already )?play (this|it)( 1)?|already know (this|it)( 1)?|skip this lesson)$/.test(t)) return { type: 'rate', grade: 'known' };
  if (/^((thats |that was |its |this is )?(way |far |much )?(too )?easy|no problem)( for me)?$/.test(t)) return { type: 'rate', grade: 'easy' };
  if (/^(clean|got it|nailed it|that was clean|perfect|good)$/.test(t)) return { type: 'rate', grade: 'clean' };
  if (/^(shaky|almost|nearly|ok ish|so so|not quite|close)$/.test(t)) return { type: 'rate', grade: 'shaky' };
  if (/^(lost it|missed it|too hard|messed up|i messed up|lost|bad)$/.test(t)) return { type: 'rate', grade: 'lost' };

  if (/^((give me )?(something|the)? ?(harder|more challenging)( 1s?| lessons?| stuff)?|challenge me|(go )?advanced( level| mode| lessons?| course)?|(the )?hard lessons)$/.test(t)) return { type: 'level', level: 'advanced' };
  if (/^((back to )?(the )?basics?( level| lessons?| course)?|beginner( level| lessons?)?|easier lessons)$/.test(t)) return { type: 'level', level: 'basics' };
  if ((m = /^(?:open |switch to |teach me |learn |do |lets do )?(?:the )?(?:country )?(finger ?picking|finger ?style|travis picking|strumming|rhythm(?: guitar)?|flat ?picking|bluegrass(?: guitar)?|lead(?: guitar)?|soloing)(?: (?:course|lessons?))?$/.exec(t))) return { type: 'course', course: /^(finger|travis)/.test(m[1]) ? 'fingers' : /^(strum|rhythm)/.test(m[1]) ? 'strum' : /^(flat|blue)/.test(m[1]) ? 'flat' : 'lead' };
  if (/^(?:open |show me |give me |play |learn |do |lets do )?(?:the |some |a |more )?(?:scale |bass |country )?(licks?|riffs?)(?: (?:course|lessons?))?$/.test(t)) return { type: 'course', course: 'licks' };
  if ((m = /^(?:open |go to |play )?lick (\d{1,2})$/.exec(t))) return Number(m[1]) >= 1 ? { type: 'lick', n: Number(m[1]) } : null;
  if (/^((the )?bass (lessons|course)|back to (the )?bass lessons)$/.test(t)) return { type: 'course', course: 'bass' };
  if (/^((try |play |do )?(it |this )?(in )?(the |a )?(next|new|another|different) key|(change|move) (the )?key)$/.test(t)) return { type: 'nextKey' };
  if ((m = /^(?:(?:try|play|do|move|put|take) )?(?:(?:it|this|that)(?: 1| lick)? )?(?:up |down )?(?:in|into|to)(?: the key of)? ([a-g](?:[#b]| sharp| flat)?)$/.exec(t))) { const s = spokenScale(m[1]); if (s) return { type: 'key', root: s.root, move: true }; }
  if ((m = /^(?:open |go to |play )?lesson (\d{1,2})$/.exec(t))) return Number(m[1]) >= 1 ? { type: 'lesson', n: Number(m[1]) } : null;
  if (/^((paste|open|upload|add|import|load|bring)( in)? )(a |my |my own |an? own |the )?((text )?files?|tabs?|chord sheets?|songs? of my own)$|^(bring|play) my own( tab| song)?$/.test(t)) return { type: 'paste' };
  if (/^(?:open |play |show me |lets do |do |some |the )*(?:hip ?hop|rap)(?: (?:songs?|tracks?|tunes?|bass|bass ?lines?|music))?$/.test(t)) return { type: 'hiphop' };
  if ((m = /^(?:(?:play|give me|put|put on|add|switch to|use|with|try|change to) )?(?:an? |the |some )?(boom ?bap|break ?beat|breaks|funk|block party|disco|old school|g ?funk|west coast|trap|electro|robot|lazy|laid back|country|plain|normal|hip ?hop)(?: (?:beat|drums?|groove))?( on)?$/.exec(t)) && (/ (beat|drums?|groove)( on)?$/.test(t) || /^(boom ?bap|break ?beat|g ?funk|trap|electro)$/.test(t))) return { type: 'beat', beat: BEATS[m[1].replace(/ /g, '')] };
  if (/^((try |play |give me )?(the |an? )?(next|another|different|new|other) (beat|groove|drums?)|change the (beat|groove|drums?))$/.test(t)) return { type: 'beat', beat: 'next' };
  if (/^((play )?(the )?(simple|easy|basic) (part|version|bass ?line))$/.test(t)) return { type: 'way', way: 'easy' };
  if (/^((play )?(the )?(full|hard|real|grown up) (version|bass ?line)|(play )?(the )?full part)$/.test(t)) return { type: 'way', way: 'full' };
  if (/^(strum it|strum this( song)?|play the chords|strummed)$/.test(t)) return { type: 'way', way: 'strum' };
  if (/^((flat ?)?pick (it|the (melody|tune))|play the (melody|tune)|melody with a pick)$/.test(t)) return { type: 'way', way: 'pick' };
  if (/^(finger ?pick (it|this( song)?)|finger ?picked)$/.test(t)) return { type: 'way', way: 'fingers' };

  if (/^(bass|bass mode|bass guitar|switch to bass|play bass)$/.test(t)) return { type: 'instrument', inst: 'bass' };
  if (/^(guitar|guitar mode|switch to guitar|play guitar)$/.test(t)) return { type: 'instrument', inst: 'guitar' };
  if (/^(start (my )?(practice|session)|start practicing|start practising|practice|lets practice)$/.test(t)) return { type: 'session' };
  if (/^(check my timing|timing|timing check|test my timing|listen to me|how is my timing|hows my timing)$/.test(t)) return { type: 'timing' };
  if (/^(help|what can i say|commands|voice help)$/.test(t)) return { type: 'help' };
  if (/^(stop listening|mic off|microphone off|voice off)$/.test(t)) return { type: 'micOff' };
  if (/^(explain|tell me more|why|what should i do|give me a tip|tip|any tips)$/.test(t)) return { type: 'tip' };
  if (/^(easier|find (an )?easier( way| fingering)?|easier fingering|easier position|is there an easier way)$/.test(t)) return { type: 'easier' };
  for (const [view, re] of Object.entries(VIEWS)) if (re.test(t)) return { type: 'view', view };

  if ((m = /^(?:jam|jam track|backing track|backing|jam along|play a jam)(?: (?:in|in the key of))? (.+?)(?: at (\d{2,3}))?$/.exec(t))) {
    const s = spokenScale(m[1]);
    if (s) return { type: 'jam', root: s.root, scale: s.scale, bpm: m[2] ? Number(m[2]) : null };
  }
  if ((m = /^(?:show me |show |play )?(?:the )?key of (.+)$/.exec(t))) { const s = spokenScale(m[1]); if (s) return { type: 'key', root: s.root }; }
  if ((m = /^(?:show me |show |whats |what is |play |how do i play )?(?:an? |the )?(.+? (?:scale|pentatonic|blues|mixolydian|dorian|country))$/.exec(t))) {
    const s = spokenScale(m[1]) ?? (/^a /.test(m[1]) ? null : spokenScale('a ' + m[1]));
    if (s) return { type: 'scale', ...s };
  }
  if ((m = /^(show me|show|whats|what is|play|how do i play|chord|give me|finger)(?: (an|a|the))? (.+)$/.exec(t))) {
    // "show me a minor" means A minor; "show me a G" does not mean A.
    const c = spokenChord(m[3]) ?? (m[2] === 'a' || m[2] === 'an' ? spokenChord('a ' + m[3]) ?? spokenChord('a') : null);
    if (c && (m[1] !== 'play' || / /.test(m[3]) || m[3].length <= 3)) return { type: 'chord', name: c };
  }
  if (/\bchord$/.test(t) || /^[a-g]( sharp| flat)?( major| minor)?( 7)?$/.test(t)) { const c = spokenChord(t); if (c) return { type: 'chord', name: c }; }
  if ((m = /^(?:open|play|lets play|load) (.{3,})$/.exec(t))) return { type: 'open', query: m[1] };
  return null;
}

/** Things worth saying on each screen, shown next to the microphone. */
export const HINTS = {
  today: ['start practice', 'strumming', 'flatpicking', 'lead guitar', 'licks', 'fingerpicking', 'harder', 'basics', 'lesson 2', 'tuner', 'bass mode'],
  todayBass: ['start practice', 'hip hop', 'licks', 'bass lessons', 'harder', 'basics', 'tuner', 'songs', 'guitar mode'],
  practice: ['play', 'show me how', 'slower', 'half speed', 'loop bar 2', 'just the thumb', 'clean', 'the hard part'],
  songs: ['open Red River Valley', 'paste a tab', 'back'],
  neck: ['G major pentatonic', 'jam in A', 'faster', 'stop'],
  theory: ['key of D', 'show me F sharp minor'],
  tune: ['check my timing', 'today'],
};

export const HELP = [
  ['Play', ['play', 'stop', 'again']],
  ['Lessons', ['show me how', 'show me bar 2', 'moving hands', 'next', 'again']],
  ['Speed', ['slower', 'much faster', 'tempo 80', 'half speed', 'full speed']],
  ['Loop', ['loop bar 3', 'loop bars 2 to 4', 'the hard part', 'loop off']],
  ['Long pieces', ['section 3', 'next section', 'add the next section', 'sections 2 to 4', 'whole piece']],
  ['Parts', ['just the thumb', 'just the fingers', 'just the bass', 'just the strum', 'both', 'band on', 'click off']],
  ['View', ['moving', 'page', 'bigger', 'left hand fingers', 'no fingers']],
  ['After a run', ['clean', 'too easy', 'shaky', 'lost it', 'I know this one', 'next']],
  ['Courses', ['strumming', 'flatpicking', 'lead guitar', 'fingerpicking', 'lesson 3', 'harder', 'basics']],
  ['Licks', ['licks', 'lick 3', 'next key', 'play it in A']],
  ['Songs', ['open Old Joe Clark', 'paste a tab', 'strum it', 'pick the melody', 'fingerpick it']],
  ['Bass and beats', ['hip hop', 'open Night Bus', 'full part', 'simple part', 'boom bap beat', 'trap beat', 'next beat', 'country drums']],
  ['Look something up', ['show me B flat minor', 'E minor pentatonic', 'key of D', 'jam in G']],
  ['Get about', ['today', 'songs', 'scales', 'theory', 'tuner', 'bass mode', 'guitar mode']],
  ['Coach', ['coach, why does my thumb rush?', 'easier fingering', 'check my timing']],
];
