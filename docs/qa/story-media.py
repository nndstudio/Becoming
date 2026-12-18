# A story's pictures and films, made ready for its page from the artist's own files: each still as AVIF
# and WebP at the widths the page asks for (with one JPEG for links and old browsers), the card (3:2) for
# the Menu and the stories page, and each film as a seamless loop (its last 1.2 s dissolving into its
# start), silent, in H.264 at 1080p and 720p, with its first frame as its poster.
#
#   python3 -I docs/qa/story-media.py public/stories/<slug> \
#       --panorama <photograph> --card-x 520 \
#       --clip bell-rock=<film.mp4> --clip red-rocks=<film.mp4>
#
# The Life I Am Still Becoming (2026-12-18): his Sedona panorama at golden hour (2000 x 674) as
# sedona-golden-hour, the card cut from it at x 520, and his two Sedona films (3840 x 2160, 29.97 fps).
import argparse, io, os, subprocess, tempfile
from PIL import Image, ImageCms

ap = argparse.ArgumentParser()
ap.add_argument('out')
ap.add_argument('--panorama')
ap.add_argument('--panorama-stem', default='sedona-golden-hour')
ap.add_argument('--card-x', type=int, default=0, help='left edge of the 3:2 card, in the panorama\'s pixels')
ap.add_argument('--clip', action='append', default=[], help='stem=file.mp4')
a = ap.parse_args()
OUT = a.out
os.makedirs(OUT, exist_ok=True)
FADE = 1.2


def srgb(im):
    icc = im.info.get('icc_profile')
    if icc:
        src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
        if 'sRGB' not in ImageCms.getProfileDescription(src):
            im = ImageCms.profileToProfile(im, src, ImageCms.createProfile('sRGB'), outputMode='RGB')
    return im.convert('RGB')


def stills(im, stem, widths, jpg=None):
    for w in widths:
        if w > im.width:
            continue
        r = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(f'{OUT}/{stem}-{w}.avif', quality=62, speed=4)
        r.save(f'{OUT}/{stem}-{w}.webp', quality=84, method=6)
        if jpg == w:
            r.save(f'{OUT}/{stem}-{w}.jpg', quality=86, optimize=True, progressive=True)
    print(stem, im.size)


def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())


if a.panorama:
    pano = srgb(Image.open(a.panorama))
    stills(pano, a.panorama_stem, [800, 1200, 1600, 2000], jpg=2000)
    h = pano.height
    card = pano.crop((a.card_x, 0, a.card_x + round(h * 1.5), h))
    stills(card, 'card', [480, 960], jpg=960)

for item in a.clip:
    stem, src = item.split('=', 1)
    D = dur(src)
    L = D - FADE
    for h, w, crf in ((1080, 1920, 24), (720, 1280, 25)):
        out = f'{OUT}/{stem}-{h}.mp4'
        fc = (f'[0:v]split[a][b];[a]trim={FADE}:{D},setpts=PTS-STARTPTS[main];'
              f'[b]trim=0:{FADE},setpts=PTS-STARTPTS[head];'
              f'[main][head]xfade=transition=fade:duration={FADE}:offset={L - FADE:.3f},'
              f'scale={w}:-2:flags=lanczos,format=yuv420p[v]')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', fc, '-map', '[v]', '-an',
                        '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', str(crf),
                        '-maxrate', '7M' if h == 1080 else '3.5M', '-bufsize', '14M',
                        '-movflags', '+faststart', '-r', '30000/1001', out], check=True)
        print(out, os.path.getsize(out) // 1024, 'KB', f'{dur(out):.2f}s')
    # Its poster: the loop's first frame, so nothing jumps when it starts.
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, 'first.png')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{FADE}', '-i', src, '-frames:v', '1', '-vf', 'scale=1920:-2:flags=lanczos', png], check=True)
        stills(Image.open(png).convert('RGB'), f'{stem}-poster', [960, 1920], jpg=1920)
print('done')
