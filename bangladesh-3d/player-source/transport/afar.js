// What stands parked is only really there within some twenty metres of him: with
// wheels that turn, a body one can push and a seat to get on to. Further off it
// used not to be there at all. Now each has its likeness standing in its place, all
// of one kind drawn in one go, until he comes near.
import * as T from "three";
import { loadModel } from "./models.js";
import { fuse } from "./whole.js";
import { coatOf } from "./motor/paint.js";
import { glance, HAZE } from "../sight.js";
const NEAR = 48, up = new T.Vector3(0, 1, 0), pos = new T.Vector3(), size = new T.Vector3(1, 1, 1),
  m = new T.Matrix4(), q = new T.Quaternion(), turn = new T.Quaternion().setFromAxisAngle(up, -0.5), ball = new T.Sphere(pos, 2.2), white = new T.Color(1, 1, 1);
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, side: T.DoubleSide });
paint.userData.preserve = true;
// Only what is painted takes the colour of its own.
paint.onBeforeCompile = (s) => {
  s.vertexShader = "attribute float coat;\n" + s.vertexShader.replace("#include <color_vertex>", "vColor=color;\n#ifdef USE_INSTANCING_COLOR\nvColor*=mix(vec3(1.),instanceColor,coat);\n#endif");
};
paint.customProgramCacheKey = () => "afar";
const nothing = () => {}; // out here, or it would hold on to all that is worked with below
let worker = null, jobs = 0;
const answers = new Map();
function thinner(at, ix) {
  if (!worker) {
    worker = new Worker(new URL("../thin.worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => { answers.get(data.key)?.(data.list); answers.delete(data.key); };
    worker.onerror = (e) => { console.warn("No likeness", e.message); for (const f of answers.values()) f([]); answers.clear(); };
  }
  const full = ix.length / 3, share = [Math.min(1, 3200 / full), Math.min(1, 420 / full)];
  return new Promise((done) => { answers.set(++jobs, done); worker.postMessage({ key: jobs, at: at.slice(), ix: ix.slice(), share, error: [0.03, 0.2] }); });
}
export function afar(scene, list, level) {
  const kinds = new Map(), look = glance(18), out = { list, shown: 0, kinds };
  let last = null, stir = 0;
  for (const s of list) (kinds.get(s.id) || kinds.set(s.id, { slots: [] }).get(s.id)).slots.push(s);
  (async () => {
    for (const [id, k] of kinds) {
      try {
        const model = await loadModel(id, false), g = fuse(model);
        if (!g) continue;
        k.first = white; model.traverse((o) => { if (o.isMesh && o.material.name === "Paint") k.first = o.material.color; });
        const weaves = await thinner(g.attributes.position.array, g.index.array);
        k.pair = weaves.map((ix, i) => {
          if (!ix) return null;
          // Only the corners that are still used go to the graphics chip.
          const at = new Map(), n = new Uint16Array(ix.length);
          for (let j = 0; j < ix.length; j++) { if (!at.has(ix[j])) at.set(ix[j], at.size); n[j] = at.get(ix[j]); }
          const h = new T.BufferGeometry(), old = [...at.keys()];
          for (const key of ["position", "normal", "color", "coat"]) {
            const a = g.attributes[key], w = a.itemSize, b = key === "position" ? new Float32Array(old.length * w) : key === "normal" ? new Int8Array(old.length * w) : new Uint8Array(old.length * w), f = key === "position" ? 1 : key === "normal" ? 127 : 255;
            old.forEach((v, o) => { for (let e = 0; e < w; e++) b[o * w + e] = f === 1 ? a.array[v * w + e] : Math.round(Math.max(-1, Math.min(1, a.array[v * w + e])) * f); });
            h.setAttribute(key, new T.BufferAttribute(b, w, key !== "position"));
          }
          h.setIndex(new T.BufferAttribute(n, 1));
          const o = new T.InstancedMesh(h, paint, k.slots.length);
          o.name = "Afar " + id; o.count = 0; o.visible = false; o.frustumCulled = false; o.receiveShadow = true; o.castShadow = !i; o.raycast = nothing;
          o.userData.preserve = true; o.userData.afar = true; o.setColorAt(0, white);
          scene.add(o);
          return o;
        });
        last = null;
      } catch (e) { console.warn("No likeness of " + id, e); }
      await new Promise((go) => setTimeout(go, 40));
    }
    worker?.terminate(); worker = null;
  })();
  // `me`: him, for near him the real ones stand.
  out.tick = (cam, me, grade) => {
    const moved = !last || last.distanceToSquared(me) > 0.6;
    if (!look.ask(cam, grade) && !moved && --stir > 0) return;
    stir = 12; (last ??= new T.Vector3()).copy(me); out.shown = 0;
    const reach = cam.position.y > 60 ? 0 : HAZE[grade];
    for (const k of kinds.values()) {
      if (!k.pair) continue;
      const n = [0, 0];
      for (const s of k.slots) {
        if (s.live || s.p.distanceToSquared(me) < 19.4 ** 2) continue;
        const d = Math.hypot(s.p.x - cam.position.x, s.p.z - cam.position.z);
        if (d > reach) continue;
        pos.copy(s.p);
        if (!s.used && !s.first) pos.y = s.level ??= level(s.p.x, s.p.z) + 0.025;
        if (pos.y < 1.6 || !look.frustum.intersectsSphere(ball)) continue;
        const i = d < NEAR && k.pair[0] || !k.pair[1] ? 0 : 1, o = k.pair[i];
        if (!o) continue;
        // Three wheels by the road stand turned a little towards it (parking.js).
        q.copy(s.q); if (s.road && !s.used) q.premultiply(turn);
        o.setMatrixAt(n[i], m.compose(pos, q, size)); o.setColorAt(n[i], coatOf(s.id, s) || k.first); n[i]++;
      }
      k.pair.forEach((o, i) => { if (!o) return; o.count = n[i]; o.visible = n[i] > 0; out.shown += n[i]; if (n[i]) { o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; } });
    }
  };
  return out;
}
