// Prepare the body of the player so that no pose can tear it: node bake-joints.mjs
// Reads ../characters/rge-mobile.glb, writes player/body/joints.bin.
//
// Two things are worked out once here instead of on the phone:
//  - how much each bone holds each point, evened out around shoulders, hips and
//    waist, where the original jumps from one bone to the next within a finger's
//    width and the shirt cracked along that line;
//  - for each point the centre it turns about (Le & Hodgins, "Real-time Skeletal
//    Skinning with Optimized Centers of Rotation", 2016). Points that hang on the
//    same bones in the same way share a centre, so skin next to skin stays so,
//    without the pinching of plain skinning or the bulging of dual quaternions.
import fs from "node:fs";
import { bindHands } from "./bake-hands.mjs";
import { ease, readPoses } from "./bake-ease.mjs";
const HEM = +(process.env.HEM || 0.5),
  ROUNDS = +(process.env.ROUNDS || 400),
  PASS = +(process.env.PASS || 0.004),
  REACH = +(process.env.REACH || 0.045),
  HINGE = +(process.env.HINGE || 0.2),
  PELVIS = +(process.env.PELVIS || 0.25),
  SEAT = +(process.env.SEAT || 0.2),
  APART = +(process.env.APART || 0.1),
  NECK = +(process.env.NECK || 0.6),
  TRUNK = +(process.env.TRUNK || 1),
  BELT = +(process.env.BELT || 0.8),
  BELTW = +(process.env.BELTW || 0.34),
  KEEP = +(process.env.KEEP || 6),
  EASE = +(process.env.EASE ?? 200),
  [KNEE, ELBOW] = [process.env.KNEE || "0.08,0.14", process.env.ELBOW || "0.05,0.12"].map((s) => s.split(",").map(Number));
const file = new URL("../characters/rge-mobile.glb", import.meta.url),
  data = fs.readFileSync(file);
const size = data.readUInt32LE(12),
  json = JSON.parse(data.subarray(20, 20 + size)),
  bin = data.subarray(28 + size);
const read = (i) => {
  const a = json.accessors[i],
    v = json.bufferViews[a.bufferView],
    n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const [bytes, get] = { 5121: [1, "readUInt8"], 5123: [2, "readUInt16LE"], 5125: [4, "readUInt32LE"], 5126: [4, "readFloatLE"] }[a.componentType];
  const out = new Float64Array(a.count * n),
    step = v.byteStride || bytes * n,
    from = (v.byteOffset || 0) + (a.byteOffset || 0);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = bin[get](from + i * step + k * bytes);
  if (a.normalized) for (let i = 0; i < out.length; i++) out[i] /= bytes === 1 ? 255 : 65535;
  return out;
};
const prim = json.meshes[0].primitives[0],
  P = read(prim.attributes.POSITION),
  J = read(prim.attributes.JOINTS_0),
  W = read(prim.attributes.WEIGHTS_0),
  I = read(prim.indices);
const names = json.skins[0].joints.map((i) => json.nodes[i].name.replace("mixamorig:", "")),
  bones = names.length,
  count = P.length / 3;
// The same place stored several times (seams of the texture) is one point.
export const placeKey = (x, y, z) => `${Math.round(x * 5e3)},${Math.round(y * 5e3)},${Math.round(z * 5e3)}`;
// Face bones that nothing ever moves: they are the head, and only take up room.
const head = names.indexOf("Head"),
  stiff = new Set(["Bone_028", "Bone_029", "headfront", "HeadTop_End"].map((n) => names.indexOf(n)));
const places = new Map(),
  at = new Int32Array(count);
