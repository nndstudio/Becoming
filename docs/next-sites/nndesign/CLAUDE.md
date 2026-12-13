# nndesign.co — working notes

## The site

His professional UX/UI design practice: 15 years designing for automotive and apparel brands,
enterprise platforms and federal agencies. Current description (the site's own words): "Niels
Nielsen, an El Mirage, Arizona UX/UI designer with 15 years of experience designing for global
automotive and apparel brands, enterprise platforms, and federal agencies." BECOMING's Chapter
III (Beyond the Interface) links to its case studies; keep those addresses working
(`/project/lexus`, `/project/mazda`, `/project/bhive`, `/project/cdc`, `/project/alpha-omega`,
`/project/aps`, `/work`), or redirect them.

Created 2026-12-13 at the artist's request ("let's prepare to also re design nnart.co and
nndesign.co"), after BECOMING (becomingnn.com, repository `nndstudio/Becoming`), which sets the
standard: award-level craft, his own work, his words.

The current site is built on the Remixer website builder; its pages and images are served from
`images.remixer.ai` and `images.int.dreamhosters.ai`. Inventory: `docs/INVENTORY.md`.

## Standing rules (carried over from BECOMING)

- **His own work only.** Use the artist's own files and uploads. Never use the site builder's
  generated mock-ups (`images.remixer.ai/ai/…`) and never present them as his work. No stock
  imagery without his approval and a licence record.
- **Never invent** titles, dates, clients, places, quotes or biography. Copy he has written is
  carried verbatim; anything new is drafted for his approval.
- **One change at a time**: build, verify (screenshots at phone and desktop sizes), commit and
  push, show him, and wait for his approval before the next. One upload zip at the end of each
  phase, holding only the files that changed since what is live.
- **Credits**: music is credited to Niels Nielsen ("Kazukii", his release name, only where he
  says); guest artists to their own names. No "built with Claude / ChatGPT" credit, and no AI
  service named on the site.
- **Hosting**: DreamHost; he uploads zips by hand. Credentials live only in GitHub secrets or
  with him: never in the repo or chat.
- **Code**: no new runtime dependencies without discussion; no semicolons, single quotes; never
  merge to `main` without his sign-off; work on phase branches.
- **Accessible and searchable by default**: alt text that describes (never an invented title),
  real headings, reduced-motion answers, WCAG AA, and the SEO lessons of BECOMING
  (`Becoming/docs/SEO-AUDIT-2026-12-13.md`): one address per page, words in the HTML, media loaded
  only when needed.
- **Design family**: his sites share a language with BECOMING (his mark, the gold-on-black
  sacred-geometry styling he loves, Archivo Black / Anton / Bodoni Moda / Space Grotesk). Each
  site keeps its own identity; nothing is copied without his word.

## Open questions for the artist

- His own screens: only his uploads (in BECOMING: Lexus Performance Racing, APS Energy
  Estimator). The builder's generated images (Mazda, Bhive, the Lexus hero) are not his work.
- Never show employer or government internal screens, staff names or internal systems (CDC
  dashboards were left out of BECOMING for this reason).
- Confirm with him which projects are real client work: some (Halcyon House, Meridian Atlas,
  Pixel Rebel, Stemmatch, Jbrick, 1WorldSync) need checking before they are carried over.
- The résumé page: confirm what stays public.
- He wants the NNdesign glitch (cyan #00e5ff and pink #ff2e97 ghosts) kept as part of the brand.
- His direction for the new design: references, what he loves and dislikes in the current site,
  what must be added.
