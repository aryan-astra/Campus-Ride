#!/usr/bin/env python3
"""Restore missing SRMIST tour assets for private local viewing."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from email.utils import parsedate_to_datetime
import hashlib
import json
from pathlib import Path
import re
import sys
import threading
import time
from urllib.error import HTTPError
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
TOUR = 'https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/'
VERSION = '?v=1643618266401'
# Hash of ordered media paths. Don't silently assign changed tour scenes to old names.
PATH_DIGEST = '13fc6bfed7dfed6dd865a1cbc4ce889a8760e61e59d1364782ca95268209b8b3'
HD_DIGEST = '665b4d451996a9c8a427eb2352857695a8f1f5f7e1daec7b2be5dd5842ff9f1b'
_retry_lock = threading.Lock()
_resume_at = 0


def retry_delay(header, attempt):
    # Retry-After can be either a number of seconds or an HTTP date.
    delay = 10 * 2 ** attempt
    if not header:
        return delay
    if header.isdigit():
        return max(delay, int(header))
    try:
        return max(delay, parsedate_to_datetime(header).timestamp() - time.time())
    except (TypeError, ValueError, OverflowError):
        return delay


def read_public(path):
    global _resume_at
    for attempt in range(4):
        # A rate limit applies to every worker, including queued downloads.
        while True:
            with _retry_lock:
                remaining = _resume_at - time.monotonic()
            if remaining <= 0:
                break
            time.sleep(remaining)
        try:
            with urlopen(TOUR + path + VERSION, timeout=45) as response:
                return response.read()
        except HTTPError as error:
            if error.code in (429, 503):
                delay = retry_delay(error.headers.get('Retry-After'), attempt)
                with _retry_lock:
                    _resume_at = max(_resume_at, time.monotonic() + delay)
                print(f'HTTP {error.code}. Pausing downloads for {delay:.0f}s.', flush=True)
            if error.code not in (429, 500, 502, 503, 504) or attempt == 3:
                raise
        except OSError:
            if attempt == 3:
                raise
        time.sleep(2 ** attempt)


def tour_index(hd=False):
    labels = read_public('locale/en.txt').decode('utf8')
    script = read_public('script_general.js').decode('utf8')
    ids = re.findall(r'^(panorama_[0-9A-F_]+)\.label =', labels, re.M)
    # Only the single-tile preview level. The player also offers multiresolution tiles.
    tiles = re.findall(
        r'"url":"(media/(panorama_[0-9A-F_]+)_0/\{face\}/\d+/\{row\}_\{column\}\.jpg)"'
        r'[^{}]*"tags":\["ondemand","preload"\]', script)
    by_id = {key: url for url, key in tiles}
    cubes = [by_id.get(key, '') for key in ids]
    tracks = re.findall(r'"mp3Url":"(media/audio_[0-9A-F_]+\.mp3)"', script)
    if hashlib.sha256('\n'.join(cubes + tracks).encode()).hexdigest() != PATH_DIGEST:
        raise ValueError('The published media index changed. Check its order against src/atlas.json before restoring.')
    if not hd:
        return cubes, tracks
    # Use the highest single-file VR level actually listed for each panorama.
    # Scene 211 has only vr (1536 px). Never guess a path from its preview.
    levels = re.findall(
        r'"url":"(media/(panorama_[0-9A-F_]+)_0/\{face\}/(vr2gen|vr)/0\.jpg)"', script)
    vr = {(key, level): url for url, key, level in levels}
    sharp = [vr.get((key, 'vr2gen')) or vr.get((key, 'vr'), '') for key in ids]
    if hashlib.sha256('\n'.join(sharp).encode()).hexdigest() != HD_DIGEST:
        raise ValueError('The published VR levels changed. Recheck the HD index before restoring.')
    return cubes, tracks, sharp


def assets(hd=False):
    with (ROOT / 'src' / 'atlas.json').open(encoding='utf8') as file:
        atlas = json.load(file)
    for n in range(1, len(atlas) + 1):
        for face in 'frblud':
            yield Path('hd' if hd else 'cubes', f'{n:03}', face + '.jpg'), n, face
    if not hd:
        for n in sorted({scene['audio'] for scene in atlas if 'audio' in scene}):
            yield Path('MediaAudio', f'{n:03}.mp3'), n, None


def valid(path):
    if not path.is_file() or path.stat().st_size < 1024:
        return False
    with path.open('rb') as file:
        start = file.read(3)
        if path.suffix == '.mp3':
            return start == b'ID3' or (start[0] == 255 and start[1] & 224 == 224)
        file.seek(-2, 2)
        return start == b'\xff\xd8\xff' and file.read() == b'\xff\xd9'


def matching_face(path, preview, n):
    from PIL import Image, ImageChops, ImageStat

    # Decode at reduced resolution. The two JPEGs use different compression.
    # A low mean channel error tolerates quantization, but catches swapped faces.
    width = 1536 if n == 211 else 2048
    try:
        with Image.open(path) as source, Image.open(preview) as base:
            if source.size != (width, width) or base.size != (512, 512):
                return False
            source.draft('RGB', (128, 128))
            a = source.convert('RGB').resize((80, 80))
            b = base.convert('RGB').resize((80, 80))
            return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3 <= 6
    except (OSError, ValueError, Image.DecompressionBombError):
        return False


def restore(args, hd, sources, pool):
    dest = args.dest

    def verified(path, entry):
        _, n, face = entry
        return valid(path) and (not hd or matching_face(path, dest / 'cubes' / f'{n:03}' / (face + '.jpg'), n))

    catalog = list(assets(hd))
    found = pool.map(lambda entry: verified(dest / entry[0], entry), catalog)
    missing = [entry for entry, ok in zip(catalog, found) if not ok]
    title = 'HD faces matching their previews' if hd else 'tour files with valid headers'
    print(f'{len(catalog) - len(missing)} of {len(catalog)} {title}.', flush=True)
    if not missing:
        return True
    if args.check:
        print('Missing or invalid files include', ', '.join(str(m[0]) for m in missing[:5]))
        return False

    if not sources:
        sources.extend(tour_index(hd=args.hd))
    cubes, tracks = sources[2 if hd else 0], sources[1]
    jobs = {}
    for relative, n, face in missing:
        url = cubes[n - 1].format(face=face, row=0, column=0) if face else tracks[n - 1]
        jobs.setdefault(url, []).append((relative, n, face))

    def fetch(url):
        data = read_public(url)
        for entry in jobs[url]:
            target = dest / entry[0]
            target.parent.mkdir(parents=True, exist_ok=True)
            temp = target.with_name('.partial-' + target.name)
            try:
                temp.write_bytes(data)
                if not verified(temp, entry):
                    raise ValueError(f'Unexpected media data for {entry[0]} from {url}')
                temp.replace(target)
            finally:
                temp.unlink(missing_ok=True)

    pending = [pool.submit(fetch, url) for url in jobs]
    try:
        for i, future in enumerate(as_completed(pending), 1):
            future.result()
            if i % 50 == 0 or i == len(jobs):
                print(f'Restored {i} of {len(jobs)} missing resources.', flush=True)
    finally:
        for job in pending:
            job.cancel()
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Report missing or invalid media without using the network')
    parser.add_argument('--hd', action='store_true', help='Include the higher-resolution VR faces (requires Pillow)')
    parser.add_argument('--dest', type=Path, default=ROOT / 'public' / 'tour', help='Destination tour directory')
    args = parser.parse_args()
    if args.hd:
        try:
            import PIL
        except ImportError:
            parser.error('--hd requires Pillow. Install it with python3 -m pip install Pillow.')
    with ThreadPoolExecutor(max_workers=3) as pool:
        # Validate and restore previews before attempting to match any VR faces.
        sources = []
        ok = restore(args, False, sources, pool)
        if args.hd:
            ok = restore(args, True, sources, pool) and ok
    return 0 if ok else 1


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, ValueError) as error:
        sys.exit(f'Tour restore stopped. {error}')
