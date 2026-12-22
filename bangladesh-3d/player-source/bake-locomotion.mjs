// Bake one man's walking and running into player/body/locomotion.bin.
// node bake-locomotion.mjs <folder with the Male2_*.bvh files> <folder with CMU NN_NN.bvh files>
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
  // More of his plain steps, from takes that end in something else.
  ["B17_WalkToHopToWalk", [0, 1.5]], ["B19_WalkToPickUpBox", [0, 2]], ["B26_WalkToSkip", [0, 1.3]],
  ["D7_WalkToBow", [0, 2.2]], ["D5_ReadyToWalkAway", [1.8, 9]], ["C18_RunToHopToWalk", [1.4, 3.7]],
  // He never sprinted. A man of the CMU collection did (subject 127).
  ["127_03", [1.3, 9]], ["127_04", [2, 9]], ["127_05", [0, 1.9]], ["127_06"], ["127_07"], ["127_08"],
  ["C11_RunTurnLeft90", null, 1.2], ["C12_RunTurnLeft45", null, 1.2], ["C14_RunTurnRight90", null, 1.2], ["C15_RunTurnRight45", null, 1.2],
];

// CMU's skeletons begin with a T-pose of their own. Everything is brought to
// the size and the joints of the first man.
function sprinter(take) {
  const { skeleton, clip } = new BVHLoader().parse(fs.readFileSync(`${process.argv[3]}/${take}.bvh`, "utf8"));
  const root = skeleton.bones[0], mixer = new T.AnimationMixer(root), B = Object.fromEntries(skeleton.bones.map((b) => [b.name, b]));
  const map = { ...Object.fromEntries(names.map((n) => [n, n])), Spine: "LowerBack", Spine1: "Spine", Spine2: "Spine1" };
  mixer.clipAction(clip).play();
  const look = (t) => { mixer.setTime(t); root.updateMatrixWorld(true); }, at = (n) => B[map[n]].getWorldPosition(new V());
  look(0);
  const T0 = names.map((n) => B[map[n]].getWorldQuaternion(new Q()).invert()), size = leg / (at("Hips").y - (at("LeftFoot").y + at("RightFoot").y) / 2);
  const frames = [];
  for (let t = 0.04; t < clip.duration - 0.02; t += 1 / FPS) {
    look(t);
    frames.push({ p: Object.fromEntries(names.map((n) => [n, at(n).multiplyScalar(size)])), q: names.map((n, i) => B[map[n]].getWorldQuaternion(new Q()).multiply(T0[i]).multiply(bind[i].clone().invert())) });
  }
  // The floor of this hall climbs a little in his data. Level it by the
  // height of the toes that stand still.
  const still = [];
  for (const j of ["LeftToeBase", "RightToeBase"]) for (let i = 1; i < frames.length - 1; i++) {
    const a = frames[i - 1].p[j], b = frames[i + 1].p[j];
    if ((Math.hypot(b.x - a.x, b.z - a.z) * FPS) / 2 / leg < 0.35) still.push([i, frames[i].p[j].y]);
  }
  const mx = still.reduce((n, p) => n + p[0], 0) / still.length, my = still.reduce((n, p) => n + p[1], 0) / still.length;
  const climb = still.reduce((n, p) => n + (p[0] - mx) * (p[1] - my), 0) / still.reduce((n, p) => n + (p[0] - mx) ** 2, 0);
  console.log(take, "floor climbs", (climb * FPS / leg * 100).toFixed(1), "% of a leg a second");
  frames.forEach((f, i) => { for (const n of names) f.p[n].y -= climb * (i - mx); });
  return frames;
}
function read(take) {
  if (/^\d/.test(take)) return sprinter(take);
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
  // Upper and lower arms slope 8 degrees down in the T-pose of captures.js.
  if (part === "Arm" || part === "ForeArm") away = swing(new V(sign * 0.99, -0.14, 0), line(n, s + child[part]));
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

// A turn made larger or smaller about its mean.
const scaled = (q, mean, g) => {
  const d = q.clone().multiply(mean.clone().invert());
  if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
  const half = Math.acos(Math.min(1, d.w)), k = half < 1e-5 ? g : Math.sin(half * g) / Math.sin(half);
  return new Q(d.x * k, d.y * k, d.z * k, Math.cos(half * g)).normalize().multiply(mean);
};
// How a tough man carries himself. Every movement stays his own and in its own
// time: the hips swing less, the chest, shoulders and arms more. On top of that
// comes only a way of standing: chest up, arms clear of the ribs, feet apart.
const GAIN = { Hips: 0.6, Spine: 1.2, Spine1: 1.5, Spine2: 1.7, Shoulder: 1.6, Arm: 1, ForeArm: 1 };
const UP = { Spine: -0.03, Spine1: -0.06, Spine2: -0.09, Shoulder: -0.05, Neck: 0.02 };
const X = new V(1, 0, 0), Z = new V(0, 0, 1);
function carry(rel, hips, speed) {
  const n = rel.length, span = 0.5 * FPS, was = rel.map((f) => f.map((q) => q.clone()));
  rel.forEach((f, i) => {
    const on = T.MathUtils.smoothstep(speed[i], 0.35, 1);
    names.forEach((name, m) => {
      const [, side, limb] = name.match(/^(Left|Right)(.*)$/) || [], part = limb || name, sign = side === "Left" ? 1 : -1;
      if (GAIN[part]) {
        const from = Math.max(0, i - span), mean = was[from][m].clone();
        for (let k = from + 1, c = 1; k <= Math.min(n - 1, i + span); k++) mean.slerp(was[k][m], 1 / ++c);
        f[m] = scaled(was[i][m], mean, 1 + (GAIN[part] - 1) * on);
      }
      const tilt = (axis, a) => f[m].premultiply(new Q().setFromAxisAngle(axis, a * on));
      if (UP[part]) tilt(X, UP[part]);
      if (part === "Arm") tilt(Z, sign * 0.09);
      if (part === "ForeArm") tilt(Z, sign * 0.05);
      if (/^(UpLeg|Leg|Foot|ToeBase)$/.test(part)) f[m].multiply(turnY(sign * 0.113 * on));
      if (/^(UpLeg|Leg)$/.test(part)) tilt(Z, sign * 0.047);
    });
    // Hands in line with the forearm instead of hanging from the wrist.
    for (const [side, sign] of [["Left", 1], ["Right", -1]]) {
      const out = new V(sign, 0, 0), fore = f[names.indexOf(side + "ForeArm")], hand = f[names.indexOf(side + "Hand")];
      const hang = swing(out, new V(sign * 0.99, -0.14, 0).applyQuaternion(fore)).multiply(new Q().setFromAxisAngle(X, 0.25));
      fore.slerp(hang.clone().multiply(swing(new V(sign * 0.99, -0.14, 0), out)), 0.4 * on);
      hand.slerp(hang, 0.85 * on);
    }
    hips[i].x *= 1 - 0.3 * on;
  });
}

// Swing the limbs further about their own average over a stride.
function longer(rel, by) {
  const gain = { UpLeg: by, Leg: 1 + (by - 1) * 0.55, Foot: 1 + (by - 1) * 0.4, ToeBase: 1 + (by - 1) * 0.4, Arm: 1 + (by - 1) * 0.6, ForeArm: 1 + (by - 1) * 0.5, Hand: 1 + (by - 1) * 0.5 };
  names.forEach((name, m) => {
    const g = gain[name.replace(/^(Left|Right)/, "")];
    if (!g) return;
    const mean = rel[0][m].clone();
    for (let i = 1; i < rel.length; i++) mean.slerp(rel[i][m], 1 / (i + 1));
    for (const f of rel) f[m] = scaled(f[m], mean, g);
  });
}

// The sprints last hardly a second each. Whole strides of them, from one
// landing of the right foot to the next, are joined into one long run: where
// two meet, each gives way by half, and the difference fades over half a stride.
const kept = {};
const STRIDES = [["127_08", 11, 30], ["127_07", 9, 31], ["127_08", 11, 30], ["127_06", 5, 26]], ROUNDS = 3, LONGER = 1.16;
function sprints() {
  const at = (k) => STRIDES[(k + STRIDES.length) % STRIDES.length], half = 0.5;
  const pose = (k, x) => {
    const [take, a] = at(k), { rel, hips } = kept[take], i = a + x;
    return { q: rel[i], h: hips[i] };
  };
  const seam = (k) => { // from the end of stride k-1 to the start of stride k
    const [, a, b] = at(k - 1), last = pose(k - 1, b - a), first = pose(k, 0);
    return { q: first.q.map((o, m) => { const d = o.clone().multiply(last.q[m].clone().invert()); return d.w < 0 ? new Q(-d.x, -d.y, -d.z, -d.w) : d; }), h: first.h.clone().sub(last.h) };
  };
  const rel = [], hips = [], contact = [];
  for (let k = 0; k < ROUNDS * STRIDES.length; k++) {
    const [take, a, b] = at(k), n = b - a, before = seam(k), after = seam(k + 1);
    for (let x = 0; x < n; x++) {
      const { q, h } = pose(k, x), u = x / n;
      const early = half * (1 - T.MathUtils.smoothstep(u, 0, 0.5)), late = half * T.MathUtils.smoothstep(u, 0.5, 1);
      rel.push(q.map((o, m) => new Q().slerp(before.q[m].clone().invert(), early).multiply(new Q().slerp(after.q[m], late)).multiply(o)));
      hips.push(h.clone().addScaledVector(before.h, -early).addScaledVector(after.h, late));
      contact.push(kept[take].contact[a + x]);
    }
  }
  longer(rel, LONGER);
  // He is still speeding up and leans into it. At full speed men run taller.
  for (const f of rel) for (const [k, a] of [["Hips", -0.1], ["Spine", -0.15], ["Spine1", -0.17], ["Spine2", -0.17], ["Neck", 0.04], ["Head", 0.1]]) f[names.indexOf(k)].premultiply(new Q().setFromAxisAngle(X, a));
  // The ground passes as fast as the feet that stand on it go back.
  const toe = (i, s) => {
    const o = hips[i].clone();
    for (const [n, x, y, z] of [["Hips", s === "Left" ? 0.1 : -0.1, -0.03, 0], [s + "UpLeg", 0, -0.48, 0], [s + "Leg", 0, -0.49, 0], [s + "Foot", 0, -0.09, 0.12]]) o.add(new V(x, y, z).applyQuaternion(rel[i][names.indexOf(n)]));
    return o;
  };
  const back = [];
  for (let i = 1; i < rel.length - 1; i++) ["Left", "Right"].forEach((s, k) => {
    if (contact[i - 1][k] && contact[i][k] && contact[i + 1][k]) back.push([i, (toe(i - 1, s).z - toe(i + 1, s).z) * 0.5]);
  });
  const mean = back.reduce((n, b) => n + b[1], 0) / back.length;
  console.log("sprint: feet go back at", (mean * FPS).toFixed(2), "legs/s, spread", (Math.sqrt(back.reduce((n, b) => n + (b[1] - mean) ** 2, 0) / back.length) * FPS).toFixed(2));
  emit({ take: "Sprint", stretch: LONGER, run: true }, rel, hips, contact, rel.map(() => 0), rel.map((_, i) => i * mean), rel.map(() => 0));
}

function emit(info, rel, hips, contact, rx, rz, way) {
  const n = rel.length, { take, stretch } = info;
  header.takes.push({ take, stretch, at: values.length, n, run: info.run });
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

const header = { fps: FPS, joints: names, takes: [], source: "ACCAD Open Motion Project, The Ohio State University (CC BY 3.0), Male 2; mocap.cs.cmu.edu, subject 127" }, values = [];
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
  const run = /^\d/.test(take) || (take[0] === "C" && !range), soft = (run ? 0.26 : 0.36) * FPS;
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
  if (!run) carry(rel, hips, frames.map((_, i) => {
    const a = Math.max(0, i - 4), b = Math.min(n - 1, i + 4);
    return (Math.hypot(rx[b] - rx[a], rz[b] - rz[a]) * 0.903 * FPS) / (b - a);
  }));
  const contact = frames.map((f, i) => ["Left", "Right"].map((s) => {
    const a = frames[Math.max(0, i - 1)].p, b = frames[Math.min(n - 1, i + 1)].p, dt = (Math.min(n - 1, i + 1) - Math.max(0, i - 1)) / FPS;
    const v = (k) => Math.hypot(b[s + k].x - a[s + k].x, b[s + k].z - a[s + k].z) / leg / dt;
    const y = f.p[s + "ToeBase"].y / leg - low;
    return y < (run ? 0.045 : 0.055) && Math.min(v("ToeBase"), v("Foot")) < (run ? 0.85 : 0.55) ? 1 : 0;
  }));
  // Fill one-frame holes.
  for (const s of [0, 1]) for (let i = 1; i < n - 1; i++) if (contact[i - 1][s] === contact[i + 1][s]) contact[i][s] = contact[i - 1][s];
  if (stretch !== 1) {
    longer(rel, stretch);
    rx = rx.map((x) => x * stretch); rz = rz.map((z) => z * stretch);
  }
  kept[take] ??= { rel, hips, contact, rx, rz };
  emit({ take, stretch, run }, rel, hips, contact, rx, rz, way);
}
sprints();
let json = JSON.stringify(header);
while ((json.length + 4) % 4) json += " ";
const out = Buffer.alloc(4 + json.length + values.length * 2);
out.writeUInt32LE(json.length, 0);
out.write(json, 4, "latin1");
values.forEach((v, i) => out.writeInt16LE(Math.max(-32768, Math.min(32767, v)), 4 + json.length + 2 * i));
fs.writeFileSync("player/body/locomotion.bin", out);
console.log("locomotion.bin", (out.length / 1024).toFixed(0) + " KB, leg", leg.toFixed(1));
