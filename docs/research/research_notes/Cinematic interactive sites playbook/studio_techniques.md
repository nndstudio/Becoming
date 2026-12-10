# Studio Techniques: How Leading Immersive-Web Studios Make Browser Experiences Look Like Film

Method note (read first): research was run on 2026-12-10. Page fetching was blocked in this session (tympanus.net did not resolve, so Codrops articles could not be opened). Every finding below comes from web-search results: titles, snippets and search-engine summaries of the cited pages, not from reading the full pages. Treat details as "reported by the cited page via search excerpt". Where a summary looked wrong or came from a third party, that is flagged. Items from studios' own write-ups are marked (studio source); reverse-engineering, audits and tutorials are marked (third party).

## 1. What do the leading studios publish about their techniques?

### Takeaway
The most detailed first-party material comes from Lusion (Awwwards and Medium write-ups, plus a 2026 Codrops profile), Immersive Garden (two 2025 Awwwards case studies), Unseen Studio (Codrops and its Medium "Unread" publication), Active Theory (Medium posts on its in-house Hydra engine) and Bruno Simon (folio-2025 open-source repo, Codrops and Awwwards write-ups). Most of these studios use three.js. Active Theory (Hydra) and makemepulse (NanoGL) instead run in-house engines. Across all of them, the recurring idea is to do the expensive work offline: simulate in Houdini or Blender, bake the results into textures or vertex data, then replay them cheaply in custom shaders.

