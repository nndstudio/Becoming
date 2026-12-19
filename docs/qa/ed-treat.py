# The editorial edition's treated works (the approved boards, 2026-12-19), made from Niels's own watercolour washes
# (docs/qa/ed-washes/, sent 19 Dec 2026, under his licence) by one rule: his wash is a map of pigment (0 = paper,
# 1 = his darkest ink); away from a work's heart a threshold climbs, and the work shows only where his pigment lies
# above it, so every edge is one of his real edges. No frames, boxes, cut shapes or shadows; faces and lettering stay
# whole where the work is whole.
#
# Every still comes with an arrival map (grey, *-arr.webp): when each point arrives as the work blooms, as one of his
# clips of a blot blooming from one drop does (the blooms step, below). src/ed/bloom.ts climbs a threshold over it in
# a shader, wet first, then dry; with reduced motion or without WebGL the still is shown as it is.
#
# Usage (from the repo): python3 -I docs/qa/ed-treat.py [hearts] [title] [panels] [seal] [night] [blooms] [only=<id,id>] [--sheet DIR]
#   hearts  the twelve works at the wheel's heart, in wheel units (public/ed/heart-<story>-1280|768.webp)
#   title   I believe's title with his drawing printed through it (public/ed/title-believe-d|p.webp), from the
#           letters docs/qa/ed-title.cjs sets in the browser (Node and Playwright)
#   panels  I believe's works beside the reading (public/ed/panel-<work>-d.webp) and, on phones, below it (-p.webp)
#   seal    his wax seal pressed in gold into the paper (public/ed/seal-n51.webp)
#   night   the night rising at the end of a story: his dark ink through the boards' rise mask (public/ed/night-d|p.webp)
#   blooms  every piece's arrival map (*-arr.webp) from his clips (docs/qa/ed-clips/, made by docs/qa/ed-clips.py),
#           from the pieces as they are in public/ed/ (so it runs last)
# With no names, all. Writes src/ed/art.json (sizes and placements, read by the edition). --sheet DIR writes a contact
# sheet of what was made, on paper, to look at before it is used.
import json
import os
import subprocess
import sys
import tempfile
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
ART = os.path.join(ROOT, 'public', 'artwork')
WASH = os.path.join(HERE, 'ed-washes')
OUT = os.path.join(ROOT, 'public', 'ed')
JSON_OUT = os.path.join(ROOT, 'src', 'ed', 'art.json')
PAPER = np.array([246, 244, 239], np.float32) / 255
INK = np.array([0x36, 0x25, 0x1b], np.float32) / 255      # his sepia, a shade deeper: the line on white paper
AMBER = np.array([0xf2, 0xa9, 0x3b], np.float32) / 255    # I believe's colour
rng = np.random.default_rng(19)


def seed(n):
    global rng
    rng = np.random.default_rng(n)


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------------------------------------------------------
# His washes as maps of pigment, and the tooth of his paper.
_D = {}


def dens(name):
    """His wash as pigment: 0 where the paper is bare, 1 at his darkest (his paper's brightness taken as the 99th
    percentile; the darkest 0.3 % levelled to 1)."""
    if name not in _D:
        rgb = np.asarray(Image.open(os.path.join(WASH, name + '.jpg')).convert('RGB')).astype(np.float32) / 255
        lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        d = np.clip(1 - lum / np.percentile(lum, 99.0), 0, 1)
        hi = np.percentile(d[d > 0.03], 99.7) if (d > 0.03).any() else 1
        _D[name] = np.clip(d / hi, 0, 1).astype(np.float32)
    return _D[name]


def fit(D, h, w, box=None, flip=False, rot=0):
    """His map cropped to box (x0, y0, x1, y1), turned rot quarter turns, mirrored if asked, sized to h x w."""
    if box:
        x0, y0, x1, y1 = box
        D = D[y0:y1, x0:x1]
    if rot:
        D = np.rot90(D, rot)
    if flip:
        D = D[:, ::-1]
    im = Image.fromarray(np.ascontiguousarray(D, dtype=np.float32), 'F').resize((w, h), Image.BICUBIC)
    return np.clip(np.asarray(im, dtype=np.float32), 0, 1)


def field(h, w, cells=6):
    """A slow field in -0.5..0.5, so an outline is never a plain ellipse or line."""
    small = rng.random((cells, max(2, int(cells * w / h)))).astype(np.float32)
    v = np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255
    return (v - v.min()) / max(1e-6, v.max() - v.min()) - 0.5


def cap(h, w, m, sides='ltrb'):
    """0 at the picture's edge, 1 from m pixels in, on the sides named."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    c = np.ones((h, w), np.float32)
    if 'l' in sides: c *= smooth(xx / m)
    if 'r' in sides: c *= smooth((w - 1 - xx) / m)
    if 't' in sides: c *= smooth(yy / m)
    if 'b' in sides: c *= smooth((h - 1 - yy) / m)
    return c


_T = {}


def tooth(h, w):
    """The tooth of his paper (dark 4, lower half): its fine grain only, levelled to 0..1, at this picture's size."""
    if (h, w) not in _T:
        g = np.asarray(Image.open(os.path.join(WASH, 'dark-4.jpg')).convert('L').crop((0, 1000, 1600, 2000))).astype(np.float32)
        hp = g - gaussian_filter(g, 6)
        r = np.empty(hp.size, np.float32)
        r[np.argsort(hp.ravel(), kind='stable')] = np.linspace(0, 1, hp.size, dtype=np.float32)
        r = r.reshape(hp.shape)
        reps = (int(np.ceil(h / r.shape[0] * 0.8)) + 1, int(np.ceil(w / r.shape[1] * 0.8)) + 1)
        im = Image.fromarray(np.tile(r, reps), 'F')
        im = im.resize((int(im.width * 1.25), int(im.height * 1.25)), Image.BICUBIC)
        _T[(h, w)] = np.asarray(im, dtype=np.float32)[:h, :w]
    return _T[(h, w)]


