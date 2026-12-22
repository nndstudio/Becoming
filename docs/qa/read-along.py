"""A story that reads itself (the editorial edition, src/ed/read.ts): the lines the narrator never had (its title,
subtitle, opening line, section names and headings) and the moment of every word of every line.

    python3 -I docs/qa/read-along.py [<story>] …  the story (its id: breaking, beginning, …; I believe when none is named)

    python3 -I docs/qa/read-along.py --voice     make the missing lines (public/read/, the narrator's own voice and
                                                 instructions, docs/qa/narrate.mjs); --again <id> [<id>…] makes some anew
    python3 -I docs/qa/read-along.py --fetch     transcribe every line twice (word times), kept in the scratch folder
    python3 -I docs/qa/read-along.py             time every word -> src/content/read-along/<story>.json, and list what to look at

I believe's lines are listed here (lines); every other story's come from the page's own data (docs/qa/read-lines.mjs,
Node). The Breaking's three verses were read as one: each is cut out of that recording, at the pauses between them.

READ_ALONG_WORK names the scratch folder (default /tmp/read-along). Auth: the environment's network secret for
api.openai.com, or OPENAI_API_KEY. Needs ffmpeg and curl. The site only reads the numbers: nothing is timed on it.

A word's moment: the transcript gives each word a start, sound to about 0.05 s inside a phrase and wrong by up to 0.7 s
round a pause. So the pauses are measured in the recording itself, each is given to the gap between two words it fits
best (by the transcript, the punctuation and the letters said between pauses), and the word after a pause starts where
the voice does. Two transcripts are made, the second of the recording moved by a third of a second, since the errors
change with where a word falls; where they differ, the one nearer the letters' own pace is taken.
"""
import concurrent.futures as cf
import difflib
import hashlib
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STORIES = 'film awakening prologue beginning create listen explore design believe breaking life becoming'.split()
STORY = next((a for a in sys.argv[1:] if a in STORIES), 'believe')
WORK = os.path.join(os.environ.get('READ_ALONG_WORK', '/tmp/read-along'), '' if STORY == 'believe' else STORY)
OUT = os.path.join(ROOT, 'public', 'read')
JSON = os.path.join(ROOT, 'src', 'content', 'read-along', STORY + '.json')
NARRATION = json.load(open(os.path.join(ROOT, 'src', 'content', 'narration.json')))
CHAPTER = json.load(open(os.path.join(ROOT, 'src', 'content', 'chapter-04.json')))
PAD = 0.37
# where a recording of several is cut (seconds), when its longest pauses are not the ones between them
CUTS = {'breaking': [11.21, 21.17]}


def key(text):
    """narrationKey (src/content/narration.ts)."""
    h = 0x811C9DC5
    for ch in re.sub(r'\s+', '', text).lower():
        h = ((h ^ ord(ch)) * 0x01000193) & 0xFFFFFFFF
    s = ''
    while h:
        h, r = divmod(h, 36)
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
    return s.rjust(7, '0')


def narrated(text):
    """The key its recording is listed under: as he wrote it, or as it is shown (typeset.ts), as narrationOf finds it."""
    k = key(text)
    return k if k in NARRATION['lines'] else key(re.sub(r"(\w)'(?=\w)", r'\1’', text))


def lines():
    """Every line in order: id, its words as shown, what is said (None: the narrator has it), its file's key (and,
    for a part of that file, which part of how many)."""
    if STORY != 'believe':
        listed = json.loads(run('node', os.path.join(ROOT, 'docs', 'qa', 'read-lines.mjs'), STORY))
        return [(l['id'], l['shown'], l['say'], narrated(l['text']) if l['say'] is None else '', *([l['cut'], l['of']] if 'cut' in l else [])) for l in listed]
    out = [('title', '', 'I believe.'), ('sub', CHAPTER['subtitle'], CHAPTER['subtitle']), ('intro', CHAPTER['intro'], CHAPTER['intro'])]
    for k, s in enumerate(CHAPTER['sections']):
        out.append((f't{k}', s['title'], s['title'] + '.'))
        if s['heading']:
            out.append((f'h{k}', s['heading'], s['heading']))
        for p, ps in enumerate(s['passages']):
            paras = [s['paragraphs'][i] for i in ps]
            shown = ' '.join(re.sub(r'^—\s*', '', t) for t in paras)
            out.append((f'p{k}.{p}', shown, None, key('\n'.join(paras))))
    return out


