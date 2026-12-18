# A long read on BECOMING: the choices behind the story page

Notes for `stories/` (the first story: The Life I Am Still Becoming, 2026-12-18). What was decided, the
measure behind each decision, and the sources. The page: `src/stories/render.ts`, `story.css`, `story.ts`.

## Reading

- **The measure.** About 66 characters a line on wide screens (measured: Chipno 21 px, a 693 px column),
  38 on a 390 px phone, 29 at 320 px. Print convention puts body text at 45–75 characters with 66 as the
  ideal ([Wikipedia, Line length](https://www.wikipedia.com/wiki/Line_length)); Baymard's testing on
  screens puts the optimum at 50–75 ([Baymard Institute](https://baymard.com/blog/line-length-readability));
  WCAG 1.4.8 (AAA) asks for no more than 80 ([Oregon State, line width for accessibility](https://blogs.oregonstate.edu/calverta/line-width-in-digital-typography-for-accessibility-and-comprehension/)).
  The column is `min(33em, 100% - 2 × gutter)`, so the measure follows the type, not the screen.
- **The voices.** His paragraphs in Chipno (the site's reading voice since 2026-12-18), leading 1.7; his
  short lines that stand alone ("Just where I am.") in Bodoni Moda italic, as the exhibition sets its
  statements; headings in Bodoni Moda; labels in Space Grotesk. No new typeface.
- **His words, whole.** Every paragraph and heading verbatim, in his order; the only change is typographic
  (a straight apostrophe inside a word shown as ’, `content/typeset.ts`, as on the rest of the site).
- **Contrast** (measured on the page's ground #110d0a): ink #efe4d2 15.6:1, captions #ab9c86 7.2:1, gold
  #cdb98a 10.0:1. Words over a picture stand on a shade, or above the picture's fade.

## Pictures and films

- **Formats.** Stills as AVIF, then WebP, then a JPEG (`<picture>`), at the widths the layout asks for;
  the opening picture loads at once (`fetchpriority="high"`), every other one lazily.
- **Films.** Silent loops, H.264 in MP4, `muted playsinline`. iOS lets a video play without a tap only
  when it is muted, and `playsinline` keeps it in the page instead of full screen
  ([WebKit, New video policies for iOS](https://webkit.org/blog/6784/);
  [Google IMA, Manage autoplay](https://developers.google.com/interactive-media-ads/docs/sdks/html5/client-side/autoplay));
  WebKit engineers name `playsinline` and `muted` as what `play()` needs
  ([WebKit bug 190831](https://bugs.webkit.org/show_bug.cgi?id=190831)), and older iOS versions played
  only videos in the viewport ([WebKit bug 175748](https://bugs.webkit.org/show_bug.cgi?id=175748)),
  so the page starts each film itself when a quarter of it is in view and pauses it when it leaves.
- **Pause, Stop, Hide.** A film that starts by itself, runs over five seconds and sits beside other
  content needs a way to pause it (WCAG 2.2.2, Level A,
  [Understanding SC 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)). Each film has
  its own Pause / Play button (44 px, named "Pause the film: Bell Rock, Sedona, Arizona"); a film the
  visitor paused stays paused. With reduced motion nothing starts by itself: the poster stands, with Play.
- **The right file.** 720p unless the frame needs more than 900 device pixels; never 1080p when the
  visitor saves data. The poster is the loop's first frame, so nothing jumps when it starts.

## Motion

- Restraint, as the brief asks ("subtle fade-in animations … avoid excessive animations"): each part
  rises 18 px and fades in once, as it is reached; the opening's picture moves at a sixth of the scroll
  (parallax); the bar tucks away while reading down and returns on the way up, carrying the section's
  name as a book's running head on a solid band; a gold hairline measures the reading.
- Reduced motion: everything in place and still. Without JavaScript the page reads whole (it is
  rendered at build time; motion is only added).

## Structure and search

- One `h1` (the title), one `h2` per section of his; a skip link; landmarks (`header`, `main`, `footer`).
- The page is static HTML from the build (no client rendering): title, description, canonical, Open
  Graph (article), Twitter card, and JSON-LD `BlogPosting` (author, word count, reading time) tied to the
  site's `#niels` and `#website`; the sitemap lists the page with its pictures. `datePublished` is set
  when he approves the story for publishing.
- The build for becomingnn.com refuses to run while a "Photograph to come" placeholder remains.
