"""The figures 0-9 of Imbue's Black cut as outlines, for the editorial edition's numbers drawn in outline (the approved
boards, 2026-12-19: "Outlines draw themselves"). Writes src/ed/digits.json: each figure's advance and its contours as
SVG paths, one per contour (so each can draw itself), in font units with y down, the baseline at 0.

    python3 docs/qa/ed-digits.py        (needs fontTools and brotli: pip install fonttools brotli)
"""
import json
import pathlib
import sys

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
FONT = ROOT / 'src/assets/fonts/imbue-black.woff2'
OUT = ROOT / 'src/ed/digits.json'


def contours(glyphset, name):
    pen = DecomposingRecordingPen(glyphset)
    glyphset[name].draw(pen)
    out, cur = [], []
    f = lambda v: format(v, '.0f')
    for op, pts in pen.value:
        if op == 'moveTo':
            cur = [f"M{f(pts[0][0])} {f(-pts[0][1])}"]
        elif op == 'lineTo':
            cur.append(f"L{f(pts[0][0])} {f(-pts[0][1])}")
        elif op == 'qCurveTo':
            # a run of quadratic segments with implied on-curve points
            *offs, end = pts
            for i, c in enumerate(offs):
                if i < len(offs) - 1:
                    n = offs[i + 1]
                    mid = ((c[0] + n[0]) / 2, (c[1] + n[1]) / 2)
                    cur.append(f"Q{f(c[0])} {f(-c[1])} {f(mid[0])} {f(-mid[1])}")
                else:
                    cur.append(f"Q{f(c[0])} {f(-c[1])} {f(end[0])} {f(-end[1])}")
        elif op == 'curveTo':
            (a, b, c) = pts
            cur.append(f"C{f(a[0])} {f(-a[1])} {f(b[0])} {f(-b[1])} {f(c[0])} {f(-c[1])}")
        elif op in ('closePath', 'endPath'):
            cur.append('Z')
            out.append(''.join(cur))
            cur = []
    return out


def main():
    font = TTFont(str(FONT))
    cmap = font.getBestCmap()
    gs = font.getGlyphSet()
    hmtx = font['hmtx']
    data = {'upm': font['head'].unitsPerEm, 'digits': {}}
    top = 0
    for d in '0123456789':
        name = cmap[ord(d)]
        data['digits'][d] = {'adv': hmtx[name][0], 'paths': contours(gs, name)}
    from fontTools.pens.boundsPen import BoundsPen
    for d in '0123456789':
        bp = BoundsPen(gs)
        gs[cmap[ord(d)]].draw(bp)
        top = max(top, bp.bounds[3])
    data['top'] = top
    OUT.write_text(json.dumps(data, separators=(',', ':')) + '\n')
    print(f'{OUT.relative_to(ROOT)}: {OUT.stat().st_size} bytes, figures {top} units tall')


if __name__ == '__main__':
    sys.exit(main())
