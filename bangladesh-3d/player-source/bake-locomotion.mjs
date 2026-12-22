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
  ["C3_Run", null, 1.13], ["C3_Run", null, 1.26],
  ["C11_RunTurnLeft90", null, 1.2], ["C12_RunTurnLeft45", null, 1.2], ["C14_RunTurnRight90", null, 1.2], ["C15_RunTurnRight45", null, 1.2],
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
  const run = take[0] === "C" && !range, soft = (run ? 0.26 : 0.36) * FPS;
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
  if (!run) {
    // A broad man's walk on narrower hips: the pelvis stays calm under a moving
    // chest, the feet land a hand's width apart and point a little outwards.
    const span = 0.5 * FPS, calm = rel.map((_, i) => {
      const mean = rel[Math.max(0, i - span)][0].clone();
      let c = 1;
      for (let k = Math.max(0, i - span) + 1; k <= Math.min(n - 1, i + span); k++) mean.slerp(rel[k][0], 1 / ++c);
      return rel[i][0].clone().slerp(mean, 0.55);
    });
    rel.forEach((f, i) => {
      f[0] = calm[i];
      hips[i].x *= 0.7;
      for (const [s, sign] of [["Left", 1], ["Right", -1]]) for (const part of ["UpLeg", "Leg", "Foot", "ToeBase"]) {
        const o = f[names.indexOf(s + part)];
        o.multiply(turnY((sign * 6.5 * Math.PI) / 180));
        if (/Leg/.test(part)) o.premultiply(new Q().setFromAxisAngle(new V(0, 0, 1), (sign * 2.7 * Math.PI) / 180));
      }
    });
  }
  const contact = frames.map((f, i) => ["Left", "Right"].map((s) => {
    const a = frames[Math.max(0, i - 1)].p, b = frames[Math.min(n - 1, i + 1)].p, dt = (Math.min(n - 1, i + 1) - Math.max(0, i - 1)) / FPS;
    const v = (k) => Math.hypot(b[s + k].x - a[s + k].x, b[s + k].z - a[s + k].z) / leg / dt;
    const y = f.p[s + "ToeBase"].y / leg - low;
    return y < (run ? 0.045 : 0.055) && Math.min(v("ToeBase"), v("Foot")) < (run ? 0.85 : 0.55) ? 1 : 0;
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
// How he carries himself while walking: the shoulders, chest and arms of a
// muscular, heavyset man (CMU 17_09), with a share of the shoulder roll and the
// easy backward lean of another who swaggers (CMU 91_12). Several of their
// steps are kept, each on a clock that is 0 at the left mid-stance.
const STEPS = 6, BEATS = 24, cmu = process.argv[3];
function strides(take, only) {
  const { skeleton, clip } = new BVHLoader().parse(fs.readFileSync(`${cmu}/${take}.bvh`, "utf8"));
  const root = skeleton.bones[0], mixer = new T.AnimationMixer(root), B = Object.fromEntries(skeleton.bones.map((b) => [b.name, b]));
  const map = { ...Object.fromEntries(names.map((n) => [n, n])), Spine: "LowerBack", Spine1: "Spine", Spine2: "Spine1" };
  mixer.clipAction(clip).play();
  const look = (t) => { mixer.setTime(t); root.updateMatrixWorld(true); };
  look(0);
  const T0 = names.map((n) => B[map[n]].getWorldQuaternion(new Q()).invert()), size = B.Hips.getWorldPosition(new V()).y - B.LeftFoot.getWorldPosition(new V()).y;
  const rows = [];
  for (let t = 1 / 60; t < clip.duration - 0.02; t += 1 / 60) {
    look(t);
    const at = (n) => B[n].getWorldPosition(new V()).divideScalar(size);
    rows.push({ h: at("Hips"), l: at("LeftFoot"), r: at("RightFoot"), q: names.map((n, i) => B[map[n]].getWorldQuaternion(new Q()).multiply(T0[i])) });
  }
  // The way he goes, without the sway of single steps.
  const sx = rows.map((o) => o.h.x), sz = rows.map((o) => o.h.z);
  const px = rows.map((_, i) => (i % 3 ? 0 : bell(sx, i, 27))), pz = rows.map((_, i) => (i % 3 ? 0 : bell(sz, i, 27)));
  const way = rows.map((_, i) => { const a = Math.max(0, Math.floor(i / 3) * 3 - 6), b = Math.min(Math.floor((rows.length - 1) / 3) * 3, a + 12); return [px[b] - px[a], pz[b] - pz[a], (b - a) / 60]; });
  const speed = way.map(([x, z, t]) => Math.hypot(x, z) / t), head = way.map(([x, z]) => Math.atan2(x, z));
  const lead = rows.map((o, i) => (o.l.x - o.h.x) * Math.sin(head[i]) + (o.l.z - o.h.z) * Math.cos(head[i]));
  const mid = [];
  for (let i = 1; i < rows.length; i++) if (lead[i - 1] > 0 && lead[i] <= 0 && rows[i].l.y < rows[i].r.y + 0.05 && speed[i] > 0.4 && (!mid.length || i - mid.at(-1) > 30)) mid.push(i);
  // The hall is short and he keeps turning round: take each straight stride.
  const good = [];
  for (let k = 1; k < mid.length; k++) {
    const t = (mid[k] - mid[k - 1]) / 60;
    if (t < 0.9 || t > 1.75) continue;
    // Straight means that the hips point the same way all along. That way is
    // ahead, whatever the smoothed path near a turn says.
    const yaws = rows.slice(mid[k - 1], mid[k] + 1).map((o) => { const f = new V(0, 0, 1).applyQuaternion(o.q[0]); return [f.x, f.z]; });
    const face = Math.atan2(yaws.reduce((n, y) => n + y[0], 0), yaws.reduce((n, y) => n + y[1], 0));
    const off = yaws.map(([x, z]) => { const a = Math.atan2(x, z) - face; return Math.atan2(Math.sin(a), Math.cos(a)) * 57.3; });
    // The chest too has to swing evenly to both sides.
    const c = rows.slice(mid[k - 1], mid[k] + 1).map((o) => { const f = new V(0, 0, 1).applyQuaternion(o.q[names.indexOf("Spine2")]), a = Math.atan2(f.x, f.z) - face; return Math.atan2(Math.sin(a), Math.cos(a)) * 57.3; });
    const side = c.reduce((n, v) => n + v, 0) / c.length, drift = off.at(-1) - off[0];
    if (process.env.V) console.log("  ", (mid[k - 1] / 60).toFixed(1), t.toFixed(2) + "s hips", Math.min(...off).toFixed(0), Math.max(...off).toFixed(0), "drift", drift.toFixed(0), "chest", Math.min(...c).toFixed(0), Math.max(...c).toFixed(0), "mean", side.toFixed(0));
    if (only ? Math.abs(mid[k - 1] / 60 - only) < 0.3 : Math.abs(drift) < 14 && Math.max(...off.map(Math.abs)) < 24 && Math.abs(side) < 9) good.push([mid[k - 1], mid[k], face]);
  }
  console.log(take, good.length, "straight strides of", good.map(([a, b]) => ((b - a) / 60).toFixed(2)).join(" "), "s");
  const sample = (k, u) => {
    const [a, b, face] = good[k % good.length], x = a + u * (b - a), i = Math.floor(x), f = x - i, j = Math.min(i + 1, rows.length - 1), turn = turnY(-face);
    return rows[i].q.map((q, m) => turn.clone().multiply(q.clone().slerp(rows[j].q[m], f)));
  };
  // Where one stride ends and the next begins, both give half way.
  const gap = (from, to, m) => { const d = to[m].clone().multiply(from[m].clone().invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); return new Q().slerp(d, 0.5); };
  return (k, u) => {
    const now = sample(k, u), last = (k + STEPS - 1) % STEPS, next = (k + 1) % STEPS;
    const start = sample(k, 0), before = sample(last, 1), end = sample(k, 1), after = sample(next, 0);
    const a = 1 - T.MathUtils.smoothstep(u, 0, 0.5), b = T.MathUtils.smoothstep(u, 0.5, 1);
    return now.map((q, m) => new Q().slerp(gap(start, before, m), a).multiply(new Q().slerp(gap(end, after, m), b)).multiply(q));
  };
}
// The one good stride of the swagger, averaged with its own mirror image half a
// stride later, so that it leans to neither side.
const even = (step) => {
  const pair = names.map((n) => names.indexOf(n.replace(/^(Left|Right)/, (s) => (s === "Left" ? "Right" : "Left"))));
  return (k, u) => {
    const a = step(0, u), b = step(0, (u + 0.5) % 1);
    return a.map((q, m) => { const o = b[pair[m]]; return q.slerp(new Q(o.x, -o.y, -o.z, o.w), 0.5); });
  };
};
{
  const heavy = strides("17_09"), easy = even(strides("91_12", 12.8));
  const share = (n) => (/Head/.test(n) ? 0.15 : /Neck/.test(n) ? 0.3 : /Spine/.test(n) ? 0.5 : /Shoulder/.test(n) ? 0.45 : /UpLeg|Leg|Foot|Toe|Hips/.test(n) ? 0 : 0.35);
  header.manner = { at: values.length, steps: STEPS, beats: BEATS };
  for (let k = 0; k < STEPS; k++) for (let b = 0; b < BEATS; b++) {
    const p = heavy(k, b / BEATS), q = easy(k, b / BEATS);
    p.forEach((o, m) => o.slerp(q[m], share(names[m])));
    for (const o of p) values.push(...o.normalize().toArray().map((v) => Math.round(v * 32767)));
  }
}
let json = JSON.stringify(header);
while ((json.length + 4) % 4) json += " ";
const out = Buffer.alloc(4 + json.length + values.length * 2);
out.writeUInt32LE(json.length, 0);
out.write(json, 4, "latin1");
values.forEach((v, i) => out.writeInt16LE(Math.max(-32768, Math.min(32767, v)), 4 + json.length + 2 * i));
fs.writeFileSync("player/body/locomotion.bin", out);
console.log("locomotion.bin", (out.length / 1024).toFixed(0) + " KB, leg", leg.toFixed(1));
