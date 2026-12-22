# His gold Hexagon (2026-12-21), redrawn as a clean logo in the form the site reads (docs/qa/marks.cjs): his
# geometry as true lines and circles in one weight, cut clear of the letters by a mask; the letters, the dots, the
# drop and the stars as filled shapes. Every measure from his 1024 px picture (the constants below); the letters
# traced from it with potrace (apt install potrace).
#
#   python3 -I docs/qa/logos/hexlogo.py archive/logos/Hexagon-and-Star/Hexagon-gold-1024.png <out dir> [L3]
#
# Writes BNN-01-Hexagon-{Desktop,Tablet,Mobile}-Black.svg (Mobile: the small version he chose, "Approve Option 1",
# L3 below; the others for comparison in <out dir>/smalls) and masks for checking. Nothing in the repository: the
# files the site drew until 2026-12-22 are in archive/logos/Hexagon-and-Star/drawn/.
import math, os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
S3 = math.sqrt(3) / 2
C = 512.0
UP = 6  # the letters are traced from his picture drawn six times larger


def f(v):
    s = f'{v:.2f}'.rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


# ---- his construction, measured (fit3.py), in his 1024 px frame ----------------------------------------------
LINE = 7.0                # every line of his geometry (hexagram, circles, axis, inner hexagon): about 7 wide
A_OUT = 394.55            # the outer hexagon's heavy band (apothem of its middle); about 12.1 wide
A_IN = 367.9              # the inner hexagon (apothem)
R_IN = A_IN / S3          # 424.8: its corners, where the seal of two triangles meets it
A_SMALL = 177.75          # the hexagon round the letters, heavy as the outer one
R_GREAT = 332.34          # the great circle
RINGS = (397.75, 65.55)   # the side rings: their centres' distance from the middle, their radius
AXIS = [(212.6, 54.0, 0), (307.7, 25.0, 1.0), (372.8, 14.0, 0)]  # circles on the axis: distance from the middle,
# radius, and half the extra weight his middle pair carries (about 9 wide: drawn as two circles 2 apart)
A_DOTS = 158.35           # the dotted hexagon (apothem): 13 spaces a side, a dot at every corner
DOT = 2.5                 # his dots: about 5 across
STEP = 13.76              # the dotted spokes: from the dotted hexagon's corner outwards, every 13.76
STAR = dict(dx=128.4, cy=521.6, up=30.0, out=27.0, inn=14.0, pull=0.26)  # the two stars, mirrored
DROP = dict(cx=514.0, tip=549.5, yc=597.0, r=19.5)
MOBILE = 1.55             # where the logo is smallest, the letters and their hexagon drawn larger


def hexagon(R, cx=C, cy=C):
    return [(cx + R * math.cos(math.radians(a)), cy - R * math.sin(math.radians(a))) for a in (90, 30, -30, -90, -150, 150)]


def poly(pts):
    return '<polygon points="' + ' '.join(f'{f(x)},{f(y)}' for x, y in pts) + '"/>'


def circle(x, y, r):
    return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}"/>'


def line(x0, y0, x1, y1):
    return f'<path d="M{f(x0)} {f(y0)} L{f(x1)} {f(y1)}"/>'


def disc(x, y, r):
    k = 0.5523 * r
    return (f'M{f(x + r)} {f(y)} C{f(x + r)} {f(y + k)} {f(x + k)} {f(y + r)} {f(x)} {f(y + r)} '
            f'C{f(x - k)} {f(y + r)} {f(x - r)} {f(y + k)} {f(x - r)} {f(y)} '
            f'C{f(x - r)} {f(y - k)} {f(x - k)} {f(y - r)} {f(x)} {f(y - r)} '
            f'C{f(x + k)} {f(y - r)} {f(x + r)} {f(y - k)} {f(x + r)} {f(y)} Z')


# ---- the stars and the drop, drawn ------------------------------------------------------------------------
def star(side):
    """side -1: the left star, 1: the right. Its long point outwards, its short one at the letter's stem."""
    cx, cy = C + side * STAR['dx'], STAR['cy']
    tips = [(cx, cy - STAR['up']), (cx + side * STAR['out'], cy), (cx, cy + STAR['up']), (cx - side * STAR['inn'], cy)]
    return (cx, cy), tips


