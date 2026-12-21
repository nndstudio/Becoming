# python3 -I docs/qa/reveal/sheet.py <out dir> <place> <columns> <sheet.png> [background]
# seek.cjs's moments of one place side by side, each labelled with its second, to look at the drawing as a whole.
import sys, glob, re
from PIL import Image, ImageDraw, ImageFont

d, place, cols, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
bg = sys.argv[5] if len(sys.argv) > 5 else '#151517'
moment = lambda f: float(re.search(r'-([0-9.]+)\.png$', f).group(1))
files = sorted(glob.glob(f'{d}/{place}-[0-9]*.png'), key=moment)
ims = [Image.open(f).convert('RGB') for f in files]
w, h = ims[0].size
lab = 22
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (w + 8) + 8, rows * (h + lab + 8) + 8), bg)
dr = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
except Exception:
    font = ImageFont.load_default()
for i, (f, im) in enumerate(zip(files, ims)):
    x = 8 + (i % cols) * (w + 8)
    y = 8 + (i // cols) * (h + lab + 8)
    sheet.paste(im, (x, y + lab))
    dr.text((x + 2, y + 3), f'{place} {moment(f):.2f} s', fill='#e9e6dd', font=font)
sheet.save(out)
print(out, sheet.size)
