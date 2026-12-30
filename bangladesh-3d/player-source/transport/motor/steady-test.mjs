// Arrow held for three quarters of a second and let go: afterwards it must run
// straight on, not spin or weave. node transport/motor/steady-test.mjs
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { driving, motors } from "./drive.js";
import { running } from "../running.js";
await R.init();
const dt = 1 / 60, bad = [];
const WAYS = { steady: [.6, 0], gas: [1, 0], brake: [0, 1] };
const load = { commuter: 70, naked: 70, sport: 70, cng: 70, pickup: 160, family: 160, easybike: 70, porag: 70, tractor: 70 };
for (const id of [...motors, "roadster", "rickshaw", "van"]) for (const kind of ["asphalt", "road", "grass"]) for (const v0 of motors.includes(id) ? [5, 8, 12, 18] : [3, 4.4]) for (const [how, [gas, stop]] of Object.entries(WAYS)) {
  const w = new R.World({ x: 0, y: -9.81, z: 0 }); w.timestep = dt;
  w.createCollider(R.ColliderDesc.cuboid(6000, .5, 6000).setTranslation(0, -.5, 0));
  const motor = motors.includes(id), c = (motor ? driving : running)(w, id, [0, .03, 0], 0, () => kind); c.load(load[id] ?? 72); c.stand = 0; w.step(); c.running = true;
  const f = new V(), out = [];
  const go = (n, turn, power, brake = 0) => { for (let i = 0; i < n; i++) { const s = motor ? turn : turn * Math.min(1, 3 / Math.max(1, c.speed)); c.step(dt, { power: c.speed < v0 || power === 1 ? power : 0, turn: s, brake }); w.step(); f.set(0, 0, 1).applyQuaternion(c.body.rotation()); out.push([Math.atan2(f.x, f.z) * 57.3, motor && c.speed < 3 ? 0 : Math.abs(Math.atan2(new V().copy(c.body.linvel()).dot(new V(f.z, 0, -f.x)), Math.max(1, c.speed)) * 57.3), c.body.angvel().y * 57.3]); } };
  let n = 0; while (c.speed < v0 && n++ < 1500) go(1, 0, 1);
  if (c.speed < v0 * .97) continue;
  out.length = 0; go(45, 1, gas, stop); const turned = out.at(-1)[0]; go(20, 0, gas, stop); const a = out.at(-1)[0]; go(70, 0, gas, stop); const b = out.at(-1)[0], slip = Math.max(...out.map((o) => o[1]));
  const drift = Math.abs(b - a), ok = (motor ? drift < 5 && a - turned < 11 && slip < (v0 < 6 ? 24 : 15) : drift < 8 && a - turned < 18 && slip < 32) && !c.lost && turned > 1.5;
  if (!ok) bad.push([how, id, kind, v0].join(" "));
  if (!ok) console.log(how.padEnd(7), id.padEnd(9), kind.padEnd(8), String(v0).padEnd(4), "turned", turned.toFixed(1), "| after", (a - turned).toFixed(1), "| drift", drift.toFixed(1), "| slip", slip.toFixed(1), c.lost ? "FELL" : "", ok ? "" : "!!");
  w.free();
}
console.log(bad.length ? "FAILED " + bad.length + "\n" + bad.join("\n") : "all good"); process.exit(bad.length ? 1 : 0);
