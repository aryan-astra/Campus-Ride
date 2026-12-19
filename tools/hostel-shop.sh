#!/usr/bin/env bash
# Local texture atlas for the kiosk between Mullai and Thamarai. Retain
# only the fascia boards, menu and freezer decals outside the doorway.
set -eu
face=public/tour/hd/270/l.jpg
out=public/tour/facades
mkdir -p "$out"
magick "$face" -crop 286x67+835+692 +repage -resize '384x96!' \
  \( "$face" -crop 358x75+831+786 +repage -resize '384x96!' \) \
  \( "$face" -crop 185x136+558+1038 +repage -resize '256x192!' \
     \( "$face" -crop 48x163+491+872 +repage -resize '64x192!' \) \
     \( "$face" -crop 47x159+761+873 +repage -resize '64x192!' \) +append \) \
  -append -strip -quality 91 "$out/hostel-shop.webp"
