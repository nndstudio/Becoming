# BECOMING 2.0 — Phase 02 / Living Pigments — Implementation report

Branch: `phase-02-living-pigments` (from `main` @ `2bf75b4`, Phase 01 The Awakening), built on top of the earlier branch commit `29c68d2`.
Audience: ChatGPT (review), Niels Nielsen (creative sign-off).

## 1. What changed, in one paragraph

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
| Luminance → relief in the vertex shader | The artwork's own structure becomes physical depth, rather than generic noise. |
| Dissolve key = fbm × 0.62 + incoming luminance × 0.38 | The incoming work's darkest ink arrives first — the transition belongs to the art. |
| Presence = edge erosion, not opacity | The void "eats" a painting like wet paper; the prologue and outro use it narratively. |
| Echo layer (mip 6, ×2.3, z −3.2) | Cheap real parallax depth that is still made from the artwork. |
| Dust colour sampled from the artwork | Particles are literally the painting's pigment; in the prelude they line the flight path, then collapse into the room. |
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
- `src/gl/shaders/` — `noise.glsl`, `pigment.vert.glsl`, `pigment.frag.glsl`, `dust.vert.glsl`, `dust.frag.glsl`, `atmosphere.frag.glsl`, `echo.glsl`, `index.ts`.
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

- Tiers: low/medium/high (DPR, plane subdivision 96/160/256, particles 1.8k/5k/11k, grain).
- Initial tier from cores, memory, pointer type, screen size and Save-Data; `PerformanceMonitor` steps down on decline and back up to the initial tier on recovery.
- Antialiasing disabled on the low tier; no post-processing passes; single draw per layer.
- Measured here: production build `index` 124 kB gz, `Stage` 253 kB gz, CSS 3.5 kB gz.

## 7. Verification performed (cloud container, not Codespaces)

- `npm ci`, `npm run build`, `npm run lint`: pass.
- Headless Chromium + SwiftShader (software GL, `?gl=force&quality=low`) at 1100×690 and 390×844: full prelude captured frame by frame, every chapter captured, no console errors apart from three's own `THREE.Clock` deprecation notice (emitted by R3F).
- Prelude timeline measured against the page clock: 1:1, ≈11.2 s total.
- Reduced motion: no prelude, settled composition, still frames.
- `?gl=off`: editorial edition renders all chapters.

**Not verified:** real-GPU frame rate, Safari/iOS, Firefox, high-DPR, the Spotify embed's playback, touch interaction on devices.

## 8. Known limitations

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
5. Moving the pointer over the painting presses, ripples and swirls the pigment; the camera parallaxes subtly.
6. Scrolling into the prologue erodes the painting from its edges into nothing; the statement fills word by word.
7. Every chapter change is a single continuous event: palette tide, pigment billow, tonal dissolve with accent edge, camera dolly and side change. Never a fade between boxes.
8. Each artwork is unmistakably the original (colour-accurate, no tone mapping), with relief visible at grazing camera angles.
9. Skip intro (button or Esc) reaches the opening within ~1.6 s without a jump.
10. Reduced motion: no prelude, no camera travel, everything readable and present.
11. `?gl=off`: a complete, attractive editorial edition with all content and the soundtrack.
12. 390×844: artwork above, copy below with a palette scrim; prelude cues re-placed; no overflow.
