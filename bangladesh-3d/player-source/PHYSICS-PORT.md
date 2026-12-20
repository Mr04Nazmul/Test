# Rupnagar physics adaptation
This branch uses Rupnagar-authored Rapier behavior and existing project assets. The user-supplied brawling, character, and vehicle reference files were consulted as private reference. The branch does not bundle Rockstar configuration files, meshes, animation clips, or engine code.

| Area | Applied |
| --- | --- |
| Combat timing | Alternating left and right animation, a separate two-hand shove, wind-up, contact, and recovery. The hit window is sampled even when a long render frame skips past it. |
| Hit validation | Actual hand-path sweep against in-game character volumes, with a Rapier obstruction check. Only one incident is reported per swing. |
| Reaction | Low force plays the existing Stumble clip when present; high force drives the existing ragdoll. Response is scaled by character mass, direction, and contact height. |
| Movement and falls | Existing Drive-based movement mapping and role parameters are retained. The original player profile's 4.6 m/s jump is applied. Existing joint limits and recovery remain in use. |
| Vehicles | Existing dry tire/suspension behavior is unchanged; Rain now sends reduced-grip state to the player vehicles and the patrol pickup. No unrelated vehicle configuration is imported. |

Test the production bundle by serving the generated directory, then run `node test_brawl_motion.mjs`, `node test_traction.mjs`, and `BASE=http://127.0.0.1:8790/ CHROMIUM=/usr/bin/chromium python test_brawl_touch.py`. `test_response.py` runs the market-to-cell route to release. Chromium touch emulation is not a physical iPhone test. This is not a one-to-one port: original brawling clips, full active-balance behavior, and unrelated weather/cloth/vehicle subsystems are not reproduced.
