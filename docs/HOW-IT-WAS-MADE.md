# How it was made: the editorial edition

A record kept as the redesigned editorial edition is built (from 19 December 2026), section by section, for the
credits Niels asked for when everything is finished: "I'd like to explain in credits what code base was used in
detail for each section … show how we did it in the credits". Plain words first, then the tools. No AI service is
named on the site (his wish, 10 December 2026), so none is named here.

The whole edition is one web page that never reloads, written in TypeScript with React 19 and built with Vite. GSAP
moves everything that moves; three.js draws the watercolour blooms in WebGL; the wheel, the seals and the
construction lines are SVG drawn in code; the sound is the site's own Web Audio engine. His artwork is never redrawn:
it is shown through his own watercolour washes, and everything below is colour, light and timing.

## The opening: The House of Light (both editions)

- **A hall of light, drawn live.** Not a video: every frame is drawn in the visitor's browser with WebGL 2, in shaders
  written for it (GLSL), without a 3D library. The doors, the arches and the rose are sacred geometry laid out in code.
- **His works as stained glass.** His own artworks, cut into glass by light and lead lines, made ready with Python; the
  day's seal, from his own logo files, stands at the heart of the rose.
- **Light, haze and water.** Light through each window colours the air and the black water under it; the glow is
  blurred and added back at several sizes, as a lens would.
- **The music leads.** The windows light on the beats of his Indie grooves, measured beforehand; the picture follows
  the song's own clock (Web Audio), so they stay together.
- **Into the page.** The last light falls exactly on the page's real wheel and fades from it: over black in the
  exhibition, as colour soaking into paper in the edition.

## The home page (A1, A2)

- **BECOMING drawn out of its construction lines.** The word is set in Imbue at its largest optical size, measured
  in the browser and fitted to the page. Its cap line and baseline draw out from the centre across the page, compass
  circles open at their ends and a ruler of ticks lights from the middle (SVG, moved by a GSAP timeline), while the
  word grows from Imbue's hairline weight to its Black (the variable font's weight, animated by GSAP).
- **The wheel rising like the sun.** The navigation's sacred geometry (the Fruit of Life, Metatron's cube, the ring of
  the twelve stories and a dial of 360 ticks) is drawn in SVG in its own units, so every hairline stays one pixel thin
  at any size; GSAP moves it through one pose (where it stands, how large, how far turned).
