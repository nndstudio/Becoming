#!/usr/bin/env python3
"""
The guide's voice at the navigation (the artist, 2026-12-17): her sixteen approved lines (voice D, marin, in London;
"Approve her lines"), made ready for the site, with the moment of every word, so her words light as she says them
(mockup 3, approved: "and approve mock up 3").

    python3 docs/qa/guide-voice.py --masters <folder of w1.wav … s12.wav>   encode those given, then time
    python3 docs/qa/guide-voice.py                                          time the encoded lines again
    python3 docs/qa/guide-voice.py --fetch                                  transcribe the lines that have no words yet

Encoding: each master (already mastered: silence trimmed, −16 LUFS, mono) as MP3, 96 kbps mono, 44.1 kHz, into
public/guide/<id>-<hash>.mp3 (a new take gets a new name, so no browser keeps the old one). Measured on line 06
against its master: 64 kbps (the narration's rate) 16.6 dB SNR, 96 kbps 23.5 dB with the highs intact, 128 kbps
25.5 dB. The decoder removes the encoder's delay, so the MP3 lines up with the master to the sample.

Timing (as mockup 3's): each line is a list of units, [text, break]: 's' ends a sentence, 'p' a phrase (where a
narrow screen may split a sentence), '' a pause inside a phrase (timing only). A unit ends where she pauses
(silencedetect, −38 dB, 0.11 s, on the MP3) and the next begins where she speaks again; with no pause between them,
at the next word's start in the transcript. A unit's first word starts where she starts speaking again; any other
word at the transcript's start for it (whisper-1, word timestamps, docs/qa/guide-voice/<id>.json) when that is sound:
a word of 0.08 s or more, inside its unit, after the word before; otherwise at its share of its unit's letters. A word ends where the next begins (or its unit ends).

Writes src/content/guide-voice.json. Needs ffmpeg; --fetch needs curl and the environment's network secret for
api.openai.com (never in code or chat).
"""
import difflib
import glob
import hashlib
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'public', 'guide')
WORDS = os.path.join(ROOT, 'docs', 'qa', 'guide-voice')
JSON = os.path.join(ROOT, 'src', 'content', 'guide-voice.json')

# Her lines, as approved (the artist, 2026-12-17: "Approve the script"; "Approve her lines"), in units.
LINES = {
    'w1': [['Welcome to becomingnn.com.', 's']],
    'w2': [['This ring holds the stories', 'p'], ['of Niels Nielsen’s life.', 's']],
    'w3': [['Rest on a story', ''], ['to hear about it.', 's'], ['Click to choose it,', 'p'], ['and click again', ''], ['to go in.', 's']],
    'p3': [['Swipe to turn the ring,', 'p'], ['and tap a story to hear about it.', 's'], ['Then tap Enter', ''], ['to go in.', 's']],
    'r1': [['Welcome back', ''], ['to becomingnn.com.', 's']],
    's01': [['Opening film.', 's'], ['Artist.', 's'], ['Musician.', 's'], ['Designer.', 's'], ['An interactive autobiography.', 's']],
    's02': [['Awakening.', 's'], ['A life told through art,', 'p'], ['sound and faith.', 's']],
    's03': [['Prologue.', 's'], ['Not everything can be said in words.', 's']],
    's04': [['The Beginning.', 's'], ['Before I knew who I would become.', 's']],
    's05': [['I create.', 's'], ['Art gives me another language.', 's']],
    's06': [['I listen.', 's'], ['There is beauty', 'p'], ['in the space between things.', 's'], ['The silence between guitar notes.', 's']],
    's07': [['I explore.', 's'], ['I am an artist,', 'p'], ['a musician', ''], ['and a designer.', 's'],
            ['I want to keep discovering', 'p'], ['what those disciplines can become', ''], ['together.', 's']],
    's08': [['Beyond the Interface.', 's'], ['Three creative languages.', 's'], ['One imagination.', 's']],
    's09': [['I believe.', 's'], ['Faith.', 's'], ['Grace.', 's'], ['Redemption.', 's'], ['Eternity.', 's']],
    's10': [['The Breaking.', 's'], ['When the life I knew', 'p'], ['was no longer mine.', 's']],
    's11': [['Still becoming.', 's'], ['The first movement', 'p'], ['of an unfinished life.', 's']],
    # Chapter VI (the artist's story, 2026-12-18; approved with its mockups): its name and his subtitle.
    's12': [['The Life I Am Still Becoming.', 's'], ['An honest reflection', 'p'], ['on career, beauty,', ''], ['personal battles,', ''], ['faith,', 'p'],
            ['and the person I am becoming.', 's']],
}
# How she says what is written otherwise (for matching the transcript only).
SAID = {'becomingnn.com.': 'becoming n n dot com'}


