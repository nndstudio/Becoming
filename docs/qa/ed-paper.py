"""The edition's antique paper (the artist's own scan 4 of the six he sent on 2026-12-23: "Let's go ahead and use 4").
The number is N below; every file is named by it, so another sheet never meets the CDN's old files.

    python3 -I docs/qa/ed-paper.py

Reads archive/papers/antique-paper-4.jpg and writes public/ed/paper-4-p.webp (tall screens, 2:3) and paper-4-w.webp (wide
screens, the same sheet turned, 3:2), and the paper rising out of a night or black story, rise-paper-4-d|p.webp (the
night's own shape, public/ed/night-*.webp, filled with the sheet). Prints the sheet's flat tone: ed.css `--ground` and
art.json `rises.dawn`.
"""
import os
import numpy as np
from PIL import Image

N = 4
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'public', 'ed')
im = Image.open(os.path.join(ROOT, 'archive', 'papers', f'antique-paper-{N}.jpg')).convert('RGB')
# the scan's right side and foot show the book's gutter and its shadow: off, at 2:3
im = im.crop((8, 40, 8 + 1240, 40 + 1860))
tone = np.median(np.asarray(im).reshape(-1, 3), 0).round().astype(int)
print('tone #' + ''.join(f'{c:02x}' for c in tone))


def save(img, name, q):
    p = os.path.join(OUT, name)
    img.save(p, 'WEBP', quality=q, method=6)
    print(name, img.size, os.path.getsize(p) // 1024, 'KB')


wide = im.rotate(90, expand=True)
save(im, f'paper-{N}-p.webp', 74)
save(wide, f'paper-{N}-w.webp', 74)
for L in 'dp':
    a = Image.open(os.path.join(OUT, f'night-{L}.webp')).convert('RGBA').getchannel('A')
    w, h = a.size
    s = wide if L == 'd' else im
    k = w / s.width
    s = s.resize((w, round(s.height * k)), Image.LANCZOS).crop((0, 0, w, h))
    # its marks settle into the flat tone towards the foot, where the page carries on in it
    x = np.asarray(s).astype(np.float32)
    t = np.clip((np.arange(h) / h - 0.55) / 0.4, 0, 1)[:, None, None]
    t = t * t * (3 - 2 * t)
    x = x * (1 - t) + tone * t
    r = Image.fromarray((x + 0.5).clip(0, 255).astype(np.uint8)).convert('RGBA')
    r.putalpha(a)
    save(r, f'rise-paper-{N}-{L}.webp', 70)
