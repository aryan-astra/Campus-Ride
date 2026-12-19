#!/usr/bin/env python3
"""Reproject SRMIST architectural details for private local viewing."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from runpy import run_path
import subprocess
import shutil
import tempfile

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'tour' / 'facades'
WORK: Path
MAGICK = shutil.which('magick') or shutil.which('convert')
TOUR = run_path(str(ROOT / 'tools' / 'cache-tour.py'))

# The public player's VR2 faces are 2048 px. Only use higher resolution
# aerial tiles where the original VR2 frame is too small to resolve the masonry.
FACES = ['079r', '199b', '218b', '218u', '220b', '220r', '278r', '266r', '279l', '006b']
AERIAL = {
    '224f': (0, 2, 3, 5), '289f': (2, 2, 4, 4), '234r': (1, 0, 4, 3),
    '232f': (3, 2, 5, 3), '232l': (0, 2, 4, 4), '287r': (3, 0, 4, 4),
    '078r': (0, 3, 1, 5), '078side': (3, 2, 5, 4), '232r': (1, 3, 4, 4),
}


def convert(*args):
    subprocess.run([MAGICK, *map(str, args)], check=True)


def fetch(cubes):
    jobs = []
    for key in FACES + list(AERIAL):
        source = cubes[int(key[:3])-1].split('{face}')[0]+('r' if key=='078side' else key[-1])
        if key in AERIAL:
            left, top, right, bottom = AERIAL[key]
            for row in range(top, bottom + 1):
                for col in range(left, right + 1):
                    jobs.append((key[:3]+source[-1]+f'_{row}_{col}', source+f'/0/{row}_{col}.jpg'))
        else:
            jobs.append((key, source+'/vr2gen/0.jpg'))

    def download(job):
        key, url = job
        path = WORK / (key+'.jpg')
        if TOUR['valid'](path):
            return
        data = TOUR['read_public'](url)
        if not data.startswith(b'\xff\xd8\xff') or not data.endswith(b'\xff\xd9'):
            raise ValueError(f'Unexpected data for {key}')
        path.write_bytes(data)

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(download, jobs))

    for key, (left, top, right, bottom) in AERIAL.items():
        rows = []
        for row in range(top, bottom + 1):
            prefix = '078r' if key=='078side' else key
            columns = [WORK / f'{prefix}_{row}_{col}.jpg' for col in range(left, right + 1)]
            path = WORK / f'{key}_{row}.png'
            convert(*columns, '+append', path)
            rows.append(path)
        convert(*rows, '-append', '+repage', WORK / f'{key}.png')


# Slot in the 6×6 atlas, source face, width of the reference view used to
# mark corners, and TL TR BR BL. Heights are unconstrained in a homography.
# 0, 2 and 4 are two cells across and two down for the larger elevations.
CROPS = [
    (0, '232f', 1100, (296,14, 1003,44, 985,590, 274,577)),
    (2, '289f', 1024, (337,166, 681,173, 675,779, 332,777)),
    (4, '078r', 630, (2,290, 528,267, 531,609, 2,728)),
    (12,'199b',2048, (684,266, 1109,265, 1109,874, 682,874)),
    (13,'224f',2048, (360,444, 578,493, 578,1270, 360,1327)),
    (14,'224f',2048, (358,313, 569,376, 569,472, 358,418)),
    (15,'234r',900, (207,224, 655,220, 654,578, 213,582)),
    (16,'234r',900, (667,221, 779,220, 779,576, 666,578)),
    (17,'079r',2048, (1732,655, 2006,663, 2006,779, 1733,774)),
    (18,'232r',1024, (346,157, 738,160, 737,319, 343,319)),
    (19,'232l',960, (427,115, 689,111, 698,358, 437,368)),
    (20,'078side',680, (177,153, 439,93, 438,589, 177,529)),
    (21,'278r',2048, (1350,89, 1620,104, 1619,478, 1348,467)),
    (22,'278r',2048, (1629,15, 1790,25, 1790,591, 1627,589)),
    # Slot 23 is split into four quarter cells. The upper row contains the
    # timber leaves only (exclude the occupied opening), then two window bays.
    (23,'279l',2048, (366,906, 493,906, 493,1122, 366,1122)),
    (23,'266r',2048, (1061,867, 1177,867, 1177,1119, 1061,1117)),
    (23,'279l',2048, (236,174, 702,171, 703,417, 236,417)),
    (23,'266r',2048, (1069,456, 1306,453, 1306,617, 1069,618)),
    (24,'278r',2048, (469,8, 1290,32, 1288,650, 473,631)),
    (25,'287r',420, (40,238, 164,78, 164,777, 40,785)),
    (26,'006b',2048, (791,44, 1221,57, 1221,214, 790,204)),
    (27,'289f',1024, (265,212, 335,214, 331,916, 258,916)),
    (28,'006b',2048, (789,648, 1216,651, 1219,885, 788,884)),
    (29,'218b',2048, (740,819, 1354,819, 1350,1232, 739,1233)),
    (30,'218u',2048, (225,7, 1877,6, 1870,1242, 228,1244)),
    (31,'220b',2048, (767,753, 1707,755, 1706,888, 765,886)),
    (32,'220b',2048, (566,898, 1641,897, 1638,1110, 566,1116)),
    (33,'220r',500, (370,101, 410,62, 410,244, 370,247)),
    (34,'289f',1024, (78,165, 262,170, 255,924, 70,923)),
    (35,'289f',1024, (750,183, 935,178, 926,923, 741,922)),
]


def build():
    layers = []
    quarter = 0
    for slot, source, width, corners in CROPS:
        aerial = source in AERIAL
        scale = (512*(AERIAL[source][2]-AERIAL[source][0]+1) if aerial else 2048)/width
        original = WORK / (source+('.png' if aerial else '.jpg'))
        n = 1024 if slot < 6 else 512
        x, y = slot%6*512, slot//6*512
        balance = []
        suffix = ''
        if slot == 23:
            n = 256
            x += n * (quarter % 2)
            y += n * (quarter // 2)
            # Lift the two shaded entrance leaves. The window bays use the
            # same brighter in-game exposure as the other campus elevations.
            balance = ['-gamma', ('1.05', '1.42', '.70', '.8')[quarter]]
            suffix = f'-{quarter}'
            quarter += 1
        quad = ' '.join(f'{x*scale},{y*scale} {u},{v}' for x,y,u,v in zip(
            corners[::2], corners[1::2], (0,n,n,0), (0,0,n,n)))
        tile = WORK / f'panel-{slot}{suffix}.png'
        convert(original, '+repage', '-virtual-pixel', 'edge',
                '-define', f'distort:viewport={n}x{n}+0+0',
                '-distort', 'Perspective', quad, '+repage',
                *balance, '-unsharp', '0x1.65+0.54+0.014', '-strip', tile)
        layers.extend(['(', tile, '-repage', f'+{x}+{y}', ')'])
    target = WORK / 'architecture.webp'
    convert(*layers, '-background', 'white', '-layers', 'mosaic', '+repage',
            '-strip', '-quality', '93', '-define', 'webp:method=5', target)
    # A retained source cache can live on a different filesystem.
    with tempfile.TemporaryDirectory(dir=OUT) as stage:
        result = Path(stage) / 'architecture.webp'
        shutil.copyfile(target, result)
        result.replace(OUT / 'architecture.webp')


def main():
    global WORK
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, help='Keep source tiles in a private directory outside the repository.')
    parser.add_argument('--offline', action='store_true', help='Rebuild from cached stitched faces.')
    args = parser.parse_args()
    if args.offline and not args.cache:
        parser.error('--offline requires --cache')
    if args.cache and (ROOT == args.cache.resolve() or ROOT in args.cache.resolve().parents):
        parser.error('Choose a private cache directory outside the repository.')
    OUT.mkdir(parents=True, exist_ok=True)
    if not MAGICK:
        raise SystemExit('Install ImageMagick with the WebP codec first.')
    with tempfile.TemporaryDirectory() as tmp:
        WORK = args.cache or Path(tmp)
        if not args.offline:
            WORK.mkdir(parents=True, exist_ok=True)
            fetch(TOUR['tour_index']()[0])
        build()
    print(f'Built {OUT / "architecture.webp"} from {len(CROPS)} architectural samples.')


if __name__ == '__main__':
    main()
