// Bake one man's walking and running into player/body/locomotion.bin.
// node bake-locomotion.mjs <folder with the Male2_*.bvh files>
//
// Motion capture data from the ACCAD Open Motion Project, The Ohio State
// University (CC BY 3.0). Whole takes are kept, not loops: the game picks the
// moment in them that fits what the player is doing (player/body/locomotion.js).
// Joints are stored as in captures.bin, away from the T-pose in model space, but
// relative to a root on the ground that follows the hips and their heading.
import fs from "node:fs";
import * as T from "three";
import { BVHLoader } from "three/addons/loaders/BVHLoader.js";
const V = T.Vector3, Q = T.Quaternion, FPS = 30, dir = process.argv[2];
const joints = { Hips: "Hips", Spine: "ToSpine", Spine1: "Spine", Spine2: "Spine1", Neck: "Neck", Head: "Head" };
for (const s of ["Left", "Right"])
  for (const j of ["Shoulder", "Arm", "ForeArm", "Hand", "UpLeg", "Leg", "Foot", "ToeBase"]) joints[s + j] = s + j;
const names = Object.keys(joints);

// take, seconds to use, stretch: longer steps for speeds nobody ran in the hall
const takes = [
  ["B1_StandToWalk"], ["B2_WalkToStand"], ["B3_Walk"],
  ["B9_WalkTurnLeft90"], ["B10_WalkTurnLeft45"], ["B11_WalkTurnLeft135"], ["B12_WalkTurnRight90"],
  ["B13_WalkTurnRight135"], ["B14_WalkTurnRight45"], ["B15_WalkTurnAround"], ["B16_WalkTurnChange"],
  ["C1_StandToRun"], ["C2_RunToStand"], ["C3_Run"], ["C4_RunToWalk"], ["C5_WalkToRun"],
  ["C11_RunTurnLeft90"], ["C12_RunTurnLeft45"], ["C13_RunTurnLeft135"], ["C14_RunTurnRight90"],
  ["C15_RunTurnRight45"], ["C16_RunTurnRight135"], ["C16_RunTurnAround"], ["C17_RunChangeDirection"],
  ["C3_Run", null, 1.22], ["C3_Run", null, 1.45],
  ["C11_RunTurnLeft90", null, 1.3], ["C12_RunTurnLeft45", null, 1.3], ["C14_RunTurnRight90", null, 1.3], ["C15_RunTurnRight45", null, 1.3],
];

function read(take) {
  const { skeleton, clip } = new BVHLoader().parse(fs.readFileSync(`${dir}/Male2_${take}.bvh`, "utf8"));
  const root = skeleton.bones[0], mixer = new T.AnimationMixer(root), B = Object.fromEntries(skeleton.bones.map((b) => [b.name, b]));
  mixer.clipAction(clip).play();
  const frames = [];
  for (let t = 0.04; t < clip.duration - 0.04; t += 1 / FPS) {
    mixer.setTime(t);
    root.updateMatrixWorld(true);
    frames.push({
      p: Object.fromEntries(names.map((n) => [n, B[joints[n]].getWorldPosition(new V())])),
      q: names.map((n) => B[joints[n]].getWorldQuaternion(new Q())),
    });
  }
  return frames;
}
const Y = new V(0, 1, 0), turnY = (a) => new Q().setFromAxisAngle(Y, a);
const swing = (from, to) => new Q().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());

