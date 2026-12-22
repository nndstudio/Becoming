// QA only, served by the dev server and never built: each place of his logo's reveal (src/mark/Reveal.tsx) alone, in
// the site's own styles, so it can be played live, paused and seeked (seek.cjs, safari.cjs; README in seek.cjs).
//   /docs/qa/reveal/?place=curtain|bar|seal|card|ed   &still (reduced motion)   &mark=<n> (logo n)   &phone (ed)
//   &black (ed: the bar over a black story)   &ink (bar, card: the place's ink, as on a light ground, not his gold)
// then window.__play() draws it (again). His gold (mark/reveal.css): the opening, the bar and the card stand on
// black here and are in his gold, as on the site; the edition's bar on paper keeps the ink, over black (&black) gold.
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../../src/fonts.css'
import '../../../src/index.css'
import '../../../src/App.css'
import '../../../src/typography.css'
import '../../../src/ed/ed.css'
import { CUTS, Reveal } from '../../../src/mark/Reveal'
import { Mark } from '../../../src/mark/Mark'

const q = new URLSearchParams(location.search)
const place = q.get('place') || 'curtain'
const motion = !q.has('still')
const ART = '/artwork/vibrant-magenta-cyan-yellow-portrait-flowing-niels-nielsen.jpg'

function App() {
  const [play, setPlay] = useState(0)
  useEffect(() => {
    ;(window as unknown as { __play: () => void }).__play = () => setPlay((p) => p + 1)
  }, [])
  const root = `is-gl ${motion ? 'motion' : 'still'}`
  if (place === 'curtain')
    return (
      <main className={root}>
        <div className="curtain" aria-hidden="true" style={{ ['--T' as string]: CUTS.hero.T }}>
          <Reveal className="curtain-mark" detail="Desktop" cut="hero" theme="ex" settle play={play} motion={motion} />
          <span>Niels Nielsen / BECOMING</span>
          <i className="curtain-line" />
        </div>
      </main>
    )
  if (place === 'bar' || place === 'seal')
    return (
      <main className={root} style={{ position: 'fixed', inset: 0, background: `#0a0a09 url(${ART}) center / cover`, ['--ink' as string]: '#eee9dc' }}>
        <header className={q.has('ink') ? 'masthead' : 'masthead is-gold'}>
          <a href="#">
            <Reveal className="brand-mark" detail="Mobile" cut="bar" play={place === 'bar' ? play : 1} motion={motion}>
              <span className="nn-mark bm-light" aria-hidden="true">
                <Mark flat />
              </span>
            </Reveal>
            <span>Niels Nielsen / BECOMING</span>
          </a>
        </header>
        <span className="seal" aria-hidden="true" style={{ ['--tone' as string]: '#f2a93b' }}>
          <Reveal detail="Tablet" cut="seal" theme="shadow" beads={false} play={place === 'seal' ? play : 1} motion={motion} />
          <Reveal detail="Tablet" cut="seal" theme="imprint" play={place === 'seal' ? play : 1} motion={motion} />
          <span className={play ? 'nn-mark seal-light is-on' : 'nn-mark seal-light'} aria-hidden="true">
            <Mark detail="Tablet" flat />
          </span>
        </span>
      </main>
    )
  if (place === 'card')
    return (
      <main className={root}>
        <div className={q.has('ink') ? 'cc' : 'cc is-gold'} aria-hidden="true" style={{ ['--cc-bg' as string]: '#0c0b0b', ['--cc-accent' as string]: '#ff4fa0', ['--cc-ink' as string]: '#eee9dc' }}>
          <div className="cc-ink" style={{ ['--cc-r' as string]: '3000px' }} />
          <div className="cc-type">
            <span className="cc-mark">
              <Reveal detail="Mobile" cut="card" play={play} motion={motion}>
                <span key={play} className="nn-mark cc-light">
                  <Mark flat />
                </span>
              </Reveal>
            </span>
            <span className="cc-num">03</span>
            <span className="cc-name">
              <span className="cc-word">
                {[...'I CREATE'].map((ch, i) => (
                  <span key={i} className="cc-l">
                    {ch === ' ' ? '\u00a0' : ch}
                  </span>
                ))}
              </span>
            </span>
            <span className="cc-line" />
          </div>
        </div>
      </main>
    )
  // the edition's top bar
  return (
    <main
      className={`ed ${motion ? 'motion' : 'still'}${q.has('phone') ? ' is-phone' : ''}${q.has('black') ? ' is-story is-g-black' : ''}`}
      style={{ position: 'fixed', inset: 0, background: q.has('black') ? '#050505' : '#f6f4ef' }}
    >
      <div className="ed-top">
        <a className="ed-mark" href="#">
          <Reveal detail="Mobile" cut="bar" play={play} motion={motion} />
        </a>
      </div>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
