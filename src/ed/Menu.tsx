/**
 * The editorial edition's Menu (the approved boards' B1, desktop and phone, 2026-12-19; the artist: "Be sure the
 * mobile menu matches as well"). On paper: the twelve stories in Imbue's regular weight, the one under the pointer or
 * the finger growing to its Black in the story's colour, his line beside it (computers) or beneath it (phones), the
 * others stepping back; The Life I Am Still Becoming marked NEW STORY. The door to the meditation room drawn as on the
 * boards, the flower of life in amber hairlines in a warm light, breathing with the room's breath. At the foot the
 * board's quiet row; in the top bar Exhibition, Sound and Close (phones: Exhibition and Close).
 *
 * The door's way in (the approved door, 2026-12-19, here from paper): the Menu goes quiet, the music fades, the room's
 * own light (door/light.ts) rises out of the door over the paper, travels to the centre and opens to the room's door,
 * then the room's page. A modal dialog: Escape closes it and the focus returns where it was.
 */
import { NEWS } from '../content/newsletter'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { gsap } from 'gsap'
import { audio } from '../audio/engine'
import { NARRATION } from '../content/narration'
import { ROOM_LINES } from '../content/meditation'
import { NNDESIGN_URL } from '../content/design'
import { typeset } from '../content/typeset'
import { ROOM_URL } from '../RoomDoor'
import { DoorLight, WAY_IN, WAY_IN_STILL } from '../door/light'
import { measure, type Frame } from './frame'
import { coreMarkup } from './geo'
import { blackWidth, capBlack, fontsReady, outlineFigures } from './type'
import { ahead, wait } from './arrive'
import { opening } from './art'
import { STORIES } from './stories'
import { isDark, riseInto } from './Turn'
import { spreadIn, spreadOf } from './spread'
import { Mark } from '../mark/Mark'
import { Arrow } from '../Arrow'
import './ed.css'

/** The door's flower: the Seed and Flower of Life, as the boards draw it (geo.ts, in wheel units). */
const FLOWER = coreMarkup({ seed: true, flower: true, metatron: false, seal: false, spiral: false }).replaceAll('<circle ', '<circle pathLength="1" ')
const NEW = STORIES.findIndex((s) => s.id === 'life')

/** Where a story's line stands on a computer, in board pixels: beside its name as on the board (26 after it) where it
 * fits on one line before the door; else from a column no nearer than 560, wrapped to the room before the door, so it
 * passes over the shorter names below it (above it, in the list's lower half), never into them. */
interface Place {
  gap: number
  max: number
  /** Wrapped below the list's middle: it rises from the name's line, clear of the foot. */
  up: boolean
}
let canvas: CanvasRenderingContext2D | null = null
function placeLines(limit: number): Place[] {
  const c = (canvas ??= document.createElement('canvas').getContext('2d'))
  if (!c) return STORIES.map(() => ({ gap: 26, max: 9999, up: false }))
  return STORIES.map((s, i) => {
    c.font = "900 39px Imbue, Georgia, serif"
    const name = s.name.toUpperCase()
    let end = 170 + c.measureText(name).width + 0.012 * 39 * (name.length - 1)
    if (i === NEW) {
      c.font = "500 11.5px 'Space Grotesk', Arial, sans-serif"
      end += 18 + c.measureText('NEW STORY').width + 0.2 * 11.5 * 9
    }
    c.font = "italic 500 25px 'Cormorant Garamond', Georgia, serif"
    const w = c.measureText(typeset(s.line)).width
    if (end + 26 + w <= limit) return { gap: 26, max: 9999, up: false }
    const x = Math.max(end + 26, 560)
    return { gap: x - end, max: limit - x, up: i >= 6 }
  })
}

/**
 * The chosen story's title in its spread (the boards' B2: "10 lands in outline, then the name in crimson Black"), in
 * board pixels: on computers its number 240 tall from (310, 215) and its name's capitals 70 tall from 500, on one line
 * where it fits before 1130; on phones the number 152 tall from (25, 237) and the name 56 tall from 412, a line every
 * 72. A name too long for the line breaks between its words (a word too long for it is set smaller).
 */
