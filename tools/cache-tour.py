#!/usr/bin/env python3
"""Restore missing SRMIST tour assets for private local viewing."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import json
from pathlib import Path
import re
import sys
import time
from urllib.error import HTTPError
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
TOUR = 'https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/'
VERSION = '?v=1643618266401'
# Hash of ordered media paths. Don't silently assign changed tour scenes to old names.
PATH_DIGEST = '13fc6bfed7dfed6dd865a1cbc4ce889a8760e61e59d1364782ca95268209b8b3'


def read_public(path):
    for attempt in range(3):
        try:
            with urlopen(TOUR + path + VERSION, timeout=45) as response:
                return response.read()
        except HTTPError as error:
            if error.code not in (500, 502, 503, 504) or attempt == 2:
                raise
        except OSError:
            if attempt == 2:
                raise
        time.sleep(2 ** attempt)


def tour_index():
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
    return cubes, tracks


def assets():
    with (ROOT / 'src' / 'atlas.json').open(encoding='utf8') as file:
        atlas = json.load(file)
    for n in range(1, len(atlas) + 1):
        for face in 'frblud':
            yield Path('cubes', f'{n:03}', face + '.jpg'), n, face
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Report missing or invalid media without using the network')
    parser.add_argument('--dest', type=Path, default=ROOT / 'public' / 'tour', help='Destination tour directory')
    args = parser.parse_args()
    catalog = list(assets())
    missing = [entry for entry in catalog if not valid(args.dest / entry[0])]
    print(f'{len(catalog) - len(missing)} of {len(catalog)} tour files present with valid headers.', flush=True)
    if not missing:
        return 0
    if args.check:
        print('Missing or invalid files include', ', '.join(str(m[0]) for m in missing[:5]))
        return 1

    cubes, tracks = tour_index()

    def fetch(entry):
        relative, n, face = entry
        url = cubes[n - 1].format(face=face, row=0, column=0) if face else tracks[n - 1]
        data = read_public(url)
        target = args.dest / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        temp = target.with_name('.partial-' + target.name)
        try:
            temp.write_bytes(data)
            if not valid(temp):
                raise ValueError(f'Unexpected media data from {url}')
            temp.replace(target)
        finally:
            temp.unlink(missing_ok=True)

    with ThreadPoolExecutor(max_workers=4) as pool:
        pending = [pool.submit(fetch, entry) for entry in missing]
        try:
            for i, future in enumerate(as_completed(pending), 1):
                future.result()
                if i % 50 == 0 or i == len(missing):
                    print(f'Restored {i} of {len(missing)} missing files.', flush=True)
        finally:
            for job in pending:
                job.cancel()
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, ValueError) as error:
        sys.exit(f'Tour restore stopped. {error}')
