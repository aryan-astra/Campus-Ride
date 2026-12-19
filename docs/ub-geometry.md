# West entrance and University Building geometry

The [SRMIST virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/) shows the Central Library entrance on the east face of the University Building (UB). The ornament, seal, nine upper windows and lower glass arcade identify the same structure from scenes 220, 224 and 232. There is one roof height for the tower. Small rooftop plant rooms and sign frames are excluded.

| Feature | Joint estimate | Range when omitting one view | Suggested modelling interval |
| --- | ---: | ---: | ---: |
| UB parapet | 67.5 m | 66.7–68.3 m | 64–71 m |
| UB horizontal bands, low to high | 15.3, 31.6, 48.1 m | | about ±2 m |
| Institute of Hotel Management parapet | 23.1 m | 22.8–23.8 m | 21–25 m |
| Gate tower pediments | 18.2 m | 17.9–18.6 m | 17–19 m |
| Gate road opening apex | 11.0 m | 10.7–11.5 m | 10–12 m |
| Tower centre spacing | 27.4 m | | 26–29 m |
| Road opening centre spacing | 12.9 m | | 12–14 m |
| Crest centre above paving | 9.9 m | | 9–11 m |
| Forecourt flagpole tip | 17.1 m | | 16–19 m |

The intervals are practical allowances for scale, uneven ground, trim projections and stitched panoramas. They aren't survey confidence intervals. Fitting the UB landmarks alone gives about 65 m. Relaxing the map and camera levelling weights together gives 67.6 m.

## Measurements

Run `OPENBLAS_NUM_THREADS=1 python3 tools/map/ub.py` with NumPy and SciPy. The script contains 86 manually identified points in the original 2048 × 2048 VR faces. It requires only those labels and the local OpenStreetMap extract. The [cache tool](../tools/cache-tour.py) identifies the source faces in the official tour's index. Pixel coordinates run right and down from top left. The following camera positions are fitted in the game's frame, in metres east, south and above local grade. Yaw is clockwise from north on the front cube face.

| Scene | Faces used | x | z | height | yaw |
| --- | --- | ---: | ---: | ---: | ---: |
| 079 Arch Gate | b, l | −318.0 | −10.6 | 1.3 | −82.8° |
| 199 UB Main Entrance | b, l | −303.1 | −41.1 | 1.4 | −83.3° |
| 224 UB aerial | f, l, d | −125.5 | 7.9 | 57.1 | −2.2° |
| 230 Sports Arena aerial | r | −180.1 | −209.7 | 24.0 | 88.9° |
| 232 BEL aerial | f | −39.5 | 14.2 | 20.2 | −79.5° |
| 234 Hotel Management aerial | f, r | −312.8 | 19.7 | 7.9 | 5.3° |

Each 90° face has a 1024 px focal length. A weighted least-squares fit varies all six camera poses, the UB polygon, the Institute rectangle, the gate, the flagpole tip and the Chola island centre together. UB edges share verticals and horizontal bands. Opposite gate towers share the same dimensions. The fit uses the following approximate controls.

- OpenStreetMap UB way 718914045 and Institute way 64399865 have 4 m horizontal weights per vertex. The game calls the latter SRM MBA Block. The separate MBA Block at way 188582627 is outside this calculation.
- Gate nodes 14191104724 and 14191104725 have a 13.21 m separation. The fit allows 1.2 m of variation in the opening spacing, 3 m at their midpoint and 7 m at the Chola island.
- Ground cameras start near 1.56 m with 0.28 m latitude. Levelling has a 0.6° weight. The gate's inset arch and crest planes use depths of 1.15 and 1.24 m. The tower projection has a 1.72 ± 0.52 m prior. Ground visible just behind the library hedge is approximated at 0.65 m.

The median radial pixel error is 3.6 px and the 95th percentile is 16.2 px. Scene 224 gives the largest errors, up to 46.5 px at a partly hidden ground corner. Omitting this entire panorama still gives 66.7 m for UB. Keep the mapped road alignment. The fitted UB southeast corner differs from the map by about 10 m and the Chola centre by about 8 m. Projecting from independently fitted Tech Park cameras in 287, 289 and 290 also shows roughly 20 m of north–south disagreement at UB's mapped eastings. That check supports an upper-sixties roof height, but it cannot isolate a position correction from a camera heading or map registration error.

## Nearby blocks and gate details

The Institute's pink five-storey block south of the gate measures about 126 × 14 m, with the northwest corner around (−295, 13). The separate pale stone building north of the gate has several rooflines. Ray intersections from 079r and 234f put three visible parapet points at 27–29 m inside the mapped SRM Hotel footprint. The high wing visible behind the white block in 230r is consistent with that height. The points lie well inside the hotel boundary. Applying one height to the entire mapped hotel would overstate the evidence.

Intersecting rays from 079b with a plane 1.35 m west of the arch centre gives a spring line near 7.2 m, road openings about 8.3 m wide, English lettering centred at 14.1 m, coping at 15.4 m and a rail top around 16.4 m. These heights have greater uncertainty than the directly matched crest and tower points. A change of 0.5 m in the assumed projection shifts the lettering estimate by about 0.25 m.

## Gate implementation checks

The model uses the mapped midpoint (−290.30, −5.45) so both road lanes still meet their openings. Each 8.30 m semicircular road opening springs at 6.88 m and reaches 11.03 m. Its centre lies 6.44 m to either side of the midpoint. The 1.86 m pedestrian passages lie at ±13.70 m. The separate elevations in the shader use the 1480 × 890 crop of 079b prepared by [tools/arch.sh](../tools/arch.sh).

Run `npm test` to cover driving through the gate, pedestrian clearance and routes to the campus doors. The pedestrian regression also passes 0.46 m off the new centreline at the original ±13.24 m offsets. For the full collision grid with generated scenery, run `node tests/campus-routes.mjs`. A direct check of the generated mesh measured 18.22 m at the pediments and 11.03 m over both lane centres. Rays through each pedestrian passage cleared the stonework at 0.24, 1.62 and 1.88 m above the paving.
