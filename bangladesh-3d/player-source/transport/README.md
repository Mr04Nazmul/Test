# AMAR GRAM • manual transport trials

This development branch builds on village f212bd0. Open the village route with
`?play&eco&transport=handcart`. Other test vehicles are `roadster`, `rickshaw`
and `van`. These isolated sessions spawn one vehicle near the bazaar. They
do not read or overwrite the village save. The standard player remains available
without the transport parameter.

Stop by the grips and tap the Bengali grip button or G. Push forward on the
joystick or hold W and steer with A/D. Release to brake. Tap again or press G
to stop and release. The player pushes the handcart with both arms and walks
alongside each of the other three vehicles. There is no seated driving mode.
Do not treat the standalone power tests as rider gameplay.

## Sources and licences

- Vehicle meshes, procedural details, materials and their generation code were
  created for this project using the supplied references. No reference photos
  are embedded. Blender 4.3.2 was used. From player-source run
  `blender -b -t 2 -P transport/build.py -- /tmp/manual`. The editable file
  groups meshes by pivot and material. Rerun the generator for part-level edits.
- The data used in this project was obtained from mocap.cs.cmu.edu.
  The database was created with funding from NSF EIA-0196217.
  Subject 81, take 05, push heavy object. Bruce Hahne's BVH conversion.
  Source https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/data/081/81_05.bvh
  Permission for research and commercial use is documented in
  CMU-READMEFIRST.txt lines 171–184. No raw BVH is bundled.
  Generate joint markers with `node transport/markers.mjs /tmp/81_05.bvh /tmp/push.json`.
  With Amar decompressed to /tmp/a.glb per DRIVE-MOTION.md run
  `blender -b -P retarget.py -- --cart /tmp/push.json`. The push take is blended
  on the torso and arms for the handcart only. Walking uses existing project
  clips, plus IK corrections for hand contact. The inherited Pedal clip is unused.
- Existing map, character, motion and library notices remain in ASSETS.md,
  DRIVE-MOTION.md, DRIVE-LOCOMOTION.md and LICENSES. No new audio is bundled.

## Validation and limitations

From player-source install dependencies with npm ci. The downloadable source
ZIP includes public assets. For a Git checkout use node restore-public.mjs.
Build with npm run build. Serve dist using HTTP.

- Run node transport/check.mjs for the actual loaded mesh bounds and pivots.
  See proof/dimensions.txt (width, height, length and minimum Y, in metres).
- Run node transport/rig-test.mjs for a flat Rapier fixture. Sixteen cases
  cover contact, throttle, brakes, 65 kg ballast, three surface settings and
  a wall. See proof/rig.txt. Speed is m/s at 2 s, error is the absolute
  difference in metres between integrated wheel travel and chassis travel,
  brake is stopping displacement in metres, wallGap is body-origin distance
  to the wall centre. This test does not certify arbitrary map collisions.
- Run node transport/run-test.mjs for the powered fixture. proof/turns.txt
  columns are vehicle, ballast kg, grounded wheels, resting height, speed
  after 4 s, forward distance, wheel travel, lateral displacement after
  turning, final speed, final height. Fixed timestep 1/60 s.
- Run python transport/check.py http://localhost:3000/ /tmp/result.jpg handcart
  for a Chromium game sample. Repeat with the other IDs. Per-vehicle JPGs and
  logs are from development runs, before the final tyre collision and hand
  orientation changes. The samples step the simulation and cannot measure FPS.
  Each array gives feet position, ground, grip blend, wrist error, peak wrist
  error at full grip, vehicle position, signed speed, wheel contacts and push
  state. Wrist distance to an IK goal does not measure finger contact.
- Run python transport/record.py http://localhost:3000/ /tmp/live for the
  continuous canvas test. The HTML touch overlay is visible in the screenshot.
  No physical phones were tested.

These are early assets with colour-based PBR materials. Detailed weathering,
complete frame contact, foot planting and grip fidelity still need work.
Tyres use ray contacts and simplified compound colliders, with balance assist.
Ballast is a fixture parameter, not inventory. Wet mud is a test surface.
No boarding, riding, powered vehicles, additional carts, boat controls, new
swimming, fare, cargo, ownership, vehicle sound or vehicle save system ships here.

### Final handcart run (89cdf6f)

Chromium 720×405 landscape touch emulation, Mesa llvmpipe software rendering.
First frame at 26.72 seconds. 47 application frames in 55.46 seconds (0.85 FPS),
162,462,871 bytes JS heap at the end. The continuous MediaRecorder WebM
contains 38 decoded canvas frames at 486×273 before adaptive resizing. It
omits HTML controls and is very choppy. The screenshot shows the HTML
overlay while pushing. The script tapped grip, held the joystick, dragged
the camera with a second pointer, cancelled touch and tapped release. It
verified entering and leaving the grip state. This is not a mobile FPS result.
