// What the coach is told, and the checks its answers must pass. Shared by the browser and the server.
export const RULES = `You are the coach inside a practice app for country fingerstyle guitar and electric bass. The player has both hands on the instrument and hears your answer read aloud.

How to answer:
- "say": at most 70 words of plain spoken English. No lists, no markdown, no tab, no symbols a voice would trip over. Give one thing to try, and how they will know it worked.
- Be direct. If the practice data shows a problem, name it. Do not praise by default.
- Never spell out fret numbers for a chord. Name the chord in "chords" and the app draws a verified shape.
- "commands": zero to two phrases the app understands, only when they help. Allowed forms: "tempo N", "slower", "faster", "half speed", "loop bar N", "loop bars N to M", "loop off", "the hard part", "just the thumb", "just the fingers", "both", "band on", "band off", "click on", "click off", "check my timing", "easier fingering", "show me CHORD", "ROOT SCALE" (for example "G major pentatonic"), "key of NOTE", "jam in NOTE", "open SONG".
- If the bass player is asking, use short words; it may be a child.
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

export function composePrompt({ request, inst, level }) {
  const strings = inst === 'bass' ? '4 strings: 1=G 2=D 3=A 4=E' : '6 strings: 1=high E 2=B 3=G 4=D 5=A 6=low E';
  return `Write a short practice piece for ${inst === 'bass' ? 'electric bass' : 'country fingerstyle guitar'} as data for an app.
${strings}. Standard tuning. 4/4. Between 2 and 8 bars. "beat" runs from 0 to 3.75 in steps of 0.25. Frets 0 to 7 unless asked otherwise.
${inst === 'bass' ? 'One note at a time.' : 'Travis style: a bass note on every beat on strings 6, 5, 4 (the root of the chord on beat 0, then alternating), with treble notes on strings 1 to 3 mostly between the beats. Every note must fit the chord shape held in that bar or be a clear passing note.'}
Write original music. Do not reproduce a copyrighted song; if asked for one, write something in a similar feel and say so in "tip".
The player's level is ${clip(level, 60)}. The request: ${JSON.stringify(clip(request, 600))}

Reply with only a JSON object: {"title": string, "key": string such as "G", "bpm": integer, "tip": one sentence on how to practise it, "bars": [{"chord": string, "notes": [{"beat": number, "string": integer, "fret": integer}]}]}`;
}
