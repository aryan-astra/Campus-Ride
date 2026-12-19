# Survey and material notes

The base layer in [map.json](../src/map.json) is derived from [OpenStreetMap](https://www.openstreetmap.org/#map=17/12.823/80.044), © OpenStreetMap contributors, under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Attribution and license apply to the map database including edits. The local tangent approximation uses (longitude − 80.044) × 108561.088 for east and (12.823 − latitude) × 110628.985 for south. Road widths are estimated by class. The 1.90 × 1.175 km extract covers the campus and some surrounding streets. Footprint and level coverage is incomplete.

[SRMIST's virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/index.htm) provides visual reference, including Arch Gate, the two landmark roundabouts, landscaped medians, University Building, Tech Park and residences. A local media cache is for private review only. Rights remain with the source. The panoramas are photographic viewpoints, with their own links and orientation, separate from the free movement in the geometric model. Neither the panoramas nor their hotspot distances establish surveyed dimensions.

The supplied YouTube IDs were ugeeLAtrO1Q, epDmv9K4MQY, loO74CXsF6E, 4c7Ob4pDYMQ, yG6pxy37S5Y, pGzfu3gM2Dw, 429g6egV934, 8gdRQmue4rY and oeC6dJsBsKw. Direct requests and yt-dlp returned HTTP 403. These URLs did not supply video data. The seven later MP4 uploads were reviewed across their runtimes with higher-resolution detail views, full audio analysis and a frame-change scan. The [footage review](review.md) records the actual coverage of each recording and how source timestamps were checked. Their titles and content are the basis for these observation logs. No correspondence between particular upload files and YouTube IDs was assumed.

- [SRMIST 2023 film](campus2023.md)
- [Full campus walkthrough and student life](student-life.md)
- [Main campus and landscape](maincampus.md)
- [Adhiyaman](adhiyaman.md)
- [First-year boys' hostel, Malligai F](firstyear.md)
- [Oori](oori.md)
- [N Block](nelson.md)

The [STRADA driving demo](https://strada-passo-sera.lexn8.chatgpt.site/) provided a visual and technical reference for scalable rendering, directional lighting, glass and surface detail. During a browser test I accelerated from a standstill to 8 mph, steered and switched cameras. The close rear view informed the speed-dependent chase distance and camera controls in Campus Ride. The demo’s code, models, sounds and images are not included. Campus Ride uses custom shaders, procedural scenery, a modeled bicycle and a [licensed glTF car](../src/vehicle/CREDITS.md).

See the [Java reference notes](java.md) for the stall names and lane arrangement. The photo materials used in private builds are derived from SRMIST tour images. The [cache guide](tour.md) explains their provenance and restoration.

Ground and sky use compressed versions of CC0 textures from Poly Haven, [Asphalt 04](https://polyhaven.com/a/asphalt_04), [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02), [Grass Path 2](https://polyhaven.com/a/grass_path_2) and [Belfast Sunset Pure Sky](https://polyhaven.com/a/belfast_sunset_puresky) and [Kloofendal 38d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky). Mulish and Barlow Condensed are distributed under the SIL Open Font License through Fontsource. Lucide provides the interface icons.
