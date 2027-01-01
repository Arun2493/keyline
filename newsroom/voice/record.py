"""
Reads the stories aloud, so nobody has to listen to the voice of a phone.

Runs right after the newsroom. It opens site/edition.json, records every story that has no recording yet, and puts the sound next
to the edition. Every story is read by four voices, because the reader can choose one, or let them take turns. A recording is kept
for as long as its story does not change. What the radio says between the stories is recorded here as well. The voices are from Kokoro, which is free (Apache 2.0) and runs on this computer: it costs
nothing, needs no key, and no text leaves it.

If this fails, the edition still goes out. Phones then read with their own voice.

python newsroom/voice/record.py [--site site] [--cache newsroom/.cache/voice] [--model ~/keyline-voice] [--minutes 15]
"""
import argparse
import hashlib
import json
import os
import re
import sys
import time
import unicodedata
from concurrent.futures import FIRST_COMPLETED, ProcessPoolExecutor, wait
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

# The names that the app knows (src/lib/voices.ts, in the same order), and what Kokoro calls them. af_ and am_ are American, bf_ and bm_ are British.
VOICES = {'heart': 'af_heart', 'michael': 'am_michael', 'emma': 'bf_emma', 'george': 'bm_george'}
# Goes up when the sound changes, so everything is recorded again. The second one is for the lines of the radio.
VERSION = 1
RADIO = 1
RATE = 24000

