# Importing works from nnart.co

The collection (`src/content/collection.ts`, `public/artwork/collection/`,
`public/artwork/arizona/`) was imported on 2026-12-09 from the artist's
studio site at the artist's request.

How it was done (repeatable):

1. The site is a single-page app. Its bundle (`https://nnart.co/assets/index-*.js`)
   holds a map of image keys (`slot.01` … `slot.43`, `hero.*`, `banner.*`,
   `services.*`, `desert.*`) to `https://images.remixer.ai/account-2437644/<uuid>.<ext>`.
   Keys under `https://images.remixer.ai/ai/…` are generated mock-ups and
   backgrounds made by the site builder: never import those.
2. Download every `account-2437644` image. The files are WebP or JPEG web
   copies (the CDN ignores size parameters; most are 640 px on the long side).
   Keep the bytes as served; only the extension is corrected.
3. Remove duplicates (perceptual hash), room mock-ups (`slot.03`,
   `services.series.a`, `slot.07`), plain textures (`grunge.*`), the site copy
   of a work already in the exhibition (`slot.29` = `king.webp`) and `slot.06`
   (= `inri.webp`, held back by the Phase 01 decision until approved by name).
4. Desert landscapes (`slot.28`, `slot.32`, `slot.43`) go to `ARIZONA` (the
   opening film); everything else, in the site's order, to `COLLECTION`.
5. Write alt text from what is visible; quote lettering in the work; leave
   titles empty until the artist supplies them.

To replace a web copy with an original, overwrite the file under
`public/artwork/` with the same name and update `width`/`height` in
`collection.ts`. The fidelity clamp then lets it hang larger automatically.

Network: the session environment must allow `nnart.co` and `images.remixer.ai`.
