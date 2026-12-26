# Sound

`player/samples.js` plays the files in `../sound`: single sounds placed in the world and loops that swell and fade, through one volume (the Settings slider) and one limiter. `player/soundscape.js` decides what is heard where. `player/audio.js` holds the one AudioContext, started by the first touch, and falls back to synthetic noise while a file is missing.

- Day, everywhere: a bed of birds plus single koel, doel, dove, bulbul, sparrow and crow calls from trees nearby. The mix follows the place; most at sunrise, few in rain.
- Night: crickets, frogs near water, an owl, a dog far off.
- Places (`player/places.js`): each of the 18 trades, mosques, madrasa, schools, clinic, council, police station, rickshaw stand, yards with pump and stove, fields, orchards, bridges, ponds, river, bazaar. Weather: rain, thunder, wind.
- Things: footsteps by surface, wading, swimming, oars, cycle and cart wheels, bell (N), police siren, blows, sips, and the animals in sight.

- Motorcycles, CNG autos and the police car: real engines and horns, recorded, following the revs. See `transport/motor/SOUNDS.md`.

Rebuild the other files with `bake-sound.py`; it also writes `player/loops.json`. The generated originals are not kept here.
Check a served build with `CHROME=/path/to/chrome node check-sound.mjs <url> [folder for recordings] [scenes]`. It measures what comes out; it does not judge whether it sounds right.
`check-places.mjs <url> [sound folder] [picture folder]` stands him at every kind of place and fails if its sound is not played.
