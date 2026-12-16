# Amar Gram • nature pass

Based on Mr04Nazmul/Test 6dc08b3. The previous village, access routes, spawn, player rig, motion data, inputs and storage keys remain in use. Start with ?play or use ?village for the inspection camera. The quality selector is in player settings and persists separately in amar.nature.quality. Eco is still the optional reduced shader path.

## Rebuild
With Node 22.12+ or 24, run npm ci, npm test, node nature-check.mjs, npm run build and python3 -m http.server 3000 -d dist. Deploy the contents of dist at the desired path. In the repository's player-source folder run node restore-public.mjs before building. Public assets are included in the standalone zip. Python tests use playwright and Chromium at /usr/bin/chromium.

## Changes
- nature.js streams seeded 8 m grass, leaf and reed batches around the camera. Exclusion zones cover parcels and roads. grove.js passes the new tree clusters to both the renderer and Rapier. The north has compact terrain ridges reaching 18.73 m above the baseline. World edges remain ±500 m.
- world.js blends the existing photographic leaf litter, dirt and mud materials including tangent normals and roughness. GPU terrain buffers are released outside the visibility band. The CPU terrain arrays are resident for collision. network.js varies path edges, wear and dirt texture.
- sky.js uses a masked water mesh, seven pond depth profiles and river depth, projected scene reflections, animated slope, Fresnel and bed absorption. It simulates transmission through shallow water using the bed texture. It does not refract arbitrary submerged objects. Lower presets limit reflection refresh. Changes to air colour and clouds retain the time cycle.
- landscape.js adds understory ferns, mixed bank planting, coconut and banana groups, bamboo, hanging roots and orchard fruit. Mango, jackfruit and banyan styling shares broadleaf stock. These are approximations, not botanical scans. Far trees simplify to alpha foliage. Distant variation, tropical density, road margins, occasional clipping and light response still differ from the references.
- New geometry and shaders are project-authored. Existing PBR textures, fern and forest meshes retain the credits in ASSETS.md, VILLAGE.md and LICENSES. No paid asset or new motion asset. See DRIVE-LOCOMOTION.md for the pre-existing motion provenance and limitations.
- nature-live.py uses a clean test browser with a riverbank save position, real time, Eco, 640 × 360 and W. nature-shots.py uses the inspection camera for still images. nature-test.py checks the HUD and tile lifecycle. drive-test.py checks the existing motion controller. These tests do not establish performance on a physical phone.
