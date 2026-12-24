import { Fragment, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { ARIZONA_IDS, ARTWORKS, ART_BASE, CHAPTERS, CHAPTER_II, CHAPTER_INDEX, COLLECTION_IDS, FILM, SPOTIFY, STUDIO_URL, WORKS, WELCOME, type ArtworkId, type Chapter } from './content/story'
import { detectCapabilities, prefersReducedMotion, probeWebGL } from './gl/capabilities'
import { stage, QUALITY, type QualityTier } from './gl/store'
import { director, getVersion, go, next, on, prev, setBeat, setPaused, subscribe } from './director/director'
import { CHAPTER_II_STEPS, ENVIRONMENT_STARTS, ENVIRONMENTS, GALLERY_MUSIC, FAITH_MUSIC, imagesOf, readingTime, SCENES } from './content/manifest'
import { PALETTES } from './content/palettes'
import { motionLine } from './content/sequences'
import { motionOf } from './content/motion'
import { bindInput, initialChapter } from './director/input'
import { audio } from './audio/engine'
import { NARRATED, NARRATION, spokenText } from './content/narration'
import { typeset } from './content/typeset'
import { breakingSound } from './audio/breaking'
import { FaithChapter } from './FaithChapter'
import { BreakingSeal } from './BreakingSeal'
import { FaithSeal } from './FaithSeal'
import { CHAPTER_IV, FAITH_STEPS, faithArtOf, faithTime } from './content/faith'
import { artOf, BREAKING_STEPS, breakingTime, CHAPTER_V, SCENE_STARTS, SCRIPTURE_AFTER, sceneArt } from './content/breaking'
import { useChapterText } from './hooks/useChapterText'
import { House, houseKind, type HouseKind } from './house/House'
import { layoutOf, Navigator } from './Navigator'
import { ReelString } from './ReelString'
import { Keepsake } from './Keepsake'
import { ScrollHint } from './ScrollHint'
import { Guide } from './Guide'
import { ChapterCard, cardOver } from './ChapterCard'
import { toneOf, WORLD_TONE } from './content/tone'
import { RoomDoor } from './RoomDoor'
import { NEWS } from './content/newsletter'
import { StudioLogo, StudioSign } from './StudioLogo'
import { Arrow } from './Arrow'
import { DesignChapter } from './DesignChapter'
import { DESIGN_STEPS, designTime, NNDESIGN_URL } from './content/design'
import { hand } from './design/hand'
import { PAGES, type PageId } from './content/studio'
import { CHAPTER_VI, LIFE_STEPS, lifeTime } from './content/chapter-06'
import { LifeChapter } from './LifeChapter'
import MELODIES from './content/melodies.json'
import { NAV_VOICE, VOICE } from './content/recordings'
import { bindGlide, glide, glideTo, subscribeGlide } from './director/glide'
import './App.css'
import './typography.css'
import { Mark, lightInk, type Detail } from './mark/Mark'
import { CUTS, Reveal, warm } from './mark/Reveal'
import type { EdApi, Start } from './ed/Edition'
import { OPENING_DRAWN, Opening } from './ed/Opening'

const motion0 = () => typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches
/** His mark, the logo of the day (mark/Mark.tsx), in the scene's ink colour: a light that travels round it in the
    masthead or the seal, at his level of detail for its place (the board he approved; see Mark.tsx). */
const Layer = ({ className = '', detail }: { className?: string; detail?: Detail }) => (
  <span className={`nn-mark ${className}`} aria-hidden="true">
    <Mark detail={detail} flat />
  </span>
)

/** The curtain's hold (s): the logo's drawing (CUTS.hero) and a breath for its light to bloom before the curtain
    lifts (the reveal's mockup, approved 2026-12-21: "Approve reveal build"). */
const CURTAIN_HOLD = CUTS.hero.T + 0.6

/**
 * The opening: his logo revealed by line draw while the stage gets ready (mark/Reveal.tsx; the artist, 2026-12-20:
 * "Use intricate line draw or something that will reveal the logo. Don't want glitchy affect for the logo"), at his
 * most detailed level, then its light travelling round it until the curtain lifts. Drawn once, when the curtain is
 * shown; it begins on the frame after the curtain's first, so the page appears without waiting for the plan. Its
 * light comes only while the stage is late: when the curtain lifts before it is due, it never rises. Put away once
 * the curtain has gone, so nothing runs behind the exhibition.
 */
function Curtain({ motion, up }: { motion: boolean; up: boolean }) {
  const [shown] = useState(up)
  const [play, setPlay] = useState(0)
  const [gone, setGone] = useState(!up)
  const began = useRef(0)
  const [late, setLate] = useState(true)
  useEffect(() => {
    if (!motion || !shown) return
    const id = requestAnimationFrame(() => {
      began.current = performance.now()
      setPlay(1)
    })
    return () => cancelAnimationFrame(id)
  }, [motion, shown])
  useEffect(() => {
    if (up) return
    // the light rises at the drawing's end + 1.1 s (reveal.css .rv-orn-light); still in its delay it is unseen, and its
    // box is the logo's, so taking it away shows nothing and moves nothing
    if (began.current && performance.now() - began.current < (CUTS.hero.T + 1.1) * 1000) setLate(false)
    // the curtain's own way out (App.css .curtain): 0.15 s, then 1.2 s
    const id = window.setTimeout(() => setGone(true), 1600)
    return () => window.clearTimeout(id)
  }, [up])
  return (
    <div className="curtain" aria-hidden="true" style={{ ['--T' as string]: CUTS.hero.T }}>
      {gone ? (
        <span className="curtain-mark" />
      ) : (
        <Reveal className="curtain-mark" detail="Grand" cut="hero" theme="ex" settle light={late} play={play} motion={motion} />
      )}
      <span>Niels Nielsen / BECOMING</span>
      {!gone && <i className="curtain-line" />}
    </div>
  )
}

/**
 * His logo pressed into the work on screen (typography.css .seal): drawn into it a second after the work is seen,
 * its shadow and its imprint in step (the seal's cut), then a light in the work's tone passes through it every 9 s.
 * The first work is seen only once the curtain has rolled up (App.css .curtain: 0.15 s, then 1.2 s, the top last);
 * a work arrived at with a chapter card, once the card has cleared.
 */
function Seal({ tone, motion, arrived }: { tone: string | undefined; motion: boolean; arrived: boolean }) {
  const [play, setPlay] = useState(0)
  const [underCurtain] = useState(!arrived)
  useEffect(() => {
    if (!motion || !arrived || play) return
    let id = 0
    const draw = () => {
      window.clearTimeout(id)
      id = window.setTimeout(() => setPlay(1), 1000)
    }
    if (underCurtain) id = window.setTimeout(() => setPlay(1), 2200)
    else if (!cardOver()) draw()
    else {
      // A move to another chapter: its card's ink covers the work (ChapterCard), so the work is seen once the card
      // clears. Its last moment is at most about 6 s after the move; the wait is bounded, should it be taken away.
      addEventListener('becoming:card-clear', draw, { once: true })
      id = window.setTimeout(draw, 8000)
    }
    return () => {
      removeEventListener('becoming:card-clear', draw)
      window.clearTimeout(id)
    }
  }, [motion, arrived, play, underCurtain])
  return (
    <span className="seal" aria-hidden="true" style={{ ['--tone' as string]: tone }}>
      <Reveal detail="Tablet" cut="seal" theme="shadow" beads={false} play={play} motion={motion} />
      <Reveal detail="Tablet" cut="seal" theme="imprint" play={play} motion={motion} />
      <Layer className={play ? 'seal-light is-on' : 'seal-light'} detail="Tablet" />
    </span>
  )
}

// The WebGL stage (three + R3F) is split into its own chunk: the editorial
// edition never downloads it.
const Stage = lazy(() => import('./gl/Stage'))
const LiveArt = lazy(() => import('./gl/LiveArt'))
// Opened by few visitors: loaded when first opened, not with the page.
const DjPlayer = lazy(() => import('./DjPlayer').then((m) => ({ default: m.DjPlayer })))
const Credits = lazy(() => import('./Credits').then((m) => ({ default: m.Credits })))
const loadNews = () => import('./news/Page').then((m) => ({ default: m.NewsletterPage }))
const NewsletterPage = lazy(loadNews)
const SignUp = lazy(() => import('./news/SignUp').then((m) => ({ default: m.SignUp })))
const Watercolour = lazy(() => import('./Watercolour').then((m) => ({ default: m.Watercolour })))
// The editorial edition (the approved boards, 2026-12-19): its own chunk, never downloaded by the exhibition.
const Edition = lazy(() => import('./ed/Edition'))
/** The edition's own Menu (the approved boards' B1), fetched once the edition is shown. */
const loadEdMenu = () => import('./ed/Menu')
const EdMenu = lazy(loadEdMenu)

type Mode = 'gl' | 'editorial'

/** The second work of a story chapter, on its own beat. Titles as the site already gives them. */
const SECOND: Partial<Record<string, { art: ArtworkId; title: string; eyeline: string }>> = {
  create: { art: 'nirvana', title: 'Colorful Nirvana', eyeline: 'Color / movement' },
  believe: { art: 'lion', title: 'A roaring lion, the Star of David at its chest', eyeline: 'Faith / devotion' }, // a description, not a title
}

/** The worlds where the guitar's strings can be played. */
const STRUNG = ['pastors-son', 'six-years-old', 'music-and-faith', 'first-stage', 'boy-within']

const pad = (n: number) => String(n).padStart(2, '0')

function palette(c: Chapter): CSSProperties {
  return { '--ink': c.palette.ink, '--accent': c.palette.accent, '--bg': c.palette.bg } as CSSProperties
}

/** Transition origin (viewport UV, y up) from an element on screen. */
function originOf(el: Element | null) {
  if (!el) return undefined
  const r = el.getBoundingClientRect()
  return { x: (r.left + r.width / 2) / innerWidth, y: 1 - (r.top + r.height / 2) / innerHeight }
}

function useDirector() {
  useSyncExternalStore(subscribe, getVersion)
  return director
}

/**
 * His works of Christ, the cross and prayer, which carry a seal behind their words (the artist, 2026-12-12:
 * seals "around his Christian works"): Hebrews 13:8 in Greek, the verse of his own declaration in I believe.
 * Not the lions or skulls (symbolic), his wax seal (n51, a seal already) or J Barrera's drawing (n60).
 */
const SEALED = new Set(['n02', 'n04', 'n07', 'n08', 'n21', 'n22', 'n29', 'n32', 'n34', 'n35', 'n50'])

/**
 * The gallery's few words (director/glide.ts): what the work in view shows,
 * a way to open it whole, and a hint that leaves once the visitor glides.
 * No numbers, no lists.
 */
function GalleryUi({ current, onOpen, onCredits, onPaint }: { current: boolean; onOpen: (k: number, from: DOMRect) => void; onCredits: () => void; onPaint: (p: PageId) => void }) {
  const g = useSyncExternalStore(subscribeGlide, () => `${glide.index}|${glide.used}`)
  const [k, used] = [Number(g.split('|')[0]), g.endsWith('true')]
  useSyncExternalStore(audio.subscribe, () => audio.enabled)
  const a = ARTWORKS[COLLECTION_IDS[k]]
  // The work hangs right on even pages, left on odd ones (gl/scenes/Gallery.tsx); the words take the other side.
  const side = k % 2 ? 'is-right' : 'is-left'
  // The words travel with their page and fade as it leaves.
  const words = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!current) return
    let raf = 0
    const frame = () => {
      raf = requestAnimationFrame(frame)
      const el = words.current
      if (!el) return
      const d = glide.x - glide.index
      el.style.transform = `translateX(${(-d * 100).toFixed(2)}vw)`
      el.style.opacity = String(Math.max(0, 1 - Math.abs(d) * 2.2))
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [current])
  // Paintings that sing (docs/qa/melodies.py): once the glide settles on a
  // work, its melody plays once, from the work's side, in the song's key.
  const [singing, setSinging] = useState(false)
  const hear = useCallback(() => {
    const notes = (MELODIES as unknown as Record<string, ([number, number] | null)[]>)[COLLECTION_IDS[k]]
    const seconds = notes ? audio.sing(notes, k % 2 ? -0.5 : 0.5) : 0
    if (!seconds) return
    setSinging(true)
    window.setTimeout(() => setSinging(false), seconds * 1000)
  }, [k])
  useEffect(() => {
    if (!current) return
    const t = window.setTimeout(() => {
      if (Math.abs(glide.x - glide.index) < 0.04 && !glide.dragging) hear()
    }, 700)
    return () => window.clearTimeout(t)
  }, [current, hear])
  return (
    <div className={`gallery-ui ${side}${current ? ' is-current' : ''}`} inert={!current ? true : undefined}>
      <div ref={words} className="gallery-page">
        <div key={k} className="gallery-caption" aria-live="polite">
          {SEALED.has(COLLECTION_IDS[k]) && <FaithSeal cite="Hebrews 13:8" kind="gallery" />}
          <p className="gallery-artist">Niels Nielsen · From the studio</p>
          <p className="gallery-alt">{a.alt}</p>
          <span className="gallery-rule" aria-hidden="true" />
          <button className="gallery-open" onClick={(e) => onOpen(k, e.currentTarget.getBoundingClientRect())}>
            View the whole work <span aria-hidden="true"><Arrow /></span>
          </button>
          {(PAGES as readonly string[]).includes(COLLECTION_IDS[k]) && (
            <button className="gallery-open gallery-hear" onClick={() => onPaint(COLLECTION_IDS[k] as PageId)}>
              Paint it in watercolour
            </button>
          )}
          {audio.enabled && (
            <button className={`gallery-open gallery-hear${singing ? ' is-singing' : ''}`} onClick={hear} title="Its melody is read from where the light sits in the work, left to right, played in the song's key">
              Hear the work <span className="gallery-hear-wave" aria-hidden="true" />
            </button>
          )}
          {k === COLLECTION_IDS.length - 1 && (
            <button className="gallery-open gallery-credits" onClick={onCredits}>
              The credits <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </div>
      <p className={`gallery-hint${used ? ' is-gone' : ''}`} aria-hidden="true">
        <span className="gallery-hint-line" />
        Scroll, drag or swipe
      </p>
    </div>
  )
}

/**
 * The music's volume (audio/engine.ts setVolume): the songs only; the
 * strings, the works' melodies and the air keep their own level.
 */
function MusicVolume({ className = '' }: { className?: string }) {
  const v = useSyncExternalStore(audio.subscribe, () => audio.volume)
  return (
    <label className={`music-volume ${className}`} style={{ '--v': v } as CSSProperties}>
      <span className="music-volume-word">Music</span>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(v * 100)}
        onChange={(e) => audio.setVolume(Number(e.currentTarget.value) / 100)}
        aria-label="Music volume"
        aria-valuetext={`${Math.round(v * 100)}%`}
      />
    </label>
  )
}

/**
 * Headphone mode (audio/engine.ts place()): the strings and the works'
 * melodies sound around the listener, in a room.
 */
function Headphones() {
  const on = useSyncExternalStore(audio.subscribe, () => audio.headphones)
  return (
    <button data-sound-control="" onClick={() => audio.setHeadphones(!on)} aria-pressed={on} title="With headphones, the strings and the works' melodies sound around you, in a room">
      Headphones {on ? 'on' : 'off'}
    </button>
  )
}

/** The chapter the page was opened at (read before the director rewrites the address). */
const LINKED = initialChapter()

/** The exhibition's next beat, once the narrator has finished the passage (if it is reading). */
const advance = (ch: number, beat: number) => audio.whenSpoken(() => director.to === ch && director.beat === beat && !director.paused && setBeat(beat + 1))

/**
 * The narrator (content/narration.ts): on or off, and its own volume beside the
 * music's (the artist: "a voice volume control and also turn off voice"). Offered
 * only once its lines are generated. One switch for all voices: the guide's at the
 * navigation follows it too (GuideVoice.tsx, whose VOICE OFF is this switch).
 */
function Narrator({ className = '' }: { className?: string }) {
  const on = useSyncExternalStore(audio.subscribe, () => audio.narratorOn)
  const v = useSyncExternalStore(audio.subscribe, () => audio.narratorVolume)
  if (!Object.keys(NARRATION.lines).length) return null
  return (
    <span className={`narrator ${className}`}>
      <button data-sound-control="" onClick={() => audio.setNarrator(!on)} aria-pressed={on} title="The guide at the navigation and the stories read aloud, the music stepping back under the voice">
        Narrator {on ? 'on' : 'off'}
      </button>
      {on && (
        <label className={`music-volume ${className}`} style={{ '--v': v } as CSSProperties}>
          <span className="music-volume-word">Voice</span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(v * 100)}
            onChange={(e) => audio.setNarratorVolume(Number(e.currentTarget.value) / 100)}
            aria-label="Narrator volume"
            aria-valuetext={`${Math.round(v * 100)}%`}
          />
        </label>
      )}
    </span>
  )
}

