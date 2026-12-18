# Chipno: licence record

The reading voice of BECOMING: the artist's paragraphs (`--f-read` in `src/fonts.css`).

| | |
|---|---|
| Typeface | Chipno, by Attract Studio, designed by Muammar Kadafi. "Copyright (c) 2026 by Attract Studio. All rights reserved." (the font's own record, kept in the file) |
| Supplied | By the artist, 2026-12-17: "I'd also like to integrate this new font for paragraph font if possible". A download from Envato Elements: TTF, OTF and one variable TTF; no web files and no licence file in the zip |
| Approved | By the artist, 2026-12-18, after the mockup: "Approve the font" |
| Licence | Envato Elements, held by the artist (not by the site's builders) |
| Project | becomingnn.com |
| The file | `src/assets/fonts/chipno.woff2`, 26 KB, made from the variable TTF with fontTools: the weight axis kept at 300–700, width (100) and contrast (0) pinned at the designer's defaults, the oblique left out; Latin and punctuation only (208 characters) |
| Credited | "Chipno by Attract Studio" with the typefaces in the closing credits (`Credits.tsx`) |

## The licence's terms for fonts

As Envato's help centre words it (quoted from search results; the help centre cannot be opened from the
build environment): "You can incorporate a web-enabled Font as part of an End Product, but your End Product
must not encourage or facilitate users to extract the Font or create new text using it."

- [Envato Elements License Terms](https://help.elements.envato.com/hc/en-us/articles/360000628966-License-Terms)
- [Full License Wording](https://help.elements.envato.com/hc/en-us/articles/360000629206-Full-License-Wording)

## How the site keeps to them

- His written paragraphs only: never a form field, a text input or anything a visitor types.
- Never in the images visitors make (the keepsake, the journey poster, the watercolour): their text is
  drawn on a canvas in the site's other typefaces (Space Grotesk, Bodoni Moda, Anton).
- Served as the site's other fonts are: a subset WOFF2 under a hashed name, loaded by `@font-face`; no
  download link, nothing offered to extract it.

## Before it goes live

- **To confirm:** that Chipno counts as a "web-enabled" font under the licence, since its zip holds desktop
  files only. Its Elements item page or Envato support can say (raised with the artist, 2026-12-17 and 18).
- **The artist:** register the licence to becomingnn.com on Envato Elements and keep the certificate. The
  certificate is his record and is not kept in this repository.
