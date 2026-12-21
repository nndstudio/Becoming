/**
 * Which of his logos stands today (the artist, 2026-12-20: "use all 4 logo versions and have logo change every 3
 * days"; since 2026-12-21 his two, the Hexagon and the Star: "I'd like to use these logo's instead of the other
 * logo's", "Approve Option 1", "Approve Star"). The logos take their turn in their own order, three days each,
 * then round again, counted by the visitor's own calendar as the seal of the day is (`sealDay` in seals.ts): the
 * logo changes at the visitor's midnight, and a page left open keeps its logo until it is opened again. Pure
 * arithmetic on local dates: nothing is fetched or stored.
 *
 * QA: `?mark=<n>` shows logo n (1, 2, …) whatever the day.
 */

/** Day 1, at local midnight (yyyy, m - 1, d): the day the logos go live on becomingnn.com (Monday 21 December
    2026, his "go live by latest tonight", so that his Hexagon, logo 1, stands first). If that upload falls on a
    later day, set it to that day before the upload; after it, never move it. */
export const MARK_EPOCH = new Date(2026, 11, 21)
/** How many days each logo stands. */
export const MARK_DAYS = 3

/** The visitor's day since day 1: 0 on it, negative before it. Rounded, since a day with a clock change is an hour
    longer or shorter than 24. */
export function markDay(now = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((today.getTime() - MARK_EPOCH.getTime()) / 86400000)
}

/** Which of `count` logos stands on that day (from 0), before day 1 as well: the turn runs both ways. */
export const markOf = (day: number, count: number): number => (((Math.floor(day / MARK_DAYS) % count) + count) % count)

/** Today's logo (from 0), or the one `?mark=` asks for (at most nine digits: a longer number is past what a
    Number holds exactly, and one of 309 digits or more is Infinity, which left no logo to draw and a blank page). */
export function markToday(count: number): number {
  const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('mark')
  if (q && /^\d{1,9}$/.test(q) && +q >= 1) return (+q - 1) % count
  return markOf(markDay(), count)
}
