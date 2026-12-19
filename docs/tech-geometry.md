# Tech Park height check

**The main Tech Park wing parapets are modelled at 69 m above the road.** The aerial fit suggests a working range of roughly **65–74 m**. The central red roof overhang appears about a metre higher. The model keeps the mapped footprint and [playable doors and stairs](tech-park.md). Tech Park 2 remains at the generic 15-level height of about 53 m because its roof is absent from the aerial views used here.

## Measurements

The photographs are the [official SRMIST tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/index.htm). Scene numbers follow the [local catalogue](tour.md). Each 512 × 512 cube face covers 90°, giving a principal point at (256, 256) and a focal length of 256 pixels. Coordinates below start at top left. The letters f, r, b, l and u identify the front, right, back, left and upward faces of the same panorama.

| Main tower point | Scene 289 | Scene 287 | Scene 290 |
| --- | --- | --- | --- |
| West wing, terrace | f (161, 345) | r (286, 437) | Obscured |
| West wing, parapet | f (162, 181) | u (454, 235) | r (347, 136) |
| East wing, terrace | f (345, 345) | b (29, 339) | Obscured |
| East wing, parapet | f (346, 184) | b (30, 103) | b (12, 136) |
| Lowest step, west and east ends | f (201, 410) and (308, 410) | b (197, 443) and (176, 370) | Obscured |

I fitted the three camera positions, orientations and shared 3D points together. Each corner rises vertically from terrace to parapet. Both wings share a terrace level and a parapet level. The bottom stair defines zero height. No tower height, storey spacing, footprint or camera altitude was fixed.

The scale comes from [mapped positions](map.md) of the Management, Architecture, Bioengineering and C. V. Raman blocks, auditorium, clock roundabout and a distant hostel. The fit lets these points move horizontally by several metres and uses bearings alone where the ground is obscured. The nearby buildings and stairs initially share a ground plane. The pitch and roll priors are centred on level with a 0.5° tolerance. The fit uses soft L1 loss and pixel tolerances of 2 for the wings, 3 for the stairs and 4 for other landmarks.

| Scene | Camera X east, Z south (m) | Camera height (m) | Yaw clockwise from north | Pitch | Roll |
| --- | --- | --- | --- | --- | --- |
| 289 | 143, −110 | 40 | 0.9° | 0.0° | 0.3° |
| 287 | 92, −184 | 28 | −66.3° | 0.1° | −0.2° |
| 290 | 76, −98 | 17 | −94.2° | 0.1° | 0.2° |

The fitted parapets are 69.2 m above the bottom stair, the terrace 5.2 m and the wing span 72.4 m. Reprojected wing coordinates agree with the marked points to within 1.4 pixels per axis. Some distant or oblique controls disagree by more, especially the apparent C. V. Raman corner in 289f, which misses by about 16 pixels. Two additional red roof corners triangulate to 70.2 and 70.6 m using the fixed camera poses.

## Cross-checks and limitations

- On the ground-level upward face 006u the two outer parapet corners lie near (120, 86) and (395, 101). For a level upward camera, the estimated elevation is the camera height plus focal length times horizontal span divided by pixel span. Using the fitted span and an assumed camera height of 1.7 m gives about 69 m. This checks the proportions using a different view but shares the aerial scale.
- Leaving out one reference building at a time gives 68.0–70.2 m. Omitting scene 290 gives 69.6 m. Changing effective focal length by ±1% gives 68.8–69.6 m. Raising or lowering the other ground controls by 2 m gives 67.1–71.3 m. The working range allows for these shifts acting together, manual corner selection and panorama stitching. There is no surveyed elevation or statistical confidence bound.
- The fit puts the bottom stair around Z = −176 m and the wing fronts around Z = −212 m. The imported south face sits near −166 m and its east corner crosses the road. Moving the entire block to the triangulated position would cover the service road north of it. The model keeps both roads, moves the footprint north 20 m, and uses a 5.2 m rise across two flights of 15 steps separated by a 3.3 m landing. The stair toe is around −167 m, the front wings around −186 m. Those positions, step counts and tread depths are estimates. Scene 289f shows the two sloping lawns and landing. Scene 006b shows the open centre and terracotta pots. The blue #SRM sign comes from the Main Campus recording at 05:01. The glazing bars follow the [rectified 289f façade](../tools/facades/README.md).

## Tech Park 2

The [map extract](map.md) records 15 levels for both 188582618 and 676318049. Their actual vertical spacing may differ. At the model's 15 × 3.53 m height, the second tower's mapped southwest roof corner would land near 289f (446, 201), 287b (190, 187) and 290b (119, 176). These positions show sky. The ground east of the first tower is visible without the orange façade. The [student walkthrough](student-life.md) at 1:08–1:23 and 1:43–1:53 shows the second tower, but the oblique approach and unknown camera position prevent a direct height comparison. There is no defensible measured interval for Tech Park 2 from these views.

## Reproduction

Run `python tools/map/tech_pose.py` from the project root with NumPy and SciPy installed. The [script](../tools/map/tech_pose.py) contains the marked image coordinates and reference positions. It prints camera poses, pixel errors, independent point projections and sensitivity checks. No photos or downloads are needed for the numerical fit.
