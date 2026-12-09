import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ARTWORKS, ART_BASE, ENVIRONMENTS, ENV_INDEX, SPOTIFY, STUDIO_URL, WORKS } from './content/story'
import { detectCapabilities, prefersReducedMotion } from './gl/capabilities'
import { stage, QUALITY, type QualityTier } from './gl/store'
import { useActiveEnv } from './hooks/activeEnv'
import { useSectionChoreography, useWorldTracking } from './hooks/useChoreography'
import { usePrelude } from './hooks/usePrelude'
import { PRELUDE_PANELS } from './gl/prelude'
import './App.css'

// The WebGL stage (three + R3F) is split into its own chunk: the editorial
// edition never downloads it.
const Stage = lazy(() => import('./gl/Stage'))

type Mode = 'gl' | 'editorial'

const RAIL = [
  { href: '#opening', label: 'Awakening' },
  { href: '#first', label: 'Prologue' },
  ...WORKS.map((w, i) => ({ href: `#work-${i}`, label: w.words.replace('.', '') })),
  { href: '#becoming', label: 'Still becoming' },
]

function envStyle(id: string): CSSProperties {
  const env = ENVIRONMENTS[ENV_INDEX[id]]
  return {
    '--ink': env.ink,
    '--accent': env.accent,
    '--sky-0': env.sky[0],
    '--sky-1': env.sky[1],
  } as CSSProperties
}