def run(*a):
    return subprocess.run(a, capture_output=True, text=True, check=True).stdout


def digest(text):
    return hashlib.sha1(('fable' + text).encode()).hexdigest()[:8]


def src_of(line):
    if len(line) > 4:
        return f'read/{STORY}-{line[0]}-{digest(line[1])}.mp3'
    if line[2] is None:
        return NARRATION['lines'][line[3]]['src']
    return f'read/{STORY}-{line[0]}-{digest(line[2])}.mp3'


def auth():
    k = os.environ.get('OPENAI_API_KEY')
    return ['-H', f'Authorization: Bearer {k}'] if k else []


def speak(line, instructions):
    dest = os.path.join(ROOT, 'public', src_of(line))
    wav = os.path.join(WORK, line[0] + '.wav')
    body = json.dumps(dict(model='gpt-4o-mini-tts', voice='fable', input=line[2], instructions=instructions, response_format='wav'))
    run('curl', '-sS', '--fail', '--max-time', '90', '--retry', '4', '-H', 'Content-Type: application/json', *auth(), '-d', body, '-o', wav,
        'https://api.openai.com/v1/audio/speech')
    trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
    run('ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', trim + ',loudnorm=I=-16:TP=-1.5:LRA=11', '-ac', '1', '-ar', '44100', '-b:a', '64k',
        '-map_metadata', '-1', dest)
    return line[0]


def cut(line):
    """Its part of a recording of several, from the longest pauses in it (never inside the words)."""
    src = os.path.join(ROOT, 'public', NARRATION['lines'][line[3]]['src'])
    dur = float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src))
    inner = [(a, b) for a, b in pauses(src, dur) if a > 0.03 and b < dur - 0.03]
    print(line[0], 'pauses', [(round(a, 2), round(b - a, 2)) for a, b in inner])
    at = CUTS.get(STORY) or [(a + b) / 2 for a, b in sorted(sorted(inner, key=lambda x: x[0] - x[1])[: line[5] - 1])]
    edge = [0, *at, dur]
    run('ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ss', str(edge[line[4]]), '-to', str(edge[line[4] + 1]), '-ac', '1', '-ar', '44100', '-b:a', '64k',
        '-map_metadata', '-1', os.path.join(ROOT, 'public', src_of(line)))
    return line[0]


def transcribe(line, n):
    dest = os.path.join(WORK, f'{line[0]}.{n}.json')
    src = os.path.join(ROOT, 'public', src_of(line))
    if os.path.exists(dest) and os.path.getmtime(dest) > os.path.getmtime(src):
        return
    if n == 2:
        moved = os.path.join(WORK, line[0] + '.moved.wav')
        run('ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', f'adelay={round(PAD * 1000)}:all=1', '-ar', '16000', moved)
        src = moved
    # no prompt: given the line as a prompt, the transcriber took its first words as already said and dropped them
    run('curl', '-sS', '--fail', '--max-time', '90', '--retry', '4', *auth(), 'https://api.openai.com/v1/audio/transcriptions', '-F', f'file=@{src}',
        '-F', 'model=whisper-1', '-F', 'language=en', '-F', 'response_format=verbose_json', '-F', 'timestamp_granularities[]=word', '-o', dest)


letters = lambda w: ''.join(c for c in w.lower() if c.isalnum())


