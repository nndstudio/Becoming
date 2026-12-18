/**
 * VI — The Life I Am Still Becoming (the artist's story, 2026-12-18; built from his approved mockups), the
 * document: the title, then his untitled opening and seven sections, each opened by its card (his number
 * drawn in light, his heading) and then his words one passage at a time, as The Breaking and I believe are
 * told. Every line is his, verbatim (content/stories/the-life-i-am-still-becoming.json, in passages by
 * content/chapter-06.ts). His Sedona films and panorama are the room behind the words (gl/scenes/Life.tsx);
 * in the editorial edition each section stands on a still of its film, full screen. Never boxed.
 */
import { Fragment, type CSSProperties } from 'react'
import { CHAPTER_VI, FOOTAGE_CREDIT, FRAMES, LIFE_DIR, LIFE_STARTS, LIFE_STEPS, MEDIA, PANORAMA_CREDIT, frameOfStep, isAlone, isStatement, sectionFrames, type LifeFrameKey } from './content/chapter-06'
import { typeset } from './content/typeset'

interface Props {
  section: { 'data-chapter': string; className: string; inert: boolean | undefined; style: CSSProperties; id: string }
  gl: boolean
  beat: number
}

const BASE = import.meta.env.BASE_URL + LIFE_DIR

/** The author's line breaks, kept, and his straight apostrophes set as true ones (typeset). */
const Lines = ({ text }: { text: string }) => (
  <>
    {typeset(text)
      .split('\n')
      .map((l, j) => (
        <Fragment key={j}>
          {j > 0 && <br />}
          {l}
        </Fragment>
      ))}
  </>
)

/** A frame's still for the editorial edition: a frame of its film (960 and 1920 wide) or his panorama. */
function Still({ frame, from, eager }: { frame: LifeFrameKey; from?: number; eager?: boolean }) {
  const f = FRAMES[frame]
  const m = MEDIA[f.media]
  const pano = m.kind === 'still'
  const srcSet = pano ? [800, 1200, 1600, 2000].map((w) => `${BASE}${f.still}-${w}.webp ${w}w`).join(', ') : `${BASE}${f.still}-960.webp 960w, ${BASE}${f.still}-1920.webp 1920w`
  return (
    <figure className="art editorial-only lif-still" data-ed-from={from}>
      <img
        src={`${BASE}${f.still}-${pano ? 2000 : 1920}.webp`}
        srcSet={srcSet}
        sizes="100vw"
        width={pano ? 2000 : 1920}
        height={pano ? 674 : 1080}
        alt={m.alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        style={{ objectPosition: `${f.x * 100}% ${f.y * 100}%` }}
      />
    </figure>
  )
}

export function LifeChapter({ section, gl, beat }: Props) {
  const step = LIFE_STEPS[beat] ?? LIFE_STEPS[0]
  const shown = frameOfStep(step)
  const words = CHAPTER_VI.title.split(' ')
  const last = CHAPTER_VI.sections.length - 1
  return (
    <section {...section} aria-labelledby="ch6-title" data-scene={gl ? CHAPTER_VI.sections[step.scene].id : undefined} data-kind={gl ? step.kind : undefined}>
      <header className={`ch5-head lif-head${!gl || step.kind === 'title' ? ' is-current' : ''}`} data-movement="0">
        {/* The editorial edition opens on Bell Rock, full screen behind the title (the approved mockup). */}
        {!gl && (
          <div className="lif-cover" aria-hidden="true">
            <img src={`${BASE}bell-rock-still-a-1920.webp`} srcSet={`${BASE}bell-rock-still-a-960.webp 960w, ${BASE}bell-rock-still-a-1920.webp 1920w`} sizes="100vw" alt="" width={1920} height={1080} decoding="async" />
          </div>
        )}
        <p className="eyeline" data-wipe="">
          Chapter {CHAPTER_VI.roman}
        </p>
        {/* Two lines on wide screens; on tall ones the words wrap as they fit (THE LIFE I / AM STILL /
            BECOMING), as in the mockups. Lines set by CSS, not a <br>: SplitText keeps a <br> as a break. */}
        <h2 id="ch6-title" data-split="">
          <span className="lif-l">{words.slice(0, 4).join(' ')}</span> <span className="lif-l">{words.slice(4).join(' ')}</span>
        </h2>
        <p className="ch5-subtitle" data-wipe="">
          {CHAPTER_VI.subtitle}
        </p>
        <p className="ch5-note" data-wipe="">
          {CHAPTER_VI.byline}
        </p>
      </header>
      {CHAPTER_VI.sections.map((s, k) => {
        const here = !gl || (step.scene === k && step.kind !== 'title')
        const start = LIFE_STARTS[k]
        return (
          // His opening has no heading: in the editorial edition its words come with its first line, so its picture
          // steps back as it comes in (data-ed-untitled, editorial.ts), not once a title has passed.
          <article key={s.id} id={s.id} className={`brk lif${here ? ' is-current' : ''}`} inert={gl && !here ? true : undefined} aria-labelledby={s.heading ? `${s.id}-title` : undefined} data-ed-untitled={s.heading ? undefined : ''}>
            {s.heading && (
              <header className={`brk-card lif-card${!gl || beat === start ? ' is-current' : ''}`} data-movement={start} data-ed-label={s.roman}>
                <div className="fth-numwrap">
                  <p className="fth-number" aria-hidden="true">
                    {s.number}
                  </p>
                </div>
                <h3 id={`${s.id}-title`} className="fth-heading" data-split="">
                  {typeset(s.heading)}
                </h3>
              </header>
            )}
            {!gl && sectionFrames(k).map((f, j) => <Still key={f} frame={f} from={j ? s.passages.length - 1 : undefined} />)}
            {s.passages.map((ps, j) => {
              const b = start + 1 + j
              const now = !gl || beat === b
              const end = k === last && j === s.passages.length - 1
              return (
                <div key={j} className={`brk-passage${now ? ' is-current' : ''}${isAlone(s, ps) ? ' is-alone' : ''}${end ? ' lif-close' : ''}`} data-movement={b} inert={gl && !now ? true : undefined}>
                  {ps.map((i) => {
                    const text = s.paragraphs[i]
                    return (
                      <p key={i} data-split="" className={isStatement(text) ? 'is-statement' : undefined}>
                        <Lines text={text} />
                      </p>
                    )
                  })}
                  {/* His signature closes the story; the narrator does not read it. */}
                  {end && (
                    <p className="lif-sign" data-wipe="" data-unspoken="">
                      {CHAPTER_VI.signoff}
                    </p>
                  )}
                </div>
              )
            })}
          </article>
        )
      })}
      {/* What the pictures are: stock footage, licensed; the close is his photograph. */}
      <p className={`lif-credit${!gl || shown !== 'close' ? ' is-current' : ''}`}>{FOOTAGE_CREDIT}</p>
      <p className={`lif-credit${!gl || shown === 'close' ? ' is-current' : ''}`}>{PANORAMA_CREDIT}</p>
    </section>
  )
}
