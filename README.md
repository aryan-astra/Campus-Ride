# Campus Ride

Explore **SRMIST Kattankulathur** by bicycle, car or on foot. Start beneath Arch Gate, follow the campus roads, park outside a building and walk through the door. Your ride stays where you left it.

[Run locally](#run-locally) · [Campus vs. game](#campus-vs-game) · [Controls](#controls) · [All entrances](#all-entrances) · [Development](#development)

![Campus Ride at Arch Gate with the bicycle, minimap and speedometer](docs/images/ride.jpg)

**26 map destinations** · **12 guided approaches** · **11 indoor doorways** · **290 optional panoramas**

## Run locally

Use Node.js 24, npm and a browser with WebGL 2 and hardware acceleration enabled.

```sh
git clone https://github.com/aryan-astra/Campus-Ride.git
cd Campus-Ride
npm ci
npm run dev
```

Open the local URL printed by Vite. The 3D world runs from a clean checkout. The screenshots below show a build with optional photographic materials. A clean checkout uses generated surfaces where those textures are absent. The [photo tour guide](docs/tour.md) covers the optional media cache.

**Try the library first.** Press **I**, choose **Central Library** and follow the gold route through Arch Gate. Brake with **Space** and press **E** to dismount. Follow the mint arrows up the steps. Walk through the doors, pass the turnstiles and continue through the atrium to University Building. You can leave through either entrance and follow the parked vehicle marker back.

## Campus vs. game

Each pair shows a crop from the [SRMIST virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/index.htm) on the **left** and a view rendered by Campus Ride on the **right**. The numbers identify scenes in the [tour catalogue](src/atlas.json). With the photo cache installed, press **P**, choose **All scenes** and search by number. **Esc** returns you to the same spot in the game.

The closest visual matches are the **Arch Gate silhouette**, **Central Library entrance** and **auditorium seating**. Compare the fixed features first. Camera positions, lighting and capture dates differ, and some signs and stonework use the tour itself as a texture source. These comparisons show appearance. The [measurement notes](docs/ub-geometry.md) explain how scale was estimated.

#### Arch Gate

![SRMIST tour and Campus Ride side by side at Arch Gate](docs/images/arch-gate.jpg)

The twin openings, central seal, statue and patterned paving line up visually. The real gate has finer relief around the arches. The paving pattern repeats more regularly in the game.

#### Central Library

![SRMIST tour and Campus Ride side by side at Central Library](docs/images/central-library.jpg)

Look for the recessed blue glass, sign band and two door bays. The sculpture stands farther to the right in the game view. The terrace depth and planting are estimates.

#### T. P. Ganesan Auditorium

![SRMIST tour and Campus Ride side by side at T. P. Ganesan Auditorium](docs/images/auditorium.jpg)

The blue seat rows, pale stage surround, dark curtain and ceiling lights are easy to match. The [playable hall](docs/auditorium.md) has three seating banks and sloped aisles. Seat counts and spacing are approximate.

### More comparisons

Expand a group for the remaining 17 pairs. Select an image to inspect it at full size.

<details>
<summary><strong>University Building and library interiors · 3 views</strong></summary>

#### University Building west entrance

![SRMIST tour and Campus Ride side by side at University Building west entrance](docs/images/university-building.jpg)

The tall blue window strips and paired pediments identify the west side of the same tower as the library. The game camera is closer, exposing more of the portico and the neighbouring block. The [tower fit](docs/ub-geometry.md) places the parapet at about 67.5 m.

#### University Building reception

![SRMIST tour and Campus Ride side by side at University Building reception](docs/images/reception.jpg)

The curved desk sits below the trophy display between two tall columns. The model simplifies the awards and wall pictures and shortens the walk to the [admissions area and canteen](docs/university.md).

#### Library reading hall

![SRMIST tour and Campus Ride side by side at Library reading hall](docs/images/reading-hall.jpg)

Book stacks flank the study area in both views. The model opens a wider aisle between the shelves and desks. The arrangement represents a section of the library.

</details>

<details>
<summary><strong>Tech Park · steps, lobby, computing lab and lecture hall</strong></summary>

#### Tech Park main stair

![SRMIST tour and Campus Ride side by side at Tech Park main stair](docs/images/tech-park.jpg)

The yellow frame, red canopy, blue glazing and stair edges anchor the approach. Two flights of 15 steps reach the landing. The [estimated 69 m parapet](docs/tech-geometry.md) has a plausible range of 65–74 m. The two door labels help players find the rooms.

#### Tech Park lobby

![SRMIST tour and Campus Ride side by side at Tech Park lobby](docs/images/tech-lobby.jpg)

The glossy dark wall, linked benches, cream columns and coloured floor bands carry through to the [shared lobby](docs/tech-park.md). The model places the two teaching rooms within a short walk of each other.

#### Computing lab

![SRMIST tour and Campus Ride side by side at Computing lab](docs/images/lab.jpg)

Rows of monitors and red chairs face the teaching area. The game leaves a central walkway and uses a different tile pattern. The desks combine details from scenes 013, 015 and 023.

#### Lecture hall

![SRMIST tour and Campus Ride side by side at Lecture hall](docs/images/lecture-hall.jpg)

The centre aisle descends between tiered timber desks toward the curtained stage. The model uses brighter wood and a simplified ceiling grid.

</details>

<details>
<summary><strong>Java Food Court and Nalan dining hall · 2 views</strong></summary>

#### Java Food Court

![SRMIST tour and Campus Ride side by side at Java Food Court](docs/images/java.jpg)

The roadside opening has a low rail, yellow shelter and planters. The real canopy is denser and hides more of the stalls. The [court layout](docs/java.md) combines tour images with newer walkthroughs, so the shop mix spans different dates.

![In-game views of the Amul and Latha counters and the Foodking dining hall](docs/images/java-lanes.jpg)

**Inside Java.** Walk past the counters into the covered Foodking hall. The courtyard stays connected to the street throughout.

#### Nalan Block dining hall

![SRMIST tour and Campus Ride side by side at Nalan Block dining hall](docs/images/nalan.jpg)

Follow the central aisle between the tiled columns. Red chairs, long tables and rows of fans establish the rhythm of the hall. The [model](docs/nalan.md) repeats the table groups and leaves room to walk around them.

</details>

<details>
<summary><strong>Hostel lane · 8 views from Adhiyaman to the kiosk</strong></summary>

#### Adhiyaman

![SRMIST tour and Campus Ride side by side at Adhiyaman](docs/images/adhiyaman.jpg)

The green roof projects over the ochre wall and wooden entrance. The game shows a wider view of the steps, handrails and barred windows. Inside, [room 820](docs/adhiyaman.md) includes an attached bathroom.

#### Oori

![SRMIST tour and Campus Ride side by side at Oori](docs/images/oori.jpg)

The covered walkway continues along the ground floor below the glazed stair bay. The model presents the doors head-on and leaves out the temporary booth. The [room and common washroom](docs/oori.md) follow the uploaded walkthrough.

#### Manoranjitham

![SRMIST tour and Campus Ride side by side at Manoranjitham](docs/images/manoranjitham.jpg)

The signed doorway and cycle stands mark the start of the paved lane. The camera in the model looks higher up the building. The number and spacing of window bays are estimates.

#### Mullai

![SRMIST tour and Campus Ride side by side at Mullai](docs/images/mullai.jpg)

The blue nameboard sits above a wood-framed entrance between recessed windows. The game leaves the doorway clear and simplifies the bins and planted edge.

#### Thamarai

![SRMIST tour and Campus Ride side by side at Thamarai](docs/images/thamarai.jpg)

The sign, timber doors, red approach and wall plaques carry across. The trees and cycle parking occupy different positions.

#### Malligai F

![SRMIST tour and Campus Ride side by side at Malligai F](docs/images/malligai.jpg)

Compare the crossed wooden door frames, F plaque, red paving and metal handrails. The [hostel lane reconstruction](docs/firstyear.md) uses the order of the linked panoramas to place the gym opposite Malligai. Distances between wings are inferred.

#### Avvaiyar Block and D Mess

![SRMIST tour and Campus Ride side by side at Avvaiyar Block and D Mess](docs/images/d-mess.jpg)

The left opening reveals a stair beside the darker mess entrance. The model keeps the shared steps and separate blue signs. This is an exterior view only.

#### Princess Collections

![SRMIST tour and Campus Ride side by side at Princess Collections](docs/images/kiosk.jpg)

The blue roof, yellow shutter surround, drinks fascia and menu boards locate the shop between the wings. The model replaces the cluttered interior with a shallow counter and leaves out the people.

</details>

<details>
<summary><strong>Inside the hostels and Vendhar Square · game views</strong></summary>

![Adhiyaman bedroom, Oori corridor, Malligai reception and N Block entrance in the game](docs/images/hostel-interiors.jpg)

Clockwise from top left are Adhiyaman, Oori, N Block and Malligai F. The [recording review](docs/review.md) links room features to the walkthroughs. Some floors connect through shortened passages.

![Vendhar Square shops and upstairs dining in Campus Ride](docs/images/vendhar.jpg)

[Vendhar Square](docs/vendhar.md) connects the shops to upstairs dining by two stairways. These screenshots show the game only. The tour has no matching scene for Vendhar or N Block.

</details>

## Controls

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

On a phone, hold the arrows to move, drag to look around and tap **Walk** when stopped. Tap the door prompt to enter. Tap **Board** beside your parked vehicle.

**Navigation.** Selecting a destination draws a route. You still travel the full distance. Indoors, the exit arrow can point through a wall, so follow the corridors around obstacles.

## All entrances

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

Java is an open courtyard. The other 11 doorways load interiors as you cross the threshold. The two Tech Park doors share a lobby, and University Building connects to Central Library through the atrium. Other marked landmarks can be exterior scenery. The 3D scene has no bystanders. People may appear in reference photographs.

## How the model works

- **Map and scale.** The [map extract](docs/map.md) spans about 1.90 × 1.175 km. It includes 175 road and path segments and 87 mapped building footprints. Five additional outlines are estimates. This simulation is unsuitable for real navigation.
- **Rendering.** Three.js and WebGL 2 draw the campus using tiled geometry, instanced vegetation and distance-based detail. **Esc** opens the graphics controls. Auto adjusts resolution and detail as frame times change. Select Ultra manually for the largest budget. See [rendering measurements](docs/rendering.md) for both vehicles.
- **Movement.** Steering, wheelbase, braking and tyre grip differ between the car and bicycle. Parking areas allow driving. Stairs and pedestrian lanes require walking. The [route tests](tests/campus-routes.ts) check the journey from Arch Gate through parking, dismounting and entry.

## Development

Run these commands from the project directory after installing dependencies.

```sh
npm test
npm run build
npm run preview
```

The production build goes to `dist/`. Keep builds with the private media cache local. See [media and permissions](docs/tour.md#media-and-permissions).

<details>
<summary><strong>Browser tests, rendering checks and shadow baking</strong></summary>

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

</details>

## Sources and credits

The reference images in the comparison panels are reduced crops from the [SRMIST virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/index.htm), included for visual comparison. Rights remain with the respective owners. Scene numbers refer to the [local index](src/atlas.json). The full panorama cache, audio and uploaded recordings are excluded from Git.

[Footage review](docs/review.md) · [Video and material sources](docs/sources.md) · [Map attribution](docs/map.md) · [Tour documentation](docs/tour.md)

The [sports car](src/vehicle/CREDITS.md) is adapted from Car Concept by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The linked credits describe the changes.

Map data © OpenStreetMap contributors, available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The local map database and its edits remain under this license. The university is not affiliated with this simulation.
