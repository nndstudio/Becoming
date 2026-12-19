# The editorial edition, redesigned from top to bottom — research notes (2026-12-19)

Research before design, as the artist asked for all his sites ("be thorough and be willing to break all logic of how
we design our sites and be willing to research take detail notes on how we can evolve our sites to give the user the
best experience imaginable without borrowing from other sites but observing what they did and thinking how we can
build it 3x better"). Nothing here is built. Next, at his word: a discussion of these findings with him, then design
concepts (mockups), then his approval of the design flows, then the build, one change at a time.

## His brief, verbatim

- 2026-12-18: "Once this phase is completed we need to go back to editorial version and re work the design. I want it
  to flow better and rather than having square images, I want the look and feel to be the same as exhibition but also
  want to use some advanced gsap animations in the sections especially on the home page and how all interior page's
  load. It needs to feel seemless and each story needs to flow into it's own section effortlessly. this also needs to
  be built using advanced gsap and 3d.js to be able to accomplish this task. Please review then next phase will be
  design concepts then approval on the design flows. Thank you."
- 2026-12-18: "using square images is not acceptable on our sites unless I say so. Please do not use square usages
  again unless I agree to it."
- 2026-12-19: "Move forward then we need to begin total re design of the editorial version. It needs a lot of work"
- 2026-12-19: "Yes please - do research before you start . Remember the notes I sent you then let's re in sin and re
  design it to be as dynamic and visually stunning as the exhibition site. Research some of the best GSAP websites and
  let's learn from them and evolve the best sites into this version"
- 2026-12-19: "Re design it to be visually stunning - After you're done stop and let's discuss your findings and which
  of the award winning site designs you viewed we could enhance on our design."; "I already know editorial version
  isn't matching up to my expectations and needs a serious re design from top to bottom."

What that sets: a redesign from top to bottom, not a repair; the exhibition's look and feel (his works full screen
behind the words, alive; nothing boxed or square unless he agrees); stories that flow into one another with no seams;
advanced GSAP motion in every section, above all on the home page and as each story loads; built with GSAP and
three.js ("3d.js", read as three.js: to confirm with him).

## 1. The edition today, in brief (update 32's build, measured 2026-12-19)

He knows it falls short; these are only the facts the redesign has to answer. Headless Chromium with software
rendering, the build of a857927 served locally; computer 1440 × 900, phone 390 × 844 at 2×; scripts kept outside the
repository (capture.cjs, pairs.cjs, fixups.cjs, menujump.cjs).

- **How it is made.** `?gl=off` (or no WebGL) renders the exhibition's own document with `main.is-editorial`, which
  `src/editorial.ts` (444 lines) and `src/editorial.css` (879 lines) decorate: spreads with sticky panels, one reading
  column, reveals by IntersectionObserver, parallax and ink by custom properties written from its own frame loop. It
  uses **no GSAP and no three.js** (the site has GSAP 3.15.1 with every plugin; only the exhibition imports it).
- **Pictures.** 109 pass the screen on the way down; 68 of them are boxes among the words (67 on a phone), 14 of
  them square: the opening's three Arizona paintings, the Awakening's portrait (a 741 px square beside BE COMING.),
  I create, I listen, I explore, the design chapter's screens, and the gallery's 57 works in three columns. Only the
  spreads of I believe, The Breaking and Chapter VI fill the screen, and there the works step back almost to black once
  the words begin.
- **Seams.** Each story opens on its own flat field (navy, beige, green, black with a gold grid) and meets the next at
  a hard edge; I believe's first screen still shows the end of Beyond the Interface. The exhibition's worlds (Chapter
  II's strings of light, I believe's light, The Breaking's storm) and its per-story type choreography are absent.
- **Arriving.** The Menu scrolls smoothly through everything in between: to Chapter VI, 161,707 px (180 screens) of
  other stories in 1.5 s. A link to `#awakening` lands 521 px short (176 px on a phone) as pictures above it load.
- **Reading cost.** Scrolling at 1,800 px/s, 99.8 % of frames took over 33 ms on the computer (96.6 % on the phone):
  76.7 s of style recalculation (66.3 s on the phone), 10,677 recalculations in 1,440 frames, 3.6 layouts a frame. The
  frame loop writes `--ed-read` on the root every frame (the whole page restyles) and reads and writes each chapter's
  box in turn. Software rendering exaggerates the times; the recalculations are the page's own work.
- **Length.** 231 screens on the computer (213 on the phone): I believe 68, The Breaking 41, Beyond the Interface 40,
  Chapter VI 34, Chapter II 23, the gallery 16.
- **Chapter VI** is the nearest to the exhibition (designed in December with both editions in view): his films and
  photographs stay full screen behind the words. It is the bar the rest must clear.
- **To weigh in the build (site-wide, not the editorial alone):** the visitor's first tap anywhere starts the sound
  (by design, App.tsx: "The story is scored") and with it every song's element (`audio.unlock`, so an iPhone lets
  songs change later without a tap): opening the Menu requested all 19 songs, with her four room phrases (the door's
  prefetch), at once. Deliberate, for iPhones; its cost to phones on data is to be weighed.

