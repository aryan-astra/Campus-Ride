# T. P. Ganesan Auditorium

From the forecourt, climb the steps to the right of the globe. The third glazed bay right of the centre leads to the rear landing in the walkable hall. Turn towards either illuminated aisle. The two stairways beside the stage have steel rails. Both lead onto the wooden platform. To leave, return to the green exit sign in the middle of the rear wall.

## What the tour shows

The reference views are from the [SRMIST Kattankulathur virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/index.htm). Numbers match the local panorama browser.

| View | Details used in the model |
| --- | --- |
| 009, exterior | Globe and raised forecourt in front of the auditorium. The playable connection uses one of the glazed entrance bays. |
| 222, facing the stage | Blue seats with dark numbered shells, burgundy seating towards the front, a cream panelled stage edge, pale proscenium with blue lettering, dark curtain and suspended speaker arrays. |
| 222, side and rear views | Narrow spaces between rows, black armrests, blue piers, small white-framed windows, warm lower wall panels, white acoustic tiles, paired doors and a shallow ceiling ridge. |
| 223, looking into the hall | Two stepped aisles dividing the three seating banks, a flat polished floor between the audience and stage, ceiling light reflections and repeated vents. |
| 223, facing the wings and curtain | Pale boards, a small position mark, a floor hatch, stainless handrails, a low desk to one side and the folds of the dark blue curtain. |
| 223, upward | The letters “LEARN. LEAP. LEAD” above the opening, flanking round emblems, a scalloped valance with gold edging and downlights. |

## Scale and interpretation

Seat spacing, stair heights and room dimensions are estimates based on visible doors, chairs and sightlines. The model has 28 rows of 52 individual chairs. Nine front rows sit on level flooring. Nineteen rows rise behind them. The count of 1,456 is specific to the model and does not state the building’s capacity. Small seat markings follow a regular sequence for readability. The two round emblems are simplified.

The game connects the exterior landing directly to the rear of the hall. No lobby, backstage rooms or side door destinations are inferred. The side doors are decorative. Seats are collision objects and the player can walk between the rows. The stage is 1.38 metres high and the back landing is about 4.07 metres above the lower floor. The camera follows the visible stairs, easing over each leading edge.

[The auditorium module](../src/auditorium.ts) builds the hall from instanced geometry and textures drawn in code. The fabric has a folded mesh. The floor shader projects the ceiling light grid across the wood and stone. The preview in the room selector is a render of this scene. No photographs, visitors or audio from the reference panoramas are embedded in the room.
