# Motorcycles, CNG autos and the police pickup

| Id | What | Files |
| --- | --- | --- |
| `commuter`, `naked`, `sport` | 125, 160 and 155 cc motorcycles | `bike.py` |
| `cng` | Four-stroke CNG auto-rickshaw | `cng.py` |
| `pickup` | The police double cab | `pickup.py` |

The makes are invented; no real brand or badge is copied.

- `drive.js`: engine with a torque curve, gears and clutch, engine braking, suspension, tyres that slip, lock and spin, leaning balance on two wheels. `node transport/motor/drive-test.mjs` measures all five on a flat field.
- `rider.js`: getting on and off, foot down at a stop, brake, horn, lamp, crashing, setting it up again.
- `paint.js`: each parked one keeps its own colour. `pickup.js`: loads the police car.
- Sounds: see `SOUNDS.md`.

Controls: stick to ride and steer, `ব্রেক` (Space) brakes, `হর্ন` (N), `আলো` (L), `নামুন` (R). In the police car Space is the hand brake.

Rebuild a model with Blender's Python module, `python cng.py`, then compress it with
`gltfpack -i cng.glb -o cng.glb -cc -kn -km -vp 14 -vc 8 -vn 10`.

## Where they stand

`find-spots.mjs` tries places in the running game (level ground, nothing touching,
off every road, room to get on, a way out) and writes the good ones to
`spots.json`, which `../parking.js` reads. Run it again after moving houses,
fences, trees or roads:

    CHROME=/path/to/chromium node transport/motor/find-spots.mjs http://127.0.0.1:3000/

Autos queue at the stand (its board is `stand.js`), at the corner of the bazaar,
the bus stop and the clinic; motorcycles stand in rows between the shops, at
mosques, offices and schools, and in some yards.

## Vehicles from the Drive folder, damage and fares

`from-drive.py` turns the two battery rickshaws (`easybike`, `porag`), the power
tiller and the tractor of the Drive folder into the format of the others: named
nodes for wheels, bars and lamps, small textures. `family.py` builds the car of
the rich house. `bake-crash.py` makes the sounds of sheet metal, wood and the
electric motor.

`../wreck.js`: what a crash does. The vehicle is dented where it was hit, glass
cracks, lamps go dark, fences, benches and tables break; only a hard blow hurts
the rider (`../accident.js`).

`../../player/village/fares.js`: drivers for hire. Somebody waits at the roadside,
says where to, agrees on the price, is driven to that very place, pays and goes
in; the driver turns back for the next one. The family's car waits while they
see to their affairs and takes them home.

## The power tiller

`tiller.js` drives it, `../cart.js` has the man who walks behind it. It has one
axle and no saddle: he holds the two bars, the engine pulls (8 km/h on the road,
3 with the tines in the earth), and one wheel is slowed to turn. "ফাল নামান" (F)
lets the tines down; on soft ground they dig and leave broken earth behind.
Tillers and tractors stand on the bare half of every second farm (`fallow` in
`land.js`, placed by `../parking.js`). `node transport/motor/tiller-test.mjs`.
