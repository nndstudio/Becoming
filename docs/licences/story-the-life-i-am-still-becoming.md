# The Life I Am Still Becoming: pictures and films

The story's media (`public/stories/the-life-i-am-still-becoming/`), what each is, where it came from, how
it is credited on the page, and what the artist confirms before the story goes live. The page itself is
in `src/content/stories.ts` (`THE_LIFE`); its text is the artist's, carried verbatim
(`src/content/stories/the-life-i-am-still-becoming.json`; his brief in
`docs/stories/the-life-i-am-still-becoming-brief.md`).

| Picture | Where on the page | From | Credit on the page |
|---|---|---|---|
| Bell Rock, Sedona, Arizona (an aerial film, 3840 × 2160, 13.4 s) | The opening: behind the title, edge to edge (the artist, 2026-12-18: "don't forget to use the video I sent as well as nice background"; the built opening approved the same day) | Sent by the artist, 2026-12-18. File name `aerial-drone-view-of-red-bell-rock-in-sedona-arizo-2026-10-03-04-50-54-utc.mp4` | "Footage licensed through Envato Elements", with its caption at the opening's foot |
| Red rock country, Sedona, Arizona (a film, 3840 × 2160, 11.1 s) | Arizona, beyond my window: the heading over it | Sent by the artist, 2026-12-18. File name `red-rock-formations-of-sedona-arizona-landscape-2026-10-03-04-52-29-utc.mp4` | "Footage licensed through Envato Elements" |
| Sedona, Arizona, at golden hour (a panorama, 2000 × 674) | The close; the card in the Menu and on the stories page; the share picture; the picture search engines are given (`cover`) | Sent by the artist, 2026-12-18, with the story ("these clips are for becomingnn.com for the new story I just added") | "Photograph supplied by Niels Nielsen" |

The end of the page lists the same credits ("Photographs and footage").

## How they were made ready

`docs/qa/story-media.py` (reproduces every still byte for byte from the artist's file):

- The panorama: AVIF and WebP at 800, 1200, 1600 and 2000 wide, and a JPEG at 2000 for links and older
  browsers; the card is a 3:2 cut of it at x 520 (480 and 960 wide).
- Each film: a seamless loop (its last 1.2 s dissolving into its start), silent, H.264 High at 1080p
  (CRF 24, 3 to 4 Mb/s; 4.7 and 5.0 MB) and 720p (CRF 25; 2.1 and 2.3 MB), `faststart`; its poster is the loop's first frame (AVIF,
  WebP, JPEG). The page plays the 720p file unless the frame needs more than 900 pixels, and never the
  1080p one when the visitor saves data.
- The share picture (`share.jpg`, 1200 × 630) is drawn by `docs/qa/story-share.cjs` from the panorama,
  his mark and the title in the site's own fonts.

Nothing in them is generated. They are never presented as anything but what they are: the films are
credited as licensed footage, not as the artist's own filming.

## Before the story goes live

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
- **Four photographs to come** (shown as "Photograph to come" placeholders until supplied, and the
  build for becomingnn.com refuses to run while any remain): a creative workspace (The career behind
  the person), intimate editorial photography of self-expression and personal care (My relationship
  with beauty), a quiet, reflective environment (The things I don't always talk about), and a peaceful
  space with natural light (Making a place for meditation and prayer). His own photographs first; any
  stock only with his approval, a licence record here and an on-screen credit. No photograph shows him
  unless he supplies or approves it. No generated imagery.
- **The close:** his brief asks for a tranquil Arizona sunset. Until one is supplied the close is his
  panorama of Sedona at golden hour.
