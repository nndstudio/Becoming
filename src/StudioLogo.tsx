/**
 * The artist's logo from his art studio's site, nnart.co (the artist,
 * 2026-12-11: "add my logo from the website and have it link back to it").
 * Drawn as a mask in currentColor, so it takes each place's ink.
 */
import logoUrl from './assets/brand/nnart-logo.webp'
import { STUDIO_URL } from './content/story'

export function StudioLogo({ className = '' }: { className?: string }) {
  return (
    <a className={`studio-logo ${className}`} href={STUDIO_URL} target="_blank" rel="noopener noreferrer" aria-label="Niels Art Studio, nnart.co (opens in a new tab)">
      <span className="studio-logo-mark" aria-hidden="true" style={{ ['--logo' as string]: `url(${logoUrl})` }} />
      <span className="studio-logo-site" aria-hidden="true">
        nnart.co ↗
      </span>
    </a>
  )
}
