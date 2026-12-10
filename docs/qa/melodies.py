"""
Paintings that sing: one short melody per work in the collection, read from
the work's own pixels, left to right (docs/research treatment, 2026-12-10).

Each vertical slice of the work is one eighth note:
  pitch    = where the light sits in the slice (higher in the work = higher
             note), spread over the work's own range of light as a scale
             degree 0..9 (played in the song's key)
  velocity = the slice's contrast and colour (a vivid, contrasted slice is
             played louder)
  rest     = a slice that is almost all dark and flat
Portrait works give 8 notes, square 10, landscape 12.

The image is only read, never changed. Run from the repo root:
  python3 docs/qa/melodies.py   ->  src/content/melodies.json
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = (ROOT / 'src/content/collection.ts').read_text()
FILES = re.findall(r"(n\d\d): \{ id: 'n\d\d', file: '([^']+)'", SRC)

out = {}
for key, file in FILES:
    im = Image.open(ROOT / 'public/artwork' / file).convert('RGB')
    w, h = im.size
    slices = 8 if w / h < 0.85 else 10 if w / h < 1.2 else 12
    im = im.resize((slices * 16, 96), Image.LANCZOS)
    rgb = np.asarray(im, dtype=np.float64) / 255.0
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722])
    mx, mn = rgb.max(axis=2), rgb.min(axis=2)
    sat = np.where(mx > 1e-6, (mx - mn) / np.maximum(mx, 1e-6), 0.0)
    rows = np.linspace(1.0, 0.0, lum.shape[0])[:, None]  # 1 at the top
    notes = []
    for s in range(slices):
        L = lum[:, s * 16:(s + 1) * 16]
        S = sat[:, s * 16:(s + 1) * 16]
        if L.mean() < 0.07 and L.std() < 0.05:
            notes.append(None)
            continue
        # Where the light sits: the centroid of the slice's brightest pixels.
        cut = np.quantile(L, 0.8)
        wgt = np.where(L >= cut, L, 0.0)
        height = float((wgt * rows).sum() / max(wgt.sum(), 1e-6))
        vel = float(np.clip(0.3 + L.std() * 1.2 + S.mean() * 0.4, 0.3, 0.9))
        notes.append([height, round(vel, 2)])
    # Each work's own range of light, spread over degrees 0..9, so a work
    # whose light barely moves still sings a line (a span of at least 0.25).
    hs = [n[0] for n in notes if n]
    lo, hi = (min(hs), max(hs)) if hs else (0, 1)
    mid, span = (lo + hi) / 2, max(hi - lo, 0.25)
    for n in notes:
        if n:
            n[0] = int(round(np.clip((n[0] - mid) / span + 0.5, 0, 1) * 9))
    out[key] = notes

(ROOT / 'src/content/melodies.json').write_text(json.dumps(out, separators=(',', ':')) + '\n')
print(len(out), 'works')
for k in list(out)[:6]:
    print(k, out[k])
