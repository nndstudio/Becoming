# Niels's watercolour clips (blots blooming from one drop, sent 19 Dec 2026, under his licence) as maps of when the
# paint reaches each point: the editorial edition's blooms follow them (docs/qa/ed-treat.py `blooms` places one under
# every treated work; src/ed/bloom.ts climbs a threshold over it, wet first, then dry, as in his clips).
#
# For each clip, the moment (in its own frames, 30 a second) its alpha first reaches one half, per pixel, smoothed
# inside. Beyond its blot the bloom carries on outward: from the moment it left the blot's edge in that direction
# (smoothed round the circle), at the pace its front had while it grew. Kept at 960 x 540 of the clip's frame, padded
# all round so a work can be scaled from it, as a 16-bit PNG of tenths of a frame (docs/qa/ed-clips/clip-<name>.png),
# its drop, reach and pace in docs/qa/ed-clips/clips.json.
#
# Usage: python3 -I docs/qa/ed-clips.py <name>=<a folder of its alpha frames, or the clip itself (.mov)> ...
#   e.g. 1=~/clips/1.mov (a clip with transparency: its alpha is read with ffmpeg's alphaextract)
import glob
import json
import os
import subprocess
import sys
import tempfile
import numpy as np
from PIL import Image
from scipy.ndimage import binary_fill_holes, distance_transform_edt, gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'ed-clips')
MW, MH = 960, 540          # the map, over the clip's whole frame
PAD = 480                  # map pixels added on every side, for the bloom carried on past the frame


def frames_of(src, tmp):
    if os.path.isdir(src):
        return sorted(glob.glob(os.path.join(src, '*.png')))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', f'alphaextract,scale={MW}:{MH}:flags=area',
                    '-pix_fmt', 'gray', os.path.join(tmp, '%04d.png')], check=True)
    return sorted(glob.glob(os.path.join(tmp, '*.png')))


def arrival(paths):
    """The moment the blot's outer front passes each point: its alpha softened a little (his granulation would leave
    islands that arrive late), the paper it has closed round counted as reached (no holes behind the front)."""
    tau = np.full((MH, MW), np.inf, np.float32)
    prev = np.zeros((MH, MW), np.float32)
    for i, p in enumerate(paths, 1):
        im = Image.open(p).convert('L')
        if im.size != (MW, MH):
            im = im.resize((MW, MH), Image.BOX)
        a = gaussian_filter(np.asarray(im, dtype=np.float32) / 255, 1.5)
        inside = binary_fill_holes(a >= 0.42)
        hit = np.isinf(tau) & inside
        frac = np.where(a[hit] >= 0.42, (0.42 - prev[hit]) / np.maximum(a[hit] - prev[hit], 1e-3), 0.5)
        tau[hit] = (i - 1) + np.clip(frac, 0, 1)
        prev = a
    return tau


def extend(tau):
    reached = np.isfinite(tau)
    if not reached.any():
        raise SystemExit('this clip never reaches one half')
    t = tau[reached]
    first = reached & (tau <= t.min() + 1.5)
    ys, xs = np.nonzero(first)
    drop = (float(xs.mean()), float(ys.mean()))
    # its front's pace while it grew: the radius of a circle of its area, between a fifth and most of its last area
    times = np.sort(t)
    area = np.arange(1, len(times) + 1, dtype=np.float32)
    r_eq = np.sqrt(area / np.pi)
    end = float(times[-1])
    grid = np.linspace(times[0], end, 60)
    rr = np.interp(grid, times, r_eq)
    v = np.diff(rr) / np.maximum(np.diff(grid), 1e-6)
    mid = (rr[1:] > 0.2 * rr[-1]) & (rr[1:] < 0.9 * rr[-1])
    pace = float(np.median(v[mid])) if mid.any() else float(rr[-1] / max(end - times[0], 1))
    pace = max(pace, 0.6)
    # padded, the drop where it is in the clip's frame
    H, W = MH + 2 * PAD, MW + 2 * PAD
    T = np.full((H, W), np.inf, np.float32)
    T[PAD:PAD + MH, PAD:PAD + MW] = tau
    R = np.isfinite(T)
    m = R.astype(np.float32)
    t0 = np.where(R, T, 0).astype(np.float32)
    inside = gaussian_filter(t0, 2.0) / np.maximum(gaussian_filter(m, 2.0), 1e-6)     # no steps, no specks
    cx, cy = drop[0] + PAD, drop[1] + PAD
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx, dy = xx - cx, yy - cy
    r = np.hypot(dx, dy)
    nb = 720
    tf = (np.arctan2(dy, dx) + np.pi) / (2 * np.pi) * nb
    th = tf.astype(np.int32) % nb
    edge_t = np.zeros(nb, np.float32)
    edge_r = np.zeros(nb, np.float32)
    o = np.argsort(r[R])                                   # the outermost reached point in each direction wins
    edge_r[th[R][o]] = r[R][o]
    edge_t[th[R][o]] = T[R][o]
    empty = edge_r == 0
    if empty.any():                                        # directions the blot never reached: its latest moment
        edge_t[empty] = end
    k = np.exp(-0.5 * (np.arange(-30, 31) / 8.0) ** 2)
    k /= k.sum()
    ring = np.concatenate([edge_t[-30:], edge_t, edge_t[:30]])
    edge_t = np.convolve(ring, k, mode='same')[30:-30]
    f = (tf - np.floor(tf)).astype(np.float32)             # between directions, the edge's moment interpolated
    e = edge_t[th] * (1 - f) + edge_t[(th + 1) % nb] * f
    dist = distance_transform_edt(~R).astype(np.float32)
    out = np.where(R, inside, e + dist / pace)
    reach = float(np.sqrt(R.sum() / np.pi))
    return out, {'drop': [round(cx, 1), round(cy, 1)], 'reach': round(reach, 1), 'pace': round(pace, 3),
                 'end': round(end, 2), 'frames': None, 'size': [W, H], 'unit': 0.1}


def main(args):
    os.makedirs(OUT, exist_ok=True)
    meta_path = os.path.join(OUT, 'clips.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for arg in args:
        name, src = arg.split('=', 1)
        with tempfile.TemporaryDirectory() as tmp:
            paths = frames_of(os.path.expanduser(src), tmp)
            tau = arrival(paths)
        out, m = extend(tau)
        m['frames'] = len(paths)
        v = np.clip(np.round(out * 10), 0, 65535).astype(np.uint16)
        Image.fromarray(v).save(os.path.join(OUT, f'clip-{name}.png'), optimize=True)
        meta[name] = m
        print(name, len(paths), 'frames | drop', m['drop'], '| reach', m['reach'], 'px | pace', m['pace'], 'px a frame | its blot done by frame', m['end'])
    json.dump(dict(sorted(meta.items())), open(meta_path, 'w'), indent=1)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise SystemExit(__doc__ or 'usage: ed-clips.py <name>=<frames dir or .mov> ...')
    main(sys.argv[1:])
