# Market police

The owner supplied the Legends of Bengal Police face pack via Drive
https://drive.google.com/file/d/1PMedlmMw98nqZ8UZn92Ri12fq8cBb-Gt/view
(archive MD5 c2be5093772661e8e6223e1aa02e34ad). No separate public
redistribution licence was supplied. Use within this project only.
Run police_skin.py with the original Kamal, compact police and output GLB
paths, then gltfpack -i officer.glb -o police.glb -cc -kn -km -vpf -vtf -tw -tl 1024 -tq 9.
The uniform mesh uses transferred Kamal weights and the supplied face targets.

In landscape play use পুলিশ near the balance. The market post is at
(-19,105). This is a patrol point without a dedicated station interior.
Call on open ground. A single call stores the location and a real-clock
deadline in the village save. Return there after ten minutes. A responder
streams near the incident and approaches on foot. No long-distance road
navigation is simulated. Obstructions may require walking to the officer.
Report theft and agree to the fictional ৳100 demand for three minutes of
patrol, or decline. The normal free market collection remains legal.
Explicit theft attempts in a shop or at the post trigger arrest in the post
zone or within sight of police. Arrest transfers the player to the post.

Run test_villagers.py and test_police.py against the built site at localhost:3000.
QUICK=1 skips image capture. Tests simulate clock boundaries in the browser.

## Movement data
The following project-provided Drive JSON profiles supplied the numerical
body and controller fields in player/motionProfiles.json, in index order.
0. farmer_physics.json
1. fish_seller_physics.json
2. vegetable_seller_physics.json
3. tea_stall_owner_physics.json
4. grocery_shopkeeper_physics.json
5. bus_helper_physics.json
6. bus_driver_physics.json
7. cng_driver_physics.json
8. battery_rickshaw_driver_physics.json
9. main_player_physics.json

Profiles are reused by occupation or approximate build. Officers use profile 9
with a pursuit speed multiplier of 1.55. Capsule height follows the actual
villager asset. Steering, impact response and pursuit are original Rapier
controller logic. The mass term scales the horizontal impact response.
These are kinematic capsules, without articulated ragdolls. The outpost zone
still arrests immediately. Elsewhere a witnessing officer runs to within
1.25 m and needs a clear line of sight to make an arrest. A chase times
out after 25 simulation seconds or when the officer is streamed out.
