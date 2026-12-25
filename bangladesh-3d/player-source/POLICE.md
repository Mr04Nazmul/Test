# Rupnagar • patrol asset assembly

The police car in the game is now `transport/motor/pickup.glb`; see `transport/motor/README.md`. What follows describes the parts used before it.

Blender 4.3.2. From player-source run `blender -b -P patrol.py` to regenerate patrol.blend and player/patrol.glb. Back up hand edits first. Parts share an origin for assembly in the game. Hide unrelated empties in the Outliner to edit a single part. To export hand edits use glTF binary with Y up, keeping node names and transforms.

Coachwork contains the pressed hood, wheel arch lips and fog surrounds. Wheel contains the tire, tread, rotor, hub and forked spokes. player/precinct.js mirrors it per side and mounts it on the existing suspension. The cab, doors, canvas, lighting and glass remain Three.js meshes. Models are original game designs, not verified replicas or official insignia.

Run precinct-views.py with Chromium, Playwright and the repository root served on port 3000. This renders fixed inspection angles in the game. precinct-test.py exercises the controller using simulated inputs. Neither measures real device performance. See ../patrol-review/ for the pickup views.
