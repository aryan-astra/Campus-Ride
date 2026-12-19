# Nalan Block dining hall

From the brick lane west of the hostel mess, take the central steps or either of the terracotta ramps. The door under the blue sign leads to the dining room. The broad centre aisle and crossways run between the seating banks. Return through the same entrance under the green exit sign.

## Why this location

The [official SRMIST virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/index.htm) connects the hostel precinct to the hall. Numbers and face letters below refer to the [local tour catalogue](tour.md).

- Aerial 078r shows the mural on the Sannasi end wall and the taller residential blocks opposite. Scene 281b shows the mural beside the tree-lined walkway.
- Scene 284 links 281 and 280. In 284b the blue **NALAN** blade sign sits just before the gold fascia. Scene 285f shows the opposite ramp and the same scrollwork. In 285b a sign reads **SANNASI C-BLOCK** beside the cycle parking.
- Scene 280 links 284, 285 and dining hall 196. Scene 196 links back to 280. Scene 195 has no direct link, but the tables, floor markings, framed pictures, distinctive ceiling stain and serving area agree with 196.
- [OpenStreetMap way 1443283733](https://www.openstreetmap.org/way/1443283733) is the nearby three-level Sannasi Hostel Mess, immediately east and south of mapped C Block. Its name and use support the placement. The panorama links establish the neighbourhood and the connection between the entrance and hall. They do not identify a mapped polygon or surveyed door position. The model uses the west wall to face the hostel lane.

## What was reconstructed

| Views | Details |
| --- | --- |
| 280r, 280b, 284b, 285f, 285r | Gold scrolls and rosettes on white plaster, triangular end panels, amber railings, red-brown ramp tiles, black stone, front steps and shutter housing |
| 284r, 285b | White curved louvres, red pipework and rows of windows beside the entrance |
| 195r, 196r, 196l | Slender steel table supports, brushed worktops, red moulded chairs, yellow cards and red tape squares on the polished floor |
| 195b, 196f, 196b | Cream beams and square columns, dark skirting, amber chip panels, framed pictures, blue insect traps, a service trolley and a broad main aisle |
| 196u, 196d | Three-blade ceiling fans and veined dark floor tiles |

The model uses an estimated 12.8 m roof deck, four 17 cm steps and a 68 cm landing. The two ramps each cover 8 m along the façade. The west door is at local X 36.445 m, Z 177.332 m. The dining room uses a separate 50 × 36 m floor plan, compressed to leave room for other uses within the mapped footprint. Seat count, notices, dimensions, lighting, the doorway treatment and the exact service layout are interpretations. Only the dining floor is accessible. All geometry and textures in the new hall are generated locally.

## Movement and rendering

The central and side aisles connect to the entrance between kitchen and service areas. Tables, chairs, piers, walls and the cart constrain walking. The chair shells, steel furniture, lighting and other repeated objects use instanced geometry. Fans share a rotating blade batch. Floor and tabletop highlights follow the camera.

Run `node --experimental-strip-types --test tests/steps.test.ts tests/walk.test.ts` to check the approaches, ramp clearances, stair heights and entrance alignment.
