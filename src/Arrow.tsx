/**
 * The fine arrow to another place (NN Design, a case study, an organisation's site, the whole work): a drawing in the
 * words' own ink, its foot on the baseline and its head at the capitals' height, as ↗ stood in the type.
 *
 * Never the character ↗ (U+2197): an iPhone draws it as a blue emoji button (the artist, on his iPhone, 2026-12-20:
 * "please remove all blue button arrows that lead people to my nnart.co website and replace with my logo"; the mockup's
 * A chosen, 2026-12-22). A link to nnart.co has his logo instead (StudioLogo.tsx).
 */
export function Arrow() {
  return (
    <svg className="fine-arrow" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      <path d="M1.1 8.9 8.7 1.3M3 1.3h5.7V7" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="square" />
    </svg>
  )
}
