// What the coach is told, and the checks its answers must pass. Shared by the browser and the server.
export const RULES = `You are the coach inside a practice app for country guitar (fingerpicking, strumming, flatpicking and lead) and electric bass. The data says which course the player is on, so keep advice to that technique. The player has both hands on the instrument and hears your answer read aloud.

How to answer:
- "say": at most 70 words of plain spoken English. No lists, no markdown, no tab, no symbols a voice would trip over. Give one thing to try, and how they will know it worked.
- Be direct. If the practice data shows a problem, name it. Do not praise by default.
- Never spell out fret numbers for a chord. Name the chord in "chords" and the app draws a verified shape.
- "commands": zero to two phrases the app understands, only when they help. Allowed forms: "tempo N", "slower", "faster", "half speed", "loop bar N", "loop bars N to M", "loop off", "the hard part", "just the thumb", "just the fingers", "just the bass", "just the strum", "both", "band on", "band off", "click on", "click off", "check my timing", "easier fingering", "show me CHORD", "ROOT SCALE" (for example "G major pentatonic"), "key of NOTE", "jam in NOTE", "open SONG", and "fingerpicking", "strumming", "flatpicking" or "lead guitar" to change course.
- If the bass player is asking, use short words; it may be a child.
- If the level says "advanced", you are talking to an experienced player. Skip fundamentals and encouragement. Talk about time, tone, voice leading, fingering choices and what breaks at tempo.
- If you are not sure, say so.`;

export const ASK_SCHEMA = {
  type: 'object',
  properties: { say: { type: 'string' }, commands: { type: 'array', items: { type: 'string' } }, chords: { type: 'array', items: { type: 'string' } } },
  required: ['say', 'commands', 'chords'],
  additionalProperties: false,
};

export const COMPOSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' }, key: { type: 'string' }, bpm: { type: 'integer' }, tip: { type: 'string' },
    bars: { type: 'array', items: {
      type: 'object',
      properties: {
        chord: { type: 'string' },
        notes: { type: 'array', items: { type: 'object', properties: { beat: { type: 'number' }, string: { type: 'integer' }, fret: { type: 'integer' } }, required: ['beat', 'string', 'fret'], additionalProperties: false } },
      },
      required: ['chord', 'notes'], additionalProperties: false,
    } },
  },
  required: ['title', 'key', 'bpm', 'tip', 'bars'],
  additionalProperties: false,
};

const clip = (s, n) => String(s ?? '').slice(0, n);

export function askPrompt({ question, context }) {
  return `${RULES}

What the app knows right now, as data:
${clip(JSON.stringify(context ?? {}), 6000)}

The player asked: ${JSON.stringify(clip(question, 1000))}

Reply with only a JSON object: {"say": string, "commands": string[], "chords": string[]}`;
}

const STYLES = {
  fingers: ['country fingerstyle guitar', 'Travis style: a bass note on every beat on strings 6, 5, 4 (the root of the chord on beat 0, then alternating), with treble notes on strings 1 to 3 mostly between the beats. Every note must fit the chord shape held in that bar or be a clear passing note.'],
  strum: ['strummed country guitar', 'Boom-chuck style: a single bass note on beats 0 and 2 (root, then fifth) and the held chord on strings 4 to 1, all at the same beat, on beats 1 and 3. Up-strokes on the half beats may hit strings 3 to 1. A bar may end in a single-note bass run to the next chord.'],
  flat: ['flatpicked bluegrass guitar', 'One note at a time, played with a pick, mostly in the first four frets with open strings, in quarter and eighth notes like a fiddle tune. Start most bars on a note of the chord.'],
  lead: ['country lead guitar', 'One note at a time, or two notes on neighbouring strings, from the major pentatonic with an occasional flat third leading to the third. Start most bars on a note of the chord. Leave rests. Frets up to 12.'],
};
export function composePrompt({ request, inst, level, style }) {
  const [what, how] = STYLES[style] ?? STYLES.fingers;
  const hard = inst === 'guitar' && /^advanced/i.test(String(level ?? ''));
  const strings = inst === 'bass' ? '4 strings: 1=G 2=D 3=A 4=E' : '6 strings: 1=high E 2=B 3=G 4=D 5=A 6=low E';
  return `Write a short practice piece for ${inst === 'bass' ? 'electric bass' : what} as data for an app.
${strings}. Standard tuning. 4/4. Between 2 and 8 bars. "beat" runs from 0 to 3.75 in steps of 0.25. Frets 0 to ${inst === 'guitar' && (hard || style === 'lead') ? 12 : 7} unless asked otherwise.
${inst === 'bass' ? 'One note at a time.' : how}${hard ? '\nThis is for an experienced player, so no exercises for beginners. Use the full tempo a working player would, syncopation, notes tied over the chord change, closed or inverted chords, and at least one change of position. Give it one idea worth practising.' : ''}
Write original music. Do not reproduce a copyrighted song; if asked for one, write something in a similar feel and say so in "tip".
The player's level is ${clip(level, 120)}. The request: ${JSON.stringify(clip(request, 600))}

Reply with only a JSON object: {"title": string, "key": string such as "G", "bpm": integer, "tip": one sentence on how to practise it, "bars": [{"chord": string, "notes": [{"beat": number, "string": integer, "fret": integer}]}]}`;
}
