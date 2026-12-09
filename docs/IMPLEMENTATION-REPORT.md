# BECOMING 2.0 — Phase 02 / Living Pigments — Implementation report

Branch: `phase-02-living-pigments` (from `main` @ `2bf75b4`, Phase 01 The Awakening), built on top of the earlier branch commit `29c68d2`.
Audience: ChatGPT (review), Niels Nielsen (creative sign-off).

## 0. Rendering and art-direction correction (current state; awaiting approval)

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
