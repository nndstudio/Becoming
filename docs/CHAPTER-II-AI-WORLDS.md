# Chapter II — AI-made worlds (prompt pack)

The artist's direction (2026-12-10): the rooms and guitars built in code
"look really really bad"; let AI create the visuals and animations for those
scenes, "deep, engaging and very interactive".

This session has no image or video generator, so the pictures are made by the
artist in their own tools (ChatGPT / Sora, Meta AI, Midjourney, Runway, Kling,
Veo), from the prompts below. The site turns them into interactive worlds.
Nothing here is claimed to exist until the file does.

Rules carried from CLAUDE.md:
- Labelled on screen as **AI-generated imagery, staged**: never presented as
  the artist's childhood, home, church or stage.
- No people's faces, no child, no congregation or crowd faces (silhouettes only).
- No logos, brand names or readable text on the instruments or anywhere else.
- Guitars, as the artist told it: the first was a **Martin** acoustic; later a
  classic **Fender Stratocaster**, curly (flame) maple, deep red. Shown as
  Martin-style and Strat-style instruments, unbranded.

## What to deliver for each world

| File | Size | What |
| --- | --- | --- |
| `still-16x9` | 2560×1440 or larger, PNG/JPG | the hero frame, landscape |
| `still-9x16` | 1440×2560 or larger | the same world composed for phones |
| `loop` | 8–10 s, 1080p or 4K, MP4, no audio | a seamless or near-seamless loop: light and air move, the camera barely drifts |
| `dolly` *(optional, best)* | 5–8 s, MP4 | one slow continuous camera move (push in or a short arc) through the room. The site scrubs it with the visitor's scroll/drag, so the visitor moves through the room |

Same seed, lens and lighting across the four, so they cut together.

## How the site makes them interactive

- **Scrub through the room:** the dolly clip is tied to the visitor's
  scroll / drag / swipe (forwards and backwards), with inertia, so moving the
  hand moves the camera. The passages of text arrive along the way.
- **Light follows the hand:** a light (window sun, candle glow, stage spot)
  drawn in code over the plate follows the pointer and is answered by
  dust motes in the beam.
- **Play the guitar:** six strings are mapped onto the guitar in the frame;
  swiping across them plucks them (real Karplus–Strong synthesis, already in
  the audio engine), the strings vibrate on screen and the light pulses.
- **The room answers the music:** bass and treble levels push the light,
  haze and grain, so the world breathes with the artist's track.
- Cuts between worlds use the existing ink transition.

## The prompts

Shared suffix for every still: `cinematic still, 35mm anamorphic lens, shallow
depth of field, film grain, rich colour, volumetric light, photoreal, highly
detailed, no people, no faces, no text, no logos`.

Shared suffix for every video: `slow, steady camera, no cuts, no people, no
text, no logos, subtle natural motion only, seamless loop`.

### 1 · The pastor's son — the chapel
- **Still:** A small wooden chapel at early morning, seen from the aisle
  between plain pews; a simple wooden cross on the back wall; three candles on
  the altar; tall stained-glass windows throwing coloured light (amber, deep
  blue, rose) across the floor and pews; dust turning in the beams; warm,
  hushed, sacred.
- **Loop:** dust drifting through the coloured light beams, candle flames
  breathing, the light slowly shifting as a cloud passes outside.
- **Dolly:** a slow push down the aisle towards the cross.

### 2 · Six years old — the bedroom and the first guitar
- **Still:** A child's bedroom in the afternoon, sun through a window with thin
  curtains moving, leaves outside; a natural-wood dreadnought acoustic guitar
  (Martin-style: spruce top, dark rosewood back, tortoise pickguard, black and
  white binding, no logo) leaning against the bed; toys and drawings softly out
  of focus; golden light crossing the floor.
- **Close-up still:** the guitar's sound hole and strings filling the frame,
  rosette rings, light glinting on the strings, curtain shadows on the top.
- **Loop:** curtains breathing, leaf shadows moving across the guitar, dust in
  the sun.
- **Dolly:** a slow push from the doorway to the guitar, ending on the strings.

### 3 · Music and faith — the guitar in church light
- **Still:** The same chapel, now in the evening: the same acoustic guitar on a
  stand at the altar beside a microphone and a music stand, in one warm
  spotlight; stained glass glowing behind; the pews dark; haze in the light.
- **Loop:** haze turning in the spotlight, candle flicker, stained glass slowly
  brightening and dimming.
- **Dolly:** a slow arc around the guitar on its stand.

### 4 · The first stage
- **Still:** A small club stage from the front edge, empty: a deep-red
  Stratocaster-style electric guitar (flame-maple top in deep cherry red, the
  figure catching the light, rosewood fretboard, three cream single-coil
  pickups, chrome bridge, no logo) on a stand in a white spotlight; amplifier
  stacks with glowing valves, a drum kit in shadow, a microphone; coloured
  truss lights cutting through haze; crowd silhouettes as dark shapes only.
- **Close-up still:** the red flame-maple body, the light rolling across the
  curly figure, the strings and pickups sharp.
- **Loop:** stage lights sweeping slowly through haze, the guitar's flame
  figure shimmering as the light moves.
- **Dolly:** from the crowd's eye-line, a slow push up onto the stage to the
  guitar.

### 5 · The boy within — the bedroom at dusk
- **Still:** The same bedroom at dusk, blue hour outside, a single lamp; the
  acoustic guitar on the bed; ribbons of pigment in magenta, yellow and cyan
  (the colours of the artist's colour portrait) rising from the sound hole
  towards the window like smoke.
- **Loop:** the pigment ribbons rising and curling, the lamp glow breathing.
- **Dolly:** a slow pull back from the guitar to the window.

(6 · Somewhere by the ocean keeps its real, licensed footage.)

## Where to put the files

Send them in the chat; they are checked (frame, faces, text, logos) and placed
in `public/worlds/<world-id>/` (`pastors-son`, `six-years-old`,
`music-and-faith`, `first-stage`, `boy-within`), each recorded in
`content/manifest.ts` with its tool, date and an on-screen label.
