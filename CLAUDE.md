# BECOMING 2.0 — Claude working notes

An immersive, cinematic autobiography and interactive digital-art exhibition by
**Niels Nielsen** — artist, musician, designer. Built collaboratively by Niels,
Claude and ChatGPT. This file is the contract for anyone (human or agent)
changing the codebase.

## Creative vision

**A contemporary digital fine-art exhibition, not a WebGL demo.** Each of
Niels's original works hangs pristine in a real-time room: a lit wall in the
work's palette, a cast shadow, a mount edge and pigment dust drifting *behind*
it. Dimensionality comes from placement, camera perspective, independent
environmental layers, controlled light and typography. It never comes from
altering the artwork. Atmosphere may move. The art does not, except during the
brief transition between works. Typography is the voice in that room:
editorial, masked, deliberate, never a card or a container.

Benchmarks for *quality*, never for copying: Immersive Garden (painterly,
dynamically rendered memory), Lusion (real-time craft and adaptive rendering),
Obys (editorial typography and choreography), Bruno Simon (space as navigation),
The Boat (emotionally motivated environmental change).

Principles:

1. **One continuous shot.** The prelude, the chapters and the outro are one
   camera in one room. No page cuts, no section "slides".
2. **The artwork is sacred.** A settled work is one texture sample of the
   original: no grain, no RGB split, no lighting or specular, no UV distortion,
   no erosion, no particles in front of it, no tone mapping. It is never
   magnified beyond its native pixels. Pigment motion (flow, billow, tonal
   dissolve, erosion) exists only *between* works or while one retreats.
3. **Static first.** Every chapter must hold as a still composition before any
   animation is judged. Add no effect before composition and fidelity are
   resolved.
4. **Original art only.** No stock imagery, no generated imagery, no invented
   artworks or biographical claims. `inri.webp` is deliberately not displayed
   (Phase 01 decision) — add it only with the artist's approval.
5. **The story is the artist's.** Copy in `src/content/story.ts` is approved
   Phase 01 text, carried verbatim. Drafts in `docs/` (`beats.json`,
   `chapters.js`) are an archive pending author review — never render them.
6. **Accessible by default.** Reduced motion, a skip control, keyboard
   navigation and a complete non-WebGL edition are features, not fallbacks.

## Architecture

```
index.html
src/
  main.tsx                 React root
  App.tsx                  Document: chrome, prelude overlay, chapters, footer
  App.css / index.css      GL edition + editorial edition styles, prelude, mobile
  content/story.ts         Artworks (crop, alt), environments (palette, camera,
                           shader personality), approved copy, Spotify config
  gl/
    capabilities.ts        WebGL2 probe, quality tier heuristics, ?gl / ?quality
    store.ts               Mutable frame state shared by GSAP and R3F (no React)
    prelude.ts             Prelude timing + camera path, shared by GL and DOM
    Stage.tsx              <Canvas>, error boundary, context-loss, PerformanceMonitor
    LivingPigments.tsx     The scene: gallery wall, dust, mounted artwork,
                           prelude panels, camera rig, fidelity clamp
    shaders/               GLSL (imported ?raw): noise, pigment.vert/frag,
                           dust.vert/frag, wall.frag (+ inline mount edge)
  hooks/
    useChoreography.ts     ScrollTrigger → stage.world; masked section reveals
    usePrelude.ts          11 s GSAP master timeline, skip control
    activeEnv.ts           Tiny external store for the chapter rail
  scenes/LivingPigments.tsx Superseded first shader experiment (29c68d2), unused
public/artwork/            Original artwork (never modify or recompress in place)
docs/                      Archive + phase docs + IMPLEMENTATION-REPORT.md
  qa/                      settle.cjs (captures), compare.py (source vs render)
```

### Data flow

```
scroll ──ScrollTrigger──▶ stage.world (float: 2.4 = 40% from env 2 to env 3)
GSAP prelude ───────────▶ stage.intro (0 → 1 over ~10.6 s)
pointer ────────────────▶ stage.pointer
                              │  (plain mutable object, read every frame)
                              ▼
            useFrame in LivingPigments → uniforms → GPU
```

`stage.world` is the single source of truth for which world we are in. The
scene damps it, picks environments A/B and the eased blend between them, and
every layer (wall, dust, mount, camera) derives from that. The scene also
publishes the artwork's projected rectangle as `--art-left/top/right/bottom`
CSS variables, so DOM wall labels hang exactly beneath the work.

### Rendering layers (back to front)

1. **Gallery wall** (`wall.frag.glsl`): the palette tide between environments, a light pool above the work, falloff, and an analytic cast and contact shadow of the mount.
2. **Pigment dust**: points coloured from the artwork. They sit between the wall and the work (never in front of it) and line the corridor only during the prelude.
3. **Mount edge**: a thin dark panel behind the work.
4. **Artwork**: a flat quad, fronto-parallel to the camera (its quaternion copies the camera's), so the projection is a pure similarity. Flow, billow and erosion run only while `motion > 0`.
5. **Prelude panels**: the three works passing the lens in the intro, also capped at native resolution.

### Fidelity rules

- On-screen height ≤ native pixel height × `MAX_MAGNIFICATION` (1.0) in device pixels (`layoutFor`). Never raise it to fill the screen: ask for larger originals instead.
- DPR = `min(devicePixelRatio, tier cap, 2)`. The caps are low 1, medium 1.5 and high 2. `?quality=` pins the tier.
- Textures: sRGB, trilinear mipmaps, maximum anisotropy, `flat` canvas, `#include <colorspace_fragment>`.
- After any change to the shaders or the layout, re-run `docs/qa/settle.cjs` at 1920×1080 @1 and 1440×900 @2, then `docs/qa/compare.py`. Settled flat-area error must stay under 1/255, and the magnification must stay at or below 1.0.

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
- SplitText takes over text nodes: the chapter rail re-renders through the
  `activeEnv` store so story sections never re-render.

## Production standards

- `npm run build` (tsc -b + vite) and `npm run lint` (oxlint) must pass.
- Visual QA at 1920×1080, 1440×900 @2x, 1100×690, 390×844 and 320 wide; reduced motion; `?gl=off`.
- QA flags: `?gl=off` (editorial), `?gl=force` (allow software GL — headless
  QA), `?quality=low|medium|high`. In dev, `window.__becoming` exposes `stage`;
  set `window.__QA = true` before load to disable GSAP lag smoothing.
- Performance budget: 60 fps on a 2020 integrated GPU at `medium`. The
  PerformanceMonitor steps quality down automatically; never raise the base
  cost of `low`.
- Motion: every animation must have a reduced-motion answer (usually: final
  state, no camera travel, frozen flow field, demand-rendered frames).
- No new runtime dependencies without discussion; everything here uses the
  locked versions in `package-lock.json`.
- Licensing: Spotify embed is independent and not synchronised; no audio files
  are bundled. Do not add third-party imagery or fonts without a licence record.
- Git: feature work on phase branches (e.g. `phase-02-living-pigments`);
  never merge to `main` without the artist's sign-off.
- Environment: the artist's managed Mac must not have Node installed by us;
  compile and browser-test in GitHub Codespaces.
