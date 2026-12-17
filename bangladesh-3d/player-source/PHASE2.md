# Floodplain review • development/village-materials

Baseline 8369880. Serve repository root on port 3000. Open /bangladesh-3d/phase2.html for matched cameras and /bangladesh-3d/?play for the existing player. The gallery compares the actual branch at checkout to the current build for road, rice and pond. The other views show the new build only. The Cycles crop study assembles linked plant models on a short sample bund. It is a separate asset inspection, not a game screenshot.

## Reproduction
Use Node 22.14 or newer in player-source. Run npm ci, node restore-public.mjs, npm test, python3 verify_alignments.py and npm run build. Serve dist in place of the game directory to try a rebuild. The review page and proof files live in the checkout. Blender 4.3.2 can regenerate the new library with blender -b -P floodplain.py and the crop section with blender -b -P section.py. Run from player-source with public restored. Retain the original Delta-Nursery.blend and Alignments.blend for Geometry Nodes and road curves. See repository HANDOFF.md for the earlier canopy pipeline.

The new fronds, brassica rosettes, mustard and field geometry are authored here. Shared texture credits and license terms remain in ASSETS.md, RIVERLAND.md, NATURE.md and LICENSES. The source photographs were used only for visual comparison.

## Evidence
Linux Chromium with SwiftShader, two CPU quota, no physical phone. Run python3 phase_views.py, python3 phase_access.py and RUN=final URL=http://127.0.0.1:3000/bangladesh-3d/ node phase-player.js. The latter sets a road position in an isolated test browser. See proof/phase-log.txt for measurements. The seven capture-mode views report milliseconds to draw and read back a single frame, draw calls, triangles and JS heap bytes. The player capture uses mobile viewport emulation. These measurements cannot establish sustained FPS.

The project audit and road control point and bridge checks passed. The existing house/shop entry test covered 198 thresholds and streaming covered 220 sites. Two new Rapier samples cross a bund and follow a road. Neither test exhaustively validates slopes, tree colliders or intersections.

## Visual gaps
The wet beds no longer appear white in the matched field view. The earthen edges, crops and wet tracks remain more regular than the reference. The aerial view lacks the density of the drone photos. Distant tree proxies can change silhouette or species. The new palms are assembled at runtime with Blender fronds. Bamboo remains runtime geometry. The mustard uses one tint for flowers and stalks. Small ditch strips and shader wet patches are visual. A complete drainage network, detailed erosion, all-species Blender replacement, matching distant LODs and hardware performance approval are outstanding. No main release.