def calm(D, k=5):
    """His pigment without the finest speckle (a median), so a pale wash reads as wash, not spray."""
    im = Image.fromarray((np.clip(D, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(k))
    return np.asarray(im).astype(np.float32) / 255


def filled(D, sigma):
    """His pigment, with the bare paper inside his wash given a little of the pigment round it, so a front crossing
    bare paper keeps a crisp, rounded edge (as a wet wash does) instead of fading like airbrush."""
    k = 1 - smooth(D / 0.1)
    return np.clip(D + k * 0.6 * gaussian_filter(D, sigma), 0, 1)


def edge(D, base, w=0.015, P=None, shift=0.0):
    """Where his pigment D lies above the threshold the work shows. The threshold runs from below nothing (base 1:
    whole) to above everything (base 0: nothing); where his wash leaves paper bare, the paper's tooth P breaks the
    last of the edge, as pigment catches on paper."""
    if P is not None:
        D = np.clip(D + 0.08 * (P - 0.5), 0, 1)
    base = np.clip(base, 0, 1)
    T = (1 - base) * 1.15 - 0.12 + shift * smooth((0.95 - base) / 0.3)
    a = smooth((D - T + w) / (2 * w))
    a[base <= 0.002] = 0
    return a


# ---------------------------------------------------------------------------------------------------------------
# The works.
def load(path, crop=None):
    im = Image.open(path).convert('RGB')
    if crop and tuple(crop) != (0, 0, 1, 1):
        x0, y0, x1, y1 = crop
        im = im.crop((round(x0 * im.width), round(y0 * im.height), round(x1 * im.width), round(y1 * im.height)))
    return np.asarray(im).astype(np.float32) / 255


def blur(rgb, r):
    return np.asarray(Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255


def place(src, h, w, fx, fy, px, py, s, mode=Image.BICUBIC):
    """The picture src (h0 x w0 x c, or h0 x w0) laid into a canvas h x w so that its point (fx, fy) (fractions of its
    size) sits at canvas pixel (px, py), at s canvas pixels per source pixel. Outside it: 0 (its coverage says where)."""
    h0, w0 = src.shape[:2]
    ox, oy = px - fx * w0 * s, py - fy * h0 * s
    data = (1 / s, 0, -ox / s, 0, 1 / s, -oy / s)

    def one(ch):
        im = Image.fromarray(np.ascontiguousarray(ch, dtype=np.float32), 'F')
        return np.array(im.transform((w, h), Image.AFFINE, data, resample=mode), dtype=np.float32)
    if src.ndim == 2:
        out = one(src)
    else:
        out = np.dstack([one(src[..., c]) for c in range(src.shape[2])])
    cover = one(np.ones((h0, w0), np.float32))
    return out, np.clip(cover, 0, 1)


def line_alpha(rgb, lo=0.14, hi=0.52, blk=8):
    """His drawing's lines without their paper: how much darker each point is than the paper round it (the paper's own
    stains and ageing measured locally, in blocks, and taken out)."""
    L = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    h, w = L.shape
    H8, W8 = -(-h // blk), -(-w // blk)
    pad = np.pad(L, ((0, H8 * blk - h), (0, W8 * blk - w)), mode='edge')
    small = pad.reshape(H8, blk, W8, blk).max(axis=(1, 3))
    sm = Image.fromarray((small * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(3))
    bg = np.asarray(sm.resize((W8 * blk, H8 * blk), Image.BILINEAR)).astype(np.float32)[:h, :w] / 255
    d = np.clip(1 - L / np.maximum(bg, 0.35), 0, 1)
    return smooth((d - lo) / (hi - lo))


# id: (file under public/artwork, focus (fractions of the picture), crop)
WORKS = {
    'n32': ('collection/sepia-line-drawing-crucifixion-surrounded-swirling-niels-nielsen.webp', (545 / 1362, 575 / 1800)),
    'n51': ('collection/wax-seal-pressed-gold-star-david-niels-nielsen.webp', (0.5, 0.44)),
    'n29': ('collection/christ-cream-cross-red-ornamental-pattern-niels-nielsen.webp', (0.56, 0.34)),
    'n07': ('collection/painting-body-lowered-cross-faint-golden-niels-nielsen.webp', (0.46, 0.4)),
    'inri': ('graffiti-style-painting-jesus-cross-gold-niels-nielsen.webp', (0.43, 0.38)),
    'n43': ('collection/silhouette-open-hands-white-rays-red-niels-nielsen.webp', (0.5, 0.44)),
    'n60': ('collection/graphite-drawing-jesus-crown-long-thorns-j-barrera.webp', (0.5, 0.42)),
    'n47': ('collection/charcoal-drawing-crouched-cracked-figure-bent-niels-nielsen.webp', (0.42, 0.42)),
    'n50': ('collection/head-jesus-eyes-closed-crown-thorns-niels-nielsen.webp', (0.47, 0.5)),
    'n48': ('collection/figure-raised-hands-pale-wings-light-niels-nielsen.webp', (0.5, 0.44)),
    'n22': ('collection/golden-crucifix-glowing-darkness-cross-marked-niels-nielsen.webp', (0.5, 0.42)),
    'n28': ('collection/anatomical-heart-eye-held-open-hands-niels-nielsen.webp', (0.5, 0.46)),
    'n27': ('collection/womans-face-blue-flowing-hair-lines-niels-nielsen.webp', (0.5, 0.42)),
    'n35': ('collection/weathered-painting-christ-crown-thorns-red-niels-nielsen.jpg', (0.33, 0.42)),
    'n04': ('collection/watercolour-portrait-jesus-profile-dissolving-washes-niels-nielsen.jpg', (0.36, 0.44)),
    'n38': ('collection/sepia-painting-hooded-winged-figure-armour-niels-nielsen.webp', (0.5, 0.42)),
    'n21': ('collection/painting-risen-christ-robes-light-words-niels-nielsen.webp', (0.5, 0.36)),
    'n49': ('collection/black-ink-drawing-lion-profile-mane-niels-nielsen.webp', (0.36, 0.42)),
    'n36': ('collection/sepia-drawing-lion-facing-forward-wearing-niels-nielsen.webp', (0.5, 0.42)),
    'n34': ('collection/black-white-engraving-dove-open-wings-niels-nielsen.webp', (0.5, 0.5)),
    'king': ('poster-style-portrait-jesus-crown-thorns-niels-nielsen.webp', (0.5, 0.42)),
    'az02': ('arizona/painting-red-sandstone-buttes-glowing-desert-niels-nielsen.webp', (0.5, 0.46)),
    'n56': ('collection/watercolour-woman-profile-eyes-masked-gold-niels-nielsen.webp', (0.48, 0.56)),
    'n26': ('collection/blue-eyes-red-sun-great-breaking-niels-nielsen.webp', (0.5, 0.5), (0, 0.117, 1, 1)),
    'nirvana': ('poster-woman-profile-eyes-closed-hair-niels-nielsen.webp', (0.66, 0.42)),
    'ink': ('black-ink-drawing-face-hair-dissolves-niels-nielsen.webp', (0.3, 0.42)),
    'ornament': ('ornamental-heart-shaped-portrait-framed-flowers-niels-nielsen.webp', (0.5, 0.5)),
    'n52': ('collection/grey-drawing-patched-weathered-airship-hanging-niels-nielsen.webp', (0.44, 0.47)),
    'n41': ('collection/painting-road-running-towards-red-sandstone-niels-nielsen.webp', (0.5, 0.5)),
    'color': ('vibrant-magenta-cyan-yellow-portrait-flowing-niels-nielsen.jpg', (0.45, 0.46)),
}
BELL = os.path.join(ROOT, 'public', 'stories', 'the-life-i-am-still-becoming', 'bell-rock-still-a-1920.webp')


def work(wid):
    if wid == 'bell':
        return load(BELL), (0.56, 0.5)
    e = WORKS[wid]
    return load(os.path.join(ART, e[0]), e[2] if len(e) > 2 else None), e[1]


def treat(kind, im, cover, D, Df, P, base, reach, soft_r, backing=False):
    """The work in its canvas, its edges his. colour: the work whole where the base is, its colours carried out a
    little further by his wash, softened (as watercolour bleeds); lines: his drawing's lines in ink, without their
    paper; print: the work printed into the paper (its paper becomes this paper); photo: the same, and only its pale
    sky carried out as a wash. backing: paper under the lines where the work is (the wheel's geometry gives way)."""
    if kind == 'lines':
        la = line_alpha(im) * cover
        m = edge(Df, base, 0.012, P)
        if backing:
            a = m
            rgb = INK * la[..., None] + PAPER * (1 - la[..., None])
        else:
            a = la * m
            rgb = np.broadcast_to(INK, im.shape).copy()
        return rgb, a
    if kind in ('print', 'photo'):
        im = 1 - (1 - im) * 0.94
    sharp = edge(Df, base, P=P) * cover
    wash_a = 0.78 * D ** 0.85 * edge(Df, reach, 0.03, P) * cover
    if kind == 'photo':
        wash_a *= smooth((blur(im, soft_r).mean(-1) - 0.6) / 0.22)   # a dark land would read as a grey smear on paper
    a = sharp + wash_a * (1 - sharp)
    soft = blur(im, soft_r)
    rgb = (im * sharp[..., None] + soft * (wash_a * (1 - sharp))[..., None]) / np.maximum(a, 1e-4)[..., None]
    return rgb, a


def save_rgba(name, rgb, a, size=None, q=86):
    a = np.clip(a, 0, 1)
    rgb = np.where(a[..., None] > 1 / 255, np.clip(rgb, 0, 1), PAPER)     # no colour hidden in clear pixels to fringe
    im = Image.fromarray((np.dstack([rgb, a]) * 255 + 0.5).astype(np.uint8), 'RGBA')
    if size:
        im = im.resize(size, Image.LANCZOS)
    path = os.path.join(OUT, name + '.webp')
    im.save(path, 'WEBP', quality=q, method=6, alpha_quality=100)
    print(f'{name}.webp {im.width}x{im.height} {os.path.getsize(path) // 1024} KB shown {float(a.mean()):.3f}')
    return im


def save_grey(name, v, size):
    im = Image.fromarray((np.clip(v, 0, 1) * 255 + 0.5).astype(np.uint8), 'L').resize(size, Image.LANCZOS)
    path = os.path.join(OUT, name + '.webp')
    im.convert('RGB').save(path, 'WEBP', quality=90, method=6)
    print(f'{name}.webp {im.width}x{im.height} {os.path.getsize(path) // 1024} KB')
    return im


SHEET = []


def sheet_add(label, im, ground=PAPER, arr=None):
    t = im.copy()
    t.thumbnail((420, 420))
    g = Image.new('RGB', t.size, tuple(int(c * 255) for c in ground))
    g.paste(t, (0, 0), t)
    SHEET.append((label, g))
    if arr is not None:
        a = arr.copy()
        a.thumbnail((420, 420))
        SHEET.append((label + ' arrival', a.convert('RGB')))


# ---------------------------------------------------------------------------------------------------------------
# The hearts: the work printed into the wheel's heart when its story comes to the top (A1, A2). In wheel units: the
# canvas holds -104..104 each way (the dial's inner ring is at 97); whole within 34.9 of the centre, gone by 95.3
# (the board's heart at 96 and 262 px, k = 2.75), the outline wandering 7 units either way, and nothing at the
# canvas's edge. Each story its own part of his washes, so no two hearts share an edge.
U = 104.0
HEARTS = {
    # story: (work, kind, span: the units its width covers (None: enough to fill the heart), wash (name, box, flip), seed)
    'film': ('az02', 'colour', None, ('wash-1', (600, 300, 1400, 1100), False), 81),
    'awakening': ('color', 'portrait', None, ('wash-3', (0, 0, 1333, 1333), False), 19),
    'prologue': ('n56', 'colour', None, ('wash-2', (500, 200, 1300, 1000), False), 83),
    'beginning': ('n26', 'colour', None, ('wash-5', (900, 250, 1700, 1050), False), 84),
    'create': ('nirvana', 'colour', None, ('wash-3', (700, 300, 1500, 1100), True), 85),
    'listen': ('ink', 'lines', None, ('wash-1', (300, 250, 1100, 1050), True), 86),
    'explore': ('ornament', 'colour', None, ('wash-2', (900, 300, 1700, 1100), True), 87),
    'design': ('n52', 'lines', None, ('wash-3', (200, 200, 1000, 1000), False), 88),
    'believe': ('n32', 'lines', 254.5, ('wash-4', (603, 281, 1397, 1075), False), 61),
    'breaking': ('n41', 'colour', None, ('wash-4', (100, 300, 900, 1100), True), 90),
    'life': ('bell', 'photo', None, ('wash-1', (1000, 200, 1800, 1000), False), 91),
    'becoming': ('n49', 'lines', None, ('wash-5', (300, 300, 1100, 1100), False), 92),
}
# The colour portrait as the approved A1 still (ed4/blotfx.py portrait()): 166.7 units wide (600 px at k = 3.6), its
# point (0.45, 0.46) at (0, -23.3) (84 px above the wheel's centre), the face whole, its colour carried out by wash 3.
PORTRAIT = {'span': 600 / 3.6, 'at': (0.0, -84 / 3.6)}


def blob(h, w, cx, cy, left, right, up, down):
    """1 inside an inner ellipse, 0 outside an outer one; each side has its own (inner, outer) reach in pixels."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx, dy = xx - cx, yy - cy

    def t(k):
        rx = np.where(dx < 0, left[k], right[k])
        ry = np.where(dy < 0, up[k], down[k])
        return np.sqrt((dx / rx) ** 2 + (dy / ry) ** 2)
    t0, t1 = t(0), t(1)
    f = np.clip((t0 - 1) / np.maximum((t0 - 1) + (1 - t1), 1e-6), 0, 1)
    f[t0 <= 1] = 0
    f[t1 >= 1] = 1
    return 1 - f


def portrait_still():
    """As approved: the colour portrait, the face and the hair round it whole, beyond only in his pigment (wash 3),
    his blooms carrying its colour out as a pale wash (960 x 960, the portrait's own pixels)."""
    seed(19)
    im, _ = work('color')
    h, w = im.shape[:2]
    D = fit(dens('wash-3'), h, w, (0, 0, 1333, 1333))
    fx, fy = 0.45 * w, 0.46 * h
    wob = field(h, w, 5) * 0.16
    base = np.clip(blob(h, w, fx, fy, (250, 440), (250, 480), (250, 440), (250, 480)) + wob, 0, 1) * cap(h, w, 60)
    P = tooth(h, w)
    Df = filled(D, 10)
    sharp = edge(Df, base, P=P)
    reach = np.clip(blob(h, w, fx, fy, (330, 470), (330, 476), (330, 470), (330, 476)) + wob, 0, 1) * cap(h, w, 34)
    wash_a = 0.78 * D ** 0.85 * edge(Df, reach, 0.03, P)
    a = sharp + wash_a * (1 - sharp)
    soft = blur(im, 14)
    rgb = (im * sharp[..., None] + soft * (wash_a * (1 - sharp))[..., None]) / np.maximum(a, 1e-4)[..., None]
    return rgb, a, base, calm(D)


def heart(story, N=1280):
    wid, kind, span, (wname, box, flip), sd = HEARTS[story]
    upx = N / (2 * U)                                   # canvas pixels per wheel unit
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    ux, uy = (xx + 0.5) / upx - U, (yy + 0.5) / upx - U
    if kind == 'portrait':
        rgb0, a0, _, _ = portrait_still()
        h0 = rgb0.shape[0]
        s = PORTRAIT['span'] * upx / h0
        px, py = U * upx + PORTRAIT['at'][0] * upx, U * upx + PORTRAIT['at'][1] * upx
        rgb, cov = place(rgb0, N, N, 0.45, 0.46, px, py, s)
        a, _ = place(a0, N, N, 0.45, 0.46, px, py, s)
        a = np.clip(a, 0, 1) * cov
        face = [round(PORTRAIT['at'][0] + (0.355 - 0.45) * PORTRAIT['span'], 1), round(PORTRAIT['at'][1] + (0.47 - 0.46) * PORTRAIT['span'], 1)]
        return rgb, a, {'kind': 'colour', 'face': face}
    seed(sd)
    im, (fx, fy) = work(wid)
    h0, w0 = im.shape[:2]
    if span:
        s = span * upx / w0
    else:   # enough to fill the heart round the work's focus, and no less than its shorter side over the canvas
        need = 101 * upx
        s = max(need / (fx * w0), need / ((1 - fx) * w0), need / (fy * h0), need / ((1 - fy) * h0), 2 * U * upx * 1.02 / min(w0, h0))
    srcs = im
    if kind == 'lines' and s > 1:                       # the drawing enlarged smoothly before its lines are found
        srcs = np.asarray(Image.fromarray((im * 255 + 0.5).astype(np.uint8)).resize((round(w0 * min(2, s)), round(h0 * min(2, s))), Image.BICUBIC)).astype(np.float32) / 255
    sc = s * w0 / srcs.shape[1]
    if kind == 'lines':
        la = line_alpha(srcs)
        la_c, cov = place(la, N, N, fx, fy, N / 2, N / 2, sc)
        rgbc = None
    else:
        rgbc, cov = place(srcs, N, N, fx, fy, N / 2, N / 2, sc)
    D = fit(dens(wname), N, N, box, flip)
    d = np.sqrt(ux ** 2 + uy ** 2) + field(N, N, 9) * 14.6
    base = smooth((95.3 - d) / (95.3 - 34.9)) * cap(N, N, 0.04 * N)
    reach = smooth((101 - d) / (101 - 46)) * cap(N, N, 0.03 * N)
    P = tooth(N, N)
    Df = filled(calm(D), 22 * N / 1280)
    if kind == 'lines':
        m = edge(Df, base, 0.012, P)
        a = m
        rgb = INK * la_c[..., None] + PAPER * (1 - la_c[..., None])
        meta = {'kind': 'lines', 'face': None}
    else:
        rgb, a = treat('photo' if kind == 'photo' else 'colour', rgbc, cov, D, Df, P, base, reach, 0.0146 * N)
        meta = {'kind': 'colour', 'face': [0, 0]}
    return rgb, a, meta


def do_hearts(only):
    meta = {}
    for story in HEARTS:
        if only and story not in only:
            continue
        rgb, a, m = heart(story)
        im = save_rgba(f'heart-{story}-1280', rgb, a)
        save_rgba(f'heart-{story}-768', rgb, a, (768, 768))
        sheet_add(f'heart {story}', im)
        meta[story] = m
    return meta


# ---------------------------------------------------------------------------------------------------------------
# I believe's title (A3, A4): I BELIEVE in Imbue Black, amber, with his drawing (n32) printed through the letters and,
# faintly, round them (the face of Christ above them stronger), its edges his wash 4. Made in the board's own frame
# (desktop 1440 x 900; phone 390 x 844) and cut to the part that holds it; the edition places it by that box.
TITLE = {
    'd': {'frame': (1440, 900), 'q': 2, 'x': 372, 'top': 290, 'fit': 1000, 'box': (360, 40, 1080, 600),
          'draw': (1100 / 1362, 880, 215), 'op': (0.36, 0.62), 'seeds': (63, 62),
          'wash': ('wash-4', None, False, 0), 'sweep': ('wash-4', None, True, 0)},
    'p': {'frame': (390, 844), 'q': 2, 'x': 22, 'top': 420, 'fit': 346, 'box': (0, 90, 390, 446),
          'draw': (0.52, 214, 296), 'op': (0.36, 0.64), 'seeds': (73, 72),
          'wash': ('wash-4', (0, 0, 2000, 924), False, 1), 'sweep': ('wash-1', (0, 0, 2000, 924), False, 3)},
}


def lin(p, a, b):
    """0 at a, 1 at b (either order)."""
    return smooth((p - a) / (b - a))


def title(layout, tmp):
    T = TITLE[layout]
    FW, FH = T['frame']
    q = T['q']
    H, W = FH * q, FW * q
    prefix = os.path.join(tmp, f'title-{layout}')
    subprocess.run(['node', os.path.join(HERE, 'ed-title.cjs'), 'I BELIEVE', str(T['x']), str(T['top']), str(T['fit']), prefix,
                    str(FW), str(FH), str(q)], check=True, cwd=ROOT)
    F = np.asarray(Image.open(prefix + '-fill.png').convert('RGBA'))[..., 3].astype(np.float32) / 255
    S2 = np.maximum(F, np.asarray(Image.open(prefix + '-stroke.png').convert('RGBA'))[..., 3].astype(np.float32) / 255)
    yy, xx = (a / q for a in np.mgrid[0:H, 0:W].astype(np.float32))
    # his drawing's lines, found at twice its size (they stay clean enlarged), laid into the frame
    im, _ = work('n32')
    big = np.asarray(Image.fromarray((im * 255 + 0.5).astype(np.uint8)).resize((im.shape[1] * 2, im.shape[0] * 2), Image.BICUBIC)).astype(np.float32) / 255
    la = line_alpha(big, blk=16)
    sc, ax, ay = T['draw']
    la_f, cov = place(la, H, W, 545 / 1362, 575 / 1800, ax * q, ay * q, sc * q / 2)
    la_f *= cov
    wname, wbox, wflip, wrot = T['wash']
    seed(T['seeds'][0])
    if layout == 'd':
        base_t = lin(xx, 540, 820) * lin(yy, 50, 175) * lin(yy, 625, 525) * lin(xx, 1440, 1330)
        head = rad(xx, yy, 870, 200, 70, 260)
    else:
        x2 = xx + field(H, W, 6) * 70
        y2 = yy + field(H, W, 5) * 40
        base_t = lin(x2, 90, 220) * lin(y2, 96, 196) * lin(yy, 526, 503)
        head = rad(xx, yy, 214, 296, 50, 158)
    P = tooth(H, W)
    pig = filled(fit(calm(dens(wname)), H, W, wbox, wflip, wrot), 22)
    m_t = edge(pig, base_t, 0.012, P)
    m_h = edge(pig, base_t * head, 0.012, P)
    o1, o2 = T['op']
    # amber letters; his drawing round them faintly, the face stronger (kept off the letters' edge); through them whole
    A = F.copy()
    C = AMBER * F[..., None]
    for alpha in (la_f * o1 * m_t * (1 - S2), la_f * o2 * m_h * (1 - S2), la_f * m_t * F):
        C = INK * alpha[..., None] + C * (1 - alpha[..., None])
        A = alpha + A * (1 - alpha)
    rgb = C / np.maximum(A, 1e-4)[..., None]
    bx, by, bw, bh = T['box']
    cut = (slice(by * q, (by + bh) * q), slice(bx * q, (bx + bw) * q))
    im = save_rgba(f'title-believe-{layout}', rgb[cut], A[cut])
    sheet_add(f'title {layout}', im)
    return {'box': list(T['box']), 'img': [im.width, im.height]}


def rad(xx, yy, cx, cy, r0, r1):
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    return smooth((r1 - d) / (r1 - r0))


def do_title():
    with tempfile.TemporaryDirectory() as tmp:
        return {k: title(k, tmp) for k in TITLE}


# ---------------------------------------------------------------------------------------------------------------
# I believe's works beside the reading (C2): on wide screens a panel at the screen's right (the board's 900..1440 x
# 0..900, 540 x 900), whole in its lower right, its left and top edges his wash (the board's reading mask); on phones
# below the passage (the phone board's 0..390 x 430..740), its outline his wash all round but where it meets the
# screen's sides. Each work its own part of his washes.
PANELS = {
    # work: (kind, wash variant, zoom, at: where its focus sits in the panel (fractions), seed)
    'n32': ('lines', 0, None, None, 101),
    'n29': ('colour', 1, 1.0, None, 102),
    'n07': ('colour', 2, 1.0, None, 103),
    'inri': ('colour', 3, 1.0, (0.6, 0.46), 104),
    'n43': ('colour', 4, 1.0, None, 105),
    'n60': ('print', 5, 1.0, None, 106),
    'n47': ('colour', 6, 1.0, None, 107),
    'n50': ('colour', 7, 1.0, (0.6, 0.5), 108),
    'n48': ('colour', 8, 1.0, None, 109),
    'n22': ('colour', 9, 1.0, (0.62, 0.46), 110),
    'n28': ('colour', 0, 1.0, None, 111),
    'n27': ('colour', 1, 1.0, {'d': (0.8, 0.5), 'p': (0.6, 0.18)}, 112),   # its words (top right) kept out whole
    'n35': ('colour', 2, 1.0, (0.6, 0.48), 113),
    'n04': ('colour', 3, 1.0, (0.62, 0.48), 114),
    'n38': ('colour', 4, 1.0, None, 115),
    'n21': ('colour', 5, 1.0, None, 116),
    'n49': ('lines', 6, 1.0, (0.56, 0.46), 117),
    'n36': ('lines', 7, 1.0, None, 118),
    'n34': ('lines', 8, 1.0, (0.6, 0.5), 119),
    'king': ('colour', 9, 1.0, None, 120),
}
# a work whose lettering would be cut at the panel's foot: its wash ends above the words (whole above y0, gone by y1)
PANEL_FOOT = {('n35', 'd'): (500, 600), ('king', 'd'): (560, 660), ('n38', 'd'): (770, 830)}
VARIANTS = [   # (wash, box, flip) for wide panels (portrait, about 0.6 : 1) and phone blots (landscape, 1.26 : 1)
    (('wash-3', (0, 0, 750, 1333), True), ('wash-3', (900, 300, 1900, 1094), True)),
    (('wash-1', (1200, 0, 2000, 1333), False), ('wash-1', (100, 400, 1100, 1194), False)),
    (('wash-2', (0, 0, 800, 1333), True), ('wash-2', (800, 100, 1800, 894), True)),
    (('wash-4', (1150, 0, 1950, 1333), False), ('wash-4', (300, 500, 1300, 1294), False)),
    (('wash-5', (200, 0, 1000, 1333), False), ('wash-5', (1000, 200, 2000, 994), True)),
    (('wash-1', (300, 0, 1100, 1333), True), ('wash-1', (900, 0, 1900, 794), True)),
    (('wash-2', (1100, 0, 1900, 1333), False), ('wash-2', (0, 450, 1000, 1244), False)),
    (('wash-3', (1000, 0, 1800, 1333), False), ('wash-3', (0, 100, 1000, 894), False)),
    (('wash-4', (200, 0, 1000, 1333), True), ('wash-4', (1000, 0, 2000, 794), True)),
    (('wash-5', (1100, 0, 1900, 1333), True), ('wash-5', (200, 500, 1200, 1294), False)),
]
PANEL_D = (540, 900)        # board pixels
PANEL_P = (390, 310)        # phone pixels (y 430..740 of 844)


def panel(wid, layout):
    kind, vi, zoom, at, sd = PANELS[wid]
    seed(sd + (0 if layout == 'd' else 50))
    (wname, box, flip) = VARIANTS[vi][0 if layout == 'd' else 1]
    if layout == 'd':
        bw, bh = PANEL_D
    else:
        bw, bh = PANEL_P
    im, (fx, fy) = work(wid)
    h0, w0 = im.shape[:2]
    # the anchor: the approved drawing for n32 (its point (545, 575) at the panel's (270, 380), 1.25 board px a pixel
    # of it; on phones at (262, 166), 0.5); else the work's focus at `at`, the work covering the panel
    if wid == 'n32':
        px, py, s_b = (270, 380, 1.25) if layout == 'd' else (262, 166, 0.5)
    else:
        if isinstance(at, dict):
            at = at.get(layout)
        ax, ay = at or ((0.62, 0.47) if layout == 'd' else (0.62, 0.52))
        px, py = ax * bw, ay * bh
        s_b = max(px / (fx * w0), (bw - px) / ((1 - fx) * w0), py / (fy * h0), (bh - py) / ((1 - fy) * h0)) * (zoom or 1)
    # canvas: twice the board's pixels, less where the work has fewer pixels than that (never enlarged for nothing)
    q = float(np.clip(1 / s_b, 1, 2)) if kind != 'lines' else 2.0
    W, H = round(bw * q), round(bh * q)
    yy, xx = (a / q for a in np.mgrid[0:H, 0:W].astype(np.float32))
    s = s_b * q
    src = im
    if kind == 'lines' and s > 1:
        src = np.asarray(Image.fromarray((im * 255 + 0.5).astype(np.uint8)).resize((round(w0 * min(2, s)), round(h0 * min(2, s))), Image.BICUBIC)).astype(np.float32) / 255
    sc = s * w0 / src.shape[1]
    if layout == 'd':
        x2 = xx + field(H, W, 6) * 60
        base = lin(x2, 0, 250) * lin(yy + field(H, W, 5) * 30, 40, 210) * np.maximum(rad(xx, yy, 430, 520, 380, 840), lin(x2, 100, 400))
        reach = lin(x2, -90, 170) * lin(yy, 6, 140) * np.maximum(rad(xx, yy, 430, 520, 440, 900), lin(x2, 40, 340))
        reach *= cap(H, W, 24 * q, 'lt')
        base *= cap(H, W, 30 * q, 'lt')
        foot = PANEL_FOOT.get((wid, layout))
        if foot:
            yb = yy + field(H, W, 8) * 30
            base *= lin(yb, foot[1], foot[0])
            reach *= lin(yb, foot[1] + 20, foot[0] + 20)
    else:
        d = np.sqrt((xx - 262) ** 2 + ((yy - 166) * 1.12) ** 2) + field(H, W, 7) * 60
        y2 = yy + field(H, W, 5) * 24
        base = smooth((290 - d) / (290 - 110)) * lin(y2, 298, 250) * lin(y2, 10, 70)
        reach = smooth((300 - d) / (300 - 140)) * lin(y2, 306, 262) * lin(y2, 2, 50)
        base *= cap(H, W, 12 * q, 'tb')
        reach *= cap(H, W, 8 * q, 'tb')
    P = tooth(H, W)
    D = fit(dens(wname), H, W, box, flip)
    Df = filled(calm(D), 22 * q / 2)
    if kind == 'lines':
        la = line_alpha(src, blk=round(8 * src.shape[1] / w0))
        la_c, cov = place(la, H, W, fx if wid != 'n32' else 545 / 1362, fy if wid != 'n32' else 575 / 1800, px * q, py * q, sc)
        rgb, a = np.broadcast_to(INK, (H, W, 3)).copy(), la_c * cov * edge(Df, base, 0.012, P)
    else:
        rgbc, cov = place(src, H, W, fx, fy, px * q, py * q, sc)
        rgb, a = treat(kind, rgbc, cov, D, Df, P, base, reach, 0.012 * W)
    name = f'panel-{wid}-{layout}'
    out = save_rgba(name, rgb, a)
    sheet_add(name, out)
    return [out.width, out.height]


def do_panels(only):
    meta = {}
    for wid in PANELS:
        if only and wid not in only:
            continue
        meta[wid] = {'d': panel(wid, 'd'), 'p': panel(wid, 'p')}
    return meta


# ---------------------------------------------------------------------------------------------------------------
# C3 · His wax seal pressed into the paper in gold (as approved, ed3/treat.py seal_gold): the relief and its Hebrew
# letters in gold, the wax a blind impression in the paper, the rim irregular like pressed wax. No cut circle, no shadow.
def grain(h, w):
    def b(sig):
        n = Image.fromarray(rng.integers(0, 256, (h, w), dtype=np.uint8))
        return np.asarray(n.filter(ImageFilter.GaussianBlur(sig))).astype(np.float32)
    g = 0.5 * b(0.9) + 0.5 * b(5.5) * 3.2
    r = np.empty(g.size, np.float32)
    r[np.argsort(g.ravel(), kind='stable')] = np.linspace(0, 1, g.size, dtype=np.float32)
    return r.reshape(h, w)


def wobble(h, w, cells=7):
    small = rng.random((cells, max(2, int(cells * w / h)))).astype(np.float32)
    v = np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255
    return (v - v.min()) / max(1e-6, v.max() - v.min())


def do_seal():
    seed(23)
    src, _ = work('n51')
    cx, cy, R = 508, 678, 445
    im = src[cy - R:cy + R, cx - R:cx + R]
    h, w = im.shape[:2]
    L = im @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    Lb = np.asarray(Image.fromarray((L * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.4))).astype(np.float32) / 255
    shade = np.clip((np.roll(Lb, (2, 2), (0, 1)) - np.roll(Lb, (-2, -2), (0, 1))) * 2.2, -0.3, 0.3)
    gold = smooth((L - 0.17) / (0.5 - 0.17))
    lo, hi = np.array([0x6e, 0x40, 0x0c], np.float32) / 255, np.array([0xec, 0xb8, 0x5c], np.float32) / 255
    gcol = lo + (hi - lo) * smooth((L - 0.25) / 0.5)[..., None]
    paper = PAPER * 0.955 * (1 + 0.55 * shade)[..., None]
    rgb = paper * (1 - gold[..., None]) + gcol * (1 + 0.35 * shade)[..., None] * gold[..., None]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rb = smooth((R * 0.99 - np.sqrt((xx - R) ** 2 + (yy - R) ** 2)) / (R * 0.11))
    rb = np.clip(rb + (wobble(h, w, 9) - 0.5) * 0.3 * 4 * rb * (1 - rb), 0, 1) * cap(h, w, 14)
    G = grain(h, w)
    a = np.clip((rb - (G - 0.035)) / 0.07, 0, 1)
    a[rb >= 0.995] = 1
    a[rb <= 0.005] = 0
    out = save_rgba('seal-n51', rgb, a, (768, 768))
    sheet_add('seal n51', out)
    return {'img': [768, 768]}


# ---------------------------------------------------------------------------------------------------------------
# The night that rises at the end of a story (the approved boards' D1, made as they were): its ground his darkest ink
# with the tooth of his paper (dark 4, mirrored, levelled and kept very dark, so the crimson number and cream type
# read), shown through the boards' own rise-low masks (docs/qa/ed-washes/board/rise-low-d|p.png, 2x, white = night:
# his washes 2 and 4 along a rise from the foot, gathering first at the next story's place on the wheel). Cut to the
# band where the mask lies: the foot of the 1440 x 900 board from 598, of the 390 x 844 phone board from 572; the
# phone's ground is the board's, centred and cut to the phone's height.
NIGHT = {'d': (1440, 302), 'p': (390, 272)}    # board pixels: the band at the foot of the end
NIGHT_PAGE = {'d': (1440, 900), 'p': (390, 844)}
NIGHT_INK = np.array([7, 8, 10], np.float32) / 255


def night_ground(w, h):
    """The night's ground at w x h (the boards' t-night-tooth): dark 4's lower half, mirrored, levelled, very dark."""
    g = np.asarray(Image.open(os.path.join(WASH, 'dark-4.jpg')).convert('L').crop((0, 1000, 1600, 2000))).astype(np.float32)
    g = g[:, ::-1]
    lo, hi = np.percentile(g, 2), np.percentile(g, 99.5)
    v = np.clip((g - lo) / (hi - lo), 0, 1) ** 1.25
    rgb = NIGHT_INK + v[..., None] * np.array([0.07, 0.07, 0.075], np.float32)
    im = Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return np.asarray(im).astype(np.float32) / 255


def do_night():
    out = {}
    G = night_ground(2880, 1800)                    # the computer board's ground, 2x
    for L, (bw, bh) in NIGHT.items():
        pw, ph = NIGHT_PAGE[L]
        W2, H2 = pw * 2, ph * 2
        if L == 'd':
            g = G
        else:                                       # the phone board: the same ground, cover-fitted and centred
            k = H2 / G.shape[0]
            big = np.asarray(Image.fromarray((G * 255 + 0.5).astype(np.uint8)).resize((round(G.shape[1] * k), H2), Image.BICUBIC)).astype(np.float32) / 255
            x0 = (big.shape[1] - W2) // 2
            g = big[:, x0:x0 + W2]
        m = np.asarray(Image.open(os.path.join(WASH, 'board', f'rise-low-{L}.png')).convert('L').resize((W2, H2), Image.LANCZOS)).astype(np.float32) / 255
        y0 = (ph - bh) * 2
        im = save_rgba(f'night-{L}', g[y0:], m[y0:])
        sheet_add(f'night {L}', im)
        out[L] = [bw, bh]
    return out


# ---------------------------------------------------------------------------------------------------------------
# The blooms (his clips of a blot blooming from one drop, sent 19 Dec 2026; "Use the blotches", to blotches and clips
# for every work and story): every piece arrives as one of his clips blooms. docs/qa/ed-clips.py made a map of each
# clip (when its paint reaches each point); here its drop is set at the piece's heart, its blot scaled to hold most
# of the piece, carried on past it at its front's pace, and broken finely along the piece's own wash (his darker
# pigment a little first). Written as the piece's arrival map (*-arr.webp, grey, dark first), at a quarter of the
# piece's pixels or less; src/ed/bloom.ts climbs over it, wet first (half there), then dry. One clip a piece, some
# mirrored, so no two neighbours bloom alike.
CLIPS = os.path.join(HERE, 'ed-clips')
META_FACE = {}      # a story's face at the wheel's heart (wheel units, art.json): its bloom starts there
_CL = {}
FRONT, DRY_AT, DRY, WET = 0.03, 0.03, 0.16, 0.55      # as src/ed/bloom.ts draws it
TAIL = FRONT + DRY_AT + DRY
HEART_CLIPS = {   # story: (clip, mirrored)
    'film': ('1', False), 'awakening': ('3', False), 'prologue': ('2', False), 'beginning': ('4', False),
    'create': ('6', False), 'listen': ('7', False), 'explore': ('8', False), 'design': ('1', True),
    'believe': ('2', True), 'breaking': ('8', True), 'life': ('4', True), 'becoming': ('3', True),
}
PANEL_CLIPS = ['7', '2', '4', '1', '3', '6', '8']    # by the work's place in PANELS, mirrored on the second round


def clip(name):
    if name not in _CL:
        meta = json.load(open(os.path.join(CLIPS, 'clips.json')))[name]
        m = np.asarray(Image.open(os.path.join(CLIPS, f'clip-{name}.png'))).astype(np.float32) * meta['unit']
        _CL[name] = (m, meta)
    return _CL[name]


def bloom_map(region, drops, k=0.62, Dn=None, wash=6.0):
    """When each point of a piece arrives (0 first, 0.985 last). `region`: where the piece shows (its alpha at the
    map's size); `drops`: [((x, y) in the map's pixels, clip, mirrored)], each clip scaled so its own blot reaches k of
    the piece's extent from its drop; where blooms meet, the first to arrive wins."""
    h, w = region.shape
    show = region > 0.02
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    tau = None
    for (ax, ay), name, fl in drops:
        m, meta = clip(name)
        far = float(np.percentile(np.hypot(xx[show] - ax, yy[show] - ay), 98)) if show.any() else float(max(h, w))
        s = k * far / meta['reach']
        cx, cy = meta['drop']
        data = ((-1 if fl else 1) / s, 0, (cx + ax / s) if fl else (cx - ax / s), 0, 1 / s, cy - ay / s)
        t = np.asarray(Image.fromarray(m, 'F').transform((w, h), Image.AFFINE, data, resample=Image.BILINEAR,
                                                         fillcolor=float(m.max())), dtype=np.float32)
        tau = t if tau is None else np.minimum(tau, t)
    if Dn is not None:
        tau = tau + wash * (0.5 - Dn)
    lo = float(tau[show].min()) if show.any() else 0.0
    hi = float(np.percentile(tau[show], 99.5)) if show.any() else 1.0
    return np.clip((tau - lo) / max(hi - lo, 1e-3), 0, 0.985)


def presence(p, A):
    """How present each point is at moment p (0..1) of its bloom, as bloom.ts draws it: crisp at the front, half there
    while wet, whole once dry."""
    since = p * (1 + TAIL) - A
    return smooth(since / FRONT) * (WET + (1 - WET) * smooth((since - DRY_AT) / DRY))


def bloom_sheet(label, path, arr, ground=PAPER):
    """Four moments of the bloom, side by side, for the sheet."""
    im = Image.open(path).convert('RGBA')
    im.thumbnail((200, 200))
    c = np.asarray(im).astype(np.float32) / 255
    A = np.asarray(Image.fromarray((arr * 255).astype(np.uint8)).resize(im.size, Image.BILINEAR)).astype(np.float32) / 255
    strip = Image.new('RGB', (im.width * 4 + 6, im.height), (200, 200, 200))
    for i, p in enumerate((0.3, 0.55, 0.8, 1.0)):
        a = (c[..., 3] * presence(p, A))[..., None]
        fr = ground * (1 - a) + c[..., :3] * a
        strip.paste(Image.fromarray((np.clip(fr, 0, 1) * 255 + 0.5).astype(np.uint8)), (i * (im.width + 2), 0))
    strip.thumbnail((420, 420))
    SHEET.append((label + ' blooming', strip))


def alpha_of(name, size):
    return np.asarray(Image.open(os.path.join(OUT, name + '.webp')).convert('RGBA').split()[3].resize(size, Image.BILINEAR)).astype(np.float32) / 255


def write_bloom(name, arr, label, img=None):
    save_grey(name + '-arr', arr, (arr.shape[1], arr.shape[0]))
    bloom_sheet(label, os.path.join(OUT, (img or name) + '.webp'), arr)


def do_blooms(only):
    n = 320
    for story, (cl, fl) in HEART_CLIPS.items():
        if only and story not in only:
            continue
        wname, box, flip = HEARTS[story][3]
        face = META_FACE.get(story)
        at = ((U + face[0]) / (2 * U) * n, (U + face[1]) / (2 * U) * n) if face else (n / 2, n / 2)
        arr = bloom_map(alpha_of(f'heart-{story}-768', (n, n)), [(at, cl, fl)], 0.62, calm(fit(dens(wname), n, n, box, flip)))
        write_bloom(f'heart-{story}', arr, f'heart {story}', f'heart-{story}-768')
    if not only or 'title' in only:
        for L, T in TITLE.items():
            FW, FH = T['frame']
            q = T['q']
            bx, by, bw, bh = T['box']
            mw, mh = bw * q // 4, bh * q // 4
            sname, sbox, sflip, srot = T['sweep']
            k = q / 4                                       # map pixels a board pixel
            D = calm(fit(dens(sname), round(FH * k), round(FW * k), sbox, sflip, srot))[round(by * k):round(by * k) + mh, round(bx * k):round(bx * k) + mw]
            at = ((T['x'] + 26 - bx) * k, (T['top'] + T['fit'] / 6 - by) * k)     # in the I, half its height up
            arr = bloom_map(alpha_of(f'title-believe-{L}', (mw, mh)), [(at, '3', L == 'p')], 0.5, D)
            write_bloom(f'title-believe-{L}', arr, f'title {L}')
    for i, wid in enumerate(PANELS):
        if only and wid not in only:
            continue
        kind, vi, zoom, at0, sd = PANELS[wid]
        cl, fl = PANEL_CLIPS[i % len(PANEL_CLIPS)], (i // len(PANEL_CLIPS)) % 2 == 1
        for L, (bw, bh) in (('d', PANEL_D), ('p', PANEL_P)):
            name = f'panel-{wid}-{L}'
            W0, H0 = Image.open(os.path.join(OUT, name + '.webp')).size
            mw, mh = max(64, W0 // 4), max(64, H0 // 4)
            if wid == 'n32':
                px, py = (270, 380) if L == 'd' else (262, 166)
            else:
                a = at0.get(L) if isinstance(at0, dict) else at0
                ax, ay = a or ((0.62, 0.47) if L == 'd' else (0.62, 0.52))
                px, py = ax * bw, ay * bh
            wname, box, flip = VARIANTS[vi][0 if L == 'd' else 1]
            arr = bloom_map(alpha_of(name, (mw, mh)), [((px * mw / bw, py * mh / bh), cl, fl)], 0.6, calm(fit(dens(wname), mh, mw, box, flip)))
            write_bloom(name, arr, name)
    if not only or 'seal' in only:
        arr = bloom_map(alpha_of('seal-n51', (256, 256)), [((128, 128), '6', False)], 0.72)
        write_bloom('seal-n51', arr, 'seal n51')
    if not only or 'night' in only:
        for L, (bw, bh) in NIGHT.items():
            # first at the next story's place on the wheel (the board's rise: lower left on computers, right of the foot on phones)
            drops = [((0.09 * bw, bh), '2', False), ((0.62 * bw, bh), '4', True)] if L == 'd' else [((0.87 * bw, bh), '1', False)]
            D = fit(dens('wash-2'), bh, bw, flip=(L == 'p'))
            arr = bloom_map(alpha_of(f'night-{L}', (bw, bh)), drops, 0.5, D)
            write_bloom(f'night-{L}', arr, f'night {L}')


# ---------------------------------------------------------------------------------------------------------------
def write_sheet(folder):
    if not SHEET:
        return
    cols = 4
    cw, ch = 430, 460
    rows = (len(SHEET) + cols - 1) // cols
    from PIL import ImageDraw
    s = Image.new('RGB', (cols * cw + 10, rows * ch + 10), (200, 200, 200))
    d = ImageDraw.Draw(s)
    for i, (label, im) in enumerate(SHEET):
        x, y = 10 + (i % cols) * cw, 10 + (i // cols) * ch
        s.paste(im, (x, y))
        d.text((x, y + im.height + 4), label, fill=(0, 0, 0))
    os.makedirs(folder, exist_ok=True)
    p = os.path.join(folder, 'ed-treat-sheet.jpg')
    s.save(p, quality=84)
    print('sheet', p)


if __name__ == '__main__':
    args = sys.argv[1:]
    sheet_dir = None
    if '--sheet' in args:
        i = args.index('--sheet')
        sheet_dir = args[i + 1]
        del args[i:i + 2]
    only = set()
    for a in list(args):
        if a.startswith('only='):
            only = set(a[5:].split(','))
            args.remove(a)
    want = set(args) or {'hearts', 'title', 'panels', 'seal', 'night', 'blooms'}
    os.makedirs(OUT, exist_ok=True)
    meta = json.load(open(JSON_OUT)) if os.path.exists(JSON_OUT) else {}
    if 'hearts' in want:
        meta.setdefault('hearts', {}).update(do_hearts(only))
        meta['heartUnits'] = U
    if 'title' in want:
        meta['title'] = do_title()
    if 'panels' in want:
        meta.setdefault('panels', {}).update(do_panels(only))
        meta['panelBox'] = {'d': [900, 0, *PANEL_D], 'p': [0, 430, *PANEL_P]}
    if 'seal' in want:
        meta['seal'] = do_seal()
    if 'night' in want:
        meta['night'] = do_night()
    if 'blooms' in want:
        META_FACE.update({k: v['face'] for k, v in meta.get('hearts', {}).items() if v.get('face') and v['face'] != [0, 0]})
        do_blooms(only)
    with open(JSON_OUT, 'w') as f:
        json.dump(meta, f, indent=1, sort_keys=True)
        f.write('\n')
    if sheet_dir:
        write_sheet(sheet_dir)