function ChapterRail() {
  const active = useActiveEnv()
  return (
    <nav className="rail" aria-label="Chapters">
      <ol>
        {RAIL.map((item, i) => (
          <li key={item.href} className={i === active ? 'is-active' : undefined}>
            <a href={item.href} aria-current={i === active ? 'step' : undefined}>
              <span className="rail-index">0{i + 1}</span>
              <span className="rail-label">{item.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

function App() {
  const root = useRef<HTMLElement>(null)
  const [caps] = useState(detectCapabilities)
  const [mode, setMode] = useState<Mode>(caps.webgl ? 'gl' : 'editorial')
  const [notice, setNotice] = useState<string | undefined>(caps.webgl ? undefined : caps.reason)
  const [motion, setMotion] = useState(() => !prefersReducedMotion())
  const [music, setMusic] = useState(false)
  const [ready, setReady] = useState(!caps.webgl)
  const [tier, setTier] = useState<QualityTier>(caps.tier)
  const [host, setHost] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => setHost(root.current), [])

  // Follow the OS-level reduced-motion preference live.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setMotion(!mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Pointer, normalised for camera parallax and pigment dust.
  useEffect(() => {
    if (mode !== 'gl' || !motion) return
    const onMove = (e: PointerEvent) => {
      stage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      stage.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
      stage.pointer.active = true
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [mode, motion])

  // Never hold the audience behind the curtain: if the stage is slow, open anyway.
  useEffect(() => {
    if (ready) return
    const id = window.setTimeout(() => setReady(true), 6000)
    return () => window.clearTimeout(id)
  }, [ready])

  const onStageReady = useCallback(() => setReady(true), [])
  const onStageFailure = useCallback((reason: string) => {
    setMode('editorial')
    setNotice(reason)
    setReady(true)
    stage.intro = 1
  }, [])

  useWorldTracking(root, mode)
  useSectionChoreography(root, mode, motion)
  const prelude = usePrelude(root, ready, motion)

  const toggleDepth = () => {
    if (!caps.webgl) return
    setMode((m) => (m === 'gl' ? 'editorial' : 'gl'))
    setNotice(undefined)
  }

  const className = [mode === 'gl' ? 'is-gl' : 'is-editorial', motion ? 'motion' : 'still'].join(' ')

  return (
    <main ref={root} className={className} data-quality={QUALITY[tier].name}>
      <div className="curtain" aria-hidden="true">
        <span>NN / BECOMING</span>
        <span className="curtain-sub">Phase 02 · Living Pigments</span>
      </div>

      {motion && (
        <div className="prelude" aria-hidden="true">
          <div className="pl-bar pl-bar-top" />
          <div className="pl-bar pl-bar-bottom" />
          <div className="pl-meta pl-meta-left">NN / BECOMING — a prelude</div>
          <div className="pl-meta pl-meta-right">
            <span className="pl-tc">00:00:00:00</span>
          </div>
          <p className="pl pl-0">
            <span className="pl-eyeline">Prologue / before the beginning</span>
            <span className="pl-text">Not everything can be said in words.</span>
            <span className="pl-rule" />
          </p>
          {PRELUDE_PANELS.map((p, k) => (
            <p className={`pl pl-${k + 1}`} key={p.art}>
              <span className="pl-eyeline">
                0{k + 3} / {p.label}
              </span>
              <span className="pl-text">{p.words}</span>
              <span className="pl-rule" />
            </p>
          ))}
          <p className="pl pl-4">
            <span className="pl-eyeline">02 / Color / movement</span>
            <span className="pl-text">I create.</span>
            <span className="pl-rule" />
          </p>
        </div>
      )}
      {prelude.playing && (
        <button className="skip" onClick={prelude.skip}>
          Skip intro <span aria-hidden="true">→</span>
        </button>
      )}

      {mode === 'gl' && host && (
        <div className="stage" aria-hidden="true">
          <Suspense fallback={null}>
            <Stage
              tier={caps.tier}
              reduced={!motion}
              eventSource={host}
              onReady={onStageReady}
              onFailure={onStageFailure}
              onTierChange={setTier}
            />
          </Suspense>
        </div>
      )}

      <header className="masthead">
        <a href="#opening">NN / BECOMING</a>
        <div>
          <button onClick={() => setMotion((m) => !m)} aria-pressed={!motion}>
            Motion {motion ? 'on' : 'off'}
          </button>
          {caps.webgl && (
            <button onClick={toggleDepth} aria-pressed={mode === 'gl'} title="Switch between the real-time and editorial editions">
              Depth {mode === 'gl' ? 'on' : 'off'}
            </button>
          )}
          <button onClick={() => setMusic((m) => !m)} aria-expanded={music}>
            Soundtrack {music ? '−' : '+'}
          </button>
        </div>
      </header>

      {music && (
        <aside className="music">
          <button onClick={() => setMusic(false)}>Close ×</button>
          <iframe
            title={SPOTIFY.title}
            src={SPOTIFY.src}
            height="352"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          />
          <p>{SPOTIFY.note}</p>
        </aside>
      )}

      <ChapterRail />
      <div className="progress" aria-hidden="true">
        <div className="progress-bar" />
      </div>

      <section id="opening" className="chapter opening" data-env="0" style={envStyle('opening')}>
        <figure className="art-figure opening-art">
          <img src={ART_BASE + ARTWORKS.color.file} alt={ARTWORKS.color.alt} fetchPriority="high" />
        </figure>
        <div className="opening-copy">
          <p className="eyeline">An interactive autobiography / Niels Nielsen</p>
          <h1 className="opening-title" aria-label="Becoming.">
            <span className="mask" aria-hidden="true">
              <span>BE</span>
            </span>
            <span className="mask" aria-hidden="true">
              <span>
                COMING<span className="dot">.</span>
              </span>
            </span>
          </h1>
          <p className="intro">A life told through art, sound and faith.</p>
        </div>
        <div className="opening-foot">
          <a href="#first">
            Enter the story <span aria-hidden="true">↓</span>
          </a>
          <span>01 / THE AWAKENING</span>
        </div>
      </section>

      <section className="chapter interlude" id="first" data-env="1" style={envStyle('prologue')}>
        <p className="eyeline">Prologue / before the beginning</p>
        <h2>
          Not everything
          <br />
          can be said
          <br />
          <em>in words.</em>
        </h2>
        <p data-reveal="0.15">
          There are parts of my life that are hard to put into words. Music and art have always helped me find a way to
          express them.
        </p>
      </section>

      {WORKS.map((w, i) => {
        const env = ENVIRONMENTS[ENV_INDEX[w.env]]
        const art = ARTWORKS[w.art]
        return (
          <section
            className={`chapter art-scene scene-${i} side-${env.side > 0 ? 'right' : 'left'}`}
            key={w.env}
            id={`work-${i}`}
            data-env={ENV_INDEX[w.env]}
            style={envStyle(w.env)}
          >
            <div className="scene-sticky">
              <span className="scene-numeral" aria-hidden="true">
                0{i + 2}
              </span>
              <figure className="art-figure">
                <img src={ART_BASE + art.file} alt={`${w.label} — artwork by Niels Nielsen. ${art.alt}`} loading="lazy" />
              </figure>
              <p className="scene-caption" aria-hidden="true">
                <span>Niels Nielsen</span>
                <span>{w.label}</span>
              </p>
              <div className="scene-copy">
                <p className="eyeline">
                  0{i + 2} / {w.label}
                </p>
                <h2 className="scene-title" data-reveal="">
                  {w.words}
                </h2>
                <p data-reveal="0.2">{w.copy}</p>
              </div>
            </div>
          </section>
        )
      })}

      <section className="chapter outro" id="becoming" data-env="6" style={envStyle('becoming')}>
        <p className="eyeline">The story continues</p>
        <h2>Still becoming.</h2>
        <p data-reveal="0.3">The first movement of an unfinished life.</p>
        <div className="outro-links">
          <a href="#opening">Return to the beginning ↑</a>
          <a href={STUDIO_URL} target="_blank" rel="noreferrer">
            Visit the art studio ↗
          </a>
        </div>
      </section>

      <footer>
        <span>© Niels Nielsen / BECOMING 2.0 · Phase 02 / Living Pigments</span>
        {notice && <span className="notice">Editorial edition · {notice}</span>}
      </footer>
    </main>
  )
}

export default App
