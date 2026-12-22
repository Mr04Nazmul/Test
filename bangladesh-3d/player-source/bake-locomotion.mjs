// Bake one man's walking and another's running into player/body/locomotion.bin.
// node bake-locomotion.mjs <folder with the Male2_*.bvh files> <folder with the Male1_*.bvh files>
//
// Motion capture data from the ACCAD Open Motion Project, The Ohio State
// University (CC BY 3.0). Whole takes are kept, not loops: the game picks the
// moment in them that fits what the player is doing (player/body/locomotion.js).
// Joints are stored as in captures.bin, away from the T-pose in model space, but
// relative to a root on the ground that follows the hips and their heading.
import fs from "node:fs";
import * as T from "three";
import { BVHLoader } from "three/addons/loaders/BVHLoader.js";
const V = T.Vector3, Q = T.Quaternion, FPS = 30, dirs = { 2: process.argv[2], 1: process.argv[3] };
const joints = { Hips: "Hips", Spine: "ToSpine", Spine1: "Spine", Spine2: "Spine1", Neck: "Neck", Head: "Head" };
for (const s of ["Left", "Right"])
  for (const j of ["Shoulder", "Arm", "ForeArm", "Hand", "UpLeg", "Leg", "Foot", "ToeBase"]) joints[s + j] = s + j;
const names = Object.keys(joints);

// take, seconds to use, stretch: longer steps for speeds nobody ran in the hall
const takes = [
  ["B1_StandToWalk"], ["B2_WalkToStand"], ["B3_Walk"],
  ["B9_WalkTurnLeft90"], ["B10_WalkTurnLeft45"], ["B11_WalkTurnLeft135"], ["B12_WalkTurnRight90"],
  ["B13_WalkTurnRight135"], ["B14_WalkTurnRight45"], ["B15_WalkTurnAround"], ["B16_WalkTurnChange"],
  // More of his plain steps, from takes that end in something else.
  ["B17_WalkToHopToWalk", [0, 1.5]], ["B19_WalkToPickUpBox", [0, 2]], ["B26_WalkToSkip", [0, 1.3]],
  ["D7_WalkToBow", [0, 2.2]], ["D5_ReadyToWalkAway", [1.8, 9]], ["C18_RunToHopToWalk", [1.4, 3.7]],
  // The first man of the same collection runs faster and freer: at 4.8 m/s, with
  // an even speed, both feet are off the ground 40% of the time.
  ["1/C01_StandToRun"], ["1/C02_RunToStand"], ["1/C03_Run"], ["1/C04_RunToWalk"], ["1/C05_WalkToRun"],
  ["1/C11_RunTurnLeft90"], ["1/C12_RunTurnLeft45"], ["1/C13_RunTurnLeft135"], ["1/C14_RunTurnRight90"],
  ["1/C15_RunTurnRight45"], ["1/C16_RunTurnRight135"], ["1/C17_RunTurnAround"], ["1/C18_RunTurnChangeDirection"],
];

