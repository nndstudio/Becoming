import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './rec'
import './fonts.css'
import './index.css'
import App from './App.tsx'

// Type is drawn into the 3D scenes as well as the page: wait (briefly) for the
// faces so nothing is first set in a fallback and then redrawn (the lines are
// measured once, so his paragraphs must be in Chipno before they are split).
const FACES = ["400 1em 'Archivo Black'", "400 1em 'Anton'", "700 1em 'Bodoni Moda'", "italic 700 1em 'Bodoni Moda'", "italic 400 1em 'Bodoni Moda'", "400 1em 'Space Grotesk'", "700 1em 'Space Grotesk'", "400 1em 'Chipno'"]
const fonts = document.fonts ? Promise.all(FACES.map((f) => document.fonts.load(f))) : Promise.resolve()
const patience = new Promise((resolve) => setTimeout(resolve, 2500))

void Promise.race([fonts, patience]).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
