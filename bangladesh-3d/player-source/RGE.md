# Village character simulation

The fixed clock in player/controller.js runs the RGE controller and the shared Rapier world at 60 Hz. Walk, run, jump, idle gestures, foot placement, upper-body response and shirt motion use the Blue humanoid. The village keeps its transport and activity animation rig for seat, pedal, tool and water contacts. Its mesh is hidden. The visible Blue skeleton solves limb targets from that rig.

## Controls

Approach a villager on foot and face them within 1.15 metres. Use ধাক্কা (J) for a shove or ঘুষি (P) for a punch. The game checks distance, orientation and line of sight again when the hands extend. Walking, running and riding past an NPC do not trigger a knockdown.

Use R to mount or dismount a cycle. Use B to board or leave a boat. Forward input rows, steering changes the effort on each oar and Space brakes. Swimming starts in deep water. The swimmer follows a breaststroke cycle.

## Regression checks

Run npm ci and npm run build in player-source. Copy dist/index.html and dist/assets into the parent game directory alongside the village GLBs. Serve the parent directory on port 8111. Run node check-rge.mjs to exercise the built game in Chromium. Set CHROME to override the executable and RENDER=1 to compile the rendered scene. The checks cover movement, cycling, grip and pedal alignment, hard landing recovery, NPC contact actions and recovery. Use transport/water-test.py and transport/fleet-test.py for water and vehicle tests with play, motion, drive, capture and logic query flags.

## Human locomotion

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

Blue's walk and run use subject 02 takes 01 and 03 of the CMU Graphics Lab motion capture database. Bruce Hahne converted the data to BVH. See transport/CMU-READMEFIRST.txt. The source is https://github.com/una-dinosauria/cmu-mocap/tree/09a07f54f3bbb58797325f009282d0b2048a2871/data/002.

Run transport/markers.mjs with Node for each take, writing 01.json and 03.json into a temporary folder. Run node bake-gait.mjs with that folder as its argument to regenerate player/rge/cmu-gait.json. The bake maps joint directions to Blue's proportions and adjusts thigh swing for the game's running speed. The runtime advances clips by ground distance and corrects foot placement. Fingers retain Blue's relaxed pose.
