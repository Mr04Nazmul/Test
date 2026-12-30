// The power tiller on flat and sloping ground, on the road and in the field.
// node transport/motor/tiller-test.mjs
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V, Quaternion as Q } from "three";
import { tilling } from "./tiller.js";
await R.init();
const dt = 1 / 60, H = 100, bad = []; // high above the water
function set(kind = "road", slope = 0) {
  const w = new R.World({ x: 0, y: -9.81, z: 0 }); w.timestep = dt;
  w.createCollider(R.ColliderDesc.cuboid(500, 0.5, 500).setTranslation(0, H - 0.5 * Math.cos(slope), 0.5 * Math.sin(slope)).setRotation(new Q().setFromAxisAngle(new V(1, 0, 0), -slope)));
  const c = tilling(w, "tiller", [0, H + 0.03, 0], 0, () => kind);
  return { c, p: () => c.body.translation(), dir: (x, y, z) => new V(x, y, z).applyQuaternion(c.body.rotation()), go: (n, f, each) => { for (let i = 0; i < n; i++) { c.step(dt, f); w.step(); each?.(i); } } };
}
const check = (what, n, a, b) => { const ok = n >= a && n <= b; if (!ok) bad.push(what + " " + n); return `${what} ${n.toFixed(3)}${ok ? "" : ` !! ${a}..${b}`}`; };
const pitch = (s) => -Math.asin(s.dir(0, 0, 1).y) * 57.3, out = [];
let s = set(); s.go(240, { brake: 1 });
out.push(check("rest y", s.p().y - H, -0.03, 0.03), check("creep", Math.hypot(s.p().x, s.p().z), 0, 0.03), check("level°", pitch(s), -2, 3));
s.c.running = true; s.go(60, { held: true }); out.push(check("borne°", pitch(s), 4, 13));
let shake = 0, lasty = null; s.go(600, { held: true, power: 1 }, (i) => { if (i > 200) { const y = s.p().y; if (lasty !== null) shake = Math.max(shake, Math.abs(y - lasty) / dt); lasty = y; } });
out.push(check("road m/s", s.c.speed, 2.1, 2.5), check("drift", Math.abs(s.p().x), 0, 0.3), check("shake", shake, 0, 0.02), check("rpm", s.c.rpm, 1500, 2100));
const z = s.p().z; s.go(150, { held: true, brake: 1 }); out.push(check("stops m", s.p().z - z, 0.2, 1.2), check("still", Math.abs(s.c.speed), 0, 0.03));
let up = 1, x0 = 9e9, x1 = -9e9; s.go(1500, { held: true, power: 1, turn: 1 }, (i) => { up = Math.min(up, s.dir(0, 1, 0).y); if (i > 400) { x0 = Math.min(x0, s.p().x); x1 = Math.max(x1, s.p().x); } });
out.push(check("circle m", x1 - x0, 2, 8), check("up", up, 0.97, 1));
s.go(120, { held: true, brake: 1 }); s.go(200, { held: true, power: -1 }); out.push(check("back", s.c.speed, -0.9, -0.5));
s = set("soil"); s.c.running = true; s.go(60, { held: true }); s.c.lowered = true; s.go(400, { held: true, power: 1 });
out.push(check("field m/s", s.c.speed, 0.75, 1.05), check("dig°", pitch(s), -4, 2), check("digging", +s.c.digging, 1, 1));
for (const k of [0.12, -0.12]) { s = set("soil", k); s.go(200, { brake: 1 }); const a = s.p().z; s.go(300, { brake: 1 }); out.push(check("slope creep", Math.abs(s.p().z - a), 0, 0.05)); s.c.running = true; s.go(400, { held: true, power: 1 }); out.push(check("slope m/s", s.c.speed, 1.9, 2.6), check("slope up", s.dir(0, 1, 0).y, 0.9, 1)); }
console.log(out.join("\n")); console.log(bad.length ? "BAD " + bad.join("; ") : "all good"); process.exitCode = bad.length ? 1 : 0;
