# Campus Ride

Ride through a modeled version of SRMIST Kattankulathur in a browser. Start at Arch Gate, follow the streets by bicycle or car, then park and explore on foot. The game requires WebGL 2. A browser with hardware acceleration enabled is recommended.

## First ride

1. Press **I** for **Entrances** and select **Central Library**. The map plots a suggested route. It never moves your character.
2. Follow the gold line east under the arch. Slow down at Chola Statue, follow the route north, then brake at the library. A mint line indicates an approach on foot.
3. Press **E** when stopped. Walk up the stairs and through the doorway. You can also press **E** at the door prompt.
4. Walk through the gates to explore the reading room or continue through the atrium to University Building. Follow the exit indicator and press **E** at the way out. The parked vehicle marker leads you back to your ride.

| Action | Keyboard or pointer |
| --- | --- |
| Forward, reverse, steer or turn | W A S D or arrows |
| Brake | Space |
| Park, enter, exit or board nearby | E |
| Run outdoors | Hold Shift |
| Step left or right | Q or X |
| Switch vehicle while stopped | V |
| Cycle chase, first-person and aerial views | C |
| Adjust chase or aerial distance | Mouse wheel or + / − |
| Look around or recenter | Drag, R or double-click outdoors |
| Entrances and walking routes | I |
| Map and destinations | M |
| Horn or bicycle bell | H |
| Toggle sound | F |
| Open the separate 360° viewer | P |
| Pause and graphics | Esc |

On phones, hold the arrow buttons for movement, drag the view to look and tap **Walk** when stopped. Tap the door prompt to go inside. Tap **Board** beside the parked vehicle. The speed display includes the distance you have ridden. The wayfinding distance is an estimate along a grid route. The indoor arrow guides you toward an exit. In some rooms it points straight to the door, so follow the corridors around walls. Obstacles may require small detours.

## Where you can go

The outdoor world covers an approximately 1.90 × 1.175 km map extract. It has 175 road or path ways, 87 mapped footprints and five estimated outlines for Mullai, Thamarai, Malligai, the hostel gym and the Vendhar museum. Select from 26 destinations. Building height, route widths, planting, placement of signs and fine detail are estimates. The game is unsuitable for real navigation.

| Walkable entrance | Modeled spaces |
| --- | --- |
| Java Food Court | Open lanes around the stalls, Foodking dining hall and four walk-through doors |
| University Building | West reception, trophy display, admissions, library atrium and canteen |
| Central Library | Entry gates, foyer, reading area, desks and stacks |
| Tech Park left doors | Shared lobby and left wing with a computing lab |
| Tech Park right doors | Same lobby and right wing with a tiered lecture hall |
| T. P. Ganesan Auditorium | Rear landing, three seating banks, sloped aisles and stage |
| Adhiyaman | Room 820, desks, wardrobes and attached bathroom |
| Oori | Lobby, corridor, four-bed room and common washroom |
| Malligai F | Lobby, gallery, twin room and washroom |
| N Block | Lobby, lift hall, two room types, wash area and dining bay |
| Vendhar Square | Shops, two stairways and upstairs dining |
| Nalan Block | Twin ramps, hostel dining hall and washbasins |

Java stays in the outdoor world. The other eleven doorways load interiors as you cross the threshold. In Tech Park you can cross the lobby between the two wings and leave by either door. University Building and Central Library share a walkable atrium and two exits. These are interpreted interiors with some floors connected by shortened passages. Exiting returns you to the corresponding doorway. Other exteriors, floors and locked doors are scenery. No bystanders are modeled. The player is visible while riding. The optional photo viewer contains the original university images, which can include people. Its scene links never transport the player.

## Rendering

