# Guitarfriend

A hands-free practice partner for country guitar, with a bass mode.

| Course | Lessons | What it covers |
|---|---|---|
| Fingerpicking | 12 | Travis picking, from the thumb alone to melody on top |
| Strumming | 12 | Four down-strokes to boom-chuck, bass runs, waltz, shuffle and the F barre |
| Flatpicking | 10 | Alternate picking, the G run, Carter style, crosspicking, fiddle tunes |
| Country lead | 11 | Pentatonic, chord tones, slides, bends, sixths, chicken picking, a solo |
| Bass | 8 | Roots to walking lines |

- Tab slides along fixed strings at the tempo of the tune. Change the speed by knob, button, arrow keys or voice.
- Finger positions for both hands, worked out by code. Ask for easier ones.
- A short daily plan: one new thing, one old thing, the new thing again, then a tune. Lessons due in your other courses come back for review.
- Songs in more than one style: fingerpicked, strummed, or the melody with a pick.
- Paste a tab or chord sheet and play along.
- Scales on the neck with a backing band, chord families, Nashville numbers.
- Tuner and timing check.
- A coach (Claude) that answers questions and writes practice pieces.

[docs/RESEARCH.md](docs/RESEARCH.md) lists what the design rests on and how strong that evidence is.

## Run it

Needs Node 20 or later.

```sh
npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start        # http://localhost:5173
```

Everything except the coach works without signing in. The coach uses your Claude Console account and is billed there.

| Variable | Default | |
|---|---|---|
| `PORT` | `5173` | |
| `HOST` | `127.0.0.1` | Anyone who can reach the address can spend your credit on the coach, so change this with care. |
| `COACH_MODEL` | set in `server/coach.js` | If Claude declines a question for safety reasons, the request falls back to another model. The default model needs 30-day data retention. |

## Voice

Chrome on a computer or Android works best. Firefox has no speech recognition. The page must be on `https` or `localhost`. Chrome sends audio to Google to recognise it. Typing the same commands always works: press the keyboard button in the bottom bar.

Say "help" for the list. Some to start with: "play", "slower", "half speed", "loop bars 2 to 4", "just the thumb", "clean", "show me B flat minor", "jam in A", "bass mode". To change course: "strumming", "flatpicking", "lead guitar". Inside a course: "lesson 6". In a song: "strum it", "pick the melody".

## Limits

- It cannot hear whether you played the right notes. You grade each run.
- The timing check needs single notes, one or two to the beat.
- Pasted tab has no reliable rhythm, so timing is estimated.

## Code

`public/` is the whole app: plain JavaScript modules, no build step. `js/music`, `js/audio/{pitch,timing}`, `js/voice/commands` and `js/coach/plan` are pure functions. `server/` serves the files and passes coach questions to Claude.

```sh
npm test
```
