import sys, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
# Sharp: unsharp mask for crisp rock edges.
im = im.filter(ImageFilter.UnsharpMask(radius=2.2, percent=140, threshold=2))
a = np.asarray(im).astype(np.float32) / 255
lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
# Punchy, separated colour: saturation boost, stronger on warm (rock) hues.
r, g, b = a[..., 0], a[..., 1], a[..., 2]
warm = np.clip((r - b) * 2.2, 0, 1)
sat = 1.08 + 0.22 * warm
a = lum[..., None] + (a - lum[..., None]) * sat[..., None]
# Push the rock toward a vermilion/terracotta and the sky toward cobalt.
a[..., 0] += 0.02 * warm; a[..., 1] -= 0.01 * warm
sky = np.clip((b - r) * 2.0, 0, 1)
a[..., 0] -= 0.06 * sky; a[..., 1] += 0.025 * sky
# Contrast S-curve.
a = np.clip(a, 0, 1)
a = a + 0.22 * (a - 0.5) * (1 - np.abs(2 * a - 1))
# Aged print: lifted, warm blacks; slightly creamy highlights.
# Split tone: teal-cyan shadows, cream-amber highlights (aged print stock).
L = lum[..., None]
a += (1 - L) ** 2 * np.array([-0.03, 0.025, 0.04], np.float32)
a += L ** 2 * np.array([0.035, 0.015, -0.05], np.float32)
# Greens of the brush toward olive.
green = np.clip((a[..., 1] - a[..., 0]) * 3, 0, 1)
a[..., 0] += 0.05 * green; a[..., 2] -= 0.03 * green
# Faded: lifted, milky blacks; highlights held below white.
a = 0.075 + np.clip(a, 0, 1) * 0.86
# Halation: warm glow around brights.
h, w = lum.shape
bright = np.clip((lum - 0.72) * 3.5, 0, 1)
glow = Image.fromarray((bright * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w / 160))
gl = np.asarray(glow).astype(np.float32) / 255
a += gl[..., None] * np.array([0.10, 0.04, 0.0], np.float32)
# Vignette.
yy, xx = np.mgrid[0:h, 0:w]
d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
a *= (1 - 0.28 * np.clip(d - 0.55, 0, 1) ** 1.4)[..., None]
# Fine film grain (baked lightly; live grain is layered on top in CSS).
rng = np.random.default_rng(7)
n = rng.normal(0, 0.018, (h, w)).astype(np.float32)
a += (n * (0.6 + 0.8 * lum * (1 - lum)))[..., None]
Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(out, quality=88, method=6)