/** The artist's voice (content/recordings.ts): offered only once he has recorded lines. */
function Voice() {
  const on = useSyncExternalStore(audio.subscribe, () => audio.voiceOn)
  if (!Object.keys(VOICE).length && !Object.keys(NAV_VOICE).length) return null
  return (
    <button data-sound-control="" onClick={() => audio.setVoice(!on)} aria-pressed={on}>
      His voice {on ? 'on' : 'off'}
    </button>
  )
}

/** The artist says a Menu name on hover or focus (NAV_VOICE, once recorded). */
const sayName = (key: string) => ({
  onPointerEnter: () => audio.sayName(key),
  onPointerLeave: () => audio.sayName(null),
  onFocus: () => audio.sayName(key),
})

/** The author's line breaks, kept, and his straight apostrophes set as true ones (typeset). */
const Lines = ({ text }: { text: string }) => (
  <>
    {typeset(text).split('\n').map((l, j) => (
      <Fragment key={j}>
        {j > 0 && <br />}
        {l}
      </Fragment>
    ))}
  </>
)

function useAudioState() {
  useSyncExternalStore(audio.subscribe, () => `${audio.enabled}|${audio.blocked}|${audio.source ?? ''}`)
  return audio
}

/**
 * Where the visitor is: one hairline across the foot of the screen that fills
 * as the story goes on, and the chapter's name. Nothing else; the menu holds
 * every chapter. (Redesign, 2026-12-10: the artist found the controls cluttered.)
 * While the opening film plays, Skip film stands at the line's end in the arrows' place (the artist,
 * 2026-12-17: the arrows lay over it); in the chapters the arrows are there.
 */
function ChapterReel({ still, onSkip }: { still: boolean; onSkip: () => void }) {
  const d = useDirector()
  const c = CHAPTERS[d.to]
  const film = d.to === 0
  const sub = d.to === CHAPTER_INDEX.beginning ? (d.beat + 1) / CHAPTER_II_STEPS.length : d.to === CHAPTER_INDEX.breaking ? (d.beat + 1) / BREAKING_STEPS.length : d.to === CHAPTER_INDEX.design ? (d.beat + 1) / DESIGN_STEPS.length : d.to === CHAPTER_INDEX.believe ? (d.beat + 1) / FAITH_STEPS.length : d.to === CHAPTER_INDEX.life ? (d.beat + 1) / LIFE_STEPS.length : 1
  const progress = (d.to + sub) / CHAPTERS.length
  return (
    <nav className={`reel${d.busy ? ' is-travelling' : ''}${film ? ' is-film' : ''}`} aria-label="Progress">
      <p className="reel-now" aria-hidden="true">
        <span className="reel-count">{pad(d.to + 1)}</span>
        <span className="reel-title" key={c.id}>
          {c.nav}
        </span>
      </p>
      <span className="reel-line" aria-hidden="true">
        <ReelString progress={progress} still={still} />
      </span>
      {film ? (
        <button className="film-skip" onClick={onSkip}>
          Skip film <span aria-hidden="true">→</span>
        </button>
      ) : (
        <div className="reel-step">
          <button onClick={() => prev({ origin: { x: 0.2, y: 0.7 } })} aria-label="Previous chapter">
            <span aria-hidden="true">↑</span>
          </button>
          <button onClick={() => next({ origin: { x: 0.8, y: 0.3 } })} disabled={d.to === CHAPTERS.length - 1} aria-label="Next chapter">
            <span aria-hidden="true">↓</span>
          </button>
        </div>
      )}
    </nav>
  )
}

/**
 * The one menu: every chapter as a large title, the six worlds of Chapter II
 * beneath it, and the quiet controls (music, playback, motion, edition) at
 * its foot. A modal dialog: Escape closes it, focus returns where it was.
 */
