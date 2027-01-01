# Guitarfriend

A hands-free practice partner for country guitar, with a bass mode.

| Course | Basics | Advanced |
|---|---|---|
| Fingerpicking | 12 lessons: Travis picking, from the thumb alone to melody on top | 10 lessons: closed chords with the left thumb, three against four, contrary motion, walking bass, cascades, harp harmonics, The Entertainer |
| Strumming | 12 lessons: four down-strokes to boom-chuck, bass runs, waltz, shuffle and the F barre | 6 lessons: Western swing comping, ninths and thirteenths, bass runs at speed, train beat, moving inner voices |
| Flatpicking | 10 lessons: alternate picking, the G run, Carter style, crosspicking, fiddle tunes | 9 lessons: five whole fiddle tunes, open strings up the neck, down-down-up crosspicking, an eight-bar break |
| Country lead | 11 lessons: pentatonic, chord tones, slides, bends, sixths, chicken picking, a solo | 8 lessons: banjo rolls, cascades, chromatic double-stops, bends with a release, enclosures, a sixteen-bar solo |
| Scale licks | 6 licks: major and minor pentatonic, country, blues, mixolydian, major | 14 licks: both thirds, three-octave runs, groups of five, string skipping, broken thirds, pedal notes, bends on three strings, legato in sixes |
| Bass | 8 lessons: roots to walking lines | 12 lessons: chromatic runs, a twelve-bar walk, Texas shuffle, octaves, ghost notes, one-finger soul lines, raking, slap, tenths, two chords to the bar, a fiddle tune, a solo |
| Bass licks | 10 licks from eight scales, easiest first, ending with a fill in bar four | 8 licks: sevenths, groups of four, broken thirds, box shapes with gaps, triplet blues, legato runs |
| Hip hop bass | 9 tracks, simple part: roots and space in the first five frets | The same 9, full part: ghost notes, octaves, slides, double-time walking, playing behind the beat |

Guitar opens on Advanced and bass on Basics. Each remembers its own level. The switch is on the Today screen, or say "basics" or "harder".

- Tab slides along fixed strings at the tempo of the tune. Change the speed by knob, button, arrow keys or voice.
- **Show me**: a spoken walkthrough of any lesson, lick, song or pasted tab. It explains the idea, plays it at full speed, then takes up to four bars one at a time and slowly (nine in a section of a long piece): it plays, you play it back, twice. Then the hard spot, then the whole thing.
- Two drawn hands that move with the music, seen from where you sit: which finger goes to which fret, and what the thumb, fingers or pick do.
- Finger positions for both hands, worked out by code. Ask for easier ones.
- Licks change key while the band plays: press Next key, or say "next key" or "play it in A". Those built on open strings stay where they are. The Neck screen lists the licks that come from the scale it shows.
- A short daily plan: one new thing, a scale lick or something due for review, the new thing again, then a tune. Lessons due in your other courses come back for review.
- Tempo that follows how you play: a clean run at a higher speed counts at that speed, "too easy" jumps ahead, and "I know this one" skips the lesson.
- Songs in more than one style: fingerpicked, strummed, or the melody with a pick.
- Hip hop tracks for bass, under Songs in bass mode, or say "hip hop": boom bap, breakbeat, block party, G-funk, trap, electro and a lazy one. Two are remixes of Red River Valley and The Entertainer. All the rest are original.
- A Drums menu on every piece, guitar or bass: country, or any of those seven beats. Each piece remembers its own.
- A short list of real records with bass lines worth learning. It opens a search on a tab site and sets the title, a rough tempo and a beat. The pasting is yours, because the notes are under copyright.
- Paste a tab or chord sheet, or open one saved as a text file, and play along. It's under Songs: press "Paste or open a tab". PDFs, pictures and Guitar Pro files can't be read. Claude can work out the rhythm that plain tab leaves out.
- Long pieces of your own come in sections: by the names in the tab, or every eight bars once it is over 16. Each section has its own speed and progress. Learn one, join it to the one before, then play the whole. Bars keep the numbers they have on the page. The daily plan gives the piece a turn each day and brings back sections you know.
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

Say "help" for the list. Some to start with: "play", "show me how", "show me bar 5", "moving hands", "slower", "half speed", "loop bars 2 to 4", "just the thumb", "clean", "too easy", "I know this one", "show me B flat minor", "jam in A", "bass mode". To change course: "strumming", "flatpicking", "lead guitar", "licks", "bass lessons". Inside a course: "lesson 6" or "lick 3". In a song: "strum it", "pick the melody". In a long piece: "section 3", "next section", "add the next section", "whole piece". For drums: "trap beat", "boom bap beat", "next beat", "country drums". On a hip hop track: "simple part", "full part". To bring your own: "paste a tab".

## Limits

- The walkthrough speaks with the voice your device or Claude provides. With no voice it shows the words and waits long enough to read them. During your turn it does not listen to you.
- The moving hands follow the tab and its finger numbers. Wrist angle and hand shape are only sketched.
- It cannot hear whether you played the right notes. You grade each run.
- The timing check needs single notes, one or two to the beat.
- On bass, the country and fiddle tunes come with a simple root-and-five part at both levels. The harder bass writing is in the lessons, the licks and the full parts of the hip hop tracks.
- Drums and keys are made by code, not recorded. Swing and late notes are in the sound only: the tab shows an even grid.
- A piece can change tempo on the way, but only in steps, so a gradual slowing down is played as two or three speeds.
- Pasted tab has no reliable rhythm. The app goes by the spacing, or asks Claude if it is connected. Both can be wrong, and you can switch between them.

## Code

`public/` is the whole app: plain JavaScript modules, no build step. `js/music`, `js/audio/{pitch,timing}`, `js/voice/commands` and `js/coach/{plan,walk}` are pure functions. `server/` serves the files and passes coach questions to Claude.

`js/music/grooves` holds the drum beats as patterns you can read and edit, and `js/content/hiphop` the tracks.

`js/music/sections` cuts a long piece into sections and puts neighbours back together. The notes at the top of `js/music/score` say what a bar, a technique and a tempo change look like.

`js/music/motion` works out where every finger is at any moment, and `js/ui/hands` draws it. `js/coach/walk` writes the script of a walkthrough from the lesson and its tab.

`js/music/tabparse` reads the frets of a pasted tab and `js/music/rhythm` lays Claude's timing over them. Claude only ever returns beats, by note number, so its answer cannot change a string or a fret.

```sh
npm test
```
