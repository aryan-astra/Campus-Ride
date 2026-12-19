# Tech Park

Both front doors open into a shared lobby. From the left door, walk straight ahead to the computing lab. From the right, walk straight ahead to the lecture hall. To visit both, walk back into the lobby and cross in front of the benches. The green signs mark two exits. Follow the exit arrow and press E or use **Step outside** at either door to return to that side of the landing.

## Visual references

These numbers correspond to views in the [SRMIST virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/index.htm) and the game’s photo viewer.

| Views | Details used in the model |
| --- | --- |
| 006 and 011 | Podium steps, framing in yellow and a glazed front entrance |
| 010 | Tall cream columns with stone bases, dark red and black bands in the pale stone floor, dark tiled wall with white lettering, row of linked benches, upper gallery, security desk and gates |
| 013, 015 and 023 | Workstations, window benches, computer displays and teaching area |
| 039 and 041 | Rows of desks on tiers, upholstered chairs, white ceiling grid, curtained stage and lectern |

The photographed rooms are separate viewpoints. They do not establish room dimensions, floor numbers or a direct passage between the two teaching spaces. The game places both rooms behind the lobby and aligns the top lecture tier with its floor. Door labels, aisle widths, window views and the two connections are interpretations for navigation. The gallery and closed side doors are scenery.

## Movement checks

Run `node tests/campus-routes.mjs` in the project directory. For each Tech Park entrance, the test walks forward into the corresponding room, crosses to the other room and follows the exit arrow back to the opposite front door. One path also checks the height of the landing in front of the lecture stage.
