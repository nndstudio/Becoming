# Chapter VI's pictures and films (The Life I Am Still Becoming), made ready from the artist's own files:
# his panorama and photographs as WebP at the widths the editorial edition asks for; each film as a
# seamless loop (its last 1.2 s dissolving into its start), silent, in H.264 at 1080p and 720p, at the
# film's own frame rate, with its first frame as its poster (WebP, 1920 wide: the stage shows it until the
# film plays, and with reduced motion); and frames of the films as stills (WebP at 960 and 1920 wide) for
# the editorial edition, where each section's picture stands still behind its words
# (content/chapter-06.ts FRAMES).
#
#   python3 -I docs/qa/story-media.py public/stories/<slug> \
#       --panorama <photograph> \
#       --clip bell-rock=<film.mp4> --clip red-rocks=<film.mp4> --clip woven-lamps=<film.mov>@10 \
#       --still bell-rock-still-a=<film.mp4>@0.5 … \
#       --photo white-boxer=<photograph> …
#
# A --still's time is in the film as he sent it (seconds). A --clip may name the moment its loop begins
# (@seconds, in the film as he sent it; else 1.2 s): its section opens there, and its poster is that frame.
# A --photo is made at 40, 60, 80 and 100 % of its width ({stem}-{width}.webp).
#
# The Life I Am Still Becoming (2026-12-18): his Sedona panorama at golden hour (2000 x 674) as
# sedona-golden-hour, and his two Sedona films (3840 x 2160, 29.97 fps) as bell-rock and red-rocks; the
# stills bell-rock-still-a @0.5, red-rocks-still-a @0.5 and red-rocks-still-c @10.5 (bell-rock-still-b @8,
# -c @12.5, -d @4 and red-rocks-still-b @4 stood in the four sections his pictures now fill; removed).
# Before Chapter VI (a page of its own) it also made a 3:2 card, AVIF copies and JPEGs; none is used now.
# His four pictures (2026-12-18, the mockup approved: "Yes I approve"): the lamps film (1920 x 1080, 25 fps,
# 20.04 s) as woven-lamps@10 (the approved frame; The things I don't always talk about), and three
# photographs: blue-studio (the studio photograph he sent, its TV switched off by
# docs/qa/story-screen-off.py), white-boxer and open-bible.
import argparse, io, os, subprocess, tempfile
from PIL import Image, ImageCms

ap = argparse.ArgumentParser()
ap.add_argument('out')
ap.add_argument('--panorama')
ap.add_argument('--panorama-stem', default='sedona-golden-hour')
ap.add_argument('--clip', action='append', default=[], help='stem=file.mp4[@seconds where the loop begins]')
ap.add_argument('--still', action='append', default=[], help='stem=file.mp4@seconds')
ap.add_argument('--photo', action='append', default=[], help='stem=photograph')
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


def rate(f):
    # The film's own frame rate (Sedona 30000/1001, the lamps 25/1): kept, never converted.
    return subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', f]).decode().strip()


if a.panorama:
    pano = srgb(Image.open(a.panorama))
    stills(pano, a.panorama_stem, [800, 1200, 1600, 2000])

for item in a.clip:
    stem, src = item.split('=', 1)
    start = FADE
    if '@' in src:
        src, at = src.rsplit('@', 1)
        start = float(at)
    D = dur(src)
    R = rate(src)
    # The loop from `start`: the film to its end, its last FADE seconds dissolving into its opening, then on to
    # `start` again (a = the film from start, b = its first `start` seconds). From 1.2 s this is the loop
    # made before (its last 1.2 s dissolving into its start); from later, the same loop begun at that moment.
    for h, w, crf in ((1080, 1920, 24), (720, 1280, 25)):
        out = f'{OUT}/{stem}-{h}.mp4'
        fc = (f'[0:v]trim=duration={D - start:.3f},setpts=PTS-STARTPTS[a];'
              f'[1:v]trim=duration={start:.3f},setpts=PTS-STARTPTS[b];'
              f'[a][b]xfade=transition=fade:duration={FADE}:offset={D - start - FADE:.3f},'
              f'scale={w}:-2:flags=lanczos,format=yuv420p[v]')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start:.3f}', '-i', src, '-i', src, '-filter_complex', fc, '-map', '[v]', '-an',
                        '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', str(crf),
                        '-maxrate', '7M' if h == 1080 else '3.5M', '-bufsize', '14M',
                        '-movflags', '+faststart', '-r', R, out], check=True)
        print(out, os.path.getsize(out) // 1024, 'KB', f'{dur(out):.2f}s', R, 'fps')
    # Its poster: the loop's first frame, so nothing jumps when it starts.
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, 'first.png')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start:.3f}', '-i', src, '-frames:v', '1', '-vf', 'scale=1920:-2:flags=lanczos', png], check=True)
        stills(Image.open(png).convert('RGB'), f'{stem}-poster', [1920])
for item in a.still:
    stem, rest = item.split('=', 1)
    src, at = rest.rsplit('@', 1)
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, 'frame.png')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', at, '-i', src, '-frames:v', '1', '-vf', 'scale=1920:-2:flags=lanczos', png], check=True)
        stills(Image.open(png).convert('RGB'), stem, [960, 1920])
        print(' at', at, 's')
for item in a.photo:
    stem, src = item.split('=', 1)
    im = srgb(Image.open(src))
    stills(im, stem, [round(im.width * k / 100) for k in (40, 60, 80, 100)])
print('done')
