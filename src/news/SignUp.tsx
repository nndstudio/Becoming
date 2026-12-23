/**
 * The newsletter's sign-up (the artist, 2026-12-23: "a newsletter for updates on the website where people can sign up";
 * the mockup approved: "Approve the design"). One line for the address and nothing round it; his sacred seal of the day
 * is the Send button, quiet until the address is on its way, then lit. Three places (`place`): its own page (Page.tsx),
 * the end of the last story in the editorial edition (`end`), and the closing of the exhibition on a computer (`strip`).
 *
 * On a phone, on its own page, the keyboard would cover the seal: while the address is written the heading goes to one
 * line and the seal comes up beside it (`is-writing`). It moves before the field takes the focus, so the phone scrolls to
 * nothing. Sent by the seal, by Enter and by the keyboard's Go. It never relies on the browser's own `submit`: where a
 * page stands in another's frame (his review preview) that may never come.
 */
import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { join, NEWS, SENDS, wrong } from '../content/newsletter'
import { TODAY } from '../mark/Mark'
import { Line, type StringApi } from './String'
import './news.css'

const SEALS = import.meta.glob<string>('./seals/*.webp', { eager: true, query: '?url', import: 'default' })

type State = 'open' | 'sending' | 'sent' | 'empty' | 'noAt' | 'bad' | 'busy' | 'failed'

export function SignUp({ place, paper = false, edition = false, motion, seen }: {
  place: 'page' | 'end' | 'strip'
  /** On his antique paper, in ink; else on black, in gold. */
  paper?: boolean
  /** The editorial edition's type; else the exhibition's. */
  edition?: boolean
  motion: boolean
  /** It is in use: a story reading itself over it gives the visitor the page. */
  seen?: () => void
}) {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const trap = useRef<HTMLInputElement>(null)
  const string = useRef<StringApi>(null)
  const [state, setState] = useState<State>('open')
  const [address, setAddress] = useState('')
  const [writing, setWriting] = useState(false)
  const leaving = useRef(0)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      window.clearTimeout(leaving.current)
    }
  }, [])

  const sent = state === 'sent'
  const wrongNow = state !== 'open' && state !== 'sending' && !sent ? state : null

  // its new heading is read out, and the keys go on from it
  useEffect(() => {
    if (sent) head.current?.focus({ preventScroll: true })
  }, [sent])

  const enter = () => {
    window.clearTimeout(leaving.current)
    setWriting(true)
  }
  const send = async () => {
    if (state === 'sending' || sent) return
    const no = wrong(address)
    if (no) {
      setState(no)
      string.current?.pluck(0.5, 7)
      return field.current?.focus()
    }
    setState('sending')
    string.current?.pluck(0.96, 11)
    const said = await join(address, trap.current?.value ?? '')
    if (!alive.current) return
    setState(said)
    if (said !== 'sent') return
    field.current?.blur()
    setWriting(false)
    string.current?.pluck(0.5, 9)
  }
  const change = () => {
    setState('open')
    flushSync(enter)
    field.current?.focus({ preventScroll: place === 'page' })
    field.current?.select()
  }

  const two = (w: string[], between = ' ') => (
    <>
      {w[0]}
      {between}
      <span>{w[1]}</span>
    </>
  )
  const Head = place === 'strip' ? 'h3' : 'h2'
  const seal = SEALS[`./seals/${paper ? 'black' : 'gold'}-${TODAY + 1}.webp`]
  const long = address.length > 21 ? Math.max(0.62, 21 / address.length) : 1

  return (
    <form
      className={['nl', `is-${place}`, paper ? 'is-paper' : 'is-dark', edition ? 'is-edition' : 'is-exhibition', `is-${wrongNow ? 'wrong' : state}`, writing ? 'is-writing' : '', motion ? '' : 'is-still'].join(' ')}
      style={{ ['--long' as string]: long }}
      noValidate
      onSubmit={(e) => e.preventDefault()}
      onFocus={seen}
      onPointerDown={seen}
    >
      <span className="nl-glow" aria-hidden="true" />
      {place !== 'strip' && <p className="nl-kick">{NEWS.name}</p>}
      <Head ref={head} className="nl-head" tabIndex={-1} key={sent ? 'sent' : 'open'}>
        {two(sent ? NEWS.sentHead : NEWS.head)}
      </Head>
      {(place !== 'strip' || sent) && (
        <p className="nl-lead" key={sent ? 'sent-lead' : 'lead'}>
          {sent ? (
            <>
              {NEWS.sentLead[0]}
              <b>{address.trim()}</b>
              {NEWS.sentLead[1]}
            </>
          ) : (
            NEWS.lead
          )}
        </p>
      )}

      <div className="nl-field">
        <label htmlFor={`${id}a`}>{NEWS.label}</label>
        <input
          ref={field}
          id={`${id}a`}
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          maxLength={200}
          placeholder={NEWS.label}
          value={address}
          readOnly={sent || state === 'sending'}
          aria-invalid={!!wrongNow && wrongNow !== 'busy' && wrongNow !== 'failed'}
          aria-describedby={`${id}n`}
          onTouchEnd={(e) => {
            // a phone, its own page: everything is in its place before the keyboard comes
            if (place !== 'page' || sent || document.activeElement === e.currentTarget) return
            e.preventDefault()
            flushSync(enter)
            field.current?.focus({ preventScroll: true })
          }}
          onFocus={() => {
            if (sent) return
            enter()
            string.current?.pluck(0.3, 4)
          }}
          onBlur={() => {
            // a moment's grace: a tap on the seal must find it where it stands
            leaving.current = window.setTimeout(() => setWriting(false), 260)
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            void send()
          }}
          onChange={(e) => {
            setAddress(e.target.value)
            if (wrongNow) setState('open')
            string.current?.pluck((e.target.selectionStart ?? 0) / 26, 5)
          }}
        />
        <Line ink={paper} motion={motion} api={string} />
        <p className="nl-note" id={`${id}n`} role="status">
          {sent ? (
            <>
              {NEWS.again[0]}
              <button type="button" onClick={change}>
                {NEWS.again[1]}
              </button>
              {NEWS.again[2]}
              {!SENDS && <em>{NEWS.demo}</em>}
            </>
          ) : (
            two(wrongNow ? NEWS[wrongNow] : NEWS.rhythm)
          )}
        </p>
      </div>

      <button className="nl-send" type="button" aria-disabled={sent || state === 'sending'} onMouseDown={(e) => e.preventDefault()} onClick={() => void send()}>
        <span className="nl-seal" aria-hidden="true" style={{ ['--seal' as string]: `url(${seal})` }}>
          <img src={seal} alt="" draggable={false} decoding="async" />
          <i>
            <i />
          </i>
        </span>
        <span className="nl-word">{sent ? NEWS.sent : state === 'sending' ? NEWS.sending : NEWS.send}</span>
      </button>

      {/* what only a machine fills in */}
      <input ref={trap} className="nl-trap" name="topic" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    </form>
  )
}