## 2. The award-winning sites studied, and what each could lift in ours

Observed, never copied. Some could be opened here: Immersive Garden's own site (its pictures come from a host this
environment cannot reach) and Lusion's (it stays on its loader without a GPU); Active Theory refused the browser. The
rest were studied through their case studies, award pages and the studios' own write-ups. The 2026-12-10 playbook
(`Cinematic interactive sites playbook/`) holds the wider survey of 2024–2026.

| Site | Recognition | What it does | What it would lift in ours, made better |
| --- | --- | --- | --- |
| [Igloo Inc](https://www.awwwards.com/igloo-inc-case-study.html) | Awwwards Site and Developer Site of the Year 2024; [Webby 2026](https://winners.webbyawards.com/2026/websites-and-mobile-sites/features-design/best-visual-design-aesthetic/361001/igloo-inc) | "The intro animation is rendered in real-time, and flows seamlessly into the rest of the experience"; scene changes by "chromatic aberration, tech displacement and frost"; the interface drawn in WebGL; sound matched to the motion; measured throughout for low-end devices | The home page flowing straight into the first story with no break; transitions made from his own works' pixels (the ink), landing on the music's beat, not a generic effect |
| [Working Stiff Films](https://www.awwwards.com/working-stiff-films-case-study.html) | Awwwards case study, 10 Dec 2025 | "a single, uninterrupted sequence orchestrated through GSAP ScrollTrigger"; "We stitched multiple animations together to create transitions that feel fluid rather than sectional"; "No WebGL, no shaders — everything is DOM-based"; "Continuous scroll experiences rely heavily on pacing discipline" | His "each story needs to flow into it's own section effortlessly": the seams stitched, the pacing designed; with his living stage and music behind it, which STIFF does not have |
| [Inkwell](https://www.awwwards.com/inkwell-a-scroll-driven-narrative-for-ais-most-stealth-player.html) (SavoirFaire) | Awwwards case study, 2025 | One scroll where "Each scroll section became a scene"; a fixed pathfinder shows where you are; 90 images as KTX2 GPU textures; but "no traditional navigation or chapter skipping" | Each story a scene on one stage; a pathfinder (the exhibition's living string at the foot); GPU-compressed textures so phones hold his works; and, beyond Inkwell, the Menu and links arriving as beautifully as the scroll |
| [The David Whyte Experience](https://immersive-g.com/projects/david-whyte-experience) (Immersive Garden) | Awwwards Site of the Month and of the Day, FWA and CSSDA Site of the Day; the studio is Awwwards Agency of the Year 2025 | "An experiential website blending poetry, art, and sound to evoke memory and emotion … narrating his life story through poetry, 3D visuals, and bespoke soundscapes", with "dynamically rendered watercolor paintings representing key moments" | The nearest precedent to BECOMING: a life told in art, words and sound. Ours tells it in the artist's own works (each alive by its own recipe), his own music, his narrated words and his scripture seals, none of them commissioned for the site |
| [Lando Norris](https://www.awwwards.com/sites/lando-norris) (OFF+BRAND) | Awwwards Site of the Year 2025 and Users' Choice ([winners](https://www.awwwards.com/annual-awards/winners)) | WebGL, GSAP, 3D and gestures; bold type and motion; Animations 8.60 from the developer jury, Accessibility 7.00, its lowest | The confidence of its opening: monumental type and motion on the home page; and better where it is weakest, with the browser's own scroll, keyboard, reduced motion and every word readable |
| [Trionn](https://www.awwwards.com/sites/trionn-2) and Studio375's [Ten Years Away](https://tympanus.net/codrops/2026/07/08/ten-years-away-designing-an-interactive-comic-for-studio375s-tenth-anniversary/) | Awwwards Site of the Day, 27 Jul 2026 (Trionn); Codrops write-ups, July 2026 | Trionn: GSAP, three.js, Lenis on GSAP's ticker, sound made at runtime ([architecture](https://tympanus.net/codrops/2026/07/15/the-architecture-behind-trionn-coordinating-gsap-three-js-lenis-and-web-audio/), read through search only); Accessibility 6.60. Studio375: one fixed canvas for every visual, GSAP for the words (search snippet only) | The architecture: one canvas behind the words, GSAP conducting both; without the smooth-scroll library (below) |

Also seen this month on Awwwards ([GSAP](https://www.awwwards.com/websites/gsap/), [storytelling](https://www.awwwards.com/websites/storytelling/)):
booleanSequence (Site of the Day 18 Dec 2026), Quynh Folio (17 Dec), Esther (Studio Freight), Adhoc Studio (1minus1),
Yogi Suria — One Thread (Site of the Day 14 Dec 2026). Webby 2026, Best Visual Design – Aesthetic
([list](https://winners.webbyawards.com/winners/websites-and-mobile-sites/features-design/best-visual-design-aesthetic)):
among the honorees Air, ESPN History of F1 Design, Language Explorer, Porsche Motorsport and The History of Jailhouse
Lawyers; Igloo Inc is listed too.

### What the best share

1. **One continuous stage.** One canvas, or one DOM sequence, for the whole story; scenes change inside it rather than
   page sections starting and stopping (Igloo, Studio375, STIFF, Inkwell).
2. **The transition is the design.** "Fluid rather than sectional" (STIFF); Igloo's frost and displacement.
3. **Pacing over effects.** Both STIFF ("pacing discipline") and Igloo ("Procedural approaches need to be chosen
   carefully") warn against too much.
4. **A sense of place:** Inkwell's pathfinder, Immersive Garden's counter.
5. **Sound with motion** (Igloo, Trionn).
6. **Performance as craft:** GPU textures (Inkwell), measuring throughout (Igloo), reused timelines (STIFF).

### Where they fall short, and where BECOMING can be 3× better

1. **Accessibility is their lowest score** (Lando Norris 7.00, Trionn 6.60). Most keep WebGL in step with the page by
   taking over the scroll (Lenis); taking over the scroll disorients and tires readers
   ([NN/g, Scrolljacking 101](https://www.nngroup.com/articles/scrolljacking-101/)). Ours keeps the browser's scroll.
2. **Their words are slogans.** BECOMING has 242 narrated passages of his own words; the reading must stay calm and
   legible while the world moves.
3. **Their imagery is made for the site.** His works are the story: no award site has a collection of original
   paintings each brought to life by its own recipe.
4. **Phones.** Heavy GPU pages are killed and reloaded on iPhones (WebKit bugs
   [300782](https://bugs.webkit.org/show_bug.cgi?id=300782), [195325](https://bugs.webkit.org/show_bug.cgi?id=195325),
   [229606](https://bugs.webkit.org/show_bug.cgi?id=229606)); the site met this on his phone (2026-12-12).
5. **No way in but the start.** Inkwell allows no chapter skipping; BECOMING has the Menu, a link to every passage,
   the guide and search, and each must arrive as beautifully as the scroll.

## 3. The platform, December 2026

- **GSAP 3.15**, every plugin free for commercial use since 30 April 2025
  ([Webflow](https://webflow.com/updates/gsap-becomes-free)): ScrollTrigger (scrub, pin, snap), SplitText (masked lines,
  words and letters), Flip (a thing moving from one place in the layout to another), DrawSVG (the seals, the string,
  the Temple's plan drawn), MorphSVG, Observer, CustomEase. Already installed; nothing new to add.
- **CSS scroll-driven animations** in every engine: Chrome 115 (July 2023), Safari 26 (September 2025;
  [WebKit's guide](https://www.webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/)), Firefox
  159 (27 October 2026; [InfoQ](https://infoq.com/news/2026/12/firefox-159-scroll-animations)). Transform and opacity
  run with the scroll off the main thread: the reading's glides and fades cost no script.
- **View Transitions** within a page, Baseline since October 2025
  ([web.dev](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available)): a change of
  state animated from a snapshot (the Menu's chapter name becoming the story's title as the story opens).
- **One canvas behind a scrolling page.** Lusion's [WebGL-Scroll-Sync](https://github.com/lusionltd/WebGL-Scroll-Sync):
  a fixed full-screen canvas performs best, but it trails native scroll by up to a frame, which is why sites took over
  the scroll; 14islands' [r3f-scroll-rig](https://github.com/14islands/r3f-scroll-rig) keeps one canvas with a
  smooth-scroll library for the same reason, and notes that browsers limit WebGL contexts. **In BECOMING the frame
  cannot be seen:** his works fill the screen behind the words, so nothing on the canvas lines up with a box in the
  page; a full-screen picture or an ink wipe a frame behind is invisible. The edition can keep the browser's own scroll
  (no library, no scroll-jacking) and still have one living stage.
- **iPhone memory:** few and small textures (three on the GPU at most, as Chapter VI's stage keeps), a capped density,
  the canvas never resized while scrolling, context loss answered by the CSS light (as the meditation room).
- **Weight:** the exhibition's stage loads 290 KB of compressed script in two files (199 KB with three.js, 91 KB of
  scenes) beside the site's 231 KB; loaded after the first screen, as the exhibition does, the first paint stays fast.

## 4. Directions for the design concepts (to discuss with him; nothing decided)

1. **One living stage behind the reading.** The exhibition's own stage in one fixed canvas behind the words: his works
   full screen and alive, Chapter II's strings of light, I believe's light, The Breaking's storm, Chapter VI's films.
   The scroll is the director's clock: the exhibition's scenes, moved by the reader. Never a box, never a square crop.
2. **Seamless stories.** As one story ends, the guide's ink spreads in the next story's colours, scrubbed by the scroll
   (the exhibition's ink transition); at its middle the next story's numeral lands on the beat of its song, the name a
   beat later, as the music crosses over. Picture, ink, type and music cross together; no hard edges.
3. **The home page.** An opening, not a heading and a collage: his mark drawn in light, BECOMING, the welcome; the scroll
   opens it into the Awakening (the colour portrait, full bleed) as the exhibition's seal opens into the navigation.
   Designed so the new intro (the next phase) grows from it.
4. **How each story loads.** From the Menu or a link, the story's title takes the screen at once (the Menu's chapter name
   moving into place, by Flip or a View Transition) while the story's world opens behind it; the page jumps under that
   cover, never scrolling through the stories in between. A link to a passage lands on the passage.
5. **Reading stays sacred.** One centred column; passages glide in and hold while read, by CSS scroll timelines and
   GSAP timelines on transform and opacity only; statements fit the screen; no whole-page restyle in a frame.
6. **Each story moves its own way**, as in the exhibition (`useChapterText` PLACES: light, wave, strobe, converge,
   grow, tremor, scan, ascend, stamp, letters), by SplitText with masks and DrawSVG.
7. **The gallery.** His works one at a time, as the exhibition's glide (the artist, 2026-12-10: "glide at ease without
   using numbers"; "a more editorial style layout, very clean and very very modern"): each work whole, large, alive,
   alternating sides, its words beside it. Not a grid.
8. **Phones first.** The stage at most 1.5× density, three textures on the GPU, films at 720p, context loss answered
   by the CSS light, nothing that makes a phone reload; measured on the phone before he sees it.
9. **Unchanged:** every word in the page as text, the links to every passage, the guide and narrator, the keyboard,
   reduced motion (the same compositions, still), search; without WebGL, the same edition in CSS light and still frames.
   The HUD and the navigation's sacred geometry are not touched.

## 5. Questions for him

1. Which of the sites above should the concepts build on: all, or the ones he picks?
2. "3d.js": three.js, the library the exhibition is built on?
3. The two editions: the exhibition stays the directed film (it moves by beats); the editorial edition becomes the same
   story told by scroll, as rich as the exhibition, with a still version for devices without WebGL and for reduced
   motion. Is that the split he wants?
4. The home page and the new intro: design the editorial opening now and let the new intro grow from it, or the other
   way round?
5. The gallery: each work whole at its own shape (as the exhibition's gallery, which he approved), or full screen
   behind its words?
6. Length (231 screens): every passage on its own screen, or each scene's world held while its passages change in place?

## 6. Next, at his word

The discussion; then the design concepts as mockups in both editions, computer and phone: the home page into the
Awakening, one seam between two stories, a story loading from the Menu, a scene's reading, the gallery. Then his
approval of the design flows, then the build, one change at a time.

## 7. Combining Immersive Garden, Inkwell and Lando Norris (his pick, 2026-12-19)

The artist, after the findings: "We can borrow from immersive garden but inkwell has some very nice visuals and Landon
Norris has nice bold type and motion. How can we combine all 3 into our editorial design"; then "Think of a way we can
combine and create an immersive visual experience borrowing from all 3 of these sites . That's what we need".

### What each does, as their pages say (read again 2026-12-19)

- **Immersive Garden, the David Whyte Experience**
  ([project page](https://immersive-g.com/projects/david-whyte-experience)): "dynamically rendered watercolor paintings
  representing key moments in Whyte's life, mirroring the fluidity of his poetry"; "Through 3D WebGL visuals and custom
  sound design, the site created a multi-sensory experience". How the paintings move, the type and the navigation are
  not described.
- **Inkwell** ([case study](https://www.awwwards.com/inkwell-a-scroll-driven-narrative-for-ais-most-stealth-player.html)):
  "gradients (soft, atmospheric tones that nod to Inkwell's Los Angeles homebase)"; "the site uses geometric structures
  to anchor key moments"; "The rotating wheel in the hero section" is "a central motif, signaling complexity and systems
  thinking"; "isometric compositions" that "break from the typical full-bleed format"; "Each scroll section became a
  scene. The transitions, the motion, even the pacing were designed like a movie"; physics by RapierJS "to support the
  scroll-driven dynamics"; "a static pathfinder … shows you where you are in the narrative—but it doesn't let you
  jump forward or back"; "Subtle hover effects bring interactivity without spectacle". Its palette and type are not given
  (its Awwwards site page did not load).
- **Lando Norris** ([Awwwards](https://www.awwwards.com/sites/lando-norris)): two colours, #D2FF00 and #111112 (an
  electric lime on near-black); "dynamic interactions, bold visuals"; tags 3D, Gestures / Interaction, WebGL, GSAP. Its
  typefaces and the mechanics of its motion are not given.

### The concept: one turning wheel, one living painting, one bold voice

Three layers, one from each, each made his own:

1. **The structure, from Inkwell: the wheel.** Inkwell's rotating wheel signals "systems thinking"; ours is his sacred
   geometry, the ring of his twelve stories in the navigation's language (the HUD itself untouched). It builds itself by
   compass from one point of light while the page loads (Immersive Garden's 00 to 100, made a construction: I PUNCTUM …
   VIII SPIRAL), turns with the scroll, and locks on each story's marker on the beat of its song. It is the pathfinder
   too, at the top, and unlike Inkwell's it lets the visitor jump. Each story is one scene, paced like a film; each key
   moment is anchored by its geometry (I believe's seals, the Temple's plan, The Breaking's seal, whose pieces drift and
   close with real physics). Soft atmospheric gradients, as Inkwell's nod to Los Angeles, come from each work's own
   colours (`content/palettes.ts`) and Arizona's light at the visitor's hour (`content/localtime.ts`).
2. **The world, from Immersive Garden: the living painting.** Behind everything, one stage where his works live full
   screen by their own recipes (never boxed); between stories one work runs into the next like wet watercolour,
   scrubbed by the scroll (the exhibition's ink, with the `wash` treatment's bleeding colour); the music crosses over and
   the narrator reads. Theirs are paintings made for the site; his are the story itself.
3. **The voice, from Lando Norris: bold type and one electric colour.** Near-black ground and one electric colour per
   story, drawn from the work on screen as the guide's colour already is (`content/tone.ts`: the colour portrait's
   magenta in I create; the design chapter keeps its gold), never a borrowed lime. Monumental titles in Archivo Black
   and Anton move with the scroll: they slice, slide and scale, and their letters open as windows onto the living
   painting, growing until it fills the screen. Works and type lean to the pointer. The reading itself stays calm:
   Chipno in one column, statements in Bodoni.

The flow the mockups would show:

- **The opening:** black; a point of gold light; the wheel constructs itself as the page loads; BECOMING lands huge with
  the welcome; scrolling turns the wheel, the letters of BECOMING become windows onto the living colour portrait and
  grow until it fills the screen: the Awakening.
- **A story arriving** (by scroll, the Menu or a link): the wheel turns to its marker and locks on the beat; its title
  strikes in its electric colour, then opens onto its living world. From the Menu, no scrolling through other stories.
- **Inside a story:** one held scene, his work alive in its own gradients; passages through the calm column; key lines
  in bold type crossing the screen; the section's geometry anchoring its key moment.
- **Between stories:** the painting runs like watercolour into the next work, the music crosses, the wheel turns a notch.
- **The gallery:** the wheel becomes a dial of his works, one notch a work, each whole, alive, its name in bold type.
- **Phones:** the same three layers, the wheel small at the top, the type sized to the screen.

Better than each: Immersive Garden's paintings were made for the site, his works are his life; Inkwell's geometry is
decoration and its pathfinder cannot jump, his geometry carries scripture and the wheel takes the visitor anywhere;
Lando Norris's bold type carries slogans and scored 7.00 for accessibility, his carries his own story with the
browser's own scroll, every word readable and reduced motion answered.
