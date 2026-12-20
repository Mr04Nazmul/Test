# Legends of Bengal — villagers and police (development)
 
The dev source uses twelve civilian NPC assets and eleven police appearances: one
base face plus ten selectable face shapes on the same lightweight police GLB.
Only nearby resident models load and render. Police faces share one rig, uniform,
textures and local animation clips; they do not require eleven separate downloads.
Standing blends dissimilar timing, weight shifts and stance. Residents look
forward unless a visible passing player or an active police situation earns a
brief or sustained look; head rotation is bounded and settles back to forward.
 
## Run and verify
From the repository root:
 
```sh
cd bangladesh-3d/player-source
npm ci
node restore-public.mjs
npm run dev -- --host 127.0.0.1
```
 
Open the printed local URL with `?village&play`. On a phone, use landscape.
The assets tracked in sibling `../npc/` are copied into the ignored `public/npc/`
directory by `restore-public.mjs`. For a local production bundle run
`npm run build`; do not overwrite the live site's bundle.
 
```sh
node --test player/npc-idle.test.mjs player/police-system.test.mjs
URL=http://127.0.0.1:5173/ CHROMIUM=/path/to/chromium node npc-browser-test.mjs
```
 
The police button queues an ordinary report. Officers do not appear at the scene
before 600 elapsed seconds of active gameplay; arrival can take longer while the
officer approaches. The officer asks what happened, and can then ask for fictional
in-game taka. Refusing closes the ordinary call without casework. A marked
evidence crate at the station or on the street is an actual connected incident:
within an officer's verified line of sight it triggers an immediate officer
approach and escort, independently of phone reports or money. Camera-only map
mode and background tab time do not count toward the call delay.
 
## Scope
This branch is not deployed to the live game. Local obstacle checks and a
precinct-gate waypoint help an officer approach, but the prototype does not include
full-map pedestrian navigation or comprehensive detection for actions not wired
to the crime event. The police clips here are locally authored short loops; no
police-specific Meshy animation downloads are required. No claim is made about
physical-device performance from browser emulation.
