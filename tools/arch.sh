#!/usr/bin/env bash
# Private material cache. Run from the project root after caching the tour.
# ImageMagick 7 + FFmpeg with v360 required.
set -eu
output="$PWD/public/tour/arch"
cubes="$PWD/public/tour/cubes"
mkdir -p "$output"
work=${ARCH_CACHE:-$(mktemp -d)}
if [ -z "${ARCH_CACHE:-}" ]; then trap 'rm -rf "$work"' EXIT; fi
cd "$work"
if [ ! -s b.jpg ]; then
  url=https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/media/panorama_376DF872_2734_77E8_41BE_53A2EB32FDD1_0
  for row in {0..3}; do
    for col in {0..3}; do
      curl -LfSs --max-time 45 --retry 2 "$url/b/0/${row}_${col}.jpg?v=1643618266401" -o "b-$row-$col.jpg" &
    done
    wait
  done
  magick montage b-?-?.jpg -geometry +0+0 -tile 4x4 b.jpg
fi
# The UVs in gate.ts refer to this exact crop. Only masonry, seal and lettering
# are sampled. The fan paving uses a separate ground-plane rectification.
magick b.jpg -crop 1480x890+282+292 +repage -unsharp 1.3x1+0.85+0.025 -quality 95 "$output/arch.webp"
magick b.jpg -virtual-pixel transparent -define distort:viewport=1500x1650+0+0 \
  -distort Perspective '0,2048 285,46 2048,2048 1215,46 1536,1280 1680,1441 512,1280 -180,1441' +repage -resize 800x ortho.png
magick ortho.png -virtual-pixel edge -define distort:viewport=512x512+0+0 \
  -distort Perspective '143,53 0,0 581,64 512,0 111,472 0,512 561,483 512,512' +repage \
  -rotate 180 -modulate 105,62 -unsharp 2x2+1.25+0.02 -quality 94 "$output/stone.webp"
# Stone flower in front of the first flight, scene 199.
if [ ! -f 199b.jpg ]; then
  python3 - "$OLDPWD" <<'PY'
import runpy, sys
from pathlib import Path
tour = runpy.run_path(str(Path(sys.argv[1]) / 'tools' / 'cache-tour.py'))
url = tour['tour_index']()[0][198].split('{face}')[0] + 'b/vr2gen/0.jpg'
Path('199b.jpg').write_bytes(tour['read_public'](url))
PY
fi
magick 199b.jpg -crop 1350x420+330+1050 +repage -virtual-pixel edge \
  -define distort:viewport=768x768+0+0 \
  -distort Perspective '258,88 0,0 1144,88 768,0 -12,249 0,768 1410,249 768,768' +repage \
  -unsharp 1.3x1+.8+.02 -quality 94 "$output/court.webp"
# One unoccupied panel from the library terrace. The capture rig and
# operator in the middle of the downward face are outside this crop.
if [ ! -f 220d.jpg ]; then
  python3 - "$OLDPWD" <<'PY'
import runpy, sys
from pathlib import Path
tour = runpy.run_path(str(Path(sys.argv[1]) / 'tools' / 'cache-tour.py'))
url = tour['tour_index']()[0][219].split('{face}')[0] + 'd/vr2gen/0.jpg'
Path('220d.jpg').write_bytes(tour['read_public'](url))
PY
fi
magick 220d.jpg -crop 549x571+151+531 +repage -resize 512x512! \
  -unsharp 1.2x1+1.4+.008 -quality 95 "$output/terrace.webp"
# Keystoned interlocking block apron at the library, from the square
# to the right of the barriers in 253r. Avoid the stands and tyres.
if [ ! -f 253r.jpg ]; then
  if [ -s "$output/../hd/253/r.jpg" ]; then
    cp "$output/../hd/253/r.jpg" 253r.jpg
  else
    python3 - "$OLDPWD" <<'PY'
import runpy, sys
from pathlib import Path
tour = runpy.run_path(str(Path(sys.argv[1]) / 'tools' / 'cache-tour.py'))
url = tour['tour_index']()[0][252].split('{face}')[0] + 'r/vr2gen/0.jpg'
Path('253r.jpg').write_bytes(tour['read_public'](url))
PY
  fi
fi
magick 253r.jpg -crop 720x248+650+1040 +repage -virtual-pixel edge \
  -define distort:viewport=512x512+0+0 \
  -distort Perspective '182,97 0,0 550,97 512,0 626,242 512,512 113,242 0,512' +repage \
  -unsharp 1.5x1+1+.02 -quality 95 "$output/paving.webp"
# Free-standing information board to the left of the entrance in 220b.
if [ ! -f 220b.jpg ]; then
  if [ -s "$output/../hd/220/b.jpg" ]; then
    cp "$output/../hd/220/b.jpg" 220b.jpg
  else
    python3 - "$OLDPWD" <<'PY'
import runpy, sys
from pathlib import Path
tour = runpy.run_path(str(Path(sys.argv[1]) / 'tools' / 'cache-tour.py'))
url = tour['tour_index']()[0][219].split('{face}')[0] + 'b/vr2gen/0.jpg'
Path('220b.jpg').write_bytes(tour['read_public'](url))
PY
  fi
fi
magick 220b.jpg -virtual-pixel edge -define distort:viewport=192x400+0+0 \
  -distort Perspective '59,926 0,0 173,940 192,0 184,1284 192,400 64,1321 0,400' \
  +repage -unsharp 1.2x1+1.2+.02 -quality 95 "$output/library-board.webp"
# Keep the tree and library skyline above head height for car-paint lighting.
# Fill the lower hemisphere with diffuse pavement light.
magick "$cubes"/241/{r,l,u,d,f,b}.jpg +append cubemap.jpg
ffmpeg -y -loglevel error -i cubemap.jpg -vf 'v360=c6x1:e:w=2048:h=1024' -frames:v 1 probe.png
magick probe.png -crop 2048x456+0+0 +repage -blur 0x1 \
  \( -size 2048x568 gradient:'#45473b-#a8a79e' \) -append -quality 87 "$output/light.webp"
