# Opening sequence: sacred geometry with physical presence, locked to the music

Research notes, 17 December 2026. Research only: no design, no code.

**Key.** [V] = read at the source. [S] = taken from search summaries, because the page could not be opened from this session (threejs.org, w3.org, MDN, web.dev, webkit.org, arxiv.org and others are blocked). [E] = my estimate or inference. **Every cost is [E]**: an order of magnitude for 1080p on a 2020 Intel laptop GPU (an M1 is several times faster) and for an A13–A17 iPhone at DPR 2 at most. Nothing was measured.

## 1. Benchmarks (2024–2026)

Case studies rarely describe the first five seconds. Each entry below gives what its source states, and says so when the source is silent.

- **Igloo Inc** (abeto with Bureaux). Awwwards Site of the Year and Developer Site of the Year 2024 [S]: https://www.awwwards.com/igloo-inc-case-study.html [V].
  - The intro is rendered in real time and "flows seamlessly into the rest of the experience". Transitions mix chromatic aberration, "tech displacement" and frost.
  - The interface is drawn in WebGL, so glitches cost little and letters scramble by shifting an SDF texture offset.
  - Shaders compile during the first load and in the background.
  - *Why it works:* there is no seam between loader, intro and world.
- **Lando Norris** (OFF+BRAND). Site of the Year 2025 and Users' Choice: https://www.awwwards.com/annual-awards/winners [V]. The opening is not documented. The helmet is layered masks over several render targets; the developer calls optimisation "the most challenging part": https://tympanus.net/codrops/2025/12/05/from-illusions-to-optimization-the-creative-webgl-worlds-of-adrian-gubrica/ [V]. Two colours only, #D2FF00 on #111112 [V].
- **Messenger** (abeto). Developer Site of the Year 2025: one tiny planet, scored 9.0 for animation and 8.8 for performance: https://www.awwwards.com/sites/messenger [V]. The opening is not documented.
- **Immersive Garden**. Agency of the Year 2025 [V]; 2025 Webby for visual design [S].
  - *GQ & AP The Extraordinary Lab* (Site of the Month, March 2026) is one scrubbable timeline: scrolling moves camera, dialogue and sound together. PBR, HDR lighting, planar reflections and parallax mapping, at 60 fps on older iPhones: https://www.awwwards.com/gq-audemars-piguet-the-extraordinary-lab.html [V].
  - *David Whyte Experience* (Site of the Month, December 2024) tells a life story through poetry, WebGL watercolours and soundscapes. It is the nearest in purpose: https://immersive-g.com/projects/david-whyte-experience [V].
- **Noomo ValenTime** (Awwwards case study, June 2025). It opens on a mirror that "shatters into hundreds of pieces, inviting users to step inside": the opening is a portal. https://www.awwwards.com/noomo-valentime-immersive-storytelling-about-love.html [V]
- **Bruno Simon's portfolio** (Site of the Month, January 2026). It "automatically runs on WebGPU when available", uses KTX2 textures and drops depth of field on phones: https://www.awwwards.com/brunos-portfolio-case-study.html [V].
- **Astrodither** (Site of the Day, May 2026). Audio-reactive WebGPU with selective bloom and dithering: https://www.awwwards.com/sites/astrodither [V].
- **Sound systems on Codrops.**
  - *Aether 1* drives its waves and particles from the one band with "the most noticeable jumps", low-passes the music at transitions, and holds 60 fps on an iPhone SE (2020): https://tympanus.net/codrops/2025/08/06/building-aether-1-sound-without-boundaries/ [V].
  - *Volatile Nexus* synthesises its sound from the same numbers as its glass ripples: https://tympanus.net/codrops/2026/08/31/volatile-nexus-tinkering-with-glass-caustics-cubes-and-sound-in-three-js/ [V].
  - *Trionn* compiles shaders and uploads textures before a scene becomes visible: https://tympanus.net/codrops/2026/07/15/the-architecture-behind-trionn-coordinating-gsap-three-js-lenis-and-web-audio/ [V].

**What the best share:** one continuous real-time take; one physical event in the first second (ice forming, a mirror breaking); sound and picture driven by the same state; strict palettes; performance treated as craft.