Indoor rendering and the High and Ultra outdoor settings use screen-space ambient occlusion for corners and contact shadows. On devices with floating-point color buffers, soft highlight compression preserves some detail around strip lights and windows. The lighting controls outdoors switch between daylight and golden hour. Wet roads are optional. A world-space shade atlas carries contact and directional occlusion. High and Ultra add periodically refreshed planar reflections. Low and Medium use a panoramic reflection approximation. Private builds can map rectified architectural details from the official tour onto the gate, landmark exteriors and shops, with a second probe from the library avenue for vehicle reflections. Procedural materials remain available for builds without this cache. Three.js instance batches, visibility grids, geometry detail ranges, on-demand interior construction, a one-room cache on coarse-pointer devices, a two-room cache elsewhere and frame-time feedback help control GPU usage. Adaptive mode starts lower on software renderers and touch devices. Individual GPU, driver, power settings, resolution and thermals affect frame rate.

## Driving and walking

The bicycle and car use separate wheelbases, steering response, traction limits and brake settings. Speed and surface affect turning. Paved parking areas are drivable, with vehicle clearance checked against buildings and street obstacles. Stop and dismount for stairs, hostel entrances and Java's pedestrian lanes. The vehicle stays where you left it. Press **P** outdoors or indoors to compare the model with the tour. The viewer uses the closest matching room or building photograph. For N Block and Vendhar Square it opens the directory because the tour lacks a matching scene. Press **Esc** to return to the same position. The simulation uses simplified contact and tyre dynamics.

## Run and verify

Use Node 24 and npm. Run commands in this directory.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The production directory is `dist`. A fresh checkout supports the 3D world independently of the photo cache. See [the photo cache notes](docs/tour.md) for authorized private viewing and restoration. A build made with a populated cache includes those third-party photographs and audio. Keep those builds private. The clips in chat are references only.

The checked-in daylight and golden-hour shade atlas is precomputed for the current planting and building layout. Run `node tools/atlas.mjs` after changing that layout to refresh `src/art/shade.webp`. This script uses Chromium's canvas renderer and works independently of the photo cache.

For the Chromium tests install or point `CHROME_BIN` at a Chromium executable. The default is `/usr/bin/chromium`. The smoke test expects a populated cache and an up-to-date build. It can take several minutes under software WebGL.

```sh
python3 tools/cache-tour.py --check
npm run smoke
node tests/campus-routes.mjs
node tests/academic.mjs
node tests/entrances.mjs
INPUT_ONLY=1 node tests/entrances.mjs
node tests/tour.mjs
node tests/indoor-light.mjs
node tests/fallbacks.mjs
```

The campus route test uses the actual scene and simulates driver inputs and walking from Arch Gate. It checks collisions, each dismount, every supported entry, both Tech Park wings and a return from the auditorium stage. Run `node tools/draw-costs.mjs --quality=2` for the geometry and draw-call estimates at the 26 map destinations. The [rendering notes](docs/rendering.md) include results for both vehicles at all four detail levels and explain the timing limits.

The entrance test inserts isolated starting positions into a development response inside Playwright. Use INPUT_ONLY=1 to exercise the controller and the doorway and photo interactions with the renderer stubbed out. The production bundle has no shortcut or spawn parameters. Screenshots go into the ignored `artifacts` directory.

## Reference and license notes

[Map data](docs/map.md) · [Footage review](docs/review.md) · [University Building](docs/university.md) · [West campus measurements](docs/ub-geometry.md) · [Tech Park heights](docs/tech-geometry.md) · [Vendhar Square](docs/vendhar.md) · [Nalan Block](docs/nalan.md) · [Malligai and the hostel lane](docs/firstyear.md) · [Oori](docs/oori.md) · [Auditorium](docs/auditorium.md) · [Java](docs/java.md) · [Video observations and material sources](docs/sources.md) · [Photo viewer and cache](docs/tour.md)

The [sports car](src/vehicle/CREDITS.md) is adapted from Car Concept by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The linked credits describe the changes.

Map data © OpenStreetMap contributors, available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The local map database and its edits remain under this license. The university is not affiliated with this simulation.
