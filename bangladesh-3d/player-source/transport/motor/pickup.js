// The police pickup as player/police.js wants it: doors, wheels, lamps, rim.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import url from "./pickup.glb?url";
export const load = async () => (await new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene;

// Canvas over the hoops of the bed.
function canvas() {
  const line = [[-0.875, 1.2], [-0.872, 1.45], [-0.85, 1.69], [-0.77, 1.84], [-0.62, 1.905], [-0.3, 1.925], [0, 1.93], [0.3, 1.925], [0.62, 1.905], [0.77, 1.84], [0.85, 1.69], [0.872, 1.45], [0.875, 1.2]];
  const n = 24, pos = [], index = [], W = line.length;
  for (let i = 0; i <= n; i++) {
    const z = -1.48 - (1.4 * i) / n, sag = Math.sin((i / n) * Math.PI * 2) ** 2;
    line.forEach(([x, y], j) => pos.push(x * (1 - 0.016 * sag * (j && j < W - 1)), y - 0.02 * sag * (y > 1.6) + 0.004 * Math.sin(i * 2.3 + j), z));
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j; index.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  // The wall towards the cabin.
  const base = pos.length / 3;
  for (const [x, y] of line) pos.push(x, y, -1.48);
  for (let j = 1; j < W - 1; j++) index.push(base, base + j + 1, base + j);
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
    g, beams, rim: get("Rim"),
    doors: [1, -1].map((side) => ({ door: get(side > 0 ? "DoorL" : "DoorR"), side })),
    wheels: [["FrontL", 1, 1], ["FrontR", 1, -1], ["RearL", -1, 1], ["RearR", -1, -1]].map(([n, z, side]) => ({ wheel: get(n), z, side })),
    lights: { head: own.LampHead, brake: own.LampBrake, blink1: own.LampBlinkL, "blink-1": own.LampBlinkR, bar1: own.LampBarL, "bar-1": own.LampBarR },
  };
}
