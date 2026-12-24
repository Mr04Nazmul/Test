// The police pickup as player/police.js wants it: doors, wheels, lamps, rim.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import url from "./pickup.glb?url";
export const load = async () => { const kit = (await new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene; rear(kit); return kit; };

// The gate in the tail comes off the body and gets a hinge at its left side; the
// hoops are drawn up, so that a grown man can sit on the bench under them.
export const LIFT = 1.62, raised = (y) => (y > 1.215 ? 1.215 + (y - 1.215) * LIFT : y);
const HINGE = [0.755, 0, -2.945];
const box3 = (parent, material, x, y, z, w, h, d) => {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m);
  return m;
};
function rear(model) {
  model.updateMatrixWorld(true);
  const tail = new T.Group(), v = new T.Vector3(), into = model.matrixWorld.clone().invert(), found = [];
  tail.name = "Tail"; tail.position.set(...HINGE);
  const body = model.getObjectByName("Body") ?? model;
  body.traverse((o) => {
    if (!o.isMesh || !/^Body_/.test(o.parent.name) && !/^Body_/.test(o.name)) return;
    const to = into.clone().multiply(o.matrixWorld), back = to.clone().invert(), at = o.geometry.attributes.position;
    const point = (i) => v.fromBufferAttribute(at, i).applyMatrix4(to);
    if (/^Black/.test(o.material.name)) {
      const geometry = o.geometry.clone(), p = geometry.attributes.position;
      let any = false;
      for (let i = 0; i < p.count; i++) if (point(i).z < -1.47 && v.y > 1.215) { v.y = raised(v.y); v.applyMatrix4(back); p.setY(i, v.y); any = true; }
      if (any) { p.needsUpdate = true; geometry.computeBoundingBox(); geometry.computeBoundingSphere(); o.geometry = geometry; }
    }
    const index = o.geometry.index;
    if (!index) return;
    const stay = [], go = [];
    for (let i = 0; i < index.count; i += 3) {
      const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      let low = 9, high = 0, inside = true;
      for (const k of t) { point(k); low = Math.min(low, v.y); high = Math.max(high, v.y); if (Math.abs(v.x) > 0.764 || v.z > -2.915) inside = false; }
      (inside && low > 0.63 && high > 0.7 && high < 1.24 ? go : stay).push(...t);
    }
    if (!go.length) return;
    const part = (list) => { const g = o.geometry.clone(); g.setIndex(list); return g; };
    const gate = new T.Mesh(part(go), o.material);
    gate.applyMatrix4(new T.Matrix4().makeTranslation(-HINGE[0], -HINGE[1], -HINGE[2]).multiply(to));
    o.geometry = part(stay); found.push(gate);
  });
  tail.add(...found); model.add(tail);
  // Two treads below the bumper; they fold away under it.
  const iron = new T.MeshStandardMaterial({ name: "Steel", color: 0x8d9396, metalness: 0.8, roughness: 0.42 }), tread = new T.MeshStandardMaterial({ name: "Tread", color: 0x1b1d1e, roughness: 0.9 });
  const steps = new T.Group(); steps.name = "Steps"; steps.position.set(0, 0.55, -3.1); model.add(steps);
  for (const x of [-0.37, 0.37]) box3(steps, iron, x, -0.215, -0.37, 0.03, 0.035, 0.86).rotation.x = -0.527;
  box3(steps, tread, 0, -0.15, -0.3, 0.74, 0.03, 0.25); box3(steps, tread, 0, -0.35, -0.65, 0.74, 0.03, 0.25);
}
// Canvas over the hoops of the bed, open at the sides.
function canvas() {
  const line = [[-0.872, 1.6], [-0.85, 1.72], [-0.77, 1.84], [-0.62, 1.905], [-0.3, 1.925], [0, 1.93], [0.3, 1.925], [0.62, 1.905], [0.77, 1.84], [0.85, 1.72], [0.872, 1.6]].map(([x, y]) => [x, raised(y) + 0.012]);
  const n = 24, pos = [], index = [], W = line.length;
  for (let i = 0; i <= n; i++) {
    const z = -1.48 - (1.4 * i) / n, sag = Math.sin((i / n) * Math.PI * 2) ** 2;
    line.forEach(([x, y], j) => pos.push(x * (1 - 0.016 * sag * (j && j < W - 1)), y - 0.02 * sag * (y > 1.6) + 0.004 * Math.sin(i * 2.3 + j), z));
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j; index.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: "#39422f", roughness: 0.92, side: T.DoubleSide }));
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function vehicle(scene, covered, kit) {
  const g = new T.Group(), model = kit.clone(true), own = {};
  g.add(model); scene.add(g);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name;
    o.receiveShadow = true;
    o.castShadow = !/^(Chrome|Steel|Signs|Lens|Lamp|Glass|Mirror)/.test(n);
    if (n.startsWith("Lamp")) {
      const m = (own[n] ??= o.material.clone());
      if (!m.emissive.getHex()) m.emissive.copy(m.color);
      m.emissiveIntensity = 0;
      o.material = m;
    }
  });
  if (covered) g.add(canvas());
  const get = (n) => model.getObjectByName(n);
  const beams = [-0.66, 0.66].map((x) => {
    const l = new T.SpotLight(0xffefcb, 0, 30, 0.43, 0.55);
    l.position.set(x, 0.99, 2.42); l.target.position.set(x, 0.2, 11); g.add(l, l.target);
    return l;
  });
  return {
    g, beams, rim: get("Rim"), tail: get("Tail"), steps: get("Steps"),
    doors: [1, -1].map((side) => ({ door: get(side > 0 ? "DoorL" : "DoorR"), side })),
    wheels: [["FrontL", 1, 1], ["FrontR", 1, -1], ["RearL", -1, 1], ["RearR", -1, -1]].map(([n, z, side]) => ({ wheel: get(n), z, side })),
    lights: { head: own.LampHead, brake: own.LampBrake, blink1: own.LampBlinkL, "blink-1": own.LampBlinkR, bar1: own.LampBarL, "bar-1": own.LampBarR },
  };
}
