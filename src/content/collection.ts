/**
 * The artist's works from nnart.co (the artist's own studio site), added at
 * the artist's request on 2026-12-09. Files are the site's own web copies,
 * byte for byte (most are 640 px on the long side; supply originals to
 * replace them). Titles are not published in the site's code: `title` is
 * left out until the artist supplies them. Alt text describes what is
 * visible and quotes lettering that appears in the work itself.
 *
 * Not included: room mock-ups and generated backgrounds from the site, the
 * site copy of "Jesus is King" (already in the exhibition), and the INRI
 * crucifixion (identical to inri.webp, hung in Chapter IV since the artist
 * approved it by name, 2026-12-11).
 *
 * Regenerate the list with docs/qa/nnart-import.md.
 */
import type { Artwork } from './story'

export interface CollectedWork extends Artwork {
  /** Key of the image on nnart.co (for tracing back to the site). */
  source: string
  title?: string
  /** Replaced by the artist's own original file (2026-12-10), not the site's web copy. */
  original?: boolean
}

/** 37 works for the collection wall in "Still becoming", in the site's own order. */
export const COLLECTION = {
  n01: { id: 'n01', file: 'collection/n01.webp', width: 427, height: 640, alt: "A skull in deep shadow with a cross burning in a flame above it, on a dark engraved panel", crop: [0, 0, 1, 1], source: 'slot.01' },
  n02: { id: 'n02', file: 'collection/n02.webp', width: 427, height: 640, alt: "Praying hands holding a rosary, in red, orange and gold, inside an ornate poster frame with a crown", crop: [0, 0, 1, 1], source: 'slot.02' },
  n03: { id: 'n03', file: 'collection/n03.webp', width: 427, height: 640, alt: "Sepia engraving of a roaring lion wearing a Star of David pendant, in an ornamental border", crop: [0, 0, 1, 1], source: 'slot.04' },
  n04: { id: 'n04', file: 'collection/n04.jpg', width: 640, height: 480, alt: "Watercolour portrait of Jesus in profile, dissolving into washes of blue, orange and red", crop: [0, 0, 1, 1], source: 'slot.05' },
  n05: { id: 'n05', file: 'collection/n05.jpg', width: 640, height: 427, alt: "Black-and-white floral frame around a woman's face crowned with ornament, on textured paper", crop: [0, 0, 1, 1], source: 'slot.08' },
  n06: { id: 'n06', file: 'collection/n06.webp', width: 678, height: 960, alt: "Collage portrait: a woman's face in profile among grey lilies, broken geometric planes and a touch of green", crop: [0, 0, 1, 1], source: 'slot.09' },
  n07: { id: 'n07', file: 'collection/n07.webp', width: 427, height: 640, alt: "Dark painting of a body lowered from the cross, a faint golden halo, with the words The Descent beneath", crop: [0, 0, 1, 1], source: 'slot.10' },
  n08: { id: 'n08', file: 'collection/n08.webp', width: 427, height: 640, alt: "Poster of praying hands with a rosary and a dove, in red, black and cream, reading Pray without ceasing", crop: [0, 0, 1, 1], source: 'slot.11' },
  n09: { id: 'n09', file: 'collection/n09.webp', width: 640, height: 640, alt: "A cracked skull crowned with a red flame and a cross, with small Christian symbols on black", crop: [0, 0, 1, 1], source: 'slot.13' },
  n10: { id: 'n10', file: 'collection/n10.webp', width: 427, height: 640, alt: "Sepia engraving of a sailing ship above an octopus and a diver's helmet, in an ornate frame", crop: [0, 0, 1, 1], source: 'slot.14' },
  n11: { id: 'n11', file: 'collection/n11.webp', width: 427, height: 640, alt: "Pencil drawing of an underwater scene: a whale, turtles, an octopus, a diver's helmet and a mermaid", crop: [0, 0, 1, 1], source: 'slot.15' },
  n12: { id: 'n12', file: 'collection/n12.webp', width: 427, height: 640, alt: "A roaring golden lion with a Star of David before the domes and walls of Jerusalem, in purple and gold", crop: [0, 0, 1, 1], source: 'slot.16' },
  n13: { id: 'n13', file: 'collection/n13.webp', width: 453, height: 640, alt: "Tattoo-style poster of a woman with sugar-skull make-up and roses, titled Alexandria", crop: [0, 0, 1, 1], source: 'slot.17' },
  n14: { id: 'n14', file: 'collection/n14.jpg', width: 640, height: 640, alt: "Profile of a woman with sugar-skull face paint and flowers in her hair, against a deep blue glow", crop: [0, 0, 1, 1], source: 'slot.18' },
  n15: { id: 'n15', file: 'collection/n15.jpg', width: 640, height: 640, alt: "A girl with blue hair, sugar-skull make-up and red flowers, on dark purple", crop: [0, 0, 1, 1], source: 'slot.19' },
  n16: { id: 'n16', file: 'collection/n16.jpg', width: 802, height: 960, alt: "Tattoo flash of a woman's face beside a red demon mask, with roses, under the words Not today Satan", crop: [0, 0, 1, 1], source: 'slot.20' },
  n17: { id: 'n17', file: 'collection/n17.jpg', width: 640, height: 640, alt: "Black-and-grey portrait of a woman with sugar-skull face paint and a rose", crop: [0, 0, 1, 1], source: 'slot.21' },
  n18: { id: 'n18', file: 'collection/n18.jpg', width: 1200, height: 1800, alt: "A blue eye surrounded by pale blue flowers and leaves, on black", crop: [0, 0, 1, 1], source: 'slot.23', original: true },
  n19: { id: 'n19', file: 'collection/n19.webp', width: 427, height: 640, alt: "A roaring lion in purple and gold with a Star of David, on yellow", crop: [0, 0, 1, 1], source: 'slot.24' },
  n20: { id: 'n20', file: 'collection/n20.webp', width: 640, height: 640, alt: "Anniversary illustration of a woman with sugar-skull make-up and roses, with a winged 25th", crop: [0, 0, 1, 1], source: 'slot.25' },
  n21: { id: 'n21', file: 'collection/n21.webp', width: 427, height: 640, alt: "Dark painting of the risen Christ in robes and light, with the words The Resurrection beneath", crop: [0, 0, 1, 1], source: 'slot.26' },
  n22: { id: 'n22', file: 'collection/n22.webp', width: 640, height: 427, alt: "A golden crucifix glowing in darkness, the cross marked INRI, with small crosses around it", crop: [0, 0, 1, 1], source: 'slot.27' },
  n23: { id: 'n23', file: 'collection/n23.webp', width: 640, height: 427, alt: "Six gilded panels of women from scripture: Ruth, Esther, Mary, Song of Solomon, Deborah, the woman at the well", crop: [0, 0, 1, 1], source: 'slot.30' },
  n24: { id: 'n24', file: 'collection/n24.webp', width: 512, height: 640, alt: "Four dark gilded panels: Wolves in sheep's clothing, Angel of light, Test the spirits, Narrow gate", crop: [0, 0, 1, 1], source: 'slot.31' },
  n25: { id: 'n25', file: 'collection/n25.webp', width: 2560, height: 1707, alt: "Black-and-white illustration of an anatomical heart among dense flowers and leaves", crop: [0, 0, 1, 1], source: 'slot.35' },
  n26: { id: 'n26', file: 'collection/n26.webp', width: 1280, height: 960, alt: "Two blue eyes above a red sun and a great breaking wave", crop: [0, 0.117, 1, 1], source: 'slot.36' },
  n27: { id: 'n27', file: 'collection/n27.webp', width: 1447, height: 2048, alt: "A woman's face in blue with flowing hair lines, beside the words Peace, love, hope", crop: [0, 0, 1, 1], source: 'slot.37' },
  n28: { id: 'n28', file: 'collection/n28.webp', width: 2265, height: 2894, alt: "An anatomical heart with an eye, held in open hands, inside a black baroque frame with red light", crop: [0, 0, 1, 1], source: 'slot.38' },
  n29: { id: 'n29', file: 'collection/n29.webp', width: 1799, height: 2310, alt: "Christ on a cream cross over a red ornamental pattern, with Hebrew lettering above", crop: [0, 0, 1, 1], source: 'slot.39' },
  n30: { id: 'n30', file: 'collection/n30.webp', width: 950, height: 1280, alt: "Pin-up style portrait of a woman in gold jewellery and a yellow top, titled Esther", crop: [0, 0, 1, 1], source: 'slot.40' },
  n31: { id: 'n31', file: 'collection/n31.webp', width: 948, height: 1280, alt: "Pin-up style portrait of a woman with dark hair, jewels and tattoos, titled Delilah", crop: [0, 0, 1, 1], source: 'slot.41' },
  n32: { id: 'n32', file: 'collection/n32.webp', width: 1362, height: 1800, alt: "Sepia line drawing of the crucifixion surrounded by swirling patterns, roses and a star", crop: [0, 0, 1, 1], source: 'slot.42', original: true },
  n33: { id: 'n33', file: 'collection/n33.webp', width: 640, height: 960, alt: "A snarling wolf in an orange baroque frame on black, under the words Watch out for wolves in sheep's clothing", crop: [0, 0, 1, 1], source: 'banner.background' },
  // The artist's own file, 2026-12-11, replacing the site's 640 px web copy (same work, same framing).
  n34: { id: 'n34', file: 'collection/n34.webp', width: 1800, height: 1200, alt: "Black-and-white engraving of a dove with open wings and a crown above the face of Jesus, eyes closed, wearing the crown of thorns, before a cross among clouds and scrolling ornament", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-11', original: true },
  n35: { id: 'n35', file: 'collection/n35.jpg', width: 1800, height: 1200, alt: "Weathered painting of Christ with a crown of thorns before a red sun, with Jesus is King in script", crop: [0, 0, 1, 1], source: 'hero.statue', original: true },
  n36: { id: 'n36', file: 'collection/n36.webp', width: 1350, height: 1800, alt: "Sepia drawing of a lion facing forward, wearing a Star of David pendant, in an arched frame", crop: [0, 0, 1, 1], source: 'services.poster', original: true },
  n37: { id: 'n37', file: 'collection/n37.jpg', width: 640, height: 308, alt: "Line drawing of a sailing ship on a blue wave surrounded by octopus tentacles", crop: [0, 0, 1, 1], source: 'desert.road' },
  // Supplied by the artist from his phone, 2026-12-10: n42–n48 were made for Chapter V, The Breaking.
  n38: { id: 'n38', file: 'collection/n38.webp', width: 1024, height: 1536, alt: "Sepia painting of a hooded, winged figure in armour resting on a sword before a burning cross, above a cracked skull, in a stone arch lettered POST TENEBRAS LUX", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  n39: { id: 'n39', file: 'collection/n39.webp', width: 1024, height: 1536, alt: "Painting of saguaro cacti and distant buttes at night under a full moon, lettered Saguaro Moon", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  n40: { id: 'n40', file: 'collection/n40.webp', width: 1024, height: 1024, alt: "Painting of a red-rock butte and a saguaro under a full moon in a green night sky", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  n41: { id: 'n41', file: 'collection/n41.webp', width: 1024, height: 1024, alt: "Painting of a road running towards red sandstone spires under a summer sky, a saguaro beside it", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  n42: { id: 'n42', file: 'collection/n42.webp', width: 1024, height: 1536, alt: "Charcoal drawing of a man crying out, his hands at his chest around a burning orange light, red lines running out from it", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  n43: { id: 'n43', file: 'collection/n43.webp', width: 1024, height: 1024, alt: "A dark silhouette with open hands before white rays, a red light cracking at the heart", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  n44: { id: 'n44', file: 'collection/n44.webp', width: 1024, height: 1536, alt: "Charcoal drawing of a gaunt, cracked figure looking down, a red light at his chest", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  n45: { id: 'n45', file: 'collection/n45.webp', width: 1024, height: 1536, alt: "Charcoal drawing of a cracked, seated figure bowed in shadow, a red heart glowing in his chest", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  n46: { id: 'n46', file: 'collection/n46.webp', width: 1024, height: 1024, alt: "A figure in darkness, red veins of light branching from his heart through his body", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  n47: { id: 'n47', file: 'collection/n47.webp', width: 1024, height: 1536, alt: "Charcoal drawing of a crouched, cracked figure bent towards the ground, pale wings of light rising behind him, a red light at his heart", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  n48: { id: 'n48', file: 'collection/n48.webp', width: 1024, height: 1536, alt: "A dark figure with raised hands before pale wings of light, a red star of light at his heart", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-10', original: true },
  // Supplied by the artist, 2026-12-11, with his works of Jesus for Chapter IV, I believe.
  n49: { id: 'n49', file: 'collection/n49.webp', width: 1800, height: 1200, alt: "Black ink drawing of a lion in profile, its mane streaming back into splashes of ink, on worn cream paper, lettered LION OF JUDA", crop: [0, 0, 1, 1], source: 'artist upload, 2026-12-11', original: true },
} as const satisfies Record<string, CollectedWork>

/** The artist's Arizona desert paintings, hung through the opening titles. Paintings, not footage. */
export const ARIZONA = {
  az01: { id: 'az01', file: 'arizona/az01.webp', width: 427, height: 640, alt: "Painting of an empty road running through red rock canyons under a cloudy sky", crop: [0, 0, 1, 1], source: 'slot.28' },
  az02: { id: 'az02', file: 'arizona/az02.webp', width: 640, height: 640, alt: "Painting of red sandstone buttes glowing above a desert plain", crop: [0, 0, 1, 1], source: 'slot.32' },
  az03: { id: 'az03', file: 'arizona/az03.webp', width: 640, height: 640, alt: "Painting of a desert plain with distant red buttes and a saguaro cactus", crop: [0, 0, 1, 1], source: 'slot.43' },
} as const satisfies Record<string, CollectedWork>