def letters(w):
    return ''.join(ch for ch in w.lower() if ch.isalnum())


def run(*args):
    return subprocess.run(args, capture_output=True, text=True, check=True)


def encode(masters):
    os.makedirs(OUT, exist_ok=True)
    for id in LINES:
        src = os.path.join(masters, f'{id}.wav')
        # Only the takes given: a folder may hold one new line (Chapter VI's, 2026-12-18) and leave the others as they are.
        if not os.path.exists(src):
            continue
        tmp = os.path.join(OUT, f'{id}.tmp.mp3')
        run('ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-c:a', 'libmp3lame', '-b:a', '96k', '-ac', '1', '-ar', '44100',
            '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', tmp)
        digest = hashlib.sha1(open(tmp, 'rb').read()).hexdigest()[:8]
        for old in glob.glob(os.path.join(OUT, f'{id}-*.mp3')):
            os.remove(old)
        os.replace(tmp, os.path.join(OUT, f'{id}-{digest}.mp3'))


def file_of(id):
    found = glob.glob(os.path.join(OUT, f'{id}-*.mp3'))
    if len(found) != 1:
        sys.exit(f'{id}: expected one encoded file in public/guide, found {len(found)}')
    return found[0]


def fetch():
    os.makedirs(WORDS, exist_ok=True)
    for id in LINES:
        dest = os.path.join(WORDS, f'{id}.json')
        if os.path.exists(dest):
            continue
        # No prompt: given the line as a prompt, the transcriber took its first words as already said and dropped them.
        run('curl', '-sS', '--max-time', '60', 'https://api.openai.com/v1/audio/transcriptions', '-F', f'file=@{file_of(id)}',
            '-F', 'model=whisper-1', '-F', 'response_format=verbose_json', '-F', 'timestamp_granularities[]=word', '-o', dest)
        print('transcribed', id)


def duration(path):
    """Its length as a browser decodes it (the container's figure counts the encoder's padding)."""
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', '44100', '-'], capture_output=True, check=True).stdout
    return len(pcm) / 2 / 44100


def pauses(path):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'silencedetect=noise=-38dB:d=0.11', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', err)]
    ends = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', err)]
    return [(a, ends[i] if i < len(ends) else None) for i, a in enumerate(starts)]


def transcript(id, spoken):
    """The transcript's start and length for each word of the line (None where it has none), matched word by word."""
    try:
        W = json.load(open(os.path.join(WORDS, f'{id}.json'))).get('words', [])
    except FileNotFoundError:
        return [None] * len(spoken)
    # The line's words as said, in the transcript's pieces ("becoming n n dot com"); a word's time is its first piece's.
    mine, owner, first = [], [], []
    for i, w in enumerate(spoken):
        pieces = [letters(p) for p in SAID.get(w.lower(), w).split(' ') if letters(p)]
        for k, p in enumerate(pieces):
            mine.append(p)
            owner.append(i)
            first.append(k == 0)
    theirs = [letters(w['word']) for w in W]
    out = [None] * len(spoken)
    pairs = []
    for tag, a0, a1, b0, b1 in difflib.SequenceMatcher(a=mine, b=theirs, autojunk=False).get_opcodes():
        if tag == 'equal':
            pairs += [(a0 + k, b0 + k) for k in range(a1 - a0)]
        elif tag == 'replace' and theirs[b0] and ''.join(mine[a0:a1]).startswith(theirs[b0]):
            # The same sounds written another way ("BecomingNN" for "becoming n n"): the run starts together.
            pairs.append((a0, b0))
    for a, b in pairs:
        if first[a] and out[owner[a]] is None:
            out[owner[a]] = (W[b]['start'], W[b]['end'] - W[b]['start'])
    return out