MONTHS = {'Jan': 'January', 'Feb': 'February', 'Mar': 'March', 'Apr': 'April', 'Jun': 'June', 'Jul': 'July', 'Aug': 'August', 'Sep': 'September', 'Sept': 'September', 'Oct': 'October', 'Nov': 'November', 'Dec': 'December'}
TITLES = {'Gen': 'General', 'Sen': 'Senator', 'Rep': 'Representative', 'Gov': 'Governor', 'Lt': 'Lieutenant', 'Col': 'Colonel', 'Sgt': 'Sergeant', 'Prof': 'Professor', 'Rev': 'Reverend', 'PM': 'Prime Minister'}
MANY = {'k': 'thousand', 'm': 'million', 'mn': 'million', 'bn': 'billion', 'b': 'billion', 'tn': 'trillion', 'trn': 'trillion'}
MONEY = {'$': 'dollars', '€': 'euros', '£': 'pounds', '¥': 'yen', '₹': 'rupees', '₩': 'won', '₦': 'naira', '₽': 'roubles', '₺': 'lira', '₴': 'hryvnias'}
WHOSE = {'US': 'U.S. ', 'A': 'Australian ', 'AU': 'Australian ', 'C': 'Canadian ', 'CA': 'Canadian ', 'NZ': 'New Zealand ', 'HK': 'Hong Kong ', 'S': 'Singapore '}
UNITS = [
    (r'(?:km/h|kmh|kph)', 'kilometers an hour'), (r'mph', 'miles an hour'), (r'km', 'kilometers'), (r'kg', 'kilograms'), (r'cm', 'centimeters'), (r'mm', 'millimeters'),
    (r'kWh', 'kilowatt hours'), (r'GW', 'gigawatts'), (r'MW', 'megawatts'), (r'°\s?C', 'degrees Celsius'), (r'°\s?F', 'degrees Fahrenheit'), (r'%', 'percent'),
]
# Capital letters that are said as a word. Other long ones, such as LIVE and WATCH, are only shouting.
SAID = set('NATO NASA UNESCO UNICEF OPEC ASEAN BRICS AUKUS FIFA UEFA OSCE UNHCR UNRWA ECOWAS SAARC MERCOSUR INTERPOL COVID FEMA NAFTA USMCA'.split())
LETTERS = str.maketrans({'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'ø': 'o', 'Ø': 'O', 'ß': 'ss', 'æ': 'ae', 'Æ': 'Ae', 'œ': 'oe', 'ı': 'i', 'ð': 'd', 'þ': 'th', '“': '"', '”': '"', '„': '"', '«': '"', '»': '"', '‘': "'", '’': "'", '\u00a0': ' ', '\u202f': ' ', '\u200b': ''})


# After an amount, these words do not make it "a five million dollar" something.
LOOSE = set('a an the and or but in to for from of on by at per this last next with after as over since than worth each was were is are will has have had while that which more less into during between through when because before so if up down out against under until would could should may might can it he she they we not also annually yearly monthly daily ago only alone'.split())


def money(m: re.Match) -> str:
    whose, sign, number, many = m.group(1) or '', m.group(2), m.group(3), (m.group(4) or '').lower()
    many = MANY.get(many, many)
    name = MONEY[sign]
    after = re.match(r'\s+([a-z]+)', m.string[m.end():])
    # "a 5.7 billion dollar deal", but "5.7 billion dollars in loans".
    if (number in ('1', '1.0') and not many) or (after and after.group(1) not in LOOSE and not after.group(1).endswith('ed')):
        name = {'dollars': 'dollar', 'euros': 'euro', 'pounds': 'pound', 'rupees': 'rupee', 'roubles': 'rouble', 'hryvnias': 'hryvnia'}.get(name, name)
    return f"{number}{' ' + many if many else ''} {WHOSE.get(whose, '')}{name}"


def clean(text: str) -> str:
    """Turns what is good to read into what is good to hear."""
    t = ''.join(c for c in unicodedata.normalize('NFD', (text or '').translate(LETTERS)) if not unicodedata.combining(c))
    t = re.sub(r'https?://\S+|\bwww\.\S+', '', t)
    t = re.sub(r'[*_#`]+', '', t)
    # "HAVANA: ..." and "WASHINGTON, Dec 31 (Reuters) - ..." say where it was written, not what happened.
    t = re.sub(r"^[A-Z][A-Z .'/-]{2,34}(?:,\s*[A-Z][a-z]{2,8}\.?\s*\d{1,2})?\s*(?:\([A-Za-z ]{2,20}\))?\s*(?::|-|–|—)\s*(?=[\"'A-Z0-9])", '', t)
    t = re.sub(r'\s+\|\s+[^|]{2,60}$', '', t)
    # "artificial intelligence (AI)": the short form is for the eye.
    t = re.sub(r'\s*\((?:[A-Z][A-Za-z]?){1,5}s?\)', '', t)
    t = re.sub(r'\s*\(([^()]{2,120})\)', r', \1,', t)
    t = re.sub(r'\b(' + '|'.join(MONTHS) + r')\.?(?=\s+\d)', lambda m: MONTHS[m.group(1)], t)
    t = re.sub(r'\b(' + '|'.join(k for k in TITLES if k != 'PM') + r')\.(?=\s+[A-Z])', lambda m: TITLES[m.group(1)], t)
    t = re.sub(r'\bPM(?=\s+[A-Z][a-z])', TITLES['PM'], t)
    t = re.sub(r'(?<=\d),(?=\d{3}\b)', '', t)
    signs = re.escape(''.join(MONEY))
    t = re.sub(r'(?:\b(US|AU|A|CA|C|NZ|HK|S))?([' + signs + r'])\s?(\d+(?:\.\d+)?)\s?-?(k|mn|m|bn|b|trn|tn|thousand|million|billion|trillion)?\b', money, t)
    t = re.sub(r'([' + signs + r'])', lambda m: f' {MONEY[m.group(1)]} ', t)
    t = re.sub(r'\bRs\.?\s?(\d+(?:\.\d+)?(?:\s(?:lakh|crore|million|billion|lakh crore))*)', r'\1 rupees', t)
    t = re.sub(r'(?<=\d)\s?(mn|bn|trn|tn)\b', lambda m: ' ' + MANY[m.group(1)], t)
    for unit, name in UNITS:
        t = re.sub(r'(?<=\d)\s?' + unit + (r'' if unit == '%' else r'\b'), ' ' + name, t)
    t = re.sub(r'(?<=\d)\s?[–—-]\s?(?=\d)', ' to ', t)
    t = re.sub(r'\bvs?\.?(?=\s+[A-Z])', 'versus', t)
    t = t.replace('&', ' and ').replace('/', ' ')
    t = re.sub(r'\s+[–—-]+\s+|[–—]', ', ', t)
    t = re.sub(r"\b[A-Z]{5,}\b(?!')", lambda m: m.group(0) if m.group(0) in SAID else m.group(0).capitalize(), t)
    # A sentence that was cut off sounds like a mistake. Leave it out when there is another one.
    cut = re.search(r'\s*(?:…|\.\.\.)\s*$', t)
    if cut:
        whole = re.match(r'^(.*[.!?]["\']?)\s+[^.!?]*$', t[:cut.start()], re.S)
        t = whole.group(1) if whole else t[:cut.start()]
    t = re.sub(r'\s*(?:…|\.{3})\s*(?=[a-z])', ', ', t)
    t = re.sub(r'…|\.{3}', '. ', t)
    t = re.sub(r'\s+', ' ', t)
    t = re.sub(r'\s+([,.;:!?])', r'\1', t)
    t = re.sub(r',\s*(?=[,.;:!?])', '', t)
    t = t.strip(' ,;:-')
    return t if not t or re.search(r'[.!?]["\']?$', t) else t + '.'


def spoken(story: dict) -> list[str]:
    """The same words as on the card, in the same order. Between two parts there is a short silence."""
    parts = [clean(story.get('headline', '')), clean(story.get('summary', ''))]
    # Without a writer the reason is a sentence of one of the outlets.
    why = story.get('why') or ((story.get('known') or {}).get('why') or {}).get('text')
    if why:
        parts.append('Why it matters. ' + clean(why))
    if story.get('next'):
        parts.append('What to watch. ' + clean(story['next']))
    return [p for p in parts if p]


# ---- What the radio says between the stories. src/lib/radio.ts has the same names. ----
ORDINALS = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth twenty-first twenty-second twenty-third twenty-fourth twenty-fifth twenty-sixth twenty-seventh twenty-eighth twenty-ninth thirtieth thirty-first'.split()


def radio(today: date, british: bool) -> dict[str, str]:
    """The name of every line, and its words."""
    lines = {
        'morning': 'Good morning. This is Keyline.', 'afternoon': 'Good afternoon. This is Keyline.', 'evening': 'Good evening. This is Keyline.',
        'news': 'Here is the news.',
        'world': 'Around the world.', 'politics': 'In politics.', 'business': 'In business.', 'tech': 'In technology.', 'science': 'In science.', 'health': 'In health.', 'climate': 'On the climate.',
        'sport': 'In sport.' if british else 'In sports.', 'entertainment': 'In entertainment.', 'lifestyle': 'Now to life and style.', 'culture': 'In culture.',
        'good': 'And finally, some good news.',
        'end': 'That is the news for now. Thank you for listening.',
    }
    # Somewhere it is still yesterday, and somewhere it is tomorrow already.
    for n in (-1, 0, 1):
        d = today + timedelta(days=n)
        nth = ORDINALS[d.day - 1]
        lines[d.isoformat()] = f'Here is the news for {d:%A}, the {nth} of {d:%B}.' if british else f'Here is the news for {d:%A}, {d:%B} {nth}.'
    return lines


def notes(tones: list[tuple[float, float]], loud: float, fade: float, seconds: float):
    """A few soft notes, like those of a small bell. Each one has its time and its height."""
    import numpy as np
    out = np.zeros(int(RATE * seconds), dtype=np.float32)
    for at, hertz in tones:
        t = np.arange(len(out) - int(RATE * at)) / RATE
        # The higher parts of a bell are gone first.
        ring = sum(np.sin(2 * np.pi * hertz * k * t) * part * np.exp(-t * k ** 0.6 / fade) for k, part in ((1, 1.0), (2, 0.28), (3, 0.1), (4.2, 0.04)))
        out[int(RATE * at):] += (ring * np.minimum(1, t / 0.008) * loud).astype(np.float32)
    # It ends in silence, and not with a click.
    last = int(RATE * 0.25)
    out[-last:] *= np.linspace(1, 0, last, dtype=np.float32)
    return out


def name_of(parts: list[str]) -> str:
    return hashlib.sha1('\n'.join([str(VERSION), *parts]).encode()).hexdigest()[:16]


# One of these lives in every process, because loading it takes a few seconds.
READER = None


def start(model: str, threads: int) -> None:
    global READER
    import onnxruntime
    from kokoro_onnx import Kokoro
    from misaki import en, espeak
    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = threads
    session = onnxruntime.InferenceSession(str(Path(model) / 'kokoro.onnx'), options, providers=['CPUExecutionProvider'])
    # A dictionary for English words, and rules for names that are not in it. British voices have their own.
    READER = (Kokoro.from_session(session, str(Path(model) / 'voices.bin')), {b: en.G2P(trf=False, british=b, fallback=espeak.EspeakFallback(british=b)) for b in (False, True)})


def pieces(sounds: str, most: int = 440) -> list[str]:
    """The voice takes about 500 signs at once. Longer texts are cut between sentences."""
    out: list[str] = []
    for s in re.findall(r'[^.!?]+[.!?]*["”]?\s*', sounds) or [sounds]:
        if out and len(out[-1]) + len(s) <= most:
            out[-1] += s
        else:
            out.append(s)
    return [p.strip() for p in out if p.strip()]


def record(parts: list[str], who: str, to: str, line: str = '') -> float:
    """Records one story, or one line of the radio, with one voice and returns how many seconds it lasts."""
    import numpy as np
    voice = VOICES[who]
    kokoro, sounds_of = READER[0], READER[1][voice[0] == 'b']
    quiet = lambda seconds: np.zeros(int(RATE * seconds), dtype=np.float32)
    track = [quiet(0.12)]
    for i, part in enumerate(parts):
        if i:
            track.append(quiet(0.5 if i == 1 else 0.42))
        for n, piece in enumerate(pieces(sounds_of(part)[0])):
            if n:
                track.append(quiet(0.24))
            track.append(np.asarray(kokoro.create(piece, voice=voice, speed=1.0, is_phonemes=True)[0], dtype=np.float32).reshape(-1))
    track.append(quiet(0.2))
    sound = np.concatenate(track)
    # Every story is equally loud.
    loud = np.sqrt(np.mean(np.square(sound[np.abs(sound) > 0.01]))) if np.any(np.abs(sound) > 0.01) else 1.0
    sound = sound * min(0.12 / loud, 0.92 / max(1e-6, float(np.max(np.abs(sound)))))
    if line in ('morning', 'afternoon', 'evening'):
        # The voice begins while the last note still rings.
        bell, sound = notes([(0.1, 392.0), (0.3, 523.25), (0.5, 659.25)], 0.085, 0.55, 2.6), np.concatenate([quiet(1.25), sound])
        sound[:len(bell)] += bell[:len(sound)]
    elif line == 'end':
        bell = notes([(0, 659.25), (0.22, 523.25), (0.44, 392.0)], 0.085, 0.6, 2.8)
        sound = np.concatenate([sound, bell])
    save(sound, to)
    return round(len(sound) / RATE, 1)


def save(sound, to: str) -> None:
    import soundfile
    soundfile.write(to + '.part', sound, RATE, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='CONSTANT', compression_level=0.66)
    os.replace(to + '.part', to)


def main() -> int:
    a = argparse.ArgumentParser()
    a.add_argument('--site', default='site')
    a.add_argument('--cache', default='newsroom/.cache/voice')
    a.add_argument('--model', default=str(Path.home() / 'keyline-voice'))
    a.add_argument('--minutes', type=float, default=15)
    a = a.parse_args()
    began = time.time()
    site, cache = Path(a.site), Path(a.cache)
    edition = json.loads((site / 'edition.json').read_text('utf-8'))
    base = json.loads(Path('settings.json').read_text('utf-8'))['site'].rstrip('/')
    cache.mkdir(parents=True, exist_ok=True)
    known_at = cache / 'seconds.json'
    known: dict[str, float] = json.loads(known_at.read_text('utf-8')) if known_at.exists() else {}
    known = {k: v for k, v in known.items() if (cache / f'{k}.mp3').exists()}

    stories = [(s, parts) for s in [*edition['stories'], *edition.get('good', [])] if (parts := spoken(s))]
    names = [name_of(parts) for _, parts in stories]
    order = list(VOICES)
    # First one voice for every story, in turns. Then the other three, again from the top of the edition.
    jobs = {(names[i], order[(i + turn) % len(order)]): stories[i][1] for turn in range(len(order)) for i in range(len(stories))}
    # The few words between the stories are short, and every show needs them.
    today = datetime.now(timezone.utc).date()
    lines = {(line, who): (name_of(['radio', str(RADIO), line, words]), words) for who in order for line, words in radio(today, VOICES[who][0] == 'b').items()}
    todo = [(n, who, [words], line) for (line, who), (n, words) in lines.items() if f'{n}-{who}' not in known]
    todo += [(n, who, parts, '') for (n, who), parts in jobs.items() if f'{n}-{who}' not in known]
    made, failed = 0, 0
    if todo:
        cpus = os.cpu_count() or 2
        workers = max(1, min(len(todo), cpus // 2))
        with ProcessPoolExecutor(workers, initializer=start, initargs=(a.model, max(1, cpus // workers))) as pool:
            running = {}
            # The first stories of the edition come first. What does not fit into this hour is recorded in the next one.
            while todo or running:
                while todo and len(running) < workers and time.time() - began < a.minutes * 60:
                    n, who, parts, line = todo.pop(0)
                    running[pool.submit(record, parts, who, str(cache / f'{n}-{who}.mp3'), line)] = f'{n}-{who}'
                if not running:
                    break
                for job in wait(running, return_when=FIRST_COMPLETED).done:
                    n = running.pop(job)
                    try:
                        known[n] = job.result()
                        made += 1
                    except Exception as e:  # One story that cannot be read must not stop the others.
                        failed += 1
                        print(f'Could not record a story: {type(e).__name__}: {e}', file=sys.stderr)
                        if failed > 5 and not made:
                            raise

    out = site / 'voice'
    out.mkdir(exist_ok=True)
    with_voice, complete = 0, 0
    for (story, _), n in zip(stories, names):
        by = [who for who in order if f'{n}-{who}' in known]
        for who in by:
            (out / f'{n}-{who}.mp3').write_bytes((cache / f'{n}-{who}.mp3').read_bytes())
        if by:
            # The address of a recording is this, a dash, the name of the voice and ".mp3".
            story['voice'] = {'at': f'{base}/voice/{n}', 'by': by, 'sec': round(known[f'{n}-{by[0]}'])}
            with_voice += 1
            complete += len(by) == len(order)
    # A line that one voice has not said yet is left out for all of them.
    said = [line for line in dict.fromkeys(line for line, _ in lines) if all(f'{lines[line, who][0]}-{who}' in known for who in order)]
    if said:
        for line in said:
            for who in order:
                (out / f'radio-{line}-{who}.mp3').write_bytes((cache / f'{lines[line, who][0]}-{who}.mp3').read_bytes())
        # One soft note between two stories.
        save(notes([(0.3, 523.25)], 0.03, 0.32, 1.1), str(out / 'radio-gap.mp3'))
        edition['radio'] = {'at': f'{base}/voice/radio', 'by': order, 'has': ['gap', *said]}
    # Only what is in this edition is kept.
    now = {f'{n}-{who}' for n in names for who in order} | {f'{n}-{who}' for (_, who), (n, _) in lines.items()}
    for f in cache.glob('*.mp3'):
        if f.stem not in now:
            f.unlink()
    known_at.write_text(json.dumps({k: v for k, v in known.items() if k in now}), 'utf-8')
    new = site / 'edition.json.new'
    new.write_text(json.dumps(edition, ensure_ascii=False, separators=(',', ':')), 'utf-8')
    os.replace(new, site / 'edition.json')

    size = sum(f.stat().st_size for f in out.glob('*.mp3')) / 1e6
    line = f'Voice: {with_voice} of {len(stories)} stories can be heard, {complete} of them in all {len(order)} voices. {made} recordings made in {(time.time() - began) / 60:.1f} minutes, {len(todo)} left for the next run, {size:.0f} MB' + (f', {failed} failed' if failed else '')
    print(line)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as f:
            f.write(f'\n{line}\n')
    return 0


if __name__ == '__main__':
    sys.exit(main())
