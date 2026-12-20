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
