/**
 * Beyond the Interface's designs beside his words (stage.ts), as the page and the voice ask for them. The stage and three
 * are loaded with the story's first scene, or quietly once its title has arrived.
 */
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type Ref } from 'react'
import { saving } from '../arrive'
import { lackOf, measure, smallHeight } from '../frame'
import type { Stage } from './stage'

export interface InterfaceApi {
  /** The scene beside passage p of section sec (sec -1: none). `whole`: nothing is being read, so it is all said. */
  show: (sec: number, p: number, n: number, whole: boolean) => void
  /** The share of that passage said. */
  said: (sec: number, p: number, k: number, n: number) => void
}

/** Phones: board pixels from the screen's top to where his words begin under a scene (it starts at TOP, under the bar),
 *  and how much of what a short screen lacks the scene gives. */
const FOOT = 404
const TOP = 52
const GIVES = 0.45

export function Interface({ phone, motion, api }: { phone: boolean; motion: boolean; api: Ref<InterfaceApi> }) {
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage | null>(null)
  const at = useRef({ sec: -1, p: 0, n: 1, k: 0 })
  const size = useRef<[number, number]>([0, 0])
  const load = useRef<() => void>(() => {})

  useLayoutEffect(() => {
    let raf = 0
    const fit = () => {
      const { u } = measure('story')
      const less = phone ? lackOf(u, smallHeight()) * GIVES : 0
      const f = 1 - less / (FOOT - 8 - TOP)
      if (size.current[0] === u && size.current[1] === f) return
      size.current = [u, f]
      // his words begin under it (ed.css .has-ui)
      host.current?.parentElement?.style.setProperty('--ui-foot', String(FOOT - less))
      stage.current?.size(u, f)
    }
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(fit)
    }
    fit()
    addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', on)
    }
  }, [phone])

  useEffect(() => {
    let gone = false
    let asked = false
    load.current = () => {
      if (asked) return
      asked = true
      void import('./stage').then((m) => {
        if (gone || !host.current) return
        const s = (stage.current = m.stage(host.current, phone, motion))
        s.size(...size.current)
        const a = at.current
        s.show(a.sec, a.p)
        if (a.sec >= 0) s.said(a.p, a.k, a.n)
      })
    }
    if (at.current.sec >= 0) load.current()
    const t = saving() ? 0 : window.setTimeout(load.current, 4500)
    return () => {
      gone = true
      window.clearTimeout(t)
      stage.current?.end()
      stage.current = null
    }
  }, [phone, motion])

  useImperativeHandle(
    api,
    () => ({
      show: (sec, p, n, whole) => {
        at.current = { sec, p, n, k: whole ? 1 : 0 }
        if (sec >= 0) load.current()
        stage.current?.show(sec, p)
        if (sec >= 0 && whole) stage.current?.said(p, 1, n)
      },
      said: (sec, p, k, n) => {
        const a = at.current
        if (sec !== a.sec || p !== a.p) return
        a.k = k
        stage.current?.said(p, k, n)
      },
    }),
    [],
  )

  return useMemo(() => <div ref={host} className="ed-ui" />, [])
}
