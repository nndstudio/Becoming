# The entrance: research for the new intro

19 December 2026. Research only: the repository was read and nothing in it was changed (branch `editorial-review-2026-12-19`, HEAD 3e31e57).

**The brief, in his words.** "re think the intro so it matches the geomtric sacred geometry but give it a way more realistic and dynamic presence. something that will immediately capture our audience" (2026-12-17). "needs to be far more intense dynamic captivating . Not just an intro but almost a visual nirvana that can't be replicated or imagined" (2026-12-19). Today: "it has to be extremely powerful and it will be the entering of this world we've created so it needs to be beyond imagination". On the editions: "the contrast of black - exhibition and white - editorial just makes for a beautiful transition and beautiful visitor UX". So the intro is the way into both worlds.

**Constraints that apply to every section.**
- iPhones reload a page that holds too much, so GPU memory stays small: few render targets, a capped DPR and textures no larger than 2048.
- iOS plays sound only after a gesture. The opening has to work in silence and pick up the music at the first touch or click.
- Reduced motion needs a calm, still path.
- The editorial edition has to work without WebGL.
- Skip is always available.
- No more than 3 flashes a second.

**How the references were observed.**
- I read award records and case studies on awwwards.com, the Webby winners pages (some through search results) and the studios' own project pages (immersive-g.com, lusion.co, webgpu.com).
- I didn't fetch Codrops articles. Anything quoted from them comes from search results and is marked *search only*.
- thefwa.com and activetheory.net build their pages in the browser and returned no project text. FWA and CSSDA honours are quoted as the studios' own pages list them.
- I captured Lusion's home page once in a headless browser. This network refuses the host that serves its assets, so only the loader appeared.
- I didn't watch any other site live. What each opening does comes from its makers' and juries' descriptions, not from watching it on a phone.

---

## 1. The current intro, from the code

### What the visitor sees and hears (exhibition edition, motion on)

