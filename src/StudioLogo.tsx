/**
 * The artist's logo from his art studio's site, nnart.co (the artist,
 * 2026-12-11: "add my logo from the website and have it link back to it").
 * Drawn as a mask in currentColor, so it takes each place's ink.
 *
 * Where a link leads to nnart.co his logo says so, never an arrow (the
 * artist, 2026-12-20; see Arrow.tsx): `StudioLogo` is the logo with its
 * address, `StudioSign` the logo after a link's own words.
 */
import type { CSSProperties } from 'react'
import logoUrl from './assets/brand/nnart-logo.webp'
import { STUDIO_URL } from './content/story'

const LOGO = { '--logo': `url(${logoUrl})` } as CSSProperties

export function StudioLogo({ className = '' }: { className?: string }) {
  return (
    <a className={`studio-logo ${className}`} href={STUDIO_URL} target="_blank" rel="noopener noreferrer" aria-label="Niels Art Studio, nnart.co (opens in a new tab)">
      <span className="studio-logo-mark" aria-hidden="true" style={LOGO} />
      <span className="studio-logo-site" aria-hidden="true">
        nnart.co
      </span>
    </a>
  )
}

export function StudioSign() {
  return <span className="studio-sign" aria-hidden="true" style={LOGO} />
}
