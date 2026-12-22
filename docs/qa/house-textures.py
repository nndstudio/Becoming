"""The House of Light's pictures for the site (src/house/): the glass, the rose, the doors and the title as drawn by
docs/research/house-of-light/art, made small enough to send. python3 -I docs/qa/house-textures.py <tex dir>
A window is kept as light alone: its colour times how much light passes (rgb * a^(1/2.2)), so no picture needs alpha.
Two sizes: a computer's and a phone's (public/house/<name>.webp, <name>-s.webp)."""
import sys, os
import numpy as np
from PIL import Image
src, out = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/house')
os.makedirs(out, exist_ok=True)
def light(p):
    a = np.asarray(Image.open(p).convert('RGBA'), np.float32) / 255
    return Image.fromarray((a[..., :3] * a[..., 3:] ** (1 / 2.2) * 255 + .5).astype(np.uint8))
def save(im, name, size, small, q=80, qs=80):
    for s, n, k in ((size, name, q), (small, name + '-s', qs)):
        if s: (im if im.size == s else im.resize(s, Image.LANCZOS)).save(f'{out}/{n}.webp', quality=k, method=6)
for k in range(10): save(light(f'{src}/w{k}.png'), f'w{k}', (1024, 2048), (512, 1024), 78, 80)
save(light(f'{src}/rose.png'), 'rose', (2048, 2048), (1536, 1536), 80, 78)
save(Image.open(f'{src}/rose-lines.png').convert('L'), 'rose-lines', (2048, 2048), (1536, 1536), 70, 70)
save(Image.open(f'{src}/door.png').convert('L'), 'door', (2048, 2048), (1280, 1280), 72, 72)
Image.open(f'{src}/title.png').convert('L').save(f'{out}/title.webp', lossless=True, method=6)
