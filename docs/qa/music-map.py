"""
The music map: key, tempo and beat phase of each of the artist's tracks, so
the strings a visitor plays sound in the song's key and land on its beat
(the treatment, docs/research/reports/Cinematic interactive sites playbook.md).

NumPy only. Decodes with ffmpeg to mono 22.05 kHz, then
  key    chroma (STFT bins folded to pitch classes) against Krumhansl-Kessler
         major and minor profiles, over the whole track;
  tempo  autocorrelation of the spectral-flux onset envelope (70-180 BPM,
         with the catalogue's stated BPM used as a prior when given);
  phase  the offset of the beat grid that best fits the onsets;
  beatStrength  the autocorrelation at the beat (0..1): how clear the pulse is;
  head / tail  where the sound begins (−30 dB of its loud level) and where it
         last stands within 20 dB of it (the engine's handover, 2026-12-11).
The engine snaps a visitor's pluck to the beat only where the pulse is clear.
Writes src/content/music-map.json. Run from the repository root:
  python3 -I docs/qa/music-map.py
"""
import json
import subprocess
import sys

import numpy as np

SR = 22050
HOP = 512
N = 4096
NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
MAJOR = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])

# The catalogue's stated tempo (content/manifest.ts notes), a prior for octave errors.
TRACKS = {
    'kazukii-i-tried.mp3': 72,
    'kazukii-haunted.mp3': 99,
    'kazukii-restless.mp3': None,  # catalogue says 143; the onsets show no pulse there (strongest: ~126)
    'kjg-shattered-promise.mp3': 151,  # Beatport tag (ambient: the pulse may be weak)
    'oneheart-through-the-fields.mp3': 90,
    'cloudnone-bubbly.mp3': 130,
    'cloudnone-another-night.mp3': 128,
    'kazukii-future-visions.mp4': None,  # the artist's own (2021): no catalogue tempo
    'kazukii-drifting.mp3': 132,
    'niels-indie-grooves.mp4': None,  # the artist's own recording (2026-12-10): no catalogue tempo
    # CloudNone, LOST TAPES (supplied 2026-12-11): no catalogue tempo in the tags.
    'cloudnone-calm-roads.mp3': None,
    'cloudnone-sevilla.mp3': None,
    'cloudnone-just-a-memory.mp3': None,
    'cloudnone-feel-something.mp3': None,
    'pigdan-our-future.mp3': 143,  # Beatport tag (Bedrock Records, 2026-12-04; A minor)
    'kazukii-want-me-to.mp3': None,  # Kazukii, 2026 (bandcamp tag); tempo measured
    'kazukii-time-we-lost.mp3': None,  # Kazukii, 2017
    'kazukii-collapse.mp3': None,  # Kazukii, 2026: his direction for Chapter V
    'mettaverse-regenerative-reset.mp3': None,  # Mettaverse, Light Forms (2020): I believe and The Breaking
}


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def stft_mag(x):
    win = np.hanning(N).astype(np.float32)
    frames = 1 + (len(x) - N) // HOP
    idx = np.arange(N)[None, :] + HOP * np.arange(frames)[:, None]
    out = np.empty((frames, N // 2 + 1), dtype=np.float32)
    for s in range(0, frames, 2048):  # in blocks, to keep memory small
        out[s:s + 2048] = np.abs(np.fft.rfft(x[idx[s:s + 2048]] * win, axis=1))
    return out


def key_of(mag):
    freqs = np.fft.rfftfreq(N, 1 / SR)
    ok = (freqs > 55) & (freqs < 2000)
    pc = (np.round(12 * np.log2(freqs[ok] / 440.0)) + 9) % 12
    energy = (mag[:, ok] ** 2).sum(axis=0)
    chroma = np.array([energy[pc == k].sum() for k in range(12)])
    chroma /= chroma.max()
    best = None
    for root in range(12):
        for mode, prof in (('major', MAJOR), ('minor', MINOR)):
            r = np.corrcoef(chroma, np.roll(prof, root))[0, 1]
            if best is None or r > best[0]:
                best = (r, root, mode)
    return best[1], best[2], float(best[0])


def onsets(mag):
    logm = np.log1p(mag[:, :400] * 10)
    flux = np.maximum(0, np.diff(logm, axis=0)).sum(axis=1)
    flux = flux - np.convolve(flux, np.ones(16) / 16, mode='same')
    return np.maximum(flux, 0)


def tempo_of(env, prior):
    fps = SR / HOP
    env = env - env.mean()
    ac = np.correlate(env, env, mode='full')[len(env) - 1:]
    lags = np.arange(len(ac))
    bpm = 60 * fps / np.maximum(lags, 1)
    ok = (bpm >= 60) & (bpm <= 180)
    score = ac.copy()
    if prior:
        score = score * np.exp(-0.5 * (np.log2(bpm / prior) / 0.03) ** 2)
    lag = lags[ok][np.argmax(score[ok])]
    strength = float(ac[lag] / ac[0])
    # Refine to a fraction of a frame.
    a, b, c = ac[lag - 1], ac[lag], ac[lag + 1]
    frac = 0.5 * (a - c) / (a - 2 * b + c) if (a - 2 * b + c) != 0 else 0
    return 60 * fps / (lag + frac), strength


def phase_of(env, bpm):
    fps = SR / HOP
    period = 60 * fps / bpm
    best = (0, 0.0)
    for k in range(int(period * 8)):
        off = k / 8
        grid = np.arange(off, len(env) - 1, period).astype(int)
        s = env[grid].sum()
        if s > best[0]:
            best = (s, off)
    return best[1] / fps


def main():
    out = {}
    for name, prior in TRACKS.items():
        x = decode('public/audio/' + name)
        mag = stft_mag(x)
        root, mode, r = key_of(mag)
        env = onsets(mag)
        bpm, strength = tempo_of(env, prior)
        if not prior and bpm < 90:
            bpm *= 2  # the search's half-time answer; the pulse is double it
        offset = phase_of(env, bpm)
        # Where the sound begins and where the song, still sounding, starts
        # to fade (50 ms RMS against its loud level, the 95th percentile):
        # the engine starts a song at `head` and hands over before `tail`.
        w = SR // 20
        rms = np.sqrt(np.mean(x[: len(x) // w * w].reshape(-1, w) ** 2, axis=1) + 1e-12)
        ref = np.percentile(rms, 95)
        above = np.nonzero(rms > ref * 10 ** (-30 / 20))[0]
        loud = np.nonzero(rms > ref * 10 ** (-20 / 20))[0]
        head = max(0.0, above[0] * w / SR - 0.05) if len(above) else 0.0
        tail = (loud[-1] + 1) * w / SR if len(loud) else len(x) / SR
        out[name] = {'head': round(float(head), 2), 'tail': round(float(tail), 2), 'key': NAMES[root], 'root': root, 'mode': mode, 'keyConfidence': round(r, 3), 'bpm': round(float(bpm), 2), 'offset': round(float(offset), 3), 'beatStrength': round(strength, 3), 'seconds': round(len(x) / SR, 2)}
        print(name, out[name], file=sys.stderr)
    with open('src/content/music-map.json', 'w') as f:
        json.dump(out, f, indent=2)
        f.write('\n')


if __name__ == '__main__':
    main()
