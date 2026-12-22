# Living media: what exists, what is pending

Status 2026-12-10. Written for the artist's brief "Global Typography, Living
Artwork & Cinematic Art Direction" (§07 Cinematic media production).

## What runs today (real-time, in the browser, no video files)

| Work | How it lives | Signature moment |
|---|---|---|
| Colour portrait (`color`) | life.frag recipe: hair streams in its drawn wind, light runs along the yellow strands; face held still | Opening: the desert pours into the Arizona paintings, then into the portrait |
| Colorful Nirvana (`nirvana`) | own recipe (content/life.ts) | Hangs with the portrait; CREATE rises behind both |
| Ink (`ink`) | hair dissolving into ink to the right; drops tremble | The string: a pluck sets LISTEN ringing behind the work |
| Ornament (`ornament`) | breathes like a flower opening; light through the reds | The raking light lifts EXPLORE out of the dark wall |
| Jesus is King (`king`) | bespoke shader (shaders.king): light, audio, lean | Stillness gathers the shaft and BELIEVE brightens |
| The collection (37 works) | gl/living.ts: each its own orbit, turn, lean, depth, entrance (rise, fall, swing, drift, unfold), aura in its two colours, pigment escaping its edges in its own paint direction, surging pixel life on its own clock | Each bay arrives work by work; nothing is ever still |

Everything added sits behind the work in depth; the work's own pixels are the
only image. Reduced motion and `?life=off` show the exact, still work.

## Not produced (no media files exist)

No AI-generated image-to-video has been made, and none is shown. The artist
approved generated motion from his own artwork files on 2026-12-10 (CLAUDE.md
principle 4). It cannot be produced from this build environment (no
generation service is connected), so each slot in `src/content/motion.ts` is
`missing`. To add one: run the prompt below on the artist's own
high-resolution file, save the clip as `public/motion/<work>-2.mp4` (x264, crf 21) and,
for phones, two thirds of its size as `public/motion/<work>-2s.mp4` (crf 22), switch
it on with `MOTION.<work> = ready('<date>', '<work>')`,
check it against the original frame by frame, and it replaces that work's
real-time life (reduced motion still shows the untouched work):

- **color**: "Animate only the hair of this painting: the magenta, cyan and
  yellow strands keep streaming up and to the right in the direction they are
  painted, slow, continuous, seamless 10 s loop. The face, eyes, lips and leaves
  stay exactly as painted. No new objects, no camera move, no style change."
- **ink**: "The black ink hair keeps dissolving to the right like ink suspended
  in water, branching and reconnecting; the drops drift. The face stays exactly
  as drawn. Paper texture and signature unchanged. Seamless 12 s loop."
- **ornament**: "The petals and leaves unfold a few degrees and close again as
  if breathing; light passes slowly across the red flowers. The central face
  does not move. Symmetric, seamless 10 s loop."
- **king**: "Slow light moves across the gold and red ornament; the crown of
  thorns and the face stay perfectly still. Dust in the light. Seamless 12 s
  loop, reverent, no exaggerated motion."
- **INRI**: not displayed. Awaiting the artist's approval (Phase 01 decision).

Delivery format: H.264/HEVC MP4 at the source resolution, 24–30 fps, loopable;
a video texture would replace the life shader for that work only, with the
still original as the reduced-motion and fallback frame.


## The motion gallery (2026-12-10)

The artist asked for "a motion driven gallery where each artwork has motion,
not just image floating but a real animated sequence for each artwork".
Every work in "Still becoming" now plays its own sequence
(`src/content/sequences.ts`), drawn in real time from its own pixels by
`life.frag` (`uSeq`, `uSeqF`), over the life in its recipe:

| Act | What happens |
|---|---|
| paint | It washes back to an underpainting of its own colours and is painted in again in strokes along the direction of its paint; its heart (a kept face) arrives first. Every bay opens with it: the works are painted in as you arrive. |
| ignite | Light is born at its heart and streams out through its own highlights; a ring of its colour widens across it. |
| tide | Its pigment is carried off on a current, curling round its heart, and flows back. |
| depth | The subject comes forward from its ground while the view drifts (2.5D from the work's layout). |
| echo | A memory of the work swells out of its heart and fades, twice. |
| mosaic | It breaks into tiles of itself that turn and drift apart, then lock back. |

Each work's acts, order, heart, direction and timing come from what is in it
(its recipe), and the story works have signature sequences. Each act begins
and ends on the exact work, and kept regions (faces, eyes, symbols) are never
displaced. Reduced motion and `?life=off` show the still work. These are
real-time sequences, not video files: a supplied clip (`content/motion.ts`)
still replaces a work's real-time life.

### Signature moves and larger works (2026-12-10, later)

The artist asked for larger works and "each artwork should have its own unique
animation". The collection now hangs three or four works per bay (ten bays,
one row on a wide screen, two on a phone), so each work hangs far larger.
Seven more acts joined the six: ripple, wind, vortex, slats, rise, heartbeat
and glitter. Every work has its own pair (`OWN` in `content/sequences.ts`):
a signature chosen from what is in it, which returns between its other acts,
and an accent. No two works share the pair.
