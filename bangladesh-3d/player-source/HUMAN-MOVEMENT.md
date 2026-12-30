# Human movement: state, limits, sources

Working checklist for the "Complete Realistic Human Movement" brief. Update it as work lands.
"Done" means it runs in the game and is covered by `check-movement.mjs`, `check-rge.mjs` or inspected frames.

## How it fits together

| File | Job |
|---|---|
| `player/body/captures.js`, `captures.bin` | Recorded motion as rotations from the T-pose, so any Mixamo-named rig can play it |
| `player/body/momentum.js` | Friction-limited starting, turning and stopping; surface grip dry and wet |
| `player/body/footwork.js` | Captured hard stop, jump wind-up, landing compression, slope pelvis, stagger, sitting on the ground and on benches |
| `player/body/scale.js` | Stepping over, hopping, hurdling, climbing over and climbing up: recordings fitted to the obstacle, limbs that bear weight on real points, hips carried by them, free fall in the air, joint speed limited |
| `player/vault.js` | Measures the obstacle ahead and the way past it; finds something to sit on |
| `player/body/skeleton.js` | Ragdoll segments, joint ranges, ball joints and hinges |
| `player/body/flesh.js`, `player/rge/volume.js` | Skinning that keeps limb volume; muscles that swell and settle |
| `player/body/joints.js`, `joints.bin` | How the bones hold the player's skin and shirt, worked out by `bake-joints.mjs`; drawn by `volume.js` |
| `player/body/room.js` | Keeps hands, elbows, knees, feet, forehead and trunk out of walls, posts and furniture around him: his arms fold in front of the chest before they meet a wall, his feet see the edge of a step and go over it |
| `player/body/solid.js` | His own body is as solid as a wall: no thigh goes up through the belly, no elbow, forearm or hand through the ribs, and a hand gets from before him to behind him round his side |
| `player/body/ground.js` | The ground is hard: sitting, falling and getting up, no foot, knee, hand, elbow or hip goes into it. When a leg can fold no further the hips come up; a foot is not put up on something low right beside the hip |
| `player/body/anatomy.js` | Last word on every pose: elbows and knees fold to their own side only and no further than flesh lets them (147 degrees), wrists, forearms, feet and shins stay inside human ranges |
| `player/body/inertia.js` | Limbs have mass: no joint changes speed at once or turns faster than a man can turn it, the hips never sink faster than gravity |
| `player/body/grip.js` | Palm, wrist and fingers on bars, oars, boxes and tools; how a thing lies in the hand; keeps a hand on what it holds after the body has settled |
| `player/body/clasp.js` | Fingers that fold joint by joint until their own skin lies on the thing, and a thumb that looks for its place across from them |
| `player/body/bearing.js` | What he has with him on foot: small goods held in front, larger ones in a string bag that swings, the fishing rod in both hands |
| `player/drive-player.js` | Riding, rowing, pushing, carrying and work poses; walking with something in the hands uses the normal captured walk |
| `player/body/living.js` | Breathing, sweat wipe, dusting off, yawn, stretch, wave, hands on knees |
| `player/body/rise.js` | Getting up from front, back or side at a place with standing room; on a slope the hips rise with the ground under his feet, and the pelvis tilts back in the squat. Lying more on his side than on back or belly he gets up from that side; otherwise over the shoulder that takes no leg through the ground |
| `player/impact.js` | Ragdoll with protective reflexes, for the player and villagers |
| `player/controller.js` | Paces, trips, slips, collisions, limp, ground rest |
| `transport/mount.js` | Getting on and off cycles, rickshaw and van, step by step |
| `transport/cabin.js` | Into the police car and out: door, running board, seat, wheel, across the seats if there is a wall |
| `transport/aboard.js`, `transport/boats.js` | Into the boat from the landing or out of the water, taking up the oars, and out again |
| `transport/lift.js` | Setting a fallen cycle, rickshaw or van up again: he crouches beside it, takes the frame in both hands, brings it up on its wheels and steps in as it rises |
| `transport/figure.js` | Puts the figure into a pose given in the frame of a vehicle; `transport/way.js` finds the way round it on foot |
| `transport/ride.js`, `player/villagers.js` | Thrown rider, villagers hit by a cycle |

Rebuild the captures with `node bake-captures.mjs <folder of CMU .bvh takes>`.
Check a served build with `node check-controls.mjs <url>`, `node check-movement.mjs <url> [gait|climb|hold|grip|falls|body|ride|car|boat|skin|room|floor|indoors|hung|upset|pinned|whole|shallows]` and `node check-rge.mjs <url>`.

