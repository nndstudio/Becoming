/**
 * The door to the meditation room in the Menu (approved mockup, 2026-12-19): the room's own light round the flower of
 * life (door/light.ts), the room's name over it as the room's door has it, his first line beneath. Choosing it, the
 * Menu goes quiet, the music fades and the door opens into the room's door, then the room's page (/meditation/).
 * A link to the room's address, so it can also be opened in a new tab or copied. Without WebGL the door is drawn in
 * CSS: the flower in gold hairlines over the room's mist, and the way in is a dissolve.
 */
import { useEffect, useRef } from 'react'
import { audio } from './audio/engine'
import { ROOM_LINES, ROOM_VOICE } from './content/meditation'
import { DoorLight, WAY_IN, WAY_IN_STILL } from './door/light'
import { hourLight } from './content/localtime'

/** The room's page, one folder below the site's. */
export const ROOM_URL = import.meta.env.BASE_URL + 'meditation/'

/** The flower of life: 19 circles of radius 1 and the circle round them (radius 3), as the room draws it. */
const FLOWER = (() => {
  const c: [number, number][] = []
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const x = i + j * 0.5
      const y = j * 0.8660254
      if (Math.hypot(x, y) <= 2.001) c.push([x, y])
    }
  return c
})()

let warmed = false
/** While the visitor looks at the door, the room is fetched once a visit (never when saving data): its page, its script
 * and style, and her four phrases (about 200 KB), so the room opens on its door at once. */
function warm() {
  if (warmed) return
  warmed = true
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
  const room = new URL(ROOM_URL, location.href)
  const get = (u: string) => fetch(u, { priority: 'low' } as RequestInit).catch(() => null)
  void get(room.href).then(async (r) => {
    if (!r?.ok) return
    const html = await r.text()
    for (const m of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)) void get(new URL(m[1], room).href)
  })
  for (const v of ROOM_VOICE) void get(new URL(import.meta.env.BASE_URL + v, location.href).href)
}

export function RoomDoor({ motion, onLeave }: { motion: boolean; onLeave: () => void }) {
  const disc = useRef<HTMLSpanElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const light = useRef<DoorLight | null>(null)
  const going = useRef(false)
  useEffect(() => {
    const l = new DoorLight(canvas.current!, disc.current!, motion)
    light.current = l
    const hour = hourLight()
    disc.current!.style.setProperty('--door-sky', hour.sky)
    disc.current!.style.setProperty('--door-shaft', hour.shaft + '55')
    const id = window.setTimeout(warm, 1200)
    if (import.meta.env.DEV || new URLSearchParams(location.search).has('qa')) (window as unknown as Record<string, unknown>).__door = l
    return () => {
      window.clearTimeout(id)
      l.destroy()
      light.current = null
    }
  }, [motion])

  const go = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (going.current) return
    going.current = true
    const href = e.currentTarget.href
    onLeave()
    audio.leave(motion ? WAY_IN : WAY_IN_STILL)
    document.documentElement.classList.add('left-for-room')
    const enterRoom = () => {
      try {
        // the way in has ended on the room's door: the room's page opens on it, its circle whole (it drew itself here)
        sessionStorage.setItem('becoming.door', String(Date.now()))
      } catch {
        /* private mode: the room draws its circle as it loads */
      }
      location.assign(href)
    }
    const l = light.current
    if (l?.hasGL) l.leave(enterRoom)
    else window.setTimeout(enterRoom, WAY_IN_STILL * 1000)
  }

  return (
    <a
      className="room-door"
      href={ROOM_URL}
      onClick={go}
      onPointerEnter={() => light.current?.hold(true)}
      onPointerLeave={() => light.current?.hold(false)}
      onFocus={() => light.current?.hold(true)}
      onBlur={() => light.current?.hold(false)}
    >
      <span className="room-door-disc" ref={disc} aria-hidden="true">
        <canvas ref={canvas} />
        <svg className="room-door-flower" viewBox="-3.15 -3.15 6.3 6.3">
          {FLOWER.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={1} className={i === 9 ? 'is-door' : undefined} vectorEffect="non-scaling-stroke" />
          ))}
          <circle cx={0} cy={0} r={3} vectorEffect="non-scaling-stroke" />
        </svg>
      </span>
      <span className="room-door-label">The meditation room</span>
      <span className="room-door-line">{ROOM_LINES[0]}</span>
    </a>
  )
}
