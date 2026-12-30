# BECOMING 2.0 — Claude working notes

An immersive, cinematic autobiography and interactive digital-art exhibition by
**Niels Nielsen** — artist, musician, designer. Built collaboratively by Niels,
Claude and ChatGPT. This file is the contract for anyone (human or agent)
changing the codebase.

## Creative vision

**A contemporary digital fine-art exhibition, not a WebGL demo.** Each of
Niels's original works hangs pristine in a real-time room: a lit wall in the
work's palette, a cast shadow and a mount edge. The room changes for every
chapter: light through a window, a string across the room, open water.
Dimensionality comes from placement, camera perspective, independent
environmental layers, controlled light and typography. It never comes from
altering the artwork. Atmosphere may move, and by the artist's direction every work now lives from its own pixels (principle 2). Beyond that the art does not move, except during the
brief transition between works. Typography is the voice in that room:
editorial, masked, deliberate, never a card or a container.

Benchmarks for *quality*, never for copying: Immersive Garden (painterly,
dynamically rendered memory), Lusion (real-time craft and adaptive rendering),
Obys (editorial typography and choreography), Bruno Simon (space as navigation),
The Boat (emotionally motivated environmental change).

Principles:

1. **A film, not a page.** One persistent canvas holds independent scenes; a
   director moves between them with an organic ink transition and a camera
   move. Nothing scrolls. No page cuts, no section "slides", no split-screen
   template repeated from chapter to chapter.
2. **The artwork is sacred.** A settled work is one texture sample of the
   original: no grain, no RGB split, no lighting or specular, no UV distortion,
   no erosion, no particles in front of it, no tone mapping. It is never
   magnified beyond its native pixels. Pigment motion (flow, billow, tonal
   dissolve, erosion) exists only *between* works or while one retreats.
   **The artist's direction (2026-12-09): every work comes to life.** Each
   work has its own recipe in `content/life.ts`, written from what is in it
   (hair, flame, water, wings, sky, gilding, lettering), drawn by
   `shaders.life` (Jesus is King by its bespoke `shaders.king`). Motion and
   light come only from the work's own pixels: no added imagery, no blur, no
   grain. Displacements stay small and fade at region edges; `keep` holds
   faces, eyes and sacred symbols still and exact. Reduced motion and
   `?life=off` show the untouched single-sample work. A new work gets a
   recipe before it is hung, checked with before/after frame diffs.
3. **Static first.** Every chapter must hold as a still composition before any
   animation is judged. Add no effect before composition and fidelity are
   resolved.