for (let i = 0; i < count; i++) {
  const k = placeKey(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
  if (!places.has(k)) places.set(k, { p: [P[3 * i], P[3 * i + 1], P[3 * i + 2]], w: new Float64Array(bones), n: 0, near: new Map() });
  const q = places.get(k);
  q.n++;
  for (let c = 0; c < 4; c++) q.w[stiff.has(J[4 * i + c]) ? head : J[4 * i + c]] += W[4 * i + c];
}
const list = [...places.values()],
  order = new Map([...places.keys()].map((k, i) => [k, i]));
for (let i = 0; i < count; i++) at[i] = order.get(placeKey(P[3 * i], P[3 * i + 1], P[3 * i + 2]));
for (const q of list) {
  const s = q.w.reduce((a, b) => a + b, 0) || 1;
  for (let b = 0; b < bones; b++) q.w[b] /= s;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const tris = [];
for (let i = 0; i < I.length; i += 3) {
  const t = [at[I[i]], at[I[i + 1]], at[I[i + 2]]];
  if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
  tris.push(t);
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
    const d = Math.max(1e-4, dist(list[t[a]].p, list[t[b]].p));
    list[t[a]].near.set(t[b], d);
    list[t[b]].near.set(t[a], d);
  }
}
// Mending the sleeves. The shirt was modelled with its cloth lapped over itself at
// the armhole and across the sleeve, with a ragged edge: even at rest it looked
// like torn paper, and lifting the arm opened black gaps under the laps. The
// surface itself is whole, so it is enough to let it lie flat again: evened out
// along the cloth, every lap opens. Only waves shorter than about a hand's width
// go; the round of the shoulder stays (Taubin, 1995).
const inverse = read(json.skins[0].inverseBindMatrices);
const joint = (name) => {
  // Bones of this model are bound without scale: undo the turn, then the move.
  const m = inverse.subarray(16 * names.indexOf(name), 16 * names.indexOf(name) + 16);
  return [0, 1, 2].map((r) => -(m[4 * r] * m[12] + m[4 * r + 1] * m[13] + m[4 * r + 2] * m[14]));
};
const step = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const flat = new Float64Array(list.length);
for (const side of ["Left", "Right"]) {
  const a = joint(side + "Arm"),
    b = joint(side + "ForeArm"),
    l = dist(a, b),
    d = b.map((x, k) => (x - a[k]) / l);
  list.forEach((q, i) => {
    const r = q.p.map((x, k) => x - a[k]),
      t = r[0] * d[0] + r[1] * d[1] + r[2] * d[2],
      away = Math.hypot(...r.map((x, k) => x - t * d[k]));
    const hem = HEM * l;
    const m = step(t, -0.085, -0.03) * (1 - step(t, hem - 0.03, hem)) * (1 - step(away, 0.115, 0.15));
    flat[i] = Math.max(flat[i], m);
  });
}
{
  const old = list.map((q) => q.p.slice());
  const pass = (k) => {
    const next = list.map((q, i) => {
      if (!flat[i]) return q.p;
      const m = [0, 0, 0];
      for (const j of q.near.keys()) for (let c = 0; c < 3; c++) m[c] += list[j].p[c] / q.near.size;
      return q.p.map((x, c) => x + k * flat[i] * (m[c] - x));
    });
    next.forEach((p, i) => (list[i].p = p));
  };
  for (let n = 0; n < ROUNDS; n++) pass(0.6), pass(-0.6 / (1 - 0.6 * PASS));
  let far = 0;
  list.forEach((q, i) => (far = Math.max(far, dist(q.p, old[i]))));
  console.log("sleeves: moved at most", far.toFixed(3), "m,", flat.filter((x) => x > 0).length, "points");
}
// How hard the hold of a bone jumps between neighbours, per centimetre.
const jump = () => {
  let worst = [0];
  list.forEach((q) => {
    for (const [j, d] of q.near)
      for (let b = 0; b < bones; b++) {
        const v = Math.abs(q.w[b] - list[j].w[b]) / Math.max(1, d * 100);
        if (v > worst[0]) worst = [v, names[b], q.p.map((x) => +x.toFixed(2)), d.toFixed(3)];
      }
  });
  return worst;
};
const before = jump();
// The model was bound by a program that went by distance: the inside of one knee
// hangs a little on the other leg, and is pulled out by it when the knees part.
// Nothing is held by a bone it does not grow on.
const side = (n) => (/^(Left|Right)/.exec(n) || [])[0],
  leg = /(UpLeg|Leg|Foot|ToeBase|Toe_End)$/;
// Where the legs part: the lowest place where the surface runs from left to right.
let crotch = 9;
for (const q of list) for (const j of q.near.keys()) if (q.p[1] > 0.4 && q.p[0] * list[j].p[0] < 0) crotch = Math.min(crotch, q.p[1]);
const clean = () => {
  let taken = 0;
  for (const q of list) {
    const held = { Left: 0, Right: 0 };
    for (let b = 0; b < bones; b++) if (leg.test(names[b]) && side(names[b])) held[side(names[b])] += q.w[b];
    const own = held.Left >= held.Right ? "Left" : "Right",
      share = step(q.p[1], crotch - APART - 0.09, crotch - APART + 0.09);
    let sum = 0;
    // Thighs do not reach above the belt, nor the pelvis up to the ribs.
    if (TRUNK)
      for (let b = 0; b < bones; b++) {
        if (/UpLeg$/.test(names[b])) q.w[b] *= 1 - step(q.p[1], BELT, BELT + BELTW);
        if (names[b] === "Hips") q.w[b] *= 1 - step(q.p[1], 1.08, 1.24);
        if (/^Spine$/.test(names[b])) q.w[b] *= 1 - step(q.p[1], 1.24, 1.4);
      }
    for (let b = 0; b < bones; b++) {
      if (leg.test(names[b]) && side(names[b]) !== own) taken += q.w[b] * (1 - share), (q.w[b] *= share);
      sum += q.w[b];
    }
    for (let b = 0; b < bones; b++) q.w[b] /= sum || 1;
  }
  return taken;
};
// The seat of the trousers belongs to the pelvis: between the legs it holds half.
const pelvis = names.indexOf("Hips");
for (const q of list) {
  const k = PELVIS * (1 - step(Math.hypot(q.p[0] * 1.2, (q.p[1] - crotch - 0.02) * 0.8), 0.03, SEAT));
  if (k <= 0) continue;
  for (let b = 0; b < bones; b++) q.w[b] *= 1 - k;
  q.w[pelvis] += k;
}
console.log("legs part at", crotch.toFixed(3), "held by the wrong leg:", clean().toFixed(1), "points");
// Even out: large joints over a hand's width, knees and elbows, which are narrow
// hinges, over half of that, hands, feet and face hardly at all.
const large = /^(Hips|Spine\d?|(Left|Right)(Shoulder|Arm|ForeArm|UpLeg|Leg))$/;
const hinges = ["LeftForeArm", "RightForeArm", "LeftLeg", "RightLeg"].map(joint);
const amount = list.map((q) => {
  let v = 0;
  for (let b = 0; b < bones; b++) if (large.test(names[b]) || (NECK && names[b] === "Neck")) v += q.w[b];
  // The throat and the nape, but not the face.
  const throat = NECK * step(q.p[1], 1.4, 1.45) * (1 - step(q.p[1], 1.54, 1.58)) * (1 - step(q.p[2], 0.07, 0.1));
  const near = Math.min(...hinges.map((h) => dist(h, q.p)));
  return Math.max(throat, Math.min(1, Math.max(0, (v - 0.5) / 0.5)) * (HINGE + (1 - HINGE) * step(near, 0.09, 0.2)));
});
// Heat flowing along the surface for as long as it takes to travel `reach`.
const reach = REACH;
let spent = 0;
while (spent < reach * reach) {
  const next = list.map((q, i) => {
    if (!amount[i] || !q.near.size) return q.w;
    let sum = 0;
    const m = new Float64Array(bones);
    for (const [j, d] of q.near) {
      const k = 1 / Math.max(0.004, d);
      sum += k;
      for (let b = 0; b < bones; b++) m[b] += k * list[j].w[b];
    }
    const w = new Float64Array(bones);
    for (let b = 0; b < bones; b++) w[b] = q.w[b] + 0.5 * amount[i] * (m[b] / sum - q.w[b]);
    return w;
  });
  next.forEach((w, i) => (list[i].w = w));
  spent += 0.5 * 0.0075 ** 2;
}
clean();
const knuckles = bindHands(list, names, (name) => inverse.subarray(16 * names.indexOf(name), 16 * names.indexOf(name) + 16));
// Six bones a point, whole again.
const cut = () => {
  for (const q of list) {
    const top = [...q.w.keys()].sort((a, b) => q.w[b] - q.w[a]).slice(0, KEEP),
      fifth = Math.max(0, ...[...q.w.keys()].filter((b) => !top.includes(b)).map((b) => q.w[b]));
    // The fourth fades to nothing before it changes places with the fifth.
    q.top = top.map((b) => [b, Math.max(0, q.w[b] - fifth)]);
    const s = q.top.reduce((a, [, w]) => a + w, 0);
    q.top.forEach((t) => (t[1] /= s));
    q.w = new Float64Array(bones);
    for (const [b, w] of q.top) q.w[b] = w;
  }
};
// Centres of rotation.
const middles = () => {
  const pieces = tris.map(([a, b, c]) => {
    const [p, q, r] = [a, b, c].map((i) => list[i].p),
      u = q.map((x, k) => x - p[k]),
      v = r.map((x, k) => x - p[k]);
    const area = 0.5 * Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    const w = new Map();
    for (const i of [a, b, c]) for (const [k, x] of list[i].top) if (x > 0) w.set(k, (w.get(k) || 0) + x / 3);
    return { area, mid: p.map((x, k) => (x + q[k] + r[k]) / 3), w };
  });
  const pairs = new Map();
  pieces.forEach((t, i) => {
    const ks = [...t.w.keys()].filter((k) => t.w.get(k) > 0.004).sort((a, b) => a - b);
    for (let a = 0; a < ks.length; a++)
      for (let b = a + 1; b < ks.length; b++) {
        const k = ks[a] * 100 + ks[b];
        pairs.has(k) || pairs.set(k, []);
        pairs.get(k).push(i);
      }
  });
  const sigma = 0.1;
  for (const q of list) {
    const mine = q.top.filter(([, w]) => w > 0.004).sort((a, b) => a[0] - b[0]);
    const sum = [0, 0, 0];
    let total = 0;
    for (let a = 0; a < mine.length; a++)
      for (let b = a + 1; b < mine.length; b++) {
        const [j, pj] = mine[a],
          [k, pk] = mine[b];
        for (const i of pairs.get(j * 100 + k) || []) {
          const t = pieces[i],
            vj = t.w.get(j),
            vk = t.w.get(k),
            e = pj * vk - pk * vj,
            s = pj * pk * vj * vk * Math.exp((-e * e) / (sigma * sigma)) * t.area;
          total += s;
          for (let c = 0; c < 3; c++) sum[c] += s * t.mid[c];
        }
      }
    // Held by one bone alone any centre does.
    q.centre = total > 1e-12 ? sum.map((x) => x / total) : null;
  }
  // A point next to the mixed zone takes the centre of its neighbours, so that the
  // centres run on without a step as well.
  for (let round = 0; round < 60; round++) {
    const found = [];
    list.forEach((q, i) => {
      if (q.centre) return;
      let n = 0;
      const m = [0, 0, 0];
      for (const j of q.near.keys()) if (list[j].centre) n++, m.forEach((_, c) => (m[c] += list[j].centre[c]));
      if (n) found.push([i, m.map((x) => x / n)]);
    });
    if (!found.length) break;
    found.forEach(([i, c]) => (list[i].centre = c));
  }
};
cut();
middles();
// Knees and elbows were shaped above. Easing only knows what is pulled apart, not
// what a knee looks like: left to it, the front of the shin sticks out under a
// bent knee like a beak. So it begins further up and down the limb.
const gentle = (p) =>
  Math.min(...hinges.map((h) => {
    const [from, over] = h[1] < 0.8 ? KNEE : ELBOW,
      x = Math.min(1, Math.max(0, (Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2]) - from) / over));
    return x * x * (3 - 2 * x);
  }));
