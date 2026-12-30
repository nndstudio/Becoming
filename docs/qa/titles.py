"""What the exhibition's titles, headings and exhibits say (src/content/titles.json), so that every one is read aloud
there as in the editorial edition (the artist, 2026-12-30: "every title, paragraph and section should play through
automatically … No exceptions"). They are the edition's own recordings (src/content/read-along/), and a few words that
only the exhibition shows (HERE), made by the same narrator.

    python3 -I docs/qa/titles.py --voice   make the lines of HERE that have no recording yet (public/read/)
    python3 -I docs/qa/titles.py           write src/content/titles.json

Run it again after docs/qa/read-along.py has made a line anew. Each entry: [src, seconds, the moment each word begins
(only where the page answers them: a list of names, the three languages)].
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STORIES = 'awakening prologue beginning create listen explore design believe breaking life becoming'.split()
# story, line, what is said: the words the page shows, his or the skills as he named them
HERE = [
    ('create', 'second', 'Colorful Nirvana.'),
    ('design', 'pirates', 'Pirates of the Caribbean: On Stranger Tides. Web design. UX design.'),
    ('design', 'skills.0', 'Code. React.js. Angular. Backbone.js. GSAP. Typekit. CSS. SCSS.'),
    ('design', 'skills.1', 'Platforms. PHP. WordPress. Drupal. Shopify.'),
    ('design', 'skills.2', 'Motion and 3D. After Effects. Cinema 4D.'),
]
WORDS = {'design': re.compile(r'\.n$|^h0$')}


def file(story, line, say):
    return f"read/{story}-{line}-{hashlib.sha1(('fable' + say).encode()).hexdigest()[:8]}.mp3"


def seconds(path):
    return round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], check=True, capture_output=True, text=True).stdout), 2)


def make(story, line, say):
    dest = os.path.join(ROOT, 'public', file(story, line, say))
    if os.path.exists(dest):
        return
    how = ''.join(re.findall(r"'([^'\n]+)'", re.search(r'const INSTRUCTIONS =(.*?)\n\n', open(os.path.join(ROOT, 'docs/qa/narrate.mjs')).read(), re.S).group(1)))
    k = os.environ.get('OPENAI_API_KEY')
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'a.wav')
        body = json.dumps(dict(model='gpt-4o-mini-tts', voice='fable', input=say, instructions=how, response_format='wav'))
        subprocess.run(['curl', '-sS', '--fail', '--max-time', '90', '--retry', '4', '-H', 'Content-Type: application/json', *(['-H', f'Authorization: Bearer {k}'] if k else []),
                        '-d', body, '-o', wav, 'https://api.openai.com/v1/audio/speech'], check=True)
        # (a faint tail once kept a second and a half of nothing after the last word)
        trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-36dB:start_silence=0.08,areverse'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', trim + ',loudnorm=I=-16:TP=-1.5:LRA=11', '-ac', '1', '-ar', '44100', '-b:a', '64k', '-map_metadata', '-1', dest], check=True)
    print('made', line, seconds(dest), 's')


def main():
    if '--voice' in sys.argv:
        for x in HERE:
            make(*x)
    out = {}
    for s in STORIES:
        lines = json.load(open(os.path.join(ROOT, 'src/content/read-along', s + '.json')))
        out[s] = {}
        for k, v in lines.items():
            # the passages are the exhibition's own already (narration.json); its three verses are read as one there
            if not v['src'].startswith('read/') or (s == 'breaking' and k.startswith('p')):
                continue
            words = s in WORDS and WORDS[s].search(k)
            out[s][k] = [v['src'], v['dur'], v['w'][::2]] if words else [v['src'], v['dur']]
    for s, k, say in HERE:
        out[s][k] = [file(s, k, say), seconds(os.path.join(ROOT, 'public', file(s, k, say)))]
    text = '{\n' + ',\n'.join(f'"{s}": {{\n' + ',\n'.join(f'  "{k}": {json.dumps(v, separators=(",", ":"))}' for k, v in d.items()) + '\n}' for s, d in out.items()) + '\n}\n'
    open(os.path.join(ROOT, 'src/content/titles.json'), 'w').write(text)
    print(sum(len(d) for d in out.values()), 'lines,', len(text), 'bytes')


main()