## Checklist

| # | Area | State |
|---|---|---|
| 1 | Idle body language | Done: breathing, weight shift, looking round, hair, shirt, sweat, hands on hips, yawn, stretch. Missing: blinking (see 12), reacting to sounds |
| 2 | Walking | Done: motion matching over the whole takes of one recorded man (ACCAD Male 2): his own starts, stops, turns and uneven steps, 1.4 m/s (`player/body/locomotion.js`). His whole body is used, not one man's legs under another's chest. `bake-locomotion.mjs` then gives him the bearing of a tough man without touching the timing: the pelvis turns at 35% and tips at 20% of what was recorded, the chest and shoulders turn at 120 to 150% but lean from side to side at 20%, so the waist stays firm, chest up, arms 8 degrees further from the ribs, feet about 13 cm apart with toes out. The toes bend, so the ball of the foot stays down while the heel lifts and the leg pushes off (`player/body/sole.js`). The hips ride as high as the carrying leg holds them and settle from leg to leg like a mass on a spring; the head swings into a turn with its own weight. Shoulders, back, arms and head hang on springs thrown by the real acceleration of their joints (`player/body/bones.js`). Stairs and steep ground, very slow steps, limp and strafing use the earlier loops; slow, normal, limping, backwards and sideways (⇆ button or X), planted feet. The supporting knee is nearly straight and the trunk upright. The stick alone always walks; only the shoe button or Shift runs. Missing: a separate heavy-load gait. Side steps still slip a little |
| 3 | Jog, run, sprint | Done: all running, with its starts, turns and stops, comes from the faster of the two ACCAD men (Male 1), whose steady run at 4.8 m/s has a real flight phase. Two whole strides of it are joined end to end, the two legs brought closer to each other because his markers sat unevenly, and for full speed the steps are 13% longer and played about 10% quicker, since this figure is a fifth smaller than he is. Trunk 5 to 7 degrees further forward and elbows 13 degrees more bent than recorded, pelvis tipping at 20% and turning at 45%, feet landing about 5 cm apart instead of on one line. In the game at 5.3 m/s: 3.5 steps a second, neither sole on the ground 60% of the time, hips rising and falling 9 cm; gradual build-up, stamina, hands-on-knees recovery |
| 4 | Stopping | Done: distance grows with speed, captured braking steps, wet slip |
| 5 | Turning | Done: head, shoulders, then hips; brakes before a reversal; lean. Turns of 45 to 180 degrees come from recorded ones |
| 6 | Active ragdoll | Done with motors, protective arms, limits. Joint limits and limb inertia now also act on every ordinary pose, not only on a falling body (`anatomy.js`, `inertia.js`). Shoulders, hips, spine and neck are ball joints with human ranges; knees and elbows are hinges. No partial-body ragdoll beyond the earlier upper-body springs |
| 7 | Falls | Done: trip, wet slip, wall, height, cycle crash, shoved villager. Missing: falling down stairs as its own case |
| 8 | Getting up | Done: limbs rest on the ground while rising, also between furniture; front, back, side, room check, limp, dusting off |
| 9 | Jumping and landing | Done: captured standing and running jumps, compression by impact speed, fall from height. Missing: landing roll |
| 10 | Foot and hand IK | Feet done on ramps and steps. Stairs are run up without tripping. Hands: see "Hands" below. Missing: hands on walls and rails |
| 11 | Everyday activities | Sit on the ground, wave, eat rice by hand, tea, water, phone call, handshake (menu button; H greets). Mounting and dismounting are described below. Rowing and swimming have been gone over: palms push the water. Crouching and creeping are recordings (136_09). Carrying, fishing and washing are the earlier versions. Missing: farming |
| 12 | Face and lip-sync | Done without facial bones: a flat picture of each face (`../characters/faces`) is drawn over the skin again with lids, brows, mouth, jaw, tears and gaze moved (`player/face/shader.js`). `feel.js` has the feelings, blinks and beats of laughter and sobs; `mind.js` says who feels what and when. New faces: `lab/marks.py` finds the features, `lab/bake.py` makes the picture; `lab/faces.html` shows them. Beyond 16 m the crowd keeps the painted face. There are no buttons for it: `player/instinct.js` lets him greet, wave, eat, drink, smoke and take calls by himself while he is left standing; the villagers' breaks are in `villagers.js` (`pastime`) |
| 13 | Bangladeshi body language | Partly: ground sitting and squatting, eating by hand, stall tea, salam, hand to the chest after a handshake; women are greeted with a salam from a distance |
| 14 | Cloth | Shirt spring effect; torn sleeves of the villagers fixed. NOT finished: lungi, panjabi and gamcha (work in `unfinished/dress.js`, not in the game) |
| 15 | Body condition | Done for stamina, energy, fatigue, hunger, injury. Missing: temperature, load carried |
| 16 | Techniques | Used: retargeting, additive layers, stride warping, foot locking, pose cross-fade, root motion for stops, motion matching for walking and running, joint limits, limb inertia |
| 17 | Motion capture sources | Done, see below |
| 18 | Villagers | Done: shared captures, own get-up speed and gestures, shared fall system. They use the captured walk at their own pace |
| 19 | Mobile performance | Fixed 60 Hz step and distance loading as before. Not measured on a phone; the muscle and volume skinning adds vertex work |
| 20 | Camera | Lower while sitting, no longer blocked by a falling body, looks over low walls, ignores thin posts |
| 21 | Tests and videos | Automated checks and recordings done in headless Chromium with software rendering |