### Cited Findings
**Lusion (three.js; Houdini, Redshift)**
- Lusion's own site write-up (Awwwards Site of the Month, May; about 2019, so older than the preferred range) used vertex animation. The real-time app assigned an animation frame to the model dynamically. Values were stored as 16-bit integers with a divider instead of 32-bit floats and recovered in the shader. — [Awwwards case study (studio source)](https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)
- The same write-up stored only 11 keyframes for a 66-frame animation, interpolated them in real time, and pre-baked a cloth simulation into PNG textures. — [Awwwards case study (studio source, about 2019)](https://www.awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)
- Lusion encoded a frame counter in binary inside a video and decoded it in real time with WebGL `readPixels()`, which keeps the video and the 3D in sync. — [Awwwards case study (studio source, about 2019)](https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)
- "Surface Floater" was taken from a Houdini prototype to WebGL. The volume was sliced into 128³ voxels with the SDF stored in a PNG. Collision used a 64³ voxel grid and checked only the same voxel instead of all 27 neighbours, to reduce texture sampling. — [Lusion Medium, "From Concept Prototyping to Production in a Creative Studio" (studio source)](https://medium.com/lusion-ltd/from-concept-prototyping-to-production-in-a-creative-studio-f2083e96c4b9)
- All of Lusion's WebGL scenes ran on three.js. The team generated many vertex animations in Houdini and rendered video in Redshift. — [Communication Arts webpick](https://www.commarts.com/webpicks/lusion)
- Codrops published a Lusion studio profile, "Lusion: Where Digital Craft Meets Ambitious Experimentation", on 13 Apr 2026. Only its teaser could be retrieved, and the teaser says nothing about engine internals. — [Codrops](https://tympanus.net/codrops/2026/04/13/lusion-where-digital-craft-meets-ambitious-experimentation/)
- Oryzo is Lusion's mock product launch for a fictional cork coaster. A third-party roundup says it uses an inertial 3D product render with Z-axis depth scroll in three.js and won Awwwards Site of the Month. — [utsubo roundup (third party)](https://www.utsubo.com/blog/best-threejs-websites-2026)
- Codrops tutorial recreating the "curly tubes" from Lusion's site with light scattering in three.js (2021, older). — [Codrops](https://tympanus.net/codrops/2021/05/17/curly-tubes-from-the-lusion-website-with-three-js/)

**Active Theory (in-house Hydra framework and engine)**
- Active Theory has developed a JavaScript framework, Hydra, since 2012. They describe the "Hydra 3D Engine" as built in-house and "optimized for maximum graphics throughput with reduced CPU usage". It replaced three.js in their workflow. A "Hydra GUI" lets designers build whole 3D scenes without code while developers manipulate nodes in JavaScript. They also ran WebGL natively on Android and iOS for VR work after Daydream (2016). Source dated about 2019, older. — [Active Theory Medium, "The Story of Technology Built at Active Theory" (studio source)](https://medium.com/active-theory/the-story-of-technology-built-at-active-theory-5d17ae0e3fb4)
- adidas CHILE20: three scroll-driven WebGL worlds, each with its own visual identity, built on Hydra. — [webgpu.com showcase (third party)](https://webgpu.com/showcase/chile20-active-theory-webgl-adidas-originals/)
- Active Theory's portfolio site is reported as WebGL with Draco-compressed geometry and an LCP of about 1.3 s on desktop. — [webgpu.com showcase (third party)](https://webgpu.com/showcase/active-theory-portfolio/)
- No 2025–2026 Active Theory WebGPU case study turned up. An unofficial "reverse engineering" of Hydra (July 2025) exists but is unverified. — [ddw-x.github.io (third party, unverified)](https://ddw-x.github.io/activetheory.net/)

**Immersive Garden (three.js; Blender, Houdini, ZBrush; GSAP and Lenis)**
- Studio website case study (March 2025): three.js for WebGL, with assets made in Blender, Houdini and ZBrush. The main challenge was keeping realism high while limiting GPU and memory load. The answers were server-side KTX (GPU-compressed) texture conversion and channel packing of textures. — [Awwwards, "Case Study: Immersive Garden's New Website" (studio source)](https://www.awwwards.com/case-study-immersive-gardens-new-website.html)
- David Whyte Experience (January 2025): a Blender-authored scene rebuilt in three.js, mostly with custom shaders. The watercolour mouse effect ran a separate fluid simulation per paper sheet. The simulations were packed into one atlas, and the stencil buffer was used to update only the active regions. — [Awwwards, David Whyte case study (studio source)](https://www.awwwards.com/case-study-david-whyte-experience-by-immersive-garden.html)
- Cartier Watches and Wonders (2025): a scrollable "digital twin" of the pavilion. three.js does the WebGL work, assets come from Blender, and GSAP and Lenis drive motion and scroll. — [webgpu.com showcase (third party)](https://webgpu.com/showcase/cartier-watches-and-wonders-immersive-garden/)
- A community rebuild reports that the Immersive Garden homepage draws each project as a WebGL plane aligned to its DOM slot, with Lenis scrolling, on three.js r151. — [GitHub re-immersive-garden (third party)](https://github.com/alvinindra/re-immersive-garden)

**Unseen Studio (three.js; Rapier)**
- Codrops write-up (September 2025) on a cellular particle experiment built with Rapier physics and three.js, covering concept, design explorations and technical approach. — [Codrops author page (studio source)](https://tympanus.net/codrops/author/unseen/)
- "The Symphony of Vines: Dev Insights" (August 2025) covers the library used to compose scenes and the WebGL approach for objects in them. — [Unseen "Unread" on Medium (studio source)](https://unread.unseen.co/the-symphony-of-vines-dev-insights-c284cc4e8aa0?gi=aefc86ce4d97)
- The Sea We Breathe runs on three.js and relies heavily on baked animations combined with real-time interactive elements. — [webgpu.com showcase (third party)](https://www.webgpu.com/showcase/the-sea-we-breathe-an-immersive-ocean-conservation-experience/)

**14islands**
- A Codrops interview (24 Nov 2025) covers the studio's approach. It cites Blobmixer, a WebGL creative toy with more than 4M views. — [Codrops (studio interview)](https://tympanus.net/codrops/2025/11/24/building-a-different-kind-of-agency-inside-14islands-people-first-creative-vision/)
- A third-party audit measured 14islands' own site at 3.0 MB initial load and 14.6 MB after a full scroll, built with WebGL 2 plus video, three.js r156, Next.js, React and Lenis. This is an outside measurement, not a studio disclosure. — [dappasol guide (third party)](https://dappasol.com/guides/immersive-website-examples/)

**Bruno Simon (three.js WebGPURenderer, TSL, Rapier)**
- The 2025 portfolio is a rebuild "for the WebGPU era". Shaders are written in TSL (three.js Shading Language, written in JavaScript). It runs on WebGPU where available and falls back to WebGL otherwise. Music is released CC0, and the code is public as folio-2025. — [Awwwards, "Bruno's Portfolio" case study (studio source)](https://www.awwwards.com/brunos-portfolio-case-study.html); [GitHub brunosimon/folio-2025](https://github.com/brunosimon/folio-2025)
- He describes turning the portfolio into a game, starting early 2025. — [Codrops, "Self Doubt and the Quest for Fun…" (6 Oct 2025)](https://tympanus.net/codrops/2025/10/06/self-doubt-and-the-quest-for-fun-how-i-ended-up-turning-my-portfolio-into-a-game/). Caveat: one search summary said this article used "gpu-curtains, his own engine". That looks like a summarisation error, because gpu-curtains is a different author's library and the repo and Awwwards sources point to three.js. Do not rely on that claim.
- He ran a public devlog series, with "Portfolio – Devlog 9" listed in August 2025. — [Web Game Dev Newsletter #027](https://buttondown.com/webgamedev/archive/issue-027/)
- The repo's game loop includes Grass (View, Wind), leaves, lightning and rain systems. A code analysis reports `three/webgpu` plus TSL `Fn` nodes, with RAPIER physics and multiplayer. — [DeepWiki analysis of folio-2025 (third party)](https://deepwiki.com/brunosimon/folio-2025)
- The grass uses one triangle per blade, after the approach in Antaeus AR. Positions are stored as 2-component (x, z) attributes and the real position is computed in the vertex stage. The wind field uses two noise octaves at different spatial and time scales. — [AlvaroSabu, "Creating a Grass Field with TSL" (third-party port)](https://alvarosabu.dev/blog/creating-a-grass-field-with-tsl/); [AlvaroSabu, "Animating Grass with Wind in TSL"](https://alvarosabu.dev/blog/animating-grass-with-wind-in-tsl/)

**Other studios and engines**
- makemepulse's UNESCO Virtual Museum of Stolen Cultural Objects (Awwwards case study, March 2026) renders through makemepulse's in-house NanoGL engine, not three.js. — [videinfra / search summary of Awwwards case study](https://videinfra.com/blog/case-study-a-triple-site-of-the-day-winner-powered-by-webgl) (attribution uncertain: the search tool merged several results)
- Shopify Editions Spring '26 "Everywhere" (Codrops, 26 Jun 2026, by Andy Thelander) is built with React Three Fiber and three.js, with Lenis. — [Codrops](https://tympanus.net/codrops/2026/06/26/engineering-the-web-experience-behind-shopifys-spring-26-edition-everywhere/); [Lenis showcase](https://lenis.dev/showcase/shopify-editions-spring-26)

### Inferences
- The house style shared by Lusion, Immersive Garden and Unseen is to author or simulate offline (Houdini, Blender, Redshift), bake the results (vertex animation textures, SDF PNGs, cloth in PNGs, baked animations), and replay them in custom shaders. That is how film-grade motion gets onto mid-range GPUs.
- Active Theory is the main studio with a fully proprietary engine and editor. Most others standardise on three.js (and R3F), so three.js and TSL is the safest stack to follow.

### Gaps
- No first-party technical write-ups were found for Resn, Locomotive, Obys or Dogstudio/DEPT in 2023–2026. A third-party audit only says Resn's site shows "no three.js signature" ([dappasol](https://dappasol.com/guides/immersive-website-examples/)).
- The full text of the Lusion 2026 Codrops profile and Bruno Simon's Codrops article could not be read (fetch blocked).
- No talk transcripts (Awwwards Conference, JSConf, Frontend Masters) were retrieved.

## 2. How are cinematic looks achieved in WebGL and WebGPU?

### Takeaway
Cinematic looks come from a small toolkit. Fog and atmosphere are often cheap "colour tricks" in materials rather than true volumetrics. Volumetric light is raymarched, sometimes driven by video. Post-processing goes through a final compose pass (bloom, vignette, distortion, grading and colour transitions). Particles and fluids run on the GPU. Lighting and animation are baked. In 2025–2026, three.js's WebGPURenderer with TSL became production-viable: Bruno Simon and Shader.se use it, and three.js added RenderPipeline, clustered lighting and non-blocking `compileAsync`. Gaussian splats are emerging through Spark but appeared in no award-site case study found.

### Cited Findings
**Atmosphere, fog and volumetrics**
- The Sleepers (Thibaut Foussard, Codrops, 10 Jul 2026; an entry to Bruno Simon's three.js challenge) uses fog that is "a color trick" on materials, not true volumetric fog. The fog fades in by world position, the scene is enclosed in a sphere to make a horizon fog, the fog surface is domain-warped, and camera distance drives depth. The article also covers swirling transitions, mesh outlines and infinite worlds, and a post-processing shader drives a transition from grayscale to full colour. — [Codrops, The Sleepers](https://tympanus.net/codrops/2026/07/10/the-sleepers-creating-an-atmospheric-webgl-experience-with-lightweight-techniques/)
- Shopify Spring '26 "Everywhere" splits the work between DOM and WebGL. The DOM carries content and interaction. WebGL handles atmosphere, point clouds, volumetric light and scroll transitions. The write-up reportedly covers volumetric light from video using KTX2 array textures and raymarched boxes in three.js, a custom point-cloud format, and a cross-browser transparent-video solution. — [Codrops](https://tympanus.net/codrops/2026/06/26/engineering-the-web-experience-behind-shopifys-spring-26-edition-everywhere/); [daily.dev summary (third party)](https://daily.dev/posts/engineering-the-web-experience-behind-shopify-s-spring-26-edition-everywhere-u3jqswdng)

**Post-processing**
- Shader.se pipeline (Codrops): three.js plus R3F plus TSL on WebGPU. The scenes chain together, and the first scene's output lands in "a final compose pass where post-processing is applied before hitting the screen". It is scroll-driven, with seamless scene transitions. — [Codrops, "80s Business Tech and Seamless Scene Transitions: Inside Shader.se's Scroll-Driven WebGPU Pipeline"](https://tympanus.net/codrops/?p=115509)
- Phantom.land added a custom distortion pass to its post-processing pipeline, plus a vignette to focus attention on the centre of the viewport. Its 3D face is a particle system. — [Codrops, "Invisible Forces: The Making of Phantom.land's Interactive Grid and 3D Face Particle System"](https://tympanus.net/codrops/?p=96211)
- 35mm website (Codrops, 30 May 2025): the project was moved into three.js to add post-processing. The author modified the three.js Sobel edge-detection shader so every line renders fully white regardless of contrast, using render targets as off-screen buffers. — [Codrops](https://tympanus.net/codrops/2025/05/30/deconstructing-the-35mm-website-a-look-at-the-process-and-technical-details/)
- Grain and stylised light: screen-space noise using `gl_FragCoord` (Risograph grain, 2022, older) and Bayer dithering for WebGL backgrounds (July 2025). — [Codrops Risograph grain](https://tympanus.net/codrops/2022/03/07/creating-a-risograph-grain-light-effect-in-three-js/); [Codrops Bayer dithering](https://tympanus.net/codrops/2025/07/30/interactive-webgl-backgrounds-a-quick-guide-to-bayer-dithering/)

**Particles, fluids and GPU simulation**
- WebGPU fluid simulation (Matsuoka, Codrops, 26 Feb 2025): MLS-MPM simulation rendered with screen-space techniques. It is described as running smoothly even on integrated graphics. — [Codrops](https://tympanus.net/codrops/2025/02/26/webgpu-fluid-simulations-high-performance-real-time-rendering/)
- Fluid cursor effects (Arnaud Rocca, Codrops, March 2026) are built on OGL's fluid example with a reusable helper. Dissipation 0 clears the buffer every frame, and 1 never fades. — [Codrops](https://tympanus.net/codrops/2026/03/31/arnaud-roccas-portfolio-from-a-gsap-powered-motion-system-to-fluid-webgl/)
- Codrops tutorial: dual-scene fluid "X-ray" reveal in three.js (March 2026). — [Codrops](https://tympanus.net/codrops/2026/03/23/building-a-dual-scene-fluid-x-ray-reveal-effect-in-three-js/)
- False Earth (Codrops, 21 Apr 2026) moved from WebGL limits to a WebGPU-driven world and bakes animation data into textures for the GPU. — [Codrops](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/)
- Procedural geometry with three.js and WebGPU (Codrops). — [Codrops](https://tympanus.net/codrops/?p=118839)
- See also Immersive Garden's per-sheet fluid atlas with stencil-masked updates (Section 1) and Lusion's voxel SDF collisions (Section 1).

**Three.js WebGPU and TSL state (release notes r183–r187, 2026)**
- r183: the `PostProcessing` class was renamed to `RenderPipeline`, and a TSL spec document (TSL.md) was added. r184: `compileAsync()` became non-blocking on WebGPURenderer. r185: ClusteredLighting (Forward+) arrived, and the anamorphic, render-to-texture and bloom examples were improved. r186: SunLight support on WebGPURenderer. r187: WebXR on WebGPURenderer and premultiplied-alpha changes. Parallel pipeline compilation inside `compileAsync` landed between r185 and r187. Source: search summaries of release pages, so verify on GitHub. — [three.js releases](https://github.com/mrdoob/three.js/releases); [r185](https://github.com/mrdoob/three.js/releases/tag/r185); [r186](https://github.com/mrdoob/three.js/releases/tag/r186); [utsubo r187 changelog](https://www.utsubo.com/blog/threejs-2026-what-changed); [whatsnew r183](https://whatsnew.fyi/product/three-js/releases/r183)
- WebGPU has been supported across Chrome, Edge, Firefox and Safari since November 2025. — [web.dev](https://web.dev/blog/webgpu-supported-major-browsers?hl=en)
- Academic benchmarks show WebGPU beating WebGL for large inputs. — [ACM IMC 2025](https://dl.acm.org/doi/10.1145/3730567.3764504)

**Gaussian splats**
- Spark (World Labs) is a 3D Gaussian Splatting renderer for three.js on WebGL2. Spark 2.0 (MIT) added LOD and streaming. The STARSPEED demo streams kilometre-scale environments of more than 100M splats in the `.rad` format, made with World Labs Marble, Spark, Blender and three.js. — [World Labs blog, Spark 2.0](https://worldlabs.ai/blog/spark-2.0); [HN launch](https://news.ycombinator.com/item?id=44249565)
- Per-splat displacement "reveal" effects done at render time (20 variants). — [splat.niccolofanton.dev](https://splat.niccolofanton.dev/)

### Inferences
- For a film look on a budget, the evidence favours these choices:
  - Fake atmosphere in materials (world-position or distance fog, horizon sphere).
  - Raymarched volumes only where they matter.
  - Bake animation and simulation offline.
  - Put grading, bloom, vignette and grain in one compose pass.
- A new three.js project in 2026 should start on WebGPURenderer with TSL. It falls back to WebGL automatically, as Bruno Simon's site shows.
- Splats are viable for captured environments, but no award-winning studio case study using them was found.

### Gaps
- No studio source was found that describes its specific tone-mapping choice (ACES, AgX, Neutral) or LUT grading. Search did not surface it.
- Depth of field and film grain in named award sites were not documented in the retrieved material.

## 3. How are video and real-time 3D combined, and is AI-generated media used and disclosed?

### Takeaway
Studios mix video into WebGL in several ways:
- Video as a texture or data source: Lusion's binary frame-counter sync, and Shopify's video-driven volumetric light via KTX2 array textures.
- Transparent video overlays.
- Pre-rendered sequences (Lusion's Redshift renders).
- Scroll-scrubbed footage, done more reliably as image sequences or WebCodecs-decoded frames than by seeking a `<video>`.

No award-winning 2025–2026 case study found discloses AI-generated video. AI appears mainly as a production tool.

### Cited Findings
- Lusion synced video and 3D by encoding a binary frame counter into the video and reading it with `readPixels()` (about 2019). — [Awwwards (studio source)](https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)
- Lusion rendered video in Redshift alongside Houdini vertex animations played in three.js. — [Communication Arts](https://www.commarts.com/webpicks/lusion)
- Shopify Spring '26 drove volumetric light from video (KTX2 array textures plus raymarched boxes) and built a cross-browser transparent-video solution. — [daily.dev summary of Codrops article](https://daily.dev/posts/engineering-the-web-experience-behind-shopify-s-spring-26-edition-everywhere-u3jqswdng)
- Scroll-scrubbed video. scrollfilm decodes H.264 with WebCodecs around the playhead and draws each frame into a WebGL texture. On a low-end phone it can lag up to about 1 s forward and 1–2 s backward after fast scrolls. — [GitHub scrollfilm](https://github.com/LucianoNeryDev/scrollfilm)
- Practitioners mostly draw WebP frame sequences to a canvas rather than seeking video. One portfolio cut media from 12.8 MB to 9.8 MB and lazy-loaded sequences with IntersectionObserver. A guide calls image sequences more reliable on iOS Safari, and frequent keyframes are needed if scrubbing video directly. — [Ulric studio](https://ulric.studio/insights/scroll-scrubbed-video-premium-feel); [DEV Community](https://dev.to/pratham7711/how-i-made-a-scroll-scrubbed-video-portfolio-fast-nextjs-15-gsap-canvas-1mj6); [ZUMKAI](https://zumkai.com/en/post/motion-design-web-complete-guide)
- AI use: the UNESCO Virtual Museum of Stolen Cultural Objects case study (March 2026) reportedly "treats AI as a tool rather than a feature". Farm Minerals' product imagery came from five AI tools, but that site is Webflow and GSAP, not WebGL. — [videinfra / hontran search results](https://www.hontran.dev/blog/webgl-website-examples) (low confidence: attribution came from a merged search summary)
- World Labs' Marble, a generative world model, produced splat environments for STARSPEED. That is an example of AI-generated 3D media on the web. — [World Labs Spark 2.0](https://worldlabs.ai/blog/spark-2.0)

### Inferences
- For a life-story piece, a strong hybrid is pre-rendered or archival video used as WebGL textures or image sequences inside a real-time 3D set, with graded post-processing unifying both. Lusion's and Shopify's work shows video can also drive shader effects, not just be displayed.
- Given the lack of a disclosure norm, explicit credits for any AI-assisted assets would be the conservative choice.

### Gaps
- No Awwwards or FWA 2025–2026 winner was found that documents AI-generated video (Runway, Kling, Veo, Sora) in its pipeline, and no studio disclosure policy was found. The absence is itself the finding, but it may reflect search limits.
- Dogstudio/DEPT, Locomotive and Obys video-integration write-ups were not found.

## 4. How do preloaders, shader warm-up, asset budgets and performance tactics work?

### Takeaway
Published tactics include:
- Compressed GPU textures: KTX2 and Basis via server-side compression, plus channel packing.
- Draco geometry.
- Baked data instead of live simulation.
- Device tiering with static fallbacks.
- Compiling shaders during the loader: `compileAsync`, now non-blocking in three.js WebGPU.
- Adaptive DPR.
- Keeping high-frequency scroll updates out of the UI framework.

Specific award-site documentation of preloader choreography is thin.

### Cited Findings
- Immersive Garden: server-side KTX compression and texture channel packing to limit GPU memory. — [Awwwards (studio source)](https://www.awwwards.com/case-study-immersive-gardens-new-website.html)
- Lusion: 16-bit quantised vertex data, sparse keyframes (11 of 66) interpolated in-shader, cloth baked to PNG, and SDF in PNG with reduced neighbour sampling. — [Awwwards](https://www.awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html); [Lusion Medium](https://medium.com/lusion-ltd/from-concept-prototyping-to-production-in-a-creative-studio-f2083e96c4b9)
- Shopify Spring '26 resolves a device tier from GPU detection, WebGL support checks and runtime fallback paths. Lower tiers get smaller point-cloud assets, and the lowest tier gets static fallbacks. Frequent scroll updates are kept out of React. — [Codrops](https://tympanus.net/codrops/2026/06/26/engineering-the-web-experience-behind-shopifys-spring-26-edition-everywhere/); [daily.dev](https://daily.dev/posts/engineering-the-web-experience-behind-shopify-s-spring-26-edition-everywhere-u3jqswdng)
- Active Theory portfolio: Draco compression, about 1.3 s desktop LCP. — [webgpu.com (third party)](https://webgpu.com/showcase/active-theory-portfolio/)
- three.js `compileAsync()` is non-blocking on WebGPURenderer from r184, with parallel pipeline compilation later. That makes "compile everything during the loader" practical. — [three.js releases](https://github.com/mrdoob/three.js/releases)
- Shader warm-up patterns:
  - Prewarm shaders during an already-visible preload. One engine measured about 60 ms. This doesn't remove first-frame submit hitches.
  - Draw a hidden warm-up set once on the first frame so rare effects don't compile mid-experience. — [melonJS PR #1672](https://github.com/melonjs/melonJS/pull/1672); [melonJS PR #1754](https://github.com/melonjs/melonJS/pull/1754); [ringfall PR #117](https://github.com/agh/ringfall/pull/117)
- Adaptive DPR:
  - darkroom.engineering's Satus starter (Darkroom is the studio behind Lenis) added a "single DPR owner" with adaptive DPR. Under about 33 fps, DPR stepped from 2 to 1 in four steps and recovered afterwards. — [darkroomengineering/satus PR #589](https://github.com/darkroomengineering/satus/pull/589)
  - On WebGPU, pipeline-compile stalls can be misread as GPU load and trigger needless DPR drops. Ignore frames just after material or pipeline changes. — [luxar issue #3171](https://github.com/royerlab/luxar/issues/3171)
- Asset weight reference: 14islands' own site is about 3.0 MB initial and 14.6 MB after a full scroll (third-party audit). — [dappasol](https://dappasol.com/guides/immersive-website-examples/)
- Spark 2.0 streams splats with LOD, so very large scenes load progressively. — [World Labs](https://worldlabs.ai/blog/spark-2.0)

### Inferences
- A sound loader for a film-like site would:
  - Stream compressed assets (KTX2, Draco or meshopt).
  - Run `renderer.compileAsync(scene, camera)` and render each post and effect variant once off-screen while the loader animation plays.
  - Pick a quality tier from GPU detection before choosing assets.
  - Cap DPR (commonly 1.5–2), then adapt it at runtime with a single owner, ignoring compile-stall frames.
- Keep the first screen light (a 3 MB-class initial payload, as with 14islands) and lazy-load later chapters.

### Gaps
- No studio-published frame-rate targets or DPR caps for specific award sites were found.
- No first-party description of a named studio's preloader design (for example, how Lusion or Active Theory hide loading) was retrieved.
- R3F's PerformanceMonitor and drei adaptive helpers were not confirmed in any retrieved case study.
- Talks (Awwwards Conference, Frontend Masters) on these topics were not retrieved. A follow-up with page fetching enabled for tympanus.net, awwwards.com and medium.com would fill most of these gaps.
