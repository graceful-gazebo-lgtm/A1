"""Makes the character voice clips for the Jedi, Greek and chariot games (offline neural voices, no account, no upload).

  pip install kokoro-onnx soundfile          (and ffmpeg)
  model files: kokoro-v1.0.onnx + voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx releases (model-files-v1.0)
  python3 tools/voice/make.py MODEL VOICES [jedi|greece|rome ...] [--shard 0/4] [--index-only]

Run it again after changing any dialogue: existing clips are kept, new lines are made, clips no line uses are listed
and removed when the index is written. Clip names are a hash of "speaker|words" and must match voice.js.
"""
import json, os, re, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))

# speaker: (voice, speed, accent, extra ffmpeg filters). pitch(x, keep) raises or lowers a voice.
# Cerberus only says WOOF, which no voice does well, so he stays silent.
def pitch(x, tempo=None): return f'asetrate=24000*{x},aresample=24000,atempo={tempo or round(1 / x, 3)},'
HALL = 'aecho=0.8:0.55:90|170:0.22|0.12,'
CAST = {
    'jedi': {
        'avi': ('am_puck', 0.96, 'en-us', pitch(1.16, 0.88)), 'light avi': ('am_puck', 0.96, 'en-us', pitch(1.16, 0.88)),
        'dark avi': ('am_puck', 0.98, 'en-us', pitch(1.10, 0.92)),
        'oren': ('bm_george', 0.92, 'en-gb', ''), 'sera': ('af_bella', 1.08, 'en-us', ''),
        'kael': ('am_liam', 1.05, 'en-us', pitch(1.06)), 'morvane': ('bm_daniel', 0.98, 'en-gb', pitch(0.92)),
        'hex': ('am_michael', 1.05, 'en-us', pitch(1.12, 0.92) + 'aecho=0.8:0.6:12:0.45,'),
        'tolla': ('bf_alice', 0.84, 'en-gb', pitch(0.95)), 'gub': ('am_santa', 1.05, 'en-us', ''),
        'nima': ('af_heart', 1.12, 'en-us', ''), 'brixx': ('am_fenrir', 1.05, 'en-us', ''),
        'guardian': ('am_onyx', 0.88, 'en-us', pitch(0.86, 1.1) + 'aecho=0.8:0.5:70:0.18,'),
    },
    'greece': {
        'glaukos': ('bm_daniel', 1.05, 'en-gb', ''), 'sphinx': ('bf_isabella', 0.88, 'en-gb', ''),
        'apollo': ('am_michael', 1.0, 'en-us', ''), 'pegasus': ('am_eric', 1.1, 'en-us', pitch(1.05)),
        'circe': ('bf_lily', 0.95, 'en-gb', ''), 'polyphemus': ('am_onyx', 0.95, 'en-us', pitch(0.84, 1.12)),
        'medusa': ('af_nicole', 0.98, 'en-us', ''), 'athena': ('bf_emma', 0.96, 'en-gb', ''),
        'hydra': ('am_adam', 1.1, 'en-us', pitch(1.1) + 'aecho=0.8:0.7:45|80:0.35|0.25,'), 'ariadne': ('af_sarah', 1.0, 'en-us', ''),
        'minotaur': ('am_fenrir', 0.92, 'en-us', pitch(0.84, 1.1)), 'scylla': ('bf_alice', 1.05, 'en-gb', pitch(1.14) + 'aecho=0.8:0.6:35:0.3,'),
        'hermes': ('am_liam', 1.12, 'en-us', ''), 'odysseus': ('bm_lewis', 0.92, 'en-gb', ''),
    },
    'rome': {
        'lucius': ('bm_lewis', 0.92, 'en-gb', ''), 'brutus': ('am_fenrir', 0.98, 'en-us', ''),
        'tiberius': ('am_eric', 1.06, 'en-us', ''), 'emperor': ('bm_george', 0.88, 'en-gb', HALL),
        'diocles': ('bm_daniel', 0.86, 'en-gb', HALL), 'crumbus': ('am_puck', 1.05, 'en-us', ''),
        'grumpia': ('bf_alice', 0.98, 'en-gb', pitch(0.9)), 'fabius': ('am_liam', 1.12, 'en-us', ''),
        'pompilia': ('bf_isabella', 1.05, 'en-gb', ''), 'septimus': ('am_adam', 0.82, 'en-us', ''), 'gaius': ('am_puck', 0.98, 'en-us', pitch(1.1)),
    },
}
# How to say it, when the spelling would trip the voice up.
SAY = [
    (r'\bAvi\b', 'Ahvee'), (r'\bAVI\b', 'Ahvee'), (r'\bBzzt\b', 'Buzz'), (r'\bZzz\b', 'Mmm'), (r'\bHmph\b', 'Humph'), (r'\bNOOOO\b', 'No! No'), (r'\?!', '?'),
    (r'\bMOO+-R+\b', 'Moo! Raar'), (r'\bNe+igh\b', 'Neigh'), (r'\bthaaat\b', 'that'), (r'\b[Ss]s+(?=[a-z])', 's'), (r'(?<=[a-z])sss\b', 's'),
    (r'\bOo+h\b', 'Ooh'), (r'\bScylla\b', 'Silla'), (r'\bPolyphemus\b', 'Polly-feemus'), (r'\bDiocles\b', 'Dye-oh-kleez'), (r'\bAriadne\b', 'Arry-ad-nee'),
    (r'\bOberix\b', 'Ohber-ricks'), (r'\bDunemarket\b', 'Dune Market'), (r'\bequi\b', 'ek-wee'), (r'\bmetae\b', 'mee-tie'), 
    # names he typed himself are on the screen but cannot be in a recording
    (r'\{A\} and \{B\} trust', 'Your horses trust'), (r'because \{B\} only bites', 'because they only bite'), (r'people she doesn', "people they don"),
    (r'\{A\} and \{B\}', 'your horses'), (r'pet \{A\}', 'pet one'), (r'The \{F\}', 'Your team'), (r'\{BF\}|\{F\}', 'team'),
]

