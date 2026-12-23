"""Listens for when each word of every recording is said, for src/lib/wordTimes.json.

    node tools/captions/words.mjs > words.json
    python tools/captions/times.py words.json src/lib/wordTimes.json     (needs ffmpeg and faster-whisper)

Prints any recording that doesn't sound like its words, so somebody can check it.
"""
import difflib, json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np


def samples(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def listen(paths):
    from faster_whisper import WhisperModel
    model = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=1, num_workers=4)

    def one(path):
        found, _ = model.transcribe(samples(path), word_timestamps=True, beam_size=3, condition_on_previous_text=False)
        return [[w.word.strip(), round(float(w.start), 2)] for s in found for w in s.words]
    with ThreadPoolExecutor(4) as pool:
        return list(pool.map(one, paths))


plain = lambda w: re.sub(r'[^\w]', '', w.lower())


def onset(x):
    """When the first sound is, in seconds."""
    n = 320
    loud = np.sqrt([np.mean(x[i:i + n] ** 2) for i in range(0, len(x) - n, n)])
    return float(np.argmax(loud > loud.max() * .08)) * n / 16000


def line_up(words, heard, first, length):
    """The heard times on the written words. Words that were misheard are shared out between
    the ones on either side of them."""
    a, b = [plain(w) for w in words], [plain(w) for w, *_ in heard]
    at = [None] * len(a)
    for i, j, n in difflib.SequenceMatcher(None, a, b, False).get_matching_blocks():
        for k in range(n):
            at[i + k] = heard[j + k][1]
    good = sum(t is not None for t in at)
    at[0] = first
    known = [i for i, t in enumerate(at) if t is not None] + [len(at)]
    for i, j in zip(known, known[1:]):
        end = at[j] if j < len(at) else max(at[i] + .3, length - .3)
        room = [len(a[k]) + 1.5 for k in range(i, j)]
        for k in range(i + 1, j):
            at[k] = at[i] + (end - at[i]) * sum(room[:k - i]) / sum(room)
    for i in range(1, len(at)):
        at[i] = max(at[i], at[i - 1])
    return [round(t, 2) for t in at], good / len(a)


if __name__ == '__main__':
    words = json.load(open(sys.argv[1]))
    keys = sorted(words)
    paths = [f'public/voice/{k}.mp3' for k in keys]
    heard = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else None
    heard = [heard[k + '.mp3'] for k in keys] if heard else listen(paths)
    out = {}
    for k, path, h in zip(keys, paths, heard):
        x = samples(path)
        ws = words[k].split()
        times, good = line_up(ws, h, onset(x), len(x) / 16000)
        out[k] = [words[k], times]
        if good < .6:
            print(f'{good:.0%}  {k}: "{words[k]}" sounds like "{" ".join(w for w, *_ in h)}"')
    with open(sys.argv[2], 'w') as f:
        f.write('{\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v, ensure_ascii=False, separators=(",", ":"))}' for k, v in out.items()) + '\n}\n')