const man = (take) => (take.startsWith("1/") ? 1 : 2);
function read(take) {
  const { skeleton, clip } = new BVHLoader().parse(fs.readFileSync(`${dirs[man(take)]}/Male${man(take)}_${take.replace("1/", "")}.bvh`, "utf8"));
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
const child = { Arm: "ForeArm", ForeArm: "Hand", UpLeg: "Leg", Leg: "Foot" };
function fit(take) {
const stand = read(take), pose = stand[Math.floor(stand.length / 2)];
const across = pose.p.LeftUpLeg.clone().sub(pose.p.RightUpLeg).setY(0).normalize();
const face = Math.atan2(-across.z, across.x), upright = turnY(-face);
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
return { bind, leg: pose.p.Hips.y - (pose.p.LeftFoot.y + pose.p.RightFoot.y) / 2 };
}
const men = { 1: fit("1/A1_Stand"), 2: fit("A1_Stand") };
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
// The same with a measure of its own for nodding (x), turning (y) and tipping (z).
const shaped = (q, mean, [x, y, z]) => {
  const d = q.clone().multiply(mean.clone().invert());
  if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
  const half = Math.acos(Math.min(1, d.w)), k = half < 1e-5 ? 2 : (2 * half) / Math.sin(half), v = new V(d.x * k * x, d.y * k * y, d.z * k * z), a = v.length();
  return (a < 1e-6 ? new Q() : new Q().setFromAxisAngle(v.divideScalar(a), a)).multiply(mean);
};
// Average of a joint over the second around every frame.
const means = (was, m) => was.map((_, i) => {
  const span = 0.5 * FPS, from = Math.max(0, i - span), mean = was[from][m].clone();
  for (let k = from + 1, c = 1; k <= Math.min(was.length - 1, i + span); k++) mean.slerp(was[k][m], 1 / ++c);
  return mean;
});
// How a tough man carries himself. Every movement stays his own and in its own
// time: the hips hardly swing or tip, the chest and shoulders turn more but do
// not lean from side to side, so the waist stays firm. On top of that
// comes only a way of standing: chest up, arms clear of the ribs, feet apart.
const GAIN = { Hips: [0.6, 0.35, 0.2], Spine: [0.8, 0.8, 0.2], Spine1: [0.9, 1.2, 0.2], Spine2: [1, 1.45, 0.22], Shoulder: [1, 1.5, 0.45], Neck: [1, 1, 0.4], Head: [1, 1, 0.5] };
const UP = { Spine: -0.03, Spine1: -0.06, Spine2: -0.09, Shoulder: -0.05, Neck: 0.02 };
const X = new V(1, 0, 0), Z = new V(0, 0, 1);
function firm(rel, gain, on) {
  const was = rel.map((f) => f.map((q) => q.clone()));
  names.forEach((name, m) => {
    const g = gain[name.replace(/^(Left|Right)/, "")];
    if (g) means(was, m).forEach((mean, i) => { rel[i][m] = shaped(was[i][m], mean, g.map((v) => 1 + (v - 1) * on[i])); });
  });
}
function carry(rel, hips, speed) {
  firm(rel, GAIN, speed.map((v) => T.MathUtils.smoothstep(v, 0.35, 1)));
  rel.forEach((f, i) => {
    const on = T.MathUtils.smoothstep(speed[i], 0.35, 1);
    names.forEach((name, m) => {
      const [, side, limb] = name.match(/^(Left|Right)(.*)$/) || [], part = limb || name, sign = side === "Left" ? 1 : -1;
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
    hips[i].x *= 1 - 0.55 * on;
  });
}

// Running he puts his chest into it, eyes level, elbows bent. The faster the more.
const INTO = { Hips: 0.05, Spine: 0.08, Spine1: 0.11, Spine2: 0.13, Neck: 0.08, Head: 0.03 };
const STEADY = { Hips: [0.8, 0.45, 0.2], Spine: [0.8, 0.7, 0.2], Spine1: [0.9, 0.9, 0.22], Spine2: [1, 1, 0.25], Shoulder: [1, 1, 0.5], Neck: [1, 1, 0.4], Head: [1, 1, 0.5] };
function drive(rel, hips, speed) {
  firm(rel, STEADY, speed.map((v) => T.MathUtils.smoothstep(v, 0.6, 2)));
  rel.forEach((f, i) => {
    const on = T.MathUtils.smoothstep(speed[i], 1.8, 4);
    hips[i].x *= 1 - 0.6 * on;
    // Feet land under their own hip, not on one line, toes a little out.
    for (const [side, sign] of [["Left", 1], ["Right", -1]]) {
      for (const k of ["UpLeg", "Leg"]) f[names.indexOf(side + k)].premultiply(new Q().setFromAxisAngle(Z, sign * 0.075 * on));
      for (const k of ["UpLeg", "Leg", "Foot", "ToeBase"]) f[names.indexOf(side + k)].multiply(turnY(sign * 0.07 * on));
    }
    for (const k in INTO) f[names.indexOf(k)].premultiply(new Q().setFromAxisAngle(X, INTO[k] * on));
    for (const [side, sign] of [["Left", 1], ["Right", -1]]) {
      const at = (k) => names.indexOf(side + k), out = new V(sign * 0.99, -0.14, 0);
      const elbow = out.clone().applyQuaternion(f[at("Arm")]).cross(out.clone().applyQuaternion(f[at("ForeArm")]));
      if (elbow.length() < 0.15) continue;
      const bend = new Q().setFromAxisAngle(elbow.normalize(), 0.22 * on);
      for (const k of ["ForeArm", "Hand"]) f[at(k)].premultiply(bend);
    }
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

// The hall was a second and a half long at his full speed. Two whole strides,
// from one landing of the left foot to the same landing two strides on, are
// joined end to end. What differs between the ends is spread over the whole length.
const kept = {};
const STRIDES = [["1/C03_Run", 0, 38]], ROUNDS = 5;
// His markers sat a little differently on the two legs, which looks like a limp
// when the same strides come round. Each step is brought most of the way to the
// mean of itself and the mirrored step of the other leg, half a stride later.
function even(rel, hips, contact, half, by = 0.42) {
  const n = rel.length, was = rel.map((f) => f.map((q) => q.clone())), h = hips.map((v) => v.clone()), c = contact.map((k) => [...k]);
  const other = names.map((k) => names.indexOf(k.startsWith("Left") ? k.replace("Left", "Right") : k.replace("Right", "Left")));
  for (let i = 0; i < n; i++) {
    const at = i + half, a = Math.floor(at) % n, b = (a + 1) % n, u = at - Math.floor(at);
    names.forEach((_, m) => {
      const q = was[a][other[m]].clone().slerp(was[b][other[m]], u);
      rel[i][m].slerp(new Q(q.x, -q.y, -q.z, q.w), by);
    });
    const o = h[a].clone().lerp(h[b], u);
    hips[i].lerp(o.setX(-o.x), by);
    contact[i] = [0, 1].map((s) => (c[i][s] || c[a][1 - s] || c[b][1 - s] ? 1 : 0));
  }
}
function sprints(name, by) {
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
      const early = half * (1 - u), late = half * u;
      rel.push(q.map((o, m) => new Q().slerp(before.q[m].clone().invert(), early).multiply(new Q().slerp(after.q[m], late)).multiply(o)));
      hips.push(h.clone().addScaledVector(before.h, -early).addScaledVector(after.h, late));
      contact.push(kept[take].contact[a + x]);
    }
  }
  even(rel, hips, contact, (STRIDES[0][2] - STRIDES[0][1]) / 4);
  if (by !== 1) longer(rel, by);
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
  emit({ take: name, stretch: by, run: true }, rel, hips, contact, rel.map(() => 0), rel.map((_, i) => i * mean), rel.map(() => 0));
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

const header = { fps: FPS, joints: names, takes: [], source: "ACCAD Open Motion Project, The Ohio State University (CC BY 3.0), Male 1 and Male 2" }, values = [];
let floor0 = null;
for (const [take, range, stretch = 1] of takes) {
  const { bind, leg } = men[man(take)];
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
  const run = man(take) === 1, soft = (run ? 0.26 : 0.36) * FPS;
  const way = yaw.map((_, i) => bell(yaw, i, soft));
  const hx = frames.map((f) => f.p.Hips.x / leg), hz = frames.map((f) => f.p.Hips.z / leg), hy = frames.map((f) => f.p.Hips.y / leg);
  let rx = hx.map((_, i) => bell(hx, i, soft)), rz = hz.map((_, i) => bell(hz, i, soft));
  // The markers of one foot may sit higher than the other's: a floor for each.
  const floors = Object.fromEntries(["Left", "Right"].map((s) => [s, frames.map((f) => f.p[s + "ToeBase"].y / leg).sort((a, b) => a - b)[Math.floor(n * 0.04)]]));
  const low = run ? (floors.Left + floors.Right) / 2 : Math.min(floors.Left, floors.Right);
  // Relative to the root.
  let rel = q.map((f, i) => f.map((a) => turnY(-way[i]).multiply(a)));
  const hips = frames.map((_, i) => new V(hx[i] - rx[i], hy[i] - low, hz[i] - rz[i]).applyQuaternion(turnY(-way[i])));
  // He watches the floor of the hall. Look where one is going instead.
  for (const f of rel) for (const [k, a] of [["Neck", -0.1], ["Head", -0.2]]) f[names.indexOf(k)].premultiply(new Q().setFromAxisAngle(new V(1, 0, 0), a));
  (run ? drive : carry)(rel, hips, frames.map((_, i) => {
    const a = Math.max(0, i - 4), b = Math.min(n - 1, i + 4);
    return (Math.hypot(rx[b] - rx[a], rz[b] - rz[a]) * 0.903 * FPS) / (b - a);
  }));
  const contact = frames.map((f, i) => ["Left", "Right"].map((s) => {
    const a = frames[Math.max(0, i - 1)].p, b = frames[Math.min(n - 1, i + 1)].p, dt = (Math.min(n - 1, i + 1) - Math.max(0, i - 1)) / FPS;
    const move = (k, a, b) => Math.hypot(b[s + k].x - a[s + k].x, b[s + k].z - a[s + k].z) / leg;
    // A running foot stands for five frames only. It counts from the frame it
    // lands on to the frame it leaves from: still on one side is enough.
    const v = (k) => (run ? Math.min(...[[a, f.p], [f.p, b]].filter(([x, y]) => x !== y).map(([x, y]) => move(k, x, y) * FPS)) : move(k, a, b) / dt);
    const y = f.p[s + "ToeBase"].y / leg - (run ? floors[s] : low);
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
// This figure is a fifth smaller than he was and still runs 5.3 m/s. So at full
// speed it takes longer steps, as men do, not only quicker ones.
sprints("Run", 1);
sprints("Sprint", 1.13);
let json = JSON.stringify(header);
while ((json.length + 4) % 4) json += " ";
const out = Buffer.alloc(4 + json.length + values.length * 2);
out.writeUInt32LE(json.length, 0);
out.write(json, 4, "latin1");
values.forEach((v, i) => out.writeInt16LE(Math.max(-32768, Math.min(32767, v)), 4 + json.length + 2 * i));
fs.writeFileSync("player/body/locomotion.bin", out);
console.log("locomotion.bin", (out.length / 1024).toFixed(0) + " KB, legs", men[1].leg.toFixed(1), men[2].leg.toFixed(1));
