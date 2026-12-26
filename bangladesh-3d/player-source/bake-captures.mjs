// Bake CMU BVH takes into player/body/captures.bin.
// node bake-captures.mjs <folder containing NN_NN.bvh files>
//
// Each joint is stored as its rotation away from the T-pose in model space, so
// one clip drives every character in the village whatever its bind axes are.
import fs from "node:fs";
import * as T from "three";
import { BVHLoader } from "three/addons/loaders/BVHLoader.js";
const V = T.Vector3,
  Q = T.Quaternion;
const FPS = 30;
export const joints = {
  Hips: "Hips", Spine: "LowerBack", Spine1: "Spine", Spine2: "Spine1",
  Neck: "Neck", Head: "Head",
};
for (const s of ["Left", "Right"])
  for (const j of ["Shoulder", "Arm", "ForeArm", "Hand", "UpLeg", "Leg", "Foot", "ToeBase"])
    joints[s + j] = s + j;

// name, take, [start, end] seconds, options
const takes = [
  ["RiseFront", "140_01", [1.2, 5.0], { rise: true }],
  ["RiseSide", "140_03", [1.0, 6.7], { rise: true }],
  ["RiseBack", "140_09", [0.6, 5.2], { rise: true }],
  // The markers of the folded leg were lost here and there: `steady` limits how far
  // a joint turns from one frame to the next, `curl` how far the back is bent.
  ["SitRise", "111_06", [5.3, 11.0], { rise: true, steady: 7, curl: 52 }],
  ["SitGround", "111_06", [3.7, 5.3], { rise: true }],
  ["LeapStand", "13_13", [1.2, 3.0], {}],
  ["LeapRun", "49_05", [0.25, 1.33], {}],
  ["Yawn", "111_32", [0.25, 5.2], {}],
  ["Stretch", "113_23", [0.6, 7.0], {}],
  ["Wave", "111_37", [0.2, 2.65], {}],
  ["Halt", "127_05", [0.35, 2.1], {}],
  ["Walk", "07_01", null, { gait: true, even: true }],
  // How the men walk: an ordinary man walking (43_01). His hips and legs are left
  // as recorded, opened 2.9 degrees because these narrower hips would bring the
  // feet from his 11 cm apart to 4; the arms lean towards a sterner walk (104_28).
  ["Stern", "104_28", [0.5, 4.2], { gait: true, even: true, source: true }],
  ["Stride", "43_01", null, { gait: true, even: true, wide: 2.9, wrist: 0.9, manner: ["Stern", 0, 0.3, 0.5] }],
  // A bigger runner: arms open and driving from the shoulder, on the legs of
  // the steadier one.
  ["Drive", "09_11", null, { gait: true, mirror: true, even: true, source: true }],
  ["Run", "16_46", [0.03, 1.08], { gait: true, mirror: true, even: true, mid: 0.43, wide: 0.8, open: 3, fist: 0.9, manner: ["Drive", 0, 0.75] }],
  // The database holds no true sprint. People run faster at nearly the same
  // cadence with longer steps, so the same runner swings further from the hip
  // and shoulder. `reach` scales each limb's swing about its mean direction.
  ["Sprint", "16_46", [0.03, 1.08], { gait: true, mirror: true, even: true, mid: 0.43, wide: 0.8, open: 7, fist: 0.9, manner: ["Drive", 0, 0.75], stride: 1.36,
    reach: { UpLeg: 1.3, Leg: 1.16, Foot: 1.12, ToeBase: 1.12, Arm: 1.3, ForeArm: 1.22, Hand: 1.22 } }],
  // Facing one way while going another. `face` is the heading of the body
  // against the direction of travel, in degrees.
  ["Back", "09_12", [12.0, 15.0], { gait: true, even: true, face: 180 }],
  ["Side", "69_42", [22.4, 25.8], { gait: true, face: -90 }],
  ["Eat", "80_33", [1.2, 15.0], {}],
  ["Sip", "79_41", [0.9, 8.9], {}],
  ["Call", "80_25", [1.7, 8.5], {}],
  ["Shake", "80_73", [0.3, 2.35], {}],
  ["Bench", "14_31", [1.25, 8.1], {}],
  // Obstacles. `yaw` is the heading in the take; `level` takes out slow turning
  // of the whole body; `reverse` turns a slow climb down into a climb up.
  ["StepOver", "40_07", [1.7, 3.6], { yaw: -92 }],
  ["HopOver", "40_07", [52.7, 54.35], { level: 0.5 }],
  ["Hurdle", "127_26", [0.33, 1.3], { yaw: -161 }],
  ["Scramble", "01_06", [3.2, 4.8], { level: 0.35 }],
  ["ClimbUp", "81_15", [9.6, 15.3], { level: 0.3, reverse: true }],
  ["StepUp", "40_07", [33.1, 35.0], { yaw: -92 }],
  // Fighting. `yaw` is the direction of the blow in the take.
  ["Guard", "14_01", [4.35, 4.85], { yaw: -90 }],
  ["Jab", "14_01", [4.75, 5.4], { yaw: -90 }],
  ["Cross", "14_01", [5.2, 5.95], { yaw: -90 }],
  ["Body", "14_01", [13.2, 13.95], { yaw: -90 }],
  ["Hook", "14_01", [37.08, 37.85], { yaw: -90 }],
  ["Kick", "113_13", [7.55, 9.3], { yaw: -90 }],
  ["Boot", "74_04", [0.95, 2.1], { yaw: 180 }],
  ["Left", "14_01", [24.0, 24.65], { yaw: -10 }],
  ["Upper", "14_01", [19.1, 19.8], { yaw: -10 }],
  ["Swing", "14_02", [8.1, 8.95], { yaw: -15 }],
  ["Front", "135_04", [2.55, 3.6], { yaw: 0 }],
  ["Round", "135_07", [0.45, 1.6], { yaw: 0 }],
  ["Limp", "105_16", [3.6, 7.2], { gait: true }],
  // Down on bent knees: standing still there, and walking on.
  ["LowStand", "136_09", [1.75, 2.35], {}],
  ["Low", "136_09", [3.3, 8.9], { gait: true, even: true }],
  ["Tired", "105_13", [5.0, 11.5], { gait: true }],
];
const dir = process.argv[2];
function load(take) {
  const { skeleton, clip } = new BVHLoader().parse(fs.readFileSync(`${dir}/${take}.bvh`, "utf8"));
  const root = skeleton.bones[0], mixer = new T.AnimationMixer(root);
  mixer.clipAction(clip).play();
  const B = Object.fromEntries(skeleton.bones.map((b) => [b.name, b]));
  const world = (n) => B[n].getWorldQuaternion(new Q());
  const at = (n) => B[n].getWorldPosition(new V());
  mixer.setTime(0);
  root.updateMatrixWorld(true);
  const bind = Object.fromEntries(Object.values(joints).map((n) => [n, world(n).invert()]));
  // Hip height over the ankle in the T-pose gives the scale.
  const leg = at("Hips").y - at("LeftFoot").y;
  const frames = [];
  for (let i = 1; i / FPS < clip.duration - 1e-3; i++) {
    mixer.setTime(i / FPS);
    root.updateMatrixWorld(true);
    const p = {};
    for (const n of ["Hips", "Head", "LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase"])
      p[n] = at(n).divideScalar(leg);
    frames.push({ p, q: Object.values(joints).map((n) => world(n).multiply(bind[n])) });
  }
  return { frames };
}
const toes = (f) => Math.min(f.p.LeftToeBase.y, f.p.RightToeBase.y);
function sole(frames) {
  return frames.reduce((y, f) => Math.min(y, toes(f)), Infinity);
}
const flat = (v) => new V(v.x, 0, v.z);
const heading = (q) => {
  const f = new V(0, 0, 1).applyQuaternion(q);
  return Math.atan2(f.x, f.z);
};
const turnY = (a) => new Q().setFromAxisAngle(new V(0, 1, 0), a);
function turned(frame, angle, origin) {
  const r = turnY(-angle);
  return {
    q: frame.q.map((q) => r.clone().multiply(q)),
    p: Object.fromEntries(Object.entries(frame.p).map(([k, v]) => [k, v.clone().sub(origin).applyQuaternion(r)])),
  };
}
const distance = (a, b) => a.q.reduce((s, q, i) => s + q.angleTo(b.q[i]) ** 2, 0);

