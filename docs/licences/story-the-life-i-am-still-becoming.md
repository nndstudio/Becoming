# Chapter VI — The Life I Am Still Becoming: pictures and films

The chapter's media (`public/stories/the-life-i-am-still-becoming/`), what each is, where it came from,
where it stands in the chapter, how it is credited on screen, and what the artist confirms before the
chapter goes live. The chapter is `src/content/chapter-06.ts` (text, passages, frames),
`src/LifeChapter.tsx` (the words) and `src/gl/scenes/Life.tsx` (the pictures behind them); its text is
the artist's, carried verbatim (`src/content/stories/the-life-i-am-still-becoming.json`; his brief in
`docs/stories/the-life-i-am-still-becoming-brief.md`).

Every picture fills the frame behind his words, shaded where they stand, never set in a box beside them
(the artist, 2026-12-18: "using square images is not acceptable on our sites unless I say so").

| Picture | Where in the chapter (`FRAMES` in chapter-06.ts) | From | Credit on screen |
|---|---|---|---|
| Bell Rock, Sedona, Arizona (an aerial film, 3840 × 2160, 13.4 s) | The title and his opening; Becoming NN (all but its last line) | Sent by the artist, 2026-12-18 ("these clips are for becomingnn.com for the new story I just added"). File name `aerial-drone-view-of-red-bell-rock-in-sedona-arizo-2026-10-03-04-50-54-utc.mp4` | "Footage of Sedona, Arizona, licensed through Envato Elements.", at the frame's lower right while a film is on screen |
| Red rock country, Sedona, Arizona (an aerial film, 3840 × 2160, 11.1 s) | Arizona, beyond my window; Thinking about the future | Sent by the artist, 2026-12-18. File name `red-rock-formations-of-sedona-arizona-landscape-2026-10-03-04-52-29-utc.mp4` | The same line |
| Sedona, Arizona, at golden hour (a panorama, 2000 × 674) | His last line and signature; the chapter's share picture (`share.jpg`) | Sent by the artist, 2026-12-18, with the films | "Photograph supplied by Niels Nielsen.", in the footage line's place |
| A creative studio at night, lit in blue (a photograph, 2000 × 1125) | The career behind the person | Sent by the artist, 2026-12-18, with a picture of a room of dashboards (not used). Its TV switched off (below) | "Photograph supplied by Niels Nielsen." |
| A white boxer dog (a photograph, 1500 × 2000) | My relationship with beauty | Sent by the artist, 2026-12-18: "here's beauty's photo" | The same photograph line |
| Woven lamps glowing at night (a film, 1920 × 1080, 25 fps, 20.0 s) | The things I don't always talk about, playing (the artist, 2026-12-18: "background is a video not an image") | Sent by the artist, 2026-12-18: `Lights.mov` in `glowing-woven-lamps-in-the-night-2025-12-17-05-40-36-utc.zip` | "Footage licensed through Envato Elements.", at the frame's lower right while it shows |
| A Bible open at the Psalms on a stone table, under a lamp (a photograph, 2000 × 1500) | Making a place for meditation and prayer | Sent by the artist, 2026-12-18, with a picture of a room by a window (not used) | The same photograph line |

