# Chapter VI's pictures and films (The Life I Am Still Becoming), made ready from the artist's own files:
# his panorama as WebP at the widths the editorial edition asks for; each film as a seamless loop (its last
# 1.2 s dissolving into its start), silent, in H.264 at 1080p and 720p, with its first frame as its poster
# (WebP, 1920 wide: the stage shows it until the film plays, and with reduced motion); and frames of the
# films as stills (WebP at 960 and 1920 wide) for the editorial edition, where each section's picture
# stands still behind its words (content/chapter-06.ts FRAMES).
#
#   python3 -I docs/qa/story-media.py public/stories/<slug> \
#       --panorama <photograph> \
#       --clip bell-rock=<film.mp4> --clip red-rocks=<film.mp4> \
#       --still bell-rock-still-a=<film.mp4>@0.5 …
#
# A --still's time is in the film as he sent it (seconds).
#
# The Life I Am Still Becoming (2026-12-18): his Sedona panorama at golden hour (2000 x 674) as
# sedona-golden-hour, and his two Sedona films (3840 x 2160, 29.97 fps) as bell-rock and red-rocks; the
# stills bell-rock-still-a @0.5, -b @8, -c @12.5, -d @4 and red-rocks-still-a @0.5, -b @4, -c @10.5.
# Before Chapter VI (a page of its own) it also made a 3:2 card, AVIF copies and JPEGs; none is used now.
import argparse, io, os, subprocess, tempfile
from PIL import Image, ImageCms

ap = argparse.ArgumentParser()
ap.add_argument('out')
ap.add_argument('--panorama')
ap.add_argument('--panorama-stem', default='sedona-golden-hour')
ap.add_argument('--clip', action='append', default=[], help='stem=file.mp4')
ap.add_argument('--still', action='append', default=[], help='stem=file.mp4@seconds')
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


def stills(im, stem, widths):
    for w in widths:
        if w > im.width:
            continue
        r = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(f'{OUT}/{stem}-{w}.webp', quality=84, method=6)
    print(stem, im.size)


def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())


if a.panorama:
    pano = srgb(Image.open(a.panorama))
    stills(pano, a.panorama_stem, [800, 1200, 1600, 2000])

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
        stills(Image.open(png).convert('RGB'), f'{stem}-poster', [1920])
for item in a.still:
    stem, rest = item.split('=', 1)
    src, at = rest.rsplit('@', 1)
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, 'frame.png')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', at, '-i', src, '-frames:v', '1', '-vf', 'scale=1920:-2:flags=lanczos', png], check=True)
        stills(Image.open(png).convert('RGB'), stem, [960, 1920])
        print(' at', at, 's')
print('done')
