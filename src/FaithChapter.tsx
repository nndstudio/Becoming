/**
 * IV — I believe (the artist's handoff, 2026-12-11), the document: the
 * title, then eleven sections, each opened by its card (number, name, his
 * heading) and then his words one passage at a time. A passage that ends in
 * a citation is set as scripture. Every line is his, verbatim
 * (content/chapter-04.json); the works and the world of light are on the
 * stage (gl/scenes/Faith.tsx), and in the editorial edition each section
 * shows its work.
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { on } from './director/director'
import { CHAPTERS } from './content/story'
import { ARTWORKS, ART_BASE } from './content/story'

const BELIEVE = CHAPTERS.findIndex((c) => c.id === 'believe')
import { CHAPTER_IV, FAITH_STARTS, FAITH_STEPS, isCitation, sectionArt } from './content/faith'
import { Temple } from './Temple'
import { FaithSeal } from './FaithSeal'

interface Props {
  section: { 'data-chapter': string; className: string; inert: boolean | undefined; style: CSSProperties; id: string }
  gl: boolean
  /** the curtain has lifted (App.tsx): the Temple is drawn where it can be seen */
  arrived: boolean
  beat: number
}

const words = (t: string) => t.split(/\s+/).length

export function FaithChapter({ section, gl, arrived, beat }: Props) {
  const step = FAITH_STEPS[beat] ?? FAITH_STEPS[0]
  // The Temple draws itself each time the chapter has arrived (the card gone) on its title.
  const [arrivals, setArrivals] = useState(0)
  useEffect(() => {
    const bump = () => setArrivals((n) => n + 1)
    // Arrived with no chapter card over the frame: now; under a card: when it clears.
    const off = on('arrive', (i) => i === BELIEVE && !document.querySelector('.cc') && bump())
    const clear = (e: Event) => (e as CustomEvent<number>).detail === BELIEVE && bump()
    addEventListener('becoming:card-clear', clear)
    return () => {
      off()
      removeEventListener('becoming:card-clear', clear)
    }
  }, [])
  // (and, on a link straight into the chapter, once the curtain has lifted: the card plays under it)
  const atTitle = gl && arrived && arrivals > 0 && section.className.includes('is-on') && step.kind === 'title'
  return (
    <section {...section} aria-labelledby="ch4-title" data-scene={gl ? step.scene : undefined} data-kind={gl ? step.kind : undefined}>
      <header className={`fth-head${!gl || step.kind === 'title' ? ' is-current' : ''}`} data-movement="0">
        <div className="fth-temple-stage">
          <Temple key={atTitle ? `run${arrivals}` : 'rest'} run={atTitle} />
        </div>
        <p className="eyeline" data-wipe="">
          Chapter IV
        </p>
        <h2 id="ch4-title" data-split="">
          {CHAPTER_IV.title}
        </h2>
        <p className="fth-subtitle" data-wipe="">
          {CHAPTER_IV.subtitle}
        </p>
        <p className="fth-intro" data-split="">
          {CHAPTER_IV.intro}
        </p>
        <p className="fth-note" data-wipe="">
          Scripture in the King James Version, as he quotes it.
        </p>
      </header>
      {CHAPTER_IV.sections.map((s, k) => {
        const here = !gl || (step.scene === k + 1 && step.kind !== 'title')
        const card = FAITH_STARTS[k]
        return (
          <article key={s.id} id={s.id} className={`fth fth-${k + 1}${here ? ' is-current' : ''}`} inert={gl && !here ? true : undefined} aria-labelledby={`${s.id}-title`}>
            <header className={`fth-card${!gl || beat === card ? ' is-current' : ''}`} data-movement={card}>
              {/* The section's seal behind its number: its first scripture in the original tongue. */}
              <div className="fth-numwrap">
                <FaithSeal cite={s.paragraphs.find(isCitation) ?? ''} kind="card" />
                <p className="fth-number" data-wipe="" aria-hidden="true">
                  {s.number}
                </p>
              </div>
              <h3 id={`${s.id}-title`} className="fth-title" data-wipe="">
                <span className="sr-only">{s.number} — </span>
                {s.title}
              </h3>
              {s.heading && (
                <p className="fth-heading" data-split="">
                  {s.heading}
                </p>
              )}
            </header>
            {sectionArt(k).map((art) => (
              <figure key={art} className="art editorial-only">
                <img src={ART_BASE + ARTWORKS[art].file} alt={`Artwork by Niels Nielsen. ${ARTWORKS[art].alt}`} loading="lazy" />
              </figure>
            ))}
            {s.passages.map((ps, j) => {
              const b = card + 1 + j
              const now = !gl || beat === b
              const last = s.paragraphs[ps[ps.length - 1]]
              const cls = `fth-passage${now ? ' is-current' : ''}`
              if (isCitation(last))
                return (
                  <blockquote key={j} className={`${cls} fth-scripture`} data-movement={b} inert={gl && !now ? true : undefined}>
                    <FaithSeal cite={last} kind="scripture" />
                    {ps.slice(0, -1).map((i) => (
                      <p key={i} data-split="">
                        {s.paragraphs[i]}
                      </p>
                    ))}
                    <cite data-wipe="">{last}</cite>
                  </blockquote>
                )
              const litany = ps.every((i) => words(s.paragraphs[i]) <= 3)
              return (
                <div key={j} className={`${cls}${litany ? ' is-litany' : ''}`} data-movement={b} inert={gl && !now ? true : undefined}>
                  {ps.map((i) => {
                    const text = s.paragraphs[i]
                    return (
                      <p key={i} data-split="" className={words(text) <= 9 ? 'is-statement' : undefined}>
                        {text}
                      </p>
                    )
                  })}
                </div>
              )
            })}
          </article>
        )
      })}
    </section>
  )
}
