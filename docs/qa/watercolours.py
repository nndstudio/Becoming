"""
The watercolour studio's paints, read from the artist's own colour works
(never chosen by hand): for each work, its most prominent vivid colours by
hue; then twelve spread around the colour wheel, each tagged with the work it
came from. Run from the repo root:
  python3 docs/qa/watercolours.py  ->  src/content/watercolours.json
"""
import colorsys
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'public/artwork'
WORKS = {
    'color': 'vibrant-magenta-cyan-yellow-portrait-flowing-niels-nielsen.jpg', 'nirvana': 'poster-woman-profile-eyes-closed-hair-niels-nielsen.webp', 'ornament': 'ornamental-heart-shaped-portrait-framed-flowers-niels-nielsen.webp', 'lion': 'roaring-lion-purple-gold-black-star-niels-nielsen.webp', 'king': 'poster-style-portrait-jesus-crown-thorns-niels-nielsen.webp',
    **{f'n{n:02d}': None for n in range(1, 38)},
    'az01': 'arizona/painting-empty-road-running-through-red-niels-nielsen.webp', 'az02': 'arizona/painting-red-sandstone-buttes-glowing-desert-niels-nielsen.webp', 'az03': 'arizona/painting-desert-plain-distant-red-buttes-niels-nielsen.webp',
}
for k in list(WORKS):
    if WORKS[k] is None:
        hit = [p for p in (ART / 'collection').glob(k + '.*')]
        WORKS[k] = str(hit[0].relative_to(ART)) if hit else None

cands = []  # (hue, sat, val, weight, work)
for work, f in WORKS.items():
    if not f:
        continue
    im = Image.open(ART / f).convert('RGB')
    im.thumbnail((160, 160))
    a = np.asarray(im, dtype=np.float64).reshape(-1, 3) / 255
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in a])
    vivid = hsv[(hsv[:, 1] > 0.45) & (hsv[:, 2] > 0.3)]
    if len(vivid) < 40:
        continue
    bins = np.floor(vivid[:, 0] * 24).astype(int) % 24
    for b in np.unique(bins):
        sel = vivid[bins == b]
        if len(sel) < 25:
            continue
        h, s, v = np.median(sel, axis=0)
        cands.append((float(h), float(s), float(v), len(sel), work))

# Twelve around the wheel: in each twelfth of the hue circle the colour most
# present in any one work.
paints = []
for slot in range(12):
    lo, hi = slot / 12, (slot + 1) / 12
    best = [c for c in cands if lo <= c[0] < hi and c[2] > 0.45]
    if not best:
        continue
    # The colour most present, favouring the clear and luminous (watercolour is laid thin).
    h, s, v, n, work = max(best, key=lambda c: c[3] * c[2] ** 2 * c[1])
    r, g, b = colorsys.hsv_to_rgb(h, min(s, 0.92), min(v, 0.95))
    paints.append({'hex': '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255)), 'from': work})

# Two more read by docs/qa/palettes.py (content/palettes.ts), where the
# wheel above lands on browns: the gold of Colorful Nirvana and the red of
# "Pray without ceasing" (n08).
paints.insert(1, {'hex': '#d9aa3c', 'from': 'nirvana'})
paints.insert(0, {'hex': '#bd1511', 'from': 'n08'})
# Neighbours too alike to tell apart on a swatch: keep the first.
def close(a, b):
    x = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    y = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return sum((p - q) ** 2 for p, q in zip(x, y)) ** 0.5 < 60
kept = []
for p in paints:
    if not any(close(p['hex'], k['hex']) for k in kept):
        kept.append(p)
paints = kept

# A wash for shadows: the blue-black of "Alexandria" (n13), its first colour in content/palettes.ts.
paints.append({'hex': '#252d42', 'from': 'n13'})
(ROOT / 'src/content/watercolours.json').write_text(json.dumps(paints, indent=1) + '\n')
for p in paints:
    print(p)
