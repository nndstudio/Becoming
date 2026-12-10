# BECOMING 2.0 — Phase 02 / Living Pigments — Implementation report

Branch: `phase-02-living-pigments` (from `main` @ `2bf75b4`, Phase 01 The Awakening), built on top of the earlier branch commit `29c68d2`.
Audience: ChatGPT (review), Niels Nielsen (creative sign-off).

## C. The Living Memoir — Master Cinematic Production Directive (2026-12-09)

Built against the artist's directive "BECOMING — The Living Memoir". What
exists now, and what does not:

| Directive item | State |
| --- | --- |
| Centralised asset manifest | `src/content/manifest.ts`; `docs/ASSET-MANIFEST.md` generated from it. Every scene's music, video, ambience, works, camera, type, transitions and preload, each with a status (ready / proposed / missing / reference / withheld). |
| Opening, 35–45 s, five movements | 40 s on a pausable clock: Silence → the three Arizona paintings in a dawn light read from their own colours → the last painting flows into the colour portrait as pigment (between works only) → the portrait, settled, in a light of its own colours → BECOMING, then the Awakening on the same work in the same place. Skip stays. Reduced motion: no camera travel, a plain dissolve instead of pigment flow. **Footage: still missing** — the paintings are shown as paintings and the slate says so. |
| Chapter II, six environments | The pastor's son (three lancet windows of light), Six years old (a bedroom window crossing the wall as the afternoon passes; six playable strings), Music and faith (church light and strings together), Somewhere by the ocean (open water, window panes sliding past like a bus), The first stage (dark; one light from above), The boy within (the bedroom window in a lower sun). Built from light, the room and strings; **no footage exists and none is invented**. |
| Complete story, no Read More | All 29 paragraphs, verbatim, in 26 passages (director beats, `#beginning-1…26`), each with its environment's typography. Paced reading while playing (≈170 wpm); Pause holds it; arrows, wheel, keys and the environment buttons always work. The `<details>` panel is gone. The editorial edition shows the whole text. |
| Living-art treatment per work | Story works: their chapter treatments. Arizona paintings: dawn light in their own colours. Collection (37): a light pool in each work's own two colours, from the side its light comes from, breathing; the viewer takes the same colours (`content/palettes.ts`, read from the pixels). **Jesus is King: alive** at the artist's request (below). All marked *proposed* pending the artist's review. |
| Music per scene (Kazukii) | Every scene has a music slot; the engine crossfades between them and Pause holds them. **Ready: the opening** — the artist's "Rythm core trap" (Launchpad export, 2:52; ownership confirmed by the artist). The other eight scenes: **missing** until the artist supplies tracks. Sound still starts only when the visitor turns it on (browsers require a gesture). |
| I believe | The lion with the Star of David (artist's file, cut-out, lossless WebP) hangs beside Jesus is King in the same shaft of light. Jesus is King is alive: the figure breathes and leans towards the visitor, the halo's rays turn, the sunburst turns the other way, a glint crosses the lettering, the stars catch the light — only the poster's own pixels, no blur (`shaders.king`). Still in reduced motion. Evidence: `docs/qa/evidence/king-alive.mp4`. |
| Playback controls | Pause/Play in the masthead and in Chapter II: holds the opening's pictures, cards, music and auto-advance, and the paced reading. |
| Preloading | When a scene settles, the images of the scenes it leads to are warmed (`SCENES[].preload`). |
| Video textures | The opening's footage path (VideoTexture) is unchanged and tested with a development clip; Chapter II video slots exist in the manifest but have no compositing path until footage is supplied. |
| Environmental sound | Slots in the manifest, all **missing**; nothing is synthesised in their place. |

Validation (headless Chromium, SwiftShader, dev server): opening at 1440×900 and
390×844 (movements, cards, magnification ≤ 0.96 for the paintings, 0.54 for the
portrait; pause holds the clock exactly; auto-advance to the Awakening); Chapter II
at both sizes, all 26 beats (one passage visible at a time, hashes, environment
typography, 34 text blocks = 29 paragraphs + 5 lines, no `<details>`, paced
advance); music (plays in time with the opening clock, holds on Pause, resumes in
sync, fades out on leaving); I believe at both sizes; no console errors. Fidelity
(settle + compare, before the living poster): flat-area error 0.38–0.52/255.
Jesus is King now changes by design while live; compare it with motion off.

Limitations: no footage, no ambience, eight scenes without music yet; real-GPU
performance not measured here; the bundled track is 5.4 MB (AAC 252 kbps in an audio-only .mp4, copied
unchanged — a smaller web encode is possible if the artist wants it).

## B. The collection and the Arizona paintings (from nnart.co)

At the artist's request, works from the studio site nnart.co were added.

- **Still becoming** now has five movements. Movement 1 is the exhibition's
  four story works, as before. Movements 2–5 walk the camera sideways along
  the same wall to **the collection**: 37 works hung salon-style in four
  bays (10, 9, 9, 9). Every work is a button (`Work n of 37: <description>`)
  that opens an accessible dialog with the work whole, at native size or
  smaller. Arrows step through, Escape closes and returns focus. Deep links
  `#becoming-2…5`. The editorial edition shows all 37 in a grid.
- **Opening film without footage:** the three Arizona desert paintings hang
  one per title card across a 12 s title sequence. Between paintings the
  frame passes briefly through dark; a settled painting is untouched. The
  slate says the footage is not yet supplied and that these are paintings.
- **Sources:** the site's own web copies, kept byte for byte; most are 640 px
  on the long side, so they hang small (max magnification 0.61 on the
  collection wall; 0.95 for the Arizona paintings at 1440×900). The site's
  generated room mock-ups and backgrounds were not imported. `slot.06` is
  identical to `inri.webp` and stays out pending approval by name. Titles
  are not in the site's code, so none are shown; alt text describes.
- **Performance:** the collection (6 MB) loads in the background when the
  visitor is within two chapters of Still becoming; it never delays first
  paint. Wall shadows now cover up to 12 works.
- **Evidence:** `docs/qa/evidence/collection-and-arizona.jpg`,
  `collection-phone.jpg`; `docs/qa/collection.cjs`. Fidelity of the story
  works is unchanged (`compare.json`).
- **Needed from the artist:** titles (and years, media) for the 37 works and
  3 paintings; original files to replace the web copies; a decision on the
  INRI work.

## A. Creative architecture reset + Chapter II (current state; awaiting review)

BECOMING is no longer a scrolling page. It is a directed sequence of nine
chapters on one persistent WebGL canvas, and every chapter is also complete,
accessible HTML. The artwork, the approved copy, the fidelity pipeline from §0,
the Spotify embed and the docs were kept. The scroll layout, the prelude and
the pigment/dust shaders were removed (`LivingPigments.tsx`, `prelude.ts`,
`useChoreography`, `usePrelude`, `activeEnv`, `pigment.*`, `dust.*`).

### What is implemented and working (with browser evidence)

| # | Brief item | State | Evidence |
|---|---|---|---|
| 1 | Persistent Three.js environment, independent scenes | Working. One Canvas; nine `THREE.Scene`s with their own cameras, mounted via `createPortal`. Only live scenes render. | `docs/qa/sheet-1920x1080.jpg`, `sheet-1440x900@2x.jpg` |
| 2 | Cinematic director | Working. `director.ts`: chapter + movement state, 2.6 s GSAP move (0.55 s reduced), queue, auto-advance, camera arrive/depart per scene. Wheel (momentum absorbed), touch, keys, reel, hash. | `evidence/report.json` (navigation, boundaries) |
| 3 | Opening-film architecture for real Arizona footage | **Architecture only.** Video pipeline (shared `<video>` → VideoTexture, cover-fit, push-in, titles timed to the film's duration, auto-advance at the end) is proven with a generated test signal labelled "TEST SIGNAL – NOT FOOTAGE" (DEV-only `?film=`). In production `FILM.sources` is empty, so the film is a typographic title sequence with an on-screen slate saying the footage is not yet supplied. | `evidence/film-and-reduced.jpg` |
| 4 | Multi-layer artwork environments | Working. Wall shader per chapter (palette, window light, horizon/water, shaft, spotlight with engraved pattern, cast shadows), dimensional type planes, colour-separation plates, strings — all behind or around the work, never on it. | sheets |
| 5 | Organic transition shader | Working. Ink-stain front in the incoming palette with a slight pull of the outgoing frame; both scenes render to HalfFloat targets only during the move; settled chapters render straight to screen. | `evidence/transition.jpg` |
| 6 | Spatial typography | Working. HTML text (SplitText masks, wipes, driven by the director, not scroll) plus canvas-text planes in depth (BE / COMING, prologue fragments, Chapter II numerals). | sheets |
| 7 | Distinct composition + interaction per chapter | Working: Awakening *move to look around* (parallax between type layers); Prologue *steer through the words*; II *movements, strings*; I create *drag to walk around*; I listen *touch the string*; I explore *move the light*; I believe *stay a while* (stillness brightens the shaft); Still becoming *choose a work*. | `evidence/interaction.jpg` |
| 8 | Cinematic chapter navigation | Working. Bottom reel with ticks/labels/prev/next, keys (arrows, PgUp/Dn, Space, Home/End, digits), deep links `#chapter`, `#beginning-N`, `aria-live` announcements. | report.json |
| 9 | Audiovisual engine | **Engine working; no cleared music connected.** WebAudio analyser (rms/low/mid/high/onset) drives strings and the believe shaft; Karplus–Strong plucks; per-chapter soundtrack cues. Proven with a local file (`?audio=local`) and a generated test WAV. Kazukii on Spotify plays in the embed, independently — Spotify audio cannot be analysed or synchronised. | report.json (audio levels) |
| 10 | Performance profiles, reduced motion, accessibility | Working. Quality tiers with PerformanceMonitor stepping (`?quality=` pins); reduced motion = demand rendering, 0.55 s dissolves, no film autoplay, starts at the Awakening; inert off-screen chapters; complete editorial edition (`?gl=off`). | `evidence/film-and-reduced.jpg`, `evidence/editorial-full-page.jpg`, `evidence/phone-390x844.jpg` |

### Chapter II — The Beginning

- Canonical text: `src/content/chapter-02.json` (verbatim from the author's
  handoff; also `docs/chapter-02/`). Five movements: Roots, Discovery, Freedom,
  The First Stage, Reflection — 29 paragraphs, all present in the DOM.
- Each movement is a director *beat*: the camera, window light, water,
  stage light and strings change within one room; only the movement's own
  lines travel. ArrowDown/wheel steps through movements before leaving the
  chapter; going back enters at movement 5. URLs `#beginning-1…5`.
- Each movement shows its cinematic statement (`line`); the complete text is
  one click away in "Read this passage" (no animation). The editorial edition
  shows every paragraph inline.
- Text-first: no photographs or footage were supplied and none were made.
  The six strings (standard tuning) can be played in movements 2 and 5.
- Soundtrack: "Kazukii — Take Your Time" shown as a reference only.
- Archive corrected, not overwritten: `docs/chapters.js` and `docs/beats.json`
  index 1 now say *six* (not thirteen) and are marked superseded;
  `docs/ARCHIVE-NOTES.md` records why. Arrays stay aligned.

### Fidelity (re-measured, `docs/qa/compare.json`)

All works at or below native resolution: max magnification 0.960 at 1440×900@2
(the clamp), 0.42–0.74 at 1920×1080@1. Flat-area error against the source is
0.40–0.52/255 wherever flat areas exist. Edge error is the difference between
mipmapped downsampling and the Lanczos reference; the warm bias on *I believe*
(+7.9 in §0, +10 now at a slightly smaller scale) is the same effect.

### Validation performed

- `npm run build` scope: `tsc -b` clean; `oxlint` 0 warnings / 0 errors.
- Headless Chromium + SwiftShader (software WebGL; no real GPU, so no
  frame-rate claims): settled captures at 1920×1080@1, 1440×900@2,
  390×844; behaviour script `docs/qa/evidence.cjs` (15 stages); no page errors.
- Not done: real-GPU performance, Safari/iOS, screen-reader pass with a
  human, Codespaces run (this was a cloud container).

### Limitations and what is needed from the artist

1. **Arizona footage** (original files) for the opening film. Until then the
   film is honestly a title sequence.
2. **Music**: Kazukii masters/stems *and* sync rights to drive the engine; or
   other cleared audio. The Spotify embed stays independent.
3. **High-resolution originals** (≥ 2400 px on the long side) — today's files
   cap the works at ~0.4–0.7 of the screen height.
4. Optional authorised media for Chapter II (photos, recordings); the chapter
   works without them.
5. Not merged to `main`. On 2026-12-09 the artist approved publishing this
   phase to the shared preview link (claude.ai artifact); no other deployment.

## 0. Rendering and art-direction correction (approved basis; superseded in layout by §A)

ChatGPT's audit of the exported bundle found that the first Phase 02 build
treated the artwork as raw material for effects. This revision reverses that.
**BECOMING is now staged as a contemporary digital fine-art exhibition.** The
artwork is presented pristine. Dimensionality comes from the room around it.
No new chapters or effects will be added until this correction is approved.

### Removed from the artwork surface

| Effect | Status |
|---|---|
| RGB channel split / chromatic aberration | Removed |
| Procedural film grain | Removed |
| Derivative lighting and specular highlights | Removed |
| Luminance relief, breathing noise, scroll bend, pointer press, ripple and swirl | Removed |
| Continuous flow-field UV advection | Runs only while `motion > 0`: a transition, the prelude or the prologue retreat. It is 0 when a work is settled. |
| Wet-paper edge erosion | Runs only while the work retreats (prologue and prelude). Settled alpha is exactly 1. |
| Echo layer (blurred copy behind the work) | Removed (`echo.glsl` deleted) |
| Atmosphere shader | Replaced by a lit gallery wall (`atmosphere.frag.glsl` deleted) |
| Pigment dust in front of the work | Moved behind it: dust lives between the wall and the art (z −0.3 … −1.45) and never crosses it. The prelude tunnel is unchanged. |

When a work is settled, the fragment output is **one texture sample of the
original at its own UV**: an sRGB texture, a `flat` canvas with no tone
mapping, and `#include <colorspace_fragment>`. The vertex stage is a flat quad.

### The room: dimensionality without touching the art

Layers, from back to front:

1. **Gallery wall** (`wall.frag.glsl`): the environment palette, a soft pool of light above the work, and a radial falloff into shadow.
2. **Cast and contact shadow** of the mounted work on the wall. These are analytic (an SDF box), offset down and right as if lit from upper left. No shadow maps are used.
3. **Pigment dust**: sparse points, 1–3 px, coloured from the artwork and floating between the wall and the mount.
4. **Mount edge**: a 5 cm dark panel edge behind the work, so it reads as an object hung in space.
5. **The artwork**, mounted **fronto-parallel to the camera**. The mount's quaternion copies the camera's, so the projected image is a pure similarity: no keystone, no shear and no non-uniform resampling. The camera still yaws and pitches between shots, so the wall, the shadow and the dust carry the perspective.
6. **Typography (DOM)**: the chapter copy and a museum-style wall label (artist, work label). The label is positioned from the artwork's projected rectangle (`--art-left/top/right/bottom` CSS variables, published by the scene each frame).

### Fidelity rules

- **Magnification clamp:** the on-screen height of a work is capped at its native pixel height × `MAX_MAGNIFICATION` (1.0) in device pixels (`layoutFor` in `LivingPigments.tsx`), so nothing is ever enlarged beyond its source. At DPR 2 the clamp is what sizes the work on screen.
- **DPR:** `min(devicePixelRatio, tier cap, 2)`. The tier caps are low 1, medium 1.5 and high 2, and desktops start at high. `PerformanceMonitor` steps down on sustained slowdown. An explicit `?quality=` pins the tier for QA.
- **Filtering:** sRGB texture, trilinear mipmaps and maximum anisotropy (relevant only for the off-axis prelude panels). Magnification uses linear filtering, but by construction it never exceeds 1.0.
- **Crop:** only `ink` is cropped, to the drawing inside the mock-up photograph (`[0.228, 0.255, 0.772, 0.728]` → **836×484 px** of source).

### Measured (headless Chromium + SwiftShader, settled chapters)

`magnification` = device pixels on screen ÷ native source pixels (height).

| Viewport | color (01) | create (03) | ink (04) | ornament (05) | king (06) | outro (07) |
|---|---|---|---|---|---|---|
| 1920×1080 @1 | 0.750 | 0.748 | 0.898 | 0.466 | 0.469 | 0.698 |
| 1440×900 @2 | 0.982 | 0.980 | 0.979 | 0.733 | 0.784 | 0.988 |

**Source vs settled render** (`docs/qa/compare.py`). The rendered quad is
rectified from its projected corners. The source crop is Lanczos-resized to the
same pixel size and diffed, ignoring a 3 px border.

| Viewport | Work | Source px | Rendered px | PSNR | Mean abs err (0–255) | Flat-area error |
|---|---|---|---|---|---|---|
| 1920×1080 | color | 960×960 | 720×720 | 33.5 dB | 2.90 | — |
| 1920×1080 | ink | 836×484 | 750×435 | 31.2 dB | 3.08 | — |
| 1920×1080 | ornament | 1536×1536 | 716×716 | 26.7 dB | 8.23 | — |
| 1920×1080 | king | 1024×1535 | 481×720 | 24.1 dB | 8.77 | 0.50 |
| 1440×900 @2 | color | 960×960 | 943×943 | 37.4 dB | 1.89 | 0.44 |
| 1440×900 @2 | ink | 836×484 | 818×474 | 31.5 dB | 2.97 | 0.46 |
| 1440×900 @2 | ornament | 1536×1536 | 1126×1126 | 30.5 dB | 5.15 | — |
| 1440×900 @2 | king | 1024×1535 | 803×1203 | 27.6 dB | 5.40 | 0.45 |

How to read these numbers:

- In flat regions the error is **under 0.5/255**, with no systematic tint, so colour reproduction is exact to quantisation. Ornament has no flat regions.
- The residual difference sits entirely on line edges. It comes from resampling (GPU trilinear minification against a Lanczos reference) and grows with the downscale factor, which is why ornament and king at 0.47× score lowest.
- **No pixels are invented.** Where a work is shown larger, it is because the source has the pixels.

Screenshots are in `docs/qa/sheet-1920x1080.jpg` and `docs/qa/sheet-1440x900@2x.jpg` (contact sheets). The full-resolution lossless frames and comparisons (about 50 MB) are delivered outside git. To reproduce:
`node docs/qa/settle.cjs 1920 1080 1 fhd`, `node docs/qa/settle.cjs 1440 900 2 mbp`, then `python3 docs/qa/compare.py`.

### Request to the artist: high-resolution originals

The current assets limit how large a work can honestly be shown. To present
each work at about 80 % of a 1440×900 @2x viewport height without upscaling,
the source should be at least **2400 px on its shortest side**. 4000 px or more
would serve 5K displays.

| File | Now | Problem |
|---|---|---|
| `color.jpg` | 960×960, JPEG | Lowest resolution of the set; JPEG artefacts on edges |
| `ink.webp` | 1536×1024, mock-up photograph | The drawing itself is only ~836×484 px; a flat scan of the drawing is needed |
| `king.webp` | 1024×1535 | Acceptable at 1080p; too small for @2x |
| `ornament.webp` | 1536×1536 | Acceptable at 1080p; too small for @2x |

Please supply lossless (PNG or TIFF) or maximum-quality exports. Once they
arrive, the clamp lets the works grow automatically; no code change is needed.

## 1. What changed, in one paragraph (original Phase 02 build — see §0 for what was since removed)

Phase 01 was an editorial page: images in containers with scroll parallax.
Phase 02 replaces that with **one continuous real-time scene**. A fixed React
Three Fiber canvas holds a room built from the original artworks; the DOM above
it carries only typography. An ~11 s **prelude** flies the camera down a
corridor of pigment dust past *ink*, *ornament* and *king*, each surfacing from
the void and eroding behind the lens, before easing into the opening shot as
*color* condenses and the room dawns from black to paper. Scrolling then moves
the same camera through six more worlds; each artwork dissolves into the next
along its own tonal structure while the palette, depth, dust and camera change
together. A complete editorial edition remains for no-WebGL, user choice, and
failure.

## 2. Implementation decisions

| Decision | Why |
|---|---|
| Single fixed canvas + transparent DOM chapters | Seamless transitions are impossible across separate canvases or image boxes. One camera, one room. |
| `stage` mutable store between GSAP and R3F | Per-frame values must not re-render React. GSAP writes, `useFrame` reads. |
| `stage.world` float driven by ScrollTrigger arrivals (top 80% → 20%) | Sticky 230svh chapters give dwell time; transitions happen only between chapters. |
| ~~Luminance → relief in the vertex shader~~ | Removed in §0: the art stays flat and pristine. |
| Dissolve key = fbm × 0.62 + incoming luminance × 0.38 | The incoming work's darkest ink arrives first — the transition belongs to the art. |
| Presence = edge erosion, not opacity | Only while a work retreats (the prologue and the prelude); never while it is settled (§0). |
| ~~Echo layer~~ | Removed in §0; depth now comes from the wall, light, shadow and mount. |
| Dust colour sampled from the artwork | Particles are literally the painting's pigment. In the prelude they line the flight path; at rest they sit **behind** the work (§0). |
| Prelude timing in `gl/prelude.ts`, consumed by both GL and DOM | Typography cues are locked to each work's closest pass. |
| Skip = fast-forward the same timeline (1.6 s) | No desync between picture and words, no hard cut. Esc, scroll, arrows, Space, End or the button. |
| Materials constructed manually, attached with `<primitive>` | R3F 9.8 copies `uniforms` props into the material's own objects; that silently broke shared uniforms in the first build (found in QA, documented in CLAUDE.md). |
| `three`/R3F/drei in a lazy `Stage` chunk | Main bundle 124 kB gz; the 253 kB gz renderer is only fetched when WebGL will be used. |
| Copy carried verbatim from Phase 01 | Autobiographical text needs author approval; `docs/beats.json` and `docs/chapters.js` remain archive only. |
| `inri.webp` not displayed | Matches the Phase 01 decision; awaiting the artist. |

## 3. Files

New

- `CLAUDE.md` — creative vision, architecture, rules, standards.
- `docs/IMPLEMENTATION-REPORT.md` — this file.
- `src/content/story.ts` — artworks (with GL crop + alt text), 7 environments, approved copy, Spotify config.
- `src/gl/capabilities.ts`, `store.ts`, `prelude.ts`, `Stage.tsx`, `LivingPigments.tsx`.
- `src/gl/shaders/`: `noise.glsl`, `pigment.vert.glsl`, `pigment.frag.glsl`, `dust.vert.glsl`, `dust.frag.glsl`, `wall.frag.glsl`, `index.ts`. `atmosphere.frag.glsl` and `echo.glsl` were deleted in §0.
- `docs/qa/`: capture and comparison scripts, metrics and contact sheets.
- `src/hooks/useChoreography.ts`, `usePrelude.ts`, `activeEnv.ts`.
- `vite.config.ts`, `tsconfig.json` — the repository had neither, so `npm run build` (`tsc -b`) could not succeed before.
- `.gitignore`, `public/favicon.svg` (referenced by `index.html` but missing).

Modified

- `src/App.tsx` — rewritten composition (prelude, skip, rail, progress, depth toggle, chapters, editorial edition).
- `src/App.css`, `src/index.css` — rewritten, readable (no longer minified).
- `index.html` — description, theme colour, noscript.

Superseded, left in place: `src/scenes/LivingPigments.tsx` (commit `29c68d2`, a single full-screen distortion shader inside the Phase 01 layout). It is no longer imported; it still type-checks. Recommend deleting it once the artist approves this direction.

Unchanged: `README.md`, `docs/PHASE-01.md`, `docs/BETA-05-RESEARCH.md`, `docs/beats.json`, `docs/chapters.js`, `public/artwork/*`, `package.json`, `package-lock.json` (no new dependencies).

## 4. Experience map

| # | Environment | Artwork | Copy (verbatim) | Behaviour |
|---|---|---|---|---|
| — | Prelude (≈11 s) | ink → ornament → king → color | "Not everything can be said in words." / I listen. / I explore. / I believe. / I create. | Camera flight, letterbox, timecode, masked character cues, dust tunnel, dawn |
| 01 | Awakening | color | BE / COMING. · A life told through art, sound and faith. | Pointer stirs pigment; title drifts apart on scroll |
| 02 | Prologue | (void) | Not everything can be said in words. | Painting erodes to nothing; dust cloud; words fill on scroll |
| 03 | I create. | color | Phase 01 copy | Painting regrows from the void on deep navy |
| 04 | I listen. | ink (framed drawing crop) | Phase 01 copy | Ink bleeds in darkest-first; paper palette |
| 05 | I explore. | ornament | Phase 01 copy | Lime palette, red edge glow |
| 06 | I believe. | king | Phase 01 copy | Umber room, gold dust |
| 07 | Still becoming. | color (85 %) | Phase 01 outro | Painting returns; camera pulls back |

## 5. Accessibility & resilience

- `prefers-reduced-motion` (live) and the **Motion** toggle: no prelude, no camera travel, frozen flow field, demand rendering, static final typography.
- **Skip intro** button (focusable), Esc/keys/scroll also skip. Scroll is locked only while the prelude plays.
- **Depth** toggle switches to the editorial edition at any time.
- No WebGL2, software GPU, low texture limit, shader/texture error (error boundary) or **context loss** → editorial edition with a footer notice.
- The canvas is `aria-hidden`; every artwork stays in the DOM as an `<img>` with alt text (visually hidden in the GL edition).
- Chapter rail is a real `<nav>` with anchor links and `aria-current`.
- Curtain never blocks for more than 6 s if the stage is slow.

## 6. Performance

- Tiers: low, medium and high. DPR caps are 1, 1.5 and 2 (never above the native DPR), plane subdivision is 64, 96 and 128, and particles are 1.2k, 3k and 6k. An explicit `?quality=` pins the tier.
- Initial tier from cores, memory, pointer type, screen size and Save-Data; `PerformanceMonitor` steps down on decline and back up to the initial tier on recovery.
- MSAA on at every tier, for clean panel edges. No post-processing passes; one draw per layer.
- Measured here: production build `index` 124 kB gz, `Stage` 253 kB gz, CSS 3.5 kB gz.

## 7. Verification performed (cloud container, not Codespaces)

- `npm ci`, `npm run build`, `npm run lint`: pass.
- Headless Chromium + SwiftShader (software GL, `?gl=force&quality=low`) at 1100×690 and 390×844: full prelude captured frame by frame, every chapter captured, no console errors apart from three's own `THREE.Clock` deprecation notice (emitted by R3F).
- Prelude timeline measured against the page clock: 1:1, ≈11.2 s total.
- Reduced motion: no prelude, settled composition, still frames.
- `?gl=off`: editorial edition renders all chapters.

**Not verified:** real-GPU frame rate, Safari/iOS, Firefox, high-DPR, the Spotify embed's playback, touch interaction on devices.

## 8. Known limitations

- **Artwork resolution** limits the on-screen size (see the §0 request).
- Software-GL QA cannot judge motion quality; final motion review must happen on real hardware in Codespaces / a browser.
- The ink artwork's GL crop (`story.ts`) frames the drawing inside the mock-up photo; the full original remains in the DOM. Confirm with the artist.
- Artwork labels are still descriptive, not confirmed titles.
- System fonts only (Iowan Old Style / Palatino / Georgia; Helvetica / Arial). A licensed display face would raise the typography further.
- Chapters still follow the Phase 01 order; the eight-chapter story in `docs/` awaits author approval.
- No audio-reactive behaviour (Spotify embeds cannot be analysed); a licensed stem would enable it.
- R3F prints a `THREE.Clock` deprecation warning with three 0.187 (library issue, harmless).

## 9. Visual acceptance criteria (for review)

1. On load, after the curtain, there is **no static page**: a dark space with drifting pigment, letterbox bars and a running timecode.
2. Within ~3 s the ink drawing surfaces from the dark, passes the lens on the left and erodes as it goes; "I listen." rises out of a mask.
3. *ornament* and *king* follow, each passing on alternating sides with their words; the camera leans and rolls towards each.
4. At ~10 s the room dawns from black to warm paper, dust collapses into the room, *color* condenses at right, and **BE / COMING.** is set by masks. No cut anywhere.
5. Moving the pointer gives a subtle camera parallax of the room and parts the dust behind the work. The artwork surface does not react.
6. Scrolling into the prologue erodes the painting from its edges into nothing; the statement fills word by word.
7. Every chapter change is a single continuous event: the wall's palette tide, a brief pigment billow and a tonal dissolve between works (during the transition only), with a camera move and a change of side. Never a fade between boxes. Each chapter must also hold as a still composition: wall, light, shadow, mount, label and type.
8. Each settled artwork is the original: colour-accurate, never magnified beyond 1.0 of its native pixels, and free of grain, split, lighting, distortion, erosion or particles in front of it (see §0 for the measurements).
9. Skip intro (button or Esc) reaches the opening within ~1.6 s without a jump.
10. Reduced motion: no prelude, no camera travel, everything readable and present.
11. `?gl=off`: a complete, attractive editorial edition with all content and the soundtrack.
12. 390×844: artwork above, copy below with a palette scrim; prelude cues re-placed; no overflow.

---

## D. Every work alive (artist's direction, 2026-12-09)

"Every single piece of my artworks need to come to life now and need to be
animated and look production quality animations."

| Part | Where |
|---|---|
| One shared living-work shader: breathe, flow, haze, rays, glint, pulse; `keep` regions hold faces, eyes and symbols still | `src/gl/shaders/life.frag.glsl` |
| A recipe per work, written from its own content (45 works: color, ink, ornament, king, lion, az01–az03, n01–n37), each with a note of what moves | `src/content/life.ts` |
| Every `createMount` with a recipe lives automatically; one shared clock, audio level and lean (`LIFE_U`, set once a frame in Stage) | `src/gl/kit.ts`, `src/gl/Stage.tsx` |
| Jesus is King keeps its bespoke shader (`shaders.king`), now on the shared clock and switch | `src/gl/scenes/Believe.tsx` |
| Manifest treatments say how each work lives | `content/manifest.ts`, `docs/ASSET-MANIFEST.md` |

Validation (headless Chromium, SwiftShader):
- Before/after frame diffs show that every work moves: the Awakening hair, the lion, the ornament, the ink, the Arizona paintings in the opening, and all 37 collection works across the four bays. Faces and symbols stay still where `keep` holds them.
- Reduced motion: 0.0 % of pixels change between frames, so every work is still and untouched.
- Fidelity (`settle.cjs` now loads `?life=off`): flat-area error is 0.38–0.52/255, the same as before.
- Build, lint and type-check pass, and there are no console errors.
- Clip: `docs/qa/evidence/works-alive.mp4`, recorded with the DEV clock hold `window.__lifeTime`.

Limitations: the motion comes only from each work's pixels (warps and light), so nothing new is drawn. The recipes are a first pass for the artist's review, work by work.

## E. The missing visuals from the brief (artist's direction, 2026-12-10)

"We're missing some major visuals based on the brief." The artist chose all
four gaps, built as **designed 3D sets in code** — staged environments, never
photographs, footage or generated imagery, and labelled as such.

| Part | Where |
|---|---|
| Chapter II's six worlds: chapel (morning light through stained glass, dust in the beams), the bedroom (an afternoon passing across the floor, curtains, a guitar against the bed), the hymn (guitar on a stand at the altar), the shore (sunset water, a bus on the coast road, surfboards, a surfer), the first stage (truss lights sweeping with the audio, a crowd), dusk (pigment rising from the guitar to the window). Each crossfades through a dip; the six strings follow the camera | `src/gl/sets/*`, `src/gl/scenes/Beginning.tsx` |
| The living Arizona opening (44 s): a designed desert at dawn — buttes, saguaros, brush, a hawk, dust — that the pigment transition carries into the three Arizona paintings, then the colour portrait | `src/gl/sets/Desert.ts`, `src/gl/scenes/Film.tsx`, `content/manifest.ts` OPENING |
| Depth in every gallery chapter: a foreground bokeh layer and a mid-air dust layer with camera parallax; both are masked out of every work's rect, so nothing crosses the art | `src/gl/Depth.tsx`, `src/gl/Stage.tsx` |
| Environmental sound, synthesised in the browser and crossfaded by scene: desert wind and birds, chapel room tone, bedroom afternoon, shore waves, stage crowd, dusk crickets; a gallery hush elsewhere. Separate from the music, which is unchanged | `src/audio/ambience.ts`, `src/audio/engine.ts` |

Validation (headless Chromium, SwiftShader):
- All six worlds render at 1440×900 and 390×844, and the text stays legible over them (light ink, scrim, shadow). All 34 Chapter II paragraphs are present, and paced reading still advances.
- Opening: the phases and cards are correct, the desert hands over to the paintings, it advances to Awakening on its own, and there are no errors.
- Ambience follows the scenes (desert → chapel / bedroom / chapel / shore / stage / dusk → gallery) with the opening's Kazukii track still playing.
- Fidelity with life off is unchanged from §D (flat-area error 0.43–0.52/255). Build, lint and type-check pass.

Limitations: these are designed environments, not the artist's memories made
visible; real photographs, recordings or Arizona footage from the artist would
replace or join them. No frame-rate claims (no real GPU here).

## F. Scene music and Colorful Nirvana (2026-12-10)

The artist supplied two more of their own Kazukii tracks and a new work.

| Scene | Track |
|---|---|
| Opening, Awakening, Prologue, Chapter II | Rythm core trap |
| I create, I listen | Deep Motion (2021, 3:14) |
| I explore, I believe | Middle Eastern mix, take 1 (2022, 3:24) |
| Still becoming | Rythm core trap, back to where it began |

- Tracks crossfade by scene. A track shared by neighbouring scenes carries on without a restart. The audio streams are copied unchanged, and each slot's `gain` brings them to about −17 LUFS with true peaks under 0 dBTP. Measured: Rythm core trap −14.0 LUFS / +0.7 dBTP, Deep Motion −12.3 / +2.2, Middle Eastern mix −18.0 / −1.4.
- **Colorful Nirvana** (`nirvana.webp`, 1600×2400 from the artist's 3000×4500 PNG) hangs to the left of the colour portrait in *I create*. Its recipe: the two flocks of paper birds fly on, the hair of paint billows, the drips run, and the face is held still. Magnification is 0.24 at 1440×900, well under the clamp.
- The *I create* copy has a fixed measure, because its lines are split once.

Checked at 1920×1080, 1440×900, 1100×690, 390×844 and 320×640. Every music change was checked in the browser, with no errors.

### F.2 Per-world music in Chapter II and four originals (2026-12-10)

- Chapter II worlds can carry their own track (`ENV_MUSIC`, read by `sceneMusic(index, beat)`):
  - **By the ocean** plays *mixdown – final* (BandLab export, 2023, 4:14; warm, a steady groove at about 129 BPM). The stream is copied unchanged at gain −2.1 dB.
  - **The first stage** plays *Dystopian Soundtrack* (WAV, 2021, 2:46; slow and cinematic, with a wide dynamic range). It was encoded once to AAC 192 kb/s at −3.9 dB, which gives −17.1 LUFS and −1.3 dBTP.
  - The other worlds keep *Rythm core trap*.
  - Checked beat by beat in the browser.
- The artist's original files replace the web copies for collection works n18 (Eyes of Nirvana, now uncropped), n32, n35 and n36 (the lion, whose web copy was squashed to a square). Each is at most 1800 px on its long side, and each is marked `original: true`. The n18 recipe's `keep` was re-placed on the eye and on the small eye in the flower.
