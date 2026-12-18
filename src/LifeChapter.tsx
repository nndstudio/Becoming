/**
 * VI — The Life I Am Still Becoming (the artist's story, 2026-12-18; built from his approved mockups), the
 * document: the title, then his untitled opening and seven sections, each opened by its card (his number
 * drawn in light, his heading) and then his words one passage at a time, as The Breaking and I believe are
 * told. Every line is his, verbatim (content/stories/the-life-i-am-still-becoming.json, in passages by
 * content/chapter-06.ts). His Sedona films and panorama, and the four pictures he sent for his sections, are the room
 * behind the words (gl/scenes/Life.tsx); in the editorial edition each section stands on its picture, full screen (a
 * still of its film, his photograph, or the lamps' film playing). Never boxed.
 */
import { Fragment, type CSSProperties } from 'react'
import { CHAPTER_VI, LIFE_CREDIT_LINES, LIFE_DIR, LIFE_STARTS, LIFE_STEPS, MEDIA, frameOfStep, isAlone, isStatement, lifeFrame, sectionFrames, type LifeFocus, type LifeFrameKey } from './content/chapter-06'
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

/** The lines shown with the pictures on the stage, each once, in the order the pictures come. */
const CREDITS = [...new Set(Object.values(MEDIA).map((m) => m.credit))]

const pos = (p: LifeFocus) => `${+(p.x * 100).toFixed(2)}% ${+(p.y * 100).toFixed(2)}%`

/**
 * A frame's picture for the editorial edition, full screen behind its section's words (editorial.ts holds it): a still
 * of its film, his photograph, or the lamps' film itself, which plays while its spread is on screen (silent, looping;
 * its poster, the approved frame, with reduced motion). Where it stands is the approved mockups' (CSS: --pos on wide
 * screens, --pos-t on tall ones; side by side for the white boxer on a wide screen; a dusk under the card).
 */
function Still({ frame, from, eager }: { frame: LifeFrameKey; from?: number; eager?: boolean }) {
  const f = lifeFrame(frame)
  const m = MEDIA[f.media]
  const wide = f.ed?.wide ?? f
  const tall = f.ed?.tall ?? f.tall ?? wide
  const style = {
    '--pos': pos(wide),
    '--pos-t': pos(tall),
    '--ar': (m.w / m.h).toFixed(4),
    ...(f.side ? { '--fade': String(f.side.fade) } : {}),
    ...(f.ed?.dusk ? { '--dusk': String(f.ed.dusk) } : {}),
    ...(f.ed?.duskTall ?? f.ed?.dusk ? { '--dusk-t': String(f.ed?.duskTall ?? f.ed?.dusk) } : {}),
  } as CSSProperties
  const side = f.ed?.side ? '' : undefined
  const dusk = f.ed?.dusk || f.ed?.duskTall ? '' : undefined
  // The lamps: the film itself (editorial.ts loads it once its spread is on screen, 720p or 1080p as the stage does).
  if (m.kind === 'film' && f.still.endsWith('-poster')) {
    return (
      <figure className="art editorial-only lif-still" data-ed-from={from} data-side={side} data-dusk={dusk} style={style}>
        <video
          poster={`${BASE}${f.still}-1920.webp`}
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          aria-label={m.alt}
          data-hd={`${BASE}${m.stem}-1080.mp4`}
          data-sd={`${BASE}${m.stem}-720.mp4`}
          width={m.w}
          height={m.h}
        />
      </figure>
    )
  }
  const widths = m.kind === 'still' && m.widths ? m.widths : [960, 1920]
  const ar = m.w / m.h
  // As wide as it is drawn: covering, as wide as the panel's height (with its parallax margin, 160 px) makes it on a
  // screen narrower than the picture, else the screen's width; side by side, as tall as the panel.
  const tallFit = `calc(${+(ar * 100).toFixed(1)}vh + ${Math.round(ar * 160)}px)`
  const sizes = f.ed?.side ? tallFit : `(max-aspect-ratio: ${m.w}/${m.h}) ${tallFit}, 100vw`
  return (
    <figure className="art editorial-only lif-still" data-ed-from={from} data-side={side} data-dusk={dusk} style={style}>
      <img
        src={`${BASE}${f.still}-${widths[widths.length - 1]}.webp`}
        srcSet={widths.map((w) => `${BASE}${f.still}-${w}.webp ${w}w`).join(', ')}
        sizes={sizes}
        width={m.kind === 'still' ? m.w : 1920}
        height={m.kind === 'still' ? m.h : 1080}
        alt={m.alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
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
      {/* What the pictures are: stock footage, licensed; his photographs. On the stage, the line of the picture shown;
          in the editorial edition, the lines for all of them under the chapter. */}
      {gl
        ? CREDITS.map((line) => (
            <p key={line} className={`lif-credit${MEDIA[lifeFrame(shown).media].credit === line ? ' is-current' : ''}`}>
              {line}
            </p>
          ))
        : LIFE_CREDIT_LINES.map((line) => (
            <p key={line} className="lif-credit is-current">
              {line}
            </p>
          ))}
    </section>
  )
}