function titleOf(i: number, phone: boolean) {
  const s = STORIES[i]
  const B = phone
    ? { nx: 25, ntop: 237, ncap: 152, x: 22, top: 412, cap: 56, lead: 72, max: 346 }
    : { nx: 310, ntop: 215, ncap: 240, x: 305, top: 500, cap: 70, lead: 90, max: 825 }
  const name = s.name.toUpperCase()
  let size = capBlack(name, B.cap, B.top).size
  const words = name.split(' ')
  const widest = Math.max(...words.map((w) => blackWidth(w, size)))
  const k = widest > B.max ? B.max / widest : 1
  size *= k
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const t = line ? `${line} ${w}` : w
    if (line && blackWidth(t, size) > B.max) {
      lines.push(line)
      line = w
    } else line = t
  }
  lines.push(line)
  return { O: outlineFigures(s.n, B.nx, B.ntop, B.ncap), lines, size, x: B.x, base: B.top + B.cap * k, lead: B.lead * k }
}

export interface MenuProps {
  onClose: () => void
  motion: boolean
  setMotion: (f: (m: boolean) => boolean) => void
  /** The story open in the edition (null on the home page): marked for screen readers. */
  current: number | null
  /** A story chosen: the edition opens it, then the Menu closes. `covered`: its colour, or its night, has spread out of
   * its name over the Menu and covers the screen (the board's B2), so the edition opens it under the same colour. */
  onChoose: (i: number, covered: boolean) => void
  /** The navigation: the home page's wheel, turned to the story being read. */
  onWheel: () => void
  onCollection: () => void
  onExhibition?: () => void
  openDj: () => void
  openMusic: () => void
  openCredits: () => void
  openNews: () => void
  /** The door was chosen: the way in has begun. */
  onRoom: () => void
}