## Behaviour that changed

- Walking and running are the ACCAD recordings described in rows 2 and 3. The run starts only with the run button.
- Steps up to 23 cm each are run up. Only a single edge at shin height still trips him.
- The crouch button and key C work on foot. Running or jumping stands up again. Standing up no longer throws him 25 cm into the air: the grown capsule is moved before it is measured.
- After a fall both feet are on the ground when he stands. `check-movement.mjs gait` and `falls` test for floating.
- Fighting: the punch button (P) strings together jab, cross, body blow and hook with a long step; kick (K); shove (J). He walks up to anyone within 2.6 m. A blow makes the other reel; about five to seven bring them down as a ragdoll. Punch and kick also work on someone lying down, from beside them.
  Young men and the police hit back, others run. Enough blows bring the player down as well. The clips are CMU 14_01, 14_02, 113_13, 135_04 and 135_07; the last stretch is guided to the body with inverse kinematics.
- The reference for the style was a screen recording supplied by the owner, compared by eye. No animation or other data was taken from that game.
- The camera sits closer while walking and further back at a sprint.
- Losing your feet costs about 4 to 9 seconds, since the get-up is recorded motion.
- Falls cost some health. In rain, reversing at a sprint on grass ended in a slip in all four places tried; soil and mud grip even less.
- On-screen buttons on foot: run (hold), jump, crouch, sit, wave, sideways, actions, view; punch, kick and shove beside someone; take beside a shop. Keys: F and T.
- Buttons (`player/touch.js`): a press is answered when the finger lands, for every finger. Browser clicks came only on lifting it, and never while a thumb held the stick, so no button worked while walking. The later browser click is swallowed. Lists in panels still wait for the finger to lift, because they scroll.
- A press up to about half a second early is kept until he can do it (`press`/`retry` in `player/hud.js`); if he still cannot, `controller.why` says what is in the way.
- The stick's centre goes to the thumb anywhere in the lower left, and follows it. A finger that holds the run, jump, crouch or a fighting button also turns the view.
- Two views only: Character View and Third Person View. The third-person camera stays 3.6 m behind him (7 m for the boat and the police car). There is no pinch, wheel or speed zoom. Walls, roofs and doors are never cut open: the camera is a small ball on an arm (`ph.sweep`), and where a room ends the arm gets shorter, the lens wider and the view goes over a shoulder (`player/index.js`). Roofs and awnings nobody can touch stop only the camera (`cover` in `structures.js`, `districts.js`). `node check-camera.mjs <url>` turns the view round in houses, shops, the station and the cell. `node check-buildings.mjs <url> all 0/4` (to `3/4`) does it in every building of the country, and compares with what is drawn.
- `node check-controls.mjs <url>` presses all this with one, two and three fingers on a phone-sized screen and checks the distance, the overlaps and the sizes.
- The parcel, house and work activities behind the older menus are untouched.

