# University Building and UB canteen

The [shared interior](../src/academic.ts) has two entrances. From the west entrance of the [University Building](../src/university.ts), pass to the left of the semicircular reception desk. Turn right in front of Admissions to reach the wood-panelled atrium. The [Central Library](../src/library.ts) entrance from the terrace opens directly into this atrium, opposite the canteen.

Walk under the blue CENTRAL LIBRARY sign beside the deposit counter. Follow the passage to the two lifts and turn left through the glass doors. The centre turnstile opens on approach from either side. You can walk from reception to the reading hall and back without a scene change. The exit arrow leads to the nearer accessible door, which can be different from the one you entered.

## Evidence

The numbers below use the scene order of the official [SRMIST virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/). Each scene was inspected in all four horizontal directions as well as up and down. All rendered materials, campus pictures and lettering are drawn locally. The thumbnail is a render of the game scene.

| Scene | Details used |
| --- | --- |
| 218, UB Main Entry | A double door under the portico, polished wood surround, pale stone, green entrance mat and red pots with palms. The room starts inside this door. |
| 217, UB Lobby | The central desk curves in front of a glazed awards cabinet. A campus panorama, blue institute nameplate and square clock sit above. Tall cream piers have a diamond lattice, stepped capitals and dark lines around their marble bases. The ceiling has dropped borders, pendant lights and vents. The floor has pale veins and dark borders with small diamonds. Linked seats stand beside the two long entrance desks. |
| 219, Admission Area | The view back toward the entrance confirms the double-height hall. The admission desk sits under a lower ceiling with a dark top and base, two enquiry windows, blue signs and glazed panels bearing the letters SRM. Two metal lifts are visible nearby. |
| 220, terrace | The glass entrance from the red-tiled terrace leads to 007. The view back through the exit shows railings and greenery. |
| 007, Library Lobby | A double-height space uses honey-coloured wood columns and ceiling beams. Blue-grey bands cross the light tile floor. Upper glazing, connected seats, noticeboards, bins and a blue CENTRAL LIBRARY sign above the deposit counter identify the threshold. |
| 174 and 175, library entry | The lift foyer has a cream counter, storage cubbies and wooden card drawers beside the passage. Two lifts face glass doors with circular blue markings. The next view shows the bank of turnstiles. |
| 154–156, 178–182, library | Stacks, reading desks, study carrels, seat colours and columns informed the furnishing of the reading floor. |
| 160, ub canteen | The camera looks through glass doors towards the library lobby. A wide dining aisle separates orange chairs at round glass tables. Crossed metal legs, light tiled flooring, square light panels, ventilation grilles and dark-edged columns are visible. |
| 176, Ub canteen | An orange grid frames rows of packaged drinks above a brown counter. The adjoining juice stand has a fruit display. Red and cream Dairy Day graphics and SRMIST FOOD JOINT lettering run along the food counter. The right side has stacks of steel plates, a heated counter and glazed display. Footprint circles, pedestal fans and blue water bottles are visible. |

## Dimensions and limits

The model uses metres, with positive Y up. The main hall spans approximately 24 × 16 m under a 6.8 m ceiling. The admissions bay and library atrium share another 10 m of depth. The canteen spans approximately 13 × 19 m with a 3.09 m ceiling. The 0.76 m table height, 0.46 m seats and doorway scale provide visual references. These are estimates from panoramas.

The tour connects 220 to 007, which in turn links to the canteen and the lift foyer at 174. The group around 218, 217 and 219 does not give a continuous floor plan through to 007. The short passage between Admissions and the atrium is an interpretation. Interior distances between the two exterior doors are compressed. The library groups reading spaces and stacks on one accessible floor of roughly 22 × 24 m including the foyer. The model keeps the passage beside the deposit counter open and moves the glass turnstile leaves to let the player walk through. The lifts and service counters are scenery.

The overhead arrows and UB CANTEEN label help navigate this connection. The displayed campus illustrations, terrace backdrop, cabinet contents, counts of chairs and decorative details are representative. Unreadable menu items and prices, people and personal details are omitted.

## Walking and testing

The west exit is at local (0, 9.5) with entry facing negative Z from (0, 8.1). The terrace exit is at (5.958, −6.48) with entry at (5.958, −7.982). The library origin is at (23, −21.1). Both halves use the same ground plane and meet at X = 12, with about 3.4 m of walkable width after allowing for body clearance. The exit guide computes walking distances from both exits on a 16 cm grid. It checks sight lines against furniture and walls before suggesting a shortcut. The renderer hides the far half where the doorway geometry blocks the view.

Run `node tests/academic.mjs` to walk the route in both directions with the game controller, check both exit targets and visit the canteen. The test uses Chromium without WebGL and honours `CHROME_BIN`.
