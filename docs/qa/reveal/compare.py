# python3 -I docs/qa/reveal/compare.py <out dir> <place...>                    (after seek.cjs, Chromium)
# python3 -I docs/qa/reveal/compare.py <out dir> --safari [scale] <place...>   (after safari.cjs, WebKit)
# His logo's reveal: the drawing's end against the logo standing in the same layout, pixel for pixel. Every count must
# be 0: the drawing ends on his logo exactly. With --safari, each whole-window picture is first cropped round its
# place (the box safari.cjs wrote to wk.json) and saved beside it without '-full', for sheet.py.
import glob, json, sys
from PIL import Image, ImageChops

args = sys.argv[1:]
d = args.pop(0)
safari = bool(args) and args[0] == '--safari'
if safari:
    args.pop(0)
    S = float(args.pop(0)) if args and args[0].replace('.', '', 1).isdigit() else 1.0
    R = json.load(open(f'{d}/wk.json'))
    for place in args:
        P = R['places'][place]
        x, y, w, h = P['rect']
        p = P['pad']
        box = tuple(round(v * S) for v in (max(0, x - p), max(0, y - p), x + w + p, y + h + p))
        for f in glob.glob(f'{d}/{place}-*-full.png'):
            Image.open(f).convert('RGB').crop(box).save(f.replace('-full.png', '.png'))
        if P['rect'] != P['still']:
            print(f'{place:8} the still logo stands elsewhere: {P["rect"]} {P["still"]}')

bad = 0
for p in args:
    still = Image.open(f'{d}/{p}-still.png').convert('RGB')
    for end in ('end', 'end3'):
        try:
            a = Image.open(f'{d}/{p}-{end}.png').convert('RGB')
        except FileNotFoundError:
            continue
        if a.size != still.size:
            print(f'{p:8} {end:5} sizes differ {a.size} {still.size}')
            bad += 1
            continue
        diff = ImageChops.difference(a, still)
        px = list(diff.get_flattened_data() if hasattr(diff, 'get_flattened_data') else diff.getdata())
        n = sum(1 for q in px if max(q) > 0)
        mx = max(max(q) for q in px)
        bad += n > 0
        print(f'{p:8} {end:5} differing pixels {n:6} of {len(px)}  max {mx:3}')
sys.exit(1 if bad else 0)