**Gaps.** The FWA and CSS Design Awards lists could not be retrieved. An Awwwards search found no winner built on sacred geometry [V], so the territory is open.

## 2. Making fine geometry read as physical (three.js; WebGL2 first)

### Lines

- **Line2 / LineMaterial.** Width in CSS pixels or world units, with dashes; `alphaToCoverage` helps only with MSAA. Draw on by animating the dash offset or segment count. Examples `webgl_lines_fat`, `webgpu_lines_fat` (list: https://github.com/mrdoob/three.js/blob/dev/examples/files.json [V]).
- **MeshLine.** Strips with a per-vertex width, so strokes can taper like a pen, and reveals by dash offset: https://github.com/pmndrs/meshline [V].
- **Tubes.** Real 3D wire with shadows; keep them for close-ups.
- **SDF strokes** [E]. These figures are only circles and straight lines.
  - Each one can be a thin instanced ring whose shader computes the exact distance to the arc and anti-aliases it with `fwidth`.
  - It is revealed by angle: literally a compass.
  - It stays sharp at any resolution, and the distance across the stroke gives a round normal for metal shading.
  - Use rings, not screen-size quads, to avoid overdraw.

### Presence

- **Gold wire.** Metal PBR with a PMREM environment map. The realism is in glints sliding along the wire as the camera moves.
  - On ribbons, use a fake round normal with an anisotropic Kajiya-Kay highlight, as in real-time hair: https://history.siggraph.org/wp-content/uploads/2022/12/2004-Talks-Scheuermann_Practical-Real-Time-Hair-Rendering-and-Shading.pdf [S].
  - On tubes, use `MeshPhysicalMaterial.anisotropy`.
- **Filaments and bloom.**
  - Push the cores above 1.0 so that only they pass the bloom threshold ("ramp colours are deliberately way above 1": https://tympanus.net/codrops/2026/08/11/exploring-procedural-geometry-with-three-js-and-webgpu/ [V]).
  - Use mip-chain bloom: `UnrealBloomPass`, or pmndrs `mipmapBlur` [S], from Jimenez 2014 (https://learnopengl.com/Guest-Articles/2022/Phys.-Based-Bloom [S]).
  - On phones, ARM's dual filtering looks better at similar cost: https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/post-processing-effects-for-mobile-at-gdc18 [S].
  - Use half-float buffers, or the glow bands on black: https://github.com/pmndrs/postprocessing [V].
  - AgX tone mapping (three.js r160 and later [S]) whitens over-bright gold as a real filament does.
  - Cost: 1–3 ms on the laptop, 1–2 ms on the phone.
- **Light in haze**, three levels.
  - (a) Radial-blur light shafts at quarter resolution, about 1 ms: https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process [S].
  - (b) Additive "light sheets" that extrude each stroke into a fading plane or cone: McCall without raymarching, 1–3 ms of overdraw [E].
  - (c) Raymarched volumetrics against shadow maps, 4–10 ms at full resolution, so half resolution on desktops and none on phones: https://github.com/Ameobea/three-good-godrays [V]; https://blog.maximeheckel.com/posts/shaping-light-volumetric-lighting-with-post-processing-and-raymarching/ [S]; the `webgpu_volume_lighting` example.
- **Dust.** Sprites lit only inside the beams. A per-sprite blur by depth gives depth of field "for almost free" (Aether 1 [V]).
- **Engraving.** Make normal and roughness maps from the vector art, and sweep a raking light across them. Parallax mapping adds depth (the AP Lab uses it [V]) at 1–3 ms when the plate fills the screen.
- **Crystal.** `MeshPhysicalMaterial` transmission with dispersion (around r164 [S]) renders the scene a second time, so it is for the top tier only. The cheaper route is environment refraction with one index per colour channel: https://tympanus.net/codrops/2026/09/08/building-an-infinite-liquid-glass-grid-with-three-js-webgpu-and-tsl/ [S].
- **Caustics.** three.js ships real-time caustics for its WebGPU renderer (`webgpu_caustics` [V]). The cheap route is to project the figure as light onto a floor or a dome.
- **Depth of field and motion blur.** Full depth of field costs 3–6 ms, so desktops only. three.js ships velocity motion blur only for its WebGPU renderer. On WebGL2, stretch strokes along their motion on the hits.
- **Grain, vignette, slight chromatic aberration.** One merged pass (pmndrs `EffectPass` [V]); the grain also hides banding.

### WebGPU

- It adds compute (particles, string physics), indirect drawing and node post-processing.
- It ships in Chrome, Edge, Safari 26 (including iOS 26) and Firefox on Windows and Apple-silicon Macs: https://github.com/gpuweb/gpuweb/wiki/Implementation-Status [S].
- `WebGPURenderer` falls back to WebGL2, but compute features do not, and one user measured the fallback as slow [S].
- So make the WebGL2 look the product, and let WebGPU add density.

### Phone memory [E]

- At DPR 3 an iPhone 15 renders 1179×2556 pixels, so one RGBA16F target takes about 24 MB; at DPR 2, 10.7 MB.
- A scene target, two ping-pong targets, a bloom chain and depth come to about 90–100 MB at DPR 3, and MSAA multiplies the scene target.
- Shopify caps DPR by tier because "memory pressure matters more than peak benchmark score": https://tympanus.net/codrops/2026/06/26/engineering-the-web-experience-behind-shopifys-spring-26-edition-everywhere/ [V].

## 3. Matching the music

### Offline analysis

- **Downbeats: Beat This!** (ISMIR 2024). MIT-licensed code and weights, with no DBN post-processing: https://github.com/CPJKU/beat_this [V]. madmom's models are CC BY-NC-SA, so commercial use needs permission: https://github.com/CPJKU/madmom [V].
- **Sections: allin1** (2023). Beats, downbeats and labelled sections (intro, verse, chorus, break…). It is MIT-licensed and trained on the Harmonix Set of pop songs. It warns that MP3 decoders shift timing by 20–40 ms, so analyse WAV: https://github.com/mir-aidj/all-in-one [V].
- **The others.**
  - librosa: onsets and segmentation, no downbeat tracker [E].
  - Essentia: offline beats only; I found no downbeat tracker [S/E].
  - aubio: light real-time onsets [E].
- **Verdict** [E]. Beat This! for downbeats, allin1 for sections, librosa for onsets and envelopes, then a person checks the result. On an ambient or beat-light track, mark the cues by hand in Sonic Visualiser, which reads Beat This!'s output [V].
- **Bake** the downbeats, sections, per-band onsets, envelopes at 60 Hz and the hand cues into JSON.
  - Baked data allows anticipation: a gesture can start early so its peak lands on the beat.
  - A live AnalyserNode always reacts after its FFT window (about 46 ms) plus smoothing [E].
- **The live analyser** stays for texture.
  - Use a fast attack and a slow release.
  - Weight kicks over hi-hats: https://tympanus.net/codrops/2026/08/20/run-rob-run-building-a-music-reactive-goo-with-three-js-and-webgpu/ [V].

### Clock

- **Start on the audio clock.** Play a decoded AudioBuffer with `start(t0)` and drive the timeline from the audio clock, never from summed frame times: https://web.dev/articles/audio-scheduling [S].
- **Each frame**, the heard time is `ts.contextTime + (rafTime − ts.performanceTime)/1000 − t0`, where `ts = getOutputTimestamp()` (Safari 14.1 and later). `outputLatency` exists in Chrome, Firefox and Safari 18.4 and later, and it changes with the output device: https://caniuse.com/mdn-api_audiocontext_outputlatency [S].
- **Safari bugs.** Safari has had wrong timestamps (https://developer.apple.com/forums/thread/696356) and a clock that drifted over Bluetooth (https://bugs.webkit.org/show_bug.cgi?id=215591) [S]. Check against `performance.now()`, and fall back to `currentTime − outputLatency`.
- **Tolerance.** People notice about 45 ms of sound ahead of picture, and 125 ms of sound behind: ITU-R BT.1359, https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf [S]. Rendering adds frames, so fire visual hits about one frame early [E].

## 4. Real-world references

- **Anthony McCall, solid light.** A projected line becomes a volume to walk into through haze: line, then plane, then volume. https://www.tate.org.uk/whats-on/tate-modern/anthony-mccall [S]
- **Kimchi and Chips, *Light Barrier*.** Concave mirrors turn eight projectors into 630 sub-projectors that draw forms in fog. https://kimchiandchips.com/works/lightbarrier3 [S]
- **Robert Henke, *Lumière*.** Lasers and sound come from one engine, so they are in sync by construction. https://roberthenke.com/concerts/lumiere.html [S]
- **Cerith Wyn Evans, Tate Britain 2017.** About 2 km of neon as a "celestial map": hairlines at the scale of a building. https://www.tate.org.uk/whats-on/tate-britain/tate-britain-commission-2017 [S]
- **Monir Shahroudy Farmanfarmaian.** Cut-mirror muqarnas: geometry that glints as you move. https://high.org/exhibition/monir-farmanfarmaian-a-mirror-garden/ [S]
- **Sheikh Lotfollah Mosque, and the Alhambra's Hall of the Abencerrajes.** Light through 16 windows completes the geometry at certain hours. https://www.ancient-history-sites.com/sites/sheikh-lotfollah-mosque/ [S]
- **Islamic brass astrolabes.** Engraved plates, a pierced rete and degree scales: compass construction and a 360-tick ring as a real object. https://collections.vam.ac.uk/item/O81928/astrolabe-abd-al-aimmah/ [S]

## 5. Constraints

- **Flashing (WCAG 2.3.1).** No more than three flashes in any one second, unless below the thresholds: https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html [S].
  - A flash is a pair of opposing changes of at least 10% in relative luminance, where the darker state is below 0.80.
  - The area limit is 341×256 CSS px combined.
  - A red counts as "saturated" when R/(R+G+B) ≥ 0.8.
  - For this intro [E]:
    - A cut from black to a bright full-bleed artwork and back is one flash. At 120 BPM, alternating cuts on eighth notes make 2 flashes a second and pass; on sixteenths they make 4 and fail.
    - Cuts between artworks of different brightness and large bloom bursts count too.
    - Keep it under three dark-bright-dark pairs in any second, and test recorded frames with a flash analyser such as PEAT.
- **Reduced motion.**
  - Keep the gate and the music.
  - Replace drawing, camera moves, zooms and parallax with crossfades between composed stills (as Apple.com and MDN do: https://webkit.org/blog/7551/responsive-design-for-motion/ [S]).
  - Offer the skip at once.
- **Autoplay.** An AudioContext created before a gesture starts suspended; resume it inside the gesture handler: https://developer.chrome.com/blog/web-audio-autoplay [S]. On iPhone the silent switch mutes Web Audio unless `navigator.audioSession.type = 'playback'` is set. That works in Safari only and applies to the whole page [S]. The existing gate is the right pattern.
- **The first 500 ms.**
  - The gate should be inline SVG and CSS that paints before any script runs. Behind it, create the context, stream the assets and compile.
  - `compileAsync` polls parallel compilation only where the browser supports it, and Safari may still block: https://github.com/mrdoob/three.js/pull/19752 [S].
  - Upload textures early, because the first-use hitch is often the upload [S].
  - Compile each component with a timeout, and upload one component every few frames: https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/ [V].
  - Use KTX2 textures, which stay compressed on the GPU at a quarter of RGBA8's memory or less: https://github.com/BinomialLLC/basis_universal [V].
- **Tiers.**
  - Use Shopify's tiers: 0 static, 1 minimal WebGL, 2 reduced, 3 full [V].
  - detect-gpu's benchmark data stopped updating in December 2025: https://github.com/pmndrs/detect-gpu [V]. Add a short frame-time test while the gate waits [E].
  - The current SVG intro is the natural tier 0 and reduced-motion version.
- **iOS Safari memory.**
  - Texture-heavy WebGL pages are killed and reloaded, sometimes in a loop: https://bugs.webkit.org/show_bug.cgi?id=300782 [S].
  - Contexts leak on re-render: https://developer.apple.com/forums/thread/741327 [S].
  - So: cap DPR, run post-processing at half resolution, share one renderer between the intro and the site, dispose of the intro's resources before the first chapter loads, and handle `webglcontextlost` [E].

## Candidate techniques

Costs are [E], per frame.

| # | Technique | Looks like | Why it captures | Laptop | iPhone | Risk | Reference |
|---|---|---|---|---|---|---|---|
| 1 | SDF compass strokes, revealed by angle | Exact hairlines drawn as a compass draws | Construction seen happening | <0.5 ms | <0.5 ms | Overdraw on big quads | iquilezles.org |
| 2 | HDR filament cores, mip-chain bloom, AgX | White-hot core, gold halo | Reads as light, not lines | 1–3 ms | 1–2 ms | Banding; pulses count as flashes | learnopengl bloom |
| 3 | Wire ribbons: round normal, anisotropic glint, environment map | Polished brass wire | Sliding glints make it physical | ~0.5 ms | ~0.5 ms | Aliasing on thin wire | Scheuermann 2004 |
| 4 | Tubes for macro shots | Real wire with shadow | Close-ups sell scale | 1–2 ms | 1–3 ms | Triangle count | TubeGeometry |
| 5 | Light sheets in haze | Planes and cones of light | Geometry becomes space | 1–3 ms | 1–3 ms | Overdraw | McCall |
| 6 | Radial light shafts | Rays from the figure | Instant depth | ~1 ms | ~1 ms | Cheap if overused | GPU Gems 3 |
| 7 | Raymarched volumetrics | Beams occluded by the figure | The most real | 2–4 ms at half res | Skip | Cost, noise | three-good-godrays |
| 8 | Dust in the beams | Motes catching light | Air and scale | <1 ms | <1 ms | Noise | Aether 1 |
| 9 | Engraved plate, raking light | Letters catching light | Tactile | ~1 ms (+ parallax) | ~1 ms | Texture memory | AP Lab |
| 10 | Rings that lock on downbeats | Astrolabe indexing | Sync felt as physics | ~0 | ~0 | Looks like UI if eased badly | Astrolabes |
| 11 | Crystal with dispersion | Cut-crystal Metatron's cube | Spectacle | 3–8 ms | Fallback 1–2 ms | Weight; kitsch | three.js dispersion example |
| 12 | Projected light or caustics | Stained light on a floor or dome | Light completes geometry | <0.5 ms | <0.5 ms | Needs a surface | Isfahan |
| 13 | Lens layer (grain, vignette, slight aberration) | Film texture | Removes the "CG" sheen | <0.5 ms | <0.5 ms | Overuse | pmndrs |
| 14 | Audio-locked timeline: baked cues, output clock | Hits land exactly | "It plays the music" | CPU | CPU | Bluetooth latency | Beat This!; allin1 |

## Three directions for a designer

**Common to all three** [E]: the gate's string is the first physical object. When touched, it vibrates with the first note, and its light becomes the first circle by the first downbeat.

1. **Solid Light** (lead; lowest risk).
   - The compass draws in light: each stroke is a white-hot filament with a gold halo.
   - When a figure closes, its light opens into a sheet through haze, with dust in the beams.
   - Downbeats ignite figures, and section changes carry the camera through the Flower of Life into Metatron's cube. The bands of the Seal of Solomon interlace in real depth.
   - Hits fire beams rather than white frames, never more than three flashes a second. The seal opens as the beams converge.
   - WebGL2 on every tier.
2. **The Instrument** (the most physical).
   - The geometry is a working brass astrolabe: engraved plates, a pierced rete, the 360 ticks as a real scale.
   - The rings turn with inertia and lock on downbeats.
   - A raking light sweeps the engraving at each phrase, so the Champ Fleury letters catch the light.
   - The artworks glint across polished faces before cutting full-bleed.
   - Robust on phones. Keep it austere, never steampunk.
3. **Light Becomes Matter** (the most spectacular).
   - Each figure is drawn in light, then cools along a blackbody ramp into gold wire: becoming, made visible.
   - On the drop, the lattice turns to crystal and throws stained light onto a dome, and the artworks appear inside its facets.
   - True transmission on desktops and WebGPU; environment refraction on phones.
   - Highest cost and the highest risk of cliché.
