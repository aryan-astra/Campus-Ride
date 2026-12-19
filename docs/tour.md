# Campus photo tour

The viewer uses the [official SRMIST virtual tour](https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/index.htm) for Kattankulathur. The source player identifies its export as 31 January 2022. Some buildings, signs and roads may have changed.

## Controls

Choose **All scenes** and search by name or three-digit number. Search for `audio` to find narrated scenes. The photo cards along the bottom follow the original tour links. Scroll or swipe the row to reveal more destinations. The return arrow goes back one scene. **Back to ride** closes the tour.

Drag or use the arrow keys to look around. Pinch, use the mouse wheel, or press + and − to zoom. The compass button and Home key restore the initial direction. **Listen** plays a scene’s narration when available.

## Media and permissions

The photographs, voices and other material belong to their respective rights holders. The source site offers public viewing. We found no open redistribution license. Keep a local cache for authorized private viewing only. Obtain the necessary rights before sharing a build that contains the media. Vite copies files under `public/` into `dist/` when building, even if those files are excluded from version control.

The viewer starts with six 512 × 512 preview faces per panorama. With the optional HD cache, the visible faces sharpen as you look around. A missing or unreadable HD image leaves its preview in place. The official site also offers multiresolution streaming tiles, separate photo albums, video clips and background music. The viewer links there if a panorama cannot load.

## Restore a private cache

For previews and narration, use Python 3.9 or later with its standard library. Run from the project root. The first command checks local files offline. The second uses network access to restore missing or invalid media. This takes roughly 80 MiB plus the source indexes.

```sh
python3 tools/cache-tour.py --check
python3 tools/cache-tour.py
```

The basic check reads JPEG signatures and end markers and recognizes MP3 headers. It does not decode the media. The script skips valid files and verifies the order of the upstream index before writing. If the published index changes, compare it with [the scene catalog](../src/atlas.json) before updating the expected digest. Repeating a command resumes an interrupted download.

The default destination is `public/tour/`. Run `npm run build` after restoration to update the packaged copy. For an existing local build, `python3 tools/cache-tour.py --dest dist/tour` writes previews and narration beside the built HTML. Keep the `tour` folder next to that HTML. Browser policies may block local files. In that case, use the project's development server.

### Optional high-resolution faces

For sharper views when zooming in, install [Pillow](https://pillow.readthedocs.io/) in your Python environment. Use `--hd` to restore previews, narration and the six single-image VR faces for each scene. Allow about 700 MiB extra for the private cache and the same again for a local build. The second command verifies both levels offline.

```sh
python3 tools/cache-tour.py --hd
python3 tools/cache-tour.py --hd --check
```

The published index lists 2048 × 2048 `vr2gen` faces for 289 scenes. Scene 211 provides 1536 × 1536 `vr` faces. The script checks the dimensions and compares reduced copies against the corresponding previews before replacing files. It makes at most three concurrent requests and pauses all downloads on HTTP 429 or 503, honoring `Retry-After`.

Vite records the available files under `public/tour/hd/NNN/` at startup. After a partial or full restore, restart the development server or rebuild with `npm run build`. Adding new HD files directly to `dist/` will not update this list. The viewer reads only local files, prioritizes the center of the view and cancels pending requests when you leave a scene.

With Chromium and the project dependencies installed, `node tests/tour.mjs` exercises the viewer using generated images. It needs no private media.

## Optional photo textures in the 3D scene

Run these commands after caching the tour, including the HD faces, and before starting Vite. Install Python 3 with Pillow, Bash, curl, ImageMagick 7 with WebP support and FFmpeg with the v360 filter. Restart Vite after generating the textures.

```sh
bash tools/arch.sh
bash tools/hostel-shop.sh
python3 tools/facades/build.py
python3 tools/java/generate.py --fetch
```

The game projects selected pixels from the Arch Gate back face in scene 079 onto the modeled tower walls, arch spandrels, seal and lintel. Separate perspective transforms rectify the paving and the stone flower on the west approach in scene 199. See the [University Building reconstruction](university.md) for the lobby and adjoining spaces.

At the library, the red flower tile comes from a crop of the downward face of scene 220, outside the capture rig. The information board comes from the back face of the same scene. The entrance paving uses a section of the right face of scene 253.

The [shop near Mullai](firstyear.md) uses a 384 × 384 WebP atlas assembled from the left face of scene 270. Its five samples include two fascia boards, two menu cards and a freezer decal. They exclude the doorway, people and trees. The [script](../tools/hostel-shop.sh) needs the cached 2048 × 2048 face at `public/tour/hd/270/l.jpg`.

The reflection probe uses tree canopy, sky and the library from scene 241 above head height with a neutral lower hemisphere. This is an approximation of the reflected surroundings. The [façade worksheet](../tools/facades/README.md) and [Java notes](java.md) describe the other photographs. This work does not recover an exact 3D survey from the videos. Shapes, repeat counts and dimensions are reconstructed where the image lacks depth or scale.

The private texture outputs under `public/tour/` are excluded from Git. Vite embeds them in the built HTML, even if the adjacent viewer media are removed later. Rebuild from a clean checkout for the procedural version.

## Source mapping

- The catalog preserves the order of 290 panorama labels in the source locale file. The scene number is the one-based position in the array. Generic filenames have descriptive names based on the photographs, signs and adjacent scenes. These names are editorial and may differ from current campus signage.
- Each panorama has six files under `tour/cubes/NNN/`. The horizontal faces are `f.jpg`, `r.jpg`, `b.jpg` and `l.jpg` in clockwise order. The top and bottom faces are `u.jpg` and `d.jpg`. Initial yaw is relative to the front face. It is not a compass heading.
- There are 640 distinct directed connections. Repeated hotspots to the same destination share one card. The 54 scenes without outgoing links remain accessible from the directory. Some source scenes show different views of the same room.
- The 32 narration IDs come from the tour playlists, including the source’s mobile playlists. Files live under `tour/MediaAudio/NNN.mp3`. Background tracks 008 and 034 have no scene mapping and the restore script skips them.
- The source exposes no GPS position for individual panoramas. The ride’s nearby photo suggestions use approximate landmark associations. The tour photographs depict fixed viewpoints. Moving between them does not move the rider.
