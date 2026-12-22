# His Star (2026-12-21), redrawn as a clean logo in the form the site reads (docs/qa/marks.cjs), the twin of the
# approved Hexagon (hexlogo.py): the construction of his Merkaba (his pack "BNN Metallic Logo Website Pack",
# Original Collection, 02 Merkaba, the clean form of the Star on his boards) in true lines and circles, in the
# Hexagon's weights, and the Hexagon's own letters, traced from his gold Hexagon exactly as there.
#
#   python3 -I docs/qa/logos/starlogo.py archive/logos/Hexagon-and-Star/Hexagon-gold-1024.png <out dir>
#
# Writes BNN-02-Star-{Desktop,Tablet,Mobile}-Black.svg. Nothing in the repository: the files the site drew until 2026-12-22 are in
# archive/logos/Hexagon-and-Star/drawn/. His Merkaba: archive/logos/BNN-Metallic-Logo-Website-Pack/Original_Collection/02_Merkaba/.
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
def trace(mask, x0, y0, turd=40, alpha=1.0, opt=0.3, up=None):
    """mask: True where the shape is, in the picture drawn UP times larger, whose corner is (x0, y0) of his frame."""
    with tempfile.TemporaryDirectory() as tmp:
        p = os.path.join(tmp, 'in.pgm')
        Image.fromarray(np.where(mask, 0, 255).astype(np.uint8)).save(p)
        o = os.path.join(tmp, 'out.svg')
        subprocess.run(['potrace', p, '-s', '--flat', '-t', str(turd), '-a', str(alpha), '-O', str(opt), '-o', o], check=True)
        svg = open(o).read()
    tx, ty, sx, sy = map(float, re.search(r'translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+),([-\d.]+)\)', svg).groups())
    u = up or UP
    put = lambda x, y: (x0 + (tx + sx * x) / u, y0 + (ty + sy * y) / u)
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

lines_d = trace(lines, BX0, BY0, turd=30, alpha=1.0, opt=0.25)


def lines_bold(t):
    return trace(ndi.binary_dilation(lines, iterations=max(1, int(round(t * UP)))) & sil, BX0, BY0, turd=30, alpha=1.0, opt=0.25)


BOLD = {t: lines_bold(t) for t in (0.6, 1.0)}
clear_src = sil | stars_m | dm      # the letters whole, their stars and drop: what the lines stay clear of

# ---- his Merkaba, measured from his file (a 1000 frame about 500, 500) --------------------------------------------
# the seal of two triangles, corners 444 out, heavy; a finer pair inside them, corners 416 out; the circle round the
# letters, 286; six spokes along the corners from the circle out to 401, a ring of 8.5 on each at 380; inside the
# circle the triangles stop and the letters stand alone, 458.8 wide (star tip to star tip), their middle at 498.
# Drawn here with its corners where the Hexagon's frame has its corners, so the two logos are one size on the site.
K = 455.6 / 444.0
R_OUT, R_FINE, R_CIRC = 444 * K, 416 * K, 286 * K
SPOKE = (286 * K, 401 * K)
NODE = (380 * K, 8.5 * K)
ANG = (90, 30, -30, -90, -150, 150)       # the corners
MID_Y = C + (498.1 - 500) * K            # where his letters have their middle
WIDE = 2 * (STAR['dx'] + STAR['out'])    # the Hexagon's letters, star tip to star tip (310.8)
TALL = (369.2, 670.2)                    # and top to foot (measured from mask-solid.png)
S_DESK = 458.8 * K / WIDE                # 1.515: as wide as his Merkaba has them
S_SMALL = 1.85                           # where the logo is small: as large as in the Hexagon's (Option 1, approved)


def pt(a, r):
    return C + r * math.cos(math.radians(a)), C - r * math.sin(math.radians(a))


def tri(R, up):
    s = -1 if up else 1
    return [(C, C + s * R), (C - R * S3, C - s * R / 2), (C + R * S3, C - s * R / 2)]


def xf(d, s, dy):
    """A path drawn s times larger about the middle, then dy lower."""
    out, k = '', 0
    for t in re.findall(r'[MLCQZ]|-?\d+(?:\.\d+)?', d):
        if t in 'MLCQZ':
            out += t
            continue
        v = f(C + (float(t) - C) * s + (dy if k % 2 else 0.0))
        k += 1
        out += v if (not out or out[-1] in 'MLCQZ') else ' ' + v
    return out