// A cycle runs from one left mid-stance to the next. The runtime walk has its
// left mid-stance at MID (.43 at a run), so every gait shares one phase clock.
const MID = 0.54;
function cycle(frames, range, fastest, side) {
  const lo = range ? Math.round(range[0] * FPS) : 4, hi = range ? Math.round(range[1] * FPS) : frames.length - 2;
  const travel = flat(frames[hi].p.Hips).sub(flat(frames[lo].p.Hips));
  const ahead = travel.clone().normalize();
  const pace = (i, j) => flat(frames[j].p.Hips).distanceTo(flat(frames[i].p.Hips)) / (j - i);
  const lead = (i, s) => frames[i].p[s + "Foot"].clone().sub(frames[i].p.Hips).dot(ahead);
  const under = [];
  for (let i = lo; i < hi; i++)
    if (lead(i, "Left") > 0 && lead(i + 1, "Left") <= 0 && frames[i].p.LeftFoot.y < frames[i].p.RightFoot.y + 0.03) under.push(i);
  if (side) {
    // Stepping sideways the feet never pass each other. Use the moments they
    // are closest, when the trailing foot has come up to the leading one.
    under.length = 0;
    const gap = (i) => Math.abs(lead(i, "Left") - lead(i, "Right"));
    for (let i = lo + 1; i < hi; i++) if (gap(i) <= gap(i - 1) && gap(i) < gap(i + 1) && gap(i) < 0.32) under.push(i);
  }
  let best;
  for (let a = 0; a < under.length; a++)
    for (const s of [0]) {
      const i = under[a] + s, j = under[a + 1] + s;
      if (!(j < frames.length)) continue;
      const cost = distance(frames[i], frames[j]) - (fastest ? 40 * pace(i, j) : 0);
      if (!best || cost < best.cost) best = { i, j, cost };
    }
  if (!best) throw Error("No cycle; stances at " + under);
  return best;
}
const loops = {}, list0 = Object.keys(joints);
const names = Object.keys(joints), header = { fps: FPS, joints: names, clips: {} }, values = [];
for (const [name, take, range, opt] of takes) {
  const { frames } = load(take);
  if (opt.mirror) {
    // The take holds one full cycle of the right foot only: swap the sides.
    const other = (n) => n.replace(/^(Left|Right)/, (s) => (s === "Left" ? "Right" : "Left"));
    const list = Object.keys(joints), pair = list.map((n) => list.indexOf(other(n)));
    for (const f of frames) {
      f.p = Object.fromEntries(Object.entries(f.p).map(([k, v]) => [other(k), new V(-v.x, v.y, v.z)]));
      f.q = pair.map((k) => new Q(f.q[k].x, -f.q[k].y, -f.q[k].z, f.q[k].w));
    }
  }
  let rows, floor, meta = {};
  if (opt.gait) {
    const { i, j, cost } = cycle(frames, range, opt.fastest, Math.abs(opt.face) === 90);
    const n = j - i;
    floor = sole(frames.slice(i, j));
    const travel = flat(frames[j].p.Hips).sub(flat(frames[i].p.Hips));
    const yaw = Math.atan2(travel.x, travel.z) + ((opt.face || 0) * Math.PI) / 180;
    const way = turnY((-(opt.face || 0) * Math.PI) / 180);
    const along = new V(0, 0, 1).applyQuaternion(way);
    const src = frames.slice(i, j + 1).map((f, k) =>
      turned(f, yaw, flat(frames[i].p.Hips).addScaledVector(travel, k / n)));
    // Spread the seam over the cycle, then rotate it onto the shared phase.
    const seam = src[0].q.map((q, k) => q.clone().multiply(src[n].q[k].clone().invert()));
    const lift = src[0].p.Hips.clone().sub(src[n].p.Hips);
    const loop = src.slice(0, n).map((f, k) => {
      const u = k / n - 0.5;
      const dq = f.q.map((q, m) => new Q().slerp(seam[m].w < 0 ? seam[m].set(-seam[m].x, -seam[m].y, -seam[m].z, -seam[m].w) : seam[m], Math.abs(u) ).normalize());
      const signed = f.q.map((q, m) => (u > 0 ? dq[m] : dq[m].invert()).multiply(q));
      return { q: signed, hips: f.p.Hips.clone().addScaledVector(lift, u), p: f.p };
    });
    if (opt.even) {
      // Average each step with the mirror image of the opposite one.
      const list = Object.keys(joints), other = (n) => n.replace(/^(Left|Right)/, (s) => (s === "Left" ? "Right" : "Left"));
      const pair = list.map((n) => list.indexOf(other(n))), half = n / 2;
      const old = loop.map((f) => ({ q: f.q.map((q) => q.clone()), hips: f.hips.clone() }));
      loop.forEach((f, k) => {
        const a = (k + Math.floor(half)) % n, b = (k + Math.ceil(half)) % n;
        f.q.forEach((q, m) => {
          const r = old[a].q[pair[m]].clone().slerp(old[b].q[pair[m]], 0.5);
          q.slerp(r.set(r.x, -r.y, -r.z, r.w), 0.5);
        });
        f.hips.y = (old[k].hips.y + (old[a].hips.y + old[b].hips.y) / 2) / 2;
        f.hips.x = (old[k].hips.x - (old[a].hips.x + old[b].hips.x) / 2) / 2;
      });
    }
    // Contact: sole low and nearly still over the ground.
    const speed = travel.length() / n;
    const contact = loop.map((f, k) => ["Left", "Right"].map((s) => {
      const a = loop[(k + n - 1) % n].p[s + "Foot"], b = loop[(k + 1) % n].p[s + "Foot"];
      const slide = Math.abs((b.clone().sub(a).dot(along)) / 2 + speed);
      return f.p[s + "ToeBase"].y - floor < 0.075 && slide < 0.55 * speed ? 1 : 0;
    }));
    rows = Array.from({ length: n + 1 }, (_, k) => {
      const m = (((k - Math.round((opt.mid || MID) * n)) % n) + n) % n;
      return { q: loop[m].q, hips: loop[m].hips, contact: contact[m] };
    });
    if (opt.reach) Object.keys(joints).forEach((name, m) => {
      const gain = opt.reach[name.replace(/^(Left|Right)/, "")];
      if (!gain) return;
      const mean = loop[0].q[m].clone();
      for (let k = 1; k < n; k++) mean.slerp(loop[k].q[m], 1 / (k + 1));
      const back = mean.clone().invert();
      for (const f of loop) {
        const d = f.q[m].clone().multiply(back);
        if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
        const half = Math.acos(Math.min(1, d.w)), k = half < 1e-5 ? gain : Math.sin(half * gain) / Math.sin(half);
        f.q[m].copy(new Q(d.x * k, d.y * k, d.z * k, Math.cos(half * gain)).normalize().multiply(mean));
      }
    });
    // Mix in the manner of another walker, step for step: both loops start at
    // the left mid-stance. `rows` of the other clip are already on the shared
    // phase, so undo that shift.
    if (opt.manner) {
      const [who, share, upper = share, arms = upper] = opt.manner, b = loops[who];
      loop.forEach((f, k) => {
        const x = (k / n) * b.loop.length, i = Math.floor(x) % b.loop.length, j = (i + 1) % b.loop.length, u = x % 1;
        list0.forEach((name, m) => {
          const w = /Arm|Hand/.test(name) ? arms : /Neck/.test(name) ? upper * 0.45 : /Head/.test(name) ? 0 : /Spine|Neck|Head|Shoulder|Arm|Hand/.test(name) ? upper : share;
          const q = b.loop[i].q[m].clone().slerp(b.loop[j].q[m], u);
          f.q[m].slerp(q, w);
        });
        if (share) f.hips.lerp(b.loop[i].hips.clone().lerp(b.loop[j].hips, u), share);
      });
      travel.setLength(travel.length() * (1 - share) + b.travel * share);
    }
    // Arms carried away from the ribs, and elbows bent more as they swing ahead.
    for (const f of loop) for (const [s, sign] of [["Left", 1], ["Right", -1]]) {
      const at = (part) => f.q[list0.indexOf(s + part)];
      if (opt.open) for (const part of ["Arm", "ForeArm", "Hand"])
        at(part).premultiply(new Q().setFromAxisAngle(new V(0, 0, 1), (sign * opt.open * Math.PI) / 180));
      if (opt.elbow) {
        const down = new V(sign, 0, 0).applyQuaternion(at("Arm")), ahead = T.MathUtils.smoothstep(down.z, -0.15, 0.4);
        const bend = new Q().setFromAxisAngle(new V(1, 0, 0), -((opt.elbow * (0.35 + 1.65 * ahead)) * Math.PI) / 180);
        // The forearm comes across in front of the body, not out to the side.
        const across = new Q().setFromAxisAngle(new V(0, 1, 0), (-sign * (opt.inward || 0) * ahead * Math.PI) / 180);
        for (const part of ["ForeArm", "Hand"]) at(part).premultiply(bend).premultiply(across);
      }
    }
    // A heavy man's walk: the pelvis hardly rolls or swings, the knees and the
    // toes point outwards, the legs never quite straighten.
    if (opt.calm) {
      const mean = loop[0].q[0].clone();
      for (let k = 1; k < n; k++) mean.slerp(loop[k].q[0], 1 / (k + 1));
      const mid = loop.reduce((x, f) => x + f.hips.x, 0) / n;
      for (const f of loop) { f.q[0].slerp(mean, 1 - opt.calm); f.hips.x = mid + (f.hips.x - mid) * 0.6; }
      const high = loop.reduce((y, f) => y + f.hips.y, 0) / n;
      if (opt.bob) for (const f of loop) f.hips.y = high + 0.02 + (f.hips.y - high) * opt.bob;
    }
    if (opt.out || opt.soft) for (const f of loop) {
      for (const [s, sign] of [["Left", 1], ["Right", -1]]) {
        const about = (part, x, y) => {
          const q = f.q[list0.indexOf(s + part)];
          q.multiply(new Q().setFromAxisAngle(new V(0, 1, 0), (sign * y * Math.PI) / 180));
          q.premultiply(new Q().setFromAxisAngle(new V(1, 0, 0), (x * Math.PI) / 180));
        };
        about("UpLeg", -(opt.soft || 0), opt.out || 0); about("Leg", opt.soft || 0, opt.out || 0);
        about("Foot", 0, opt.out || 0); about("ToeBase", 0, opt.out || 0);
      }
      if (opt.soft) f.hips.y -= 0.012;
    }
    // The hand carries on the line of the forearm with the palm to the thigh,
    // as an arm hangs untwisted. A bent wrist or a palm turned back looks limp.
    if (opt.wrist) for (const f of loop) for (const [s, sign] of [["Left", 1], ["Right", -1]]) {
      const fore = f.q[list0.indexOf(s + "ForeArm")], hand = f.q[list0.indexOf(s + "Hand")], side = new V(sign, 0, 0);
      const hangs = new Q().setFromUnitVectors(side, side.clone().applyQuaternion(fore));
      hangs.multiply(new Q().setFromAxisAngle(new V(1, 0, 0), -0.55));
      fore.slerp(hangs, opt.wrist * 0.5); hand.slerp(hangs, opt.wrist);
    }
    // A runner's hands: straight wrists, palms facing each other and a little down.
    if (opt.fist) for (const f of loop) for (const [s, sign] of [["Left", 1], ["Right", -1]]) {
      const fore = f.q[list0.indexOf(s + "ForeArm")], hand = f.q[list0.indexOf(s + "Hand")], side = new V(sign, 0, 0);
      const basis = (x, y) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)));
      const along = side.clone().applyQuaternion(fore), back = new V(sign, 0.45, 0).projectOnPlane(along).normalize();
      const held = basis(along, back).multiply(basis(side, new V(0, 1, 0)).invert());
      fore.slerp(held, opt.fist * 0.5); hand.slerp(held, opt.fist);
    }
    if (opt.hang) for (const f of loop) for (const [s, sign] of [["Left", 1], ["Right", -1]]) for (const part of ["Arm", "ForeArm", "Hand"])
      f.q[list0.indexOf(s + part)].premultiply(new Q().setFromAxisAngle(new V(0, 0, 1), (sign * opt.hang * Math.PI) / 180));
    // Feet further apart: open the whole leg from the hip, keep the soles flat.
    if (opt.wide) for (const f of loop) for (const [s, sign] of [["Left", 1], ["Right", -1]])
      for (const part of ["UpLeg", "Leg"]) {
        const m = list0.indexOf(s + part);
        f.q[m].premultiply(new Q().setFromAxisAngle(new V(0, 0, 1), (sign * opt.wide * Math.PI) / 180));
      }
    loops[name] = { loop: loop.map((f) => ({ q: f.q.map((q) => q.clone()), hips: f.hips.clone() })), travel: travel.length() };
    if (opt.source) continue;
    travel.multiplyScalar(opt.stride || 1);
    meta = { loop: true, stride: travel.length(), speed: (travel.length() * FPS) / n };
    console.log(name, "cycle", n, "frames, stride", travel.length().toFixed(2), "legs, seam", cost.toFixed(3),
      "\n  L", contact.map((c) => c[0]).join(""), "\n  R", contact.map((c) => c[1]).join(""));
  } else {
    const lo = Math.round(range[0] * FPS), hi = Math.round(range[1] * FPS);
    // Face +Z when standing (at the end of a rise, at the start otherwise).
    const ref = opt.rise ? hi : lo;
    // Lying takes put the T-pose on the floor, so use the standing end.
    floor = opt.rise ? toes(frames.at(-1)) : sole(frames.slice(lo, hi));
    const yaw = heading(frames[ref].q[0]);
    const origin = flat(frames[ref].p.Hips);
    const near = (i) => {
      // Average heading around frame i, weighted by a bell of `level` seconds.
      let x = 0, z = 0;
      frames.forEach((f, k) => {
        const w = Math.exp(-(((k - i) / FPS / opt.level) ** 2) / 2);
        if (w < 0.01) return;
        const a = heading(f.q[0]); x += Math.sin(a) * w; z += Math.cos(a) * w;
      });
      return Math.atan2(x, z);
    };
    rows = frames.slice(lo, hi + 1).map((f, k) => {
      const way = opt.level ? near(lo + k) : opt.yaw != null ? (opt.yaw * Math.PI) / 180 : yaw;
      const g = turned(f, way, origin);
      return { q: g.q, hips: g.p.Hips, contact: ["Left", "Right"].map((s) => +(g.p[s + "ToeBase"].y - floor < 0.09)) };
    });
    if (opt.reverse) rows.reverse();
    if (opt.curl) for (const r of rows) {
      const up = (q) => new V(0, 1, 0).applyQuaternion(q), [hip, low, mid, high] = r.q, bend = (up(hip).angleTo(up(high)) * 180) / Math.PI;
      const over = Math.max(0, bend - opt.curl) / Math.max(bend, 1);
      const turn = new Q().setFromUnitVectors(up(hip), up(high));
      hip.premultiply(new Q().slerp(turn, over));
      low.slerp(hip.clone().slerp(high, 0.35), over); mid.slerp(hip.clone().slerp(high, 0.7), over);
    }
    if (opt.steady) {
      const most = (opt.steady * Math.PI) / 180;
      for (let m = 0; m < rows[0].q.length; m++) for (let pass = 0; pass < 400; pass++) {
        let fast = 0;
        for (let k = 1; k < rows.length; k++) if (rows[k - 1].q[m].angleTo(rows[k].q[m]) > most) {
          fast++;
          for (const i of [k - 1, k]) if (i > 0 && i < rows.length - 1) rows[i].q[m].slerp(rows[i - 1].q[m].clone().slerp(rows[i + 1].q[m], 0.5), 0.5);
        }
        if (!fast) break;
      }
    }
    console.log(name, rows.length, "frames, hips", rows[0].hips.y - floor, "to", rows.at(-1).hips.y - floor);
  }
  // Remove marker jitter while keeping the timing of contacts.
  const last = rows.length - 1;
  const smooth = rows.map((r, k) => {
    const a = rows[k ? k - 1 : meta.loop ? last - 1 : 0], b = rows[k < last ? k + 1 : meta.loop ? 1 : last];
    return {
      contact: r.contact,
      hips: r.hips.clone().multiplyScalar(0.5).addScaledVector(a.hips, 0.25).addScaledVector(b.hips, 0.25),
      q: r.q.map((q, m) => q.clone().slerp(a.q[m].clone().slerp(b.q[m], 0.5), 0.4)),
    };
  });
  header.clips[name] = { take, at: values.length, n: rows.length, ...meta };
  for (const r of smooth) {
    // Hips are in leg lengths above the floor, at 1/8192.
    values.push(...[r.hips.x, r.hips.y - floor, r.hips.z].map((v) => Math.round(v * 8192)), r.contact[0] + 2 * r.contact[1]);
    for (const q of r.q) values.push(...q.normalize().toArray().map((v) => Math.round(v * 32767)));
  }
}
let json = JSON.stringify(header);
while ((json.length + 4) % 4) json += " ";
const out = Buffer.alloc(4 + json.length + values.length * 2);
out.writeUInt32LE(json.length, 0);
out.write(json, 4, "latin1");
values.forEach((v, i) => out.writeInt16LE(Math.max(-32768, Math.min(32767, v)), 4 + json.length + 2 * i));
fs.mkdirSync("player/body", { recursive: true });
fs.writeFileSync("player/body/captures.bin", out);
console.log("captures.bin", (out.length / 1024).toFixed(0) + " KB");
