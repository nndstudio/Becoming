# Stories that read themselves: research and design notes (2026-12-22)

For the editorial edition, one story at a time, I believe first. A design only: nothing is built until the artist
approves it.

## His brief, verbatim

- 2026-12-21: "we need to lead the visitors through the story and this means the story needs to scroll by itself,
  animated. The words need to animate while the voice reads the sentences and that's what is really missing here. each
  story headline, paragraph needs to come to life as the narrater reads it. this will make it magical and I know this
  is a lot of work but let's do this one story at a time. in phases."
- 2026-12-21: "each story should also allow for it to auto scroll without the user having to scroll through the story
  as well."

## Where the story stands today

- The narrator's lines for I believe's passages last 1,139 s (about 19 minutes). The title, his subtitle, his opening
  line, the section names and the headings have no recording: a visitor hears none of them. "Each story headline" needs
  new lines in the same voice.
- A passage is read when it crosses 40 % of the screen's height; the page never moves by itself, and the words do not
  answer the voice.
- `narration.json` holds each line's length, not its words' moments. A test on seven lines (word timestamps from a
  transcript, with the pauses measured in the recording) gives every word a start. Two or three words a line come back
  with a wrong start ("faith began": both at 1.58 s, with a pause between them) and must be set from the pauses, as
  `docs/qa/guide-voice.py` already does for the wheel's voice. Done once, offline; the site only reads the numbers.

## What others do (observed, never copied)

Read through search results, not by opening each product.

- **Lyrics that follow a song.** Word-level times, the words filling from left to right as they are sung, the other
  lines dimmed or blurred ([a write-up of the technique](https://dev.to/vimu_kale_4b5058f002ff8b1/how-apple-music-maps-audio-to-lyrics-the-engineering-behind-real-time-lyric-sync-4fin),
  [a design guide](https://blakecrosley.com/guides/design/apple-music); neither is Apple's own account). Clear to
  follow, but the words are the whole show and nothing else on the page answers them.
- **Articles that read themselves.** The spoken word is highlighted and the page slides to keep pace
  ([BeyondWords](https://beyondwords.io/blog/how-immersion-reading-can-drive-deeper-news-engagement/),
  [Audeus](https://www.audeus.com/help/enable-auto-scroll-playback)). Useful, and it looks like a tool: a marker pen
  over text.
- **What the marker does to a reader.** In a study with children, highlighting in step with the voice drew the eye to
  the word and did not improve learning ([Gerbier, Bailly and Bosse](https://hal.archives-ouvertes.fr/hal-01575227));
  an earlier one found fewer, longer fixations and fewer jumps back
  ([SLaTE 2015](https://www.isca-archive.org/slate_2015/gerbier15_slate.pdf)). So: it leads the eye. It should be soft,
  leave what was said readable, and never be the only way to read.
- **The rule on moving pages.** Anything that starts moving by itself and lasts over five seconds beside other content
  needs a way to pause it ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)); sound that starts
  by itself has its own rule (1.4.2). One Pause that holds the voice, the words and the page together answers both.

## The design: the voice paints

What those have in common: the voice moves a marker. Here the voice makes the page.

1. **Words take ink.** Waiting words are a pale trace. Each takes ink from left to right as it is spoken, amber while
   wet, his black once dry. Under it a wash spreads through the edges of his own watercolour clip, then dries away. What
   has been said stays in full ink.
2. **Headlines grow.** His headings are set large in Imbue as hairlines; each letter swells to its Black as it is said.
3. **The picture is painted by the reading.** A passage's work waits as a trace and fills in along its own arrival map
   with each word (his faces first), complete on the last one.
4. **Scripture.** The Greek or Hebrew round the engraved seal turns gold letter by letter, and his seal presses into
   the paper with the verse's last words.
5. **The page moves in the breaths.** It glides to the next part in the pause before it is read and rests while the
   voice speaks. A passage longer than the screen glides line by line.
6. **The visitor is never held.** Pause sits beside the wheel. A scroll by hand gives the page back at once, every word
   in full ink; Read on takes it up from the passage on screen. With the sound off the words still come alive, at the
   voice's pace. With reduced motion the page stays still and every word is in ink.

On phones the work stands above the words, so a passage and its picture are seen together (today the work comes below).
On computers it stays beside them.

## To weigh in the build

- Two or three hundred words a section, each a span: only the passage being read is split into words, and only it
  repaints. The washes are one canvas the size of the screen, drawn only while something is wet.
- A screen reader must get his text whole, once: the split words are hidden from it and the plain text kept.
- Search engines and the narrator's keys read the passage's text: splitting must not change it.
- The phone's screen must not sleep in nineteen minutes of listening (Screen Wake Lock where the browser has it).
- Leaving and coming back: open at the passage last heard.
- iPhone: a line's clock comes from the audio context, so words and voice cannot drift.

## I believe: built and approved (2026-12-22)

Built as designed the same day and approved after his review ("Approve I believe"). What was built and measured is in
CLAUDE.md, "A story that reads itself". It waits on the review branch: "Let's not go live on these until each story is
completed the same".

## The second story: The Breaking (built 2026-12-22 as designed here, for his review)

**The same everywhere:** the voice makes the page; it moves in the breaths; Pause and Read on beside the wheel; a hand
scroll gives the page back; a tap reads from that sentence; silent and reduced motion as in I believe. The narrator's 48
passages and the three verses exist (591 s and 31 s). The title, his subtitle, the eight section names, his eight
signatures and his line at the quiet presence do not: about 19 short lines in the same voice.

**Its own, because this story is told at night:**

1. **Words come as embers.** Waiting words are a faint trace in the dark; each glows as it is said, then cools to his
   cream, over a wash of his own watercolour in the story's crimson.
2. **The seal breaks with the voice, and is mended by it.** It stands whole until his words say otherwise; the cracks
   run and the pieces part as his line is said, further apart through II to V. At VI, "I did not have to prove that I
   was worthy of love", they close and gold runs into the cracks. The seams stay (never "restored": his words).
3. **From there the whole story turns from crimson to gold:** the glow, the washes, the numbers.
4. **His works are lit from their hearts.** The painted heart comes first and beats softly; the body gathers out of the
   dark round it with the words. Faces keep their drawing.
5. **Short lines stand alone and large:** "Standing. Walking. Getting dressed."
6. **Scripture:** the Hebrew and Greek turn gold with the voice round the mended seal, one verse after another.
7. **The end:** "I am still here. I am still creating. I am still becoming.", each growing to its full weight.

To weigh in the build: the broken seal is five layers (move them only while it breaks or closes); a wash that lights the
dark is screened, not multiplied; the crimson behind cream words must stay dark enough to read (measure it); the verses
are one recording, three passages; the heart's beat is still with reduced motion.

## All twelve (2026-12-22)

His word after this design: "just continue on to each story. I like the direction you're going." The other ten follow
it, each in its own colours; what each has of its own, and what was checked, is in CLAUDE.md, "All twelve read
themselves". Two things were not on a board and wait for his eye: the six strings of The Beginning, plucked by each
word, and the gold grid of Beyond the Interface, drawn as each section is read.

He approved all twelve on 2026-12-22 ("Yes go ahead").