// This skeleton has no T-pose. Standing at ease gives one: each bone's measured
// direction there says how far it is turned away from the T-pose.
const stand = read("A1_Stand"), pose = stand[Math.floor(stand.length / 2)];
const across = pose.p.LeftUpLeg.clone().sub(pose.p.RightUpLeg).setY(0).normalize();
const face = Math.atan2(-across.z, across.x), upright = turnY(-face);
const child = { Arm: "ForeArm", ForeArm: "Hand", UpLeg: "Leg", Leg: "Foot" };
const bind = names.map((n, i) => {
  const [, s, part] = n.match(/^(Left|Right)(.*)$/) || [], sign = s === "Left" ? 1 : -1;
  const line = (a, b) => pose.p[b].clone().sub(pose.p[a]).applyQuaternion(upright);
  let away = new Q();
  if (part === "Arm" || part === "ForeArm") away = swing(new V(sign, 0, 0), line(n, s + child[part]));
  else if (part === "Hand") away = swing(new V(sign, 0, 0), line(s + "ForeArm", n));
  else if (part === "UpLeg" || part === "Leg") {
    // He stands on straight legs. The joints placed from his markers do not
    // quite line up, so only what leans sideways is taken from them.
    const d = line(n, s + child[part]).normalize();
    console.log(n, "leans", (Math.atan2(d.z, -d.y) * 57.3).toFixed(1), "degrees forward at ease");
    away = swing(new V(0, -1, 0), d.setZ(0));
  }
  else if (part === "Foot" || part === "ToeBase") {
    const d = line(s + "Foot", s + "ToeBase");
    away = turnY(Math.atan2(d.x, d.z));
  }
  return upright.clone().multiply(pose.q[i]).invert().multiply(away);
});
const leg = pose.p.Hips.y - (pose.p.LeftFoot.y + pose.p.RightFoot.y) / 2;
const bell = (list, i, sigma) => {
  let sum = 0, out = list[0] * 0;
  for (let k = -Math.ceil(sigma * 3); k <= sigma * 3; k++) {
    // Past either end the motion is taken to go on as it was.
    const j = i + k, m = list.length - 1, w = Math.exp(-((k / sigma) ** 2) / 2);
    const v = j < 0 ? 2 * list[0] - list[Math.min(m, -j)] : j > m ? 2 * list[m] - list[Math.max(0, 2 * m - j)] : list[j];
    out += v * w; sum += w;
  }
  return out / sum;
};

