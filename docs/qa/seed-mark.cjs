// His mark, 01 Seed (src/assets/brand/becoming-nn-seed.svg, his own file), for the pictures made in Chromium (the
// share card, the room's and Chapter VI's share pictures), drawn as the site draws it (src/Seed.tsx): in
// currentColor, on his drawing's own bounds padded by 4 of its 512 units, BNN `hair` px wide on a mark `size` px
// tall, and his other lines in his file's own proportion (circles 1.6, axis 1.35, nodes 1.5 to the letters' 2.6).
//
//   const seed = require('./seed-mark.cjs')
//   `<span class="mark">${seed(1.2, 40)}</span>`
const fs = require('node:fs')
const path = require('node:path')

const FILE = path.resolve(__dirname, '../../src/assets/brand/becoming-nn-seed.svg')
const VIEW = [12.9, 12.9, 486.2, 486.2]
const LETTERS = 2.6

module.exports = function seed(hair, size) {
  const k = (hair * VIEW[2]) / size / LETTERS
  const svg = fs
    .readFileSync(FILE, 'utf8')
    .replace(/<title>[^<]*<\/title>/, '')
    .replace(/ id="[^"]*"/g, '')
    .replace(/#000000/g, 'currentColor')
    .replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(+w * k).toFixed(3)}"`)
    .replace(' width="512" height="512" viewBox="0 0 512 512"', ` width="${size}" height="${size}" viewBox="${VIEW.join(' ')}" aria-hidden="true"`)
  if (!svg.includes(`viewBox="${VIEW.join(' ')}"`)) throw new Error(`unexpected header in ${FILE}`)
  return svg
}