- **Turning the wheel.** GSAP's Observer listens to the wheel, the trackpad and the swipe; one gesture is one story,
  whatever the device sends. The story at the top grows its name from Imbue's hairline to its Black (a variable-font
  weight animated by GSAP), his line follows, and the story's number lands on the playing song's beat with its note
  (the site's music map and audio engine).
- **His work at the heart.** Each story's work blooms into the wheel's centre as one of his watercolour clips blooms
  (below, "The blooms").

## Entering a story (A3, A4)

- The wheel slides to the left edge (computers) or sinks to the foot (phones) and waits there, counting the passages;
  a GSAP timeline moves it while the story's title arrives. The address changes (`#believe`), so Back and a shared
  link work, and the music follows the story.
- **I believe's title** is printed with his drawing through its letters: the letters are set in the browser
  (Playwright), and his drawing is laid into them with Python (NumPy, Pillow), edges from his own wash.
- **The number in outline:** the digits are Imbue's own glyph outlines, read with fontTools and drawn as SVG paths
  that GSAP traces.

- **The wheel is the way back** (2026-12-21). Beside a story the wheel's names are buttons laid exactly over the drawn
  names (their boxes measured from the SVG with `getBBox` and turned with the wheel), so a tap on the story's name
  returns to the wheel and a click on a neighbour goes straight into it. Every move has a number, and what a visitor
  asks while a spread covers the screen waits for it, then happens; every wait has a ceiling. Checked by a script that
  plays the whole loop in Chromium (computer, phone with touch, reduced motion) and in WebKit, Safari's engine.

## Reading I believe (C1 to C3, D1)

- **Each section opens on an engraved seal:** rings, a dial of ticks and a band carrying the verse in the language it
  was first written in (Greek from the Nestle 1904 text, Hebrew from the Westminster Leningrad Codex), in SVG.
- **His words in one calm column,** in Cormorant Garamond; headings break after their commas, as the boards set them.
- **The scripture** stands beside his wax seal, pressed in gold into the paper (a relief made from his own seal's
  picture with Python, light from one side).
- **The end:** his declaration, Hebrews 13:8, and the night rising from the foot of the page into the next story. The
  night is his dark ink, its edge the boards' own rise; where it covers the wheel, a copy of the wheel is drawn in
  cream and masked by the night itself (CSS masks), so the next story's name glows in the dark.

## The blooms

- His clips of a blot blooming from one drop were read frame by frame (ffmpeg takes each frame's transparency;
  Python with NumPy notes when the paint first reaches each point) into a map of when each point arrives. Every
  treated work carries such a map, made from one of his clips.
- In the browser a three.js shader climbs a threshold over that map at the clip's own pace: newly reached paper is
  wet, the work half there behind a darker front, then it dries to full strength, as in his clips. Nothing of the work
  moves; only when each point appears. Without WebGL the work fades in; with reduced motion it is simply there.

## The treatments (no frames)

- Every edge is one of his washes. His wash is read as a map of pigment; away from a work's heart a threshold climbs,
  and the work shows only where his pigment lies above it (Python: NumPy, SciPy, Pillow; `docs/qa/ed-treat.py`).
  Faces, eyes and lettering stay whole.

## Beyond the Interface (editorial)

His own designs from NNdesign.co, to use: screens in CSS 3D, moved frame by frame in TypeScript, his Lexus circuit and the title's
wireframes in SVG, his APS Energy Estimator rebuilt in HTML and TypeScript, and his NN Design emblem extruded and lit in
three.js. Everything is loaded only when the story needs it, and stands still with reduced motion.

## The newsletter (both editions)

React and CSS for the page; the line is SVG, moved as a real string moves (six harmonics, dying away) each time a letter is
typed; his sacred seals are pictures made from his own SVG files, and the light round them is a turning cone seen through
the seal. PHP on his own server asks each person to confirm, then hands the address to his mailing service.

## His logo (both editions)

- **His five seals, one a day** (since 22 December 2026: his BNN Monogram Collection; before, his Hexagon and Star, and
  his Four Sacred Seals). His figures are read from his own SVG files by a strict reader (Node) that stops at anything
  it does not understand. His letters were a trace of a picture, so the same letters were redrawn as twelve strokes of
  one width on his own measures, with his metal and its edge as wider strokes beneath (`docs/qa/logos/monogram.cjs`).
  Each logo is inline SVG: his gold gradients on black, his black on paper. Where the logo is small its lines are
  heavier and its letters larger, so BNN reads. The logo of the day is counted from the visitor's own calendar.
- **Revealed by line draw** (21 December 2026). Nothing is drawn by hand and nothing in his logo changes: a planner
  (TypeScript, pure arithmetic on his drawing) decides only the order, the starting point and the speed of each of his
  lines, as a draughtsman would draw it with compass and rule: a point at the centre, every circle swept by a compass,
  every frame ruled from the axis both ways, the nodes closed in turn, then the rails of his letters drawn, their metal
  grown round them, and his stars and the drop. The browser does the drawing with CSS animations alone: SVG strokes
  revealed by their dash offset and widened by their stroke width. At its last frame the drawing hands over to
  his logo itself, in the same frame, so it ends on his logo exactly (checked pixel for pixel).
- **The light that travels round it** is his logo again, in light, seen through a cone that turns (a CSS conic
  gradient as a mask, its angle a registered property), with a soft glow (CSS drop shadows).
- **Checked in two engines:** Chrome through Playwright, and Safari's engine (WebKit) through its own WebDriver; every
  frame of the live drawing sampled in the page, and every moment paused and compared. Then an independent code review
  (three reviewers, every finding checked by another), whose confirmed findings were fixed and tested on the running
  site: the seal in a work now waits until the chapter card has uncovered it, so it is drawn where it can be seen.

## Tools

TypeScript, React 19, Vite, GSAP (with Observer), three.js (WebGL), SVG, CSS masks, the Web Audio API; Python with
NumPy, SciPy, Pillow and fontTools, and ffmpeg, for the treatments, the blooms' maps and the outlines; Playwright to set type and
to check every screen against the approved boards, and WebKit's WebDriver to check them as Safari draws them. Fonts: Imbue, Cormorant Garamond, EB Garamond, Space Grotesk (all
SIL Open Font License).