const header = { fps: FPS, joints: names, takes: [], source: "ACCAD Open Motion Project, The Ohio State University (CC BY 3.0), Male 2" }, values = [];
let floor0 = null;
for (const [take, range, stretch = 1] of takes) {
  let frames = read(take);
  if (range) frames = frames.slice(range[0] * FPS, range[1] * FPS);
  const n = frames.length;
  let q = frames.map((f) => f.q.map((a, i) => a.clone().multiply(bind[i])));
  // Heading of the hips, unwrapped and freed from the twist of single steps.
  const yaw = [];
  q.forEach((f, i) => {
    const d = new V(0, 0, 1).applyQuaternion(f[0]);
    let a = Math.atan2(d.x, d.z);
    if (i) a = yaw[i - 1] + Math.atan2(Math.sin(a - yaw[i - 1]), Math.cos(a - yaw[i - 1]));
    yaw.push(a);
  });
  const run = take[0] === "C", soft = (run ? 0.12 : 0.2) * FPS;
  const way = yaw.map((_, i) => bell(yaw, i, soft));
  const hx = frames.map((f) => f.p.Hips.x / leg), hz = frames.map((f) => f.p.Hips.z / leg), hy = frames.map((f) => f.p.Hips.y / leg);
  let rx = hx.map((_, i) => bell(hx, i, soft)), rz = hz.map((_, i) => bell(hz, i, soft));
  const toe = (f) => Math.min(f.p.LeftToeBase.y, f.p.RightToeBase.y) / leg;
  const low = frames.map(toe).sort((a, b) => a - b)[Math.floor(n * 0.04)];
  // Relative to the root.
  let rel = q.map((f, i) => f.map((a) => turnY(-way[i]).multiply(a)));
  const hips = frames.map((_, i) => new V(hx[i] - rx[i], hy[i] - low, hz[i] - rz[i]).applyQuaternion(turnY(-way[i])));
  // He watches the floor of the hall. Look where one is going instead.
  for (const f of rel) for (const [k, a] of [["Neck", -0.1], ["Head", -0.2]]) f[names.indexOf(k)].premultiply(new Q().setFromAxisAngle(new V(1, 0, 0), a));
  const contact = frames.map((f, i) => ["Left", "Right"].map((s) => {
    const a = frames[Math.max(0, i - 1)].p, b = frames[Math.min(n - 1, i + 1)].p, dt = (Math.min(n - 1, i + 1) - Math.max(0, i - 1)) / FPS;
    const v = (k) => Math.hypot(b[s + k].x - a[s + k].x, b[s + k].z - a[s + k].z) / leg / dt;
    const y = f.p[s + "ToeBase"].y / leg - low;
    return y < 0.055 && Math.min(v("ToeBase"), v("Foot")) < (run ? 1.1 : 0.55) ? 1 : 0;
  }));
  // Fill one-frame holes.
  for (const s of [0, 1]) for (let i = 1; i < n - 1; i++) if (contact[i - 1][s] === contact[i + 1][s]) contact[i][s] = contact[i - 1][s];
  if (stretch !== 1) {
    // Swing the limbs further about their own average over a stride.
    const gain = { UpLeg: stretch, Leg: 1 + (stretch - 1) * 0.55, Foot: 1 + (stretch - 1) * 0.4, ToeBase: 1 + (stretch - 1) * 0.4, Arm: 1 + (stretch - 1) * 0.6, ForeArm: 1 + (stretch - 1) * 0.5, Hand: 1 + (stretch - 1) * 0.5 };
    names.forEach((name, m) => {
      const g = gain[name.replace(/^(Left|Right)/, "")];
      if (!g) return;
      const mean = rel[0][m].clone();
      for (let i = 1; i < n; i++) mean.slerp(rel[i][m], 1 / (i + 1));
      const back = mean.clone().invert();
      for (const f of rel) {
        const d = f[m].clone().multiply(back);
        if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
        const half = Math.acos(Math.min(1, d.w)), k = half < 1e-5 ? g : Math.sin(half * g) / Math.sin(half);
        f[m] = new Q(d.x * k, d.y * k, d.z * k, Math.cos(half * g)).normalize().multiply(mean);
      }
    });
    rx = rx.map((x) => x * stretch); rz = rz.map((z) => z * stretch);
  }
  header.takes.push({ take, stretch, at: values.length, n, run });
  for (let i = 0; i < n; i++) {
    const h = hips[i], a = way[i] - way[0];
    const g = new V(rx[i] - rx[0], 0, rz[i] - rz[0]).applyQuaternion(turnY(-way[0]));
    values.push(Math.round(h.x * 8192), Math.round(h.y * 8192), Math.round(h.z * 8192), contact[i][0] + 2 * contact[i][1],
      Math.round(g.x * 1024), Math.round(g.z * 1024), Math.round(a * 4096));
    for (let m = 0; m < names.length; m++) {
      // Take the marker jitter out.
      const b = rel[Math.max(0, i - 1)][m], c = rel[Math.min(n - 1, i + 1)][m];
      values.push(...rel[i][m].clone().slerp(b.clone().slerp(c, 0.5), 0.35).normalize().toArray().map((v) => Math.round(v * 32767)));
    }
  }
  const far = Math.hypot(rx[n - 1] - rx[0], rz[n - 1] - rz[0]);
  console.log(take, stretch, n, "frames", (far / (n / FPS)).toFixed(2), "legs/s, turn", ((way[n - 1] - way[0]) * 57.3).toFixed(0),
    "\n L", contact.map((c) => c[0]).join(""), "\n R", contact.map((c) => c[1]).join(""));
}
let json = JSON.stringify(header);
while ((json.length + 4) % 4) json += " ";
const out = Buffer.alloc(4 + json.length + values.length * 2);
out.writeUInt32LE(json.length, 0);
out.write(json, 4, "latin1");
values.forEach((v, i) => out.writeInt16LE(Math.max(-32768, Math.min(32767, v)), 4 + json.length + 2 * i));
fs.writeFileSync("player/body/locomotion.bin", out);
console.log("locomotion.bin", (out.length / 1024).toFixed(0) + " KB, leg", leg.toFixed(1));
