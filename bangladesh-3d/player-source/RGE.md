# Village character simulation

The fixed clock in player/controller.js runs the RGE controller and the shared Rapier world at 60 Hz. Walk, run, jump, idle gestures, foot placement, upper-body response and shirt motion use the Blue humanoid. The village keeps its transport and activity animation rig for seat, pedal, tool and water contacts. Its mesh is hidden. The visible Blue skeleton solves limb targets from that rig.

## Controls

Approach a villager on foot and face them within 1.15 metres. Use ধাক্কা (J) for a shove or ঘুষি (P) for a punch. The game checks distance, orientation and line of sight again when the hands extend. Walking, running and riding past an NPC do not trigger a knockdown.

Use R to mount or dismount a cycle. Use B to board or leave a boat. Forward input rows, steering changes the effort on each oar and Space brakes. Swimming starts in deep water. The swimmer follows a breaststroke cycle.

## Regression checks

Run npm ci and npm run build in player-source. Copy dist/index.html and dist/assets into the parent game directory alongside the village GLBs. Serve the parent directory on port 8111. Run node check-rge.mjs to exercise the built game in Chromium. Set CHROME to override the executable and RENDER=1 to compile the rendered scene. The checks cover movement, cycling, grip and pedal alignment, hard landing recovery, NPC contact actions and recovery. Use transport/water-test.py and transport/fleet-test.py for water and vehicle tests with play, motion, drive, capture and logic query flags.
