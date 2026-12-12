/**
 * Small facts shared with the parts of the site that load only when opened
 * (the watercolour studio, the journey poster), so the first download need
 * not carry them.
 */
import type { ArtworkId } from './story'

/** The watercolour studio's pages: his line works (Watercolour.tsx). */
export const PAGES = ['n05', 'n34', 'n11', 'ink'] as const satisfies readonly ArtworkId[]
export type PageId = (typeof PAGES)[number]

/** The chapters seen in this browser, in order (journey.ts, the guide's trail). */
export const SEEN_KEY = 'becoming.seen'
