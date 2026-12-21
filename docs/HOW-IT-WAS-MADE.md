# How it was made: the editorial edition

A record kept as the redesigned editorial edition is built (from 19 December 2026), section by section, for the
credits Niels asked for when everything is finished: "I'd like to explain in credits what code base was used in
detail for each section … show how we did it in the credits". Plain words first, then the tools. No AI service is
named on the site (his wish, 10 December 2026), so none is named here.

The whole edition is one web page that never reloads, written in TypeScript with React 19 and built with Vite. GSAP
moves everything that moves; three.js draws the watercolour blooms in WebGL; the wheel, the seals and the
construction lines are SVG drawn in code; the sound is the site's own Web Audio engine. His artwork is never redrawn:
it is shown through his own watercolour washes, and everything below is colour, light and timing.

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

## His logo (both editions)

- **His two logos, three days each** (since 21 December 2026: his Hexagon and his Star; before, his Four Sacred Seals).
  His Hexagon came as a picture and his Star from his Merkaba, so each was redrawn as clean lines and circles, his
  design and measures kept, his letters traced from his own picture (Python: potrace, NumPy, SciPy, Pillow;
  `docs/qa/logos/`); where the logo is small his lines stay and his letters are drawn larger, so BNN reads. The files
  are read by a strict reader (Node) that stops at anything it does not understand, into the shapes, line weights and
  letters the site draws. Each logo is inline SVG
  in the page's own colour (`currentColor`), so it is ink on paper in the edition and cream or gold in the exhibition;
  his lines keep their weight for each size, cut clear of his letters. The logo of the day is counted
  from the visitor's own calendar, as the seal of the day is.
- **Revealed by line draw** (21 December 2026). Nothing is drawn by hand and nothing in his logo changes: a planner
  (TypeScript, pure arithmetic on his drawing) decides only the order, the starting point and the speed of each of his
  lines, as a draughtsman would draw it with compass and rule: a point at the centre, every circle swept by a compass,
  every frame ruled from the axis both ways, every petal grown from its root, the nodes
  closed in turn, then his letters traced along their outlines and filled. The browser does the drawing with CSS
  animations alone: SVG strokes revealed by their dash offset, his letters' lines kept inside the letters by a clip path
  or a mask (each engine draws one of them exactly on the letter's edge: a clip path in Safari, a mask in Chrome), and
  the fades on registered CSS properties so nothing is redrawn as a layer. At its last frame the drawing hands over to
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