function Menu({
  onClose,
  gl,
  motion,
  setMotion,
  toggleEdition,
  canEdition,
  openDj,
  openMusic,
  openCredits,
  openNews,
  openStudio,
  openNav,
  openStory,
  onRoom,
}: {
  onClose: () => void
  /** The door to the meditation room was chosen: the way in has begun. */
  onRoom: () => void
  gl: boolean
  motion: boolean
  setMotion: (f: (m: boolean) => boolean) => void
  toggleEdition: () => void
  canEdition: boolean
  openDj: () => void
  openMusic: () => void
  openCredits: () => void
  openNews: () => void
  openStudio: () => void
  openNav?: () => void
  /** The editorial edition: a story is opened by the edition (src/ed/Edition.tsx), not scrolled to. */
  openStory?: (i: number) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const d = useDirector()
  /** Going through the door to the meditation room: the Menu goes quiet and waits (the approved door, 2026-12-19). */
  const [leaving, setLeaving] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current!
    const back = document.activeElement as HTMLElement | null
    el.showModal()
    audio.warmNames()
    return () => {
      el.close()
      back?.focus?.()
    }
  }, [])
  const goTo = (i: number, beat?: number) => (e: React.MouseEvent) => {
    const origin = originOf(e.currentTarget)
    onClose()
    if (!gl) return openStory ? openStory(i) : document.getElementById(CHAPTERS[i].id)?.scrollIntoView({ behavior: motion ? 'smooth' : 'auto' })
    if (i === d.to && beat !== undefined) setBeat(beat)
    else go(i, { origin, beat })
  }
  return (
    <dialog
      ref={ref}
      className={leaving ? 'menu is-leaving' : 'menu'}
      aria-label="Menu"
      onCancel={(e) => (e.preventDefault(), !leaving && onClose())}
      onClick={(e) => e.target === ref.current && !leaving && onClose()}
    >
      <div className="menu-inner">
        <button className="menu-close" onClick={onClose}>
          Close
        </button>
        <div className="menu-body">
        <ol className="menu-chapters">
          {CHAPTERS.map((ch, i) => (
            <li key={ch.id} style={{ ['--i' as string]: i }}>
              <button onClick={goTo(i)} aria-current={i === d.to ? 'step' : undefined} {...sayName(ch.id)}>
                <span className="menu-n">{pad(i + 1)}</span>
                <span className="menu-t">
                  {ch.nav}
                  {/* The newest story (the approved mockup): a small tag in the chapter's sandstone. */}
                  {ch.id === 'life' && (
                    <span className="menu-new">
                      <span className="sr-only">, </span>New story
                    </span>
                  )}
                </span>
              </button>
              {i === CHAPTER_INDEX.beginning && (
                <ol className="menu-worlds">
                  {ENVIRONMENTS.map((e, k) => (
                    <li key={e.id}>
                      <button onClick={goTo(i, ENVIRONMENT_STARTS[k])} {...sayName(e.id)}>
                        {e.name}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
        {/* The door to the meditation room (approved mockup, 2026-12-19): its own page, through the room's own light. */}
        <RoomDoor
          motion={motion}
          onLeave={() => {
            setLeaving(true)
            onRoom()
          }}
        />
        </div>
        <div className="menu-foot">
          <button className="is-news" onPointerEnter={() => void loadNews()} onClick={() => (onClose(), openNews())}>
            {NEWS.name}
          </button>
          {openNav && <button onClick={() => (onClose(), openNav())}>The navigation</button>}
          <a
            href="#gallery"
            onClick={(e) => {
              e.preventDefault()
              onClose()
              if (!gl) return document.querySelector('.collection')?.scrollIntoView({ behavior: motion ? 'smooth' : 'auto' })
              if (director.to === CHAPTER_INDEX.becoming) setBeat(Math.max(1, director.beat))
              else go(CHAPTER_INDEX.becoming, { beat: 1 })
            }}
          >
            The collection
          </a>
          <button data-sound-control="" onClick={() => (onClose(), openDj())}>
            NN DJ
          </button>
          <button data-sound-control="" onClick={() => (onClose(), openMusic())}>
            About the music
          </button>
          <Headphones />
          <Voice />
          <Narrator />
          <MusicVolume />
          {gl && (
            <button onClick={() => setPaused(!d.paused)} aria-pressed={d.paused}>
              {d.paused ? 'Resume the story' : 'Pause the story'}
            </button>
          )}
          <button onClick={() => setMotion((m) => !m)} aria-pressed={!motion}>
            Motion {motion ? 'on' : 'off'}
          </button>
          {canEdition && (
            <button onClick={() => (onClose(), toggleEdition())} aria-pressed={!gl}>
              {gl ? 'Editorial edition' : 'Exhibition'}
            </button>
          )}
          <button onClick={() => (onClose(), openStudio())}>Paint in watercolour</button>
          <button onClick={() => (onClose(), openCredits())}>Credits</button>
          {/* His professional work, a permanent destination (the artist, 2026-12-11). */}
          <a className="menu-link" href={NNDESIGN_URL} target="_blank" rel="noopener noreferrer">
            NN Design <Arrow /><span className="sr-only"> (opens in a new tab)</span>
          </a>
          <StudioLogo className="is-menu" />
          <p className="menu-credit">Music by Niels Nielsen</p>
        </div>
      </div>
    </dialog>
  )
}

function SoundPanel({ onClose }: { onClose: () => void }) {
  const a = useAudioState()
  const local = new URLSearchParams(location.search).get('audio') === 'local'
  return (
    <aside className="sound" aria-label="Sound">
      <div className="sound-head">
        <p className="eyeline">Sound</p>
        <button onClick={onClose}>Close ×</button>
      </div>
      <section>
        <h3>In the exhibition</h3>
        <p>
          {a.source
            ? `Playing ${a.source}, the artist’s own music. It plays on through every scene, one song into the next.`
            : a.enabled
              ? 'This scene’s track by Niels Nielsen has not been supplied yet. The strings sound when you touch them.'
              : 'Turn sound on for the music of Niels Nielsen: each scene has its own track.'}
        </p>
        <button className="sound-toggle" aria-pressed={a.enabled} onClick={() => (a.enabled ? a.disable() : void a.enable())}>
          Sound {a.enabled ? 'on' : 'off'}
        </button>
        <MusicVolume className="is-panel" />
        <Narrator className="is-panel" />
        {local && (
          <label className="sound-file">
            Rehearse with a recording on this computer (it stays on this computer)
            <input
              type="file"
              accept="audio/*"
              onChange={async (e) => {
                const f = e.currentTarget.files?.[0]
                if (!f) return
                await a.enable()
                a.loadLocalFile(f)
              }}
            />
          </label>
        )}
      </section>
      <section>
        <h3>{SPOTIFY.title}</h3>
        <p>{SPOTIFY.note}</p>
        <iframe
          title={SPOTIFY.title}
          src={SPOTIFY.src}
          height="352"
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        />
      </section>
    </aside>
  )
}

/**
 * One collection work, whole, in an accessible dialog. Shown at most at its
 * native pixels (never enlarged): the web copies from the studio site are
 * small, and are shown small rather than soft. Arrows step through the
 * collection; Escape closes and returns focus.
 */
/** The enlarged work may show at up to twice its natural size (the artist asked for it large). */
const VIEW_SCALE = 2

/** The story's works, in story order, for the viewer opened from a chapter. */
const STORY_VIEW: ArtworkId[] = WORKS.flatMap((w) => (w.chapter === 'create' ? [w.art, 'nirvana' as ArtworkId] : w.chapter === 'believe' ? [w.art, 'lion' as ArtworkId] : [w.art]))
type Viewing = { ids: readonly ArtworkId[]; k: number; from?: DOMRect }
const EASE = 'cubic-bezier(0.7, 0, 0.18, 1)'

function Viewer({ ids, index, from, onIndex, onClose, live }: { ids: readonly ArtworkId[]; index: number; from?: DOMRect; onIndex: (k: number) => void; onClose: () => void; live: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const art = useRef<HTMLDivElement>(null)
  const first = useRef(index)
  const closing = useRef(false)
  const id = ids[index]
  const a = ARTWORKS[id]
  const n = ids.length
  /** The work flies between its place in the scene and the viewer (FLIP). */
  const fly = (out: boolean): Promise<unknown> => {
    const el = art.current
    const d = ref.current
    if (!el || !d || prefersReducedMotion()) return Promise.resolve()
    const r = el.getBoundingClientRect()
    const fade = d.querySelectorAll('.viewer-veil, figcaption, .viewer-controls')
    const back = !out || index === first.current
    const at = from && back && r.width > 0
      ? `translate(${from.left + from.width / 2 - (r.left + r.width / 2)}px, ${from.top + from.height / 2 - (r.top + r.height / 2)}px) scale(${from.width / r.width}, ${from.height / r.height})`
      : 'scale(0.94)'
    const frames = [{ transform: at, opacity: from && back ? 1 : 0 }, { transform: 'none', opacity: 1 }]
    const o = { duration: out ? 560 : 820, easing: EASE, fill: 'both' as const, direction: out ? ('reverse' as const) : ('normal' as const) }
    fade.forEach((f, i) => f.animate([{ opacity: 0 }, { opacity: 1 }], { ...o, duration: out ? 420 : 640, delay: out ? 0 : i ? 380 : 0 }))
    return el.animate(frames, o).finished
  }
  const close = () => {
    if (closing.current) return
    closing.current = true
    void fly(true).then(onClose, onClose)
  }
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const back = document.activeElement as HTMLElement | null
    el.showModal()
    // Only on open: later works cross-fade in place.
    void fly(false)
    return () => {
      el.close()
      back?.focus()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <dialog
      ref={ref}
      className="viewer"
      style={{ '--work-a': PALETTES[id].colors[0], '--work-b': PALETTES[id].colors[1] } as CSSProperties}
      data-own-keys=""
      aria-label={`Work ${index + 1} of ${n}`}
      onCancel={(e) => (e.preventDefault(), close())}
      onClick={(e) => (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('viewer-veil')) && close()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onIndex((index + 1) % n)
        if (e.key === 'ArrowLeft') onIndex((index + n - 1) % n)
      }}
    >
      <div className="viewer-veil" />
      <figure>
        <div className="viewer-art" ref={art}>
          <img
            src={ART_BASE + a.file}
            alt={a.alt}
            style={{ '--nw': `${a.width * VIEW_SCALE}px`, '--nh': `${a.height * VIEW_SCALE}px`, '--ar': `${a.width / a.height}` } as CSSProperties}
          />
          {/* The work, alive at full size (gl/LiveArt.tsx); the still stays beneath. */}
          {live && (
            <Suspense fallback={null}>
              <LiveArt key={id} art={id} />
            </Suspense>
          )}
        </div>
        <figcaption>
          <span>Niels Nielsen · work {index + 1} of {n}</span>
          {/* a work with its own clip has no line here (his word, 2026-12-20 and 21): its room is kept, so the work does
              not move as the viewer steps on to one that has */}
          {live &&
            (motionOf(id) ? (
              <span className="viewer-motion is-blank" aria-hidden="true">
                {'\u00a0'}
              </span>
            ) : (
              <span className="viewer-motion">{motionLine(id)}</span>
            ))}
          {/* the words keep their underline, his nnart.co logo stands after them */}
          <a className="viewer-studio" href={STUDIO_URL} target="_blank" rel="noreferrer">
            <span className="viewer-studio-words">More at the studio</span> <StudioSign />
          </a>
        </figcaption>
      </figure>
      <div className="viewer-controls">
        <button onClick={() => onIndex((index + n - 1) % n)} aria-label="Previous work">
          ←
        </button>
        <button onClick={() => onIndex((index + 1) % n)} aria-label="Next work">
          →
        </button>
        <button onClick={close} className="viewer-close">
          Close
        </button>
      </div>
    </dialog>
  )
}

/** A review build may open on the editorial edition, the exhibition still a tap away in place (VITE_START=editorial;
 * a link's own ?gl= still decides). The site's own build leaves it unset. */
const START_EDITORIAL = import.meta.env.VITE_START === 'editorial' && !/[?&]gl=/.test(location.search)

/** Whether the House of Light can stand at the way in: his first page, WebGL 2 on a graphics chip (`?gl=force` or
    `?house=` for QA), also where a link asked for the edition by name. */
function houseOpens(webgl: boolean, reason?: string) {
  const q = new URLSearchParams(location.search)
  if (q.get('gate') === 'off' || q.get('house') === 'off') return false
  return webgl || (reason === 'disabled by ?gl=off' && probeWebGL(q.has('house')).ok)
}

function App() {
  const root = useRef<HTMLElement>(null)
  const [caps] = useState(detectCapabilities)
  const [mode, setMode] = useState<Mode>(caps.webgl && !START_EDITORIAL ? 'gl' : 'editorial')
  /** The site opened on the editorial edition: its opening plays over it (ed/Opening.tsx; the artist's choice,
      2026-12-21: "1 · On black, gold"), once. Never when the visitor comes to the edition from the exhibition. */
  const [openedOnEdition] = useState(mode === 'editorial')
  const [edOpening, setEdOpening] = useState(openedOnEdition)
  /** The House of Light (house/House.tsx): the way into both editions, where the site opens on its first page (a link
      into a story goes straight there; in the exhibition #film is the way in itself) and WebGL 2 runs. `inside`: it has the screen; after its drop the wheel does,
      and only its light is left. */
  const [house, setHouse] = useState<HouseKind | null>(() => ((!LINKED || (LINKED.index === 0 && mode === 'gl')) && houseOpens(caps.webgl, caps.reason) ? houseKind(!prefersReducedMotion()) : null))
  const [inside, setInside] = useState(!!house)
  /** The stage waits until the house has given its memory back; the ring's own song, until the entrance's has had its say. */
  const [stageOn, setStageOn] = useState(!house)
  const [navSong, setNavSong] = useState(!house)
  /** The stage's falls of the last minute, how many it has had, and the one it is being built again after (onStageFailure). */
  const falls = useRef<number[]>([])
  const [fell, setFell] = useState(0)
  const [again, setAgain] = useState(0)
  const songTimer = useRef(0)
  const [held, setHeld] = useState(openedOnEdition)
  /** The edition's curtain (his logo being drawn) is still down. */
  const [curtained, setCurtained] = useState(openedOnEdition)
  const [notice, setNotice] = useState<string | undefined>(caps.webgl ? undefined : caps.reason)
  const [motion, setMotion] = useState(() => !prefersReducedMotion())
  const [soundOpen, setSoundOpen] = useState(false)
  const [djOpen, setDjOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  /** On the way into the meditation room: the stage behind the Menu rests, so the door's light has the screen's whole
   * graphics power for the way in (the approved door, 2026-12-19). */
  const [toRoom, setToRoom] = useState(false)
  // Back from the meditation room (its Leave, or the browser's Back) to this page as it was left: the Menu closed and
  // the sound back (the approved door, 2026-12-19). A page loaded afresh opens as any visit does.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => {
      const root = document.documentElement
      if (!e.persisted || !root.classList.contains('left-for-room')) return
      root.classList.remove('left-for-room')
      setMenuOpen(false)
      setToRoom(false)
      audio.back()
    }
    addEventListener('pageshow', back)
    return () => removeEventListener('pageshow', back)
  }, [])
  const [creditsOpen, setCreditsOpen] = useState(false)
  /** The newsletter's own page (src/news/), opened from a Menu or the end of the exhibition. */
  const [newsOpen, setNewsOpen] = useState(false)
  /** The editorial edition: where it opens (a link, or the chapter the exhibition was showing) and what it answers. */
  const edStart = useRef<Start | null>(LINKED)
  const edApi = useRef<EdApi | null>(null)
  /** The navigation (Navigator.tsx): after the opening, and from the Menu. */
  const [navOpen, setNavOpen] = useState(false)
  const closeNav = useCallback(() => setNavOpen(false), [])
  const navUp = useRef(false)
  useEffect(() => void (navUp.current = navOpen), [navOpen])
  /** The watercolour studio, open on a drawing (or closed). */
  const [studio, setStudio] = useState<PageId | null>(null)
  const [ready, setReady] = useState(!caps.webgl)
  // The opening logo is drawn whole before the curtain lifts (CURTAIN_HOLD, 4.6 s), counted from when the curtain is
  // shown: the exhibition's first page, or the moment a visitor comes to it from the edition in place.
  const [marked, setMarked] = useState(!caps.webgl || !motion0())
  useEffect(() => {
    if (marked || mode !== 'gl') return
    const id = window.setTimeout(() => setMarked(true), CURTAIN_HOLD * 1000)
    return () => window.clearTimeout(id)
  }, [marked, mode])
  // The masthead's logo is drawn as the page arrives: as the curtain's last edge leaves the top bar (App.css
  // .curtain: it rolls up from the foot over 0.15 s + 1.2 s), once; at once if motion is turned on later.
  const [barPlay, setBarPlay] = useState(0)
  const arrived = mode === 'gl' && ready && marked && !inside
  const arrivedAt = useRef(0)
  useEffect(() => {
    if (!arrived) return
    if (!arrivedAt.current) arrivedAt.current = performance.now()
    if (!motion || barPlay) return
    const id = window.setTimeout(() => setBarPlay(1), Math.max(0, 1000 - (performance.now() - arrivedAt.current)))
    return () => window.clearTimeout(id)
  }, [arrived, motion, barPlay])
  // The seal's drawing planned at idle while the curtain is up, so its first drawing starts without a pause (a
  // level's first plan takes some milliseconds: mark/Reveal.tsx warm). The cards plan theirs in ChapterCard.
  useEffect(() => {
    if (mode !== 'gl' || !motion) return
    const plan = () => warm('Tablet', 'seal')
    const idle = window.requestIdleCallback?.(plan) ?? window.setTimeout(plan, 1200)
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
    }
  }, [mode, motion])
  const [tier, setTier] = useState<QualityTier>(caps.tier)
  const [host, setHost] = useState<HTMLElement | null>(null)
  const d = useDirector()
  const sound = useAudioState()

  // The story is scored: the visitor's first tap, click or key anywhere starts the
  // sound (browsers allow audio only from a gesture). The sound controls handle
  // their own clicks, and a visitor who turned sound off is never overruled.
  useEffect(() => {
    const start = (e: Event) => {
      if ((e.target as Element | null)?.closest?.('[data-sound-control]')) return
      if (audio.declined) return
      if (!audio.enabled) void audio.enable()
      else if (audio.blocked) audio.retry()
    }
    const kinds = ['pointerup', 'keydown', 'touchend'] as const
    kinds.forEach((k) => window.addEventListener(k, start, { capture: true }))
    return () => kinds.forEach((k) => window.removeEventListener(k, start, { capture: true }))
  }, [])
  const gl = mode === 'gl'
  const [viewing, setViewing] = useState<Viewing | null>(null)
  /** Which movement of Still becoming is in view: 0 = the story works, 1–4 = collection bays. */
  const bay = d.to === CHAPTER_INDEX.becoming ? d.beat : 0
  /** Chapter II: which passage (beat) and which environment is in view. */
  const step = d.to === CHAPTER_INDEX.beginning ? d.beat : 0
  const env = CHAPTER_II_STEPS[step].env
  /** Chapter III's design chapter: which beat is in view. */
  const designBeat = d.to === CHAPTER_INDEX.design ? d.beat : 0
  /** Chapter V: which beat and scene is in view. */
  const breakingBeat = d.to === CHAPTER_INDEX.breaking ? d.beat : 0
  const brk = BREAKING_STEPS[breakingBeat]
  /** Chapter IV, I believe: which beat and scene is in view. */
  const faithBeat = d.to === CHAPTER_INDEX.believe ? d.beat : 0
  const fth = FAITH_STEPS[faithBeat]
  /** Chapter VI, The Life I Am Still Becoming: which beat and section is in view. */
  const lifeBeat = d.to === CHAPTER_INDEX.life ? d.beat : 0
  const lif = LIFE_STEPS[lifeBeat]
  useLayoutEffect(() => setHost(root.current), [])

  director.reduced = !motion

  // Follow the OS-level reduced-motion preference live.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setMotion(!mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Where the exhibition starts: a deep link, or the House of Light and then the navigation (with motion off, over the
  // Awakening).
  // The editorial edition opens itself (src/ed/Edition.tsx).
  useEffect(() => {
    if (!gl) return
    const target = initialChapter()
    if (target && !(house && target.index === 0)) go(target.index, { instant: true, beat: target.beat })
    else if (!house) {
      if (!motion) go(CHAPTER_INDEX.awakening, { instant: true })
      setNavOpen(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Opening film, chosen on the ring or in the Menu: the whole way in again.
  useEffect(() => {
    if (!gl) return
    return on('change', (to) => {
      if (to !== 0 || !houseOpens(caps.webgl, caps.reason)) return
      window.clearTimeout(songTimer.current)
      setInside(true)
      setNavSong(false)
      setStageOn(false)
      setHouse(director.reduced ? 'still' : 'full')
    })
  }, [gl, caps])

  // The stage, once the house has gone, or at once if the visitor is already on the way into a story.
  useEffect(() => {
    if (stageOn || inside || again) return
    if (gl && d.to !== 0 && !director.reduced) {
      setHouse(null)
      return setStageOn(true)
    }
    if (house) return
    const id = window.setTimeout(() => setStageOn(true), 1200)
    return () => window.clearTimeout(id)
  }, [stageOn, inside, house, d.to, gl, again])

  /** The house's doors stand, or never will. */
  const houseReady = useCallback(() => {
    if (caps.webgl && !START_EDITORIAL) setReady(true)
  }, [caps])
  /** The drop: the wheel takes the page, and the entrance's song plays on under it to 45 s. */
  const houseDrop = useCallback(
    (skipped: boolean, white: boolean) => {
      setInside(false)
      setHeld(false)
      if (!white && director.reduced && director.to === 0) go(CHAPTER_INDEX.awakening, { instant: true })
      audio.entered(false)
      window.clearTimeout(songTimer.current)
      songTimer.current = window.setTimeout(() => (white ? audio.entered(true) : setNavSong(true)), skipped ? 0 : 16500)
      if (!white) setNavOpen(true)
    },
    [],
  )

  // Gestures drive the director only in the exhibition edition.
  useEffect(() => {
    if (!gl || !root.current) return
    const offGlide = bindGlide(root.current)
    const offInput = bindInput(root.current)
    return () => (offGlide(), offInput())
  }, [gl])

  // Pointer, normalised, for every scene's interaction model.
  useEffect(() => {
    if (!gl) return
    const el = root.current!
    const onMove = (e: PointerEvent) => {
      stage.pointer.x = (e.clientX / innerWidth) * 2 - 1
      stage.pointer.y = -((e.clientY / innerHeight) * 2 - 1)
      stage.pointer.active = true
      if (stage.pointer.down) {
        stage.drag.x += e.movementX / innerWidth
        stage.drag.y += e.movementY / innerHeight
      }
      stage.lastMove = performance.now()
      stage.awakeUntil = stage.lastMove + 1500
    }
    const onDown = (e: PointerEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('button, a, input, iframe, .sound')) return
      stage.pointer.down = true
    }
    const onUp = () => (stage.pointer.down = false)
    const onLeave = () => (stage.pointer.active = false)
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [gl])

  // The soundtrack follows the director's cues.
  // Each scene's music follows the director, and the playback control holds it.
  useEffect(
    () =>
      subscribe(() => {
        audio.followChapter(director.to)
        audio.followScene(director.to)
        audio.hold(director.paused)
      }),
    [],
  )

  // The narrator reads each passage of the exhibition as it arrives
  // (content/narration.ts; off unless chosen), and the next waits for it.
  // Not under the navigation: there the guide's voice speaks (GuideVoice.tsx).
  const narrator = useSyncExternalStore(audio.subscribe, () => audio.narratorOn)
  useEffect(() => {
    if (!gl) return
    if (d.busy || d.paused || navOpen) return audio.narrate(null)
    const sec = document.querySelector(`section.chapter[data-chapter="${CHAPTERS[d.to]?.id}"]`)
    const el = [...(sec?.querySelectorAll(NARRATED) ?? [])].find((e) => e.classList.contains('is-current'))
    audio.narrate(spokenText(el))
  }, [gl, d.to, d.beat, d.busy, d.paused, narrator, navOpen])
  useEffect(() => () => audio.narrate(null), [gl])
  // In the editorial edition it reads the passage held in the middle of the
  // screen, once the reader has settled on it.
  useEffect(() => {
    const el = root.current
    if (gl || !el) return
    let t = 0
    const on = (e: Event) => {
      const text = (e as CustomEvent<{ text?: string | null }>).detail.text ?? null
      window.clearTimeout(t)
      t = window.setTimeout(() => audio.narrate(text), 450)
    }
    el.addEventListener('ed-where', on)
    return () => {
      window.clearTimeout(t)
      el.removeEventListener('ed-where', on)
    }
  }, [gl])

  // Chapter II reads itself at a calm pace while playing: each passage stays
  // for its reading time, then the next one comes. The playback control
  // holds it; every gesture still works. In every chapter that reads itself,
  // a passage's time is counted once the curtain has lifted (`arrived`), so a
  // link straight into a story, or a reload in one, keeps its first passage.
  useEffect(() => {
    if (!gl || !arrived || d.to !== CHAPTER_INDEX.beginning || d.busy || d.paused) return
    if (d.beat >= CHAPTER_II_STEPS.length - 1) return
    const id = window.setTimeout(() => advance(CHAPTER_INDEX.beginning, d.beat), readingTime(CHAPTER_II_STEPS[d.beat]) * 1000)
    return () => window.clearTimeout(id)
  }, [gl, arrived, d.to, d.beat, d.busy, d.paused])

  // Chapter V reads itself the same way, more slowly ("do not rush the
  // conclusion"); its last beat stays until the visitor moves on.
  useEffect(() => {
    if (!gl || !arrived || d.to !== CHAPTER_INDEX.breaking || d.busy || d.paused) return
    if (d.beat >= BREAKING_STEPS.length - 1) return
    const id = window.setTimeout(() => advance(CHAPTER_INDEX.breaking, d.beat), breakingTime(BREAKING_STEPS[d.beat]) * 1000)
    return () => window.clearTimeout(id)
  }, [gl, arrived, d.to, d.beat, d.busy, d.paused])

  // I believe reads itself the same way, slowly; its last beat stays.
  useEffect(() => {
    if (!gl || !arrived || d.to !== CHAPTER_INDEX.believe || d.busy || d.paused) return
    if (d.beat >= FAITH_STEPS.length - 1) return
    const id = window.setTimeout(() => advance(CHAPTER_INDEX.believe, d.beat), faithTime(FAITH_STEPS[d.beat]) * 1000)
    return () => window.clearTimeout(id)
  }, [gl, arrived, d.to, d.beat, d.busy, d.paused])

  // The Life I Am Still Becoming reads itself the same way, at The Breaking's pace; its last beat stays.
  useEffect(() => {
    if (!gl || !arrived || d.to !== CHAPTER_INDEX.life || d.busy || d.paused) return
    if (d.beat >= LIFE_STEPS.length - 1) return
    const id = window.setTimeout(() => advance(CHAPTER_INDEX.life, d.beat), lifeTime(LIFE_STEPS[d.beat]) * 1000)
    return () => window.clearTimeout(id)
  }, [gl, arrived, d.to, d.beat, d.busy, d.paused])

  // Beyond the Interface reads itself the same way; the design system, the
  // directory and the gateway wait for the visitor (designTime null).
  useEffect(() => {
    if (!gl || !arrived || d.to !== CHAPTER_INDEX.design || d.busy || d.paused) return
    if (d.beat >= DESIGN_STEPS.length - 1) return
    const t = designTime(DESIGN_STEPS[d.beat])
    if (t === null) return
    // While the visitor is using what stands here, it stays: ten seconds after the last touch it moves on.
    let id = 0
    const wait = (ms: number) => {
      id = window.setTimeout(() => {
        const left = hand.touched ? hand.touched + 10000 - performance.now() : 0
        if (left > 0) wait(left)
        else advance(CHAPTER_INDEX.design, d.beat)
      }, ms)
    }
    wait(t * 1000)
    return () => window.clearTimeout(id)
  }, [gl, arrived, d.to, d.beat, d.busy, d.paused])

  // The air of each world follows the story at once, even while the stage
  // draws no frames, so one world's sound never lingers in the next.
  useEffect(() => audio.followAmbience(), [d.to, d.beat])

  // Chapter V's sound: the mellow songs, the heartbeat, the drone and the hits on each card.
  useEffect(() => {
    breakingSound.follow(d.to === CHAPTER_INDEX.breaking ? BREAKING_STEPS[d.beat] : null, d.beat)
  }, [d.to, d.beat])

  // The gallery opens on Future Visions (the artist, 2026-12-10), crossfading
  // from whatever is playing; elsewhere the programme runs free again.
  const inGallery = d.to === CHAPTER_INDEX.becoming
  useEffect(() => {
    if (inGallery) audio.keepTo(GALLERY_MUSIC)
    else if (d.to === CHAPTER_INDEX.believe) audio.keepTo(FAITH_MUSIC)
    else if (d.to !== CHAPTER_INDEX.breaking) audio.keepTo(null)
    // I believe and The Breaking: the music at 50% (the artist, 2026-12-12), sacred and intense.
    audio.setPlace(d.to === CHAPTER_INDEX.believe || d.to === CHAPTER_INDEX.breaking ? 0.5 : null)
  }, [inGallery, d.to])

  // Preload: when a scene settles, warm the images of the scenes it leads to. Only in the exhibition: the edition
  // shows these works only in Still becoming's gallery, and on a phone they held its stories' own pictures behind
  // as many as 63 files (17 MB) at every story it went into (measured 2026-12-21).
  useEffect(() => {
    if (!gl) return
    return on('arrive', (i) => {
      for (const id of SCENES[CHAPTERS[i].id].preload) for (const file of imagesOf(id)) new Image().src = ART_BASE + file
    })
  }, [gl])

  // Never hold the audience behind the curtain: if the stage is slow, open anyway (counted from when the exhibition
  // is shown: a visitor may come to it from the edition in place, and the curtain then waits for the stage too).
  useEffect(() => {
    if (ready || mode !== 'gl') return
    const id = window.setTimeout(() => setReady(true), 7000)
    return () => window.clearTimeout(id)
  }, [ready, mode])

  const onStageReady = useCallback(() => setReady(true), [])
  /**
   * The stage fell: the phone took its graphics back (a call, another app, too much at once), or the drawing itself
   * failed. The page stays as it is, its words and its wheel standing on the chapter's ground, and the stage is built
   * again behind them, lighter. Only if it falls three times in a minute inside a story does the story go on in the
   * editorial edition; never on the wheel, where nothing of the stage is seen (2026-12-22, his iPhone: "after Inteo ends
   * it goes to a back screen then the editorial version of the site loads").
   */
  const onStageFailure = useCallback((reason: string) => {
    console.warn('[BECOMING] The stage fell:', reason)
    const now = performance.now()
    falls.current = [...falls.current.filter((t) => now - t < 60000), now]
    setStageOn(false)
    setFell((n) => n + 1)
    if (falls.current.length > 2 && !navUp.current) {
      edStart.current = { index: director.to, beat: director.beat }
      setMode('editorial')
      setNotice(reason)
      return setReady(true)
    }
    setAgain(falls.current.length)
  }, [])
  // …and built again: once the page is in view, after a breath; after three falls on the wheel, once a story is chosen
  const wait = again > 2 && navOpen
  useEffect(() => {
    if (!again || wait) return
    let id = 0
    const build = () => {
      window.clearTimeout(id)
      if (document.hidden) return
      id = window.setTimeout(() => {
        setAgain(0)
        setStageOn(true)
      }, 500 * again)
    }
    build()
    document.addEventListener('visibilitychange', build)
    return () => {
      window.clearTimeout(id)
      document.removeEventListener('visibilitychange', build)
    }
  }, [again, wait])

  useChapterText(root, gl, motion)

  // Either way, the visitor arrives at the chapter they were in.
  const toggleEdition = () => {
    if (!caps.webgl) return
    if (gl) edStart.current = { index: d.to, beat: d.beat }
    setMode((m) => (m === 'gl' ? 'editorial' : 'gl'))
    setNotice(undefined)
  }

  // From the editorial edition back to the exhibition, at the story and passage being read (the artist, 2026-12-11:
  // "make it easy … to switch back").
  const forcedOff = /[?&]gl=(off|0)\b/.test(location.search)
  const toExhibition = () => {
    const w = edApi.current?.where() ?? { index: null, beat: 0 }
    const at = w.index !== null && w.index > 0 ? w.index : null
    const hash = at === null ? '' : `#${CHAPTERS[at].id}${w.beat > 0 ? `-${w.beat + 1}` : ''}`
    if (!caps.webgl) {
      location.href = location.pathname + hash
      return
    }
    setMode('gl')
    setNotice(undefined)
    scrollTo(0, 0)
    if (at !== null) {
      history.replaceState(null, '', hash)
      go(at, { instant: true, beat: w.beat })
    }
  }

  const visible = (i: number) => !gl || i === d.to || (d.busy && i === d.from)
  const sectionProps = (i: number) => ({
    'data-chapter': CHAPTERS[i].id,
    className: `chapter ch-${CHAPTERS[i].id}${visible(i) ? ' is-on' : ''}`,
    inert: gl && i !== d.to ? true : undefined,
    style: palette(CHAPTERS[i]),
    id: CHAPTERS[i].id,
  })

  const cue = (i: number) =>
    CHAPTERS[i].interaction && (
      <p className="cue gl-only" data-wipe="">
        {CHAPTERS[i].interaction}
      </p>
    )

  // the sign-up at the end of the exhibition comes once its words have, and leaves with them
  const newsHere = gl && d.to === CHAPTER_INDEX.becoming && bay === 0 && !d.busy ? ' is-in' : ''

  const current = CHAPTERS[d.to]
  // His mark as a seal pressed into the work on screen (the artist,
  // 2026-12-11: "make my logo animated through the entire website … so it
  // actually integrates into my art"): the Awakening, the story chapters and
  // The Breaking's works, never the design chapter or the navigation.
  const sealArt =
    d.to === CHAPTER_INDEX.awakening
      ? 'color'
      : d.to === CHAPTER_INDEX.breaking
        ? artOf(brk)
        : d.to === CHAPTER_INDEX.believe
          ? faithArtOf(fth)
          : WORKS.some((w) => CHAPTER_INDEX[w.chapter] === d.to)
          ? `${d.to}-${d.beat >= 1 ? 1 : 0}`
          : null
  // The guide takes the colour of the story on screen (content/tone.ts).
  const storyWork = WORKS.find((w) => CHAPTER_INDEX[w.chapter] === d.to)
  const guideTone =
    d.to === CHAPTER_INDEX.beginning
      ? WORLD_TONE[env]
      : d.to === CHAPTER_INDEX.breaking
        ? toneOf(artOf(brk))
        : d.to === CHAPTER_INDEX.life
          ? CHAPTERS[CHAPTER_INDEX.life].palette.accent
        : d.to === CHAPTER_INDEX.believe
          ? (toneOf(faithArtOf(fth)) ?? '#f2a93b')
          : d.to === CHAPTER_INDEX.awakening
          ? toneOf('color')
          : storyWork
            ? toneOf(SECOND[storyWork.chapter] && d.beat >= 1 ? SECOND[storyWork.chapter]!.art : storyWork.art)
            : null
  const className = [gl ? 'is-gl' : 'is-editorial', motion ? 'motion' : 'still', ready && marked ? 'is-ready' : ''].join(' ')

  // The edition's Menu is fetched while the edition settles, so it opens at once.
  useEffect(() => {
    if (gl) return
    const id = window.setTimeout(() => void loadEdMenu(), 2500)
    return () => window.clearTimeout(id)
  }, [gl])

  // The editorial edition (the approved boards, 2026-12-19): its own page (src/ed/), the dialogs shared with the
  // exhibition. The same <main> stays mounted either way, so the stage's event source holds.
  if (!gl)
    return (
      <main ref={root} className={`is-ed ${motion ? 'motion' : 'still'}`}>
        <Suspense fallback={null}>
          <Edition
            held={held}
            barDelay={openedOnEdition ? 700 : 200}
            bloomAt={house || !stageOn ? -1 : openedOnEdition ? OPENING_DRAWN : 900}
            motion={motion}
            paused={menuOpen || creditsOpen || newsOpen || !!studio || soundOpen || djOpen || held}
            start={edStart.current}
            root={root}
            api={edApi}
            menuOpen={menuOpen}
            onMenu={() => setMenuOpen(true)}
            onExhibition={caps.webgl || forcedOff ? toExhibition : undefined}
            onStudio={() => setStudio(PAGES[0])}
          />
        </Suspense>
        {house && (
          <House
            kind={house}
            white
            covered={curtained}
            ring={() => edApi.current?.ring() ?? null}
            onReady={houseReady}
            onWheel={() => setHeld(false)}
            onDrop={(skipped) => houseDrop(skipped, true)}
            onDone={() => setHouse(null)}
          />
        )}
        {edOpening && (
          <Opening
            motion={motion}
            onArrive={() => {
              setCurtained(false)
              if (!house) setHeld(false)
            }}
            onDone={() => setEdOpening(false)}
          />
        )}
        {soundOpen && <SoundPanel onClose={() => setSoundOpen(false)} />}
        {djOpen && (
          <Suspense fallback={null}>
            <DjPlayer onClose={() => setDjOpen(false)} />
          </Suspense>
        )}
        {menuOpen && (
          <Suspense fallback={null}>
            <EdMenu
              onClose={() => setMenuOpen(false)}
              motion={motion}
              setMotion={setMotion}
              current={edApi.current?.where().index ?? null}
              onChoose={(i, covered) => edApi.current?.open(i, covered)}
              onWheel={() => edApi.current?.wheel()}
              onCollection={() => edApi.current?.open(CHAPTER_INDEX.becoming)}
              onExhibition={caps.webgl || forcedOff ? toExhibition : undefined}
              openDj={() => (setSoundOpen(false), setDjOpen(true))}
              openMusic={() => (setDjOpen(false), setSoundOpen(true))}
              openCredits={() => setCreditsOpen(true)}
              openNews={() => setNewsOpen(true)}
              onRoom={() => setToRoom(true)}
            />
          </Suspense>
        )}
        {newsOpen && (
          <Suspense fallback={null}>
            <NewsletterPage edition motion={motion} onClose={() => setNewsOpen(false)} />
          </Suspense>
        )}
        {(creditsOpen || studio) && (
          <Suspense fallback={null}>
            {creditsOpen && <Credits onClose={() => setCreditsOpen(false)} motion={motion} />}
            {studio && <Watercolour start={studio} onClose={() => setStudio(null)} />}
          </Suspense>
        )}
      </main>
    )

  return (
    <main
      ref={root}
      className={className}
      data-quality={QUALITY[tier].name}
      data-env={gl && d.to === CHAPTER_INDEX.beginning ? ENVIRONMENTS[env].type : undefined}
      style={gl ? palette(current) : undefined}
    >
      {/* The opening: his logo revealed by line draw, then the light travels round it until the stage is ready. No
          glitch on his logo (the artist, 2026-12-20: "Don't want glitchy affect for the logo"). */}
      <Curtain motion={motion} up={!(ready && marked)} />

      {gl && house && (
        <House
          kind={house}
          white={false}
          covered={!(ready && marked)}
          ring={() => {
            const l = layoutOf(innerWidth, innerHeight)
            return { x: l.cx, y: l.cy, r: 300 * l.K, turn: 0 }
          }}
          onReady={houseReady}
          onWheel={() => {}}
          onDrop={(skipped) => houseDrop(skipped, false)}
          onDone={() => setHouse(null)}
        />
      )}

      {gl && host && stageOn && (
        <div className="stage" aria-hidden="true">
          <Suspense fallback={null}>
            <Stage
              tier={Math.max(0, caps.tier - fell) as QualityTier}
              reduced={!motion}
              rest={toRoom || !!house}
              eventSource={host}
              onReady={onStageReady}
              onFailure={onStageFailure}
              onTierChange={setTier}
            />
          </Suspense>
        </div>
      )}

      {/* the top bar's ink is the chapter's (palette), cream in Chapter II's lit worlds (App.css [data-env]); where it is
          light the ground is dark, and his logo is in his white (is-gold turns its metal on; Reveal.tsx, `white`) */}
      <header className={gl && (d.to === CHAPTER_INDEX.beginning || lightInk(current.palette.ink)) ? 'masthead is-gold' : 'masthead'}>
        <a href="#awakening" onClick={(e) => (gl ? (e.preventDefault(), go(1)) : undefined)}>
          {/* His mark, drawn as the page arrives (mark/Reveal.tsx), then alive: a light travels round it. Upright, so
              BNN always reads (the mark before his letters turned a third of a turn with every chapter). */}
          <Reveal className="brand-mark" detail="Mobile" cut="bar" play={barPlay} motion={motion}>
            <Layer className="bm-light" />
          </Reveal>
          <span>Niels Nielsen / BECOMING</span>
        </a>
        <div className="masthead-controls">
          {/* And the other way, in plain sight (the artist, 2026-12-11, on his phone: "editorial button isn't showing"). */}
          {gl && caps.webgl && (
            <button className="edition-switch" onClick={toggleEdition}>
              Editorial<span className="sr-only"> edition: the whole story to read and scroll</span>
            </button>
          )}
          <button
            data-sound-control=""
            className={`sound-switch${sound.enabled && !sound.blocked ? ' is-on' : ''}`}
            onClick={() => (sound.enabled ? (sound.blocked ? sound.retry() : sound.disable()) : void sound.enable())}
            aria-pressed={sound.enabled && !sound.blocked}
            aria-label="Sound"
          >
            <span className="bars" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="sound-word">{sound.enabled && !sound.blocked ? 'Sound' : sound.blocked ? 'Tap for sound' : 'Sound off'}</span>
          </button>
          {sound.enabled && !sound.blocked && <MusicVolume className="is-masthead" />}
          <button className="menu-open" onClick={() => setMenuOpen(true)} aria-expanded={menuOpen} aria-haspopup="dialog">
            <span className="menu-word">Menu</span>
            <span className="burger" aria-hidden="true">
              <i />
              <i />
            </span>
          </button>
        </div>
      </header>

      {soundOpen && <SoundPanel onClose={() => setSoundOpen(false)} />}
      {djOpen && (
        <Suspense fallback={null}>
          <DjPlayer onClose={() => setDjOpen(false)} />
        </Suspense>
      )}

      {menuOpen && (
        <Menu
          onClose={() => setMenuOpen(false)}
          gl={gl}
          motion={motion}
          setMotion={setMotion}
          toggleEdition={toggleEdition}
          canEdition={caps.webgl}
          openDj={() => (setSoundOpen(false), setDjOpen(true))}
          openMusic={() => (setDjOpen(false), setSoundOpen(true))}
          openCredits={() => setCreditsOpen(true)}
          openNews={() => setNewsOpen(true)}
          openStudio={() => setStudio(PAGES[0])}
          openNav={gl ? () => setNavOpen(true) : undefined}
          onRoom={() => setToRoom(true)}
        />
      )}
      {newsOpen && (
        <Suspense fallback={null}>
          <NewsletterPage edition={false} motion={motion} onClose={() => setNewsOpen(false)} />
        </Suspense>
      )}
      {(creditsOpen || studio) && (
        <Suspense fallback={null}>
          {creditsOpen && <Credits onClose={() => setCreditsOpen(false)} motion={motion} />}
          {studio && <Watercolour start={studio} onClose={() => setStudio(null)} />}
        </Suspense>
      )}

      {gl && sealArt && !navOpen && !menuOpen && !viewing && <Seal key={`${d.to}-${sealArt}`} tone={guideTone ?? current.palette.accent} motion={motion} arrived={arrived} />}
      {gl && <ChapterCard enabled={motion} />}
      {gl && <Navigator open={navOpen} motion={motion} soundOn={sound.enabled && !sound.blocked} song={navSong} onClose={closeNav} />}
      {gl && <ChapterReel still={!motion} onSkip={() => setNavOpen(true)} />}
      {gl && (
        <Guide
          active={(d.to !== 0 || navOpen) && !menuOpen && !creditsOpen && !newsOpen && !studio && !viewing && !soundOpen && !djOpen}
          atNav={navOpen}
          tone={guideTone}
          atFilm={d.to === 0}
          motion={motion}
          soundOn={sound.enabled && !sound.blocked}
          place={d.to === CHAPTER_INDEX.beginning ? ENVIRONMENTS[env].name : d.to === CHAPTER_INDEX.breaking && brk.kind !== 'title' ? CHAPTER_V.sections[brk.scene].title : d.to === CHAPTER_INDEX.believe && fth.kind !== 'title' ? CHAPTER_IV.sections[fth.scene - 1].title : d.to === CHAPTER_INDEX.life && lif.scene > 0 ? CHAPTER_VI.sections[lif.scene].heading ?? undefined : undefined}
          openNav={() => setNavOpen(true)}
        />
      )}
      {gl && <ScrollHint active={d.to !== 0 && !d.busy && !menuOpen && !creditsOpen && !newsOpen && !navOpen} where={`${d.to}-${d.beat}`} />}
      {gl && (
        <p className="sr-only" aria-live="polite">
          {`Chapter ${d.to + 1} of ${CHAPTERS.length}: ${current.nav}`}
        </p>
      )}

      {/* 00 — The opening: the House of Light (house/House.tsx), above */}
      <section {...sectionProps(0)} aria-label="Opening film">
        <h1 className="sr-only">Niels Nielsen — BECOMING. An interactive autobiography.</h1>
        {!gl && (
          <div className="film-cards">
            <p className="film-card">Niels Nielsen</p>
            <p className="film-card">An interactive autobiography</p>
            <p className="film-card">BECOMING</p>
            <p className="film-welcome">
              <span>{WELCOME[0]}</span> <span>{WELCOME[1]}</span>
            </p>
            <ul className="film-arizona">
              {ARIZONA_IDS.map((id) => (
                <li key={id}>
                  <img src={ART_BASE + ARTWORKS[id].file} alt={ARTWORKS[id].alt} loading="lazy" />
                </li>
              ))}
            </ul>
          </div>
        )}
        {!gl && FILM.sources.length > 0 && (
          <video controls playsInline poster={FILM.poster ?? undefined} preload="metadata">
            {FILM.sources.map((s) => (
              <source key={s.src} src={s.src} type={s.type} media={s.media} />
            ))}
          </video>
        )}
      </section>

      {/* Awakening */}
      <section {...sectionProps(CHAPTER_INDEX.awakening)} data-rect="awakening">
        <figure className="art">
          <img src={ART_BASE + ARTWORKS.color.file} alt={ARTWORKS.color.alt} fetchPriority="high" />
        </figure>
        <p className="eyeline" data-wipe="">
          An interactive autobiography / Niels Nielsen
        </p>
        {/* One h1 for the page (the film's); the Awakening's title is its chapter heading. */}
        <h2 className="awakening-title gl-sr">
          BE<span className="dot">COMING.</span>
        </h2>
        <p className="intro" data-split="">
          A life told through art, sound and faith.
        </p>
        {cue(CHAPTER_INDEX.awakening)}
      </section>

      {/* Prologue */}
      <section {...sectionProps(CHAPTER_INDEX.prologue)}>
        <p className="eyeline" data-wipe="">
          Prologue / before the beginning
        </p>
        <h2 className="prologue-title gl-sr">
          Not everything can be said <em>in words.</em>
        </h2>
        <p className="prologue-copy" data-split="">
          There are parts of my life that are hard to put into words. Music and art have always helped me find a way to
          express them.
        </p>
        {cue(CHAPTER_INDEX.prologue)}
      </section>

      {/* Chapter II — The Beginning: six environments, the author's complete
          text one passage at a time (content/manifest.ts ENVIRONMENTS) */}
      <section {...sectionProps(CHAPTER_INDEX.beginning)} aria-labelledby="ch2-title" data-env={gl ? ENVIRONMENTS[env].type : undefined}>
        <header className={`ch2-head${!gl || step === 0 ? ' is-current' : ''}`} data-movement="0">
          <p className="eyeline" data-wipe="">
            Chapter {CHAPTER_II.roman}
          </p>
          <h2 id="ch2-title" data-split="">
            {CHAPTER_II.title}
          </h2>
          <p className="ch2-subtitle" data-wipe="">
            {CHAPTER_II.subtitle}
          </p>
        </header>
        {ENVIRONMENTS.map((e, k) => {
          const beats = CHAPTER_II_STEPS.flatMap((st, b) => (st.env === k ? [b] : []))
          const here = !gl || env === k
          return (
            <article key={e.id} id={e.id} className={`env env-${e.type}${here ? ' is-current' : ''}`} inert={gl && !here ? true : undefined} aria-labelledby={`${e.id}-title`}>
              {/* The world's title stands with its first beat only; then the words have the screen to themselves. */}
              <header className={`env-head${here && (!gl || (step > 0 && step === beats[0])) ? ' is-current' : ''}`} data-movement={beats.filter((b) => b > 0).slice(0, 1).join(' ')}>
                <p className="eyeline env-label" data-wipe="">
                  {pad(k + 1)}
                  {e.name !== e.title && ` / ${e.name}`}
                </p>
                <h3 id={`${e.id}-title`} className="env-title" data-wipe="">
                  {e.title}
                </h3>
              </header>
              {e.video.credit && <p className="env-credit">{e.video.credit}</p>}
              {beats.map((b) => {
                const st = CHAPTER_II_STEPS[b]
                const now = !gl || step === b
                const cls = `passage${now ? ' is-current' : ''}`
                return st.passage < 0 ? (
                  <blockquote key={b} className={`${cls} env-line`} data-movement={b} inert={gl && !now ? true : undefined}>
                    <p data-split="">{e.line}</p>
                  </blockquote>
                ) : (
                  <div key={b} className={cls} data-movement={b} inert={gl && !now ? true : undefined}>
                    {st.paragraphs.map((i) => {
                      const text = CHAPTER_II.paragraphs[i]
                      return (
                        <p key={i} data-split="" className={text.split(/\s+/).length <= 12 ? 'is-statement' : undefined}>
                          <Lines text={text} />
                        </p>
                      )
                    })}
                  </div>
                )
              })}
            </article>
          )
        })}
        {gl && d.to === CHAPTER_INDEX.beginning && STRUNG.includes(ENVIRONMENTS[env].id) && (
          <button className="strum-cue gl-only" key={env} onClick={() => (stage.pluck = { u: 0.3, velocity: 0.6 })}>
            <span aria-hidden="true" className="strum-line" />
            Swipe across the strings
          </button>
        )}
        {gl && <Keepsake visible={d.to === CHAPTER_INDEX.beginning && STRUNG.includes(ENVIRONMENTS[env].id)} />}
      </section>

      {/* The four story chapters: each work fills the screen, alive, and the
          words are layered over it, every chapter composed its own way
          (gl/scenes/Story.tsx; the artist's direction, 2026-12-10). */}
      {WORKS.map((w) => {
        const i = CHAPTER_INDEX[w.chapter]
        const art = ARTWORKS[w.art]
        const second = SECOND[w.chapter]
        const beat = d.to === i ? d.beat : 0
        return (
          <Fragment key={w.chapter}>
          {/* Chapter III's design chapter, Beyond the Interface, before I believe (content/design.ts) */}
          {w.chapter === 'believe' && <DesignChapter section={sectionProps(CHAPTER_INDEX.design)} gl={gl} beat={designBeat} />}
          {/* Chapter IV, I believe: his handoff, eleven scenes (content/faith.ts, FaithChapter.tsx) */}
          {w.chapter === 'believe' ? (
            <FaithChapter section={sectionProps(i)} gl={gl} arrived={arrived} beat={faithBeat} />
          ) : (
          <section {...sectionProps(i)} data-rect={w.chapter} data-story={beat}>
            <figure className="art editorial-only">
              <img src={ART_BASE + art.file} alt={`${w.label} — artwork by Niels Nielsen. ${art.alt}`} loading="lazy" />
            </figure>
            <div className={`story-copy${!gl || beat === 0 ? ' is-current' : ''}`} data-movement={second ? 0 : undefined} inert={gl && beat !== 0 ? true : undefined}>
              <p className="eyeline" data-wipe="">
                {pad(i)} / {w.label}
              </p>
              <h2 data-split="">{w.words}</h2>
              <p className="story-text" data-split="">
                {w.copy}
              </p>
              {gl && (
                <div className="story-actions">
                  <button className="story-open" data-wipe="" onClick={(e) => setViewing({ ids: STORY_VIEW, k: STORY_VIEW.indexOf(w.art), from: e.currentTarget.getBoundingClientRect() })}>
                    View the whole work <span aria-hidden="true"><Arrow /></span>
                  </button>
                  {(w.chapter === 'create' || (PAGES as readonly string[]).includes(w.art)) && (
                    <button className="story-next" data-wipe="" onClick={() => setStudio((PAGES as readonly string[]).includes(w.art) ? (w.art as PageId) : PAGES[0])}>
                      Paint in watercolour <span aria-hidden="true">→</span>
                    </button>
                  )}
                  {second && (
                    <button className="story-next" data-wipe="" onClick={() => setBeat(1)}>
                      {second.title} <span aria-hidden="true">→</span>
                    </button>
                  )}
                </div>
              )}
            </div>
            {second && (
              <>
                <figure className="art editorial-only">
                  <img src={ART_BASE + ARTWORKS[second.art].file} alt={`Artwork by Niels Nielsen. ${ARTWORKS[second.art].alt}`} loading="lazy" />
                </figure>
                <div className={`story-second${!gl || beat === 1 ? ' is-current' : ''}`} data-movement="1" inert={gl && beat !== 1 ? true : undefined}>
                  <p className="eyeline" data-wipe="">
                    {pad(i)} / {second.eyeline}
                  </p>
                  <h3 data-split="">{second.title}</h3>
                  {gl && (
                    <div className="story-actions">
                      <button className="story-open" data-wipe="" onClick={(e) => setViewing({ ids: STORY_VIEW, k: STORY_VIEW.indexOf(second.art), from: e.currentTarget.getBoundingClientRect() })}>
                        View the whole work <span aria-hidden="true"><Arrow /></span>
                      </button>
                      <button className="story-next" data-wipe="" onClick={() => setBeat(0)}>
                        <span aria-hidden="true">←</span> {w.words}
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
            {gl && (
              <div className="story-foot">
                <p className="story-credit" data-wipe="">
                  Niels Nielsen — {second && beat >= 1 ? second.title : w.label}
                </p>
              </div>
            )}
          </section>
          )}
          </Fragment>
        )
      })}

      {/* Chapter V — The Breaking: eight scenes, each opened by his signature
          typography, then his text one passage at a time (content/breaking.ts) */}
      <section {...sectionProps(CHAPTER_INDEX.breaking)} aria-labelledby="ch5-title" data-scene={gl ? CHAPTER_V.sections[brk.scene].id : undefined}>
        <header className={`ch5-head${!gl || brk.kind === 'title' ? ' is-current' : ''}`} data-movement="0">
          <p className="eyeline" data-wipe="">
            Chapter {CHAPTER_V.roman}
          </p>
          <h2 id="ch5-title" data-split="">
            {CHAPTER_V.title}
          </h2>
          <p className="ch5-subtitle" data-wipe="">
            {CHAPTER_V.subtitle}
          </p>
          <p className="ch5-note" data-wipe="">
            {CHAPTER_V.note}
          </p>
        </header>
        {CHAPTER_V.sections.map((s, k) => {
          const here = !gl || (brk.scene === k && brk.kind !== 'title')
          const card = SCENE_STARTS[k]
          return (
            <article key={s.id} id={s.id} data-place={s.id} className={`brk brk-${k + 1}${here ? ' is-current' : ''}`} inert={gl && !here ? true : undefined} aria-labelledby={`${s.id}-title`}>
              <header className={`brk-card${!gl || breakingBeat === card ? ' is-current' : ''}`} data-movement={card}>
                <p className="eyeline brk-label" data-wipe="">
                  {s.roman} / {s.scene}
                </p>
                <h3 id={`${s.id}-title`} className="brk-title" data-wipe="">
                  {s.title}
                </h3>
                {/* The seal behind his words: whole, breaking, mended in gold (BreakingSeal.tsx). */}
                <div className="brk-sigwrap">
                  <BreakingSeal scene={k} kind="card" />
                  <p className="brk-signature" style={{ '--len': Math.max(...s.signature.map((l) => l.length)) } as CSSProperties}>
                    {s.signature.map((line, j) => (
                      <span key={j} className="brk-sig-line" data-wipe="">
                        {line}
                      </span>
                    ))}
                  </p>
                </div>
                {s.after && (
                  <p className="brk-after" data-wipe="">
                    {s.after}
                  </p>
                )}
              </header>
              {!gl &&
                sceneArt(k).map((art) => (
                  <figure key={art} className="art editorial-only">
                    <img src={ART_BASE + ARTWORKS[art].file} alt={`Artwork by Niels Nielsen. ${ARTWORKS[art].alt}`} loading="lazy" />
                  </figure>
                ))}
              {s.passages.map((ps, j) => {
                const b = card + 1 + j
                const now = !gl || breakingBeat === b
                return (
                  <div key={j} className={`brk-passage${now ? ' is-current' : ''}${ps.length === 1 && s.paragraphs[ps[0]].split(/\s+/).length <= 8 ? ' is-alone' : ''}`} data-movement={b} inert={gl && !now ? true : undefined}>
                    {ps.map((i) => {
                      const text = s.paragraphs[i]
                      return (
                        <p key={i} data-split="" className={text.split(/\s+/).length <= 9 ? 'is-statement' : undefined}>
                          <Lines text={text} />
                        </p>
                      )
                    })}
                  </div>
                )
              })}
              {k === SCRIPTURE_AFTER && (
                <div className={`brk-scripture${!gl || breakingBeat === card + s.passages.length + 1 ? ' is-current' : ''}`} data-movement={card + s.passages.length + 1}>
                  <BreakingSeal scene={k} kind="scripture" />
                  {CHAPTER_V.scripture.verses.map((v) => (
                    <blockquote key={v.ref}>
                      <p data-split="">{v.text}</p>
                      <cite data-wipe="">{v.ref}</cite>
                    </blockquote>
                  ))}
                  <p className="brk-translation" data-wipe="">
                    {CHAPTER_V.scripture.translation}
                  </p>
                </div>
              )}
            </article>
          )
        })}
      </section>

      {/* Chapter VI — The Life I Am Still Becoming: his story, over his Sedona films (LifeChapter.tsx, content/chapter-06.ts) */}
      <LifeChapter section={sectionProps(CHAPTER_INDEX.life)} gl={gl} beat={lifeBeat} />

      {/* Still becoming: the four works of the story, then the collection in four bays */}
      <section {...sectionProps(CHAPTER_INDEX.becoming)}>
        <div className={`becoming-scrim gl-only${bay === 0 ? ' is-current' : ''}`} aria-hidden="true" />
        <div className={`copy becoming-intro${bay === 0 ? ' is-current' : ''}`} data-movement={0} inert={gl && bay !== 0 ? true : undefined}>
          <p className="eyeline" data-wipe="">
            The story continues
          </p>
          <h2 data-split="">Still becoming.</h2>
          <p data-split="">The first movement of an unfinished life.</p>
          {/* The newsletter (src/news/): on a phone a link to its page; on a computer one line under the links. */}
          <div className={`outro-signs${newsHere}`}>
            <StudioLogo className="is-outro" />
            {gl && (
              <button className="nl-link" onClick={() => setNewsOpen(true)}>
                {NEWS.link}
              </button>
            )}
          </div>
          <div className="outro-links" data-wipe="">
            <a href="#film" onClick={(e) => (gl ? (e.preventDefault(), go(0)) : undefined)}>
              Return to the beginning ↑
            </a>
            <a href={NNDESIGN_URL} target="_blank" rel="noopener noreferrer">
              His design work, NNdesign.co <Arrow /><span className="sr-only"> (opens in a new tab)</span>
            </a>
            {gl && (
              <button className="outro-journey" onClick={() => void import('./journey').then((m) => m.keepJourney())}>
                Keep your journey ↓
              </button>
            )}
          </div>
          {gl && d.to === CHAPTER_INDEX.becoming && (
            <div className={`outro-news${newsHere}`}>
              <Suspense fallback={null}>
                <SignUp place="strip" motion={motion} />
              </Suspense>
            </div>
          )}
        </div>
        {gl ? (
          <GalleryUi current={bay === 1} onOpen={(k, from) => setViewing({ ids: COLLECTION_IDS, k, from })} onCredits={() => setCreditsOpen(true)} onPaint={setStudio} />
        ) : (
          <>
            <div className="bay">
              <h3 className="bay-title">The collection</h3>
              <p className="bay-hint">
                {COLLECTION_IDS.length} works from the studio, <a href={STUDIO_URL}>nnart.co</a>.
              </p>
            </div>
            <ul className="collection" aria-label="The collection">
              {COLLECTION_IDS.map((id) => {
                const a = ARTWORKS[id]
                return (
                  <li key={id}>
                    <img src={ART_BASE + a.file} alt={a.alt} width={a.width} height={a.height} loading="lazy" />
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>

      {gl && viewing !== null && <Viewer ids={viewing.ids} index={viewing.k} from={viewing.from} onIndex={(k) => (setViewing({ ...viewing, k }), viewing.ids === COLLECTION_IDS && glideTo(k, true))} onClose={() => setViewing(null)} live={motion} />}

      <footer>
        <span>© Niels Nielsen / BECOMING 2.0</span>
        {notice && <span className="notice">Editorial edition · {notice}</span>}
      </footer>
    </main>
  )
}

export default App
