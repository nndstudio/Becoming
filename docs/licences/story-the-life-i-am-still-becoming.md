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
| Bell Rock, Sedona, Arizona (an aerial film, 3840 × 2160, 13.4 s) | The title and his opening; The career behind the person; The things I don't always talk about; Making a place for meditation and prayer; Becoming NN (all but its last line) | Sent by the artist, 2026-12-18 ("these clips are for becomingnn.com for the new story I just added"). File name `aerial-drone-view-of-red-bell-rock-in-sedona-arizo-2026-10-03-04-50-54-utc.mp4` | "Footage of Sedona, Arizona, licensed through Envato Elements.", at the frame's lower right while a film is on screen |
| Red rock country, Sedona, Arizona (an aerial film, 3840 × 2160, 11.1 s) | My relationship with beauty; Arizona, beyond my window; Thinking about the future | Sent by the artist, 2026-12-18. File name `red-rock-formations-of-sedona-arizona-landscape-2026-10-03-04-52-29-utc.mp4` | The same line |
| Sedona, Arizona, at golden hour (a panorama, 2000 × 674) | His last line and signature; the chapter's share picture (`share.jpg`) | Sent by the artist, 2026-12-18, with the films | "Photograph supplied by Niels Nielsen.", in the footage line's place |

The closing credits (`src/Credits.tsx`) list them too: the films under Footage (`SCENES.life.video.credit`
in `content/manifest.ts`), the panorama under Photograph.

**The editorial edition** shows the same pictures as stills, one frame of a film per section (`still` in
`FRAMES`: Bell Rock at 0.5, 4, 8 and 12.5 s; the red rock film at 0.5, 4 and 10.5 s, in the films as he
sent them), held behind the words as the reader scrolls, with both credit lines beneath the chapter.

## How they were made ready

`docs/qa/story-media.py`:

- Each film: a seamless loop (its last 1.2 s dissolving into its start), silent, H.264 High at 1080p
  (CRF 24, 3 to 4 Mb/s; 4.7 and 5.0 MB) and 720p (CRF 25; 2.1 and 2.3 MB), `faststart`; its poster is
  the loop's first frame (WebP, 1920 wide), shown until the film plays and, with reduced motion, instead
  of it. The stage plays the 720p file unless the frame needs more than 900 pixels, and never the 1080p
  one when the visitor saves data. Only the film on screen plays; both pause when the chapter or the
  tab is left.
- The panorama: WebP at 800, 1200, 1600 and 2000 wide.
- The stills: WebP at 960 and 1920 wide (`--still`).
- The share picture (`share.jpg`, 1200 × 630, for the chapter's address and the site's Article) is
  drawn by `docs/qa/story-share.cjs` from the panorama, his mark, "Chapter VI" and the title in the
  site's own fonts.

Nothing in them is generated. They are never presented as anything but what they are: the films are
credited as licensed footage, not as the artist's own filming.

## Before the chapter goes live

- **The films (to confirm with the artist):** their file names follow Envato Elements' download pattern,
  so they are taken to be from his Envato Elements subscription. That is an inference: he confirms it,
  registers both items to becomingnn.com on Envato Elements and keeps the licence certificates (his
  records; not kept here). Envato Elements' terms:
  [License Terms](https://help.elements.envato.com/hc/en-us/articles/360000628966-License-Terms),
  [Full License Wording](https://help.elements.envato.com/hc/en-us/articles/360000629206-Full-License-Wording).
- **The panorama (to confirm with the artist):** who took it, and whether he may publish it (his own
  photograph, or under which licence); and its full-size original, since the copy received is 2000 ×
  674. If it is not his own photograph, its credit changes from "Photograph supplied by Niels Nielsen"
  to what the licence asks.
- **Four photographs to come:** a creative workspace (The career behind the person), intimate editorial
  photography of self-expression and personal care (My relationship with beauty), a quiet, reflective
  environment (The things I don't always talk about), and a peaceful space with natural light (Making a
  place for meditation and prayer). Until they come those sections stand over the films (the artist's
  decision, 2026-12-18, approving the chapter's design); when one comes it replaces its section's frame,
  full screen like the films, at his word. His own photographs first; any stock only with his approval,
  a licence record here and an on-screen credit. No photograph shows him unless he supplies or approves
  it. No generated imagery.
- **The close:** his brief asks for a tranquil Arizona sunset. Until one is supplied the close is his
  panorama of Sedona at golden hour.