def heard(line, n, words):
    """The transcript's start of each word (None where it has none)."""
    W = json.load(open(os.path.join(WORK, f'{line[0]}.{n}.json'))).get('words', [])
    mine, theirs = [letters(w) for w in words], [letters(w['word']) for w in W]
    out, off = [None] * len(words), PAD if n == 2 else 0
    for tag, a0, a1, b0, b1 in difflib.SequenceMatcher(a=mine, b=theirs, autojunk=False).get_opcodes():
        if tag == 'equal':
            for i in range(a1 - a0):
                out[a0 + i] = W[b0 + i]['start'] - off
        elif tag == 'replace':
            out[a0] = W[b0]['start'] - off
    miss = [w for w, m in zip(words, mine) if m and m not in theirs]
    return out, miss, len(theirs)


def pauses(path, dur):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'silencedetect=noise=-36dB:d=0.1', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    a = [float(x) for x in re.findall(r'silence_start: (-?[0-9.]+)', err)]
    b = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', err)] + [dur]
    out = []
    for x, y in zip(a, b):
        # a click or a breath of under a tenth of a second between two pauses is part of one pause
        if out and x - out[-1][1] < 0.1:
            out[-1] = (out[-1][0], y)
        else:
            out.append((max(0, x), y))
    return out


def time_line(line):
    path = os.path.join(ROOT, 'public', src_of(line))
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', '44100', '-'], capture_output=True, check=True).stdout
    dur = len(pcm) / 2 / 44100
    words = line[1].split()
    if not words:
        return dict(src=src_of(line), dur=round(dur, 2), w=[]), []
    gaps = pauses(path, dur)
    begin, end = 0.0, dur
    if gaps and gaps[0][0] < 0.03:
        begin = gaps.pop(0)[1]
    if gaps and gaps[-1][1] > dur - 0.03:
        end = gaps.pop()[0]
    # a word's share of the speech; a figure is said as a word ("13:8", thirteen eight)
    size = [max(1.0, len(re.sub(r'[0-9]', 'four', letters(w))) ** 0.8) if letters(w) else 0 for w in words]
    n = len(words)
    cum = [0]
    for s in size:
        cum.append(cum[-1] + s)
    talk = end - begin - sum(b - a for a, b in gaps)
    rate = talk / cum[-1]
    h1, miss1, c1 = heard(line, 1, words)
    h2, miss2, c2 = heard(line, 2, words)
    # by the letters alone, with the pauses put back
    def paced(c):
        t = begin + c * rate
        for a, b in gaps:
            if t >= a - 0.02:
                t += b - a
        return t
    prior = []
    for i in range(n):
        got = [x for x in (h1[i], h2[i]) if x is not None]
        prior.append((sum(got) / len(got) if len(got) < 2 or abs(got[0] - got[1]) < 0.12 else min(got, key=lambda x: abs(x - paced(cum[i])))) if got else None)
    # each pause to the gap between two words it fits best
    m = len(gaps)
    INF = 1e9
    best = [[INF] * (n + 1) for _ in range(m + 1)]
    back = [[None] * (n + 1) for _ in range(m + 1)]
    best[0][0] = 0
    def seg_cost(i, j, a, b):  # words i..j said from a to b
        run_on = sum(1 for w in words[i:j - 1] if re.search(r'[.!?][”"’]?$', w))  # a sentence ended with no pause after it
        return 0.55 * abs((cum[j] - cum[i]) * rate - (b - a)) + 0.3 * run_on
    # state: (pauses done, words said before the last pause used); the last pause used gives the chunk's start
    start_of = [[begin] * (n + 1) for _ in range(m + 1)]
    for g in range(m):
        a, b = gaps[g]
        for i in range(n + 1):
            c = best[g][i]
            if c >= INF:
                continue
            # not between words (a stop inside one): costs its length
            s = c + (b - a) * 1.5
            if s < best[g + 1][i]:
                best[g + 1][i], back[g + 1][i], start_of[g + 1][i] = s, (g, i, False), start_of[g][i]
            for j in range(i + 1, n):
                w = prior[j]
                fit = 0 if w is None else (0.35 * abs(b - w) if a - 0.05 <= w <= b + 0.05 else min(abs(b - w), abs(a - w)))
                if not size[j]:
                    fit += 0.5
                stop = 0.0 if re.search(r'[.,;:!?—][”"’]?$', words[j - 1]) else 0.32
                s = c + fit + stop + seg_cost(i, j, start_of[g][i], a)
                if s < best[g + 1][j]:
                    best[g + 1][j], back[g + 1][j], start_of[g + 1][j] = s, (g, i, True), b
    fin = min(range(n), key=lambda i: best[m][i] + seg_cost(i, n, start_of[m][i], end))
    cuts, g, i = [], m, fin
    while g:
        pg, pi, used = back[g][i]
        if used:
            cuts.append((i, gaps[g - 1]))
        g, i = pg, pi
    cuts.reverse()
    out = [[0, 0] for _ in words]
    edges = [(0, begin)] + [(j, b) for j, (_, b) in cuts]
    stops = [a for _, (a, _) in cuts] + [end]
    look = []
    for (i0, a), b, i1 in zip(edges, stops, [e[0] for e in edges[1:]] + [n]):
        tot = cum[i1] - cum[i0] or 1
        prev = a
        for i in range(i0, i1):
            by = a + (b - a) * (cum[i] - cum[i0]) / tot
            t = a if i == i0 else by
            if i > i0 and prior[i] is not None and a - 0.05 < prior[i] < b and abs(prior[i] - by) < 0.42:
                t = prior[i]
            left = sum(1 for x in size[i:i1] if x)
            t = min(max(t, prev + (0.07 if i > i0 and size[i - 1] else 0)), b - 0.07 * left)
            out[i][0] = prev = max(a, t)
            if i > i0:
                out[i - 1][1] = out[i][0]
        out[i1 - 1][1] = b
    for i in range(n):
        d = out[i][1] - out[i][0]
        if size[i] and (d < 0.07 or d > 0.28 + 0.115 * len(letters(words[i]))):
            look.append(f'{words[i]}@{out[i][0]:.2f}+{d:.2f}')
    apart = [abs(x - y) for x, y in zip(h1, h2) if x is not None and y is not None]
    note = []
    if set(miss1) & set(miss2):
        note.append('not heard: ' + ' '.join(sorted(set(miss1) & set(miss2))))
    if look:
        note.append('length: ' + ' '.join(look))
    flat = [round(x * 100) for w in out for x in w]
    return dict(src=src_of(line), dur=round(dur, 2), w=flat), note, max(apart or [0])


