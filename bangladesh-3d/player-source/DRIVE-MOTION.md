# Amar motion review

Build from player-source with Node 22+, npm ci, node restore-public.mjs and npm run build.
Serve dist at port 3000 and open /?play&motion. The original viewer and legacy
player remain accessible. This review uses a separate save key. WASD or stick
moves, full stick or Shift runs, Space or the arrow jumps. Drag to orbit.

## Input manifest

All source files below came from the owner's Drive. Only the animation curves
adapted to Amar and selected configuration values are included here. No donor
model, GTA archive, game executable or original source ZIP is bundled.

* Main Player main_player_lod0.glb SHA256 7523f1ab96bc11fb15dcf5ce7218c626e8588656de477719184ac6b948ad908a.
  Group 1 describes its gait as analytic. No claim of motion capture.
  Original character and motion supplied by the project owner for this work.
* main_player_physics.json v1 and main_player_gait_measurements.json
  supply mass, speed, stride, gravity, step, slope, jump and IK settings.
  Amar stays at 1.70 m. The donor is 1.72 m. Use numerical fields because
  its prose notes refer to another character.
* BU-Rejected-Source.zip SHA256 591279042d3f603559093f956d767e63bb2de57f4234e6c047c61990da813747.
  Adapted main.js velocity response, velocity-facing turns, speed thresholds and
  blend timing to the existing Rapier kinematic capsule and Three.js mixer.
  Use the Main Player measurements instead of the older demo speeds.
* common.rpf SHA256 e0b12d03e52345d3795a4fa5538686f8a2afe708462887f9f3331069a74f322d.
  Player capsule clearance measurements in pedbounds.xml informed the standing
  and running radii, growth speed and probes. The NaturalMotion behavior
  definitions are metadata. No Rockstar engine is included or executed.
  Original rights remain with respective owners. No additional license for
  redistribution of original Drive materials is asserted.

## Rebuild animations

Place the owner-supplied Main Player GLB at /tmp/mp.glb. Decode ../Amar.glb
with gltf-transform copy ../Amar.glb /tmp/a.glb. Run blender -b -P retarget.py
with Blender 4.3.2 from here. This writes Amar.blend and player/motion.glb.
drive_motion.py evaluates donor joints at 30 Hz. retarget.py transfers
directions to Amar's existing links, preserving the destination bone lengths.
The runtime GLB includes all twelve clips. Idle, Walk, Run, Jump and Land
are connected. Other clips need contact and interaction work. No new swim,
ragdoll, facial or prop behavior is validated. No CMU clips in this review.

## Testing

Run python motion-test.py with Python Playwright and Chromium installed.
It drives the built application in capture/logic mode for deterministic
physics and touch tests. It uses a temporary fixed crate collision fixture.
This is not a real-time performance measurement. Visual inspection of isolated
poses cannot establish smoothness, foot locking or physical phone performance.

Chromium SwiftShader 640x360 mobile emulation with a 60 Hz simulation step
measured capsule height 1.700 m, walk 1.291 m/s, run 2.606 m/s, jump apex
1.042 m, landing height delta 0.0015 m, fixed obstacle gap 0.020 m.
Radius changed from 0.25 to 0.45 m and back. Second jump rejected.
Two touch pointers moved the stick and camera concurrently, cancellation
cleared the stick. No physical device measurements. Static pose checks showed
arms close to the hips and fingers spread during the gait. Retargeting does
not transfer individual finger curls or facial curves.