def star_d(side):
    (cx, cy), tips = star(side)
    p = STAR['pull']
    d = f'M{f(tips[0][0])} {f(tips[0][1])}'
    for a, b in zip(tips, tips[1:] + tips[:1]):
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        d += f' Q{f(mx + (cx - mx) * 2 * p)} {f(my + (cy - my) * 2 * p)} {f(b[0])} {f(b[1])}'
    return d + ' Z'


def drop_d(s=1.0):
    cx, tip, yc, r = (C + (DROP['cx'] - C) * s, C + (DROP['tip'] - C) * s, C + (DROP['yc'] - C) * s, DROP['r'] * s)
    k = 0.5523 * r
    h = yc - tip
    return (f'M{f(cx)} {f(tip)} C{f(cx + 0.16 * r)} {f(tip + 0.38 * h)} {f(cx + r)} {f(yc - 0.64 * r)} {f(cx + r)} {f(yc)} '
            f'C{f(cx + r)} {f(yc + k)} {f(cx + k)} {f(yc + r)} {f(cx)} {f(yc + r)} '
            f'C{f(cx - k)} {f(yc + r)} {f(cx - r)} {f(yc + k)} {f(cx - r)} {f(yc)} '
            f'C{f(cx - r)} {f(yc - 0.64 * r)} {f(cx - 0.16 * r)} {f(tip + 0.38 * h)} {f(cx)} {f(tip)} Z')


# ---- potrace: a binary picture to absolute paths in his frame ---------------------------------------------
def trace(mask, x0, y0, turd=40, alpha=1.0, opt=0.3):
    """mask: True where the shape is, in the picture drawn UP times larger, whose corner is (x0, y0) of his frame."""
    with tempfile.TemporaryDirectory() as tmp:
        p = os.path.join(tmp, 'in.pgm')
        Image.fromarray(np.where(mask, 0, 255).astype(np.uint8)).save(p)
        o = os.path.join(tmp, 'out.svg')
        subprocess.run(['potrace', p, '-s', '--flat', '-t', str(turd), '-a', str(alpha), '-O', str(opt), '-o', o], check=True)
        svg = open(o).read()
    tx, ty, sx, sy = map(float, re.search(r'translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+),([-\d.]+)\)', svg).groups())
    put = lambda x, y: (x0 + (tx + sx * x) / UP, y0 + (ty + sy * y) / UP)
    out = []
    for d in re.findall(r' d="([^"]+)"', svg):
        toks = re.findall(r'[MmLlCcZz]|-?\d+(?:\.\d+)?', d)
        i, cur, start, cmd, segs = 0, (0.0, 0.0), (0.0, 0.0), None, []
        while i < len(toks):
            if re.match(r'[A-Za-z]', toks[i]):
                cmd = toks[i]; i += 1
                if cmd in 'Zz':
                    segs.append('Z'); cur = start; continue
            rel, c = cmd.islower(), cmd.upper()
            n = 2 if c in 'ML' else 6
            v = [float(t) for t in toks[i:i + n]]; i += n
            pts = [(v[j], v[j + 1]) for j in range(0, n, 2)]
            if rel:
                pts = [(cur[0] + px, cur[1] + py) for px, py in pts]
            cur = pts[-1]
            if c == 'M':
                start = cur
                segs.append(('M', [put(*cur)]))
                cmd = 'l' if rel else 'L'
            else:
                segs.append((c, [put(*q) for q in pts]))
        out.append(''.join('Z' if s == 'Z' else s[0] + ' '.join(f'{f(x)} {f(y)}' for x, y in s[1]) for s in segs))
    return ''.join(out)


def scaled(d, s):
    """A path drawn s times larger about the middle (for the Mobile level)."""
    out = ''
    for t in re.findall(r'[MLCQZ]|-?\d+(?:\.\d+)?', d):
        if t in 'MLCQZ':
            out += t
        else:
            v = f(C + (float(t) - C) * s)
            out += v if (not out or out[-1] in 'MLCQZ') else ' ' + v
    return out


