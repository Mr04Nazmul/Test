// Put one man's plain walk, as recorded, into player/body/locomotion.bin.
// node bake-walk.mjs <file.bvh> [take name] [rounds]     (after bake-locomotion.mjs)
//
// Motion from the CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu.
// The limbs are as recorded; the trunk is held quieter than his. Whole strides, joined end to end where they fit best.
import fs from "node:fs";
import * as T from "three";
import { BVHLoader } from "three/addons/loaders/BVHLoader.js";
const V = T.Vector3, Q = T.Quaternion, FPS = 30, [, , file, take = "Walk", rounds = "6"] = process.argv, bin = "player/body/locomotion.bin";
const buf = fs.readFileSync(bin), size = buf.readUInt32LE(0), head = JSON.parse(buf.toString("latin1", 4, 4 + size));
const old = new Int16Array(buf.buffer.slice(buf.byteOffset + 4 + size, buf.byteOffset + buf.length)), names = head.joints, width = 7 + 4 * names.length;
const map = (n) => ({ Spine: "LowerBack", Spine1: "Spine", Spine2: "Spine1" })[n] || n;
const { skeleton, clip } = new BVHLoader().parse(fs.readFileSync(file, "utf8")), root = skeleton.bones[0], mixer = new T.AnimationMixer(root);
mixer.clipAction(clip).play();
const B = Object.fromEntries(skeleton.bones.map((b) => [b.name, b])), at = (n) => B[map(n)].getWorldPosition(new V()), turn = (n) => B[map(n)].getWorldQuaternion(new Q());
const set = (t) => { mixer.setTime(t); root.updateMatrixWorld(true); };
set(0); // the T-pose
const bind = names.map((n) => turn(n).invert()), leg = at("Hips").y - at("LeftFoot").y, look = ["Hips", "LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase"];
let f = [];
for (let t = 0.1; t < clip.duration - 0.03; t += 1 / FPS) { set(t); f.push({ p: Object.fromEntries(look.map((n) => [n, at(n).divideScalar(leg)])), q: names.map((n, i) => turn(n).multiply(bind[i])) }); }
// Along his own line, so that it runs down +z.
const d = f.at(-3).p.Hips.clone().sub(f[2].p.Hips), back = new Q().setFromAxisAngle(new V(0, 1, 0), -Math.atan2(d.x, d.z));
for (const g of f) { for (const k of look) g.p[k].applyQuaternion(back); g.q.forEach((q) => q.premultiply(back)); }
const low = Math.min(...f.flatMap((g) => [g.p.LeftToeBase.y, g.p.RightToeBase.y]));
// Markers of one foot may sit higher than the other's: a floor for each.
const under = Object.fromEntries(["Left", "Right"].map((s) => [s, f.map((g) => g.p[s + "ToeBase"].y).sort((x, y) => x - y)[Math.floor(f.length * 0.2)]]));
// The two moments most alike, one or two whole strides apart.
const alike = (a, b) => f[a].q.reduce((s, q, i) => s + q.angleTo(f[b].q[i]) ** 2, 0) + f[a + 1].q.reduce((s, q, i) => s + q.angleTo(f[b + 1].q[i]) ** 2, 0);
let best = { c: Infinity };
for (let a = 0; a < f.length - 24; a++) for (let b = a + 24; b < f.length - 1; b++) { const c = alike(a, b) * (b - a > 48 ? 0.6 : 1); if (c < best.c) best = { a, b, c }; }
const { a, b, c } = best, n = b - a, step = f[b].p.Hips.clone().sub(f[a].p.Hips).setY(0), v = step.length() / n;
console.log(take, "frames", a, b, "=", (n / FPS).toFixed(2), "s, difference", Math.sqrt(c / 2).toFixed(3), "pace", (v * FPS).toFixed(2), "legs/s");
const flat = new Q().setFromAxisAngle(new V(0, 1, 0), -Math.atan2(step.x, step.z)), side = f.slice(a, b).reduce((s, g, i) => s + g.p.Hips.x - (f[a].p.Hips.x + (step.x * i) / n), 0) / n;
const seam = f[a].q.map((q, m) => { const r = q.clone().multiply(f[b].q[m].clone().invert()); return r.w < 0 ? new Q(-r.x, -r.y, -r.z, -r.w) : r; }), rise = f[a].p.Hips.y - f[b].p.Hips.y;
const loop = f.slice(a, b).map((g, i) => {
  const u = i / n, one = new Q();
  return {
    q: g.q.map((q, m) => one.clone().slerp(seam[m], u / 2).multiply(one.clone().slerp(seam[m].clone().invert(), (1 - u) / 2)).multiply(q).premultiply(flat).normalize()),
    h: new V(g.p.Hips.x - f[a].p.Hips.x - step.x * u - side, g.p.Hips.y - low + rise * (u - 0.5), g.p.Hips.z - f[a].p.Hips.z - step.z * u),
    on: ["Left", "Right"].map((s) => {
      const i0 = Math.max(0, a + i - 1), i1 = Math.min(f.length - 1, a + i + 1), move = (k) => (f[i1].p[s + k].clone().sub(f[i0].p[s + k]).setY(0).length() / (i1 - i0)) * FPS;
      return g.p[s + "ToeBase"].y - under[s] < 0.07 && Math.min(move("ToeBase"), move("Foot")) < 0.75 ? 1 : 0;
    }),
  };
});
// He rolls from side to side as he goes. Steady the trunk: about its mean it
// keeps this much of its nodding, turning and tipping, and it stands upright.
const CALM = { Hips: [0.6, 0.55, 0.25], Spine: [0.5, 0.5, 0.2], Spine1: [0.5, 0.5, 0.2], Spine2: [0.5, 0.5, 0.2], Neck: [0.4, 0.3, 0.15], Head: [0.3, 0.2, 0.1] };
for (const name in CALM) {
  const m = names.indexOf(name), log = (q) => { const w = Math.min(1, Math.abs(q.w)), k = (q.w < 0 ? -2 : 2) * Math.acos(w) / Math.max(1e-6, Math.sqrt(1 - w * w)); return new V(q.x * k, q.y * k, q.z * k); };
  const all = loop.map((g) => log(g.q[m])), mid = all.reduce((s, x) => s.add(x), new V()).divideScalar(n);
  loop.forEach((g, i) => { const [x, y, z] = CALM[name], d = all[i].sub(mid), r = new V(mid.x + d.x * x, d.y * y, d.z * z), a = r.length(); g.q[m].setFromAxisAngle(a > 1e-6 ? r.divideScalar(a) : r.set(1, 0, 0), a); });
}
for (const g of loop) g.h.x *= 0.5;
const mean = loop.reduce((s, g) => s + g.h.z, 0) / n;
const kept = head.takes.filter((t) => t.take !== take), values = [];
for (const t of kept) { const r = old.subarray(t.at, t.at + t.n * width); t.at = values.length; for (const x of r) values.push(x); }
head.takes = [...kept, { take, stretch: 1, at: values.length, n: n * +rounds }];
for (let i = 0; i < n * +rounds; i++) {
  const g = loop[i % n];
  values.push(Math.round(g.h.x * 8192), Math.round(g.h.y * 8192), Math.round((g.h.z - mean) * 8192), g.on[0] + 2 * g.on[1], 0, Math.round(i * v * 1024), 0);
  for (const q of g.q) values.push(...q.toArray().map((x) => Math.round(x * 32767)));
}
console.log(" L", loop.map((g) => g.on[0]).join(""), "\n R", loop.map((g) => g.on[1]).join(""));
if (!head.source.includes("CMU")) head.source += "; Walk: CMU Graphics Lab Motion Capture Database";
let json = JSON.stringify(head);
while ((json.length + 4) % 4) json += " ";
const out = Buffer.alloc(4 + json.length + values.length * 2);
out.writeUInt32LE(json.length, 0); out.write(json, 4, "latin1");
values.forEach((x, i) => out.writeInt16LE(Math.max(-32768, Math.min(32767, x)), 4 + json.length + 2 * i));
fs.writeFileSync(bin, out);
console.log(bin, (out.length / 1024).toFixed(0), "KB");
