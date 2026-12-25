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
