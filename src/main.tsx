import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import App from './App.tsx'

// Type is drawn into the 3D scenes as well as the page: wait (briefly) for the
// four faces so nothing is first set in a fallback and then redrawn.
const FACES = ["400 1em 'Archivo Black'", "400 1em 'Anton'", "700 1em 'Bodoni Moda'", "italic 700 1em 'Bodoni Moda'", "italic 400 1em 'Bodoni Moda'", "400 1em 'Space Grotesk'", "700 1em 'Space Grotesk'"]
const fonts = document.fonts ? Promise.all(FACES.map((f) => document.fonts.load(f))) : Promise.resolve()
const patience = new Promise((resolve) => setTimeout(resolve, 2500))

void Promise.race([fonts, patience]).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
