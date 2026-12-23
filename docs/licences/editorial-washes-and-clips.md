# The editorial edition's washes, ink and clips

Supplied by Niels Nielsen for the editorial edition's redesign (19 December 2026), under his own licence (the artist,
18 December 2026: "everything is under my license don't need to ask"). Recorded here; he was not asked to confirm it.

| What he sent | Kept as | Used for |
| --- | --- | --- |
| Watercolour blotches and ink washes | `docs/qa/ed-washes/wash-1.jpg` to `wash-5.jpg` | the edges of every treated work (`docs/qa/ed-treat.py`): a work shows only where his pigment lies |
| Dark ink textures | `docs/qa/ed-washes/dark-4.jpg` | the night at the end of a story (its tooth and tone), through the approved boards' rise (`docs/qa/ed-washes/board/rise-low-d.png`, `rise-low-p.png`, from the boards made from his washes) |
| Clips of blots blooming from one drop (1 to 4, 6 to 8) | `docs/qa/ed-clips/clip-<n>.png`, `clips.json` (maps only; the clips are not in the repository) | when each point of a work arrives as it blooms (`docs/qa/ed-clips.py`, `src/ed/bloom.ts`) |
| Six scans of antique papers and linens (23 December 2026) | `archive/papers/antique-paper-1.jpg` to `-6.jpg` | number 4 is the edition's ground (`docs/qa/ed-paper.py`, `public/ed/paper-4-*.webp`, `rise-paper-4-*.webp`); the others are kept, not used |

Except for the paper, none of them is shown on its own: they shape and colour his own works and the night. What the site shows is in
`public/ed/` (made by `docs/qa/ed-treat.py`).

Credit, for the edition's credits when they are built: "Watercolour washes, ink and clips supplied by Niels Nielsen."
(who supplied them, as the story's photographs are credited).

Fonts: Imbue and Cormorant Garamond are under the SIL Open Font License (`public/fonts/OFL-imbue.txt`,
`public/fonts/OFL-cormorant-garamond.txt`), as the site's other OFL fonts.