| When | What | Where |
|---|---|---|
| page load | **Curtain.** A sweep of light draws his mark around its centre, with a loading line. It stays at least 1.7 s and at most 7 s, until the stage is ready, then wipes away. | App.tsx (`marked`, `ready`), typography.css `.curtain-mark` |
| until touched | **Gate.** A black radial ground (#0d0806 → #000) in a 2.39:1 letterbox. The construction shows faintly (opacity .2) and turns. On it sit "Niels Nielsen · Becoming", the welcome, a breathing CSS string of light (`.intro-string`, a button named "Begin, with sound") and "Touch the string to begin · sound on". There is no sound, and nothing moves on until the touch. | Intro.tsx, App.css ≈5020–5770 |
| touch | A low E pluck (82.41 Hz). `audio.enable()` creates the AudioContext and silently starts every song (for iOS). The film clock starts (24 s) and his "Indie grooves" starts from 0 on its own media element. | Intro.tsx `enter`, App.tsx, hooks/useFilmTitles.ts, audio/engine.ts |
| 0.35 s | One soft flare (1.1 s) and a synthesised sub impact. | `FLASH`, `audio.impact` |
| 0.1–5.25 s | **The construction** (`Sacred`): SVG hairlines in #f2c27a drawn by stroke-dashoffset. In order: the point, a compass sweep, the Seed of Life, the vesica, the Flower of Life, the Fruit of Life with Metatron's 78 lines, the woven Seal of Solomon, a 12-point star, 360 ticks, the numerals, the dial and the golden spiral. Each stage is named as it draws (I PUNCTUM … VIII GOLDEN SPIRAL). It swells and carries a drop-shadow glow. | `Sacred`, `sealWeave` |
| 0.9–5.45 s | YOU ARE ENTERING (Space Grotesk) over BECOMING NN (Archivo Black, 9.2vw). A 1 px outline is written, glitch slices tear it, and a gold outline locks (ticks at 2.65 and 2.75, impact at 2.95). A light passes over it. Each letter stands on its own figure, after Tory's cells. | `WORDS`, `Cells`, `FIGURES` |
| 3.1 s | A riser (2.4 s). | `RISERS` |
| 5.6–12.9 s | **Montage.** 16 works cut full-bleed every 0.4–0.55 s, speeding up. Each one is pushed from 1.14 to 1.02 and vignetted, with a tick on every cut. ARTIST. (5.6), MUSICIAN. (8.15) and DESIGNER. (10.1) slam in, in Anton at 19vw with a difference blend and impacts. The geometry stays over them at .34 and turns 15° per cut. A riser at 10.6. | `SHOTS`, `.is-cut` |
| 12.9–16.1 s | Black, then two Arizona paintings (13.3 and 14.8) under "An interactive autobiography". | |
| 16.35–22 s | Black, then the colour portrait (with an impact). BECOMING slams in letter by letter (16.7, 15.5vw). The tagline arrives at 18.6 ("A life told through art, sound and faith."). The rings open wide behind. | `.is-title` |
| 22–24 s | **Portal.** The title sinks. The seal of the day draws itself at the centre over a riser (22.1). At about 23 s it opens towards the visitor (scale 7, fading). An impact at 23.95. | `PORTAL`, `SealMedal` |
| 24 s | The director auto-advances to the navigation. The music hands over to Time We Lost (`audio.playSong(NAV_MUSIC)`, Navigator.tsx:173) in a 7 s equal-power crossfade with a bass swap. The navigation then draws the same construction again (I–VIII, about 4 s). The guide's welcome comes 9.8 s after the ring opens. | Navigator.tsx, engine.ts `XF = 7` |

From first paint to the first story: the curtain (1.7–7 s), the gate, 24 s of film, the navigation's construction and the guide.

### Components, clocks and assets
- **DOM and SVG only.** Intro.tsx (492 lines) uses no WebGL. During the film the WebGL stage draws nothing (`film: () => null` in gl/Stage.tsx). `gl/scenes/Film.tsx` and `sets/Desert.ts` are kept but not staged. Because the opening is DOM, it has none of the stage's quality tiers or DPR caps.
- **Two clocks, not one.** film/film.ts runs on `performance.now()` (24 s, `FILM.titleSequence`). The song plays on its own media element from 0. Nothing ties the two together, because the clock never reads the audio's time. The cues drift by however long the media element takes to start (iOS), and no cue can be placed on a beat with certainty.
- **Sound design.** engine.ts synthesises every effect and lays it over his song:
  - impact: a sine falling from 130 to 36 Hz, plus low-passed noise
  - tick: 40 ms of high-passed noise
  - riser: band-passed noise sweeping from 300 to 6000 Hz
  - pluck
- **The song.** `INDIE_GROOVES` (public/audio/niels-indie-grooves.mp4) is his own recording, 4:38 long, which he chose for the entrance on 2026-12-10. music-map.json gives C major, 151.9 bpm, offset 0.136, beatStrength 0.446.
- **Images.** 19 works: 16 in the montage, two Arizona paintings and the portrait.
  - All are fetched with `new Image()` while the gate waits; at most three are mounted at once.
  - Decoded at their own sizes they total **about 159 MB of RGBA**. The largest are n28 (2265×2894, 26 MB on its own), n25 (17.5 MB), n29 (16.6 MB) and nirvana (15.4 MB).
  - Each is on screen for 0.4–0.55 s.
  - n13 (453×640) and the Arizona paintings (640×640) are shown full-bleed on screens far larger than they are.
- **CSS** (App.css ≈5020–5770). `.intro-sacred` is min(118vmin, 1100px), or 150vw on phones. While entering it carries an animated `filter: drop-shadow(…)` and a swell, then scales to 1.35 behind the cuts and 1.6 behind the title. On a phone, a filter on a large, scaling SVG layer is repainted every frame.
- **Reduced motion gets no opening at all.** App.tsx lines 751–760: "Reduced motion has no opening, so the navigation opens over the Awakening".
- **The editorial edition has no entrance either.** It shows film cards: Niels Nielsen, An interactive autobiography, BECOMING, the welcome, and the Arizona paintings in a 12-column grid with a box-shadow (editorial.css). Boxed pictures are now ruled out by his "no square images" direction.
- **Skip film** sits at the end of the reel's string during the film (approved 2026-12-17) and opens the navigation.

### The song under it, measured today
I measured the first 40 s of `public/audio/niels-indie-grooves.mp4`, decoded with ffmpeg and analysed with NumPy. Levels are in 0.5 s windows, and the bands are compared with the excerpt's own 95th percentile. Scripts: `/tmp/claude-0/s/697196115206/scratchpad/intro-research/scripts/song_shape.py` and `/tmp/claude-0/s/697196115206/scratchpad/intro-research/scripts/phase.py`.

| Song time | What the music does | What the opening does there now |
|---|---|---|
| 0–9.5 s | A soft opening (−35 rising to −22 dB). Mids rise from about 4 s; there is almost no low end. | The flare and impact on near silence (0.35), the construction, the lock (2.95), a riser, the montage from 5.6. |
| ≈9.5 s | **The first full section begins** (−18.5 dB, with low end from about 10 s). | Nothing marks it. The nearest cuts are at 9.2 and 9.65. |
| 9.5–20.5 s | The section builds and is fullest at 18.5–20 s. | DESIGNER., a riser at 10.6, Arizona, the portrait, BECOMING (16.7), the tagline (18.6). |
| 20.5–28 s | **A hush** (−28 to −35 dB, near silence at about 22 s). | The portal (22–24) falls in the hush by chance. At 24 s the handover to Time We Lost begins. |
| ≈28.0–28.4 s | **The drop.** Kick and bass come in hard, with more than ten times the low end of the build before it, and strong hits every 0.39 s. | Lost. It arrives 4 s into the 7 s crossfade, after the bass swap has already given the song's low end away. |

- **The beat grid is half a beat out in the drop.** The tempo holds at 151.9, but the map's phase doesn't tell beats from off-beats in this song. Onsets split between the grid's beat and its half beat, and in the drop the half beat is stronger (45% of onset weight against 20%). Locking the choreography to this song needs bars and downbeats marked by ear, not just bpm and offset; he is the musician.
- **The song's form is a ready-made dramaturgy for entering a world:** birth (0–9.5 s), rise (9.5–20.5 s), held breath (20.5–28 s), drop (28 s). The current opening uses none of it, and the handover throws away its biggest moment.

### Where it falls short of the brief
1. **No realistic presence.** It is hairlines on black, CSS keyframes and flat images over an empty canvas. There is no light that scatters, no matter, no depth and no volume. "Realistic and dynamic presence" asks for material that behaves like material.
2. **Not led by the music.** Cues sit on hand-set seconds, on a clock that ignores the audio. Generic trailer hits play over his song, and nothing is composed to its bars. The section change at 9.5 s goes unmarked and the drop is lost.
3. **Trailer grammar.** Glitch, slams, ARTIST./MUSICIAN./DESIGNER., and a 7-second montage of 16 works at 0.4–0.55 s each, cropped and pushed in. No work can actually be seen, which goes against "the artwork is sacred" and "every work alive". It reads as a sizzle reel, the opposite of "can't be replicated or imagined".
4. **Nothing lives before the touch.** The gate is a poster with a faint wheel and no sound. The world should already be alive, and the sound should join it rather than start it.
5. **Three thresholds.** The curtain (his mark), the gate (the string) and the film are three separate beginnings before the world appears. The loader is not part of the world.
6. **The construction plays twice in about 30 s:** once in the opening (0–5.25 s) and again in the navigation as it opens (about 4 s).
7. **No passage between the two worlds.** The opening leads only into the black navigation, and the white edition is a switch in the top bar. The black-to-white transition he loves isn't staged anywhere.
8. **Some visitors get no entrance at all.** Reduced motion gets nothing; the editorial edition gets cards and boxed paintings.
9. **Phones pay a lot for little.** A 150vw SVG with an animated drop-shadow filter that also scales, about 159 MB of decoded images for glimpses, and two letter systems.
10. **The way to the first story is long, and the same on every visit:** curtain, gate, 24 s, the navigation's construction, then the guide. A returning visitor gets no shorter way in.

### Already in docs/research (not repeated here; relevant to the intro)
- **research_notes/editorial-redesign.md:**
  - Igloo Inc's line "The intro animation is rendered in real-time, and flows seamlessly into the rest of the experience".
  - §4, direction 3: the home page as his mark drawn in light, BECOMING and the welcome, with the scroll opening it into the Awakening, "designed so the new intro … grows from it".
  - Open question 4: design the editorial opening first, or the intro first?
  - §7: "one turning wheel, one living painting, one bold voice". Black, a point of gold light, the wheel constructing as the page loads, BECOMING huge, its letters windows onto the living colour portrait.
- **reports/Cinematic interactive sites playbook** (award_winners.md, studio_techniques.md, film_language_sound.md):
  - the gate as the loader and the first note
  - `compileAsync` while the preload is visible
  - single-mix loops rather than stems (stems decode to about 23 MB of PCM per minute)
  - "the string as through-line" (2026-12-10)
  - Moooi, Zentry, DKTON, Aether, Kid A Mnesia and The Wilderness Downtown
- **long-read-editorial.md:** films muted and `playsinline`; a pause control for anything that moves for more than 5 s (WCAG 2.2.2); 720p unless the frame needs more than 900 device pixels.
- **meditation-room.md:** at most 3 flashes a second (WCAG 2.3.1); reduced motion as brightness only; one WebGL1 full-screen shader at half resolution with CSS light as the fallback. This has been proven on his phone.
- Earlier sessions couldn't read awwwards.com or Codrops. This session could read awwwards.com.

---

## 2. Observed entrances

For each site: what it does, why it works, where it falls short, and what BECOMING could do three times better in its own language. Scores are the Awwwards jury's, as listed on each record.

**1. iyO: Chladni patterns into words** (Matteo Donini, Federico, Enrico Deiana; SOTD 2 Apr 2026, 7.68; accessibility 6.00, WPO 7.20)
- *Does:* the home page opens on a field of interactive particles forming Chladni patterns, "the shapes a frequency draws when it vibrates a surface". They resolve into one of ten haiku, hold, and dissolve. It runs on the GPU with up to 1.6 M particles; "the shader reads the dark pixels of each word and pulls the particles into place".
- *Why it works:* one idea, sound made visible, is the loader, the brand and the headline at once. Geometry drawn by physics feels discovered, not decorated.
- *Falls short:* the visuals interpret frequency, not the live audio. Accessibility scored 6.00.
- *Budget lessons:* a quarter of the particles on older phones to hold 60 fps. A slightly lower pixel ratio on retina "cut the shader workload by roughly 44% with no visible difference". Memory "stays flat".
- *3×:* the geometry is his (the construction, the seal of the day) and the frequency is his song. The sand settles into the wheel stage by stage on his bars, then into BECOMING.
- https://www.awwwards.com/iyo-case-study-selling-the-worlds-first-audio-computer.html · https://www.awwwards.com/sites/iyo · https://www.awwwards.com/inspiration/chladni-patterns-webgl-intro-iyo

**2. Chladni · A Geometry of Sound** (georgi-draganov; Honorable Mention, 10 Oct 2026)
- *Does:* "a vibrating plate driven by real thin-plate physics, where bouncing sand finds the nodal lines and draws the shape of each frequency". Listed elements include a "Sound-activated preloader" and physics chapters scrubbed by scrolling. Colours #07070A on #ECE1C7.
- *Why it works:* the preloader is the subject's first act, and the physics gives it presence.
- *Falls short:* it is a science piece, not a story. Together with iyO, sand on a plate is now a known 2026 image.
- *3×:* use the physics only as the way his light finds its lines. It should never become "a Chladni site".
- https://www.awwwards.com/sites/chladni-a-geometry-of-sound

**3. Igloo Inc** (abeto with Bureaux; Site of the Year and Developer Site of the Year 2024; SOTD 23 Jul 2024, 7.92; animations 9.60, WPO 8.00, accessibility 6.60, semantics 6.60)
- *Does:* a real-time intro that "flows seamlessly into the rest of the experience". It is rendered live to keep the file size down and allow instant edits. It uses frost and chromatic dissolves, SDF text for the glitch and scramble, a volume-data exporter, and a footer of particles with sound matched to their movement. It is "displayed at high resolution on all devices". webgpu.com says it "opens with a real-time intro sequence that sets a tone somewhere between sci-fi title crawl and luxury brand ad".
- *Why it works:* there is no seam, because the intro and the site are one rendering.
- *Falls short:* accessibility and semantics both 6.60, and the tone is a brand film's.
- *3×:* the entrance is the navigation being born. Its last frame is the navigation's first (the same wheel, the same seal of the day, the same song), with real text for screen readers.
- https://www.awwwards.com/igloo-inc-case-study.html · https://www.awwwards.com/sites/igloo-inc · https://webgpu.com/showcase/igloo-inc-procedural-crystals/

**4. GQ & Audemars Piguet: The Extraordinary Lab** (Immersive Garden; SOTM Mar 2026; SOTD 26 Mar 2026, 7.74; accessibility 6.00)
- *Does:* one continuous timeline, scrubbed or dragged, that "works like a media player". It drives the camera, dialogue, transitions, environment and sound (Theater.js), and the audio doesn't speed up when scrubbed fast. It uses PBR/HDR, planar reflections and parallax mapping, and targets 60 fps on iPhone 11 and 12. In their words: "technology disappears behind rhythm, atmosphere, interaction, storytelling, and emotion", and "this invisible layer of polish often becomes what users emotionally perceive the most".
- *Why it works:* everything runs on one clock.
- *Falls short:* it is a product film, and accessibility scored 6.00.
- *3×:* one clock for the entrance, and that clock is his song's time. The visitor can lean on it (a hold draws the world into the hush) but never scrubs it.
- https://www.awwwards.com/gq-audemars-piguet-the-extraordinary-lab.html · https://www.awwwards.com/sites/gq-ap-the-extraordinary-lab

**5. David Whyte Experience** (Immersive Garden; SOTM Dec 2024; SOTD 31 Dec 2024, 7.63; accessibility 6.80)
- *Does:* a life told through poetry, 3D and soundscapes, with "dynamically rendered watercolor paintings representing key moments". Reveals come as water droplets from layered, precomputed noise. Each visible sheet has its own fluid simulation, using an atlas and a stencil buffer. A long press reveals video.
- *Why it works:* it is the nearest sibling in subject: a life, a voice, watercolour.
- *Falls short:* the paint is the site's own, simulated.
- *3×:* BECOMING has the real thing, his washes and his filmed ink blooms, to carry the passage between black and white. The precomputed-noise reveal is a good path for phones.
- https://www.awwwards.com/case-study-david-whyte-experience-by-immersive-garden.html · https://immersive-g.com/projects/david-whyte-experience · https://www.awwwards.com/sites/david-whyte-experience

**6. Hatom** (Immersive Garden; SOTD 4 Nov 2024, 7.96; animations 9.40, accessibility 6.60; FWA and CSSDA honours as the studio lists them)
- *Does:* "begins with an egg hatching into a griffon", followed by five stages of transformation, "voiceover‑driven discovery", immersive sound, and click and hold.
- *Why it works:* the opening is a birth that the visitor brings about.
- *Falls short:* a creature metaphor and heavy 3D.
- *3×:* BECOMING is a becoming by name. A point becomes a circle, a wheel, a seal, a world, through the eight stages he already has (I PUNCTUM … VIII).
- https://immersive-g.com/projects/hatom · https://www.awwwards.com/sites/hatom

**7. Emotion Agency** (SOTD 22 Oct 2026, 7.56; accessibility 6.60; listed elements "WebGL Intro Transition" and particles)
- *Does* (Codrops, *search only*): a particle swarm that "starts as our logo, the letter 'e', and rebuilds itself for each screen", prototyped on WebGPURenderer with TSL compute.
- *Why it works:* the mark is the material of the whole site.
- *Falls short:* a logo made of particles is common, and the build is WebGPU-first.
- *3×:* his mark becomes the seal, the seal becomes the wheel, the wheel becomes the letters: one body of light that never cuts.
- https://www.awwwards.com/sites/emotion-agency-1 · https://tympanus.net/codrops/2026/12/18/emotion-agency/ (search only)

**8. The Renaissance Edition** (Shopify Design; Webby 2026, Best Home Page; SOTM Feb 2026; SOTD 9 Feb 2026, 7.92; dev 8.05, with animations 9.40, accessibility 7.00, WPO 8.40)
- *Does:* "150+ updates … set in a mashup of generative paintings". Listed elements: Intro animation, Hidden Layer, Hero transition.
- *Why it works:* painting is the medium, and the performance score stays high.
- *Falls short:* the paintings are generated pastiche.
- *3×:* never generate painting; reveal his.
- https://www.awwwards.com/sites/the-renaissance-edition · https://www.awwwards.com/inspiration/intro-animation-the-renaissance-edition · https://winners.webbyawards.com/winners/websites-and-mobile-sites/features-design/best-home-page?years=0 (seen through search)

**9. Aether 1** (OFF+BRAND; Webby 2026 winner, Best Use of Animation or Motion Graphics, and Best Home Page honoree; SOTD 14 Aug 2025, 7.59; animations 8.40, accessibility 6.60)
- *Does* (Codrops, *search only*): audio-reactive shaders, particle flow fields, and a low-pass filter on the music when hovering.
- *Why it works:* the visitor touches the sound itself.
- *3×:* the first touch doesn't just "turn sound on". It lands his song on the next bar, and the world answers with its first full bloom.
- https://winners.webbyawards.com/2026/websites-and-mobile-sites/features-design/best-use-of-animation-or-motion-graphics/364444/aether-1 · https://www.awwwards.com/sites/aether-1

**10. DKTON** (Codrops, 12 Nov 2026, *search only*)
- *Does:* one AnalyserNode on the master output drives every meter: "the motion had to follow the audio". In the intro, seven bars rise from the centre and settle while the visitor chooses whether to enter with sound.
- *Why it works:* the choice is part of the intro, and the world waits gracefully.
- *3×:* BECOMING's choice isn't sound on or off but which world, and it is made on the wheel itself.
- https://tympanus.net/codrops/2026/11/12/dkton/ (search only)

**11. Yogi Suria: One Thread** (SOTD 14 Dec 2026, 7.46; accessibility 7.00; three.js, GLSL, sound)
- *Does:* "one scroll-driven 3D story". A single red thread links six chapters "from deep space to a figure who wakes and takes flight".
- *Why it works:* one line carries the whole narrative.
- *What it means for us:* it is a precedent for BECOMING's string of light (the gate, 2026-12-10); a single thread is now an award move. The string should become something, such as the compass arm that draws the wheel, rather than be the hero.
- https://www.awwwards.com/sites/yogi-suria-one-thread

**12. Moooi: A Life Extraordinary** (case study)
- *Does:* the music is tracked so that "just before the intro sections would be done playing we start with the looping section of the music". Each room has its own intro animation, built with GSAP timelines and WebP.
- *Why it works:* the score is edited around the visitor's pace.
- *3×:* an edit of his own song: a living pre-roll before the touch, the birth on the touch, the hush looped until the visitor chooses, and the drop on the crossing.
- https://www.awwwards.com/case-study-moooi-a-life-extraordinary.html

**13. KODE Immersive** (case study)
- *Does:* opens on the chevron mark ("The chevron is the anchor"). The passage from the landing page to services is meant to feel like "entering a new realm", with a layered soundscape of "just the right amount". Under the hood: BatchedMesh (40–50 draw calls down to 1) and an OffscreenCanvas in a worker.
- *3×:* the anchor is the seal of the day, and the realm is literally two: black and white.
- https://www.awwwards.com/case-study-kode-immersive.html

**14. Bruno Simon's portfolio, 2025** (SOTM Jan 2026; case study)
- *Does:* shared weather and a day–night cycle ("everyone experiences the same conditions at the same time"), spatial sound, and WebGPU where available. Phones get a lower preset (no water blur or depth of field, lower shadows). Textures in ETC1S/UASTC, meshes in Draco.
- *Why it works:* the world is alive in time.
- *3×:* BECOMING already has time: the seal of the day and the visitor's hour (content/localtime.ts). An entrance lit by the hour and opening through the day's seal is different every day. That makes it "can't be replicated" by being alive, not by adding more effects.
- https://www.awwwards.com/brunos-portfolio-case-study.html

**15. Lusion**
- *Home page* (observed headless): black, a centred bar and a "000" counter, so a counter runs before the world appears.
- *Oryzo AI* (Lusion; SOTM Apr 2026; SOTD 13 Apr 2026, 7.86; accessibility 7.00, WPO 8.60; elements Intro Interaction and Intro Transition).
- *EverSwap:* liquidity as "a fluid visual narrative", with terrains, rivers and lakes.
- *What it means for us:* even the best studios still count to 100 before the world. A loader that is the world's first breath is still open ground.
- https://lusion.co · https://www.awwwards.com/sites/oryzo-ai · https://lusion.co/projects/everswap

**16. Shopify Spring '26 "Everywhere"** (Codrops, *search only*)
- *Does:* volumetric light taken from video is preprocessed into KTX2 array textures and drawn as raymarched boxes, so nothing depends on video alpha. It also has a point cloud, three device tiers, and smaller variants on phones.
- *Lesson:* make the expensive, realistic thing offline and ship it as compressed textures. Then the real-time part is cheap.
- https://tympanus.net/codrops/2026/06/26/engineering-the-web-experience-behind-shopifys-spring-26-edition-everywhere/ (search only)

**Also read (records and case studies, in brief):**
- Santioni Spirits (Active Theory with plan8; SOTM Oct 2026; SOTD 5 Oct 2026, 8.09; animations 9.40, accessibility 6.60; elements Opening, Vortex, Story Introduction, sound): https://www.awwwards.com/sites/santioni-spirits
- Why Zero (SOTM Sep 2026; elements "Hold to proceed" and "Page Unlock"; accessibility 6.60): https://www.awwwards.com/sites/why-zero
- Lando Norris (SOTY 2025; SOTD 8.18; accessibility 7.00): https://www.awwwards.com/sites/lando-norris
- Messenger (abeto; Developer SOTY 2025; accessibility 7.60, WPO 8.80): https://www.awwwards.com/sites/messenger
- Cartier, Watches & Wonders 2025 (sound "not as background but as a narrative layer"): https://www.awwwards.com/watches-wonders-immersive-experience-for-cartier.html
- Zentry (the score starts upbeat, then turns ambient; DOM portals instead of WebGL): https://www.awwwards.com/zentry-case-study.html
- Immersive Garden's own site (KTX, channel packing): https://www.awwwards.com/case-study-immersive-gardens-new-website.html
- Omega Clearspace: https://immersive-g.com/projects/omega-clearspace
- Jamie McKaye, The Instrument (nominee; "One WebGPU field … 110k particles assemble the headline"): https://www.awwwards.com/sites/jamie-mckaye-the-instrument
- Maria Vasilyeva (Codrops, Oct 2026, *search only*): a playhead follows the scroll, with layouts shaped by music.
- Orchestrated (Codrops, Dec 2026, *search only*): FM-synth chords per section, and a GSAP timeline editor.
- Incredible Space (three.js forum; 54 procedural architectural scenes, custom shaders, Web Audio): https://discourse.threejs.org/t/incredible-space-procedural-architecture-moving-mechanisms-and-surreal-worlds/95501
- Sites of the Month: https://www.awwwards.com/websites/sites_of_the_month/

### What the field shows
- **Accessibility is the weakest score almost everywhere** (6.0–7.6 among the sites above). Intros are documented only as videos, and none of the case studies describes a reduced-motion or no-WebGL entrance.
- **Loaders are still counters** (Lusion's own home page), even where the intro is real-time.
- **Sound-led openings are rare,** and most react to loudness rather than being composed to a song's form. Cartier and Moooi are the exceptions that treat music as narrative.
- **The best intros have no seam with the site** (Igloo, Emotion): one rendering from the first frame to the navigation.
- **"Realism" in the 2026 winners is mostly precomputed:** layered noise (David Whyte), KTX2 light volumes (Shopify), baked textures (Bruno Simon, Immersive Garden). Real-time simulation is kept for whatever the hand touches.
- **Already used in 2026:** Chladni sand (two sites), a single thread (One Thread), particles assembling a logo or headline (Emotion, Jamie McKaye), hold to enter (Why Zero).

### Where BECOMING can be three times better, in its own language
1. **Composed to his own song,** to its bars, its hush and its drop, instead of reacting to loudness.
2. **Sacred geometry with physical truth** (compass, vibration, light) instead of decoration.
3. **Real material from his hand** (his filmed ink blooms, his washes) instead of simulated paint.
4. **One body, no seam.** The loader is stage I (the point), the intro is the navigation being born, and one gesture opens either world, black or white.
5. **Alive in time.** The day's seal is the portal, the visitor's hour lights it, and a return visit gets a shorter way in.
6. **Accessible from the first frame:** a still path, a text path, Skip and the keyboard, where the winners score 6–7.

---

## 3. Techniques and budgets

**Reference figures.**
- **Phone:** 390×844 CSS px. At a DPR cap of 1.5 that is 585×1266, or 0.74 M px: **about 3 MB per RGBA8 screen target, about 6 MB in half float**.
- **Desktop:** 1440×900 at DPR 2 is 5.2 M px, about 21 MB per RGBA8 target.
- **Phone budget for the whole opening:** under about 60 MB of GPU memory, at most three screen-sized targets alive, textures no larger than 2048. Free everything at the crossing, or hand it to the navigation.
- **Why:** WebKit still reloads heavy WebGL pages under memory pressure (bug 300782, Oct 2025; also 195325, 229606, 291677). Canvas memory has no fixed public limit; reports give 224 MB on iOS 12 and 384 MB on iOS 15.

### A. An ink bloom that turns night into paper, or paper into night, from his own footage
- **What:** his filmed ink blooms used as a moving mask; one of them is 4K ProRes with transparency. Inside the bloom is white paper (the editorial edition); outside is night (the exhibition). His dark, dried rim is the boundary ("Use the blotches"), and the wheel can appear in the bloom's rims.
- **How:** re-encode the clip as **stacked alpha**: colour in the top half and alpha as brightness in the bottom half, in H.264, composited in a shader. It plays in every browser at about half the size of native alpha video (Jake Archibald, 2024; npm `stacked-alpha-video`). Native transparent video needs HEVC with alpha for Safari and VP9 with alpha for Chrome, and Safari drops the alpha when the video is uploaded to WebGL (WebKit bug 273006).
- **Cheaper still:** ink filmed on white needs no alpha on a white page. `mix-blend-mode: multiply` lays it on the paper the way ink lies on paper. On black, an inverted clip with `screen` does the same. This is the editorial path, with no WebGL.
- **Phone budget:** one video decode. A 720×1280 clip, stacked to 720×2560, is one texture of about 7.4 MB, and 6–8 s is a 1.5–3 MB download. It must be muted and `playsinline`, which lets it start before the touch. Desktop: 1080 wide.
- **Procedural partner:** the existing `gl/shaders/transition.frag.glsl` (an fbm ink stain spreading from the gesture point, with a wet front) can carry the bloom where no footage fits, or extend it past the clip's frame.
- **Fallbacks:**
  - no WebGL: the multiply or screen video in CSS, or 4–6 still bloom masks as CSS `mask-image`
  - reduced motion: one still of the full bloom and a 0.5 s crossfade
- **Risk:** "ink in water" is a stock motion-graphics opener. It has to be his ink, and the geometry has to come out of it.

### B. Ink in water, simulated (desktop only)
- **What:** stable fluids, following the pattern of Pavel Dobryakov's WebGL-Fluid-Simulation.
  - Velocity, divergence, curl, pressure and dye live in ping-pong targets, with semi-Lagrangian advection and Jacobi pressure solves.
  - For ink: subtractive colour mixing (Tom Larkworthy's ink port on Observable), low dissipation and a little vorticity.
  - Watercolour's darkened edge (Curtis et al., 1997) is a pass on the dye's gradient.
- **Formats:** RGBA16F through `EXT_color_buffer_half_float` (iOS Safari 14 onward). There is no float32 blending, and framebuffer completeness must be checked at run time.
- **Budget:** typical forks run the simulation at 128 and the dye at 512–1024, drop the dye to 512 on phones, and switch off shading, bloom and sunrays on weaker devices.
  - Phone, if it were ever used: dye 512×1108 × 8 B × 2 ≈ 9 MB, plus about 0.6 MB of velocity, so 10–11 MB in all, with 16–20 iterations.
  - Desktop: dye 1024, simulation 256, 20–40 iterations, bloom at half resolution.
- **Use:** only on tier 2, and only where the hand stirs it. Phones get the filmed bloom (A) or a precomputed flow map.

### C. Light that gathers into the wheel (particles and curl noise, no float targets)
- **What:**
  - Once, at load, sample the construction's own paths into point sets: Sacred's circles, Metatron's lines, the seal, and the letters of BECOMING.
  - In the vertex shader, each point travels from a curl-noise drift (the analytic curl of 3D noise, with no simulation) to its place, stage by stage. Each point has its own delay and eases in with a slight overshoot.
  - Progress comes from the song's bar position, not from loudness.
- **Budget:**
  - Phone: 16–30 k points in the vertex shader only (about 1–3 MB of buffers), small sprites (overdraw is the real cost), DPR no higher than 1.5.
  - Desktop: 100–250 k points.
  - Tier 2 may use GPU simulation with float textures for touch. iyO runs up to 1.6 M, a quarter of that on older phones, and a lower DPR on retina cut its shader work by about 44%.
- **Fallback:** the SVG construction without its animated drop-shadow, using a pre-blurred copy of the strokes at low opacity (or one blurred image) for the glow.
- **Risk:** "particles become the logo" is common (Emotion, Jamie McKaye). This has to be the compass construction, stage by stage, with the physics of light.

### D. The sounding plate (cymatics)
- **What:** analytic Chladni modes.
  - Square plate: u = cos(nπx)cos(mπy) − cos(mπx)cos(nπy), with nodal lines where u = 0.
  - Circular plate: J_n(kr)·cos(nθ), which gives rings and spokes: a dial.
  - Points drift down |u| towards the nodal lines with a little jitter, like sand. (n, m) is chosen per bar from the song's chords (C major), and each stage then eases from the mode to the exact figure.
- **Budget:** cheap in the vertex shader, or one full-screen fragment pass for the field, at half resolution on phones.
- **Fallback:** each stage's figure as a still SVG.
- **Risk:** two 2026 sites already use Chladni. Use it as the way the light finds its lines, never as the subject.

### E. Real light on the geometry
- **Prefer meshes to raymarching.** Draw the construction's curves as thin instanced tubes, gold and emissive, with one bloom: a mip chain of 5–6 steps at half resolution, about 1–2 MB on a phone. It is crisp, cheap and exact.
- **Raymarched SDFs** (tori and capsules in glass or gold, with glow accumulated along the ray) only on desktop. On phones, at most 0.35–0.5× resolution, 48–64 steps, no soft shadows and one upsample.
- **Light shafts:** a screen-space radial blur (volumetric light scattering as a post-process, GPU Gems 3) at quarter resolution, with 24–64 samples and the geometry or the ink as the occluder.
- **Caustics:** a tiled, precomputed texture, or two moving noise layers combined by their minimum. Never simulated.
- **Baking:** Shopify's KTX2 light volumes show the way for anything truly volumetric.
- **Risk:** glowing gold 3D sacred geometry is a stock look. The realism has to come from light behaving (falling through, scattering into ink, casting shadows on paper), not from shine.

### F. The music drives it: composition, not reaction
- **Map the song first,** extending docs/qa/music-map.py.
  - Mark the opening track's sections, bars and downbeats, checked by ear with him (the automatic phase is half a beat out in the drop).
  - Store an envelope (level, low, high) at 30–60 frames a second: about 40 s × 60 × 4 values, or 20–40 kB.
  - Author the choreography against this map, so it plays the same in silence and with sound.
- **One clock.** A paused GSAP master timeline is set every frame from the song's time while it plays: the media element's `currentTime`, smoothed, or `AudioContext.currentTime` minus the start time and output latency. While silent, it runs on the page's clock. The visuals follow the music, never the other way round.
- **The first touch lands on a bar.** The world runs silently on its bars, and the touch schedules his song to begin at the next bar line.
  - With a decoded buffer (`AudioBufferSourceNode.start(when, offset)`) this is sample-exact, but 40 s of 48 kHz stereo is about 15 MB of PCM, so it suits desktop.
  - On phones, keep the media element and slave the visuals to it. A 20–50 ms error is fine for light, but not for a hit.
- **Holding the hush,** after Moooi:
  - Loop a few bars of the hush (about 6.3 s for four bars, about 2.4 MB as a buffer) until the visitor chooses, then cut to the drop on the next bar.
  - Or ask him, as the musician, for an edit of the opening. The playbook prefers a single-mix loop to stems.
- **Live analysis** (the existing `audio.levels` and its meter tap) is for texture only, such as shimmer and breath, never for structure.
- **Fallbacks:** with no sound, the page clock; with reduced motion, no beat-driven motion at all.

### G. iOS sound and the silent start
- Create or resume the AudioContext inside the touch. `navigator.audioSession.type = 'playback'` is already set, so the silent switch doesn't mute it. Keep `audio.unlock`.
- A muted `playsinline` video can start before the touch; music can't. So the silent pre-roll has to be a complete visual experience on its own.

### H. Load and first frame
- The point of light (stage I) and the pre-roll can be pure shader code, a few kilobytes, so the first frame is the world rather than a counter.
- Compile the rest while the point breathes (`compileAsync`, `KHR_parallel_shader_compile`). The ink clip (1.5–3 MB) and his song stream in behind it.
- Show fewer works, and let them be seen. Keep at most three on the GPU, each no larger than the screen needs (1280 px on the long side on phones, about 6.5 MB each), never 19 for glimpses.
- No SVG filter animations, no element scaled larger than the screen (the iOS rule in CLAUDE.md), and no React in the frame loop.

### I. Access and safety
- Skip at all times. Enter or Space acts as the touch and Escape skips. The choice of world can be made from the keyboard and is named for screen readers.
- Reduced motion: the wheel whole and still, one crossfade of brightness (as in the meditation room), the words, and the choice.
- No more than 3 flashes a second. The drop is a bloom of light, not a strobe.
- The words are real text (the film's one h1), with a pause control for anything that loops for more than 5 s (WCAG 2.2.2).
- Editorial edition without WebGL: the same dramaturgy in SVG and CSS on white, with the wheel drawn as ink lines and the bloom as a multiplied video or still masks.

---

## 4. Concept directions

**The spine all of them share.** His song's own form is the script:
1. *A living silence* before the touch. The point of light is both the loader and stage I, and the world already moves on the song's bars without sound.
2. *The birth.* At the touch, his song begins on the next bar (about 0–9.5 s).
3. *The rise.* The first full section (about 9.5–20.5 s): the world opens around the visitor, and his works appear in it, each long enough to be seen.
4. *The held breath.* The hush (about 20.5–28 s), held for as long as the visitor needs, is the choice between night and paper.
5. *The crossing.* At the drop (about 28 s) they pass through the seal of the day, either into the black navigation or into the white editorial edition. The navigation is the same wheel, so it doesn't draw itself again.

Every direction keeps Skip at all times, a shorter way in for return visits, a still path for reduced motion, and an SVG and CSS path on white for the editorial edition. The times are measured from today's song; they are his to confirm or re-cut.

**1. The plate sings.** The page opens on black, with a few grains of warm light on a surface you can't see. Before any sound they start to tremble and gather, the way sand does on a sounding plate, into the first circle, the vesica and the seed. The construction is found by vibration rather than drawn by a pen. The visitor touches, his song begins on the bar, and each chord sets the plate to a new figure: the Flower of Life, Metatron's cube, the seal, the dial of 360, the spiral. A touch strikes the plate with a note in the song's key, as the strings already do, and the light leaps and settles again. In the rise the plate tilts into depth and becomes the wheel, with his works glinting in its rings. In the hush the grains hold still in the seal of the day. If the visitor chooses night, the drop throws the light into gold on black and the wheel turns into the navigation. If they choose paper, the grains darken into ink as the ground whitens, and the wheel stays on the page as a drawing. *Risk:* two 2026 sites already use Chladni sand, so this has to read as his construction and not a physics demo. The particle count on phones (about 20–30 k) limits how dense it can be.

**2. One drop.** Stillness: deep black, with a faint wheel under the surface like a reflection. A single drop of his ink falls (his own filmed bloom) and opens through clear water in slow motion. In its dark rims the Flower of Life appears, as if the geometry had been in the ink all along. The touch brings his song in as the drop lands, and the bloom grows on its bars, folding into seals, with his works surfacing inside the ink like prints in a darkroom tray. In the hush the bloom has reached the edges and hangs there, breathing. If the visitor lets it fill, the drop turns everything to night: the wheel lights up gold in the black ink and opens into the exhibition. If they draw it back, the ink dries into his blotch on white paper, its rim becoming the page's edge with the edition's title set in it: the editorial edition. *Risk:* everything rests on his footage (its quality and framing, and having enough clips) and on the stacked-alpha pipeline. "Ink in water" is a stock opener unless the geometry truly comes out of the ink.

**3. Light through the seal.** A dark space like the inside of a temple at night: his Solomon's Temple, by its measures, but only as light and proportion, never as an imagined building. The construction hangs in it as a real object, a lens of sacred geometry like a rose window cut in gold, and the visitor's pointer is the sun. In silence, a thin dawn moves through it. At the touch his song begins and the sun rises with it. The lens throws the Flower of Life and Metatron's cube onto the floor and into the air as shafts and caustics through drifting dust, with the seal of the day as its keystone. In the rise his works are lit one by one in the beams. In the hush the sun stands at the centre of the seal. At the drop the light breaks through, either into the night chapel of the exhibition (gold on black) or flooding until the whole frame is white, with the shafts settling as pale lines on paper: the editorial edition. *Risk:* this is the heaviest to render. The light volumes and caustic textures must be baked for it to run on a phone. Gold sacred geometry in god rays is a stock look unless the light truly behaves like light.

**4. Night and paper.** The visitor arrives between two worlds that hold the same wheel: light on black in one, ink on white in the other. Wherever a finger or pointer rests, a lens of ink opens from one world into the other, so both are visible from the first second. With sound on, the music changes with the lens: the full mix in the night, close and dry on the paper. It's a filter, like Aether's hover, but the music is his. The construction draws itself in both worlds at once on the song's bars, and his works sit on the wheel, changing from lit to printed as the lens passes. The choice is made where the visitor lets go: the lens grows to fill the screen, the drop lands, and they are in. *Risk:* the gesture has to be understood at once, which needs a hint drawn in the first seconds. Two worlds have to stay in step. If it isn't poetic, it can feel like a tool rather than a revelation.

**5. The string becomes the wheel** (a bridge from today). The gate he approved stays, but the string becomes the beginning of everything. Touched, it rings in his song's key, and its vibration curls into the first circle: the string is the compass arm. From there it continues as in direction 1 or 3. *Risk:* One Thread (SOTD 14 Dec 2026) made a single thread the whole story, and continuity with today may read as "the same intro, with more" rather than a new world.

---

## Sources
All the URLs above, plus:
- **Half float on iOS:** https://developer.mozilla.org/docs/Web/API/EXT_color_buffer_half_float · https://caniuse.com/wf-ext-color-buffer-half-float · WebKit bugs 216010, 217107, 247240
- **Memory on iOS:** https://bugs.webkit.org/show_bug.cgi?id=300782 · https://bugs.webkit.org/show_bug.cgi?id=195325 · https://developer.apple.com/forums/thread/112218 · https://www.pqina.nl/blog/total-canvas-memory-use-exceeds-the-maximum-limit/ · WebKit bugs 229606, 291677
- **Transparent video:** https://jakearchibald.com/2024/video-with-transparency/ · https://npmjs.com/package/stacked-alpha-video · https://bugs.webkit.org/show_bug.cgi?id=273006
- **Fluid and ink:** https://github.com/stony-su/ink · https://observablehq.com/@tomlarkworthy/ink · https://github.com/miapritchina/paintwheel · Pavel Dobryakov's WebGL-Fluid-Simulation and its forks
- **From background knowledge, not fetched:** Curtis et al., "Computer-Generated Watercolor" (SIGGRAPH 1997); Mitchell, "Volumetric Light Scattering as a Post-Process" (GPU Gems 3).
- **In the repository** (read only): src/Intro.tsx, src/App.tsx, src/App.css (≈5020–5770), src/film/film.ts, src/hooks/useFilmTitles.ts, src/audio/engine.ts, src/Navigator.tsx, src/content/manifest.ts, src/content/story.ts, src/content/collection.ts, src/content/music-map.json, src/gl/Stage.tsx, src/gl/capabilities.ts, src/gl/shaders/transition.frag.glsl, src/editorial.css, src/typography.css, docs/research/, CLAUDE.md.
- **Song measurements:** scripts in /tmp/claude-0/s/697196115206/scratchpad/intro-research/scripts/ (ffmpeg and NumPy, run with `python3 -I`).
- **Lusion loader capture:** /tmp/claude-0/s/697196115206/scratchpad/intro-research/shots/lusion-6s.png
