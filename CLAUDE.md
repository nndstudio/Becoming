# BECOMING 2.0 — Claude working notes

An immersive, cinematic autobiography and interactive digital-art exhibition by
**Niels Nielsen** — artist, musician, designer. Built collaboratively by Niels,
Claude and ChatGPT. This file is the contract for anyone (human or agent)
changing the codebase.

## Creative vision

**The artwork is the world, not a picture on a page.** Every environment is
built from Niels's original pieces: their colour becomes the atmosphere, their
luminance becomes physical relief, their pigment drifts as dust, and one work
dissolves into the next along its own tonal structure. Typography is the voice
over that world — editorial, masked, deliberate — never a card or a container.

Benchmarks for *quality*, never for copying: Immersive Garden (painterly,
dynamically rendered memory), Lusion (real-time craft and adaptive rendering),
Obys (editorial typography and choreography), Bruno Simon (space as navigation),
The Boat (emotionally motivated environmental change).

Principles:

1. **One continuous shot.** The prelude, the chapters and the outro are one
   camera in one room. No page cuts, no section "slides".
2. **Effects must be motivated.** Pigment billows when the story changes, ink
   bleeds in darkest-first, the void erodes a painting from its edges. If an
   effect does not say something about the artwork or the moment, remove it.
3. **Original art only.** No stock imagery, no generated imagery, no invented
   artworks or biographical claims. `inri.webp` is deliberately not displayed
   (Phase 01 decision) — add it only with the artist's approval.
4. **The story is the artist's.** Copy in `src/content/story.ts` is approved
   Phase 01 text, carried verbatim. Drafts in `docs/` (`beats.json`,
   `chapters.js`) are an archive pending author review — never render them.
5. **Accessible by default.** Reduced motion, a skip control, keyboard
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
    LivingPigments.tsx     The scene: atmosphere, echo, pigment surface,
                           prelude panels, pigment dust, camera rig
    shaders/               GLSL (imported ?raw): noise, pigment.vert/frag,
                           dust.vert/frag, atmosphere.frag, echo
  hooks/
    useChoreography.ts     ScrollTrigger → stage.world; masked section reveals
    usePrelude.ts          11 s GSAP master timeline, skip control
    activeEnv.ts           Tiny external store for the chapter rail
  scenes/LivingPigments.tsx Superseded first shader experiment (29c68d2), unused
public/artwork/            Original artwork (never modify or recompress in place)
docs/                      Archive + phase docs + IMPLEMENTATION-REPORT.md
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
every layer (atmosphere, echo, surface, dust, camera) derives from that.

### Rendering layers (back to front)

1. **Atmosphere** — full-screen shader: environment palette as a living
   gradient, swept diagonally by a noisy tide during transitions, pigment blooms.
2. **Echo** — huge mip-blurred copy of the current artwork far behind it;
   parallaxes against the sharp surface to give real depth.
3. **Pigment surface** — subdivided plane. Vertex: luminance relief, breathing
   noise, transition billow, intro scatter, scroll-inertia bend, pointer
   press + ripple. Fragment: flow-field advection, pointer swirl, velocity
   chromatic split, tonal dissolve between artworks with accent edge glow,
   derivative lighting, wet-paper edge erosion (presence), grain.
4. **Prelude panels** — three independent pigment surfaces along the corridor.
5. **Pigment dust** — points coloured by sampling the artwork behind them;
   line the prelude corridor, then collapse into the room.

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
- Visual QA at 1440×900, 1100×690, 390×844 and 320 wide; reduced motion; `?gl=off`.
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