# ---- the letters, from his picture ------------------------------------------------------------------------
BX0, BY0, BX1, BY1 = 328, 296, 696, 728
crop = Image.open(SRC).convert('RGB').crop((BX0, BY0, BX1, BY1))
big = np.asarray(crop.resize(((BX1 - BX0) * UP, (BY1 - BY0) * UP), Image.LANCZOS)).astype(float)
lum = 0.2126 * big[..., 0] + 0.7152 * big[..., 1] + 0.0722 * big[..., 2]
warm = big[..., 0] - big[..., 2]
H, W = lum.shape
yy, xx = np.mgrid[0:H, 0:W]
ax = (xx + 0.5) / UP + BX0          # each pixel's place in his frame
ay = (yy + 0.5) / UP + BY0
hd = np.maximum(np.abs(ax - C), np.abs(ax - C) / 2 + np.abs(ay - C) * S3)
inside = hd < 171.0                 # inside the hexagon round the letters, clear of its band
LINES_AT = 170.0
lines = (lum <= LINES_AT) & inside                 # his outline (dark brown) and his inline (gold)
body = (lum > LINES_AT) & (warm > 13) & inside     # the letters' cream; the paper and the counters are neutral
body = ndi.binary_opening(body, iterations=UP)     # not the warm fringe a pixel wide along an outline
# the stars and the drop are drawn apart (above): take them out, sparing the letter's stem beside each star
stars_m = np.zeros(lum.shape, bool)
for side in (-1, 1):
    (scx, scy), _ = star(side)
    rx, ry = ax - scx, ay - scy
    reach = np.where(rx * side > 0, STAR['out'], STAR['inn'])
    sm = (np.abs(rx) / (reach + 1.5) + np.abs(ry) / (STAR['up'] + 1.5)) < 1.0
    stars_m |= sm
    stem = scx - side * STAR['inn']
    sm &= (ax - stem) * side > 0.5
    lines &= ~sm; body &= ~sm
dm = np.hypot(ax - DROP['cx'], ay - DROP['yc']) < DROP['r'] + 2
dm |= (np.abs(ax - DROP['cx']) < 10) & (ay > DROP['tip'] - 2) & (ay < DROP['yc'])
lines &= ~dm; body &= ~dm
# his lines that belong to the letters lie within an outline's width of their cream: not the axis's circle where it
# meets them, nor a dot beside them: within 9 px of the cream (his outline whole, its soft edge with it), but within
# 7 px only on the axis's circles, so the arc that meets the B's foot stays the circle's
on_axis = np.zeros(lum.shape, bool)
for dy, r, x in AXIS:
    for sgn in (-1, 1):
        on_axis |= np.abs(np.hypot(ax - C, ay - (C + sgn * dy)) - r) < 5.0 + x
lines &= ndi.binary_dilation(body, iterations=int(9 * UP)) & (~on_axis | ndi.binary_dilation(body, iterations=int(7 * UP)))
sil = ndi.binary_closing(lines | body, iterations=2)
lab, n = ndi.label(sil)
sizes = ndi.sum(sil, lab, range(1, n + 1))
sil = lab == 1 + int(np.argmax(sizes))
# holes in it: a counter is ringed by his outline and stays open; a pocket in the cream (a highlight) is filled
holes = ndi.binary_fill_holes(sil) & ~sil
hl, hn = ndi.label(holes)
for k in range(1, hn + 1):
    m = hl == k
    ring = ndi.binary_dilation(m, iterations=12) & ~m
    if (lines & ring).sum() < 0.9 * ring.sum():
        sil |= m
lines &= sil
print('pieces', n, 'monogram (upscaled px)', int(sil.sum()), 'its lines', int(lines.sum()), 'holes', hn)
Image.fromarray(np.where(sil, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'mask-solid.png'))
Image.fromarray(np.where(lines, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'mask-lines.png'))

