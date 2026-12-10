/**
 * The NN DJ player (audio/dj.ts): every track the artist has supplied, on
 * two decks with a crossfader, auto-mix and shuffle, and a spectrum drawn
 * from the exhibition's own analyser.
 */
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { dj } from './audio/dj'
import { audio } from './audio/engine'
import './dj.css'

const clock = (s: number) => {
  if (!isFinite(s) || s <= 0) return '0:00'
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

function useDj() {
  // Re-render on any change; the snapshot is a cheap string of what shows.
  useSyncExternalStore(dj.subscribe, () => {
    const a = dj.deck(0)
    const b = dj.deck(1)
    return `${dj.on}|${dj.playing}|${dj.auto}|${dj.shuffle}|${dj.mix}|${dj.live}|${dj.fader.toFixed(2)}|${a.index}|${b.index}|${Math.floor(a.time)}|${Math.floor(b.time)}|${a.duration > 0}|${b.duration > 0}`
  })
  return dj
}

function Spectrum() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const g = c.getContext('2d')!
    let raf = 0
    const draw = () => {
      raf = requestAnimationFrame(draw)
      const dpr = Math.min(2, devicePixelRatio || 1)
      const w = c.clientWidth
      const h = c.clientHeight
      if (c.width !== w * dpr) c.width = w * dpr
      if (c.height !== h * dpr) c.height = h * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      const f = audio.spectrum()
      const bars = 48
      const bw = w / bars
      for (let i = 0; i < bars; i++) {
        // Logarithmic bins, so the bass and the air both show.
        const lo = Math.floor(Math.pow(f.length, i / bars) - 1)
        const hi = Math.max(lo + 1, Math.floor(Math.pow(f.length, (i + 1) / bars) - 1))
        let v = 0
        for (let k = lo; k < hi && k < f.length; k++) v = Math.max(v, f[k])
        const bh = Math.max(2, (v / 255) * h)
        const hue = 330 - (i / bars) * 280
        g.fillStyle = `hsl(${hue} 85% 60% / ${0.35 + (v / 255) * 0.65})`
        g.fillRect(i * bw + 1, h - bh, bw - 2, bh)
      }
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="dj-viz" aria-hidden="true" />
}

function DeckView({ i }: { i: number }) {
  const d = useDj().deck(i)
  const live = dj.live === i && dj.playing
  return (
    <div className={`dj-deck${live ? ' is-live' : ''}`}>
      <span className="dj-deck-name">Deck {i === 0 ? 'A' : 'B'}</span>
      <strong>{d.track ? d.track.title : '—'}</strong>
      <span className="dj-deck-time">
        {clock(d.time)} / {clock(d.duration)}
      </span>
      <span className="dj-meter" style={{ ['--v' as string]: d.track && dj.playing ? d.level : 0 }} />
    </div>
  )
}

export function DjPlayer({ onClose }: { onClose: () => void }) {
  const s = useDj()
  const cur = s.current
  return (
    <aside className="dj" aria-label="NN DJ player">
      <div className="dj-head">
        <p className="eyeline">
          NN <span>DJ</span> player
        </p>
        <button onClick={onClose}>Close ×</button>
      </div>
      <p className="dj-credit">Music by Niels Nielsen, with the guest artists named.</p>
      <Spectrum />
      <div className="dj-now" aria-live="polite">
        <strong>{cur.track ? cur.track.title : 'Niels Nielsen’s music, and his guests'}</strong>
        <span>{cur.track ? `${cur.track.artist} · ${clock(cur.time)} / ${clock(cur.duration)}` : `${s.tracks.length} tracks by Niels Nielsen and guest artists. Press play to start the set.`}</span>
      </div>
      <input
        className="dj-seek"
        type="range"
        min={0}
        max={Math.max(1, cur.duration)}
        step={0.5}
        value={cur.time}
        onChange={(e) => s.seek(+e.currentTarget.value)}
        aria-label="Position in the track"
        disabled={!cur.track}
      />
      <div className="dj-transport">
        <button onClick={() => s.prev()} aria-label="Previous track">
          ⏮
        </button>
        <button className="dj-play" onClick={() => s.toggle()} aria-label={s.playing ? 'Hold the set' : 'Play the set'}>
          {s.playing ? '❚❚' : '▶'}
        </button>
        <button onClick={() => s.next()} aria-label="Mix into the next track">
          ⏭
        </button>
        {s.on && (
          <button className="dj-stop" onClick={() => s.stop()} title="End the set: the scene’s own music comes back">
            End set
          </button>
        )}
      </div>
      <div className="dj-decks">
        <DeckView i={0} />
        <label className="dj-fader">
          <span>Crossfader</span>
          <input type="range" min={0} max={1} step={0.01} value={s.fader} onChange={(e) => s.setFader(+e.currentTarget.value)} aria-label="Crossfader, deck A to deck B" />
          <span className="dj-ab">
            <i>A</i>
            <i>B</i>
          </span>
        </label>
        <DeckView i={1} />
      </div>
      <div className="dj-options">
        <button aria-pressed={s.auto} onClick={() => s.setAuto(!s.auto)} title="Crossfade into the next track before this one ends">
          Auto-mix
        </button>
        <button aria-pressed={s.shuffle} onClick={() => s.setShuffle(!s.shuffle)}>
          Shuffle
        </button>
        <label>
          Mix
          <select value={s.mix} onChange={(e) => s.setMix(+e.currentTarget.value)}>
            {[2, 4, 8, 12, 16].map((v) => (
              <option key={v} value={v}>
                {v} s
              </option>
            ))}
          </select>
        </label>
      </div>
      <ol className="dj-list">
        {s.tracks.map((t, k) => {
          const onA = s.deck(0).index === k
          const onB = s.deck(1).index === k
          const playing = s.playing && s.current.index === k
          return (
            <li key={t.src}>
              <button className={playing ? 'is-playing' : ''} onClick={() => s.play(k)} aria-current={playing ? 'true' : undefined}>
                <span className="dj-n">{String(k + 1).padStart(2, '0')}</span>
                <span className="dj-t">
                  {t.title}
                  {t.dj && <span className="dj-a">{t.dj}</span>}
                </span>
                <span className="dj-tag">{playing ? 'Playing' : onA ? 'Deck A' : onB ? 'Deck B' : ''}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <p className="dj-note">Niels Nielsen’s music and his guests’, mixed live in your browser. While the set plays, the exhibition listens to it: the works and the strings move with the music. End the set to hear each scene’s own track again.</p>
    </aside>
  )
}