His four pictures replaced the Sedona films in their four sections, framed as in the mockup he approved
(2026-12-18: "now I see it. Yes I approve"); he approved the build the same day ("Approve pictures
build"). In the exhibition on a wide screen the boxer and the Bible
stand at the right, as tall as the frame, their left edges dissolving into the dark under the words (in
the editorial edition, the boxer); otherwise each picture covers the frame.

The closing credits (`src/Credits.tsx`) list them too: the three films under Footage
(`SCENES.life.video.credit` in `content/manifest.ts`), the panorama and the three photographs under
Photographs.

**The editorial edition** shows the same pictures, held behind the words as the reader scrolls: the
Sedona films as stills, one frame per section (`still` in `FRAMES`: Bell Rock at 0.5 s; the red rock film
at 0.5 and 10.5 s, in the films as he sent them), the photographs as they are, and the lamps film playing,
silent and looping, only while its spread is on screen (with reduced motion, its first frame, the one
approved). Both credit lines stand beneath the chapter (`LIFE_CREDIT_LINES`).

## How they were made ready

`docs/qa/story-media.py`:

- Each film: a seamless loop (its last 1.2 s dissolving into its start), silent, H.264 High at 1080p
  (CRF 24, 3 to 4 Mb/s; 4.7 and 5.0 MB) and 720p (CRF 25; 2.1 and 2.3 MB), `faststart`; its poster is
  the loop's first frame (WebP, 1920 wide), shown until the film plays and, with reduced motion, instead
  of it. The stage plays the 720p file unless the frame needs more than 900 pixels, and never the 1080p
  one when the visitor saves data. Only the film on screen plays; both pause when the chapter or the
  tab is left.
- The lamps film (`--clip woven-lamps=Lights.mov@10`): a seamless loop that begins at 10 s of the film as
  he sent it (the frame approved in the mockup) and runs on round its start, its last 1.2 s dissolving
  into that frame (18.8 s), silent, at its own 25 fps, H.264 High at 1080p (3.5 MB) and 720p (1.6 MB);
  its poster is that frame. The stage and the editorial edition play it as they play the others.
- The panorama: WebP at 800, 1200, 1600 and 2000 wide.
- The three photographs (`--photo`): WebP at 40, 60, 80 and 100 % of their width (the studio and the Bible
  800 to 2000 wide, the boxer 600 to 1500), in sRGB.
- **The studio's TV:** in the photograph the TV at the room's right edge showed a news broadcast (a
  presenter at a desk under a NEWS banner). `docs/qa/story-screen-off.py` switches it off: only the
  screen (x 1734 to 2000, y 415 to 773 of the 2000 × 1125 file) becomes dark glass, with a faint
  diagonal sheen and the photograph's own grain; the blue light on the wall around it is unchanged
  (shown before and after in the mockup he approved). Nothing else in any picture is changed.
- The stills: WebP at 960 and 1920 wide (`--still`).
- The share picture (`share.jpg`, 1200 × 630, for the chapter's address and the site's Article) is
  drawn by `docs/qa/story-share.cjs` from the panorama, his mark, "Chapter VI" and the title in the
  site's own fonts.

Nothing in them is generated, and no picture shows the artist. They are never presented as anything but
what they are: the films are credited as licensed footage, not as the artist's own filming.

## Confirmed

The artist, 2026-12-18: "everything is under my license don't need to ask". The three films are used
under his Envato Elements licence for becomingnn.com, and the panorama and the three photographs under
his licence, as he sent them; the certificates are his records and are not kept here. Envato Elements' terms:
[License Terms](https://help.elements.envato.com/hc/en-us/articles/360000628966-License-Terms),
[Full License Wording](https://help.elements.envato.com/hc/en-us/articles/360000629206-Full-License-Wording).
The photographs' credit, "Photograph supplied by Niels Nielsen." (in the editorial edition and the
credits, "Photographs supplied by Niels Nielsen."), says who supplied them, not who took them.

## Still to come

- **The panorama's full-size original:** the copy received is 2000 × 674, soft on large screens.
- **The photographs' full-size originals,** if he has them: the copies received are 2000 × 1125,
  1500 × 2000 and 2000 × 1500, enough for most screens, a little soft on the largest.
- **Any further picture** replaces its section's frame at his word, full screen like these. His own
  photographs first; any stock only with his approval, a licence record here and an on-screen credit.
  No photograph shows him unless he supplies or approves it. No generated imagery.
- **The close:** his brief asks for a tranquil Arizona sunset. Until one is supplied the close is his
  panorama of Sedona at golden hour.