def lift(s):
    """How far to move the letters, drawn s times larger, so their middle sits where his has it."""
    return MID_Y - (C + ((TALL[0] + TALL[1]) / 2 - C) * s)


U2 = 2   # the clearance is drawn on the whole frame at 2 px a unit


def clearance(s, margin, w):
    """Where the lines stop: inside the circle (as his file has it), and a margin round the letters."""
    N = 1024 * U2
    yy2, xx2 = np.mgrid[0:N, 0:N]
    x, y = (xx2 + 0.5) / U2, (yy2 + 0.5) / U2
    u = ((C + (x - C) / s) - BX0) * UP
    v = ((C + (y - lift(s) - C) / s) - BY0) * UP
    ok = (u >= 0) & (u < W) & (v >= 0) & (v < H)
    m = np.zeros((N, N), bool)
    m[ok] = clear_src[v[ok].astype(int), u[ok].astype(int)]
    m = ndi.distance_transform_edt(~m) <= margin * U2
    m = ndi.binary_fill_holes(m) | (np.hypot(x - C, y - C) < R_CIRC - w / 2 - 1.5)
    return trace(m, 0, 0, turd=400, alpha=1.2, opt=0.6, up=U2)


def star_svg(level, s, letters, w, margin, fine, spokes):
    off = 0.37 * w   # a heavy line: two side by side, as the Hexagon's frame
    parts = ['<g id="seal-of-two-triangles">' + ''.join(poly(tri(R_OUT + e * 2 * off, up)) for up in (True, False) for e in (-1, 1)) + '</g>']
    if fine:
        parts += ['<g id="fine-triangles">' + poly(tri(R_FINE, True)) + poly(tri(R_FINE, False)) + '</g>']
    parts += ['<g id="circle">' + circle(C, C, R_CIRC) + '</g>']
    if spokes:
        parts += ['<g id="spokes">' + ''.join(line(*pt(a, SPOKE[0]), *pt(a, SPOKE[1])) for a in ANG) + '</g>',
                  '<g id="rings">' + ''.join(circle(*pt(a, NODE[0]), NODE[1]) for a in ANG) + '</g>']
    dy = lift(s)
    mono = (f'<path id="BNN" fill-rule="evenodd" d="{xf(letters, s, dy)}"/>'
            f'<path id="drop" d="{xf(drop_d(1.0), s, dy)}"/>'
            f'<path id="star-left" d="{xf(star_d(-1), s, dy)}"/><path id="star-right" d="{xf(star_d(1), s, dy)}"/>')
    cut = clearance(s, margin, w)
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">'
            f'<title>BECOMING NN - 02 Star - {level} - Black</title>'
            '<desc>His Star of 2026-12-21: the construction of his Merkaba in true lines and circles, with the letters of his Hexagon.</desc>'
            '<defs><mask id="monogram-clearance" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">'
            '<rect width="1024" height="1024" fill="white"/>'
            f'<path d="{cut}" fill="black" stroke="black" stroke-width="2" stroke-linejoin="round"/></mask></defs>'
            '<g transform="translate(0 0)">'
            f'<g id="sacred-geometry" mask="url(#monogram-clearance)" fill="none" stroke="#000000" stroke-width="{f(w)}" stroke-linecap="round" stroke-linejoin="round">{"".join(parts)}</g>'
            f'<g id="BNN-monogram" fill="#000000" stroke="none">{mono}</g>'
            '</g></svg>')


LEVELS = {
    'Desktop': dict(s=S_DESK, letters=lines_d, w=LINE, margin=3.0 * S_DESK, fine=True, spokes=True),
    'Tablet': dict(s=S_SMALL, letters=BOLD[0.6], w=10.0, margin=4.0 * S_SMALL, fine=False, spokes=True),
    'Mobile': dict(s=S_SMALL, letters=BOLD[1.0], w=14.0, margin=4.0 * S_SMALL, fine=False, spokes=True),
}
print('letters x', f(S_DESK), 'on the opening,', S_SMALL, 'where small; their middle at', f(MID_Y))
for level, v in LEVELS.items():
    p = os.path.join(OUT, f'BNN-02-Star-{level}-Black.svg')
    open(p, 'w', encoding='utf-8').write(star_svg(level, **v))
    print(level, os.path.getsize(p), 'bytes')
