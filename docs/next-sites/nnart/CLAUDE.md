# nnart.co — working notes

## The site

His art studio: the home of his artwork catalogue (BECOMING draws its works from it),
illustration, poster design, prints and originals for sale, commissions, a studio journal and
his music. Current description (the site's own words): "Niels Art Studio is a multidisciplinary
creative studio in Phoenix, Arizona for art, illustration, poster design, graphic and UI/UX
design, and music." Its logo is his signature, "Niels Nielsen / Perfect Pixel Design".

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

- Shop: the current site sells through Stripe (files.stripe.com). Decide with him how the new
  shop takes payment (Stripe Payment Links or Checkout); never collect card details ourselves.
- Commissions and contact forms: where do enquiries go?
- Work pages are named by UUID; give each work a readable address from its alt text (never an
  invented title) unless he names it.
- Many work titles look like placeholders ("Plate 05", "Plate 14"): confirm titles with him.
- The crawl stopped at 25 pages; list every work before migrating.
- His direction for the new design: references, what he loves and dislikes in the current site,
  what must be added.
