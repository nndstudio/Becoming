/**
 * His APS Energy Estimator, built again so it works: the home, each appliance on or off and how often, on Usage; the
 * cooling and heating devices on Demand; the total and its bar follow. The layout, the names and the figures it opens on
 * are his design's (public/design/aps-estimator-usage.webp and -demand.webp); how they change as it is used is a sample's
 * (what a small home or an apartment uses against a large one, a degree of cooling), and its credit says so.
 */
import { cl, el } from './math'

interface Row {
  name: string
  on: boolean
  /** How many (loads or hours a week; degrees), its least and most; none for a device that is only on or off. */
  n?: number
  from?: number
  to?: number
  of: string
  /** What it uses at that. */
  use: (n: number) => number
}
const usage: Row[] = [
  { name: 'Clothes washer', on: true, n: 6, of: 'loads a week', use: (n) => (n * 22) / 6 },
  { name: 'Clothes dryer', on: true, n: 6, of: 'loads a week', use: (n) => (n * 103) / 6 },
  { name: 'Electric oven', on: true, n: 2, of: 'hours a week', use: (n) => n * 5.5 },
  { name: 'Electric stove', on: true, n: 5, of: 'hours a week', use: (n) => n },
  { name: 'Dishwasher', on: true, n: 4, of: 'loads a week', use: (n) => n * 4.5 },
]
const demand: Row[] = [
  { name: 'Air Conditioner', on: true, n: 78, from: 68, to: 86, of: 'degrees', use: (n) => 4.6 * (1 + (78 - n) * 0.05) },
  { name: 'Heat Pump', on: false, of: '', use: () => 3 },
  { name: 'Ceiling Fan', on: true, of: '', use: () => 0.1 },
]
/** A small home, a large one (his figures), an apartment. */
const HOMES: [string, number, string][] = [
  ['Small home', 0.7, '<svg viewBox="0 0 22 20" aria-hidden="true"><path d="M11 1 1 10h3v9h5v-6h4v6h5v-9h3z"/></svg>'],
  ['Large home', 1, '<svg viewBox="0 0 29 20" aria-hidden="true"><path d="M9 3 1 10h2v9h5v-5h3v5h4v-9h2zM17 3l-2 1 7 6v9h4v-9h2z"/></svg>'],
  ['Apartment', 0.55, '<svg viewBox="0 0 22 20" aria-hidden="true"><path fill-rule="evenodd" d="M4 1h14v18h-5v-4H9v4H4zm3 3v2h2V4zm5 0v2h2V4zM7 8v2h2V8zm5 0v2h2V8z"/></svg>'],
]
const BAR = ['#005b8c', '#8ad4f8', '#8d1a5b', '#f47b20', '#2a8a2a']

export function estimator(many: number, used: () => void) {
  // a phone's has one appliance fewer, so a finger has room
  const tables = [usage.filter((r) => many > 4 || r.name !== 'Electric stove'), demand].map((t) => t.map((r) => ({ ...r })))
  const root = el(`<div class="ed-ui-aps" role="group" aria-label="APS Energy Estimator">
    <h4>Energy Estimator</h4>
    <div class="aps-tabs">${['Usage', 'Demand'].map((n, i) => `<button type="button" data-tab="${i}">${n}</button>`).join('')}</div>
    <div class="aps-homes">${HOMES.map(([n, , icon], i) => `<button type="button" data-home="${i}">${icon}${n}</button>`).join('')}</div>
    <div class="aps-rows" style="--rows:${many}"></div>
    <p class="aps-total"><span></span><strong aria-hidden="true"></strong><output class="sr-only"></output></p>
    <div class="aps-bar" aria-hidden="true">${BAR.map((c) => `<i style="background:${c}"></i>`).join('')}</div>
  </div>`)
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!
  const list = q('.aps-rows')
  const total = q('strong')
  let tab = 0
  let home = 1
  let sum = 0
  let shown = 0
  const mark = (n: number) => (tab ? n.toFixed(1) : String(Math.round(n)))

  const rows = () => {
    list.innerHTML = tables[tab]
      .map(
        (r, i) => `<div class="aps-row"><span>${r.name}</span><button type="button" class="aps-switch" role="switch" data-on="${i}" aria-label="${r.name}"></button>${
          r.n === undefined
            ? '<span></span>'
            : `<div class="aps-step"><button type="button" data-less="${i}" aria-label="${r.name}: fewer ${r.of}">−</button><b></b><button type="button" data-more="${i}" aria-label="${r.name}: more ${r.of}">+</button></div>`
        }<em></em></div>`,
      )
      .join('')
  }
  const set = () => {
    const t = tables[tab]
    const v = t.map((r) => (r.on ? r.use(r.n ?? 1) * HOMES[home][1] : 0))
    ;[...list.children].forEach((e, i) => {
      const r = t[i]
      e.querySelector('.aps-switch')!.setAttribute('aria-checked', String(r.on))
      const n = e.querySelector('b')
      if (n) n.textContent = r.on ? `${r.n}${tab ? '°' : ''}` : tab ? '' : '0'
      e.querySelector('em')!.textContent = mark(v[i])
    })
    root.querySelectorAll('[data-tab]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === tab)))
    root.querySelectorAll('[data-home]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === home)))
    sum = v.reduce((a, b) => a + b, 0)
    root.querySelectorAll<HTMLElement>('.aps-bar i').forEach((b, i) => (b.style.width = `${((v[i] ?? 0) / Math.max(sum, 0.001)) * 100}%`))
    q('.aps-total span').textContent = tab ? 'Total estimated demand kW' : 'Total estimated usage kWh'
    q('output').textContent = mark(sum)
  }
  root.addEventListener('click', (e) => {
    const d = (e.target as Element).closest('button')?.dataset
    if (!d) return
    const t = tables[tab]
    const by = (i: string, n: number) => {
      const r = t[+i]
      if (r.n === undefined) return
      if (!r.on) r.on = true
      r.n = cl(r.n + n, r.from ?? 0, r.to ?? 40)
    }
    if (d.tab && +d.tab !== tab) {
      tab = +d.tab
      rows()
      shown = 0
    }
    if (d.home) home = +d.home
    if (d.on) t[+d.on].on = !t[+d.on].on
    if (d.less) by(d.less, -1)
    if (d.more) by(d.more, 1)
    set()
    used()
  })
  rows()
  set()
  shown = sum
  return {
    el: root,
    /** The total runs to its new figure. */
    step: (dt: number) => {
      shown += (sum - shown) * Math.min(1, dt * 7)
      if (Math.abs(sum - shown) < 0.02) shown = sum
      const x = mark(shown)
      if (total.textContent !== x) total.textContent = x
    },
  }
}
