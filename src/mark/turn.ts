/**
 * Which of his logos stands today (the artist, 2026-12-22: "I'll want to have all of these used on various days of the
 * week"; one a day in turn, as the mockup he approved, "Build five logos"). The logos take their turn in their own
 * order, a day each, then round again, counted by the visitor's own calendar as the seal of the day is (`sealDay` in
 * seals.ts): the logo changes at the visitor's midnight, and a page left open keeps its logo until it is opened again.
 * Pure arithmetic on local dates: nothing is fetched or stored.
 *
 * QA: `?mark=<n>` shows logo n (1, 2, …) whatever the day.
 */

import { hourLight } from '../content/localtime'

/** Day 1, at local midnight (yyyy, m - 1, d): the first logo's, his Hexagonal seal's (Thursday 24 December 2026, as on
    the mockup he approved). If the upload to becomingnn.com falls on another day, set it to that day before the zip is
    built; after it, never move it. */
export const MARK_EPOCH = new Date(2026, 11, 24)
/** How many days each logo stands. */
export const MARK_DAYS = 1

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

/**
 * Night, where the visitor is: the way in shows his logo in his white by night and in his gold by day (the artist,
 * 2026-12-23: "maybe we can use white at night and gold during the day on rotation"). The hours are the site's own
 * (localtime.ts: night is 20:00 to 5:00), read once as the page loads, so the opening and the window always agree.
 * QA: `?hour=<0..23>`. His review preview is built with VITE_NIGHT=turn: white, then gold, by turns at each visit, so
 * he sees both at any hour.
 */
export const NIGHT: boolean = (() => {
  if (typeof location === 'undefined') return false
  if (import.meta.env.VITE_NIGHT === 'turn') {
    try {
      const white = localStorage.getItem('becoming.night') !== '1'
      localStorage.setItem('becoming.night', white ? '1' : '0')
      return white
    } catch {
      return true
    }
  }
  return hourLight().hour === 'night'
})()