def time_line(id):
    path = file_of(id)
    dur = duration(path)
    units = LINES[id]
    words = [w for text, _ in units for w in text.split(' ')]
    tr = transcript(id, words)
    gaps = [(a, b if b is not None else dur) for a, b in pauses(path)]
    # Her speech ends where a pause runs to the end of the file.
    end = dur
    if gaps and gaps[-1][1] >= dur - 0.02:
        end = gaps[-1][0]
        gaps = gaps[:-1]
    # Unit boundaries: the pauses between a unit's last word and the next unit's first word (by the transcript; where it
    # has no time, anywhere between the neighbouring boundaries).
    first = []
    n = 0
    for text, _ in units:
        first.append(n)
        n += len(text.split(' '))
    times = [[0.0, end] for _ in units]
    lo = 0.0
    for u in range(1, len(units)):
        i0 = first[u]
        prev = tr[i0 - 1][0] if tr[i0 - 1] else None
        nxt = tr[i0][0] + tr[i0][1] if tr[i0] else None
        later = [g for g in gaps if g[0] > lo and (prev is None or (g[0] + g[1]) / 2 >= prev - 0.05)]
        if prev is not None and nxt is not None:
            # Every pause between the two words (a breath between two pauses belongs to the gap).
            inside = [g for g in later if (g[0] + g[1]) / 2 <= nxt + 0.05]
        elif nxt is not None:
            inside = [g for g in later if (g[0] + g[1]) / 2 <= nxt + 0.05][-1:]
        else:
            inside = later[:1]
        if inside:
            times[u - 1][1] = inside[0][0]
            times[u][0] = inside[-1][1]
        else:
            # No pause: at the next word's start, if the transcript has it as sound, else by the letters.
            if tr[i0] and tr[i0][1] >= 0.08 and lo < tr[i0][0] < end:
                t = tr[i0][0]
            else:
                a = sum(len(letters(w)) for w in words[first[u - 1]:i0])
                b = sum(len(letters(w)) for w in words[i0:(first[u + 1] if u + 1 < len(first) else len(words))])
                t = lo + (end - lo) * a / (a + b)
            times[u - 1][1] = times[u][0] = t
        lo = times[u][0]
    # Every word's moment.
    out, prev, wi = [], -1.0, 0
    for (text, _), (a, b) in zip(units, times):
        ws = text.split(' ')
        total = sum(len(letters(w)) for w in ws)
        acc, starts = 0, []
        for w in ws:
            st = a + (b - a) * acc / total
            t = tr[wi]
            # A unit's first word starts where she starts speaking again; the others at the transcript's word, if sound.
            if starts and t and t[1] >= 0.08 and a - 0.05 <= t[0] < b and t[0] >= prev + 0.06:
                st = max(a, t[0])
            if starts:
                st = max(st, prev + 0.06)
            starts.append(st)
            prev = st
            acc += len(letters(w))
            wi += 1
        for j, st in enumerate(starts):
            out.append([round(st, 3), round(starts[j + 1] if j + 1 < len(starts) else b, 3)])
    rel = os.path.relpath(path, os.path.join(ROOT, 'public')).replace(os.sep, '/')
    return {
        'src': rel,
        'dur': round(dur, 3),
        'units': [[text, round(a, 3), round(b, 3), brk] for (text, brk), (a, b) in zip(units, times)],
        'words': out,
    }


def main():
    args = sys.argv[1:]
    if '--masters' in args:
        encode(args[args.index('--masters') + 1])
    if '--fetch' in args:
        fetch()
    lines = {id: time_line(id) for id in LINES}
    with open(JSON, 'w') as f:
        json.dump({'lines': lines}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for id, l in lines.items():
        print(id, l['src'], l['dur'], ' | '.join(f'{t} {a:.3f}-{b:.3f}{" " + k if k else ""}' for t, a, b, k in l['units']))


if __name__ == '__main__':
    main()