# where one letter passes over another, his dark outline crosses the other's cream: in the solid letters of the small
# levels that line is left open, so the letters stay apart (the outline along the paper stays solid)
# the cream of each stroke (its inline with it) as pieces between his dark lines; a dark line within 4 px of two
# pieces lies between two letters (where one crosses another), not along the paper
tube = ndi.binary_opening(body | ((lum > 100) & (lum <= LINES_AT) & sil), iterations=UP) & sil
tl, tn = ndi.label(tube)
# a small piece (a highlight cut off at a join, a sliver at a serif) is no stroke of its own: it takes no part
tsz = ndi.sum(tube, tl, range(1, tn + 1))
small = np.zeros(tn + 1, bool)
small[1:] = tsz < (12 * UP) ** 2
tl[small[tl]] = 0
print('cream pieces kept', int((~small[1:]).sum()), 'of', tn, 'sizes', sorted(int(v) for v in tsz)[:12])
half = int(4 * UP)
lmax = ndi.maximum_filter(tl, size=2 * half + 1)
lmin = ndi.minimum_filter(np.where(tl > 0, tl, 10 ** 6), size=2 * half + 1)
sep_core = lines & (lmin < 10 ** 6) & (lmax != lmin) & (lum < 110)
print('cream pieces', tn, 'between-letter line px', int(sep_core.sum()))


def smooth(mask, sigma=1.0):
    """The traced picture's grain taken off a solid edge: blurred by about his pixel and cut at half."""
    return ndi.gaussian_filter(mask.astype(np.float32), sigma * UP) > 0.5


def solid_sep(k):
    cut = ndi.binary_dilation(sep_core, iterations=max(1, int(round(k * UP))))
    return smooth(ndi.binary_opening(sil & ~cut, iterations=2))


lines_d = trace(lines, BX0, BY0, turd=30, alpha=1.0, opt=0.25)
solid_d = trace(smooth(sil), BX0, BY0, turd=60, alpha=1.0, opt=0.25)
SEP = {k: trace(solid_sep(k), BX0, BY0, turd=60, alpha=1.0, opt=0.25) for k in (0.6, 1.1, 1.4, 2.4)}
Image.fromarray(np.where(solid_sep(1.4), 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'mask-solid-sep.png'))
# the clearance cuts only what passes behind the letters (the axis's circles): never the hexagon round them, which
# they come close to and do not cross
clear = ndi.binary_dilation(sil, iterations=3 * UP) & (hd < 170.0)
clear = ndi.binary_fill_holes(clear)
away = ndi.distance_transform_edt(~sil) / UP   # how far each point is from the letters, in his pixels
clear_d = trace(clear, BX0, BY0, turd=400, alpha=1.2, opt=0.6)


def dots():
    """His dotted hexagon and dotted spokes; a dot under the letters (their clearance) is left out, as in his."""
    pts = []
    R = A_DOTS / S3
    cs = hexagon(R)
    for k in range(6):
        (x0, y0), (x1, y1) = cs[k], cs[(k + 1) % 6]
        for j in range(13):
            pts.append((x0 + (x1 - x0) * j / 13, y0 + (y1 - y0) * j / 13))
    for ang in (30, 150, 210, 330):
        t = math.radians(ang)
        for k in range(3, 17):
            r = R + STEP * k
            if abs(r - R_GREAT) < 6:
                continue
            pts.append((C + r * math.cos(t), C - r * math.sin(t)))
    for sx in (-1, 1):
        for k in range(5):
            pts.append((C + sx * (264.05 + 13.72 * k), C))
    keep = []
    for x, y in pts:
        u, v = int(round((x - BX0) * UP)), int(round((y - BY0) * UP))
        if 0 <= u < W and 0 <= v < H and away[v, u] < DOT + 1.0:
            continue  # under a letter, or touching it
        keep.append((x, y))
    return keep


# ---- the levels ---------------------------------------------------------------------------------------------
# Mobile (the top bars, 40 to 48 px): his frame and side rings, the letters drawn larger and solid, kept apart where
# they cross. Variants for choosing: scale of the letters, whether the hexagon round them stays, how wide the gaps.
MOBILES = {
    'A': dict(scale=1.55, small_hex=True, sep=None),
    'B': dict(scale=1.55, small_hex=True, sep=1.1),
    'C': dict(scale=1.75, small_hex=False, sep=1.1),
    'D': dict(scale=1.85, small_hex=False, sep=1.4),
    'E': dict(scale=1.85, small_hex=False, sep=2.4),
}
TABLET_SEP = 0.6