def norm(t):
    t = re.sub(r'\[\[([^|\]]+)(\|[^\]]*)?\]\]', r'\1', t); t = re.sub(r'\[([^\]]+)\]', r'\1', t)
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]*>', '', t)).strip()

def key(who, text):
    h = 5381
    for ch in who + '|' + norm(text): h = ((h * 33) ^ ord(ch)) & 0xffffffff
    return format(h, '08x')

def spoken(text):
    """The words to say: no (stage directions), plain quotes, capitals only as emphasis. Empty means nothing to say."""
    t = re.sub(r'\([^)]*\)', ' ', norm(text)).replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"').replace('…', '... ')
    for a, b in SAY: t = re.sub(a, b, t)
    t = re.sub(r"\b(?:[A-Z]{2,}(?:'[A-Z]+)?|[A-Z]'[A-Z]+)\b", lambda m: m.group(0).lower(), t)
    t = re.sub(r'(^|[.!?]\s+)([a-z])', lambda m: m.group(1) + m.group(2).upper(), t)
    t = re.sub(r'\s+', ' ', t).strip()
    return t if re.search(r'[A-Za-z]', t) else ''

def lines(game):
    items = json.loads(subprocess.run(['node', f'{ROOT}/tools/voice/extract.mjs', game], check=True, capture_output=True, text=True).stdout)
    out = {}
    for it in items:
        if it['who'] in CAST[game] and spoken(it['text']): out[key(it['who'], it['text'])] = (it['who'], spoken(it['text']))
    return out

def main():
    args = sys.argv[1:]
    n, of = (int(x) for x in args[args.index('--shard') + 1].split('/')) if '--shard' in args else (0, 1)
    games = [g for g in args if g in CAST] or list(CAST)
    if '--index-only' in args:
        for g in games:
            d = f'{ROOT}/games/{g}/assets/voice'; want = lines(g); have = {f[:-4] for f in os.listdir(d) if f.endswith('.mp3')}
            for k in have - want.keys(): print('unused, removed:', g, k); os.remove(f'{d}/{k}.mp3')
            json.dump(sorted(have & want.keys()), open(f'{d}/index.json', 'w'))
            print(g, len(have & want.keys()), 'clips,', len(want.keys() - have), 'lines still without one')
        return
    import onnxruntime as ort, soundfile as sf
    from kokoro_onnx import Kokoro
    o = ort.SessionOptions(); o.intra_op_num_threads = 1 if of > 1 else 0
    k = Kokoro.from_session(ort.InferenceSession(args[0], o, providers=['CPUExecutionProvider']), args[1])
    todo = [(g, ky, w, t) for g in games for ky, (w, t) in lines(g).items() if not os.path.exists(f'{ROOT}/games/{g}/assets/voice/{ky}.mp3')]
    with tempfile.TemporaryDirectory() as tmp:
        for g, ky, who, text in sorted(todo, key=lambda x: x[1])[n::of]:
            d = f'{ROOT}/games/{g}/assets/voice'; os.makedirs(d, exist_ok=True)
            voice, speed, lang, fx = CAST[g][who]
            s, sr = k.create(text, voice=voice, speed=speed, lang=lang)
            sf.write(f'{tmp}/a.wav', s, sr)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{tmp}/a.wav', '-af', fx + 'loudnorm=I=-16:TP=-1.5', '-ac', '1', '-ar', '24000', '-b:a', '40k', f'{tmp}/a.mp3'], check=True)
            subprocess.run(['mv', f'{tmp}/a.mp3', f'{d}/{ky}.mp3'], check=True)
            print(g, ky, who, round(len(s) / sr, 1), text, flush=True)

main()
