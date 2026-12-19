# The meditation room — research notes (2026-12-18)

Research before design, as the artist asked for all his sites ("be thorough … research take detail notes … without
borrowing from other sites but observing what they did and thinking how we can build it 3x better"). Nothing here is
built; the design goes to him as a mockup first.

## His brief, verbatim

- "we'll also want to add a very viral and unique meditation section of the site using some of the mellow, organic
  tracks on the website already creating a very peaceful meditative place for people just to listen, see beautiful
  visuals and just relax. That'll be next"
- "after this we'll create the meditation room which will be an extremely immersive experience with beautiful sounds,
  immersive visuals that include context such as "This is your safe space, close your eyes, let everyone and everything
  go. Be present and be at peace in this safe space". I want this section to be beyond explanation."
- 2026-12-18: "Start meditation room".

What that sets: music only from the tracks already on the site; his words on screen exactly as written; a name from his
own words ("the meditation room", "this safe space"); no invented copy about him; no generated imagery and no stock he
did not supply; nothing boxed beside words; production quality on computer and phone; reduced motion answered.

## 1. What the site already has

### The music, measured (docs: `src/content/music-map.json` for key, tempo and pulse; the rest measured for this note)

Every track in `public/audio/` (the 19 in `TRACKS`), decoded to mono 22.05 kHz. Onsets: peaks of the spectral-flux
envelope per second. Percussive share: energy of the median-filter percussive part (HPSS) over the whole. Centroid:
the median spectral centroid (brightness). Pulse: `beatStrength` from the music map (how clear the beat is, 0–1). Calm
score: the mean of the four z-scores (lower is calmer). Script: kept outside the repository (calm.py, NumPy/SciPy).

| Calm | Track (credit as the site gives it) | Length | Key | Onsets/s | Percussive | Pulse | Centroid |
|---:|---|---:|---|---:|---:|---:|---:|
| −1.30 | Our Future (Beat Free Mix) — Pig&Dan | 4:48 | A minor | 0.48 | 0.069 | 0.04 | 273 Hz |
| −1.28 | Regenerative Reset — Mettaverse | 9:36 | A minor | 0.10 | 0.166 | 0.05 | 197 Hz |
| −1.07 | Shattered Promise — Kenneth James Gibson | 4:50 | A minor | 0.33 | 0.127 | 0.10 | 299 Hz |
| −0.87 | Time We Lost — Niels Nielsen | 4:00 | A♯ minor | 0.47 | 0.185 | 0.27 | 146 Hz |
| −0.45 | through the fields — Øneheart | 1:52 | A♯ minor | 0.72 | 0.118 | 0.43 | 312 Hz |
| −0.28 | Want Me To — Niels Nielsen | 3:53 | A major | 0.85 | 0.211 | 0.39 | 282 Hz |
| +0.22 | I Tried — Niels Nielsen with CloudNone | 3:16 | G major | 1.53 | 0.299 | 0.35 | 349 Hz |
| … | the other twelve carry a clear beat (calm score −0.10 to +1.63) | | | | | | |

Findings:

- The three calmest are all **in A minor and beat-free**, so they can follow one another with no change of key:
  Regenerative Reset (by far the fewest onsets, 0.10 a second: long held sound), Shattered Promise and Our Future
  (Beat Free Mix). Together 19 minutes 14 seconds before the first repeats.
- Regenerative Reset is also the airiest of the three (only 31% of its energy below 120 Hz; Our Future 76%): the most
  open, least heavy sound to begin in. The site already opens I believe and The Breaking on it, at his word.
- His own calmest is Time We Lost (fourth), but it keeps a soft pulse (0.27) and sits a semitone away (A♯ minor), so it
  would clash in a crossfade with the A minor three. It is the navigation's song too.
- "Organic" cannot be measured cleanly; the percussive share and the onset rate are the nearest numbers, and only his
  ear can judge the rest.
- Credits stay as the site gives them: guest artists under their own names, his own as Niels Nielsen.

### The sound engine (`src/audio/engine.ts`)

- One WebAudio bus with an analyser (levels drive the works), scene music on audio elements (phones need a tap once,
  then every song is "unlocked"), crossfades, a room reverb (convolver), synthesised ambience (`ambience.ts`: desert
  wind and birds, chapel room tone, shore waves, crickets), Karplus–Strong plucks.
- `navigator.audioSession.type = 'playback'` so iPhones play through the silent switch.
- Headphone mode (remembered): sounds placed around the listener with HRTF in a room.
- The engine is bound to the director (chapters, beats). A room that opens on its own address would want a small
  engine of its own that reuses these ideas, not the whole exhibition.

### Visual language and existing pieces

- The navigation's HUD (gold `#cdb98a` lines and type on black, sacred geometry: seed and flower of life, vesica
  piscis, Metatron) — his favourite; not to be touched ("just make sure not to touch the new design and sacred geometry
  styling please, I love that").
- The visitor's own hour (`content/localtime.ts`): dawn rose, clear day, gold evening, night moonlight, read from the
  browser's clock only, nothing sent anywhere.
- Type: Bodoni Moda (statements, scripture, litanies), Chipno (his paragraphs), Space Grotesk (interface).
- The guide's voice (her approved London voice, 17 lines) and the narrator: both proven on the site; her lines are
  timed word by word (`guide-voice.json`).

## 2. Outside research (read for this note)

### Breathing

- Breathing near **six breaths a minute** (a ten-second breath) is where heart rhythm and breath tend to resonate; each
  person's own rate usually falls between 4.5 and 7 a minute
  ([resonance-frequency breathing study, 2017](https://pmc.ncbi.nlm.nih.gov/articles/5575449);
  [Sevoz-Couche & Laborde 2022](https://hal.sorbonne-universite.fr/hal-03578368/file/Sevoz-Couche%20et%20Laborde%20-%202022%20-%20Heart%20rate%20variability%20and%20slow-paced%20breathingwh.pdf)).
  Caveat: not everyone can keep to it, and told to breathe at six, people in one trial averaged about twelve
  ([PMC7917055](https://pmc.ncbi.nlm.nih.gov/articles/7917055)). So the room should lead the breath gently, never
  demand it.
- **A longer out-breath**: in a month-long randomised study, five minutes a day of exhale-led cyclic sighing improved
  mood and lowered breathing rate more than mindfulness meditation
  ([Balban et al. 2023, Cell Reports Medicine](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947);
  [Stanford Medicine](https://med.stanford.edu/news/insights/2023/02/cyclic-sighing-can-help-breathe-away-anxiety.html)).
  The authors call it preliminary.
- Design consequence: **4 seconds in, 6 seconds out** (six a minute, the out-breath longer).

### Closed eyes, light and safety

- The eyelid passes long-wavelength (red, amber) light far more readily than short (blue): measured across 27 people,
  its optical density is much higher at short wavelengths, about 2.1 on average from 450 to 650 nm
  ([J. Biomed. Opt. 2011](https://spiedigitallibrary.org/journals/journal-of-biomedical-optics/volume-16/issue-06/067011/Measuring-and-predicting-eyelid-spectral-transmittance/10.1117/1.3593151.full);
  [Lighting Research Center](https://www.lrc.rpi.edu/resources/newsroom/pdf/2011/eyelid8511.pdf)); a sleep-mask
  patent puts light of 450–550 nm at ten times or more weaker through the lid than light above 575 nm
  ([patent 9707409](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9707409)). A slow, warm, low glow
  can therefore still be sensed behind closed eyes in a dim room; a cool blue one mostly cannot.
- **Flashing**: WCAG 2.3.1 sets the limit at three flashes in any second
  ([W3C](https://www.w3.org/WAI/WCAG21/Understanding/three-flashes-or-below-threshold)). A ten-second breath of
  brightness is about thirty times slower than that limit.
- **Motion**: movement the visitor did not start can bring on dizziness and nausea for people with vestibular
  disorders ([W3C, 2.3.3](https://w3.org/WAI/WCAG21/Understanding/animation-from-interactions);
  [2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)). Under reduced motion, the room keeps its
  breath as brightness only: nothing travels, grows or drifts.
- **Trauma-sensitive practice** treats closing the eyes as a choice: for some people, closed eyes take away the sight
  of safety ([Treleaven's checklist](https://pepper-mt.oise.utoronto.ca/data/note/811704/David%20Treleaven%20Trauma-Sensitive%20Mindfulness%20Checklist.pdf);
  [Berkeley GGIE](https://ggie.berkeley.edu/making-a-practice-trauma-informed/)). His words stay exactly as written;
  the room honours the choice in its design instead: it is just as beautiful with the eyes open, and one touch shows
  the way out.

### Sound

- Nature-like sound helped stress recovery (skin conductance) more than noise in a 40-person study, though not heart
  rate variability ([Alvarsson et al. 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2872309)); later reviews caution
  it may show only that nature sound is less stressful than traffic.
- A singing-bowl session lowered reported tension, anger and fatigue in 62 adults, with no control group
  ([Goldsby et al. 2017](https://pubmed.ncbi.nlm.nih.gov/27694559/)). A bowl is a fitting signal to begin and to come
  back, not a claim of healing.
- iPhones silence WebAudio with the ring switch unless the page asks for `playback`
  ([MDN, AudioSession.type](https://developer.mozilla.org/docs/Web/API/AudioSession/type)); the site already does.
  A context can still be suspended when the page goes to the background
  ([WebKit bug 264473](https://bugs.webkit.org/show_bug.cgi?id=264473)), so the room keeps the screen awake.

### Seeing

- **Soft fascination** (Kaplan): clouds, moving water, firelight hold attention without effort, which is what rests it
  ([Kaplan 1995](https://psych.utah.edu/_resources/documents/psych4130/Kaplan_S.pdf)); its terms are criticised as vague
  ([review](https://experts.umn.edu/en/publications/a-review-of-the-limitations-of-attention-restoration-theory-and-t/)).
- **Mid-complexity fractals** (dimension about 1.3–1.5) are the most preferred and, in Taylor's studies, aided
  recovery from stress by skin conductance
  ([Taylor 2006](https://is.muni.cz/el/phil/podzim2015/DU2727/Taylor_Reduction_Stress_Using_Fractal_Art_and_Architecture_2006.pdf);
  [Smithsonian](https://www.smithsonianmag.com/innovation/fractal-patterns-nature-and-art-are-aesthetically-pleasing-and-stress-reducing-180962738/));
  mostly his own group's work. Domain-warped noise gives that kind of cloud and smoke structure.
- The screen must stay on: the Screen Wake Lock works in Safari, and in Home Screen web apps since iOS 18.4
  ([MDN](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API);
  [Safari 18.4 notes](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes.md)).

## 3. Precedents, observed (not to copy)

| Work | What it does | Why it works | Where it falls short | Three times better, in his language |
|---|---|---|---|---|
| Do Nothing for 2 Minutes (Alex Tew, 2011) | A still seascape, waves, a two-minute countdown that restarts if you touch anything ([TechCrunch](https://techcrunch.com/2011/01/21/creator-of-million-dollar-homepage-makes-do-nothing-for-2-minutes)) | One idea, one line, instantly shareable | A photo and a timer; it scolds you ("fail") for moving | A room that is alive, never scolds, and asks nothing; one address and one line that people send to someone who needs it |
| The Quiet Place (Amitay Tweeto) | Short lines pressed through with the space bar, then a thirty-second pause; a "Thoughts Room" where typed worries fade ([Medium](https://medium.com/dst-3880w-spring-2020/digital-mindfulness-the-quiet-place-66d7582a8e49); [Tucson Weekly](https://www.tucsonweekly.com/?p=63336)) | Words addressed to "you", one at a time | Borrowed film music; flat screens of text; the words carry everything | His words arrive with the breath, are spoken softly as well as shown, in a space of living light and his site's music |
| Pause (ustwo with PauseAble, 2015) | You move a coloured blob slowly with one finger; too fast, it slows you; when it fills the screen you are asked to close your eyes ([ustwo](https://ustwo.com/blog/the-story-of-pause); [TechCrunch](https://techcrunch.com/2015/10/08/pause-ustwo/)) | Slowness is the interaction ("Mindful Touch", [Cheng et al.](https://users.aalto.fi/~luceroa1/publications/2016/cheng16_PAUSE.pdf)) | An app; once the eyes close there is only sound | The light answers a slow hand, but nothing has to be touched; and the breath continues behind closed eyes as warm light and as the music's own breathing |
| DEEP (Owen Harris, Niki Smit) | VR under water, steered by breath through a belt ([Engadget](https://www.engadget.com/2016/04/28/a-virtual-reality-game-thats-good-for-you-and-scientist-approve/)) | The body is the controller | Needs a headset and a belt | No equipment: the room leads the breath with light and sound on any phone |
| Bloom / Reflection (Eno, Chilvers) | Generative music that keeps changing ([Bloom](https://en.wikipedia.org/wiki/Bloom_(software)); [Reflection](https://apps.apple.com/us/app/-/id1180524479)) | Never quite the same twice, like watching a river | Abstract; no place, no words | Generative light that never repeats, under his chosen music and his words |
| Endel | Soundscapes that follow the time of day, weather, heart rate ([Endel](https://endel.io/); [Wikipedia](https://en.wikipedia.org/wiki/Endel_(app))) | It feels made for this moment | Generic sound, no author | The room's light follows the visitor's own hour (his site already knows it, privately), and it is his |
| Frequency Breathwork (Le:mma, 2025) | WebGL strings that answer scroll, cursor and sound; "Breath doesn't rush" ([Codrops](https://tympanus.net/codrops/2025/12/29/frequency-breathwork-translating-the-invisible-rhythm-of-breath-into-digital-form/)) | Restraint: interaction only at key moments, smoothed and lagging, never mechanical | A site about breathwork, not a place to breathe; it names WebGL and live audio as heavy on small phones | One light, rendered at half resolution, slowed further in the dark; the breath clock leads, the music's low energy colours it |
| Apple Watch Breathe, Calm, Headspace | A shape that grows and shrinks with written cues | Clear | Everyone has seen it; you must keep watching | No counting, no "breathe in" text: the whole room breathes, and closing the eyes is the point |

## 4. What this means for the design (to be shown as a mockup, not built)

1. **Its own address**, the room alone (light to load, quick to share), with a door from the site's menu; the HUD and
   its sacred geometry untouched.
2. **One gesture to enter** (sound needs it). Then nothing to operate.
3. **The breath is the clock**: 4 s in, 6 s out. The light rises and settles with it; so does the music's tone (a soft
   filter opening and closing), so it can be followed with the eyes closed.
4. **His words, verbatim, one phrase per breath**, on the out-breath, shown and softly spoken; then said again near
   the end. Nothing else is written about him.
5. **Behind closed eyes**: the room dims to a warm, low ember that keeps breathing (long wavelengths pass the eyelid).
6. **The return**: a bowl, the light comes back like dawn, his last sentence again; the room stays as long as wanted.
7. **The music**: the three A minor, beat-free tracks, crossfaded, credited as on the site.
8. **Every state answered**: reduced motion (brightness only), no WebGL (the same room in CSS light), screen readers
   (the words as live text), phones (wake lock, playback session, half-resolution light).
9. **Shareable without noise**: one short address, a share card, and a quiet way to send the room to someone.

## 5. The mockup (2026-12-18), for his review

Built outside the site, as he asked (mockup first, nothing developed until he approves). Two artifacts, private to
him: the board "Meditation room mockup" (a 1 min 50 film of one session, stills on computer and phone, every state,
what was measured) and "The meditation room" (the working room; its `index.html` and `room.js` are the mockup's
source).

The session, in seconds after Enter:

- 0: one strike of a bowl tuned to A (220 Hz, five paired modes that beat slowly, like a real bowl). The door is the
  flower of life in the HUD's gold; its centre circle (0.4 of the half short side, 0.5 on phones) is Enter. It opens
  past the screen over 16 s while the music rises (Regenerative Reset, the site's gain less 2 dB).
- From 6: the breath, 4 s in and 6 s out. The light's glow swells and settles with it; the music passes a low-pass
  filter that opens from 3 kHz to 11 kHz on the in-breath; a soft band of air rises and falls with it.
- 20, 40, 60, 80: his four phrases, verbatim, one on each out-breath, held 14 to 17 s; each letter gathers out of a
  glow (opacity and text-shadow only: no animated filters, which stall phones). Her voice (the site's guide, London
  accent variant, take 5 of 5, all five word-perfect) says each phrase 0.35 s after it appears; the music steps down
  to 0.72 under her.
- 44 to 104: the light turns to the ember. 200: "let everyone and everything go." once more, faintly.
- 300: the return. The bowl at 300 and 304.2; the ember becomes dawn rising from the bottom of the screen over 22 s;
  the circle returns around his last sentence (318 to 330), the outer flower faint. From 336, Voice, Share and Leave
  stay; the room continues as long as wanted.

The light is one full-screen fragment shader: domain-warped noise for the living pigment, ridged veins, two depths of
gold motes, and the flower of life. It draws at 0.8 of the screen's pixels on computers and 0.7 on phones (device
pixel ratio capped at 1.5). Hour colours come from `content/localtime.ts`, a little deeper in the mist. Without WebGL
the same states are drawn in CSS gradients; under reduced motion time stands still and the breath is brightness only.

Measured on the finished mockup:

| What | Result |
|---|---|
| Loudness of the whole session (0 to 340 s, rendered offline) | −18.5 LUFS integrated, true peak −2.3 dBFS, range 10.3 LU (the track's own); the site plays this track at about −17 |
| Chain that sets it | master 0.78 → compressor (−16 dB, 2.2:1) → limiter (−2.5 dB, 20:1) → trim 0.83 (both compressors add make-up gain) |
| Her six spoken moments, transcribed from the finished mix | all word for word |
| The breath in the sound | spectral centroid 609 Hz at the top of the in-breath, 368 Hz at the end of the out-breath (medians of 18 breaths; higher at the top in 17) |
| The breath in loudness | per-breath swings match the raw track's own; the filter colours, it does not pump |
| The ember at the centre of the screen | RGB (43, 10, 4) at the end of an out-breath, (102, 24, 8) at the top of an in-breath: 4.8 times the light, nearly all red |
| States drawn and looked at | computer 1440 × 900, phone 390 × 844, reduced motion, no WebGL, dawn, day, evening and night; no errors |
| In the artifact viewer | the frame refuses the screen wake lock, so a phone can sleep during the preview; on the site the room asks for it |

Only his eye and ear can judge the rest: whether it is beyond explanation, her delivery, the music, the five-minute
length, whether the ember is felt with the eyes closed, and how it is on his own phone.

His answer, 2026-12-18: "Approve the meditation room". Next, the room is built into the site one change at a time,
each on a review branch for his review: first the room at its own address, exactly as the mockup.

## 6. The build (2026-12-18), for his review

The room at its own address, `/meditation/`, built from the approved mockup on the branch
`meditation-room-build-2026-12-18` (the files: CLAUDE.md, "The meditation room"). The light's shader, the timeline,
the words and the sound are the mockup's, carried over unchanged; what the board promised for the site is added:

- **The music goes on:** after Regenerative Reset, Shattered Promise (Kenneth James Gibson) and Our Future (Beat Free
  Mix) (Pig&Dan), the two other calm songs in A minor, then round again; 7 s equal-power crossfades from each song's
  sound to before its own fade, as the site's programme hands over; the credit follows the song. The build checks the
  three against the manifest (file, title, artist, gain).
- **Share** sends the room's address with his first line; **Leave** fades out and returns the visitor to where they
  were in BECOMING (its first page when the room was opened from elsewhere).
- **iPhones:** plays with the ring switch on silent (`navigator.audioSession`), keeps the screen awake (Wake Lock,
  asked again on return), holds through a call or the lock screen and carries on (Media Session play and pause, the
  song and its artist on the lock screen).
- **A shared link shows the room:** canonical address, Open Graph and Twitter tags, his words as the description, and
  a share picture made from the room itself (`docs/qa/room-share.cjs`: the door at night, his first line).

Changes from the mockup, each found in checking the build:

- His words are drawn letter by letter, which a screen reader would spell out: the letters are hidden from it and a
  live region (`#said`) says each phrase whole.
- Both fonts are loaded before Enter is offered, so his first line never waits for Bodoni.
- A song that has not begun after 12 s is fetched whole and played from memory, but only when nothing at all has
  arrived (a slow stream is left to play, not downloaded twice).
- The bowls of the return are scheduled once, apart from her voice (decoded later), so they can never strike twice.
- The light's drift towards the pointer is eased by time, not by frame, so it moves alike at 30 and 60 frames a
  second; the door's flower is only computed while it shows; in the long stillness the light draws at 30 frames a
  second (it moves too slowly for more to show), and its resolution steps down if frames keep arriving late.

Measured on the build (`vite preview`, Chromium with software WebGL):

| What | Result |
|---|---|
| `npm run build`, `npm run lint` | pass; the room is 25.0 kB of script (10.7 gzipped) and 5.1 kB of CSS |
| Stills against the mockup's, at night (computer 1440 × 900: the door, then 9, 20, 23, 116, 120, 204 and 330 s; phone 390 × 844: the door, 9, 23, 120, 204 and 330 s) | mean difference at most 0.04/255; largest 2 to 15 on a few hundred pixels at the centre, from the mockup's start-up: it took the pointer as just moved when the page opened, so its stills, drawn in the first seconds, lean a little towards it; with the pointer still, as under reduced motion, the two are identical |
| Dawn, day and evening (6, 12, 18 h) | largest difference 9, 9, 25; the rest as above |
| Reduced motion; the CSS light | identical to the mockup's (largest difference 0) |
| A visitor's run on a computer | from a chapter's address into the room; her first line at 23.5 s; a touch shows the controls and the credit; Voice off and on; at the first song's end Shattered Promise takes over and the credit follows; Leave returns to the chapter's address; no errors |
| A phone's run (390 × 844, from 340 s) | Share, Voice and Leave stay; Share copies his first line and the address where there is no share sheet ("Link copied"); Leave from a direct visit goes to the site's first page; no errors |
| The CSS light, live (`?gl=off`) | the mist and the circle move through the same moments; her first line at 23.5 s; no errors |
| Frames drawn (software WebGL, so slower than a phone's GPU) | about 16 a second at the door, 33 in the stillness (its cap of 30) |
| The session's sound, rendered offline (0 to 340 s) | −18.1 LUFS integrated, range 10.2 LU, true peak −2.3 dBFS, no clipping (the mockup −18.5: the site's copy of the song is 0.4 LU louder than the mockup's) |
| Her six spoken moments, transcribed from the built mix | all word for word |
| The site's own page | loads as before (its bundle, title and first screen); the song map it shares with the room is now a small file of its own (3.5 kB) |

Only his eye and ear can judge the rest: the room on his own iPhone (the ring switch on silent, the screen staying
awake, the lock screen), the handovers between the songs, and the room's level beside the site's music at its default
volume (the room sounds louder: by the numbers about 7 dB).

His answer, 2026-12-18: "Approve room build". The build was fast-forwarded into phase-02-living-pigments; at his
request it had already gone out in update 31 for his hand upload ("then when you're done send me the zip to upload until
I hear back from dreamhost"). Next, at his word: the door from the site's menu, its own mockup first.

## 7. The door from the site's Menu (2026-12-18 and 19)

His words: the approved board for the room promised "Its own address, becomingnn.com/meditation, with a door from the
site's menu. The HUD and its sacred geometry stay untouched." On 2026-12-18: "Start door mockup".

### 7.1 The question

Two pages: the site (React, its 3D stage, its music) and the room (plain script and one light). The door must take the
visitor from one to the other without a cut, without the site's weight following them into the room, and Back must
return them to the site as they left it, music playing.

### 7.2 Outside research (read for this note)

- **Cross-document view transitions** (Chrome 126+, Safari 18.2+: [caniuse](https://caniuse.com/cross-document-view-transitions),
  [Chrome docs](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document)) capture the old page
  as a still picture and animate it into the new page. The door is a living light: a still would stop its breath at the
  click, and what has to continue is the room's own first frame. Not used.
- **A router with a canvas that persists** (the precedents, 7.3): the canvas outlives the page change because no page
  change happens: the next page's content is fetched and swapped in. Not used: it keeps the site's whole stage, its
  textures and its music alive under the room, which is exactly what a phone cannot spare (CLAUDE.md, iOS memory).
- **Paint holding:** for a same-site navigation Chrome keeps the old page on screen until the new one has painted, or a
  timeout passes ([Chrome blog](https://developer.chrome.com/blog/paint-holding)); since Chrome 111 first paint is
  reported when it is actually presented ([changelog](https://chromium.googlesource.com/chromium/src/+/main/docs/speed/metrics_changelog/2023_03_lcp_fcp.md)).
  Firefox does not hold paint ([Bugzilla 1714769](https://bugzilla.mozilla.org/show_bug.cgi?id=1714769), WONTFIX).
  Safari's behaviour is not documented; WebKit waits for its "visually non-empty" milestone, so it should behave like
  Chrome here (reasoned, not verified).
  → The room draws its first picture as its script first runs, not a frame later: where paint is held, the door's last
  picture stays until the room's first replaces it.
  → Firefox may show the room's bare page (#050403, almost the door's own dark) between its first paint and its first
  light: in Chromium without paint holding the page painted at 296 ms, its script was compiled at 330 and its light
  drawn at 341, so about 45 ms, two or three frames. A known limitation; a first picture inlined in the room's HTML was
  considered and left out (weight on every visit for one browser's three frames).
- **The back-forward cache** ([web.dev](https://web.dev/articles/bfcache)): a page left by an ordinary link is kept,
  frozen, and restored whole on Back (`pageshow` with `persisted`). Measured in a windowed Chromium (headless Chromium
  turns the cache off): the site came back from it, its Menu closed and its sound switch as it was, but its song paused:
  Chrome pauses media elements when it sets a page aside and does not resume them. → On return the engine plays the
  song on from where it was (unless the visitor had paused the story) and the DJ set plays on.
- **Prerendering** ([Speculation Rules, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Speculation_Rules_API))
  would run the room's page, its light and its sound graph in the background every time the Menu opens. Not used.
  Instead the door fetches the room's page, script and style and her four phrases (about 200 kB) 1.2 s after the Menu
  opens, once a visit and never when the visitor saves data, so they are in the cache when the door is chosen.
- **Sound on an iPhone:** an audio element starts only from a tap in its own page (the site already unlocks its songs on
  the first tap: CLAUDE.md, "Phones start every song"). The tap on the door does not carry into the room's page, so the
  room keeps its own Enter: the way in ends on the room's door with Enter offered, as a visitor arriving by its address
  finds it.

Found in building it (measured here):

- **A Chrome layout fault:** when the door's canvas becomes fixed to the screen inside the Menu's dialog, Chrome kept
  its old place and size (500 px square at the screen's corner instead of 1440 × 900) with reduced motion: every time in
  a test of six, never with motion. Its inline style was right; only its box was stale, so the way in was drawn into a
  small box and the door seemed to vanish at the click. Fixed: the canvas's box is made anew in the same moment
  (hidden, laid out, shown again; nothing is drawn in between): full screen every time, both modes, computer and phone.
  Nothing animates the canvas in CSS; the reduced-motion dissolve is drawn in WebGL.
- **The dissolve and a slow GPU:** drawn as the light itself twice a frame, the reduced-motion dissolve gave a software
  renderer more than it could draw in time, and the browser could not leave the page until that work was done (a
  trace: the switch to the room's page waited on the GPU destroying the door's light). The room opened 2.8 s after the
  door's last picture at real pace. Now each picture is drawn once, the door as chosen and the room's door, and the two
  are mixed (one texture read per pixel); the last frame is still the room's door drawn whole. At real pace the room's
  page now starts 0.06 s after the door asks for it on a computer and 0.04 s on a phone (with motion: 0.2 s and 0.1 s).
- **The seam:** the room rounds its canvas to whole pixels (390 × 1.05 = 409.5 → 409). Going in, the door works in the
  room's own measure (half the canvas's shorter side, in its pixels) and ends on the canvas's centre, so its last
  picture is the room's first to the pixel.

### 7.3 Precedents, observed (not to copy)

| Work | What it does | Why it works | Where it falls short | Three times better, in his language |
|---|---|---|---|---|
| Building Persistent Page Transitions with WebGPU and Vanilla JavaScript (Ben Paine, Codrops, 2026-06-30: [article](https://tympanus.net/codrops/2026/06/30/building-persistent-page-transitions-with-webgpu-and-vanilla-javascript/)) | A persistent WebGPU scene, DOM tracking and a small vanilla router | One scene that never reloads, so a transition can run through the page change | The pages are fetched and swapped, not loaded; everything the scene holds stays in memory; Back is the router's | Two real pages; the hand-off is exact because both draw the same light, not because one canvas survives |
| Building a Scroll-Revealed WebGL Gallery with GSAP, Three.js, Astro and Barba.js (Codrops, 2026-02-02: [article](https://tympanus.net/codrops/2026/02/02/building-a-scroll-revealed-webgl-gallery-with-gsap-three-js-astro-and-barba-js/)) | Images revealed by a shader on scroll; a click carries one into its full-size page; Barba.js runs the navigation, WebGL planes follow the HTML images | The reveal and the move into the detail page read as one gesture | Every link is intercepted to stage a page load; a gallery's effect, not a place | The door is a link the browser follows (a new tab, a copied address, a share all work), and the gesture carries on as the room's own light |
| Building Seamless 3D Transitions with Webflow, GSAP and Three.js (Codrops, 2026-03-18: [article](https://tympanus.net/codrops/2026/03/18/building-seamless-3d-transitions-with-webflow-gsap-and-three-js/)) | The canvas sits outside the Barba container "so it never gets swapped": "a persistent 3D scene that never reloads … moving through a single space" | One space, never a jump | One page pretending to be many | The room is its own small page (its own script, not the site's stage) and still the visitor never sees the seam |

(The three articles' own pages refuse automated reading; what they do is taken from their published summaries, not
their code.)

### 7.4 The door

- **In the Menu**, in both editions: the room's own light (its shader, `src/meditation/frag.ts`, compiled with `DOOR`)
  round the flower of life (19 circles and the circle round them, its centre circle the way in), "The meditation room"
  over it as the room's door has it, and his first line beneath: "This is your safe space,". On a wide screen
  (from 1000 px and 7:5) it stands beside the chapters, its foot on the last chapter's line; on phones after the
  chapters, before the settings. The HUD is untouched; the Menu's own layout is unchanged (its height and its foot's
  place, against update 31).
- **At rest** it breathes with the room's breath (4 s in, 6 s out); a pointer resting on it holds the breath in; the
  light leans a little towards a moving pointer; its circle draws itself round as the Menu opens; it follows the
  visitor's hour (dawn rose, day sand, evening gold, night moonlight blue). While the Menu is open the room is fetched
  quietly (above).
- **Going in** (1.8 s): the Menu goes quiet, the site's music fades with the way in (`audio.leave`) and its 3D stage
  stops drawing (`Stage` `rest`); the door travels to the centre and opens to the size of the room's door, the light
  settling to the room's dark before Enter. The room's page opens on that picture: its circle already whole, its clock
  already running, Enter offered.
- **Reduced motion** (0.75 s): nothing travels: the door stays where it is and the room's door comes up over it.
- **Without WebGL:** the flower in gold hairlines over the room's mist (CSS). Going in, the door goes into the dark with
  the Menu (0.7 s) and the room's own CSS light rises out of it (0.9 s): a CSS door cannot become the room's light, so
  the two meet in the dark rather than cut from one to the other.
- **Back:** the site as it was, the Menu closed, its song (`audio.back`) or the DJ set (`dj.resume`) playing on.
- **A link:** it opens in a new tab or copies like any link; the keys reach it (19 presses of Tab from the Menu's
  opening); its name is "The meditation room" and his line.

What the room needs for it (proposed with the door, approved with it):

- Arriving through the door (`becoming.door` in the tab's session storage, read once, valid 10 s), the room's circle
  is whole from its first frame and its clock starts at that frame, so the door's picture carries on unbroken. Arriving
  by its address, the room is exactly as it was.
- Its first picture is drawn as its script first runs, before the first animation frame.
- Without WebGL, arriving through the door, its CSS light rises out of the dark (0.9 s) instead of being there at once.
- The room's shader text is unchanged (checked: identical); the door's own lines are compiled only into the door. The
  room now loads its own script (18.6 kB) and the light it shares with the door (11.5 kB): about 30 kB in two requests,
  where it loaded 25 kB and two small shared files in three.

### 7.5 Measured (the mockup, 2026-12-19)

| Check | Computer 1440 × 900 | Phone 390 × 844 @2 |
|---|---|---|
| The seam with motion: the door's last picture against the room's first (mean / largest difference, of 255) | 0.51 / 4 | 0.57 / 10 |
| The seam with reduced motion | 0.50 / 2 | 0.49 / 3 |
| For comparison, the room's own next three frames, each against the one before | 0.51–0.52 / 6–13 | 0.52–0.54 / 6–13 |
| The room's page starts after the door asks for it (real pace), motion / reduced | 0.21 s / 0.06 s | 0.12 s / 0.04 s |
| The door's canvas fills the screen at the way in (runs) | 3 of 3, both modes | 3 of 3, both modes |
| By the keys: Tabs from the Menu's opening to the door; its name | 19; "The meditation room This is your safe space," | 19; the same |
| Enter on the door opens the room, the door's note read (editorial edition) | yes, 0.20 s old | yes, 0.10 s old |
| Without WebGL: brightest pixel at rest → in the dark → the room's light (of 255) | 243 → 11 → 206 | 235 → 7 → 202 |
| Back with the story's song playing (windowed Chromium, the back-forward cache on) | restored, the Menu closed, the song playing on | |
| Back with the DJ set playing | restored, the Menu closed, the set playing on | |
| The Menu's own layout (scroll height, the foot's place) against update 31 | unchanged (995 px; the foot at 866) | |
| Errors in the console, every run | none | none |
| Type check, build, lint (107 files) | pass | |

The seam is measured on the light alone, frame by frame (each moment held still and captured), in Chromium's software
renderer; the timings at real pace in the same renderer, so a real GPU should be faster. Back was checked in Chrome
only; Safari keeps pages for Back too.

Shown to him on 2026-12-19 as a board ("The door to the meditation room — mockup") and a working look (the Menu with
the real door, then the real room). His answer: "Yes. Just tested it and it's good." He added: "We can evolve this
space with new meditation content as we go. Should research meditation websites to see what they do and we can evolve
what they've done."

### 7.6 The build (2026-12-19)

Built on review branch `meditation-door-2026-12-19` from the mockup's code, unchanged but for its comments: the site's
pages, scripts and styles (25 files) are byte for byte the mockup's build that was measured above. `npm run build` and
`npm run lint` pass. Files: `src/RoomDoor.tsx`, `src/door/light.ts`, `src/meditation/frag.ts` (the room's shader, now
shared), the door's block in `src/App.css`, the Menu in `src/App.tsx`, `src/gl/Stage.tsx` (`rest`),
`src/audio/engine.ts` (`leave`, `back`), `src/audio/dj.ts` (`resume`), `src/meditation/main.ts`, `light.ts` and
`room.css` (arriving through the door).

Checked on the upload build (built with `VITE_SITE_URL`, byte for byte the mockup's source built the same way):
computer and phone, both editions and calm motion, through the door into the room, its note read, with no errors;
Back with the story's song and with the DJ set, restored from the back-forward cache and playing on. Shown to him as a
board ("The door to the meditation room — build review"). Asked "Do you approve the door build for update 32?", he
answered: "Yes". Fast-forwarded into `phase-02-living-pigments` the same day.

Update 32, for his hand upload: 14 files, 0.6 MB, diffed against update 31, which becomingnn.com served that day
(`assets/index-BRQZ_ATa.js`): twelve new files in `assets/`, `index.html` and `meditation/index.html` changed, no
hidden files. Laid over a copy of update 31 it gives the tested build byte for byte (439 files); update 31's thirteen
old files in `assets/` stay on the server, referenced by nothing.