export default function Menu(props: MenuProps) {
  const { onClose, motion, setMotion, current, onChoose, onWheel, onCollection, onExhibition, openDj, openMusic, openCredits, openNews, onRoom } = props
  const ref = useRef<HTMLDialogElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  /** The chosen story's colour or night, spreading out of its name (B2). */
  const coverRef = useRef<HTMLDivElement>(null)
  const doorRef = useRef<HTMLAnchorElement>(null)
  const flowerRef = useRef<HTMLSpanElement>(null)
  const roomRef = useRef<HTMLCanvasElement>(null)
  const [F, setF] = useState<Frame>(() => measure('story'))
  const [on, setOn] = useState<number | null>(null)
  /** The story chosen, and how its name stands in the spread ('' its own colour, ' is-cream', ' is-ink'). */
  const [chosen, setChosen] = useState<{ i: number; tone: string } | null>(null)
  /** The chosen story's title in its spread (B2), and its landing. */
  const titleRef = useRef<SVGSVGElement>(null)
  const landed = useRef<Promise<unknown> | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [places, setPlaces] = useState<Place[] | null>(null)
  const [tight, setTight] = useState(false)
  const closing = useRef(false)
  const press = useRef(0)
  const sound =useSyncExternalStore(audio.subscribe, () => (audio.enabled ? (audio.blocked ? 'tap' : 'on') : 'off'))
  const narrator = useSyncExternalStore(audio.subscribe, () => audio.narratorOn)
  const phone = F.phone

  // Opened as a modal dialog; the focus goes back where it was.
  useLayoutEffect(() => {
    const el = ref.current!
    const back = document.activeElement as HTMLElement | null
    el.showModal()
    return () => {
      el.close()
      back?.focus?.()
    }
  }, [])

  // The screen's size: the board's frame, as the edition's.
  useEffect(() => {
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setF(measure('story')))
    }
    addEventListener('resize', on)
    const held = press
    return () => {
      removeEventListener('resize', on)
      cancelAnimationFrame(raf)
      window.clearTimeout(held.current)
    }
  }, [])

  // Each line's place, once the faces are in (computers): the room before the door, which stands from the right.
  useEffect(() => {
    if (F.phone) return
    let on = true
    void fontsReady().then(() => on && setPlaces(placeLines(940 + F.ox / F.u)))
    return () => {
      on = false
    }
  }, [F])

  // Where the foot's row cannot also hold the music's credit (a narrow or short computer screen), the credit stands at
  // the hairline's right end instead of wrapping to a second row against the screen's foot. Measured from the items'
  // own widths, which do not change with it.
  useLayoutEffect(() => {
    const foot = bodyRef.current?.querySelector<HTMLElement>('.edm-foot')
    if (!foot || F.phone) return setTight(false)
    let on = true
    const check = () => {
      if (!on) return
      const items = [...foot.children] as HTMLElement[]
      const gap = parseFloat(getComputedStyle(foot).columnGap) || 0
      const need = items.reduce((s, el) => s + el.getBoundingClientRect().width, 0) + gap * (items.length - 1)
      setTight(need > foot.clientWidth + 0.5)
    }
    check()
    void fontsReady().then(check)
    return () => {
      on = false
    }
  }, [F])

  // A wrapped line in the list's lower half rises from its name's line: lifted by all its lines but the first.
  useLayoutEffect(() => {
    const el = bodyRef.current
    if (!el || !places || F.phone) return
    el.querySelectorAll<HTMLElement>('.edm-row').forEach((row) => {
      const line = row.querySelector<HTMLElement>('.edm-line')
      const lift = row.classList.contains('is-up') && line ? Math.max(0, line.offsetHeight - 27.5 * F.u) : 0
      row.style.setProperty('--up', `${lift}px`)
    })
  }, [places, F])

  // It opens: the names grow out of Imbue's hairline one after another, the door's flower draws itself, the foot
  // follows. With reduced motion it is simply there.
  useLayoutEffect(() => {
    const el = bodyRef.current
    if (!el || !motion) return
    const names = el.querySelectorAll('.edm-nm')
    const rest = el.querySelectorAll('.edm-num, .edm-new, .edm-lab, .edm-rule, .edm-foot, .edm-credit, .edm-door-lab, .edm-door-line')
    const lines = el.querySelectorAll('.edm-flower circle')
    const tl = gsap.timeline()
    tl.fromTo(names, { fontWeight: 100, opacity: 0, y: 14 }, { fontWeight: 400, opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.035, clearProps: 'fontWeight,opacity,transform' }, 0)
    tl.from(rest, { opacity: 0, duration: 0.8, ease: 'power1.out', stagger: 0.015, clearProps: 'opacity' }, 0.15)
    tl.fromTo(lines, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut', stagger: { each: 0.03, from: 'center' }, clearProps: 'strokeDashoffset' }, 0.2)
    tl.from('.edm-glow', { opacity: 0, scale: 0.85, duration: 1.6, ease: 'power2.out', clearProps: 'opacity,transform' }, 0.3)
    return () => {
      tl.kill()
    }
    // once, as it opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const close = () => {
    if (closing.current || leaving) return
    closing.current = true
    if (!motion || !bodyRef.current) return onClose()
    gsap.to(bodyRef.current, { opacity: 0, duration: 0.3, ease: 'power1.in', onComplete: onClose })
  }

  // A story chosen: the others step back, the chosen name holds a moment, then the edition opens it.
  const choose = (i: number) => {
    if (closing.current || leaving) return
    closing.current = true
    setOn(i)
    // its opening work now, while its colour spreads
    void ahead(opening(STORIES[i].id, phone), true)
    const body = bodyRef.current
    const cover = coverRef.current
    if (!motion || !body || !cover) {
      onChoose(i, false)
      return onClose()
    }
    // B2: the rest of the Menu steps back; the story's colour, or its night, spreads out of its name along his wash and
    // covers the screen, its name standing in it; then the edition opens the story under the same colour.
    const row = body.querySelector<HTMLElement>(`.edm-row[data-i="${i}"]`)
    const r = row?.querySelector('.edm-nm')?.getBoundingClientRect()
    const at = r ? { x: r.left + Math.min(r.width, 260) * 0.3, y: r.top + r.height * 0.55 } : { x: innerWidth / 3, y: innerHeight / 2 }
    // its name stands in the spread: in its own colour in the night (B2), else in cream or ink on the colour
    const key = riseInto('believe', STORIES[i].id)
    setChosen({ i, tone: key === 'night' ? '' : isDark(spreadOf(key).colour) ? ' is-cream' : ' is-ink' })
    const tl = gsap.timeline()
    tl.to(body.querySelectorAll(`.edm-row:not([data-i="${i}"]), .edm-door, .edm-foot, .edm-credit, .edm-rule, .edm-lab, .edm-top`), { opacity: 0.55, duration: 0.4, ease: 'power1.out' }, 0)
    tl.to(row?.querySelector('.edm-line') ?? [], { opacity: 0, duration: 0.3 }, 0)
    // its name gives way to its title, which lands in the spread (B2)
    if (row) tl.to(row, { opacity: 0, duration: 0.35, ease: 'power1.in' }, 0.3)
    void spreadIn(cover, key, at, true, phone, false, 1.4).then(async () => {
      // the title landed (never waiting longer than its own length), held a moment, then it gives way to the story's
      await Promise.race([landed.current, wait(2600)])
      await wait(380)
      if (titleRef.current) await gsap.to(titleRef.current, { opacity: 0, duration: 0.35, ease: 'power1.in' })
      onChoose(i, true)
      onClose()
    })
  }

  // B2: the chosen story's number lands in outline as its spread grows, then its name grows from Imbue's hairline to
  // its Black.
  useLayoutEffect(() => {
    const svg = titleRef.current
    if (!svg || !chosen) return
    const paths = svg.querySelectorAll('.edm-title-n path')
    const name = svg.querySelector('.edm-title-name')
    gsap.set(paths, { strokeDashoffset: 1 })
    gsap.set(name, { fontWeight: 100, opacity: 0 })
    const tl = gsap.timeline()
    tl.to(paths, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.06 }, 0.4)
    tl.to(name, { opacity: 1, duration: 0.5, ease: 'power1.out' }, 0.85)
    tl.to(name, { fontWeight: 900, duration: 1.1, ease: 'power2.inOut' }, 0.85)
    landed.current = tl.then()
    return () => {
      tl.kill()
    }
  }, [chosen])
  const title = useMemo(() => (chosen && motion ? titleOf(chosen.i, phone) : null), [chosen, motion, phone])

  // The door: the Menu goes quiet, the music fades, the room's light rises out of the door and opens to the room's door.
  const enterRoom = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (leaving || closing.current) return
    const href = e.currentTarget.href
    setLeaving(true)
    onRoom()
    audio.leave(motion ? WAY_IN : WAY_IN_STILL)
    document.documentElement.classList.add('left-for-room')
    const go = () => {
      try {
        sessionStorage.setItem('becoming.door', String(Date.now()))
      } catch {
        /* private mode: the room draws its circle as it loads */
      }
      location.assign(href)
    }
    const canvas = roomRef.current
    const disc = flowerRef.current
    if (!canvas || !disc) return void window.setTimeout(go, WAY_IN_STILL * 1000)
    const light = new DoorLight(canvas, disc, motion)
    if (!light.hasGL) {
      // without WebGL the paper goes into the room's dark (the room's light rises out of it, room.css)
      canvas.classList.add('is-dark')
      return void window.setTimeout(go, WAY_IN_STILL * 1000)
    }
    const r = disc.getBoundingClientRect()
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    const far = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy))
    light.leave(go)
    if (!motion) {
      gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: WAY_IN_STILL * 0.8, ease: 'power1.inOut' })
      return
    }
    // the room's dark spreads out of the door as a soft light, never a cut edge
    const m = { r: r.width * 0.3 }
    const put = () => {
      const g = `radial-gradient(circle at ${cx}px ${cy}px, #000 ${m.r}px, transparent ${m.r * 1.35 + 60}px)`
      canvas.style.maskImage = g
      canvas.style.setProperty('-webkit-mask-image', g)
    }
    put()
    gsap.to(m, {
      r: far,
      duration: WAY_IN * 0.55,
      ease: 'power2.in',
      onUpdate: put,
      onComplete: () => {
        canvas.style.maskImage = ''
        canvas.style.removeProperty('-webkit-mask-image')
      },
    })
  }

  const u = F.u
  const style = {
    '--u': String(u),
    '--ox': `${F.ox}px`,
    '--oy': `${F.oy}px`,
  } as CSSProperties

  const top = (
    <div className="edm-top">
      <button className="edm-mark" aria-label="BECOMING, the home page" onClick={() => (onClose(), onWheel())}>
        <Mark glow />
      </button>
      <div className="edm-ctl">
        {onExhibition && (
          <button className="is-quiet" onClick={() => (onClose(), onExhibition())}>
            Exhibition<span className="sr-only">: return to the immersive edition</span>
          </button>
        )}
        {!phone && (
          <button
            data-sound-control=""
            className={sound === 'on' ? undefined : 'is-quiet'}
            aria-pressed={sound === 'on'}
            onClick={() => (sound === 'on' ? audio.disable() : sound === 'tap' ? audio.retry() : void audio.enable())}
          >
            {sound === 'on' ? 'Sound on' : sound === 'tap' ? 'Tap for sound' : 'Sound off'}
          </button>
        )}
        <button onClick={close}>Close</button>
      </div>
    </div>
  )

  const door = (
    <a
      ref={doorRef}
      className="edm-door"
      href={ROOM_URL}
      onClick={enterRoom}
      onPointerEnter={() => doorRef.current?.classList.add('is-held')}
      onPointerLeave={() => doorRef.current?.classList.remove('is-held')}
    >
      <span className="edm-glow" aria-hidden="true" />
      <span className="edm-flower" ref={flowerRef} aria-hidden="true">
        <svg viewBox="-72 -72 144 144" style={{ strokeWidth: 1 / ((phone ? 0.95 : 2.25) * u) }} dangerouslySetInnerHTML={{ __html: FLOWER }} />
      </span>
      <span className="edm-door-lab">The meditation room</span>
      <span className="edm-door-line">{ROOM_LINES[0]}</span>
    </a>
  )

  const foot = (
    <>
      <div className="edm-foot">
        <button className="is-news" onClick={() => (onClose(), openNews())}>
          {NEWS.name}
        </button>
        <button onClick={() => (onClose(), onWheel())}>The navigation</button>
        <button onClick={() => (onClose(), onCollection())}>The collection</button>
        <button data-sound-control="" onClick={() => (onClose(), openDj())}>
          NN DJ
        </button>
        {Object.keys(NARRATION.lines).length > 0 && (
          <button data-sound-control="" aria-pressed={narrator} onClick={() => audio.setNarrator(!narrator)}>
            Narrator {narrator ? 'on' : 'off'}
          </button>
        )}
        <button aria-pressed={!motion} onClick={() => setMotion((m) => !m)}>
          Motion {motion ? 'on' : 'off'}
        </button>
        {onExhibition && !phone && <button onClick={() => (onClose(), onExhibition())}>Exhibition</button>}
        <button onClick={() => (onClose(), openCredits())}>Credits</button>
        <a href={NNDESIGN_URL} target="_blank" rel="noopener noreferrer">
          NN Design <Arrow /><span className="sr-only"> (opens in a new tab)</span>
        </a>
        {/* the music's credit opens the sound panel: the music and voice levels and his music elsewhere */}
        <button className="edm-credit" data-sound-control="" onClick={() => (onClose(), openMusic())}>
          Music by Niels Nielsen<span className="sr-only">: the sound and its levels</span>
        </button>
      </div>
    </>
  )

  return (
    <dialog
      ref={ref}
      className={`edm${phone ? ' is-phone' : ''}${tight && !phone ? ' is-tight' : ''}${leaving ? ' is-leaving' : ''}${motion ? ' motion' : ' still'}`}
      style={style}
      aria-label="Menu"
      onCancel={(e) => (e.preventDefault(), close())}
    >
      <div className="edm-cover" ref={coverRef} aria-hidden="true" />
      {title && chosen && (
        <svg ref={titleRef} className="edm-title" viewBox={`0 0 ${F.bw} ${F.bh}`} style={{ width: `${F.bw * u}px`, height: `${F.bh * u}px` }} aria-hidden="true">
          <g className="edm-title-n" stroke={chosen.tone === ' is-ink' ? 'var(--ink)' : 'var(--cream)'}>
            {title.O.digits.map((d, j) => (
              <g key={j} transform={`translate(${d.x} ${d.y}) scale(${d.k})`} strokeWidth={(phone ? 1.25 : 1.45) / d.k}>
                {d.paths.map((p, m) => (
                  <path key={m} d={p} pathLength={1} />
                ))}
              </g>
            ))}
          </g>
          <text className="edm-title-name" fontSize={title.size} fill={chosen.tone === ' is-ink' ? 'var(--ink)' : chosen.tone === ' is-cream' ? 'var(--cream)' : STORIES[chosen.i].tone}>
            {title.lines.map((l, j) => (
              <tspan key={j} x={title.x} y={title.base + j * title.lead}>
                {l}
              </tspan>
            ))}
          </text>
        </svg>
      )}
      <div className="edm-body" ref={bodyRef}>
        {top}
        <p className="edm-lab">The stories</p>
        <ol className={`edm-rows${on !== null ? ' has-on' : ''}`} onPointerLeave={(e) => e.pointerType === 'mouse' && !closing.current && setOn(null)}>
          {STORIES.map((s, i) => (
            <li
              key={s.id}
              className={`edm-row${on === i ? ' is-on' : ''}${places?.[i].up && !phone ? ' is-up' : ''}${chosen?.i === i ? ` is-chosen${chosen.tone}` : ''}`}
              data-i={i}
              style={{ ['--tone' as string]: s.text, ...(places && !phone ? { ['--lg' as string]: places[i].gap, ['--lw' as string]: places[i].max } : null) }}
            >
              <button
                aria-current={current === i ? 'page' : undefined}
                aria-describedby={`edm-l${i}`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && !closing.current && setOn(i)}
                onPointerDown={(e) => {
                  // a finger resting on a story presses it; one that goes on to scroll the list does not
                  if (e.pointerType === 'mouse' || closing.current) return
                  window.clearTimeout(press.current)
                  press.current = window.setTimeout(() => !closing.current && setOn(i), 90)
                }}
                onPointerCancel={() => {
                  window.clearTimeout(press.current)
                  if (!closing.current) setOn(null)
                }}
                onFocus={() => !closing.current && setOn(i)}
                onClick={() => choose(i)}
              >
                <span className="edm-num ed-lab">{s.n}</span>
                <span className="edm-nm">{s.name.toUpperCase()}</span>
                {i === NEW && (
                  <span className="edm-new ed-lab">
                    <span className="sr-only">, </span>
                    {phone ? 'New' : 'New story'}
                  </span>
                )}
              </button>
              <span className="edm-line" id={`edm-l${i}`} aria-hidden="true">
                <span>{typeset(s.line)}</span>
              </span>
            </li>
          ))}
        </ol>
        {!phone && door}
        <div className="edm-rule" aria-hidden="true" />
        {phone && door}
        {foot}
      </div>
      <canvas ref={roomRef} className="edm-room" aria-hidden="true" />
    </dialog>
  )
}
