import fs from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const data = fs.readFileSync(
  new URL("../characters/rge-mobile.glb", import.meta.url),
);
const size = data.readUInt32LE(12);
const doc = JSON.parse(data.subarray(20, 20 + size));
delete doc.images;
delete doc.textures;
delete doc.materials;
for (const mesh of doc.meshes)
  for (const prim of mesh.primitives) delete prim.material;
doc.buffers[0].uri =
  "data:application/octet-stream;base64," +
  data.subarray(28 + size).toString("base64");
globalThis.ProgressEvent ??= class {};
const { scene: model, animations: clips } = await new GLTFLoader().parseAsync(
  JSON.stringify(doc),
  "",
);
// Inputs are 30 Hz CMU world positions from transport/markers.mjs.
const V = T.Vector3,
  Q = T.Quaternion;
const bones = {};
model.traverse((b) => {
  if (b.isBone) bones[b.name.replace("mixamorig", "")] = b;
});
const pos = (b) => b.getWorldPosition(new V());
const rot = (b) => b.getWorldQuaternion(new Q());
const rest = Object.fromEntries(
  Object.entries(bones).map(([k, b]) => [k, b.quaternion.clone()]),
);
const delta = (a, b) => b.clone().sub(a).normalize();
function swing(b, child, direction) {
  const turn = new Q().setFromUnitVectors(delta(pos(b), pos(child)), direction);
  b.quaternion.copy(rot(b.parent).invert().multiply(turn).multiply(rot(b)));
}
const pack = {};
for (const [name, file, start, n] of [
  ["Walk", "01", 22, 33],
  ["Run", "03", 5, 23],
]) {
  const frames = JSON.parse(
    fs.readFileSync(process.argv[2] + "/" + file + ".json"),
  );
  const tracks = {};
  const save = (k, values) => (tracks[k] ??= []).push(values);
  const root = (i) => new V(...frames[i].Hips);
  const run = name === "Run";
  for (let i = 0; i < n; i++) {
    const p = Object.fromEntries(
      Object.entries(frames[start + i]).map(([k, v]) => [k, new V(...v)]),
    );
    for (const [k, b] of Object.entries(bones)) b.quaternion.copy(rest[k]);
    const hips = delta(p.RightUpLeg, p.LeftUpLeg),
      shoulders = delta(p.RightArm, p.LeftArm);
    const yaw = -Math.atan2(hips.z, hips.x);
    bones.Hips.rotateY(yaw);
    bones.Hips.rotateZ(Math.asin(hips.y) * 0.72);
    const twist = -Math.atan2(shoulders.z, shoulders.x) - yaw;
    for (const k of ["Spine", "Spine1", "Spine2"]) {
      bones[k].rotateY(twist / 3);
      bones[k].rotateZ((Math.asin(shoulders.y) - hips.y * 0.72) / 3);
      bones[k].rotateX(
        Math.atan2(p.Neck.z - p.Hips.z, p.Neck.y - p.Hips.y) * 0.22,
      );
    }
    bones.Neck.rotateY(-(yaw + twist) * 0.67);
    bones.Head.rotateX(
      Math.atan2(p.Head.z - p.Neck.z, p.Head.y - p.Neck.y) * 0.52,
    );
    for (const [side, sign] of [
      ["Left", 1],
      ["Right", -1],
    ]) {
      const bone = (k) => bones[side + k];
      const dir = (a, b) => delta(p[side + a], p[side + b]);
      bone("Arm").rotateZ(-sign * 1.35);
      swing(bone("Arm"), bone("ForeArm"), dir("Arm", "ForeArm"));
      swing(bone("ForeArm"), bone("Hand"), dir("ForeArm", "Hand"));
      const thigh = dir("UpLeg", "Leg");
      if (run) thigh.applyAxisAngle(new V(1, 0, 0), -0.16 * thigh.z);
      swing(bone("UpLeg"), bone("Leg"), thigh);
      swing(bone("Leg"), bone("Foot"), dir("Leg", "Foot"));
      const toe = dir("Foot", "ToeBase");
      toe.applyAxisAngle(new V(1, 0, 0), 0.36);
      swing(bone("Foot"), bone("ToeBase"), toe);
    }
    for (const [k, b] of Object.entries(bones)) {
      if (
        /^(Hips|Spine[12]?|Head|Neck|(Left|Right)(Arm|ForeArm|UpLeg|Leg|Foot))$/.test(
          k,
        )
      )
        save(k, b.quaternion.toArray());
    }
    // Keep the lower sole on the ground, leaving the airborne interval in the run.
    const floor = Math.min(
      ...["Left", "Right"].flatMap((s) => [
        pos(bones[s + "Foot"]).y - 0.124,
        pos(bones[s + "ToeBase"]).y - 0.042,
      ]),
    );
    const airborne = run
      ? Math.max(0, Math.min(p.LeftFoot.y, p.RightFoot.y) - 0.091) * 0.69
      : 0;
    const sway = p.Hips.x - root(start).lerp(root(start + n), i / n).x;
    save("position", [sway, 0.926 - floor + airborne, 0]);
  }
  // Distribute the small seam correction across the loop and suppress marker noise.
  for (const [k, rows] of Object.entries(tracks)) {
    if (k === "position") {
      const center = rows.reduce((sum, v) => sum + v[0], 0) / n;
      for (const v of rows) v[0] -= center;
    }
    const smooth = rows.map((r, i) => {
      const a = rows[(i + n - 1) % n],
        b = rows[(i + 1) % n];
      if (k === "position")
        return r.map((v, j) => 0.6 * v + 0.2 * (a[j] + b[j]));
      return new Q(...r)
        .slerp(new Q(...a).slerp(new Q(...b), 0.5), 0.4)
        .toArray();
    });
    tracks[k] = [...smooth, smooth[0]].flat().map((v) => +v.toFixed(6));
  }
  pack[name] = { n, tracks };
}
fs.writeFileSync("player/rge/cmu-gait.json", JSON.stringify(pack));