if (EASE) {
  const nodes = json.skins[0].joints,
    parents = nodes.map((i) => nodes.findIndex((j) => (json.nodes[j].children || []).includes(i)));
  const poses = readPoses(new URL("bake-poses.json", import.meta.url), names, parents);
  for (const [rounds, cands] of [[EASE, 8], [Math.round(EASE / 2), KEEP]]) {
    const { free, before, after } = ease(list, names, poses, { rounds, cands, keep: KEEP, loyal: +(process.env.LOYAL || 0.02), even: +(process.env.EVEN || 0.001), rate: +(process.env.RATE || 0.006), gentle });
    console.log(`${free} points eased over ${poses.length} poses: pull ${before.toFixed(0)} to ${after.toFixed(0)}`);
    const was = list.map((q) => q.centre);
    cut();
    middles();
    // The centres of an unmoved knee stay where they were too.
    list.forEach((q, i) => {
      const g = gentle(q.p);
      if (was[i] && q.centre) q.centre = q.centre.map((x, k) => was[i][k] + (x - was[i][k]) * g);
    });
  }
}
const after = jump(),
  mixed = list.filter((q) => q.centre).length;
// Normals of what was moved, from the surface as it lies now.
const normal = list.map(() => [0, 0, 0]);
for (const [a, b, c] of tris) {
  const [p, q, r] = [a, b, c].map((i) => list[i].p),
    u = q.map((x, k) => x - p[k]),
    v = r.map((x, k) => x - p[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  for (const i of [a, b, c]) n.forEach((x, k) => (normal[i][k] += x));
}
const moved = [...flat.keys()].filter((i) => flat[i] > 0.001);
// header: places, then per place in the order they first occur: 6 bones (u8),
// 6 holds (u16), centre (3 x i16, thirds of a tenth of a millimetre).
// Then the mended places: number (u32), and each with its index (u32), position
// (3 x i16, same unit), normal (3 x i16) and how far that normal counts (u16).
// Then the joints of the fingers: number (u32), each with its bone (u32) and place (3 x f32).
const SIZE = 24,
  out = Buffer.alloc(12 + list.length * SIZE + moved.length * 18 + 4 + knuckles.length * 16);
out.writeUInt32LE(list.length, 0);
out.writeUInt32LE(count, 4);
list.forEach((q, i) => {
  const o = 8 + i * SIZE;
  const c = q.centre || q.p;
  q.top.forEach(([b, w], k) => {
    out.writeUInt8(b, o + k);
    out.writeUInt16LE(Math.round(w * 65535), o + 6 + 2 * k);
  });
  c.forEach((x, k) => out.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x * 15000))), o + 18 + 2 * k));
});
{
  let o = 8 + list.length * SIZE;
  out.writeUInt32LE(moved.length, o);
  o += 4;
  for (const i of moved) {
    const n = normal[i],
      l = Math.hypot(...n) || 1;
    out.writeUInt32LE(i, o);
    list[i].p.forEach((x, k) => out.writeInt16LE(Math.round(x * 15000), o + 4 + 2 * k));
    n.forEach((x, k) => out.writeInt16LE(Math.round((x / l) * 32767), o + 10 + 2 * k));
    out.writeUInt16LE(Math.round(Math.min(1, flat[i] * 4) * 65535), o + 16);
    o += 18;
  }
  out.writeUInt32LE(knuckles.length, o);
  o += 4;
  for (const { id, p } of knuckles) {
    out.writeUInt32LE(id, o);
    p.forEach((x, k) => out.writeFloatLE(x, o + 4 + 4 * k));
    o += 16;
  }
}
if (process.env.LAB) fs.writeFileSync(process.env.LAB, JSON.stringify({ names, places: list.map((q) => ({ p: q.p.map((x) => +x.toFixed(5)), top: q.top.filter(([, w]) => w > 1e-4).map(([b, w]) => [b, +w.toFixed(5)]), c: (q.centre || q.p).map((x) => +x.toFixed(5)) })), tris }));
else fs.writeFileSync(process.env.OUT || new URL("player/body/joints.bin", import.meta.url), out);
console.log(`${count} points in ${list.length} places, ${mixed} turning about a shared centre, ${out.length} bytes`);
console.log("steepest change of hold per cm before", before, "after", after);
