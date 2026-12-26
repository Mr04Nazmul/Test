// What the machines do on a flat road, against what real ones do. node transport/motor/drive-test.mjs
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { driving, motors } from "./drive.js";
await R.init();
const dt = 1 / 60, bad = [];
const load = { commuter: 70, naked: 70, sport: 70, cng: 70, pickup: 160 };
function set(id, kind = "asphalt", wall) {
  const w = new R.World({ x: 0, y: -9.81, z: 0 }); w.timestep = dt;
  w.createCollider(R.ColliderDesc.cuboid(6000, 0.5, 6000).setTranslation(0, -0.5, 0));
  if (wall) wall(w);
  const c = driving(w, id, [0, 0.03, 0], 0, () => kind); c.load(load[id]); c.stand = 0; w.step();
  const go = (n, f, each) => { for (let i = 0; i < n; i++) { c.step(dt, typeof f === "function" ? f(i) : f); w.step(); each?.(i); } };
  return { w, c, go, up: () => new V(0, 1, 0).applyQuaternion(c.body.rotation()).y, p: () => c.body.translation() };
}
const check = (id, what, n, a, b) => { const ok = n >= a && n <= b; if (!ok) bad.push(`${id} ${what} ${n}`); return `${what} ${n.toFixed(2)}${ok ? "" : ` !! ${a}..${b}`}`; };
const want = { // 0-40 km/h s, 0-60 s, top km/h, stop from 40 m, sideways g in a full turn at 36 km/h
  commuter: [[2, 4.8], [4.5, 10], [80, 92], [7, 12], [0.42, 0.62]], naked: [[1.8, 3.6], [3.5, 6.8], [92, 103], [7, 12], [0.5, 0.72]], sport: [[1.6, 3.6], [3.2, 6.2], [100, 114], [6.5, 11.5], [0.55, 0.78]],
  cng: [[4, 11], [0, 99], [48, 57], [9, 17], [0.28, 0.46]], pickup: [[2, 5.5], [4.5, 10], [78, 92], [6.5, 11.5], [0.4, 0.62]] };
for (const id of motors) {
  const k = want[id], out = [];
  let s = set(id); const { c } = s;
  s.go(120, { brake: 1 }); out.push(check(id, "rest y", s.p().y, -0.02, 0.02), check(id, "creep", Math.abs(c.speed), 0, 0.02));
  c.running = true; const z0 = s.p().z; let t40, t60, gears = 0; const x0 = s.p().x;
  s.go(60 * 60, { power: 1 }, (i) => { const v = c.speed * 3.6; gears = Math.max(gears, c.gear); if (!t40 && v > 40) t40 = i * dt; if (!t60 && v > 60) t60 = i * dt; });
  out.push(check(id, "0-40", t40 || 99, ...k[0]), check(id, "0-60", t60 || 99, ...k[1].map((a, i) => (id === "cng" ? [0, 99][i] : a))), check(id, "top", c.speed * 3.6, ...k[2]), `gear ${gears}`, `rpm ${c.rpm | 0}`, check(id, "drift", Math.abs(s.p().x - x0), 0, 1));
  let from; s.go(1500, () => ({ brake: 0 }), () => {}); // rolling out
  out.push(`coast ${(c.speed * 3.6).toFixed(1)}`);
  s = set(id); s.c.running = true; s.go(60, { brake: 1 });
  let n = 0; while (s.c.speed < 11.11 && n++ < 3000) s.go(1, { power: 1 });
  from = s.p().z; const v0 = s.c.speed; n = 0; let low = 1, nose = 0; while (s.c.speed > 0.05 && n++ < 900) { s.go(1, { brake: 1 }); low = Math.min(low, s.up()); nose = Math.max(nose, new V(0, 0, 1).applyQuaternion(s.c.body.rotation()).y * -57.3); }
  out.push(check(id, "stop40", s.p().z - from, ...k[3]), check(id, "dive°", nose, 0.2, 9), check(id, "still", Math.abs(s.c.speed), 0, 0.06));
  // full turn at 36 km/h
  s = set(id); s.c.running = true; s.go(60, { brake: 1 }); n = 0; while (s.c.speed < 10 && n++ < 3000) s.go(1, { power: 1 });
  let g = 0, tilt = 1; s.go(240, () => ({ power: s.c.speed < 10 ? 0.6 : 0.1, turn: 1 }), (i) => { if (i > 120) g = Math.max(g, Math.abs(s.c.body.angvel().y * s.c.speed) / 9.81); tilt = Math.min(tilt, s.up()); });
  out.push(check(id, "turn g", g, ...k[4]), `lean ${(Math.acos(tilt) * 57.3).toFixed(0)}°`, check(id, "left +x", s.p().x, 1, 99), check(id, "up", s.up(), 0.7, 1));
  s.go(400, { brake: 1 }); out.push(check(id, "upright", s.up(), 0.995, 1));
  // walking pace full lock circle, and backing up
  let lo = 9e9, hi = -9e9; s.go(1200, () => ({ power: s.c.speed < 2 ? 0.3 : 0, turn: 1 }), (i) => { if (i > 300) { lo = Math.min(lo, s.p().x); hi = Math.max(hi, s.p().x); } });
  out.push(check(id, "circle m", hi - lo, 2, 15));
  s.go(200, { brake: 1 }); s.go(240, { power: -1 }); out.push(check(id, "back", s.c.speed, -4.2, -0.4));
  // mud, rain, a brick, a wall, thrown off its wheels
  s = set(id, "mud"); s.c.running = true; s.go(300, { power: 1 }, () => {}); out.push(check(id, "mud", s.c.speed * 3.6, 6, 60)); s.go(400, { brake: 1 }); out.push(check(id, "mud up", s.up(), 0.97, 1));
  s = set(id, "asphalt", (w) => w.createCollider(R.ColliderDesc.cuboid(4, 0.05, 0.3).setTranslation(0, 0.0, 30)));
  s.c.running = true; let hop = 0; s.go(900, { power: 0.7 }, () => (hop = Math.max(hop, s.p().y))); out.push(check(id, "bump", hop, 0.01, 0.35), check(id, "after", s.up(), 0.97, 1));
  console.log(id, out.join(" | "));
}
console.log(bad.length ? "FAILED\n" + bad.join("\n") : "all good"); process.exit(bad.length ? 1 : 0);
