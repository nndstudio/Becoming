import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * On its own domain (VITE_SITE_URL, e.g. https://becomingnn.com) the page
 * carries its canonical address and a share card: the colour portrait, the
 * artist's own work, as the image a link shows.
 */
function shareCard(): Plugin {
  const site = process.env.VITE_SITE_URL?.replace(/\/$/, '')
  return {
    name: 'share-card',
    transformIndexHtml(html) {
      if (!site) return html
      const d = 'BECOMING — an interactive autobiography by Niels Nielsen. A life told through art, sound and faith.'
      const tags = [
        `<link rel="canonical" href="${site}/" />`,
        `<meta property="og:type" content="website" />`,
        `<meta property="og:url" content="${site}/" />`,
        `<meta property="og:title" content="BECOMING — Niels Nielsen" />`,
        `<meta property="og:description" content="${d}" />`,
        `<meta property="og:image" content="${site}/artwork/color.jpg" />`,
        `<meta property="og:image:width" content="960" />`,
        `<meta property="og:image:height" content="960" />`,
        `<meta property="og:image:alt" content="The colour portrait by Niels Nielsen" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
      ]
      return html.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // BASE=./ builds a relocatable bundle (static hosts, previews, sub-paths).
  base: process.env.BASE ?? '/',
  plugins: [react(), shareCard()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
})
