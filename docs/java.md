# Java Food Court / Java Green

This is a walkable reconstruction inside [OpenStreetMap way 188582617](https://www.openstreetmap.org/way/188582617) at SRMIST Kattankulathur, on the north side of MG Road. East is +x, south is +z, in metres. The approach runs from around (53, −13) north through the planted entrance to the court at (53, −22). The previous generic solid building would have closed the whole courtyard. The new layout reserves the area for pedestrians and uses smaller rectangles for stalls, seats, planters and partitions. Four gaps lead through the screened dining hall. The western one is under the Foodking awning around (48, −33.5).

## Evidence and reconstruction

| Reference | What informed the scene |
| --- | --- |
| SRMIST virtual tour, JAVA Mahatma Gandhi Road scene 248, right face, and Java album image 2 | The opening faces the street. A low rail, cone and yellow shelter sit to the left. A palm and tall trees rise over white curb planters on the right, near a partly visible Yuris Foods sign. The brightly painted low wall of a red-roofed hall is visible straight ahead. |
| Java album images 0–1 and official Java clip 00:06–00:10 | The mural, wire screening above a low wall, Sunny Days shutter, shaded paver court, Amul beside the red Latha shop, tree wells and bins. |
| Official Java clip 00:10–00:22 | The narrow lane has a raised strip below a projecting metal canopy. Sharjah, Biryani House, Chocomans and Nutty are visible beside a Google Food Park sign. Opposite are the tile mosaic, screened hall and service opening. |
| Supplied Main Campus tour 02:24–02:33, 02:54–03:09 | A newer yellow Amul sign with blue display case, hanging ice cream adverts, paired waste containers, red Latha fascia, tree shade and distant Zinger. This version of Amul takes precedence over the earlier blue sign. |
| Main Campus 03:09–03:26 and official School of Management panorama 264 | The Foodking awning, red chairs, exterior bench, mesh and terracotta roof, with blue glazing and yellow parapets beyond. This sightline informed orientation relative to the School of Management. |

The mapped polygon locates the court, but does not resolve individual walls. Counter spacing, the exact compass bearing of the two lanes, tables and serving interiors are estimates. The stall mix combines footage from different visits. Latha retains the older supermarket fascia. The angled sign, notice and menus are simplified for legibility. A second pass against 248r and the wider Java album image 2 put the sign back behind the right-hand trees, replaced the flowers with hanging green foliage and added the rounded bed, yellow latticework, standing notice and longer low rail. Seating and support details are reconstructed where hidden by people or walls. There are no bystanders or portraits. The open hall and lanes can be explored on foot. Staff-only space behind counters is closed.

## Optional local photo details

The game works from the original painted materials alone. For local viewing, eight close crops from the official [SRMIST virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/) can replace selected painted textures. They show five signs, a pastry display, the low wall mural and a mosaic. The script verifies the exact source files before applying the crop coordinates. It uses Python 3 with Pillow and the ffmpeg executable. From the repository root run either command before starting Vite or building.

```sh
python3 tools/java/generate.py --fetch
python3 tools/java/generate.py --source /path/to/local/java
```

The second command expects the official Java album photos as 0.jpg and 1.jpg and the Java movie as java.mp4. See the source names and checksums in the script. The atlas at public/tour/java/details.jpg is gitignored. A private build made while it exists embeds it for offline use. The reference photos and movie remain with their original rights holders. Omit these assets when creating a build for redistribution unless you have permission.