def geometry(level, mob=None):
    w = {'Desktop': LINE, 'Tablet': 12.0, 'Mobile': 26.0}[level]
    off = 0.37 * w   # a heavy band: two lines side by side, 1.74 lines wide
    band = lambda a: poly(hexagon((a - off) / S3)) + poly(hexagon((a + off) / S3))
    rings = '<g id="side-rings">' + circle(C - RINGS[0], C, RINGS[1]) + circle(C + RINGS[0], C, RINGS[1]) + '</g>'
    if level == 'Mobile':
        g = '<g id="frame">' + band(A_OUT) + '</g>' + rings
        if mob['small_hex']:
            # the band's inner edge as far from the letters as in his drawing, at the letters' new size
            a = (A_SMALL - 0.37 * LINE - LINE / 2) * mob['scale'] + off + w / 2
            g += '<g id="hexagon-of-the-letters">' + band(a) + '</g>'
        return w, g
    up = [(C, C - R_IN), (C - A_IN, C + R_IN / 2), (C + A_IN, C + R_IN / 2)]
    down = [(C, C + R_IN), (C - A_IN, C - R_IN / 2), (C + A_IN, C - R_IN / 2)]
    r_small = A_SMALL / S3
    return w, ''.join([
        '<g id="frame">' + band(A_OUT) + '</g>',
        '<g id="inner-hexagon">' + poly(hexagon(R_IN)) + '</g>',
        '<g id="great-circle">' + circle(C, C, R_GREAT) + '</g>',
        '<g id="seal-of-two-triangles">' + poly(up) + poly(down) + '</g>',
        '<g id="hexagon-of-the-letters">' + band(A_SMALL) + '</g>',
        '<g id="axis">' + line(C, C - R_IN, C, C - r_small) + line(C, C + r_small, C, C + R_IN) + '</g>',
        '<g id="axis-circles">' + ''.join(circle(C, C + s * dy, r + e) for dy, r, x in AXIS for s in (-1, 1) for e in ((-x, x) if x else (0,))) + '</g>',
        rings,
    ])


def svg(level, mob=None):
    w, geo = geometry(level, mob)
    if level == 'Desktop':
        letters, cut = f'<path id="BNN" fill-rule="evenodd" d="{lines_d}"/>', clear_d
    elif level == 'Tablet':
        letters, cut = f'<path id="BNN" fill-rule="evenodd" d="{SEP[TABLET_SEP]}"/>', clear_d
    else:
        d = SEP[mob['sep']] if mob['sep'] else solid_d
        letters, cut = f'<path id="BNN" fill-rule="evenodd" d="{scaled(d, mob["scale"])}"/>', scaled(clear_d, mob['scale'])
    letters += f'<path id="drop" d="{drop_d(mob["scale"] if level == "Mobile" else 1.0)}"/>'
    if level != 'Mobile':
        letters += f'<path id="star-left" d="{star_d(-1)}"/><path id="star-right" d="{star_d(1)}"/>'
    if level == 'Desktop':
        letters += '<path id="dots" d="' + ''.join(disc(x, y, DOT) for x, y in dots()) + '"/>'
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">'
            f'<title>BECOMING NN - 01 Hexagon - {level} - Black</title>'
            '<desc>His gold Hexagon of 2026-12-21, redrawn in true lines and circles, his measures kept.</desc>'
            '<defs><mask id="monogram-clearance" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">'
            '<rect width="1024" height="1024" fill="white"/>'
            f'<path d="{cut}" fill="black" stroke="black" stroke-width="2" stroke-linejoin="round"/></mask></defs>'
            '<g transform="translate(0 0)">'
            f'<g id="sacred-geometry" mask="url(#monogram-clearance)" fill="none" stroke="#000000" stroke-width="{f(w)}" stroke-linecap="round" stroke-linejoin="round">{geo}</g>'
            f'<g id="BNN-monogram" fill="#000000" stroke="none">{letters}</g>'
            '</g></svg>')


# ---- the small levels, kept in his lines (the artist, 2026-12-21: "Please retain the logo lines for the mobile
# version"; "the monogram isn't clear at all on smaller sizes"): his geometry whole but the hexagon round the letters
# and the dots, the letters larger and drawn in his own lines (outline and inline), a little bolder so they hold
def lines_bold(t):
    return trace(ndi.binary_dilation(lines, iterations=max(1, int(round(t * UP)))) & sil, BX0, BY0, turd=30, alpha=1.0, opt=0.25)


BOLD = {t: lines_bold(t) for t in (0.6, 1.0)}
clear_src = sil | stars_m | dm


