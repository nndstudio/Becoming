/**
 * Beyond the Interface's pictures in the exhibition: his own screens, from his portfolio at NNdesign.co, and his own
 * works (docs/licences/interface-screens.md). Imported, so each is named by its contents.
 */
import { ART_BASE, ARTWORKS } from '../../content/story'
import k0 from '../../ed/ui/a/k0.webp'
import k0r from '../../ed/ui/a/k0r.webp'
import k1 from '../../ed/ui/a/k1.webp'
import k2 from '../../ed/ui/a/k2.webp'
import aps from './a/aps.webp'
import colour from './a/colour.webp'
import harley from './a/harley.webp'
import ink from './a/ink.webp'
import kiosk from './a/kiosk.webp'
import lexus from './a/lexus.webp'
import mazda from './a/mazda.webp'
import acts from './a/p-acts.webp'
import bgActs from './a/p-bg-acts.webp'
import bgGames from './a/p-bg-games.webp'
import bgParks from './a/p-bg-parks.webp'
import deck from './a/p-deck.webp'
import dial from './a/p-dial.webp'
import games from './a/p-games.webp'
import parks from './a/p-parks.webp'
import totem from './a/p-totem.webp'
import road from './a/road.webp'

export const PICTURES = {
  aps, colour, harley, ink, kiosk, lexus, mazda, road, k0, k0r, k1, k2, totem, deck, dial, parks, acts, games, bgParks, bgActs, bgGames,
  nirvana: ART_BASE + ARTWORKS.nirvana.file,
}
export type PictureName = keyof typeof PICTURES
export const PIRATES: PictureName[] = ['totem', 'deck', 'dial', 'parks', 'acts', 'games', 'bgParks', 'bgActs', 'bgGames']
export const GATES: PictureName[] = ['k0', 'k0r', 'k1', 'k2']