- Getting on: he uses the side he stands on, and walks round the vehicle to it with real steps if he has to (`transport/cart.js`, `s.walkTo` in `controller.js`). One foot on the near pedal, the other leg swings behind over the saddle; getting off is the reverse. No recording of a man mounting a cycle was found, so this is drawn by hand on the measured frame, pedals and grips, with both hands and feet solved to them. When the cycle stands still he puts a foot down.
- Police car (`transport/cabin.js`): he walks to the driver's door from wherever he stands, pulls it open by the handle, takes the wheel, steps up on the running board, sits down and pulls the door shut; the way out is the reverse and he swings the door shut from outside. With a wall at that door he uses the other one and moves across. The seats are 12 cm lower than before, because a man of 1.70 m did not fit under the roof with his feet on a floor, and the car has got a steering wheel, pedals and pulls inside the doors. He is the same figure as on foot now, not a second one; his weight is felt against the car (`inertia.carry`), and his trunk gives in bends and under braking. In Character View the eye is at the wheel.
- Boat (`transport/aboard.js`): from the landing he strides over the gunwale and turns to the thwart; out of the water he pulls himself up over the side. The boat carries his weight where he is, so it heels under him. The oars lie along the boat until he takes them up. Landing and water are both possible on the way out.
- A cycle, rickshaw or van that lies on its side is set up first (`transport/lift.js`) and then mounted. One that goes over with him throws him; one hung up on a block lets him off. A van lying right on its roof stays there until he is out of sight.
- Where the ground beside the boat is so low that the gunwale is as high as his hips he does not swing a leg over it: he sits down on it and takes his legs across one after the other (`toShallows`, `fromShallows` in `transport/aboard.js`).
- Who stands in the boat already just sits down, and swims to it if it lies in deep water.
- These are drawn by hand like the mounting, with hands and feet solved to the handle, the wheel, the gunwale and the oars. They are not recordings.
- The view rises and draws back with him while he gets in, instead of jumping (`player/index.js`).
- The parked or standing cycle no longer creeps sideways: the sideways hold of the tyre acts at the height of the centre of mass (`transport/running.js`). That also freed its drive, so the push from standing is eased to keep the earlier pace.

## Hands

- `bake-hands.mjs` (run by `bake-joints.mjs`) moves the finger joints to the folds painted on the skin and binds each finger to its own bones only. Before that a bent finger pulled its neighbours along.
- A thing is described by its shape and size (bar, glass, ball, box, wheel rim). Each finger folds until its skin touches that shape; the thumb goes to the other side, or under a bar with a wall close behind it, such as the handle of the car door. This is worked out by the program, it is not recorded motion.
- If an arm is too short, the back leans over to the thing (`leanTo` in `player/drive-player.js`), as for the door of the car.
- `check-movement.mjs <url> grip` measures on the drawn skin of 16 things (tea, water, phone, plate, bag, cucumber, plug, stick, pencil, fishing rod, leading and riding a cycle, oars, door handle, door pull, steering wheel): each is touched by at least three fingers, the hand is within 1 cm of its place, and no finger is more than 7 mm inside. That much is the soft flesh at the root of the thumb.
- A new hold takes about 3 to 6 ms and its thumb 8 to 13 ms in a later frame, on the test machine; after that it is remembered. Not measured on a phone.
- Not done: the second hand on hoe and broom, a handle for the watering can (none of these can be reached in the reviewed mode); the villagers' own hands are coarser models and keep their skin as it is.

## Skin and shirt

`node bake-joints.mjs` prepares the player's body (`rge-mobile.glb`, which is not changed) and writes `player/body/joints.bin`:

- The shirt was modelled with its cloth lapped over itself at the armhole and across the sleeve, with a ragged edge. It looked like torn paper and showed black gaps when an arm was lifted. The laps are laid flat; the hem is left as it was.
- The model had been bound to its skeleton by distance only: the inside of each thigh hung on the other leg, the lower back on the thighs, and two face bones that never move took up places at the throat. Each point is now held only by bones it grows on, evened out over the joint.
- Every point turns about its own centre (Le and Hodgins, "Real-time Skeletal Skinning with Optimized Centers of Rotation", 2016), one rule for the whole body instead of two that met along a visible line.

- Each point is held by up to six bones. `bake-ease.mjs` then lays the skin over ninety poses the player really gets into (`bake-poses.json`: squatting, climbing into the boat, falling, swimming, fighting, riding) and shifts the holds, again and again, until the pull is spread over the whole of the crotch, armpit or shoulder instead of opening one seam. Knees and elbows keep their shape: nothing is shifted within 8 cm of a knee and 5 cm of an elbow, and the points they turn about stay as they were, or a bent knee grows a beak.
- Where calf meets thigh and forearm meets upper arm, `volume.js` presses both flat against the plane that halves the fold. Before, they went through each other and came out on the other side.
- Skin that doubles over in the corner of a crease is lit by the side it shows. Before, it was lit from within and looked like a black hole.

