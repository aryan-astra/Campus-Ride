#!/usr/bin/env python3
"""Rectify small Java shop signs, display case and wall finishes for local use."""
import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from runpy import run_path
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'public' / 'tour' / 'java' / 'details.jpg'
ALBUM = 'media/album_CC1041D0_D1CD_88FE_41D2_C61E2B6C6C9E_'
FILES = {
    '0.jpg': (ALBUM + '0.jpg', '5350438ad2046ca70cb1d63409a1481475319f183ff411b7645759a1129d9038'),
    '1.jpg': (ALBUM + '1.jpg', '4d0328d3365afa877f3f447e28267f6454f40d7a524532d348e262ffa57655cf'),
    'java.mp4': ('media/video_BFB7803F_E600_CCB8_41B7_97EF4E26A565.mp4',
                 '6331f14c00ef07f5c8302c0d4d77a4412c2ead432784cac869925c076553e620')
}


def build(source, fetch):
    read = run_path(str(ROOT / 'tools' / 'cache-tour.py'))['read_public']
    for name, (url, digest) in FILES.items():
        path = source / name
        if fetch:
            path.write_bytes(read(url))
        if sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f'{name} changed. Recheck the crops before generating the atlas.')

    def frame(seconds):
        result = subprocess.check_output([
            'ffmpeg', '-loglevel', 'error', '-ss', str(seconds), '-i', str(source / 'java.mp4'),
            '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'])
        return Image.open(BytesIO(result))

    a, b = frame(10), frame(17)
    c, d = Image.open(source / '0.jpg'), Image.open(source / '1.jpg')
    atlas = Image.new('RGB', (1024, 896))
    # Coordinates clockwise from the top left. Use just the sign faces above
    # the shop fronts, the food case and two stretches of unoccupied wall.
    def panel(index, photo, xy, brightness=1):
        quad = xy[:2] + xy[6:] + xy[4:6] + xy[2:4]
        tile = photo.transform((512, 224), Image.Transform.QUAD, quad, Image.Resampling.BICUBIC)
        atlas.paste(ImageEnhance.Brightness(tile).enhance(brightness),
                    ((index % 2) * 512, (index // 2) * 224))

    panel(0, b, [375, 40, 700, 231, 710, 372, 383, 238], 1.09)
    panel(1, a, [441, 7, 1103, 277, 1131, 427, 443, 203], 1.4)
    panel(2, b, [793, 312, 941, 401, 953, 491, 805, 437], 1.52)
    panel(3, a, [1416, 462, 1529, 516, 1529, 594, 1419, 557], 1.35)
    panel(4, d, [415, 346, 562, 346, 562, 393, 415, 393], 1.35)
    panel(5, c, [0, 549, 195, 553, 195, 672, 0, 685], 1.12)
    panel(6, a, [108, 649, 449, 661, 525, 888, 144, 924], 1.23)
    panel(7, b, [1664, 642, 1917, 644, 1917, 821, 1666, 756], .96)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUTPUT, quality=88, subsampling=2, optimize=True)
    print(OUTPUT)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    args = parser.add_mutually_exclusive_group(required=True)
    args.add_argument('--source', type=Path, help='Existing directory containing 0.jpg, 1.jpg and java.mp4')
    args.add_argument('--fetch', action='store_true', help='Read the official tour sources into temporary storage')
    options = parser.parse_args()
    with TemporaryDirectory() as tmp:
        build(options.source or Path(tmp), options.fetch)