def main():
    args = sys.argv[1:]
    os.makedirs(WORK, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    L = lines()
    if '--voice' in args or '--again' in args:
        code = open(os.path.join(ROOT, 'docs', 'qa', 'narrate.mjs'), encoding='utf8').read()
        said = ''.join(re.findall(r"'([^'\n]*)'", re.search(r'const INSTRUCTIONS =\n(.*?)\n\n', code, re.S)[1]))
        again = args[args.index('--again') + 1:] if '--again' in args else []
        todo = [l for l in L if l[2] and (l[0] in again if again else not os.path.exists(os.path.join(ROOT, 'public', src_of(l))))]
        with cf.ThreadPoolExecutor(6) as ex:
            print('made', *ex.map(lambda l: speak(l, said), todo))
        for l in L:
            if len(l) > 4 and not os.path.exists(os.path.join(ROOT, 'public', src_of(l))):
                print('cut', cut(l))
        return
    if '--fetch' in args:
        with cf.ThreadPoolExecutor(10) as ex:
            list(ex.map(lambda x: transcribe(*x), [(l, n) for l in L for n in (1, 2)]))
        print('transcribed', len(L))
        return
    data, total = {}, 0
    for l in L:
        r = time_line(l)
        data[l[0]] = r[0]
        total += r[0]['dur']
        if r[1]:
            print(l[0].ljust(6), '; '.join(r[1]))
    with open(JSON, 'w') as f:
        f.write('{\n' + ',\n'.join(f'{json.dumps(i)}: {json.dumps(d, separators=(",", ":"))}' for i, d in data.items()) + '\n}\n')
    print(len(data), 'lines', round(total), 's;', sum(len(d['w']) // 2 for d in data.values()), 'words')


if __name__ == '__main__':
    main()
