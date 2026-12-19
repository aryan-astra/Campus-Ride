# Architectural photographs

Run `python3 tools/facades/build.py` from the repository root **before** starting Vite or building a private local copy. The script requires Python 3.9+, ImageMagick 6 or 7 with the WebP codec, and access to the [SRMIST virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/index.htm). It checks the tour's scene order using the same index validation as `tools/cache-tour.py`.

The output is `public/tour/facades/architecture.webp`, a 3072 × 3072 texture sheet. Vite reads it at startup and embeds it in the private build. Restart Vite after regenerating it. Without it, the procedural façades continue to work. The source photographs belong to their respective rights holders. The local sheet is ignored by Git. A build containing it also contains the imagery, so check permissions before distributing that build.

## Source calibration

Each entry in `CROPS` specifies a sheet slot, scene and cube face, reference width, and four measured corners ordered clockwise from the upper left. The script stitches only the relevant high-resolution tile rectangles where aerial geometry needs more detail, then rectifies the selected surfaces with perspective transforms. Frame numbers match the public English tour index. The face suffixes f, b, l, r and u mean front, back, left, right and up.

| Scene and face | Details sampled |
| --- | --- |
| 006b, 287r, 289f | Tech Park glazing, entrance, offices, wings, stairs and central tower |
| 078r | Sannasi mural and adjacent ventilation bays |
| 079r | Hotel windows facing the main gate |
| 199b, 218b, 218u | University Building west elevation, ceremonial entrance and ceiling |
| 220b, 220r | Central Library door, sign and adjacent glass |
| 224f, 232f | Arches, oculus detailing and long University Building elevation |
| 232l, 232r | Residence and laboratory wall bays |
| 234r | Institute of Hotel Management classroom bays and passage |
| 266r, 278r, 279l | Adhiyaman and Malligai entrance leaves, window bays, Paari plaster and cladding |

The samples cover architecture. They exclude pedestrians. The player sees the rectified images on modeled surfaces with separate geometry for ledges, columns, steps, railings and doors. Some window modules repeat on comparable unsampled walls. The height and spacing of the bank counters, their position beside the University Building, and the ceremonial court and library terrace dimensions are estimates from the tour and walkthrough. Exact positions may differ from a survey.

For calibration, pass `--cache /path/to/private/work` to retain source tiles and intermediate panels in a private directory outside the repository. Pass the same argument with `--offline` to reproject the retained faces without network access. The default command cleans up its temporary files.
