# Chapter VI's studio photograph (The career behind the person): a plain edit, approved by the artist with the
# pictures mockup (2026-12-18, "Yes I approve"). The TV at the photo's right edge showed a bright picture; here
# it is switched off: its screen becomes dark glass, a touch lighter at the top where the room's light falls,
# with a faint diagonal sheen of the room's blue backlight and the photo's own grain level, and a 0.6 px
# softening of the seam with the bezel. Nothing generated: a gradient, a sheen and noise, nothing else changed.
#
#   python3 -I docs/qa/story-screen-off.py <studio.jpg (2000 x 1125)> <out.png>
#
# Then docs/qa/story-media.py --photo blue-studio=<out.png>.
import random, sys
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
W, H = im.size
if (W, H) != (2000, 1125):
    sys.exit(f'expected the 2000 x 1125 photograph he sent, not {W} x {H}: the screen is measured on it')
X0, Y0, X1, Y1 = 1735, 416, W, 771  # the screen inside the bezel (measured)
px = im.load()
random.seed(7)
for y in range(Y0, Y1):
    v = (y - Y0) / (Y1 - Y0)
    for x in range(X0, X1):
        u = (x - X0) / (X1 - X0)
        # Dark glass, a touch lighter at the top where the room's light falls on it.
        r, g, b = 9 - 3 * v, 13 - 4 * v, 21 - 6 * v
        # A faint diagonal sheen of the blue backlight across the glass.
        d = abs((u * 0.55 + v * 0.45) - 0.38)
        s = max(0.0, 1 - d / 0.22) ** 2
        r += 2 * s
        g += 6 * s
        b += 10 * s
        n = random.gauss(0, 1.1)
        px[x, y] = (max(0, int(r + n)), max(0, int(g + n)), max(0, int(b + n)))
# Soften the one-pixel seam with the bezel.
seam = im.crop((X0 - 2, Y0 - 2, X1, Y1 + 2)).filter(ImageFilter.GaussianBlur(0.6))
mask = Image.new('L', seam.size, 0)
mp = mask.load()
for y in range(seam.size[1]):
    for x in range(seam.size[0]):
        if x < 4 or y < 4 or y >= seam.size[1] - 4:
            mp[x, y] = 255
im.paste(seam, (X0 - 2, Y0 - 2), mask)
im.save(out)
print('ok', out)