def clear_big(m):
    c = ndi.binary_fill_holes(ndi.binary_dilation(clear_src, iterations=int(round(m * UP))))
    return trace(c, BX0, BY0, turd=400, alpha=1.2, opt=0.6)


CLEAR = {m: clear_big(m) for m in (4.0,)}


def small_svg(level, s, t, w, simple=False, margin=4.0):
    off = 0.37 * w
    band = lambda a: poly(hexagon((a - off) / S3)) + poly(hexagon((a + off) / S3))
    up = [(C, C - R_IN), (C - A_IN, C + R_IN / 2), (C + A_IN, C + R_IN / 2)]
    down = [(C, C + R_IN), (C - A_IN, C - R_IN / 2), (C + A_IN, C - R_IN / 2)]
    rings = '<g id="side-rings">' + circle(C - RINGS[0], C, RINGS[1]) + circle(C + RINGS[0], C, RINGS[1]) + '</g>'
    parts = ['<g id="frame">' + band(A_OUT) + '</g>']
    if not simple:
        parts += ['<g id="inner-hexagon">' + poly(hexagon(R_IN)) + '</g>']
    parts += ['<g id="great-circle">' + circle(C, C, R_GREAT) + '</g>']
    if not simple:
        parts += ['<g id="seal-of-two-triangles">' + poly(up) + poly(down) + '</g>',
                  '<g id="axis">' + line(C, C - R_IN, C, C + R_IN) + '</g>',
                  '<g id="axis-circles">' + ''.join(circle(C, C + sg * dy, r + e) for dy, r, x in AXIS for sg in (-1, 1) for e in ((-x, x) if x else (0,))) + '</g>']
    parts += [rings]
    letters = f'<path id="BNN" fill-rule="evenodd" d="{scaled(BOLD[t], s)}"/>'
    letters += f'<path id="drop" d="{drop_d(s)}"/>'
    letters += f'<path id="star-left" d="{scaled(star_d(-1), s)}"/><path id="star-right" d="{scaled(star_d(1), s)}"/>'
    cut = scaled(CLEAR[margin], s)
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">'
            f'<title>BECOMING NN - 01 Hexagon - {level} - Black</title>'
            '<desc>His gold Hexagon of 2026-12-21, redrawn in true lines and circles, his measures kept.</desc>'
            '<defs><mask id="monogram-clearance" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">'
            '<rect width="1024" height="1024" fill="white"/>'
            f'<path d="{cut}" fill="black" stroke="black" stroke-width="2" stroke-linejoin="round"/></mask></defs>'
            '<g transform="translate(0 0)">'
            f'<g id="sacred-geometry" mask="url(#monogram-clearance)" fill="none" stroke="#000000" stroke-width="{f(w)}" stroke-linecap="round" stroke-linejoin="round">{"".join(parts)}</g>'
            f'<g id="BNN-monogram" fill="#000000" stroke="none">{letters}</g>'
            '</g></svg>')


SMALLS = {
    'L1': dict(s=1.6, t=0.6, w=12.0),
    'L2': dict(s=1.85, t=0.6, w=12.0),
    'L3': dict(s=1.85, t=1.0, w=14.0),
    'L4': dict(s=1.85, t=1.0, w=14.0, simple=True),
}
os.makedirs(os.path.join(OUT, 'smalls'), exist_ok=True)
for k, v in SMALLS.items():
    open(os.path.join(OUT, 'smalls', f'Mobile-{k}.svg'), 'w', encoding='utf-8').write(small_svg('Mobile', **v))
print('smalls written', list(SMALLS))

CHOSEN = sys.argv[3] if len(sys.argv) > 3 else 'L3'
TABLET = dict(s=1.85, t=0.6, w=10.0)   # the seal: his lines whole, the letters as in the top bar
for level in ('Desktop', 'Tablet', 'Mobile'):
    p = os.path.join(OUT, f'BNN-01-Hexagon-{level}-Black.svg')
    doc = svg('Desktop') if level == 'Desktop' else small_svg(level, **(TABLET if level == 'Tablet' else SMALLS[CHOSEN]))
    open(p, 'w', encoding='utf-8').write(doc)
    print(level, os.path.getsize(p), 'bytes')
print('dots drawn', len(dots()), 'mobile chosen', CHOSEN)
