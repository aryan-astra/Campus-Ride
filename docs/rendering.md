# Campus Ride graphics checks

**Auto** uses recent frame times to adjust the pixel count and the detail level. The browser starts at Low with software rendering, Medium with a coarse pointer, and High otherwise. Sustained slow frames reduce the resolution or detail. Sustained fast frames restore them, up to High. Select Ultra manually under **Esc** for the largest rendering budget. Keep hardware acceleration on.

## Scene complexity

These measurements use revision `6af6941`, a populated private photo cache, a 1280 × 720 viewport and the chase camera. Each row is the mean of 26 destination poses. The two vehicle runs at four levels cover 208 views. Draws and triangles estimate submissions after frustum and distance culling. An instance batch can contain triangles outside the visible frame.

| Vehicle | Level | Main draws | Main triangles | Shadow draws | Shadow triangles | Most main triangles at one stop |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Bicycle | Low | 91 | 174,582 | 0 | 0 | 308,570 at Java |
| Bicycle | Medium | 104 | 219,863 | 53 | 112,288 | 389,352 at Chola Statue |
| Bicycle | High | 117 | 258,837 | 53 | 124,325 | 456,520 at University Building |
| Bicycle | Ultra | 127 | 297,681 | 54 | 140,344 | 560,137 at Arch Gate |
| Car | Low | 124 | 266,750 | 0 | 0 | 403,236 at Java |
| Car | Medium | 138 | 312,913 | 49 | 105,780 | 482,012 at Chola Statue |
| Car | High | 151 | 352,715 | 49 | 118,036 | 550,928 at University Building |
| Car | Ultra | 161 | 392,480 | 50 | 134,524 | 654,696 at Arch Gate |

The estimate covers the main view and, on a moving frame, the directional shadow map. Baked shade remains on Low. The parked car changes to a lighter mesh at a distance of 13 m. Its simplified geometry also casts the car shadow near the camera.

The script uses the production world and camera with WebGL submission disabled. It omits wet reflections, post-processing and the HUD. Texture bandwidth, shader cost, overdraw, startup and frame time require measurements on the target device. The graphics menu reports the current draw resolution and a recent frame-rate estimate.

## Reproduction

Run these from the repository root after installing the dependencies. Set `CHROME_BIN` if Chromium is outside its default path.

```sh
node tools/draw-costs.mjs
node tools/draw-costs.mjs --car
node tools/draw-costs.mjs --quality=2 --view=chase,cockpit,aerial --json
```

For a visual comparison, use the same camera and time of day. Try the Arch Gate approach on Ultra and the Java lane on Low, then re-enable Auto. Pause to compare the reported pixel counts. The [browser tests](../tests/browser.mjs) exercise the quality controls, vehicle switch, route selection and phone layout with Chromium software rendering. Browser tests run on shared CPU cores and cannot predict performance on a phone or gaming GPU.