Edges pulled to more than twice their length, at the worst moment: falls 170 to 200 before, 5 to 12 now (also in falls the skin was not fitted to); climbing into the boat 186, now 16; tripping 234, now 6; sitting down 138, now 13; dropping two metres and landing hard 281, now 34. Knocked down 96 times inside houses and shops, the worst was 287 and is now 41: getting up had taken the top of a table beside him for the ground and thrown his thighs over backwards. Single edges at the inner thigh still stretch by up to 5 cm in the deepest folds.
The villagers and `rge-blue.glb` (`?hd`) keep the earlier skinning.

## Sources and licences

- **CMU Graphics Lab Motion Capture Database**: the clips come from subjects 01, 07, 09, 13, 14, 16, 40, 43, 49, 69, 74, 79, 80, 81, 104, 105, 111, 113, 127, 136 and 140
  (`bake-captures.mjs` lists each take). Free to use, also in commercial products; the data itself may not be resold.
  The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
  BVH conversion by Bruce Hahne, from github.com/una-dinosauria/cmu-mocap.
- **ACCAD Open Motion Project, The Ohio State University** (Male 2 walks, Male 1 runs): walking and running in `locomotion.bin`, converted by
  `bake-locomotion.mjs` (new skeleton, gaze lifted, bearing changed, strides joined and lengthened for the sprint). Creative Commons Attribution 3.0 Unported,
  https://creativecommons.org/licenses/by/3.0/, from https://accad.osu.edu/research/motion-lab/system-data. The credit must stay.
- **`drive-motion.glb`, `player/drive-tuning.json`**: derived from Grand Theft Auto V files (see `readclip.py`, `retarget.py`).
  `DRIVE-LOCOMOTION.md` records that no redistribution licence was verified. The game no longer loads the clips or uses the numbers;
  the files are still in the repository and need the owner's decision.

## Obstacles and seats

- Jump in front of an obstacle: below 0.56 m it is stepped over, up to 0.8 m hopped over (at a run up to 0.88 m hurdled), up to 1.95 m climbed: hands, knee, feet, hop down. Tops wide enough to stand on are climbed. Higher walls, and walls with no free ground or headroom behind them, stay walls. At a run the player keeps most of the pace.
- Sit beside a bench, stool or low wall (0.34-0.68 m high): the player walks to it, turns round and sits down. Elsewhere it is the ground as before.
- Beside a wall he sits down where there is room: he turns or takes a step first, and says so if there is none. Feet, knees and elbows stay in front of the wall; he stands instead of striding on the spot against it.
- A kick with a wall or a counter close ahead is short and low.
- `check-movement.mjs floor` and `indoors` measure how far the drawn skin goes into the road when he sits down and gets up (up to 5 cm where flesh is pressed flat; 19 cm before), and knock him down in four small rooms: he comes up whole and does not jump.
- He was walked, run, thrown down, sat down and made to fight at 855 places all over the map (every building, every door, a grid of 60 m). Moving about, his skin is pulled apart at one of them, a slot behind an open door where the test puts him and no one can walk in. Falling and getting up it folds too sharply at 38 (104 before this round), at two of them for more than 40 edges, for some hundredths of a second. A hand or a foot is deeper than 5 cm in a wall for a moment at 15. All 157 cycles, rickshaws and vans and all ten boats were mounted, ridden and left as well.
- `check-movement.mjs skin` and `room` measure the drawn skin (`check-skin.mjs`): in running, kicking, sitting, phoning and three falls, and with a wall ahead, behind and on either side.
- `check-movement.mjs car` and `boat` get in and out from every side: no part of the visible figure may go further in 1/60 s than a man can move it, both hands on the wheel or the oars, the door shut, the boat heeling.
- `check-movement.mjs climb` covers nine obstacles, one too high, and a bench: no ankle, shin or knee deeper than 9 cm in the obstacle, hands on top, knees, elbows, wrists and hips within human range, no joint turning more than 22 degrees in 1/60 s.
- `check-rge.mjs` measures the back of a fallen villager against his own standing height, since they differ in size.
- Crossings are recordings 01_06, 40_07, 81_15 and 127_26 fitted to the obstacle with inverse kinematics. The bench is recording 14_31.