4. **Original art only.** No stock imagery, no invented artworks or
   biographical claims, and no generated imagery, with one exception
   (the artist's decision, 2026-12-10): **generated motion made from the
   artist's own artwork file** may replace that work's real-time life. It
   keeps the original's framing, holds faces and sacred symbols still, is
   named as generated motion in the credits (`Credits.tsx`, with its date;
   no line under the work since 2026-12-21, at his word (2026-12-20: "Please
   remove the statement beneath the image. That serves no purpose"; 2026-12-21:
   "You didn't remove the txt this file is generated from all of the
   stories"), and lives in
   `content/motion.ts` (a slot
   plays only when a real file is supplied; prompts in docs/LIVING-MEDIA.md).
   Never claim a clip exists before the file does. `inri.webp` (his crucifixion with the sign INRI), held back from Phase 01, is shown since the artist approved it by name (2026-12-11: "INRI is fine"; "I created it"): Chapter IV, at Romans 5:8. Works come from the artist's files or the
   artist's own site, nnart.co; never the site builder's generated mock-ups
   (`images.remixer.ai/ai/…`). Never invent titles: alt text describes.
5. **The story is the artist's.** Copy in `src/content/story.ts` is approved
   Phase 01 text, carried verbatim. Chapter II's canonical text is
   `src/content/chapter-02.json` (author handoff, verbatim; guitar at six,
   paid work from sixteen). Never invent dates, bands, venues or places.
   Drafts in `docs/` (`beats.json`, `chapters.js`) are an archive pending
   author review — never render them (see `docs/ARCHIVE-NOTES.md`).
6. **No invented media; real music.** The music never stops between scenes
   (the artist, 2026-12-10: "consistent across all scenes and never stop"):
   the engine plays the artist's tracks (manifest TRACKS) as one programme,
   each song handing over to the next in a 7-second crossfade, round again.
   Every section has its own song (the artist, 2026-12-10: "when you go to
   that section it's not playing the music i selected"): arriving in a
   chapter (`content/manifest.ts` SCENES[].music) or a Chapter II world with
   its own track (`ENV_MUSIC`; a world without one carries on the song
   before it), the playing song crossfades to it; within the section the
   programme carries on from it (`audio.followScene`). Only
   `ready` tracks play; the rest are `missing`, and nothing stands in.
   The opening film plays only the artist's own
   Arizona footage (`FILM.sources`, empty until supplied); until then it is a
   44-second title sequence that says so: a designed Arizona desert built in
   code (`gl/sets/Desert.ts`) at dawn, which turns into the artist's three
   Arizona paintings (`ARIZONA`), then the colour portrait. Chapter II's six
   environments are likewise designed 3D sets built in code (`gl/sets/`:
   chapel, bedroom, shore, first stage). Sets are labelled as designed or
   staged; never present them, paintings or atmospheric material as real
   footage or childhood imagery.
   **Exception (the artist's decision, 2026-12-10):** "Somewhere by the
   ocean" shows real beach footage, free-licence stock (Isola Rossa, Benoît
   Prieur, CC0, Wikimedia Commons; `public/film/`, `gl/sets/Footage.ts`),
   with its licence in the manifest and an on-screen credit saying it is
   atmospheric footage, not the artist's beach. Any further stock needs the
   artist's approval and the same record and credit.
   **The opening is The House of Light** (`src/house/`, its own section
   below; the film approved by the artist, 2026-12-22). What follows here is
   the opening before it, kept unrendered (`src/Intro.tsx`,
   `hooks/useFilmTitles.ts`); its title sequence, portal and film gate are no
   longer on the site.
   **The opening before (the artist's direction, 2026-12-10: "more visceral"):**
   `src/Intro.tsx`, DOM only, on the film clock (22 s after a gate: one
   string of light that the visitor touches, which starts the sound, over
   the welcome and faint sacred geometry). **Darker, with sacred geometry**
   (the artist, 2026-12-12: "darker more intense … sacred geometry
   animations … Remove all Sedona images … you are entering becoming NN
   using bold font style … follow our typography guidelines"): one soft
   flare, then black; sacred geometry in the navigation's language (a dial
   of ticks, the Fruit of Life and Metatron's cube, a hexagram, the Seed of
   Life; `Sacred` in Intro.tsx, SVG hairlines in warm gold) draws itself
   line by line under a riser round YOU ARE ENTERING (Space Grotesk bold,
   the label voice) and BECOMING NN (Archivo Black, the identity voice;
   BECOMING over NN on phones). The words come in as outlines and glitch
   into solid white (the artist, 2026-12-12: "words come in as outlines and
   then glitch to full color"; then "no colors only whites … flow better …
   timing and sharpness and glow … refined … unique"): a 1 px hairline
   written left to right behind a point of light, held, then white slices
   locking in at offsets that halve on hard cuts (no blur), whole with one
   bloom settling to a soft light (NN 0.12 s after BECOMING, the lock heard
   at 2.95 s), one small echo before the cut. **Then gold** (the artist,
   2026-12-12: "change white to gold … a beautiful glow … add that stunning
   [sacred geometry] styling to becoming NN"): the locked words are a gold
   gradient engraved with the Flower of Life (an SVG lattice, clipped to
   the letters), one light passing over them, a warm layered glow that
   blooms at the lock and settles; construction lines draw out from the
   centre (cap line and baseline with compass circles at their ends, a
   scale of ticks, not on phones). The outline, slices and point of light
   are gold too. **Designed around sacred geometry** (the artist: "more
   noticeable … decrease gold gradient … becoming NN should be designed
   around sacred geometry. Research ancient sacred geometry"): each letter
   is constructed as the Renaissance masters built capitals by ruler and
   compass. **After Tory's plates** (the artist, 2026-12-12, sending the
   Embassy of the Free Mind's article "Letter design with a hermetic
   touch": "let's try to replicate this"): every letter in its own cell
   (`Cells`, 0.82em), at first on Tory's square divided ten by ten (since
   replaced by each letter's own figure, below), drawn letter by letter in
   light gold after the lock; 9.2vw (11.6vw
   on phones). Tory's human figures and faces are not drawn. **Each letter
   its own figure** (the artist: "each letter should have its own sacred
   geometry design"; `FIGURES` in Intro.tsx, on Tory's grid): B the vesica
   piscis (its two bowls), E the Tetractys, C the golden spiral, O the Seed
   of Life, M ad triangulum, I Tory's ten measures (Apollo and the nine
   Muses), N ad quadratum, G Metatron's cube, then N Euclid's first
   proposition and N the pentagram. The shared Flower of Life inside the
   letters was taken out so each figure reads. **All unique** (the artist:
   "They all should be unique not the same"): no shared grid or square
   behind the letters; each stands on its own figure alone (B with the
   vesica's rhombus, E's points joined in their lattice, C's whirling
   squares, I in the double square of 1:2); the letters' 2 px outline
   leads (1.4 px on phones), the figures finer and dimmer beneath. **The
   construction, way more detailed** (the artist, 2026-12-12: "add more detail
   to sacred geometry intro behind becoming NN … sequence be way way more
   detailed"): `Sacred` builds itself as by compass, stage by stage from one
   point, in the 5.6 s before the flare (each line's `--d` its moment from
   entering, `--t` how long it draws): the point ignites; a compass arm
   sweeps the first circle; the vesica (its axis and chord) and the Seed of
   Life; the Flower of Life (19 circles) in its double ring; the Fruit of
   Life and Metatron's 78 lines; the hexagram and its hexagon; a
   twelve-pointed star, rings, a ring of 360 degree ticks drawn by a sweep
   with numerals every 30°; the outer dial; the golden spiral. Each stage is
   named as it draws in the navigation's voice (numeral, name, measure: I
   PUNCTUM … VIII GOLDEN SPIRAL), two columns outside the dial on wide
   screens, two rows above the words on tall ones. The detail (`.is-detail`)
   shows only while entering; at the gate, behind the cuts and round the
   title the geometry is as approved. **Outlines only**
   (the artist: "only use outlines now instead of gradient gold so sacred
   geometry shows clear"): the locked letters are a gold contour (1.5 px,
   1 px on phones) with the Flower of Life inside it and the constructions
   through it; the glitch slices are torn outlines. Smaller on phones
   (12.2 vw; NN 1.35 times). It flares into the
   artist's works cut full-bleed on synthesised hits (`audio.impact/tick/
   riser`), darkened at the edges, under ARTIST. MUSICIAN. DESIGNER., the
   geometry staying over them faintly and turning a notch on every cut;
   two Arizona paintings; and BECOMING over the living colour portrait,
   the rings open wide behind it. At most three cuts a second and one soft
   flare (photosensitivity). The Sedona photographs, their credits, the
   film print (slate, Polaroid, grain, light leak) and the opening's desert
   air are gone. `gl/scenes/Film.tsx` and `sets/Desert.ts` are
kept, unstaged. Environmental sound (`audio/ambience.ts`) is
   synthesised in the browser, follows the scene, and is separate from music. The soundtrack engine plays only cleared
   audio (`SOUNDTRACK.src`); the Spotify embed is independent and unsynced.
7. **Accessible by default.** Reduced motion, a skip control, keyboard
   navigation and a complete non-WebGL edition are features, not fallbacks.

**Redesign (the artist's direction, 2026-12-10):** the artist found the
navigation and stories cluttered and asked for an experience on the level of
the best interactive sites of 2026. Since then:
- **One quiet frame.** The top bar holds the mark, a sound switch and one
  Menu (a full-screen index of chapters and worlds, with music, playback,
  motion and edition controls at its foot). The foot holds one hairline of
  progress. No pills, side lists or counters over the story.
- **The artwork is the forefront in the story chapters** (`gl/scenes/Story.tsx`):
  each work fills the screen, alive, and drifts slowly within its frame; the
  story's words are layered over it, every chapter composed its own way
  (`App.css`, "Story chapters"). This replaces, for these chapters only, the
  rules that text never covers a work and that a work is never magnified
  beyond its native pixels; "View the whole work" opens it uncropped.
- **The Awakening is the colour portrait, full bleed** (`gl/scenes/Awakening.tsx`;
  the artist, 2026-12-10: "take the artwork and make that the background"):
  the work covers the frame, alive, held to the camera; BE / COMING. stand in
  depth in front of it, light, on a shade on the side away from the face (the
  right on wide screens, the top on tall). The same magnification exception
  as the story chapters applies.
- **Still becoming is the gallery** (`gl/scenes/Gallery.tsx`,
  `director/glide.ts`; the artist, 2026-12-10: "glide at ease without using
  numbers"; then, of full screen, "it ruins my artwork … a more editorial
  style layout, very clean and very very modern"): an editorial spread on
  black. Every work whole (never cropped), as large as its page allows but
  never above 1.35x its natural size in CSS pixels, to one side, alternating;
  its words on the other (description, "View the whole work"), travelling and
  fading with their page. Alive in view (`living.pulse`: its pixel life and
  acts), never floating or drifting. Glided through with wheel, drag, swipe
  or arrow keys, with inertia, settling on the next work in the direction of
  travel. Movement 1: the closing words beside a work. `gl/scenes/Becoming.tsx`
  (the wall of bays) is kept, unstaged.
- **Chapter II is Resonance** (`gl/sets/Resonance.ts`; the artist, 2026-12-10:
  "a beautiful scene rather than just having an acoustic and electric guitar
  … energetic and calming at the same time … like a movie, not just a
  website"): no props, a guitar told in light. Six strings from a bridge of
  light across a sound hole and its rosette (`LAYOUT`, `HOLE`), played by the
  visitor (scenes/Beginning.tsx), over an endless field of strings in depth,
  each vibrating with its band of the music, light travelling along them,
  dust drifting. Every world but the ocean (real footage) is Resonance, lit
  its own way (`MOODS`). The earlier rooms (Chapel, Bedroom, Guitars:
  Martin-style acoustic and deep-red Strat, Concert, Shore) are kept,
  unstaged, and on branch `backup-chapter-ii-sets-2026-12-10`.
- **The strings play in the song** (the treatment, `docs/research/reports/`):
  `audio.playString(i)` tunes the visitor's six strings to the playing song's
  key, as an open chord (root, fifth, octave, third, fifth, octave), and
  places a pluck on the next sixteenth only when it is under 70 ms away and
  the song's pulse is clear. Key, tempo and beat come from an offline
  analysis (`docs/qa/music-map.py` → `content/music-map.json`; re-run it when
  a track is added). With no song playing, standard tuning.
- **The film's string, the keepsake and the credits** (the treatment):
  the progress line at the foot is a living string (`ReelString.tsx`:
  breathes with the music, plays when swept). While the opening film
  plays, Skip film stands at the line's end in the place of its arrows
  (`ChapterReel`, `.reel.is-film`; the artist approved it, 2026-12-17:
  the arrows lay over it, so most of it could not be clicked); in the
  chapters the arrows are there. The notes a visitor plays are
  kept in the browser only (`audio/phrase.ts`); after four in Chapter II,
  Play it back / Keep it (`Keepsake.tsx`: a 4:5 image of the colour portrait,
  whole and untouched at no more than its own size, the phrase, the song,
  the credit and `SHARE_URL`). The closing credits (`Credits.tsx`, from the
  Menu and after the gallery's last work) are built from the manifests:
  works, music (never Kazukii), generated motion with its date, what is
  designed in code, stock with licences, typefaces.
- **Paintings that sing; headphone mode** (the artist approved, 2026-12-10):
  each gallery work has a melody read from its own pixels, left to right
  (`docs/qa/melodies.py` → `content/melodies.json`; the image is only read).
  When the glide settles on a work, `audio.sing()` plays it once as soft
  chimes in the playing song's key and on its beat, from the work's side;
  "Hear the work" plays it again. Headphones (Menu, remembered) place the
  strings and melodies around the listener (HRTF) in a generated room;
  otherwise a gentle stereo pan. Recordings of the artist's guitar replies
  and his voice are briefed in `docs/RECORDING-BRIEF.md`. Nothing plays
  until the files exist.
- **The visitor's hour** (`content/localtime.ts`): Resonance's light is
  tinted by the visitor's local time (dawn rose, day clear, late gold,
  night blue), mixed into each world's own mood; `?hour=0..23` for QA.
- **Music volume** (the artist, 2026-12-10: "a bit loud … maybe 40%"): all
  music (programme and DJ) passes through one `music` gain at
  `audio.volume`, default 0.4, remembered; a slider by Sound in the top bar
  (desktop), in the Menu and the sound panel. The strings, chimes and air
  keep their level, and a meter tap keeps the analyser hearing the music at
  full level, so the visuals answer alike at any volume.
- **The duet and his voice, ready for the files** (`content/recordings.ts`,
  both empty until the artist records them; brief in
  `docs/RECORDING-BRIEF.md`): DUET replies answer a visitor's phrase of
  three notes or more in Chapter II, in the song's key and on its beat;
  VOICE lines (by paragraph of chapter-02.json, read verbatim) are heard as
  their passage appears, the music stepping back under them, with a "His
  voice" switch in the Menu once any exist. Nothing stands in meanwhile.
- **His voice names the Menu** (the artist, 2026-12-10): `NAV_VOICE` in
  `content/recordings.ts`, by chapter or world id; spoken on hover or focus
  after 140 ms (a sweep stays quiet), music dipped a little; follows "His
  voice". Empty until recorded (brief section 3).
- **The watercolour studio** (`Watercolour.tsx`; the artist, 2026-12-10:
  "allowing visitor to create a water color painting"): his line works
  (n05, n34, n11, ink) on white paper; the visitor's wash is painted
  beneath and the work laid over it in multiply, so unpainted it is the
  work exactly. Paints read from his colour works (`docs/qa/watercolours.py`
  → `content/watercolours.json`). Each stroke is wet (soft, blooming), then
  dries into the paper grain with a darker rim and glazes over what was
  there. Undo, Clear, Keep it (PNG with his credit and SHARE_URL; nothing
  leaves the browser otherwise). From the Menu, I create, the ink chapter
  and those works in the gallery.
- **Held back: n09** (cracked skull with flame; `HELD_BACK` in
  content/story.ts): the nnart.co web copy has cut-out damage (grey
  blocks, white squares, coloured specks around every shape) that reads as
  pixelation (the artist, 2026-12-10). Returns when the artist's clean file
  replaces it. Checked: no other work has it.
- **Not built: a live string shared between visitors.** The platform's
  live room admits only signed-in members of the owner's organization and
  invited guests, not public-link visitors; it needs the site's own
  hosting and a small live server.
- **Hosting: becomingnn.com on DreamHost** (the artist, 2026-12-10).
  `.github/workflows/deploy-dreamhost.yml` builds with
  `VITE_SITE_URL=https://becomingnn.com` (canonical and share-card tags from
  `shareCard()` in vite.config.ts; `SHARE_URL` follows it), removes
  nothing (INRI is approved since 2026-12-11) and uploads `dist/` over SFTP
  **only when asked, never on a push** (the artist approved, 2026-12-17: the
  site updates only when he says a phase is ready). The file is on the phase
  branch, not main, so GitHub shows no Run button: `gh workflow run
  deploy-dreamhost.yml --ref <branch> -f mode=test|upload`. `test` (the
  default) builds, signs in and lists what an upload would add, upload again
  and remove, changing nothing; `upload` puts every file but the pages first,
  then the pages (`*.html`, `.htaccess`), then removes what the build no
  longer has, each file written under a temporary name and swapped in, and
  checks that becomingnn.com serves the build. DreamHost's `.well-known/` and
  `.dh-diag` are never touched; DH_PATH must be a site's own folder, never a
  home folder (`.github/scripts/deploy-dreamhost.sh`, tested against a local
  SFTP server). Run `test` before every `upload`. Secrets DH_HOST, DH_USER, DH_PASSWORD, DH_PATH are set by the
  artist in GitHub; never in the repo or chat. Sign-in is by a deploy key
  (`DH_SSH_KEY`, made on the artist's Mac: the whole private file, from
  -----BEGIN to -----END; every run to 2026-12-17 stopped because its first
  line was missing; its public half in `~/.ssh/authorized_keys` on the
  server, for a user with SSH access); the password is the fallback,
  which the server refused from GitHub. `public/.htaccess`: HTTPS,
  no www, types, compression, caching. The claude.ai artifact build (no
  VITE_SITE_URL) is unchanged.
- **No "built with Claude / ChatGPT" credit** (the artist, 2026-12-10:
  "for now"); the generated-motion labels stayed until the artist took them
  off the works (2026-12-20 and 21, principle 4); the credits name generated motion.
  ChatGPT is not named anywhere on the site either ("remove any chatgpt on the
  credits"): its clips are credited with the date only (`content/motion.ts`). Meta AI likewise (the artist, 2026-12-10:
  "yes remove credits on Meta AI"): no AI service is named on the site.
- **Chapter V — The Breaking** (the artist's handoff and treatment,
  2026-12-10): his chemotherapy and recovery, darker by his choice. Text
  verbatim in `content/chapter-05.json` (every line, in order; scripture in
  the King James Version, public domain, chosen as the licensed wording);
  `content/breaking.ts` turns it into 58 beats: a title, then per scene his
  signature typography as a card and his passages, one beat each, paced by
  `breakingTime` (slower than Chapter II) and never behind "Read more".
  Eight scenes designed in code (`gl/sets/Breaking.ts`, symbolic: never a
  real treatment room, body or footage); his eleven new works n38–n48
  (artist upload, 2026-12-10) are the background, as in the story chapters
  (the artist: "make sure the dark artwork is the background … come to
  life like the other stories"): each covers the frame, alive, drifting
  slowly with its heart away from the words, under a shade on the words'
  side (deeper and wider on a bright work: `FOCUS` in
  `gl/scenes/Breaking.tsx`), revealed through an ink or fragment veil
  across the frame (`SCENE_ART`). Add no medical detail, dates or events he did not write.
  Jesus is King is shown in the quiet presence; INRI, approved since, hangs in Chapter IV.
- **Chapter III — Beyond the Interface** (the artist's handoff,
  2026-12-11): his life in design, inside Chapter III (The Creative Soul),
  chapter id `design`, after I explore and before I believe; the artistic
  and musical chapters are untouched. Text verbatim in
  `content/chapter-03.json` (68 paragraphs, every line once, in order), with
  his case studies, directory, disclosure and gateway exactly as he gave
  them; `content/design.ts` makes 64 beats over seven scenes (signature card,
  passages, exhibits), paced by the voice, or `designTime` without it (what is here to touch
  stays ten seconds after the last touch; nothing waits for a tap). `DesignChapter.tsx` is the document:
  each signature statement has its own choreography; the brands are
  monumental outlined Anton lit one by one, each linking to the
  organization's current site; case studies link to NNdesign.co; Mazda has a
  conceptual reconstruction of the comparison interaction (abstract
  vehicles, relative bars, labelled: not Mazda's interface or data); the
  disciplines turn as a helix in depth (a receding plane on phones, flat with
  reduced motion); an original design system to touch (tokens that assemble,
  ARIA tabs, buttons, a validated input, switches, a responsive grid; labelled
  as made for BECOMING, not a client's); the directory by industry (tabs,
  historical projects without links); NN DESIGN. as a dimensional link.
  The opening is the artist's own mock-up (2026-12-11, "My vision for this
  section"; `opening` in chapter-03.json): BECOMING / CHAPTER III / BEYOND
  THE INTERFACE, ART. MUSIC. DESIGN. in Archivo Black on a drawn grid
  (DESIGN. in gold), his figures 15+ years of design and 20+ brands and
  organizations, "Three creative languages. One imagination." and
  NNDESIGN.CO, on a calm black world (`uCalm`); the chapter's accent is his
  gold (#cdb98a) on cream. His tagline ("The intersection of imagination,
  technology and humanity.", the artist, 2026-12-11: "Please add") stands
  under the words in gold Bodoni italic. Short screens tighten (max-height 760px).
  Every external link opens in a new tab. The world is designed in code
  (`gl/sets/Design.ts`, `gl/scenes/Design.tsx`): strings, pigment and grid
  drawing together; an automotive studio floor with light streaks; bold
  colour fields; a calm human light; a corridor of the grid travelled
  through, tokens settling into it; grid lines becoming strings, a waveform,
  ink; the convergence reconstructs Colorful Nirvana fragment by fragment out
  of the moving world (the world shader drawn again with `MASK`). Music:
  Kazukii "Pull" is his direction, coming (`PULL`, missing); until it is
  supplied the chapter plays CloudNone's "Sevilla (Demo 01)" (the artist,
  2026-12-11: "use the new songs I've sent you for now"); "Kazukii" is not shown. NNdesign.co is in the Menu,
  the gallery's closing links and the credits. Never add employer or
  government screens or files. The six case-study links were checked on
  NNdesign.co (2026-12-11; nndesign.co and its builder's hosts are on the
  Becoming environment's network); the organizations' own sites were not.
  **His screens of the work** (the artist, 2026-12-11: "grab screenshots from
  all of the websites I've worked on"): only his own uploads on NNdesign.co,
  shown whole beside the case (`work` in chapter-03.json, `public/design/`):
  Lexus Performance Racing (Monterey Peninsula) and the APS Energy Estimator.
  Not used: the builder's generated images there (`images.remixer.ai/ai/…`:
  Mazda, Bhive, the Lexus hero), CDC's internal dashboards (staff names,
  internal systems), and screenshots of the organizations' current sites,
  which are not his deliverables.
- **His art studio's logo** (the artist, 2026-12-11: "add my logo from the
  website and have it link back to it"): the nnart.co logo (Niels Nielsen,
  Perfect Pixel Design; `assets/brand/nnart-logo.webp`, a mask in
  currentColor), linking to nnart.co in a new tab (`StudioLogo.tsx`): the
  Menu's foot, the gallery's closing words and the credits.
  **His logo, not an arrow** (the artist, on his iPhone, 2026-12-20: "please
  remove all blue button arrows that lead people to my nnart.co website and
  replace with my logo"; the mockup's A chosen, 2026-12-22): an iPhone draws
  the character ↗ (U+2197) as a blue emoji button. Where a link leads to
  nnart.co his nnart.co logo says so: the arrow is gone from `StudioLogo`
  (the logo stands beside the address), and the viewer's "More at the
  studio" has the logo after its words (`StudioSign`; the words keep the
  underline). Every other arrow to another place (NN Design, NNdesign.co,
  the case studies, the organizations' sites, "View the whole work"; both
  editions) is `Arrow` (`Arrow.tsx`): a fine arrow drawn in the words' own
  ink. Never set ↗, or any character with an emoji form, as text again: a
  phone may turn it into a button. Such characters still stand in the NN DJ
  player (⏮ ▶ ⏭) and the navigation's list (▶): not changed, to show him.
- **The navigation** (`Navigator.tsx`; the artist, 2026-12-11: "a sacred
  geometry interface using only typography … a very very intense hud UI";
  "as user hover over each section, have a note play and the marker has
  pulse on it as well"): the opening ends in it (director `onAutoAdvance`;
  "Skip film" opens it too), and the Menu has "The navigation". With
  reduced motion it opens over the Awakening. A HUD in type and hairlines
  only, gold on black: Metatron's cube from the Fruit of Life, a hexagram, a
  dial, a ring of his words, the chapters as markers on the outer ring
  (numbers only on phones). Hover or focus plays the chapter's note
  (`audio.navNote`: the playing song's pentatonic scale, on its beat) and
  its marker pulses; click locks (readout: name and the chapter's own song,
  key, tempo, length from music-map.json); Enter or a second click goes in.
  Scroll, swipe and arrows turn the lock; 1–9 jump; Escape begins at the
  Awakening. his Time We Lost plays under it (`NAV_MUSIC`, `audio.playSong`; the artist, 2026-12-11: "use collapse or time we lost for the main navigation music page"; haunted before); the
  film's gestures are held (`inputHold`). The site's top bar stays above it. **It breathes** (the artist, 2026-12-11: "make the entire page 'Breath'
  something very very cool"): one breath every 16 beats of the song playing
  (about 7 s; `audio.beats()`), else every 7 s; `--br` swells each layer at
  its own depth (`scale`, composed with their turning: the seed geometry
  most, then the word ring, the rings, the dial, the ghost word), the gold
  light at the centre grows (`.nav-breath`), the field of points draws back,
  and as it breathes out a ring of light (`.nav-exhale`) leaves the core.
  Added on top: the HUD's styling is unchanged. Still with reduced motion.
  **The layout** (the artist, 2026-12-17: "we're not using the space on home
  page correctly, the navigation wheel module should be more centered and
  right section is to big. Let's also review spacing and adjust the spacing
  and alignment to add more room and spacing so it's more uniform"; his
  mockups approved: "Build the layout"): `layoutOf` in Navigator.tsx places
  everything from a few measures, handed to the CSS as variables: the top
  bar's margin `--nav-margin` (3.4vw; 5vw on phones) on every side; the
  telemetry and the readout as two columns of one width `--nav-col` (17.8vw,
  220–320 px), hung from one line `--nav-col-top`; the ring on the screen's
  centre from 1100 px wide (`--cx`), sized so the ring, the days and the
  stages fit between the ruler and the foot; the days (`daysTop`) clear of the
  lowest chapters' names and the stages (`consTop`) under them, on the ring's
  axis; the foot (the audio readout, the chapters' line, the guide) on one
  line `--nav-foot`. The readout's first line is TARGET LOCK · 03 / 12 (the
  separate CHAPTER line is gone), its title 30–56 px, its spacing in steps of
  4 px. Where the readout would meet the stages' names (a short phone, a
  chapter's name on two lines), the names step aside as the days do. Phones:
  the ring (its top number 12 px under the ruler), the days and the stages
  above; the readout, the chapters' line, then the logos and the guide in one
  row; over the navigation on phones the guide's 14 s hint stays hidden (it
  covered Enter; the ring prints its own). Positions, sizes and spacing only:
  the HUD's styling is unchanged (the artist: "make sure not to touch the new
  design and sacred geometry styling please, I love that").
  **The guide's voice** (the artist, 2026-12-17: "when a user enters the home
  page I want the voice to say welcome to becomingnn.com - next they'll explain
  how to navigate to my stories in a polite soft woman's voice. Next, when a
  user hover's on the section, the same voice will say a quick summary of that
  section coming from the page content"; the logic, the script, her voice in a
  London accent, her 16 lines and mockup 3 approved the same day):
  `GuideVoice.tsx`, `content/guide-voice.ts`. Her lines are the approved takes
  (a stock voice, never an imitation of his; no AI service named, no label),
  made ready by `docs/qa/guide-voice.py` (`--masters <dir>` encodes new takes as
  96 kbps mono MP3 into `public/guide/<id>-<hash>.mp3`; with no arguments it
  re-times them) with the moment of every word in `content/guide-voice.json`
  (her pauses, and a transcript's word starts where they are sound). The script,
  verbatim: the welcome, the first time the ring opens in a visit
  (sessionStorage `becoming.guideWelcome`), 9.8 s after it opens (4 s with
  reduced motion; never over the film), "Welcome to becomingnn.com." / "This
  ring holds the stories of Niels Nielsen's life." / "Rest on a story to hear
  about it. Click to choose it, and click again to go in." (on touch screens
  "Swipe to turn the ring, and tap a story to hear about it. Then tap Enter to
  go in."), 0.75 s between lines; a visitor who has heard it (localStorage
  `becoming.guideHeard`) hears only "Welcome back to becomingnn.com.". Each
  story (`STORY_LINE`): its name, then his own line from its page. A story
  speaks after the pointer rests on it 600 ms (a sweep stays quiet), on the
  keys, or at once on a tap, and ends the welcome. She speaks through the
  narrator's room and Voice fader, the music dipped to 0.45 (`audio.say`); she
  stops on going in, closing the ring, sound off, the DJ and VOICE OFF, which
  is the Menu's Narrator switch (one switch for all voices); the narrator does
  not read under the navigation. Mockup 3's look: on computers GUIDE (a
  waveform of her voice) and VOICE OFF either side of the seals of the day,
  on their centre line, her words in the stage names' place (15 px, 14 under
  1200 wide), one line of at most 30 em (the whole line, else a sentence,
  else a phrase at a time), each word lit as she says it, held 1.4 s after
  she ends; on phones a strip (GUIDE, the story's name where there is room,
  VOICE OFF) in the seals' place while she speaks, her words beneath. The
  guide's emblem glows with rings while she speaks and the story's marker
  answers with rings. Reduced motion: her words whole, the waveform and rings
  still. The HUD's own styling is untouched.
  **The construction** (the artist, 2026-12-12: "add this to our home page
  navigation as well. Needs to be as detailed as the animation"): the
  opening's sequence as a layer over the figure (`nav-build`), drawn as the
  navigation opens: a compass arm sweeps the first circle, the vesica's
  axis and chord, the Seed of Life, the Flower of Life in its double ring, a
  bright trace running over the figure's own Metatron's cube and hexagram
  (then fading, the figure as it was), the hexagon, a twelve-pointed star, a
  ring of 360 degree ticks swept in between the dial and the outer ring, the
  golden spiral. Its stages are named under the ring as they draw
  (`CONSTRUCTION`, `.nav-construct`, two rows of four, I PUNCTUM … VIII
  SPIRAL · φ, on the ring's axis; under 1100 px wide, clear of the sites'
  logos). Then it stays, faint, turning
  with the figure and breathing with it (`--br`). Reduced motion: drawn
  whole, still. The HUD's own styling is untouched.
  **The Seal of Solomon** (the artist, 2026-12-12, after research into
  Solomon's symbols: "begin adding the Solomon Symbols"): the hexagram, in
  the opening and in the navigation, is drawn as the seal: two triangles as
  bands (light edges, the ground between), interlaced over and under at
  their six crossings (`src/solomon.ts`), within a double ring; the stage is
  named VI SEAL OF SOLOMON. Next candidates, each for his review: the
  Temple's measures (the cube of the Holy of Holies, 1 Kings 6:20; the 1:2
  porch; the 3:1 house), the pillars Jachin and Boaz (1 Kings 7:21),
  Solomon's knot. Not the grimoire "pentacles" of the Key of Solomon
  (magic diagrams, 15th–16th c.): kept off the site. **The seal of the day** (the artist, 2026-12-12: "a new seal everyday that shows
  as part of the sacred geometry navigation and the earlier days as well"; "the start in the middle
  would be replaced with the actual Solomon signs"; "Use actual Hebrew words in the lettering band";
  then his direction "Solomonic Sacred Symbolism": engraved circular seals, gold on black, reverent,
  never occult, never presented as objects of power, grounded in Christ): `seals.ts`,
  `DailySeals.tsx`. The navigation's gold star gave way to the day's seal (`SealMedal`): a figure of
  Solomon's from Scripture drawn by its measures (I the Seal, Song of Solomon 8:6; II the House, 1 Kings
  6:2; III the Oracle, 6:20; IV Jachin and Boaz, 7:21; V the Molten Sea on its twelve oxen, 7:23; VI the
  Cherubim, 6:27; VII Solomon's knot, Ecclesiastes 3:11), within a band engraved with the whole verse
  in Hebrew (consonants as written, copied from the Westminster Leningrad Codex, Open Scriptures Hebrew
  Bible; never composed), set in Frank Ruhl Libre (OFL, Hebrew subset), a light travelling round it,
  the band drifting; its English name and reference curve beneath; the faint geometry behind it and the
  chapter's number over it; drawn at the construction's sixth stage (now VI SEAL OF THE DAY). One seal
  a day from `SEAL_EPOCH` (the visitor's calendar; `?seal=<day>` for QA), then round again;
  day 1 is the day the first zip carrying the seals is uploaded (the artist: "set day 1 to upload
  day"; set it when that zip is built, never after); the verses stay whole, the divine name included
  (his word); the days
  under the dial (`SealDays`): earlier seals small and finished, today's lit, the rest an empty ring;
  hover, focus or tap shows one at the centre (its KJV verse in the button's name). The row steps aside
  where the readout would meet it (short phones, a two-line chapter name). The opening keeps the
  hexagram. Next, at his word: I believe, The Breaking, opening moments, around his Christian works.
  **I believe's seals** (the artist, 2026-12-12: "Yes, start the I believe seals"; "Original language";
  "Cards and scripture"; `FaithSeal.tsx`, `content/originals.ts`): an engraved seal in gold hairlines
  (rings, a dial of ticks, a quiet compass within) whose band carries the verse in the tongue it was
  first written in: Hebrew consonants from the Westminster Leningrad Codex for the Old Testament (Psalm
  34:18 is 34:19 in the Hebrew numbering; 1 Samuel 16:7), Greek capitals without accents from the
  Nestle 1904 text (public domain) for the New; copied, never composed; the KJV's underlying Greek
  differs in places (1 John 4:19 has no "him" in Nestle). Fonts: Frank Ruhl Libre and EB Garamond
  (Greek capitals subset), both OFL. Behind each section card's number (`.fth-numwrap`, sized by the
  number, the section's first scripture) it opens as ink from the centre when the card arrives; beneath
  every scripture passage (its own verse) it returns larger and fainter, held to the words' side, clear
  of the work. It turns slowly (240 s) and a light travels round the band (14 s). Decorative
  (aria-hidden). Editorial: drawn whole, turning; reduced motion: still.
  **The Breaking's seal** (the artist, 2026-12-12: "move on to The Breaking seals"; `BreakingSeal.tsx`):
  one engraved seal, in aged bronze, behind his signature on every scene's card (`.brk-sigwrap`), its band
  Psalm 34:18 in Hebrew (לנשברי־לב, "the broken of heart"). It follows the chapter: whole in I; cracked in
  II; broken further in III–V, its five pieces drifting apart, a dark crimson in the fissures; at VI, the
  quiet presence, the pieces close and gold runs into the cracks; whole in VII and VIII with the gold
  seams showing (never "restored": his words, "I wish I could tell this story from the other side of
  complete recovery"). Beneath the scripture the mended seal carries each verse in turn, as it is read
  (Psalm 34:18 in Hebrew, 2 Corinthians 12:9 and Matthew 11:28 in Greek; 5 s each). Performance: the
  pieces are separate SVG layers moved by the compositor (transform, rotate), drawn once, with no
  travelling light while broken; only the seal on screen gets layers (`will-change`). It leaves with his
  words. Reduced motion and editorial: each scene's state, still.
  **The way out of the opening** (the artist, 2026-12-12: "Do both today", opening moments; his direction:
  seals as "portals or transition devices"): at 22 s (`PORTAL` in Intro.tsx) BECOMING and the tagline
  sink back, the portrait and its geometry dim, and the seal of the day (`SealMedal`, the navigation's own,
  drawn quicker: rings, Hebrew band, figure, name) draws itself at the centre over a rising sound; at
  about 23 s it opens towards the visitor (scale 7, fading; no flash) and they pass through it into the
  navigation, whose heart is the same seal. The sequence is 24 s (`FILM.titleSequence`, was 22), so the
  title keeps its full hold. The rest of the opening is untouched.
  **Around his Christian works** (the artist, 2026-12-12: "move on to the Christian artwork seals"): in
  the gallery, behind the words of his works of Christ, the cross and prayer (`SEALED` in App.tsx: n02,
  n04, n07, n08, n21, n22, n29, n32, n34, n35, n50), I believe's engraved seal (`FaithSeal` kind
  'gallery'), its band Hebrews 13:8 in Greek, the verse of his own declaration (no verse paired with a
  work by us). It opens as ink when the glide settles, turns slowly, a light passing round it, and travels
  and fades with the page; never over the work (on tall screens it stays within the words' band). Not
  the lions or skulls (symbolic), his wax seal n51 (a seal already) or J Barrera's drawing (n60). In I
  believe and The Breaking his works already stand under the scripture's seals.
  **Solomon's Temple** (the artist,
  2026-12-12: "Yes on all of the above … go deep on this for my Bible
  theology aspect"; `Temple.tsx`): at I believe's title, in the column of
  light (wide screens) or above the title (tall), drawn as an architect
  draws, once the chapter card has cleared (`becoming:card-clear` from
  ChapterCard) and the curtain has lifted (on a link straight to I believe
  the card plays under the curtain): the plan by its measures (1 Kings 6:2–3, 6:16–17: the porch
  20 × 10, 1 : 2; the house 60 × 20, 3 : 1; the holy place 40; the oracle
  20, a cubit grid every five), then the oracle raised as a cube in
  perspective, twenty cubits every way, overlaid with gold, and 1 Kings
  6:20 beneath in the King James Version, at his word (an added verse,
  not from his handoff). Measures only: no imagined façade or furnishing.
  The title holds 16 s (was 10) so the verse is read. Short phones: the
  drawing alone. Editorial: drawn whole above the title.
- **The design system, to touch, with its own audit** (`SystemDemo.tsx`,
  `a11y.ts`; the artist, 2026-12-11: "truly interactive … interactive
  states … accessibility / wcag / AA / AAA … show that the site passes … as
  proof"): Foundations (pick a token: contrast on ink and paper), Components
  (click or focus any part: role, name, size against 24/44 px, text
  contrast, measured from the live element), States (a component held in
  each state; focus ring contrast and width), Responsive (a page reflowing
  in a frame from 320 to 1280 px), Accessibility (an audit of the page run
  live in the visitor's browser: 1.1.1, 1.3.1, 1.4.3, 1.4.6, 1.4.11,
  1.4.10, 2.1.1, 2.4.2, 3.1.1, 2.4.4, 3.2.5, 4.1.2, 2.5.8, 2.5.5; what a
  browser cannot measure is listed apart as reviewed, never counted). Claim
  only what it measures. Fixes it found: The Beginning's accent #b0532a →
  #9a4521 (3.3:1), the gallery's NNdesign link announces its new tab, the
  frame's controls have 44 px hit areas.
- **The guide** (`Guide.tsx`; the artist, 2026-12-11: "a little interesting
  bot helper that helps guides the user through the stories … very unique
  and very intuitive"): a drop of living ink at the frame's lower right, in
  the chapter's accent, breathing with the music; its eyes follow the
  pointer, look up as a passage arrives, and blink; it hums the chapter's
  note (`audio.navNote`) when touched. Opened: the chapter and its world or
  scene, the passage, the chapter's own hint (`interaction`), Back / Next,
  "Somewhere new" (the next chapter not yet seen), a trail of chapters seen
  (localStorage `becoming.seen`, 44 px targets) and The navigation. It says
  nothing of its own (names and hints from the content only) and no AI
  service is behind it. Resting 14 s on a passage, it offers the hint once.
  It appears on the opening film once the visitor is in, and over the
  navigation (`atNav`: in its free corner above the HUD, z 29, on the HUD's
  foot line at its margin, on phones in the row of the logos; the HUD's own
  styling untouched; its panel gives the ring's instructions; Escape closes
  only the guide). Made more visible at the artist's word ("make it more
  visible … a bit bigger"): 72 px (60 on phones, 50 over the navigation on
  phones, clear of Enter), a halo breathing out of it, "GUIDE" beside it on
  wide screens, and once per browser "I'm your guide. Tap me any time."
  (`becoming.guide`; never over the navigation). A plain background before
  the color-mix one for iOS before 16.2.
- **The guide redrawn in sacred geometry** (the artist, 2026-12-12: "more
  modern … match sacred geometry style but still … match colors for each
  story"): the drop of ink became an emblem in the navigation's language
  (`Emblem` in Guide.tsx): a dial of ticks and a dashed ring turning slowly,
  a hexagram turning the other way, the Seed of Life breathing with the
  music, all hairlines in the story's colour (`--g`) on a dark disc lit from
  within; its eye is a point of light at the centre that drifts toward the
  pointer and looks up at arriving words. **Calm** (the artist, 2026-12-12:
  "decrease size … slower movement - floating … the circle around it glow
  more … calm and peaceful - graceful and elegant"): 58 px (50 on phones,
  46 over the navigation on phones), no blink or ripple, the whole emblem
  floating a few pixels over 11 s, the dial turning in 240 s and the
  hexagram in 180 s, eye and music level eased slowly (0.035, 0.03), one
  soft glowing ring breathing out over 9 s. The panel, offer and label are
  square-cornered with brackets in the story's colour; "Somewhere new" is the
  story's colour lightened for dark type (6.9:1 or more measured). Same
  behaviour, falling and forming (gently) as before; still with reduced motion.

- **The chapter cards, the drop as the way between chapters, the journey
  and the opening mark** (the artist, 2026-12-11: "do all 4"):
  `ChapterCard.tsx`: on a move to another chapter the guide's drop leaves
  its corner (`.guide-drop.is-falling`) and spreads across the frame as ink
  in the next chapter's colours, droplets ahead of it; the chapter's number
  lands on the playing song's beat (`audio.pulse()` from music-map.json,
  every other beat for fast songs, 0.6 s with no song) with its note, the
  name a beat later, a hairline on the next; the ink draws back into the
  corner and the drop forms again (`is-forming`). Only the chapter names;
  aria-hidden; never with reduced motion. `journey.ts`: "Keep your journey"
  (the guide, once two chapters are seen; the gallery's closing links) makes
  a 4:5 poster: the colour portrait whole and untouched, the chapters as a
  ring joined in the order seen (`becoming.seen`), notes played, minutes,
  the song with its own artist, the credit and `SHARE_URL`. The opening mark
  (`.curtain-mark`, `Curtain` in App.tsx): since 2026-12-21 his logo
  revealed by line draw ("His new mark", **The reveal**), its light then
  travelling round it until the stage is ready; the curtain stays at least
  `CURTAIN_HOLD` (4.6 s) so it is drawn whole. Credits on keepsake and journey images
  read "Artwork by Niels Nielsen, shown unaltered. Music credited to its
  artists." (guest songs are not his).
- **His uploads of 2026-12-11 in the gallery** (n50–n59, `COLLECTION`,
  each with a life recipe and acts): the crown of thorns in gold, the seal,
  the airship, Breath in Life, the geisha (a cut-out), the Polynesian
  poster (shown by `crop` without the wall it was photographed on), the
  ship in the storm, Volume #3, the fox masks, the whale in her hair.
  Wolves in sheep's clothing was already n33 (the same file). A
  pencil drawing of Jesus with the crown of thorns signed "J Barrera 2017",
  shown since the artist's word (2026-12-11: "yes it can") as n60: in the
  gallery and in I believe at Ephesians 2:8 (treatment 'print': the graphite
  toned warm, its paper sinking into the dark; 'gold' inverted his face). The
  credits name it as signed ("signed J Barrera, 2017, shown with
  permission", `signed` in COLLECTION), since the site otherwise says every
  work is his.
- **I believe lingers** (the artist: "the words … disappear way to fast"):
  a wheel or swipe is held 4.5 s after its words arrive (`LINGER` in
  director/input.ts; keys and buttons always move), and the leaving words
  fade upward over 1.4 s, visible until they have gone.
- **The Breaking opens in the dark** (the artist, 2026-12-11: "it needs to
  be dark / black with some imagery behind it that reflects the emotion.
  Using light colors for that beginning section isn't good"): scene 0's world
  (`gl/sets/Breaking.ts`) is nightfall over the desert, a storm moving in,
  the last ember on the horizon, black mesas, light swelling softly in the
  cloud (never a flash); his bright road painting (n41) stands under a dusk
  over the whole frame (`DUSK` in scenes/Breaking.tsx; the work unaltered
  beneath). The navigation and the design chapter's styling stay as they are
  (the artist: "I love that").
- **His mark through the site** (the artist, 2026-12-11: "use my logo not
  the poster art" for the shared link; "make my logo animated through the
  entire website … cool effects using my logo so it actually integrates into
  my art"): the share card is `public/share-card-seal.png` (1200×630, his logo in
  his gold with a soft glow on black, made by `docs/qa/share-card.cjs`;
  `shareCard()` in vite.config.ts). In the masthead (`.brand-mark`,
  typography.css) a light travels round the mark every 6 s (since
  2026-12-21 once it is drawn: **The reveal**; his first mark,
  three-fold, also turned 120° per chapter and on hover; since 2026-12-20
  the mark has letters and stays upright). The seal (`.seal` in App.tsx): on the Awakening,
  the story chapters and The Breaking's works, his mark is drawn (by line
  since 2026-12-21) into the top right of the work and blended into it
  (overlay on the whole group, since a fixed element blends as one: it
  takes the paint's own colours, embossed by a hairline shadow), a light in
  the work's tone passing through it every 9 s; never in the design chapter
  or over the navigation. The chapter cards draw the mark above the number.
  Reduced motion: still, drawn whole. **No glitch on his logo** (the artist,
  2026-12-20: "Needs to be elegant not glitchy … Don't want glitchy affect
  for the logo"): NNdesign's cyan and pink ghosts, which tore through the
  masthead's mark and the opening mark since 2026-12-11 at his "yes", came
  off both (`.mk-ghost` and its rules are gone from App.tsx and
  typography.css). The NNdesign emblem on the navigation keeps its own
  (`.nav-brand-ghost`, keyframes nav-glitch-a/b in App.css): it is another
  logo, with nndesign.co's own effect, and the HUD is not touched. The
  guide's colour follows the story (`content/tone.ts`: the work's most vivid
  colour, each Chapter II world's light).
- **His logo** (the artist, 2026-12-20: "let's bring in my new logos for
  the website now and get the new logo into both versions"). **Since
  2026-12-22 his BNN Monogram Collection: five seals, one a day.** He sent
  the board of the five ("I'll want to have all of these used on various
  days of the week") and then their files; the mockup of the five in both
  editions was approved: "Build five logos". One monogram on five figures:
  Hexagonal seal, Merkaba, Seed of life, Vesica piscis, Eightfold compass.
  Before them, each in turn: 01 Seed of his fine-line marks (never shown),
  his Four Sacred Seals, his Hexagon and Star (2026-12-21 to update 34);
  all kept in `archive/logos/`.
  **The drawing.** `docs/qa/marks.cjs` reads his gold and black SVGs in
  `archive/logos/BNN-Monogram-Collection/` (a strict reader: it stops at
  anything it does not know; `--check` fails when drawings.json is not what
  they give) and writes `src/mark/drawings.json`, all the site knows of
  them. The figures are his shape for shape, a weight per line. His upright
  and level lines are there too: his SVGs paint them with a bounding-box
  gradient that no browser can lay on a line without width, so a browser
  leaves them out; his PNGs show them. **His letters are redrawn**
  (`docs/qa/logos/monogram.cjs`): in his files they are a trace of a
  picture (rippled outlines, two broken feet), so the same letters, on his
  measures, are twelve rails, each one stroke of one width; the metal and
  its dark edge are the same rails, wider. The stars, the drop and every
  colour are his.
  **Three levels** (`detail` in `mark/Mark.tsx`): 'Desktop', his own
  drawing, for the opening and the share card; 'Mobile' in both editions'
  top bars (48 px, 40 on phones), the edition's Menu (`.edm-mark`) and the
  chapter cards; 'Tablet' for the seal pressed into a work. The small two
  have heavier lines and letters 11% larger, and leave out his rings and
  dots of 12 units or less (and the Vesica's two short lines that carry a
  dot): "Please retain the logo lines for the mobile version"; "the monogram
  isn't clear at all on smaller sizes". A level changes only at his word.
  **Gold on black only** (his words, 2026-12-21): his gold where the ground
  is black, his black on paper. `Finish` in Mark.tsx puts both finishes'
  gradients in every copy; each part's paint is `var(--mk-line | -edge |
  -metal | -rail | -gem | -shine, <its ink>)`, and the svg's own style names
  those as `url(#…) var(--mk-gold)`, so they hold only where a place sets
  `--mk-gold: currentColor`. In ink the lines and the metal are
  currentColor, and his greys on the rails and the gems are white laid
  thinly over it, so they suit any dark ink. The addresses stand only in
  style attributes (WebKit finds `url(#id)` from a stylesheet against the
  sheet). It is on in the opening (`.curtain`); the exhibition's top bar where its
  ink is light (`.masthead.is-gold`: `lightInk(palette.ink)`, or Chapter
  II); a chapter card on a dark card (`.cc.is-gold`); the edition's bar over
  a black or night story and while one turns or is zoned dark (ed.css).
  **Both top bars are always white on dark** (the artist, 2026-12-23:
  "Always white", from a mockup beside the gold): `--mk-gold` still says
  where the metal shows, and Reveal.tsx gives the `bar` cut his white
  finish. In the exhibition the light round it is white there too
  (typography.css). On paper it is his black, as before; the chapter
  cards keep his gold.
  **Gold by day, white by night, in the way in** (the artist, 2026-12-23:
  "maybe we can use white at night and gold during the day on rotation";
  the white approved from a mockup beside the gold): from 20:00 to 5:00 where
  the visitor is (localtime.ts's own night), the opening and the heart of the
  rose window show the day's logo in his white, else in his gold; both read
  `NIGHT` in turn.ts, once as the page loads. The window's whites are
  `public/house/seal-white-<n>.webp` (`docs/qa/house-logos.cjs`: the sacred
  seals' lines heavier, dimmed so BNN does not burn away). `?hour=0..23` for QA; `VITE_NIGHT=turn` in his review preview
  gives white, then gold, by turns at each visit.
  `flat` draws it in one colour, without the metal, so BNN still reads: the
  seal (it blends with the paint) and the lights that travel round the logo.
  **The turn** (`mark/turn.ts`): `MARK_EPOCH` is day 1 at the visitor's
  local midnight (24 December 2026, as on the mockup; if the upload falls on
  another day, set it to that day before the zip is built, then never move
  it), `MARK_DAYS` 1, counted by the visitor's own calendar as the seal of
  the day is; one logo for the whole page, chosen as it loads; before day 1
  the turn runs backwards. `?mark=<n>` for QA.
  **The share pictures** cannot follow the days and keep 01 Hexagonal seal
  (`SHARE` in marks.cjs): `share-card-seal.png`, and `share-seal.jpg` for
  the room and Chapter VI. New names each time they change: the CDN keeps a
  picture by its name.
  **To change the logos:** his files in a folder of `archive/logos/`, named
  in marks.cjs (`DIR`, `LOGOS`), `node docs/qa/marks.cjs`, the three share
  scripts with new names, then the check below. Not drawn, each shown to him
  in place first: the BNN Side by Side packs, the BNN Metallic pack (19
  seals), the Sacred Symbols pack (nine figures without letters).
  **The reveal** (the artist, 2026-12-20: "please create new logo animation.
  Needs to be elegant not glitchy. Use intricate line draw or something that
  will reveal the logo. Don't want glitchy affect for the logo"; its mockup
  approved 2026-12-21, "Approve reveal build"): his logo drawn as by compass
  and rule, then standing exactly as Mark.tsx draws it. A point of light at
  the centre; the ring round the letters swept, then every circle by a
  compass, every frame ruled from the axis both ways; the nodes closed in
  turn; the letters' rails drawn, their metal grown round them, his stars
  and the drop last. `mark/reveal.ts` plans it from his drawing alone (in
  what order, from where and how fast; nothing in the drawing changes);
  `mark/Reveal.tsx` draws it (a holder `.rv`: the logo still, under the same
  logo being drawn, then the place's light as children; `play` counts the
  drawings: 0 waits, the logo unseen, and each new number draws it afresh);
  `mark/reveal.css` moves it. Its cuts (`CUTS`): **the opening** (`hero`: the `'Grand'` level, his letters in their ring, with the sacred
  seal turning behind them, below; 5.6 s, with the compass's arms (only where the browser registers
  custom properties, `CSSPropertyRule`: elsewhere a ring is drawn by its pen
  alone, as the seal's are), the pen's points of light and the figure first
  drawn through the letters' place; a bloom as it is whole, the name as it
  ends, then a light round its line work, `.rv-orn-light`, only while the stage
  is late (a curtain that lifts before the light is due, 1.1 s after it is drawn, drops it:
  `light`); the curtain's line goes with the curtain; `Curtain` in App.tsx, which holds the curtain `CURTAIN_HOLD`, 6.2 s, counted from
  when it is shown: the exhibition's first page or a visitor coming to it
  from the edition in place); **the seal** (`seal`: Tablet, 2.4 s, its
  shadow and its imprint in step; `Seal` in App.tsx, a second after its work
  is seen; a work arrived at with a chapter card, a second after the card has
  cleared (`cardOver` and `becoming:card-clear` from ChapterCard, at most
  8 s), since the card covers the seal; 2.2 s if it was put there under the
  curtain; its plan made while the page is idle, `warm` in App; its light in
  the work's tone from 3 s after); **both top bars** (`bar`: Mobile, 1.9 s; the
  exhibition's a second after the page arrives, as the curtain's last edge
  leaves the bar, its light 0.8 s after the drawing; the edition's in ink
  0.2 s after its fonts are in, its plan made while they load, never in a
  frame of its arrival); **the chapter cards** (`card`: Mobile, 1.3 s, drawn
  on the ink: from `max(first − 0.5, 0.65)` s, `INKED`, when the ink has
  passed under the logo's place at every size checked, at least half a second
  before the number lands; its plan made while the page is idle, `warm`).
  The curtain's hold counts in the stories that read themselves: a link
  straight into one keeps its first passage's whole reading time, counted
  from the curtain's lift (`arrived` in App.tsx), the Temple is drawn after
  the lift (FaithChapter's `arrived`), and the stage's 7 s fallback counts
  from when the exhibition is shown, not from the edition's first page. The edition's Menu mark (`.edm-mark`) stands still. Without
  motion (reduced motion, or the Menu's Motion off) the logo stands and no
  light moves; turned on later, a top bar draws at once and a seal a second
  later. The NNdesign emblem keeps its own glitch (another logo).
  **Its rules**, each found on the mockup in Chromium and WebKit: nothing in
  the drawing animates opacity or transform (paint opacity, `visibility`,
  stroke width, the registered `--rv-a` / `--rv-o` where `CSSPropertyRule`
  exists, `.rv-prop`); rings on his `<circle>` by one circumference of dash,
  offsets positive, fill `backwards`; the drawn logo and the still one
  change places in the same frame by a `2ms step-end` animation with its
  keyframes at `50%, to` (Critical implementation rules); a part grows or
  comes from a keyframe that names no end, so it stops on its own value;
  unseen until drawn (`.is-wait .rv-still`). reveal.css loads before App.css
  and typography.css (ChapterCard imports it first), so a light's rules
  elsewhere need two classes to pass `.nn-mark`'s.
  **The lights' room:** a CSS mask cuts at its
  element's box, glow included, and the logo reaches its box's edge, so each
  light (`.bm-light`, `.seal-light`, the cards' `.cc-light` in App.css) lies
  over the logo absolutely, `--room` larger on every side, its logo inset by
  the same padding (`box-sizing: border-box`). In the flow with a negative
  margin, WebKit grew the logo's box (the seal's and the cards' logos drawn
  20 px low) where Chromium did not. The opening's light (`.rv-orn-light`,
  reveal.css) keeps the mockup's own rule, in the flow (`margin: -30px;
  padding: 30px`): checked in WebKitGTK, the curtain's logo keeps its box
  (the drawing's end and the still logo: one box, 0 differing pixels). A new
  light takes the absolute form.
  **The gold light behind his black logo** (the artist, 2026-12-23: "we'll
  need to have a glow behind the bNN so it stands out more"; of two on a
  mockup, "Gold light"): on the edition's paper, in its top bar and Menu, a
  gold gradient lies over the figure and under the letters (`Glow` in
  Mark.tsx, a plain gradient, no filter). `--mk-glow` (ed.css) shows it only
  where the logo is black; it goes where `--mk-gold` turns the logo white. In
  the drawing it comes up, by its paint, as the letters fill.
  **The five sacred seals** (the artist, 2026-12-23: "extremely intricate
  sacred symbol designs around it"; "Approve all five"; "very very beautiful
  animated for each of those as well"; "maybe have sacred symbol behing BNN
  rotate 3d styling or something super unique"): one round each of his five
  logos, only where the logo is large: both openings and the heart of the
  rose window. His simpler seals stay where it is small (at 48 px the
  engraving fades). `docs/qa/logos/sacred/make.py` (numpy, scipy, shapely)
  works them out by compass and rule, checks every weave and writes the
  artwork (`archive/logos/BNN-Sacred-Seals`) and the site's data
  (`src/mark/seals/<n>.json`, 13 to 31 KB gzipped, only the day's loaded).
  `mark/Ornament.tsx` draws them on two canvases behind his letters, which
  stand still: each part turns in perspective on its own axes (`POSES`) as it
  is drawn, slows, and locks flat into the approved seal. The end is the
  approved drawing exactly, but for a finest line of 0.66 of a pixel. With
  reduced motion there is no curtain, and the window's seal is still.
  **To check it** (after new logos or any change to the reveal):
  `docs/qa/reveal/` (a page of the places alone, `/docs/qa/reveal/?place=`,
  served by the dev server, never built; how to run each tool in its
  header): `seek.cjs` pauses each place at its moments and pictures its end
  against the still logo (`compare.py`: 0 differing pixels; `NOPROP=1`, as a
  browser without registered custom properties), `live.cjs` samples every
  frame of the real site live (`sampler.js`: never both logos, neither, or
  the still too early), `safari.cjs` does both in WebKit. Every place, every
  logo (`&mark=1..n`), both engines; `&black` and `&ink` show the bars and
  the card on the other ground.
  Checked for the five seals (2026-12-22): every place, every logo, on both
  grounds: the end equals the still, 0 differing pixels, in Chromium (the
  opening also with `NOPROP=1`) and in WebKitGTK; live in the exhibition and
  in the edition (computer, phone, reduced motion), no fault; the turn in 8
  time zones over 1500 days, no fault. Not seen on a real iPhone yet. A
  picture of a finished build taken by a script must be new: a leftover one
  shows the logo before.
  **Next, each mockup first:** Temple Axis (05 of his fine-line marks) as an
  animated ornament in the background designs (the artist, 2026-12-20).
- **Chapter IV — I believe** (the artist's handoff, 2026-12-11: "BECOMING /
  I BELIEVE / Faith. Grace. Redemption. Eternity."): text verbatim in
  `content/chapter-04.json` (eleven sections, every line once, in order;
  scripture in the King James Version as he quotes it; the handoff's last
  reference was cut off at "Hebrews 13:" and reads Hebrews 13:8, confirmed
  by the artist, 2026-12-11). `content/faith.ts` makes 94 beats: the
  title, then per section a card (his number drawn in light, the name, his
  heading) and his passages; a passage ending in a citation is set as
  scripture, runs of short lines as a litany; paced by `faithTime`, slow,
  with the I believe wheel hold (`LINGER`). `FaithChapter.tsx` is the
  document (replaces the Phase 01 story layout for this chapter; the WORKS
  copy is kept, unrendered). The stage (`gl/scenes/Faith.tsx`, sharing
  `scenes/told.tsx` with The Breaking): the title and every card stand in a
  world of light designed in code (`gl/sets/Faith.ts`: a column of light,
  six strings, a cross of light, falling light, a blue silent night, wings,
  a beating heart, rising embers, pigment into light, an endless dawn,
  unbroken rings, a sunrise), then one of his faith works covers the frame
  under the words, alive; his works of Jesus throughout (the artist: "you
  can also use the jesus artwork as well"). **Treated works** (the artist:
  "use those images as backgrounds and give them treatments … I don't just
  want square images next to the stories, that looks horrible"): The
  Descent, the watercolour Jesus, The Resurrection, the Lion of Juda (n49)
  and his own file of the dove and crown (n34) fill the frame through
  `gl/scenes/treat.ts` (`TREAT` in scenes/Faith.tsx): the work larger than
  the screen where needed, its edges dissolving into a softened wash of its
  own pixels, and a treatment of light: 'night' (blooming lights, slow rays,
  grain), 'wash' (its colours bleeding over paper) or 'gold' (ink as gold
  lines on black, a light passing along them) or 'print' (graphite toned warm). Colour and light only:
  nothing displaced, faces and lettering keep their drawing. This replaces
  the hang mode (works whole beside the words), which he rejected. His
  uploads of 2026-12-11 stand at the scripture: his seal with the Star of
  David (n51, treated) at 1 John 4:19, his crown of thorns in gold (n50,
  treated; his file had a transparency checkerboard baked into its pixels,
  set to black around the splatter) at Psalm 34:18, and his own full-size
  gold crucifix (n22, replacing the web copy) at 2 Corinthians 12:9. INRI (approved by
  name) stands at Romans 5:8. The watercolour Jesus he sent was a photo of a
  screen; the web copy (n04) stays until the original file. Jesus is King
  gathers out of fragments for the declaration. "You Found Me" (Kazukii)
  is his direction, not supplied; the programme plays on.
- **Beyond the Interface, a world made of code** (the artist, 2026-12-24: "need to really re think that section from the
  beginning of the story til the end"; "even more intense visuals and intense UXUI elements"; his tools and his Pirates
  of the Caribbean work to be highlighted; the moving mockup approved: "Approve the direction"; the build approved the same day: "Approve the story"; update 45, built from 2efc82b).
  The exhibition only: the editorial story is unchanged. It replaces the chapter's world and exhibits described above
  (64 beats, `gl/sets/Design.ts`, now unstaged; the framed screens and the conceptual Mazda comparison are the editorial
  edition's code only). Every one of his 68 paragraphs, signatures and exhibits stays.
  **Files:** `gl/code/world.ts` (the world: `go(view, lay)` for each beat, its scenes in `GO`), `tiles.ts` (the page of
  characters that forms his pictures, strings and names), `things.ts` (the emblem in depth, the circuit, the Pirates
  site, the kiosk's rings), `pictures.ts` and `a/` (his own screens: `docs/licences/interface-screens.md`);
  `content/design.ts` (`VIEWS`: what each beat shows; 66 beats); `content/craft.ts` (his tools, a line of code for each);
  `design/hand.ts` (how the words and the world talk: what is lit, where the words begin, what the hand does);
  `DesignChapter.tsx` and `design/design.css` (the words, scoped to `.is-gl .ch-design`).
  **The hand:** `.dx-hands` takes a tap, a press and a drag sideways; up and down still moves the story. A beat being
  used waits ten seconds after the last touch (`hand.touched`, App.tsx). **Phones:** the world ends where the words
  begin (`hand.top`, measured). Any label put inside a `.dz-passage` needs `data-unspoken`, or the narrator loses the
  passage. The snippets are illustrations of each tool: never say a client's project was built with one.
  **QA:** `docs/qa/design-walk.cjs` (any beat, any size). Notes: `docs/research/research_notes/interface-world.md`.
- **Chapter III in black and gold** (the artist, 2026-12-11: "black
  background with gold fine lines … very very bold"): every scene of the
  design world (`gl/sets/Design.ts`) is black ground with its forms drawn as
  bright gold lines (a final grade by luminance; no area glows, washes or
  spots; the pigment as fwidth contours, the tokens outlined), and the
  chapter's coloured accents in App.css (`.dz-*`) are gold. The design
  system's own token palette (SystemDemo) keeps its colours, since the audit
  measures them. The convergence's work keeps its own colours.
- **His sites by their logos on the navigation** (the artist, 2026-12-11:
  "add my logo's maybe down bottom left of the navigation page and also on
  hover add a hover tone"): `.nav-brands` in Navigator.tsx, bottom left
  (above the audio readout on wide screens; a 24 px row under the scrubber
  on phones): his signature → nnart.co, the NNdesign emblem (his own file,
  2026-12-11, `assets/brand/nndesign-emblem.webp`) → nndesign.co, new tabs.
  Hover or focus plays its own note (`audio.navNote` 5 and 7), lights it
  gold with a glow and passes a light over it (a currentColor base under the
  light, since the light alone covered only part of a logo and cut it off).
  The emblem carries nndesign.co's own effect (the artist: "want the same
  animation on this website"): cyan #00e5ff and pink #ff2e97 ghosts in
  screen blend tearing in clip-path slices every 5.5 s (fast on hover, with
  a shake), floating 4 s and glowing 3 s. nnart.co's logo is his signature
  (Niels Nielsen, Perfect Pixel Design, `nnart-logo.webp`, the logo nnart.co
  itself uses; the artist, 2026-12-11: the mark and signature were the wrong
  way round). Its animation (the artist: "create an animation for that one
  also"): every 8 s a stroke of gold ink writes along it (`--ns-p`), and on
  hover the signature is written again. His own mark stays in the
  masthead. Reduced motion: still. The HUD's
  own styling is untouched.
- **The hearts beat** (the artist: "add animations to the heart beat in the
  images"): life recipe effect `beat` (`heart()` in `content/life.ts`;
  life.frag k==7) swells and lights the heart in n42–n48 on a lub-dub
  envelope (`audio/heart.ts`), the same clock as the chapter's heartbeat
  sound. Reduced motion and `?life=off`: still.
- **The Breaking's sound** (the artist: "kazukii mellow tracks … this needs
  to hit real real hard"): `audio/breaking.ts` keeps the programme to the
  mellow songs (`BREAKING_MUSIC`: I Tried, haunted; `audio.keepTo`), shades
  the music per scene (`audio.setShade`), and adds a synthesised heartbeat
  (slowing to near silence in "the weight of being strong"), a low drone, a
  swell and hit on every card, and a rising chord for "I am still here /
  creating / becoming". Collapse (his direction) opens it, supplied
  2026-12-11; "You Found Me" is coming, nothing stands in for it.
- **Want Me To, Time We Lost, Collapse** (his Kazukii songs, supplied
  2026-12-11, credited to Niels Nielsen): in `TRACKS` by key; Time We Lost
  is the navigation's music, Collapse opens The Breaking.
- **The songs blend** (the artist, 2026-12-11: "make sure all of the songs
  blend together across the entire site"): every handover (song to song,
  and arriving in a chapter) is an equal-power crossfade with a bass swap
  (`powerFade`, a high-pass per song in audio/engine.ts: the incoming song
  enters without its low end and takes it up halfway as the outgoing gives
  it up). Songs start where their sound begins and hand over before their
  own fade into silence (`head`, `tail` from docs/qa/music-map.py; haunted,
  restless and Our Future had 11–17 s of quiet ending). `TRACKS`,
  `BREAKING_MUSIC` and `FAITH_MUSIC` run in key order (Camelot
  neighbours); loudness is matched at about −17 LUFS per slot.
- **No sea outside the shore** (the artist, 2026-12-10: "the ocean sounds
  are bleeding into the other stories"): only "Somewhere by the ocean" has a
  bed of air, its surf (`ambienceKind`; the other worlds' air read as desert
  wind over the songs); the opening's desert air went with the Sedona
  photographs (2026-12-12); everywhere else it is 'none'
  (the old gallery hush read as distant surf: "the first track is playing
  but also the ocean sounds and birds"), and App follows the story at once, not only on rendered frames.
- **Phones start every song** (the artist heard only the air on his phone):
  iOS lets an audio element start only from a tap, or once a tap has
  started it, and songs now change without one. The tap that turns sound on
  starts every song's element silently and holds it (`audio.unlock`); only
  the song playing loads (`preload` 'none' until played). Since 2026-12-21
  each, once held, lets go of its file (`removeAttribute('src')`, `load()`;
  `play()` sets it again): browsers went on downloading every song they had
  started, nineteen at once, and held back the edition's pictures. In
  WebKit's source a tap lifts an element's restrictions for good, whatever
  it plays next (its `MediaElementSession`); not yet heard on his iPhone. If a
  song then fails to start, the engine marks itself `blocked` and the next
  tap starts it (`retry`).
- **One piece of help text** (the artist: "so the user knows to scroll …
  without ruining the experience"): `ScrollHint.tsx`, "Scroll to continue" /
  "Swipe up to continue" above the progress string, after 4.5 s of
  stillness, gone at the first gesture, and retired after three gestures
  (localStorage `becoming.moved`).

- **The editorial edition, rebuilt** (superseded on 2026-12-19 by the redesign, `src/ed/`, in its own section
  below; `src/editorial.ts`, `src/editorial.css` and `EditorialGuide` are kept, unrendered) (the artist, 2026-12-11: "the editorial
  edition of the website sucks now … seriously high quality editorial
  styling using parallax scrolls, scroll triggers and high quality and
  finished"; benchmarked on 2025's award-winning editorial sites, then made
  his own): `src/editorial.css` and `src/editorial.ts`, only on
  `.is-editorial`. Every chapter opens on a composed full screen. **The whole
  screen** (the artist, 2026-12-11: "isn't taking advantage of the real
  estate … All left aligned?"): each scene of Chapter II, I believe and The
  Breaking is a spread whose works fill the screen behind it (held sticky,
  crossfading as the passages reach them; The Breaking's works stand in the
  document too, `sceneArt`), bright under the scene's title, which opens
  centred on its own screen, then stepping back (`--ed-dim`) as the
  passages come over it, the stage almost clean while they are read.
  Chapter II's worlds have their number filling the stage in the world's
  light. **Reading** (the artist: "way more organized and using parallax
  scroll … to scroll through story text more elegantly"; "some of the
  content scrolls across from left to right or vice versa with a clean
  background"): every scene's passages stand in one centred column
  (`data-ed-read`); each glides in from one side as it rises, holds still in
  the middle of the screen while it is read (`--ed-q` is 0 in a still zone
  that grows with a tall passage), and glides out the other way, the next
  from the other side (`--ed-dir`); a short statement (60 characters or
  fewer) crosses the whole page as one line at the speed of the scroll
  (`x`, wide screens). Beside the column a rail (`.ed-rail`, wide screens):
  the scene's name and a tick per passage on one side, the passage's number
  on the other; it steps back while a line crosses. The design chapter's
  passages read the same way, over his gold grid. **The guide** is in the
  editorial edition too (`Guide` `editorial` prop; editorial.ts dispatches
  `ed-where`): the chapter, scene and "Passage n of m" in view, Back and
  Next by passage, the trail by chapter, "The exhibition", and one
  instruction of its own on how the reading works. Elements enter by kind (headlines rise out of a mask, works open
  from their centre, scripture draws its gold rule, passages settle), works
  and titles move in parallax, the gallery runs in three columns at
  different speeds. His own: a gold string down the page's margin that bends
  with the speed of reading and rings out; his mark riding the reading line,
  a third of a turn per chapter; each chapter's colour spreading down like
  ink as it comes in. The masthead stands on a fall of shade (nothing reads
  through it) and carries an **Exhibition** switch (the artist: "make it
  easy … to switch back"), which opens the exhibition at the chapter being
  read (with `?gl=off`, reloads without it), and a link into a chapter
  (`?gl=off#breaking`, `#beginning-5`) opens the edition there (`LINKED`); the exhibition's top bar
  carries **Editorial** the same way (the artist, on his phone: "editorial
  button isn't showing"; the Menu's switch sat below a phone's fold). On phones
  (≤ 640 px; the artist: "editorial button looks big") the switch is a small
  hairline tag (9 px type, its 44 px hit area kept by a halo) grouped with Sound
  and Menu at the right, and the music slider leaves the bar (it is in the Menu
  and the sound panel).
  **Phones reload a page that holds too much** (the artist: "everytime I
  scroll it restarts the website"): only the spreads near the screen draw
  their works (`data-ed-near`; the clones load lazily, never eager), the
  passages and parallax layers move by plain 2D transforms with no
  will-change and only near the screen, no chapter-long ink mask on phones,
  and the guide's place is held in `EditorialGuide`, so a new passage
  re-renders the guide, not the page. Reduced motion:
  the same layout, nothing hidden or moving. The exhibition is untouched.

- **The welcome** (the artist, 2026-12-12: "Welcome to becoming NN - please
  enjoy your visit and be blessed"; text only, never voiced): `WELCOME` in
  content/story.ts, over the string at the exhibition's gate (Intro.tsx,
  rising in) and under BECOMING on the editorial edition's first screen.

- **The narrator** (the artist, 2026-12-12: a stock voice, "Open Ai for now";
  never an imitation of his voice): `content/narration.ts`. The long
  stories' passages (`NARRATED`: Chapter II's worlds, Beyond the Interface,
  I believe, The Breaking, Chapter VI; 242 today) are read verbatim, one file per
  passage, keyed by `narrationKey` (FNV-1a of the text without white space,
  so both editions agree). `docs/qa/narrate.mjs` (dev server running) lists
  them, makes `--sample`s in every stock voice, and `--voice <name>`
  generates the missing lines into `public/narration/` (−16 LUFS, mono MP3)
  and `narration.json` (fable; scripture, I believe's and The Breaking's,
  in sage: the artist, 2026-12-12; the KJV licence note is not read; scripture
  keeps the voice narration.json records unless `--scripture` names another:
  `--voice fable` alone once began to remake the sage verses in fable, 2026-12-18);
  `docs/qa/narrate-check.mjs` transcribes every file back and compares it
  word for word (`CHAPTER=<id>` or `ONLY=<regex>` for some; all 199 clean,
  2026-12-12; Chapter VI's 43 on 2026-12-18, "colours" for colors aside, its last
  line made again until both transcribers heard "For now"; Node needs
  `NODE_USE_ENV_PROXY=1` here); auth from the environment's network secret for
  api.openai.com, never in code or chat. The engine (`audio.narrate`) plays
  a line from a decoded buffer through the bus a breath after its passage
  arrives, music dipped to 0.45, in the site's generated room
  (`NARR_ROOM` 0.22; the artist: "a mild mild reverb", then of 0.07 "it sounds
  dry"), through its own fader (`narratorVolume`, default 0.85 for the room's
  headroom, remembered; a Voice slider beside Narrator in the Menu and the sound
  panel, the artist: "a voice volume control and also turn off voice"); the voice sets the exhibition's pace
  ("The seamless journey"); in the editorial edition it reads the passage held
  in the middle once the reader settles (`ed-where` `text`). On by default
  (the artist, 2026-12-12: "On by default"; it was off unless chosen), turned
  off and on by "Narrator" in the Menu (localStorage `becoming.narrator`), shown
  only once lines exist (its "Read by a generated voice" note was removed at
  the artist's word, 2026-12-12); the credits line naming a generated voice was removed
  too (the artist, 2026-12-12). No AI service is named. Pause, the DJ and sound off silence it.
  The passage's words are `spokenText` (its text without its svg drawings: the
  scripture seals' Hebrew and Greek bands are text and changed the key, so sage
  went silent; fixed 2026-12-12, all 14 scriptures found in both editions).
  Words shown typeset (`content/typeset.ts`, 2026-12-18: wasn't as wasn’t) are
  found by `narrationOf` as shown, else as written, so the lines made from his
  files play unchanged. `narrate.mjs --check` lists the lines `--voice` would
  make (none: 242 of 242, 2026-12-18); the tool and the checker read a passage as
  `spokenText` does, without its svg or `[data-unspoken]` (his signature) (until
  2026-12-18 it kept the seals' bands and would have remade the 14 scriptures).
- **I believe and The Breaking at 50%** (the artist, 2026-12-12: "the levels of
  the background music of I believe and the breaking is at 50% … sacred but
  intense"): `audio.setPlace(0.5)` while there lifts the music to half (twice
  the site's 0.4 default, scaled with the visitor's slider, at most full);
  The Breaking's scene shading and the dip under the voice still apply.

- **Searchable** (the artist, 2026-12-11: "make sure the site is searchable
  on google … give images names, aria labels"): every work's file is named
  for what it shows (from its alt text, never an invented title) and its
  maker (`…-niels-nielsen.webp`; J Barrera's drawing `…-j-barrera.webp`).
  With VITE_SITE_URL the build (vite.config.ts) writes the canonical, robots,
  Open Graph and Twitter tags, JSON-LD (the site, Niels Nielsen with
  nnart.co and nndesign.co, BECOMING, and an ImageGallery of every work with
  its description and maker; held-back works left out), robots.txt and a
  sitemap with every image. index.html: title, description, author, and a
  noscript page of his own words. One h1 (the film's); the sweep found no
  image without alt, no unnamed control, no duplicate id, no skipped
  heading level (the opening's cuts are decorative, alt "").

**Credit (the artist's request, 2026-12-10):** music is credited to
**Niels Nielsen** on the site, with any co-artists ("Niels Nielsen with
CloudNone"); "Kazukii" (the artist's release name) appears only in the DJ
player, in each track's `dj` line. **The Kazukii library** (I Tried, haunted,
restless, Drifting; supplied 2026-12-10, rights confirmed by the artist,
collaborations and Monstercat releases included) replaces the scene
soundtracks; more tracks are coming and go the same way (manifest `KAZUKII`).
For now only these four play, in the scenes and the DJ player (the artist,
2026-12-10: "only use these songs for now"); the earlier tracks are kept as
`RETIRED_TRACKS`, unplayed. **The entrance** (the artist, 2026-12-10: "Use
this track when they enter the site"): his own recording "Indie grooves"
(`INDIE_GROOVES`, `public/audio/niels-indie-grooves.mp4`) opens the
programme, first in `TRACKS` and the opening's music, then hands over to
the four. The Spotify player shows Spotify's own artist
name, which the site cannot change.

**Guest artists** (supplied by the artist with permission to stream,
2026-12-10): Kenneth James Gibson "Shattered Promise", Øneheart "through
the fields", CloudNone "Bubbly" and "another night in bed alone" (manifest
`GUEST`), credited to their own artists, never to Niels Nielsen. Placed by
measurement (the artist: "decide which should flow well into the new
story … add the rest on the other scenes and blend them"): Chapter V opens
on Mettaverse's Regenerative Reset (2026-12-12), then his Collapse (his
direction, supplied 2026-12-11; Shattered Promise before), and keeps to them
and the darkest, slowest four (`BREAKING_MUSIC`); I create starts on Bubbly, I listen on another night in
bed alone; `TRACKS` runs mellow to driving with neighbours in related keys
so each crossfade blends. **The gallery opens on Our Future** (Pig&Dan, "Our Future (Beat
Free Mix)", Bedrock Records; the artist: "our future beat mix would be
amazing for the gallery section", 2026-12-11: "yes switch it"): the
gallery's scene music, and on arrival the programme crossfades to it and
keeps to `GALLERY_MUSIC` (Our Future, Future Visions, Bubbly, Drifting)
while the visitor is there. I believe keeps to `FAITH_MUSIC` (Regenerative Reset, Our Future, I Tried,
Shattered Promise).
**Mettaverse, "Regenerative Reset"** (Light Forms, 2020; supplied by the artist
2026-12-12 from his purchase, permission to stream confirmed: "Yes"): credited
to Mettaverse, in `TRACKS`, and in I believe and The Breaking ("add this track
to i believe and the breaking"), and both chapters open on it (his choice,
2026-12-12: "Open both chapters on it"; The Breaking then goes on to Collapse). CloudNone's
"Feel Something", "JustAMemory", "calm roads" and "Sevilla (Demo 01)"
(supplied 2026-12-11, rights confirmed) follow Drifting in `TRACKS`, then his own "Want Me To" (Kazukii, 2026;
supplied 2026-12-11), credited to Niels Nielsen, "Kazukii" in its DJ line.

## The seamless journey, both editions (2026-12-30)

The artist: "It needs to be a seemless journey without having to click on keep reading button. This isn't what I wanted for
either of the versions of the website." And: "stop any un necessary gaps in the playback of each story. It needs to be timed
perfectly and every title, paragraph and section should play through automatically and have perfect timing on each. No
exceptions." So **nothing in a story waits for a tap, except the visitor's own Pause**:

- **The exhibition** is played by one hook, `src/director/journey.ts` (it replaced five timers and the narrator's effect in
  App.tsx). Each page's words are said in order (`content/spoken.ts` `saidOn`: its title and headings from `titles.json`,
  then its passage from `narration.json`) by `audio.tell`, and the voice sets the pace: the next page comes a breath after
  the last word (`BREATH` 0.35 s and the new page's `FIRST` 0.8 s; `REST` before a section or scripture, `CHAPTER_REST`
  before a chapter), or once what the page shows has been seen (`seenTime`, Beyond the Interface). With no voice, the
  chapters' own reading times (`readTime`). A chapter's last page goes on into the next chapter; its name is said as its
  card lands (`NAMED`), the rest once the card has cleared (`CLEARED`). The gallery glides on by itself (`glide.onward`).
  Held by: anything over the page, the navigation, Pause in the Menu, a hidden tab, a finger down, typing, 10 s after a
  control. The navigation after the film still waits for the visitor's choice.
- `titles.json` is made by `docs/qa/titles.py` from the editorial edition's recordings, with five lines only the exhibition
  shows (made by the same narrator). **Run it again after read-along.py makes a line anew.**
- What the voice names lights as it is said (`Said.marks` → `act({ said })` → gl/code/world.ts): the three languages, the
  brands, his tools.
- **The editorial edition** (`src/ed/read.ts`): the mode `yours` is the visitor's hand on the page; the reading goes on by
  itself 1.4 s after the hand rests (10 s after a control), from the passage then on the screen. `paused` only by Pause,
  whose button then says Play. One rhythm (`next`): 0.45 s within a part, 1.15 s into the next, 1.6 s before a section's
  title or scripture. A story's end presses its own Next (`onEnd`); Still becoming, the last, rests.
- **The recordings have no silence of their own** (measured: 375 files, median 0.00 s before and 0.01 s after): every gap
  is the player's. `docs/qa/journey-gaps.cjs` plays a story with its lines cut to 1.2 s and lists the gaps.
  Measured 2026-12-30: 1.2 s from line to line in both editions, 2.8 to 3.9 s from a story into the next, up to 5 s at an
  exhibit that is only to be looked at.

## Chapter VI — The Life I Am Still Becoming (his story)

**The artist's direction (2026-12-18):** "a new editorial story … like a chapter from a personal novel
rather than a conventional lifestyle blog post" (his whole brief, verbatim:
`docs/stories/the-life-i-am-still-becoming-brief.md`). It was built first as a page of its own
(`/stories/<slug>/`); he then asked that it "matches the flow of all the other stories … I won't approve
it until I can see how it will look in both versions of the website. Also using square images is not
acceptable on our sites unless I say so". The chapter's mockups were approved the same day ("I reviewed
it and it looks good"), with five decisions:

1. **Its place:** the eleventh of twelve (chapter id `life`), after The Breaking and before Still
   becoming, "Chapter VI" above its title. The ring, the Menu, the reel and the guide follow `CHAPTERS`.
2. **The sections still waiting for his photographs** (his career, beauty, battles, prayer) stand over
   his Sedona films until the photographs come. (They came the same day: **Pictures** below.)
3. **Its song:** his own Want Me To (`SCENES.life.music`), the one song of his that no chapter or world
   opened on; then the programme carries on.
4. **Voices:** the narrator reads the passages (fable, like the other stories; the signature is
   `data-unspoken`, not read); the guide on the ring says the chapter's name and his subtitle in her
   approved London voice (`STORY_LINE` `s12`, made like her other lines).
5. **The separate page goes:** its address opens the chapter. `storyAddress()` in vite.config.ts writes
   `/stories/` and `/stories/<slug>/` as small pages that carry the share tags (canonical, Open Graph
   article, Twitter, the share picture) and send the visitor on to `/#life` (a script, not a meta
   refresh, so link previews keep the card); without JavaScript they show the title, his subtitle and
   byline and a link. The site's JSON-LD names the chapter as an Article. The Menu's picture card is
   gone; the Menu marks the chapter NEW STORY (`.menu-new`).

- **Files:** his text verbatim in `content/stories/the-life-i-am-still-becoming.json`;
  `content/chapter-06.ts` (his paragraphs in passages, every line once and in order; `LIFE_STEPS`, 51
  beats: the title, seven cards, 43 passages; `lifeTime`, The Breaking's pace; `MEDIA`, `FRAMES`, the
  credits); `LifeChapter.tsx` (the document: The Breaking's opening and passages, I believe's section
  cards, his signature under his last line); `gl/scenes/Life.tsx` (the stage); App.css "VI The Life I Am
  Still Becoming"; the licence record `docs/licences/story-the-life-i-am-still-becoming.md`.
- **The stage:** his two films of Sedona (Bell Rock; the red rock country), his panorama at golden hour
  and his four pictures (**Pictures** below) fill the frame behind the words, never boxed, each section on
  its own framing of them (`FRAMES`, the mockups' framings), shaded on the words' side (told.tsx's shade),
  a dusk under each card, breathing
  slowly (a 3 to 6 % zoom over 23 s; the panorama drifting), changing through The Breaking's ink veil
  (`workVeil`). Only the film on screen plays (silent loops, 720p unless the frame needs more than 900
  pixels, never 1080p when saving data); both pause off the chapter and in a hidden tab. Reduced motion:
  the posters, still; the stage then draws only when woken (Stage.tsx), so a new passage, the chapter's
  mount (a link straight into it) and a picture that finishes loading each wake it, and it draws on
  until its section's picture stands (else the close kept Bell Rock under the panorama's credit, and a
  link straight to a section could, rarely, show no picture; The Breaking and I believe still wait for
  the pointer to move, told to the artist 2026-12-18). The footage credit stands at the frame's lower right while a film shows, the
  panorama's while it shows.
- **The editorial edition:** the opening's cover (a still of Bell Rock), then each section a spread like
  The Breaking's: a still of its film (`FRAMES[].still`, made by `docs/qa/story-media.py --still`), its
  photograph, or the lamps film playing, sticky behind the words, the panorama under his last line (`data-ed-from`), the rail named by the
  card's numeral and heading (`data-ed-label`). Inside the page's margins with 12vh between sections, as
  The Breaking's (`.is-editorial .ch-life .brk`; without it the spread's own rule ran them edge to edge).
  His opening has no heading to stand on its own first screen (`data-ed-untitled`): its picture steps back
  as it comes in (editorial.ts) and his first words follow 45svh after it, so they are read over the dimmed
  picture's whole screen (before, they came at the spread's top edge over the bright sky, 2026-12-18).
- **Pictures:** his own photographs first; a new one replaces its section's frame, full screen, at his
  word. No generated imagery; no picture of him unless he supplies or approves it; stock only with his
  approval, a licence record and an on-screen credit. His licence covers everything he sends (the artist,
  2026-12-18: "everything is under my license don't need to ask"); the licence record says so.
  **His four pictures** (sent 2026-12-18; one mockup in both editions approved: "now I see it. Yes I
  approve"; the build approved the same day, after its review board: "Approve pictures build"): The career behind the person, a studio at night lit in blue, its TV (a news broadcast)
  switched off by `docs/qa/story-screen-off.py` and nothing else changed; My relationship with beauty, a
  white boxer ("here's beauty's photo"); The things I don't always talk about, his film of woven lamps at
  night, **playing** in both editions (the artist: "the scene with candle lights is using the video …
  background is a video not an image"), its loop beginning at the approved frame (`--clip …@10`); Making
  a place for meditation and prayer, an open Bible. Made ready by `docs/qa/story-media.py` (`--photo`,
  `--clip`). On a wide screen the boxer and the Bible stand at the right as tall as the frame, their left
  edges dissolving into the dark under the words (`side`; uRect in Life.tsx's picture shader; in the
  editorial edition the boxer, by a CSS mask, `figure[data-side]` in App.css); elsewhere each covers the
  frame at its own point for wide and tall screens (`tall`, `ed`). Over them the frame's top and foot are
  shaded too (`edges`: the mockups' shade, in CSS pixels from the edge), so the top bar, the credit and the
  progress line read over a bright photograph. Credits: the lamps "Footage licensed through Envato
  Elements.", the photographs "Photograph supplied by Niels Nielsen." (who supplied them, not who took
  them). The picture shader decodes a film's frames itself (`uVideo`: three uploads video without the GPU's
  sRGB decode, which MeshBasicMaterial makes up for and a ShaderMaterial does not; without it every film
  was washed out). The stage keeps only the picture shown, the one wanted and the next on the GPU (`drop`:
  a film unloaded, its textures freed), for phones' memory. Chapter VI's line masks let go of their lines
  once they have arrived (`FREE` in useChapterText.ts) and take them again to leave: the masks cut the
  words' shadow into dark bands over a bright photograph. The Breaking has the same bands, untouched.
  In the editorial edition the lamps film plays muted and looping only while its spread is on screen
  (editorial.ts; 1080p as on the stage), its poster with reduced motion.
- **Publishing:** the chapter goes live only at his word, after his review of the build.

## The House of Light (src/house/), the way into both editions

**The artist's direction:** "the next phase would us doing a more dynamic powerful intro that matches with the music…
let's re think the intro so it matches the geomtric sacred geometry but give it a way more realistic and dynamic
presence. something that will immediately capture our audience" (2026-12-17); "almost a visual nirvana that can't be
replicated or imagined" (2026-12-19); "it will be the entering of this world we've created so it needs to be beyond
imagination" (2026-12-19). The board and the film were approved on 2026-12-22 ("Approve the intro", "Approve the
film"); research, the film's sources and its measurements: `docs/research/house-of-light/`. Built from the film the
same day; the build approved ("Approve intro build") and live since that evening in update 36.

- **What happens:** two doors in sacred geometry on black water, a seam of light between them, his welcome beside it
  (`WELCOME`) and "Touch the light". The touch starts his Indie grooves; the doors open; his works stand as glass
  windows in a hall and light one after another on the song's beats; a hush, with BECOMING on the water; then through
  the rose, his seal of the day at its heart, into the page's own wheel: black in the exhibition, white paper in the
  edition. 28.44 s to the drop (`DROP`), then the light goes out over the page in 4.7 s (`AFTER`).
- **Three ways** (`houseKind`): `full`; `short` for a visitor who has been through it (localStorage `becoming.house`,
  set at the drop and on Skip), from 22.4 s of the song, about 11 s in all; `still` with reduced motion, Motion off or
  a graphics chip that cannot draw it (`TOO_SLOW`): the doors, then the hall with BECOMING, then the wheel, nothing
  travelling. Skip and Escape go to the wheel at once. Opening film on the ring opens it again, whole. No house at
  all: without WebGL (each edition opens as before it), and for a link into a story.
- **Files:** `score.ts` (what is seen at any second of the song: pure functions, the film's own timing), `shaders.ts`
  (the world of planes, water and glass; blur, sum and finish; the rays and the afterglow), `scene.ts` (`HouseScene`:
  one WebGL 2 context of its own, no three.js), `House.tsx` (the dialog, the clock, the ways, the hand-over),
  `house.css`. Pictures in `public/house/`, made from his works and seals by `docs/qa/house-textures.py` and
  `house-logos.cjs`; `-s` sizes go to phones and when saving data. His works are shown as glass by light and lead
  lines; faces keep their drawing.
- **The clock follows the song** (`audio.enterTime()`), smoothly, within 0.08 s when measured; with sound off or
  blocked it keeps its own. `audio.enterOn` asks for the song ahead; `enter()` starts it inside the visitor's own tap
  (iOS); `entered()` hands it to the page: a visitor who skipped hears the page's own song at once.
- **Its size is chosen on the visitor's own machine:** the hall is timed while the logo is still drawn over it
  (`measure`, one frame at a time), and it draws smaller if frames run late (`lighter`).
- **The page behind is held** (`inert`, `inputHold`) until the wheel takes it; the exhibition's stage mounts 1.2 s
  after the house has gone, so two scenes never draw at once. `canvas.isConnected` in Stage.tsx: a stage taken down
  loses its context by itself, which is not a failure (it sent a replay from the ring into the edition).
- **On white** the light is multiplied over the page (`.is-white`) and a sheet of paper opens from the wheel's centre
  (`uncover`), so his letters keep their own ink. The rays start 30 degrees back there (`ring().turn`).
- **QA:** `?house=full|short|still|off` (off: straight to the page); `window.__house` (`at()`, `show(second)`,
  `drop()`, `after(seconds)`), in dev or with `?house=`. `docs/qa/house-stills.cjs` (moments, to lay against the
  film), `house-live.cjs` (each way live, both editions: skip, escape, silent, no WebGL, link, replay),
  `house-webkit.cjs` (Safari's engine; write numbers into its scripts: that driver turns a fraction passed as an
  argument into nothing, which drew a white hall that was never on the site). Checked 2026-12-22 in Chromium and
  WebKitGTK, with software drawing: its smoothness on a real phone is his iPhone's to judge.

## The meditation room (/meditation/)

**The artist's direction (2026-12-18):** "a very viral and unique meditation section of the site using some of the
mellow, organic tracks on the website already creating a very peaceful meditative place for people just to listen,
see beautiful visuals and just relax"; then "an extremely immersive experience with beautiful sounds, immersive visuals
that include context such as "This is your safe space, close your eyes, let everyone and everything go. Be present and
be at peace in this safe space". I want this section to be beyond explanation." The research, the working mockup and
its measurements: `docs/research/research_notes/meditation-room.md`. The design was approved the same evening
("Approve the meditation room") and is built as the mockup was, one change at a time, each for his review. The
room's build was approved the same night ("Approve room build", after its review board and working preview) and sent
in update 31 for his hand upload.

- **Its own page:** `meditation/index.html`, the build's second entry (`rolldownOptions.input` in vite.config.ts; the
  key `index` keeps the site's bundle named `index-*.js`, which the deploy script reads), served at `/meditation/`.
  Plain TypeScript and CSS (`src/meditation/`): none of React, three or the stage. Its own script (18.6 kB) and one
  file shared with the site (11.5 kB: its light, `frag.ts`, which the Menu's door draws too, with `localtime` and
  `music-map`), 12.6 kB gzipped together, and 5 kB of CSS. The site's `index.html`, the HUD and `.htaccess` are
  unchanged.
- **Files:** `content/meditation.ts` (plain data, read by vite.config.ts too: his four phrases verbatim, `ROOM_LINES`;
  `ROOM_WORDS`; her voice, `ROOM_VOICE`; the three songs, `ROOM_MUSIC`); `session.ts` (the timeline: everything is a
  function of the seconds since Enter; the breath 4 s in and 6 s out from 6 s; his phrases at 20, 40, 60 and 80 s,
  the third once more, faintly, at 200; the return at 300); `light.ts` (one full-screen WebGL1 shader, the mockup's
  own; the same moments in CSS light without WebGL or when the context is lost; resolution steps down when frames run
  late); `words.ts` (his words gathering letter by letter; `#said` carries each phrase whole for screen readers);
  `sound.ts` (the room's Web Audio: compressor and limiter, hall, bowls, the breath in air and a filter, her voice with
  the music stepping down under her, `RoomMusic`); `main.ts` (the door, Enter, the controls, Share, Leave, the lock
  screen, the frame loop); `room.css` (the site's fonts: Bodoni Moda italic for his words, Space Grotesk for the
  interface).
- **The music** (the board: "the other two calm tracks in the same key, crossfaded"): Regenerative Reset (Mettaverse),
  Shattered Promise (Kenneth James Gibson), Our Future (Beat Free Mix) (Pig&Dan), then round again, 19 minutes; each
  from its `head`, handing over 7 s before its `tail` in an equal-power crossfade, as the site's programme does;
  credited under their own names (`#credit`, the lock screen). One audio element each, all started silently in the
  Enter tap so an iPhone lets the next one play; a stream that never starts (a server without range requests) is
  fetched whole and played from memory. The build stops if `ROOM_MUSIC` no longer matches the manifest (file, title,
  artist, gain).
- **Her voice:** his four phrases in the guide's approved London voice, the files he heard in the mockup, unchanged
  (`public/guide/m1`–`m4-<hash>.mp3`; a new take gets a new name).
- **Loudness:** the session renders at −18.1 LUFS, true peak −2.3 dBFS (offline, 0 to 340 s). The site's songs are
  matched at about −17 LUFS and play at its default volume of 0.4 (8 dB down), so a visitor coming from the site hears
  the room louder, by those figures about 7 dB: for his ear.
- **On the site:** Leave fades out and goes back to where the visitor was in BECOMING (`history.back()` when they came
  from the site's own pages, else its first page); Share sends the room's address (`VITE_SITE_URL` + `/meditation/`)
  with his first line (the share sheet, else the clipboard, else the address shown); the screen stays awake (Wake
  Lock, asked again on return); an iPhone plays it with the ring switch on silent (`navigator.audioSession`); a call or
  the lock screen holds the sound and the session carries on where it was (Media Session: play and pause, the song's
  credit, the share picture as artwork); a page restored from the back-forward cache reloads.
- **The share picture:** `public/meditation/share-seal.jpg` (1200 × 630), made from the built room by
  `docs/qa/room-share.cjs` (its door at 9 s, at night): his mark and name, THE MEDITATION ROOM, and his first line in
  Bodoni Moda italic, in the story card's manner. With `VITE_SITE_URL`, `roomPage()` in vite.config.ts writes the
  room's canonical address, Open Graph and Twitter tags (his words as the description) and the sitemap lists
  `/meditation/`.
- **QA:** `?qa` (always in dev): `?at=<s>`, `?still` (with `&enter=0`, the door), `?frames` and `__frame(t)`, `?auto`,
  `?res=<scale>`; `__room()` (state, time, draws, credit, songs), `__seek(s)`, `__render(a, b)` (an offline WAV of the
  session). Always: `?hour=0..23`, `?motion=reduce`, `?gl=off`. Built against the mockup still by still (computer,
  phone, four hours, reduced motion, the CSS light): mean difference under 0.04/255, identical with reduced motion
  and the CSS light.
- **Live:** update 31 went up by hand on 2026-12-18 ("It's live now"). Checked the same night: becomingnn.com serves its
  build (index.html, the room's page and scripts, her four phrases, the share picture and the sitemap byte for byte as
  built; `assets/index-BRQZ_ATa.js`), and the live room plays: Enter, his first words at 20 s, Regenerative Reset, and
  the handover to Shattered Promise over the CDN's range requests. The next zip is diffed against update 31.
- **The door from the Menu** (the artist, 2026-12-18: "Start door mockup"; the mockup approved 2026-12-19: "Yes. Just
  tested it and it's good."; the build approved the same day ("Yes", after its review board) and sent in update 32 for
  his hand upload; research, measurements and build in §7 of the research notes): `RoomDoor.tsx`,
  `door/light.ts`, App.css "The door to the meditation room". In the Menu of both editions, beside the chapters on a
  wide screen (from 1000 px and 7:5), after them on phones: the room's own light (`meditation/frag.ts`, compiled with
  `DOOR`) round the flower of life, "The meditation room" over it as the room's door has it, his first line beneath.
  It breathes with the room's breath (4 s in, 6 s out), holds it under a resting pointer, leans to a moving one and
  follows the visitor's hour. A plain link to `meditation/` (a new tab, a copied address, the keys: 19 presses of Tab).
  While the Menu is open it fetches the room's page, script, style and her four phrases, once a visit, after 1.2 s,
  never when saving data. Going in (1.8 s; 0.75 s with reduced motion, nothing travelling): the Menu goes quiet
  (`.menu.is-leaving`), the site's music fades (`audio.leave`), the stage stops drawing (`Stage` `rest`), the door
  travels to the centre and opens to the room's door, then `becoming.door` in sessionStorage and `location.assign`.
  The room reads that note once (valid 10 s, `THROUGH_DOOR` in meditation/main.ts) and opens on the same picture:
  its circle whole, its clock from its first frame, its first picture drawn as its script first runs; without WebGL
  the door goes dark with the Menu and the room's CSS light rises out of it (`.through-door`). Back, or the room's
  Leave, brings the site back from the back-forward cache (`pageshow` persisted): the Menu closed, the song playing on
  (`audio.back`; Chrome pauses media as it sets a page aside) or the DJ set (`dj.resume`). Two faults found in
  building it, kept fixed: the canvas's box is rebuilt as it goes full screen (Chrome kept a stale box with reduced
  motion), and the reduced-motion dissolve mixes two stored pictures (drawn twice a frame, it held a slow GPU's page
  2.8 s). Firefox does not hold the old page while the next paints: the room's bare dark may show for two or three
  frames. The HUD and the Menu's own layout are untouched. QA: `?qa` (always in dev) exposes `__door`.
- **Next, each at his word:** the editorial edition's total redesign (the artist, 2026-12-19: "Move forward then we
  need to begin total re design of the editorial version. It needs a lot of work"), its review first; then the new
  intro (the artist, 2026-12-17: "re think the intro so it matches the geomtric sacred geometry but give it a way more
  realistic and dynamic presence. something that will immediately capture our audience"; 2026-12-19: "needs to be far
  more intense dynamic captivating . Not just an intro but almost a visual nirvana that can't be replicated or
  imagined"), research first. The room grows with new meditation content over time, after research into meditation
  websites (the artist, 2026-12-19: "We can evolve this space with new meditation content as we go. Should research
  meditation websites to see what they do and we can evolve what they've done").

## The editorial edition, redesigned (src/ed/)

**The artist's direction (2026-12-18):** "I want it to flow better and rather than having square images, I want the
look and feel to be the same as exhibition but also want to use some advanced gsap animations … It needs to feel
seemless and each story needs to flow into it's own section effortlessly." White paper (his words, 2026-12-19: "the
contrast of black - exhibition and white - editorial just makes for a beautiful transition"), the wheel kept, and his
rule: "we do not use any picture frames, we only use artwork treatments across the e tire site" (no frames, boxes,
mats, cut shapes, shadows or halos; faces, eyes and lettering keep their drawing). The desktop and phone boards were
approved on 2026-12-19 ("Approve desktop board", "Approve phone board") and are built preview by preview, each
stopping for his review: **Preview 1** the home page, entering I believe and reading it (A1–A4, C1–C3, D1; approved,
2026-12-19: "Looks amazing", and "Be sure the mobile menu matches as well"); **Preview 2** all twelve stories, story into
story, the Menu (B1–B3, D1, D2, E1–E3; built 2026-12-20 for his review); Preview 3 phone, reduced motion, polish and the
zip. The exhibition, the HUD and the meditation room are not touched. Built on `editorial-build-2026-12-19`. His new
BECOMING NN logo goes into both editions, with an animation for each, mockup first (the artist, 2026-12-19: "At the very
end"; 2026-12-20, testing Preview 2: "First and foremost let's bring in my new logos for the website now"): see "His new
mark" above.

- **Its opening** (the artist, 2026-12-21: "logo animation isn't working still and if it is, it's to fast to notice
  it"; of the mockup's two openings he chose "1 · On black, gold"): when the site opens on the edition (no WebGL, a
  `?gl=off` link, the review build), the exhibition's own curtain plays over it (`ed/Opening.tsx`): his logo of the day
  drawn large in his gold (the hero's cut, 5.6 s), his name, a moment's glow, then the curtain rolls up (`.curtain.is-lifted`,
  App.css) and the home page arrives under it; the top bar's logo is drawn 0.7 s after (`barDelay`), as the curtain's
  edge leaves the bar. The arrival and the wheel's gestures wait while it is up (`held`, `paused`); a tap, a click or a
  key lifts it at once; with less motion the logo stands 1.2 s. The bloom's three.js is fetched once the drawing has
  ended (`bloomAt`, `OPENING_DRAWN`), never during it. Never when the visitor comes to the edition from the exhibition.
- **One page that never reloads:** `?gl=off` renders `Edition` (App.tsx's early return, its own lazy chunk; three.js
  only in the bloom's chunk). The home page (A1, A2): BECOMING drawn out of its construction lines, the wheel rising
  under it, his portrait at its heart; scroll or swipe (GSAP Observer), the arrows or Page Up/Down turn the wheel one
  story a step, the story's work printed into the heart, its name growing from Imbue's hairline to its Black, its
  number on the song's beat with its note. Entering a story (A3, A4): the wheel slides to the left edge (computers) or
  sinks to the foot (phones) and counts the passages; the address follows (`#believe`); every story opens (`open` in
  stories.ts). The Menu opens a story through the edition (`openStory`).
- **Phones, in a story: a touch brings the whole wheel up** (his approved mockup, 2026-12-23: "on touch, the wheel comes
  back up to its original position"; it replaced a wheel turned at the foot, "still not very Intuitive using my thumb").
  A touch on `.ed-rim` (the foot of the screen, from over the story's name down) calls `lift()` at once: the home page's
  wheel stands over the story (`up`, `is-up`, `st.up`), which stays mounted, held and unseen at its place. The same finger
  goes on turning it (`lifted`, taken over by the home gestures' effect, which answers wherever `free()` is true). Letting
  go opens nothing: the artwork, the name or Enter does. `keep()` goes back to the very word: by itself, 2.5 s
  after the hand lets go (8 s where it was turned to another story), or at once by Keep reading or Escape;
  `drop()` makes it the home page for good, and every other way out goes through it first. A touch on Pause or Read on
  is the button's until it slides. A finger on phones: a story every 1/5.5 of the screen's width, from 4 px, and a slide
  a third of the way goes on to the next. Keep what the touch does before the first frame small (no inherited style or
  `inert` on the story until the wheel is up). The browser takes no part at the rim (`touch-action: none`).
- **Type (Couture, the artist's choice, 2026-12-19):** headings in Imbue (a condensed Didone, variable opsz 10–100,
  wght 100–900), his words in Cormorant Garamond 500 (italic for leads, verses and H3), Greek in EB Garamond, labels in
  Space Grotesk (H4–H6 at 16.96 px, his design-system direction). Numbers drawn as outlines from Imbue's own glyphs
  (`docs/qa/ed-digits.py` with fontTools → `src/ed/digits.json`); headings break after their commas (`Clauses`).
- **Files:** `Edition.tsx` (home, wheel, entering, the end's cream copy), `Story.tsx` (I believe: title, section
  openings on his engraved seals, passages, scripture, the end), `tales.ts` + `Tale.tsx` (the other eleven stories, his
  words verbatim from the files the exhibition reads, the exhibition's beats), `Turn.tsx` (a story's end and the way into
  the next), `spread.ts` (a colour or night spreading along his wash), `Menu.tsx` (B1, B2), `wheel.ts` (the wheel in SVG wheel units; modes
  'home', 'index' (a story, computers), 'foot' (a story, phones); colours from CSS variables on `.w`), `geo.ts`,
  `frame.ts` (the boards' frames: u is CSS pixels per board pixel, 1440 × 900 and 390 × 844; `drawn` for object-fit),
  `stories.ts`, `type.ts`, `art.ts` + `art.json`, `arrive.ts`, `bloom.ts`, `ed.css`.
- **His antique paper** (the artist, 2026-12-23: "old antique paper styling";
  of his six scans, "Let's go ahead and use 4"): the edition's ground, in
  place of the plain white. `docs/qa/ed-paper.py` makes it from
  `archive/papers/`; ed.css lays it as `--sheet`, always by its own width from
  the top of the screen (`--sheet-w`), so the ground, the veils under the bar
  and over the foot wheel and the Menu meet without a seam. `--ground` is its
  flat tone. The sheet stays still while the story scrolls. The night and
  black stories keep their dark grounds; out of them the paper itself rises
  and blooms. Small colours on it are deepened to 4.5:1 or more (stories.ts
  `text`, Tale.tsx). Another sheet: change N in the script, then the names in
  ed.css and art.ts, and `--ground` and art.json's `dawn` to the tone it prints.
- **His works, treated** (`docs/qa/ed-treat.py`, from his washes, ink and clips: `docs/licences/editorial-washes-and-
  clips.md`): every edge is one of his washes; the wheel's hearts, I believe's title printed through his drawing, the
  works beside the reading (on phones below it), his wax seal pressed in gold, and the night, each with an arrival map
  (`*-arr.webp`, from his clips by `docs/qa/ed-clips.py`). `bloom.ts` (three.js) climbs a threshold over that map in a
  shader, wet then dry, as his clips bloom; it asks for the WebGL 2 context itself, so without WebGL the work fades in
  quietly; it gives three a detached copy of the picture (three sizes mipmaps by an image's width, which for a page's
  `<img>` is its size on screen) and draws it as the page's `<img>` does (object-fit, `drawn`). Reduced motion: the
  still. Re-run `python3 -I docs/qa/ed-treat.py [hearts] [title] [panels] [seal] [night] [blooms]` after a change.
- **The night at the end** (D1): his dark ink (`dark-4.jpg`, levels and tone as the boards' blotfx) through the
  approved boards' own rise masks (`docs/qa/ed-washes/board/rise-low-d.png`, `-p.png`), 302 board pixels high (272 on
  phones), drawn by cover from the top so it keeps its shape on any width (on a very wide screen it grows so Next
  stands in solid night). Computers: a copy of the wheel in cream, masked by the night (`.ed-wheel-night`, z 4: over
  the story's night, under the bar), shown a second into its bloom, so the next story's name glows in it. Phones: the
  wheel at the foot turns cream in the night (`onNight`: `.w.is-night`, the foot's paper veil away).
- **Phones** (the phone board): u = W / 390 under 600 px wide; the wheel waits at the foot with a fall of paper under
  it; a section's first work arrives after its second passage (clear of its opening seal); nothing tappable in the
  last 70 px; controls 44 px or more; Exhibition is in the Menu.
- **The other eleven stories** (Preview 2, `Tale.tsx`): each opens on a title spread placed in the boards' pixels
  (`D`, `P`): its work treated beside its name (film, awakening, prologue, create, explore; E1), above it (listen,
  beginning, design, becoming), or under the words (`OVER`: The Breaking's road under dusk, B3; The Life's Bell Rock
  printed into the paper, E2, its foot washing into the paper once the reader leaves the first screen). His works'
  generated motion plays over the still in five spreads, in the work's own sharp part (`LIVE`: az02, color, nirvana,
  ink, ornament), with no line under it (his word, 2026-12-20 and 21; the credits name it); not with reduced motion or when
  saving data. His Sedona films play in a
  vintage print with grain (`VINTAGE`, `grainEl`), the lamps film as it is; every film plays. Still becoming stays on
  black (E3): every work printed into the black through his wash (`PRINT.g`), its words beside it, "View the whole
  work" opening it whole in a modal dialog (`Viewer`).
- **Story into story** (D1, D2; `Turn.tsx`, `spread.ts`): at a story's end `riseInto` chooses what rises along his
  wash: the next story's night (into a night or black story), its colour on the wheel (`COLOUR`, into a story on paper)
  or the paper (out of the dark). `Rise` stands at the end with Next in it; `Carry` takes the page on until the rise
  covers the screen and the next story opens out of it. The bar and its veil give way once the rise's solid ground
  (`RISE_SOLID` in art.ts) reaches the veil's foot (`.ed-zveil`, `--zone`), so no band of paper stands over the rise;
  `holdTop()` holds a story just opened at its top for 0.7 s, so a fling that carried the reader on into it cannot open
  it part way down (a phone's momentum, a trackpad's). Phones: the wheel at the foot takes the rise's
  colour (`--foot-rise`) and turns cream in a dark one (`onNight`); a story's end is its night and 18 svh
  (`.ed-end.is-tale`). From the Menu (B2): the chosen story's number lands in outline, then its name in its colour in
  Imbue Black (`titleOf` in Menu.tsx), and its night or colour spreads out of the name.
- **Nothing waits long on the network:** the bloom's module and every picture's load are raced against 2.5 s (`wait`
  in arrive.ts, bloom.ts; the plain fade if the bloom is late), and the bloom is fetched 900 ms after the edition opens.
  A server that gives each host six connections, held by the songs, can no longer leave a move half made.
  **A story's pictures are asked for ahead** (the artist, 2026-12-21: "scenes need to load much faster ... it takes
  about 3 seconds for scenes to load when I select a story from the navigation wheel"; the fix approved: "Yes please on
  all of the updates including faster story. loads"): the work a story opens on (`opening` in art.ts: I believe's title,
  the other stories' spreads) and its arrival map are asked for the moment the story is chosen (`ahead` in arrive.ts, at
  high priority: Enter, a name on the wheel, Next, the Menu), quietly once the wheel has rested on it 0.6 s (`restOn`
  in Edition.tsx; a wheel turned through quickly asks for none) and as a story's end comes near (the next story's,
  `Carry`); never decoded there, and not when saving data. A work's map comes with it (`layerIn`), not when the bloom
  asks. A title spread's clip loads once its still has come (played a moment, unseen, and paused: an iPhone loads a clip
  only once it has played) and comes at its moment, 3.6 s, as before. The exhibition's preload runs only in the
  exhibition (in the edition it held a phone's story pictures behind as many as 63 works, 17 MB), and the songs a tap
  unlocks let go of their files until they play (**Phones start every song**). The choreography is unchanged: the work
  blooms for 2.6 s from 0.45 s, the name lands on the beat, the night spreads for 1.5 s. Measured 2026-12-21 in
  Chromium (a built preview, cold cache, the wheel turned to the story, a second's pause, then Enter; a phone at
  1.25 MB/s and 120 ms, a computer at 6.25 MB/s; seconds from the tap to the work first seen, before → after): with
  sound on, phone, I create 13.5 → 0.46 (its clip: none in 16 s → 5.0), Beyond the Interface 4.8 → 2.0, I believe
  6.2 → 0.53, The Breaking 4.5 (no bloom) → 2.0, The Life 3.0 (no bloom) → 0.46 (its film: none in 16 s → 4.6);
  computer, I create 4.2 → 0.6 (clip 14.9 → 5.0), The Breaking 4.5 → 2.0; with sound off every story's work came as
  its choreography asks (0.46 s on paper, 2.0 to 2.1 s after a night); the measuring scripts stayed in that session's
  scratchpad, not in the repo. I believe's title has never bloomed (its
  layer has no size: `.ed-title-art > div`, since Preview 1, approved as it is); it waits for his word.
- **The wheel is the way back, and never sticks** (the artist, 2026-12-21, testing Preview 2: "When selecting story, I
  can't go back to navigation wheel and select another story, it sticks"; "Remember, the navigation wheel needs to be
  effortless and UX should be easy to use"). Beside a story the wheel's names take a tap or a click where they stand
  (`.ed-picks`, placed by `placePicks` from `Wheel.nameBox`, only while the wheel stands still; nothing is drawn, the
  wheel looks as it did): the story's own name goes back to the home page's wheel, turned to that story; on computers
  its neighbours' names go straight into those stories, their colour spreading from the name. Targets run from the
  ring to the name's end, 44 px high at least; on phones from the ring up, so nothing is tapped in the screen's last
  70 board pixels. A double click is one choice (`event.detail`). **One move at a time** (Edition.tsx, `begin`,
  `soften`, `end`, `ask`, `please`): every move (a step, entering, story into story, the way back) has its number, and
  its later steps act only while it is still the move under way; what the visitor asks (a tap, a key, the logo, the
  Menu, Back, Carry) is done at once, or, while a spread covers the screen or a story fades out, as soon as that is done
  (the latest ask). Every wait is capped (`covered`: a spread 8 s, the story's fade 1.2 s), so no move is left half
  made. Before, the names could not be touched, Enter or a Menu choice during a step was dropped, and the logo, Back or
  the Menu during a story's spread could leave the home wheel over a story (reproduced in WebKit and Chromium).
  `docs/qa/edition-loop.cjs` runs the whole loop (home, a story, back by its name, the wheel turned, another story,
  next and previous by name, the logo, Back, the Menu and The navigation, Enter during a turn, a name then the logo, a
  dark story then the logo, a turn then Back, quick clicks, Carry) on a computer, a phone (touch) and with reduced
  motion, and fails on any move left half made.
- **The wheel under the hand** (the artist, 2026-12-20 on his iPhone: "make the wheel more fluid and touch sensitive";
  2026-12-21: "touch sensitive with a mouse hover as well"; his choices that day: the wheel follows the finger, glides on
  a little and settles on the nearest story; on a computer the names light up). One effect in Edition.tsx holds every
  home-page gesture (the mouse wheel through GSAP Observer, the keys, touch and mouse), so a flag that holds the page
  still switches them all off. A finger turns the ring 1:1 along its arc (`RING × pose.s` px a radian; up or left on,
  as the swipe was) from 8 px on; less is a tap. Let go, the wheel glides on by the finger's speed (0.22 s of it, two
  stories beyond at most) and settles exactly on the nearest story through `stepTo(p, glide)`, which does a step's
  every part (name, heart, count and its note on the beat, the pictures fetched ahead); `turnTo` takes the short way
  round, a whole turn on unseen. The mouse takes hold anywhere within the names' reach (`NAME_BAND`): open hand
  (`is-grab`), closed while turning (`html.ed-grabbing`); it turns about the centre, the point under it following it.
  A name under the mouse lights in its story's colour, the chosen name's (`Wheel.setHover`, `.is-hover`; colour only,
  nothing else at rest changes), and so do the names beside a story; a click turns the wheel to it (`choose`), and the
  chosen name, clicked at rest, goes in ("click again to go in"). A tap on a name does the same on phones, where only
  the names by the top show. At the arrival a drag is still one step to the first story (a finger's up or left, as the
  swipe was; the mouse's whichever way it turns the wheel); while a move cannot give way (a spread, a story fading),
  one step is asked for, as before. The mouse wheel, a trackpad and the keys still turn one story a gesture. Reduced
  motion: the ring still follows, no glide, a 0.2 s settle. The drag writes `pose.rot` and `apply()` once a frame, no
  React render. A drag's own click is swallowed (not a tap after it); a press that moved off is no click. The dial's
  long tick at 0° stays on computers (under its "0") and is a degree's tick on phones, where it stood alone under the
  chosen diamond as a stray hairline (`dialMarkup(degrees, top)`). Checked 2026-12-21 in Chromium (iPhone 13 touch
  through CDP, 1440 × 900 mouse, reduced motion) and WebKitGTK (mouse at both sizes: its driver turns touch into mouse
  events, so WebKit's touch is his iPhone's to judge).
  **Checked again, independently** (2026-12-22, the built preview: eight checkers by touch, mouse, code and WebKit, each
  finding reproduced by a second before it counted): the ring follows the finger 1:1 (worst 0.005°), every settle lands
  exactly, the whole loop passes by touch and by mouse. Their faults, fixed the same night and each re-run on the fixed
  build (the checkers' own scripts) with `edition-loop.cjs` in all three modes: **the opening's curtain** — the press or
  tap that lifts it no longer chooses the story behind it (with less motion any click; with motion a press held about
  0.7 s): a click counts only where this page heard its press (`press`, every pointer), and a finger's lift is marked
  even when its touch began on the curtain (`touchEnded`); a finger held as the curtain is taken away is let go of at the
  next touch (else no finger turned the wheel again until the Menu was opened). **Two fingers** are a pinch: no tap, no
  turn (`multi`). **A phone turned mid-move**: between the layouts the move ends with the old wheel (the page stayed
  busy: no tap, key or mouse wheel answered); within one, the wheel is put in the new frame's place when the move ends
  (`stale`; it stood where the old frame had it), and the arrival's rise stands there at once. **A short drag's speed**
  counts only its own turns (a gentle 30 px drag glided two stories). **Under the mouse**: no name is lit while the wheel
  moves (it was carried away lit; the move's end lights the one under the mouse); the names beside a story light by over
  and out (after a turn under a still mouse they stayed unlit: React's enter and leave are made from out events); the
  two copies of a name at the foot's edges cross through nothing, 5° each (held there, both stood at half); a press on
  the wheel takes the focus from Menu or Sound (Enter or Space pressed them); a gentle trackpad swipe turns the wheel (a
  gesture begins at its first wheel event, `onWheelEvent`, not once Observer's tolerance is passed). In WebKitGTK the
  curtain's click was re-run, and its TouchList iterates as an array (`Array.prototype.values`), as the touch code
  needs. Found and not changed, to show him first: the computer's "Scroll to turn the wheel" hint stands over
  INTERFACE (A2, 02 chosen) and STILL BECOMING (05), and the phone's on the ring's foot diamond at 390 × 664.
- **Phones fit their real screen** (Preview 2): the phone board is a whole 390 × 844 screen; Safari shows 664 of it
  with its bars and about 750 without (an SE 553, a small Android in Chrome 584, a Pro Max 739). `smallHeight()`
  (frame.ts) reads 100svh, which does not change as the bars slide away, so nothing moves while the visitor reads;
  `lackOf(u, vh)` is the board pixels the screen lacks, and `useRoom` (Story.tsx) follows both. On a short phone a title
  spread (`fit` in Tale.tsx) shrinks only its picture, to half at most, about its right edge (beside the name) or its
  centre (above it, the number with it), and what is below rises keeping its spacing; past that the name gives a
  little (to 0.88). If that is not enough, the name alone stands above the wheel's fall of paper (`FOOT.veil`, to
  0.8) and his words wait under the wheel (`.ed-spread-gap`, `FOOT.under`) to come up with the scroll. The Breaking
  and The Life keep the board (their pictures run under the words). I believe's title shrinks as one about its
  picture's top right (`--tfit`), where his drawing runs off the screen, so no straight edge shows. Every spread
  picture's edge is his wash (transparent), so a smaller picture keeps it. Checked at 390 × 844 (the board,
  unchanged), 390 × 750 and 664, 430 × 739, 375 × 553, 360 × 584 and 320 × 640.
- **QA** (2026-12-20, Preview 2): call `window.__audio?.disable?.()` right after loading (the dev server is HTTP/1.1,
  and the songs hold its connections); The Breaking's road blooms in 2 to 5 s after Enter or the Menu there.
- **QA** (2026-12-19, Preview 1): 1440 × 900 (and @2x), 1920 × 1080, 2560 × 1080, 1100 × 690, 390 × 844, 320 × 640,
  reduced motion, and without WebGL: each frame placed as the boards place it and compared with them (the end's night
  within 1/255 of the board's on average). In Playwright's phone emulation the page's height changes once (a URL bar),
  so a scroll to the end can stop 21–24 px short: scroll again after 300 ms.
- **A story that reads itself** (the artist, 2026-12-21: "we need to lead the visitors through the story and this means
  the story needs to scroll by itself, animated. The words need to animate while the voice reads the sentences"; "one
  story at a time. in phases"; the design approved 2026-12-22, "Approve the design"; built that day and approved after his review, "Approve I believe").
  **Nothing of this goes live until every narrated story reads itself the same way** (his word, 2026-12-22: "Let's not
  go live on these until each story is completed the same"): finished stories wait on the review branch, no zip. The
  first is **I believe**; research and the design: `docs/research/research_notes/read-aloud-stories.md`.
  **What happens:** from the title on, the page glides to each line in the narrator's pause; words wait as a faint
  trace and take ink as they are said, over a wash of his amber; a headline's letters swell from Imbue's 100 to its
  900; his work is painted in by the share of its passage said, from the face (above the words on phones, beside them
  on computers); a scripture's ring turns gold letter by letter and his wax seal is pressed in at its end. A passage
  longer than the screen glides on line by line. Pause / Play beside the wheel; any scroll, touch or key gives the
  visitor the page (every word whole) until the hand rests, then it goes on by itself; a tap on a passage reads from that sentence; the Menu or a hidden tab holds it;
  sound off, it goes on in silence at the voice's pace and the voice joins in when sound comes on; the title offers
  "Read on from 04" to a visitor who stopped there (localStorage `becoming.read.believe`). Its end goes on into the
  next story by itself (2026-12-30; Still becoming rests). Reduced motion: the page still, every word in ink, the narrator as before.
  **Files:** `read.ts` (`Reader`: cues, clock, glide, words, letters, work), `wash.ts` (one WebGL 2 canvas under the
  words: the washes, then the work being painted; without WebGL the work fades in), `Story.tsx` (`data-say` marks each
  line, `data-b` its part), ed.css "A story that reads itself" (`.is-read`), `content/read-along/believe.json` (each
  line's file and every word's start and end), `public/read/` (the 24 lines the narrator lacked: title, section names,
  headlines; same voice). `docs/qa/read-along.py` makes the lines and times the words (its header says how); run it
  again after any change to the words or a voice file. A line is parted into words only near its moment and mended
  after, its line breaks kept as they stood whole.
  **Checked 2026-12-22:** 2,883 words match the timings and keep their places at 390, 320 and 1440 wide; every word is
  on the clear part of the screen at its moment at seven sizes; the voice and the words within 0.03 s; Pause, Read on,
  hand scroll, tap, sound off and on, Menu, the end, leaving and coming back, on a phone and a computer; WebKitGTK; no
  WebGL; reduced motion; `edition-loop.cjs`. Not yet seen on a real iPhone: its smoothness is his to judge.
- **All twelve read themselves** (his word, 2026-12-22, after The Breaking's design: "just continue on to each story. I
  like the direction you're going."; built that day, for his review; still nothing live until he says so).
  `useReading.tsx` is the one hook behind `Story.tsx` and `Tale.tsx`: the reader, its button, where the visitor
  stopped, taps, the Menu's hold. `Tale.tsx` tags every line (`data-say`), and an exhibit or a work with nothing to
  say is looked at (`data-rest`, seconds; a tall one is glided past).
  **Each its own:** `INKS` (the ink's colours: The Beginning's six worlds, `WORLD_TONES`; The Breaking's embers, then
  gold from VI; the others their story's), `HEARTS` (works lit from their hearts), short statements large, a run of
  short lines larger. **The Breaking's seal** (`VoiceSeal.tsx`, its pieces in `src/seal-pieces.ts`, shared with
  `BreakingSeal.tsx`) cracks, parts and is mended by the voice, the gold seams staying; `MENDS` is the section.
  **`Accord.tsx`**, beside passages that have no work of his: The Beginning's six guitar strings, one plucked by each
  word (Resonance, on paper). Beyond the Interface's gold grid stood here until 2026-12-23 (below). On phones it lies under the words and gives way (`is-over`) when any word
  comes near: his words are never crossed.
  **The end:** `.ed-end-stop` (`data-stop="foot"`) brings the next story's rise to the screen's foot and stops there;
  it never goes in by itself. The Life's sections are named by their headings (`nameOf`; their kicks are numerals).
  **Found in the build, and I believe had the first too:** a pause with nothing further to pass asked for 0 / 0 at
  exactly one second, and the page then stood still for good (`glide` in read.ts).
  **Tools:** `docs/qa/read-lines.mjs` (the lines a story needs), `read-along.py` (makes and times them, story by
  story), `read-stills.cjs` (any line at any share; without lines, the words against the timings and the widths),
  `read-run.cjs` (a story read to its end in real time).
  **Checked 2026-12-22** in Chromium: every word of the eleven has its timing (section names equal to their headline
  are not read twice), nothing wider than its place at 390, 320 (the three longest) and 1440; the short stories and the
  ends of The Breaking, The Life and Beyond the Interface run to where they stop; voice and words within 0.06 s;
  Pause, Read on, hand scroll and tap in four stories, on a phone and a computer; reduced motion and no WebGL in the
  four long ones; no word crossed at three sizes; `edition-loop.cjs` in all three modes (85 checks). In WebKitGTK the four
  long stories read. Not yet: a long story read whole in real time; a real iPhone.
- **Beyond the Interface, to use** (the artist, 2026-12-23: "truly interactive and true real UI designs showing. The
  logo should have a nice 3d motion to it"; "change airship and use a wire framed UI design that's animated"; the mockup
  approved, then "Build the story"; built for his review). `src/ed/ui/`: `Interface.tsx` (the React side; loads the
  rest when the story needs it), `stage.ts` (seven scenes, one a section, standing beside the words on computers and
  above them on phones), `wire.ts` (the title: his pages as wireframes), `emblem.ts` (his NN Design emblem in 3D, white;
  drawn flat without WebGL; the BNN seal stays in the top bar), `estimator.ts` (his APS design, working; sample
  figures), `pictures.ts` (his own screens only, with their labels: `docs/licences/interface-screens.md`). What each scene
  does: `docs/research/research_notes/interface-story.md`. Never put an invented interface here as client work.
  **The hand:** across uses a design, up and down scrolls the page (`touch-action: pan-y`); a tap on a design does not
  move the reading, and only the estimator's buttons give the visitor the page. **Phones:** `--ui-foot` is where the
  stage ends; the words go under its veil there, never through the credit (`.has-ui`). Reduced motion: every scene
  stands still and still answers. The airship stays in the wheel's heart and the gallery. The exhibition is untouched.
  A screen in depth is placed by left and top (`put`), never by a `translate()` before `perspective()`: WebKitGTK then
  paints the vanishing point astray (the rings leaned off the phone's right edge).
  **QA:** `edition-loop.cjs phone` fails ten checks, the same ten on 035f623: its swipe and its tap on the foot's name
  are from before a touch lifted the whole wheel. The script needs bringing up to date; the wheel is as he approved it.
- **The newsletter** (the artist, 2026-12-23: "a section for a newsletter for updates on the website where people can
  sign up"; the mockup approved: "Approve the design"; the build approved the same day: "Approve the sign-up"). One line for the address, a string
  of light on black and a stroke of ink on paper, and his sacred seal of the day as Send. **Files:**
  `content/newsletter.ts` (every word, the address check, `join`), `news/SignUp.tsx` (the form in its three places),
  `news/Page.tsx` (its own page, from both Menus; never a pop-up), `news/String.tsx`, `news/news.css` (the boards'
  measures as variables: change those, not the rules), `news/seals/` (`docs/qa/news-seals.cjs`). The edition ends on it
  (`.ed-news` in Tale.tsx, the reading comes to rest there); the exhibition's closing has one line on a computer and a
  link on phones. On a phone the page moves everything above the keyboard before the field takes the focus
  (`is-writing`). Never rely on `submit`: his preview's frame may block it.
  **The server** (`public/letter.php`, `public/_private/letters.php`, never cached or served as text): the way nnart.co
  does it. One email with a yes; only then the address goes to his MailerLite, in BECOMING's own group, and is wiped from
  the server. The key lives only in `becoming-private/config.php` above the site (or nnart.co's own); never in the repo
  or in chat. Until it and the group are there, confirmed addresses wait in `becoming-private/letters/`. The preview and
  the dev server send nothing and say so (`SENDS`). **Next, at his word:** the letter itself, mockup first; weekly or
  every two weeks; it needs his postal address (US law). Research: `docs/research/research_notes/newsletter.md`.
- **His working preview** (a claude.ai artifact; Preview 1 approved in his words, 2026-12-19: "Looks amazing"):
  `BASE=./ VITE_START=editorial VITE_HOUSE=full VITE_NIGHT=turn npx vite build --outDir <dir>` opens on the edition with the exhibition a tap away in
  place (`START_EDITORIAL` in App.tsx; a link's own `?gl=` still decides; the site's own build leaves it unset). An
  artifact's version holds at most 512 files, so the preview leaves out what its preview does not show (Preview 1: the
  other chapters' narrator lines, the `.htaccess` files, the story pages that only carry share tags; Preview 2: the
  narrator's opening passages of each narrated story, shared evenly, with every picture, song and film; I believe
  reading itself: all its lines and the guide's grouped into `pack/*.mp3`, found by a few lines of script in that
  preview's own index.html, never in the site). Open the
  built preview from its own files before sending it: in a build with a relative base a `url()` in a CSS variable
  (`--mask`, `--foot-mask`, `--print-g`) is found from the stylesheet (`assets/`), so the edition's picture addresses
  are absolute (`BASE` in art.ts); until that fix (2026-12-20) the moving clips' edges, Bell Rock's foot and the
  gallery's prints were missing from the built preview, though the dev server showed them.
- **Live:** update 45 (the exhibition's Beyond the Interface, a world made of code, built from 2efc82b) went up by hand;
  checked 2026-12-29. becomingnn.com serves `assets/index-BUgnz5pT.js`; its 42 files byte for byte; the new story opened
  live in Chromium at computer and phone sizes and the editorial one at computer size, no errors. The next zip is diffed
  against it.
- **Before it:** update 44 (the newsletter sign-up, built from 3f5b087) went up by hand on 2026-12-23. becomingnn.com served
  `assets/index-C7Fp-0fO.js`; its 31 files byte for byte, `_private/` refused, `letter.php` answering and never kept by
  the CDN; the sign-up page checked live in Chromium in both editions.
- **Before it:** update 43 (Beyond the Interface to use, paper 4, I listen's ink brown, the five sacred seals; built from
  e22879e) went up by hand on 2026-12-23. becomingnn.com serves `assets/index-BfQxf-iZ.js`; all 60 files byte for byte;
  the new story checked live in Chromium on phone and computer sizes, no errors.
- **Before it:** updates 37 and 38 (2026-12-23); update 36 (The House of Light, built from ef2cd46) went up by hand on
  2026-12-22, his evening.
  becomingnn.com served `assets/index-Bl4Cc0sN.js`; all 47 files byte for byte; the intro played live from the doors to
  the wheel in both editions in Chromium, no errors.
- **Before it:** update 35 (his five seals, built from fa4808e) went up by hand on
  2026-12-22, 16:39 UTC, at the second upload. becomingnn.com serves
  `assets/index-COKSjKwP.js`; all 22 files byte for byte; both editions on
  computer and phone sizes and the room checked live in Chromium, no errors.
  The turn's day 1 (24 December) is
  live now: never move it.
- **Before it:** update 33 went up by hand on 2026-12-21 (his evening; 00:25 UTC on the 22nd, at the third upload: the first
  two went to another folder, so after he says an upload is up, look first at the server's index.html). becomingnn.com
  serves its build (`assets/index-Bbl_NtZN.js`): 241 of its 244 changed files and pages byte for byte, the other 418
  by size; checked live in Chromium the same night (both editions on a computer and a phone, reduced motion, the room,
  the Life's address: no errors, his Hexagon). **BunnyCDN keeps a picture under the same name** (`max-age` 7 days, and
  held longer): the three share pictures (`share-card.png`, the room's and the Life's `share.jpg`) were still update
  32's there, so a link's preview shows the old logo until they are purged or renamed. Give a changed picture a new
  name.

## Architecture

```
src/
  main.tsx / App.tsx       Document: masthead, sound panel, one <section> per
                           chapter (accessible HTML), the reel, the curtain
  content/story.ts         CHAPTERS (order, palette, interaction, beats), ARTWORKS,
                           WORKS, FILM, SOUNDTRACK, SPOTIFY, CHAPTER_II
  content/chapter-02.json  Chapter II canonical text (29 paragraphs; package movements)
  content/manifest.ts      The cinematic asset manifest: OPENING (five movements),
                           ENVIRONMENTS + CHAPTER_II_STEPS (six environments, the
                           text in passages), SCENES (music, video, ambience,
                           camera, type, transitions, preload), treatments, status
                           of every asset. docs/ASSET-MANIFEST.md is generated from it
  content/palettes.ts      Each work's own two colours and light side (generated,
                           docs/qa/palettes.py)
  content/collection.ts    The artist's works from nnart.co: COLLECTION (37, the
                           collection wall) and ARIZONA (3 desert paintings, the
                           opening). Web copies; titles pending (docs/qa/nnart-import.md)
  director/director.ts     Non-React store: which chapter/movement, transition t,
                           GSAP tween, queue, auto-advance, phaseOf(), events
  director/input.ts        Wheel (momentum absorbed), touch, keys, hash routing
  audio/ambience.ts        Synthesised environmental sound per scene (desert wind
                           and birds, chapel room tone, bedroom afternoon, shore
                           waves, stage crowd, dusk crickets), crossfaded
  audio/dj.ts / DjPlayer.tsx The NN DJ player (masthead "NN DJ"; "All music created by Niels Nielsen"): every track the artist
                           supplied (manifest TRACKS) on two decks, equal-power
                           crossfader, auto-mix, shuffle; plays into the same bus,
                           so the works answer it; scene music steps aside (duck)
  audio/engine.ts          WebAudio bus + analyser (levels), Karplus–Strong pluck,
                           scene music (crossfades per scene, held by Pause,
                           the opening's track on the film clock), ?audio=local
  film/film.ts             The opening's pausable clock (44 s) and shared <video>
                           (footage pending)
  hooks/useChapterText.ts  Director-driven SplitText line masks and wipes
  hooks/useFilmTitles.ts   Title cards timed across the film
  gl/
    Stage.tsx              Canvas, SceneHost (createPortal per scene), Compositor
                           (direct render when settled; RT + transition shader
                           during a move), PerformanceMonitor, error boundary
    kit.ts                 fitArt (fidelity clamp), placeCamera, pointInView,
                           createMount (art + edge + rect publication), createWall,
                           createType (dimensional type planes)
    sets/                  Designed 3D sets built in code (kit: beams, dust,
                           stained glass, sky, water, guitar): Chapel, Bedroom,
                           Shore, Concert (Chapter II worlds), Desert (opening,
                           rendered to a target). Never presented as footage
    Depth.tsx              Foreground bokeh + mid dust for gallery chapters;
                           parallax with the camera, never over a work's rect
    scenes/*.tsx           Film, Awakening, Prologue, Beginning, Create, Listen,
                           Explore, Believe, Becoming, Life (Chapter VI's
                           films) — each its own THREE.Scene (Faith and
                           Breaking share scenes/told.tsx)
                           and camera, its own composition and interaction
    shaders/               life.frag (every living work; recipes in
                           content/life.ts, shared clock in kit LIFE_U), wall.frag (palette room, window, horizon, shaft, spot,
                           shadows), transition.frag (ink stain), string.vert
    living.ts              The living collection: every work in "Still becoming"
                           gets its own choreography (orbit, turn, lean, depth),
                           entrance, aura and escaping pigment, plus surging
                           pixel life (life.frag uGain/uPhase), all behind it,
                           and its own animated sequence
  content/sequences.ts     The motion gallery: every work's loop of acts (paint,
                           ignite, tide, depth, echo, mosaic; life.frag uSeq),
                           each act starting and ending on the exact work; the
                           works are painted in as a bay arrives. DEV:
                           window.__seq = { act: 1–6, y: 0–1 } holds one act
  house/                   The House of Light, the way into both editions (see its section)
  fonts.css / typography.css The type system (below) and its compositions
  assets/fonts/            Self-hosted WOFF2 (Latin); licences in public/fonts/OFL-*.txt,
                           Chipno's record in docs/licences/chipno.md
  mark/                    His logo of the day as inline SVG, in his gold on black and his
                           black on paper (see "His logo"): Mark.tsx, turn.ts (one a day),
                           Reveal.tsx, reveal.ts and reveal.css (its line draw),
                           drawings.json (written by docs/qa/marks.cjs from his files in
                           archive/logos/BNN-Monogram-Collection/)
  assets/brand/nn-mark.webp His first mark (Niels Art Studio), supplied
                           2026-12-10; kept, no longer drawn (only the old,
                           unrendered editorial.ts names it)
  scenes/LivingPigments.tsx Superseded first experiment (29c68d2), unused
  meditation/              The meditation room, a page of its own (meditation/index.html,
                           /meditation/): no React, no three (see its section above)
  RoomDoor.tsx / door/     The door to the room in the Menu (its light: door/light.ts,
                           sharing meditation/frag.ts with the room)
docs/qa/                   settle.cjs + compare.py (fidelity), evidence.cjs
                           (behaviour), sheets and evidence/
```

### Typography (the artist's direction, 2026-12-10)

Five voices, tokens in `src/fonts.css`: **Archivo Black** (`--f-identity`:
BECOMING, "Still becoming.", the first stage), **Anton** (`--f-chapter`:
chapter headings, world titles, the monumental words drawn in the rooms),
**Bodoni Moda** bold/italic (`--f-story`: statements, the chapel, the hymn,
the echo, the works' headings, scripture, litanies, the worlds' lines),
**Chipno** (`--f-read`: his paragraphs) and **Space Grotesk** (`--f-ui`:
navigation, labels, the interface). Sizes are clamp() tokens (`--t-title` 84–300,
`--t-chapter` 64–220, `--t-statement` 36–120, `--t-narrative` 17–28,
`--t-label` 11–14, `--t-nav` 12–16). Every chapter and every Chapter II world
has its own composition and its own reveal (`useChapterText` PLACES: light,
wave, strobe, converge, grow, tremor, scan, ascend, stamp, letters); the GL
words (`createType`/`createGhost`) rise, sweep with light, tremble with the
string and gather light in the shaft. Monumental words stand behind the works
in depth, so a work always occludes them. Text never covers a work.

**His paragraphs in Chipno** (the artist, 2026-12-17: "I'd also like to
integrate this new font for paragraph font if possible"; the mockup approved
2026-12-18, "Approve the font"): the prologue and the story chapters' words
(Bodoni before in the editorial edition and I listen), Chapter II's
passages, Beyond the Interface, I believe, The Breaking and the closing
words, in both editions, at the sizes, leading and spacing they had. Regular
(`--w-read` 400), Medium on portrait screens (500, where the words lie over
the works); The Breaking's quiet presence in Chipno Bold (its verses too, in
the exhibition); no word left alone on a last line (`text-wrap: pretty`).
Statements, scripture, litanies, the worlds' lines and the editorial
edition's display lines (`data-ed-read` 'c' and 'x') keep Bodoni. His
straight apostrophes inside a word are shown as true ones
(`content/typeset.ts`; Chipno's straight one is a plain tick); his files
keep his text as written. Licensed by the artist through Envato Elements
(`docs/licences/chipno.md`; his licence confirmed, 2026-12-18): his
paragraphs only, never a form field or an image a visitor makes.

### Data flow

```
wheel / keys / touch / reel / hash ──▶ director.go() / next() / setBeat()
                                          │ GSAP tween of director.t (2.6 s; 0.55 s reduced)
                                          ▼
    phaseOf(i) {live, enter, exit, beat} ── read every frame by each scene
    events 'change' | 'arrive' | 'beat' ── typography, hash, audio cues, React (useSyncExternalStore)
pointer ─▶ stage.pointer / drag / hover ── per-scene interaction
audio.levels (rms, low, mid, high, onset) ── strings, believe shaft
```

Only scenes with `phaseOf(i).live` render. The art rect of each mounted work is
published as `--art-l/t/r/b` on `[data-rect=key]`, so DOM text composes around
the real projected work.

### Fidelity rules

- Works hang fronto-parallel (quaternion copies the camera's): the projection is a similarity.
- On-screen height ≤ native pixels × `MAX_MAGNIFICATION` (1.0) × the parallax margin of 0.96 (`fitArt`). **Exception (the artist's request, 2026-12-10, "enlarge the artwork"):** the gallery (`Becoming.tsx`) measures native size in CSS pixels, as a browser shows an image, so works hang at their natural size on Retina and phone screens; the viewer shows a work at up to twice its natural size and alive (`gl/LiveArt.tsx`). Camera arrive and depart poses never come closer than rest.
- The art shader is one texture sample. sRGB, trilinear mipmaps, maximum anisotropy, a `flat` canvas, `#include <colorspace_fragment>`. A settled chapter is drawn straight to the screen, never resampled through a render target.
- DPR = `min(devicePixelRatio, tier cap)` (low 1, medium 1.5, high 2).
- Fidelity is measured with life off (`settle.cjs` loads `?life=off`).
- After shader or layout changes, run `node docs/qa/settle.cjs 1920 1080 1 fhd` and `… 1440 900 2 mbp`, then `python3 docs/qa/compare.py` in the same folder. Settled flat-area error must stay under 1/255.

### Critical implementation rules

- **Never pass `uniforms` as a JSX prop to `<shaderMaterial>`.** R3F 9 copies
  the object into the material's own uniforms, silently detaching anything you
  mutate later. Build `THREE.ShaderMaterial` once in `useMemo` and attach with
  `<primitive object={material} attach="material" />`.
- Uniform objects are created once and mutated in `useFrame`. No React state
  for per-frame values.
- Configure textures idempotently (`useTexture` may return a fresh array).
- Shaders end with `#include <colorspace_fragment>`; the Canvas is `flat`
  (no tone mapping) so the artwork's colour is reproduced faithfully.
- `three`, R3F and drei live only in the lazily loaded `Stage` chunk. Do not
  import them from `App.tsx`, hooks or `content/`.
- SplitText takes over text nodes: never re-render text inside `[data-split]`
  with changing content. Movement visibility is a class change only.
- A plane oriented with `useRestQuaternion` must come from a camera-like
  `lookAt` (PerspectiveCamera), or it faces away and is backface-culled.
- Works that are not needed at first paint (the collection) load with
  `useDeferredTextures`, never `useTexture` (which suspends the whole stage).
  `ensure()` holds only the bay in view and its neighbours on the GPU, each
  drawn no larger than the screen needs (all 37 at once is ~210 MB, which
  phones cannot hold).
- DEV handles: `window.__director` (go, next, prev, setBeat, setPaused, pose,
  release), `__scenes`, `__rects`, `__audio`, `__film`, `__manifest`; in the
  editorial edition `window.__edition` (st: the move under way, `busy`, `pos`,
  `story`; live: view, phone, motion; the wheel; flags; fns).
- Chapter II text is never shown behind a "Read more": each passage is a
  director beat (`CHAPTER_II_STEPS`), paced by the voice, or `readingTime` without it.
  A `[data-movement]` element may list several beats ("4 5 6").
- Environment typography is keyed to the article (`.env-<type>`), never to a
  changing attribute: SplitText measures lines once.
- After changing the manifest, regenerate `docs/ASSET-MANIFEST.md` with
  `node docs/qa/manifest.cjs` (dev server running).
- Use `pose()` to hold a transition for QA; never pause GSAP's global timeline.
- **No step at the very end of a CSS animation that must hold** (found 2026-12-21 on the logo's reveal mockup, in
  Chromium and WebKit alike): a finished animation's progress is reckoned from its delay and length in floating
  point and can fall short of 1 (1.9 s + 1 ms − 1.9 s is under 1 ms), so `animation: x 1ms step-end <delay>
  forwards` may never apply its last keyframe in live play, while a paused or seeked animation (every film and
  still) shows it right. Put a switch in the middle of a short animation instead (`2ms step-end`, its keyframe at
  `50%, to`), and test live, frame by frame, not only by seeking. (The site's own one-step animations, checked the
  same day, are infinite or hold nothing at their end.)
- **iOS Safari memory** (the artist's phone crashed choosing a chapter, 2026-12-12): never scale an
  element larger than the screen with a transform (each is one layer at the screen's density: the
  chapter card's ink was about 80 MB; it is now painted into a screen-sized layer, `--cc-r`); no
  standing `will-change` on many elements (`.line` had it on 1,100); a chapter that is not on screen
  runs no animations (`.is-gl .chapter:not(.is-on) *`).

### What froze his iPhone (2026-12-22), and the rules since

"After intro it goes black and freezes on my iPhone" / "stories freeze and … I can't move the circle". Three causes:

- **The first touch opened every song at once** (18 files, about 70 MB in seconds). `audio.unlock` now starts each
  song's element on a tenth of a second of silence made in code, and lets it go; a song's file is asked for only when
  it plays. Never point an element at a real song just to unlock it.
- **Seven of his works' films played together behind the exhibition's first screen**, and a film was shown before it had a
  frame. `gl/kit.ts` keeps them (`Clip`): a film is asked for when its work is drawn, two play at most on a phone (six
  on a computer), one rests 0.9 s after it was last seen and is let go after 12 s, and the painting stands until the
  film has a frame. Phones take `<id>-2s.mp4` (two thirds of the size: `clipFile`, content/motion.ts).
- **A voice line that did not load locked the whole page**: it was asked for again at once, for ever, with no frame
  between. The reader keeps the line that failed (`lost`, ed/read.ts) and reads it in silence; a file that comes late joins in.
  Anything that asks again when it fails must wait for something new first.

- **The exhibition gave up at the first fault** ("after Inteo ends it goes to a back screen then the editorial version of
  the site loads"): a lost graphics context, or one picture that did not load, took the stage down and the page opened
  as the editorial edition. Now the page stays, words and wheel on the chapter's ground, and the stage is built again
  behind them, a tier lighter (`onStageFailure`, App.tsx); only three falls in a minute inside a story hand that story
  to the edition, never the wheel. A picture that fails is asked for again and never throws (`gl/picture.ts`); pictures go to
  the graphics chip one at a time. Load the stage's pictures with `useArtTexture`, never drei's `useTexture`. The
  House's canvas goes at once if its context is lost.
- **The black screen after the intro was one power of a number below zero** (shaders.ts RAYS, `pow(1.-f,1.3)`, f = 63/63):
  Apple's chips make f a hair over 1, the power is then no number, it filled the rays' picture, and the light over the page
  was solid black for its 4.7 s. Read from his own iPhone (`src/rec.ts`, the preview's recorder: every pixel 000000, its
  alpha following 1 - 1.5 exp(-8.5 e) to the digit), after two guesses that were not it (the blend, a lost context).
  Neither Chromium's software drawing nor WebKitGTK shows it. **In a shader, never take a power of `1. - x` without
  `max(…, 0.)` or `clamp`**, whatever x is meant to be. `HouseScene.rays` also tries the light once, unseen (`dull`):
  solid black there, and the light is left out. The fault can be forced for a test: a NaN for that power, carried through.
- **The House's light over the page is plain alpha, never `mix-blend-mode`** (shaders.ts AFTERGLOW). Its pictures go back
  to the phone at the drop, and a clock takes it away should its frames stop.

Measured on the build, loaded by the end of the intro: exhibition 74.5 → 4.7 MB, editorial 74.4 → 5.4 MB. Changed films
and pictures take new names (the host's cache keeps the old ones).

### For search (2026-12-22)

The page's plain text (noscript) holds the twelve stories whole, in his words: `docs/qa/page-words.mjs` writes
`content/page-words.json` from the stories' data (run it after any change of words) and vite.config.ts puts them in.
Still open: a page of its own for each story, to be shown to him first (docs/SEO-AUDIT-2026-12-13.md).

## Production standards

- `npm run build` (tsc -b + vite) and `npm run lint` (oxlint) must pass.
- Visual QA at 1920×1080, 1440×900 @2x, 1100×690, 390×844 and 320 wide; reduced motion; `?gl=off`.
- **Safari's engine** (2026-12-21): Playwright here has Chromium only, so `docs/qa/webkit.cjs` drives WebKitGTK's
  MiniBrowser over WebDriver (its install line and use are in its header; nothing is added to the site): the same
  style, animation and SVG code as Safari, with another graphics layer. A strong check, not proof: the artist's
  iPhone is the last word. Check in both engines anything that hands one layer over to another: they place a mask
  and a clip path a fraction of a pixel apart (in Chromium a mask matches a fill and a clip path does not; in WebKit
  the reverse), measured on the logo's reveal mockup.
- QA flags: `?house=full|short|still|off` (the opening), `?gl=off` (editorial), `?gl=force` (allow software GL — headless
  QA), `?quality=low|medium|high`, `?audio=local` (play a local file through
  the engine), DEV-only `?film=<url>` (test clip). Deep links: `#<chapter>`,
  `#beginning-<1–26>` (one per passage), `#design-<1–64>`, `#breaking-<1–58>`, `#life-<1–51>` (Chapter VI: the title, the cards and the passages), `#becoming-1` (the closing words), `#becoming-2` and `#gallery` (the gallery, glided through). In dev, `window.__becoming` exposes `stage`;
  set `window.__QA = true` before load to disable GSAP lag smoothing.
- Performance budget: 60 fps on a 2020 integrated GPU at `medium`. The
  PerformanceMonitor steps quality down automatically; never raise the base
  cost of `low`.
- Motion: every animation must have a reduced-motion answer (usually: final
  state, no camera travel, frozen flow field, demand-rendered frames).
- No new runtime dependencies without discussion; everything here uses the
  locked versions in `package-lock.json`.
- Licensing: the bundled audio is the artist's own tracks and the guest
  songs he supplied with rights confirmed (`public/audio/`; his earlier
  Rythm core trap, Deep Motion, Middle Eastern mix, Dystopian Soundtrack,
  mixdown – final and DJ Set are `RETIRED_TRACKS`, their files in
  `archive/audio/`, not shipped; supplied by the artist 2026-12-09/10;
  see docs/ASSET-MANIFEST.md). Chapter II worlds may carry their own track
  (`ENV_MUSIC` in content/manifest.ts). Streams
  are copied unchanged; loudness is matched by each slot's `gain` (about
  −17 LUFS, true peak under 0 dBTP). Add a scene's music only when the artist supplies it
  and confirms the rights. Kazukii — "Take Your Time" is a reference only until
  sync rights and a master are supplied. The Spotify embed is independent and
  not synchronised. Do not add third-party imagery or fonts without a licence record
  (the OFL fonts: `public/fonts/OFL-*.txt`; Chipno, the artist's Envato
  Elements licence: `docs/licences/chipno.md`, his paragraphs only). Media and fonts the artist
  supplies are under his own licence (the artist, 2026-12-18: "everything is under my license don't need to ask"):
  record them and credit stock on screen, but do not ask him to confirm a licence.
- Git: feature work on phase branches (e.g. `phase-02-living-pigments`);
  never merge to `main` without the artist's sign-off.
- Environment: the artist's managed Mac must not have Node installed by us;
  compile and browser-test in GitHub Codespaces.
