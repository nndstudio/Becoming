# Recording brief: the duet and your voice

Two recordings take BECOMING past what the award-winning sites do. In those
sites the visitor plays and the site answers with a synth. In this one, **Niels
answers**. Nothing here is generated or imitated: the site plays only what
you record, and until the files exist, nothing stands in for them.

Send the files the same way as the Kazukii tracks. They go in
`public/audio/duet/` and `public/audio/voice/`, with a record of each in
`src/content/recordings.ts`. The playback is already built and waiting: the
moment a file is listed there, it plays.

---

## 1. The duet: your guitar answers the visitor

**How it will work.** In Chapter II the visitor plays the six strings. The
strings are already tuned to the key of the song playing. When the visitor
stops, after a breath, **one of your recorded phrases answers**: in the same
key, started on the song's beat, and placed in the stereo field (around the
listener in headphone mode). Each phrase is chosen by the song's key and how
the visitor played: soft and slow gets a calm answer, quick and strong a
bright one. No two answers in a row are the same.

**What to record.** Short reply phrases, **2 to 6 seconds each**, in each of
the four keys the site plays now:

| Song              | Key      | Tempo (measured) | Feel of the answers                  |
|-------------------|----------|------------------|--------------------------------------|
| I Tried           | G major  | 72.5 BPM         | open, warm, unhurried                |
| haunted           | D minor  | 99 BPM           | low, dark, a little space            |
| restless          | C major  | 128 BPM          | bright, rhythmic                     |
| Drifting          | A# minor | 133 BPM          | floating, sustained                  |

For each key, about **8 to 10 phrases** (about 36 in all), in three kinds:

- **calm** (3–4): single notes, lots of air, let them ring.
- **bright** (3–4): double stops, a quick figure, a slide.
- **resolve** (2): a phrase that comes home to the key's root note. These end
  a long exchange.

When more Kazukii tracks arrive, the same set in each new key.

**How to record.**
- Your own guitar (acoustic, electric or both). Choose by what you want heard.
- **Dry**: no reverb or delay. The site adds the room itself, so the answers
  sit in the same space as the visitor's strings. A DI or a close mic is fine.
- WAV, **48 kHz, 24-bit**, mono or stereo. Peaks around −6 dBFS. No
  normalising or limiting.
- Play to the song's tempo (a click is fine), but each phrase must stand
  alone: start on the first note and let the last one ring out.
- Leave half a second of silence before and after. Trimming is done here.

**Naming.** `duet/<key>/<kind>-<nn>.wav`, for example:

```
duet/G-major/calm-01.wav
duet/D-minor/bright-03.wav
duet/A#-minor/resolve-02.wav
```

---

## 2. Your voice: the story, told by you

**How it will work.** A few chosen lines are heard in your own voice at the
moment they appear on screen, quietly over the music (which dips under the
voice). The words are still shown. The voice is an option the visitor can
turn off in the Menu, and it is off when sound is off. The words are **only
your approved text, read exactly as written**. Nothing is added or reworded.

**The lines.** Each is quoted verbatim from `src/content/chapter-02.json`
(paragraph numbers in brackets). These are suggestions. Read any of the 29
paragraphs you like, and the site will use what you send.

| File            | Where it plays                  | Line (verbatim)                                                    |
|-----------------|---------------------------------|--------------------------------------------------------------------|
| `voice/p03.wav` | The pastor's son                | "Yet somewhere within that world, I began discovering something uniquely my own." [3] |
| `voice/p04.wav` | Six years old                   | "I was six years old when I first began playing guitar." [4]       |
| `voice/p08.wav` | Six years old                   | "I simply loved playing." [8]                                      |
| `voice/p11.wav` | Somewhere by the ocean          | "And then there was the ocean." [11]                               |
| `voice/p16.wav` | The first stage                 | "I started performing concerts and earning money as a musician." [16] |
| `voice/p23.wav` | The boy within                  | "Yet the desire to create has remained." [23]                      |
| `voice/p25.wav` | The boy within                  | "I would like to think that somewhere within me, he still exists." [25] |
| `voice/p26.wav` | The boy within                  | "Still curious. / Still creating. / Still searching for something beautiful." [26] |
| `voice/p29.wav` | The end of Chapter II           | "And remembering where it all began." [29]                         |

**Optional: the whole chapter.** All 29 paragraphs read in full
(`voice/full/p01.wav` … `p29.wav`) would allow a "Listen to the story" mode,
in which the chapter plays as an audiobook over the strings.

**How to record.**
- A quiet, soft room, such as a closet full of clothes. Mic about 20–30 cm
  away, with a pop filter. No music under it.
- WAV, **48 kHz, 24-bit, mono**. Peaks around −6 dBFS. No processing.
- Close and unhurried, as if telling one person. Leave pauses where the text
  has line breaks.
- **Two or three takes** of each line in the same file, with a few seconds of
  silence between them. The best take is chosen here, and you approve it.
- One file per line, named as in the table.

---

## Rights and records

- Confirm that the recordings are yours to use on the site, as with the
  Kazukii tracks.
- Each file gets an entry in `content/recordings.ts` (what it is and when
  it was supplied), and the closing credits gain a line for it.
- Nothing from visitors is ever recorded. The notes a visitor plays stay in
  their browser (`audio/phrase.ts`).
