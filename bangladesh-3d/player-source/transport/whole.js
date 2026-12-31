// A cycle or motorbike is thirty to fifty separate pieces, each a call to the
// graphics chip, and once more for the shadow. All in one piece it throws the
// shadow for them, and further off it stands there in their place.
import * as T from "three";
const list = [], a = new T.Vector3(), m = new T.Matrix4(), c = new T.Color();
const shade = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const plain = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, side: T.DoubleSide });
for (const o of [shade, plain]) o.userData.preserve = true;
// `calm`: whether nothing on it moves or shines just now that one would miss.
export const whole = (scene, calm) => { list.push({ scene, calm, wait: 90 }); return scene; };
const coat = (e) => { let n = 0; for (const o of e.own) if (o.material.color) n = (n * 31 + o.material.color.getHex()) | 0; return n + (e.scene.userData.bent || 0) * 7919; };
// All its pieces as one: `coat` marks what is painted, which is left white with `bare`.
export function fuse(scene, own = [], bare = true) {
  const parts = [];
  scene.updateMatrixWorld(true);
  const back = scene.matrixWorld.clone().invert();
  // The stand folds up as he rides off: it stays a piece of its own.
  const stand = new Set(); scene.getObjectByName("Stand")?.traverse((o) => stand.add(o));
  scene.traverse((o) => {
    if (stand.has(o) || !o.isMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.geometry.attributes.position) return;
    own.push(o);
    if (!o.material.transparent && o.visible && o.geometry.attributes.normal) parts.push(o);
  });
  let n = 0, k = 0;
  for (const o of parts) { n += o.geometry.attributes.position.count; k += o.geometry.index?.count ?? o.geometry.attributes.position.count; }
  if (!n) return null;
  const p = new Float32Array(n * 3), q = new Float32Array(n * 3), t = new Float32Array(n * 3), ix = new Uint32Array(k), coat = bare && new Float32Array(n), turn = new T.Matrix3();
  let v = 0, w = 0;
  for (const o of parts) {
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, count = P.count;
    m.multiplyMatrices(back, o.matrixWorld); turn.getNormalMatrix(m);
    const painted = bare && o.material.name === "Paint";
    if (painted) c.set(1, 1, 1); else c.copy(o.material.color);
    if (painted) coat.fill(1, v, v + count);
    // What shines like metal looks darker than its colour.
    c.multiplyScalar(1 - 0.35 * (o.material.metalness || 0));
    for (let i = 0; i < count; i++) {
      a.fromBufferAttribute(P, i).applyMatrix4(m).toArray(p, (v + i) * 3);
      a.fromBufferAttribute(N, i).applyMatrix3(turn).normalize().toArray(q, (v + i) * 3);
      t[(v + i) * 3] = c.r * (C ? C.getX(i) : 1); t[(v + i) * 3 + 1] = c.g * (C ? C.getY(i) : 1); t[(v + i) * 3 + 2] = c.b * (C ? C.getZ(i) : 1);
    }
    const I = g.index, l = I ? I.count : count;
    for (let i = 0; i < l; i++) ix[w + i] = v + (I ? I.getX(i) : i);
    v += count; w += l;
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(q, 3)); g.setAttribute("color", new T.BufferAttribute(t, 3)); g.setIndex(new T.BufferAttribute(ix, 1));
  if (coat) g.setAttribute("coat", new T.BufferAttribute(coat, 1));
  return g;
}
function build(e) {
  const { scene } = e, own = [], g = fuse(scene, own, false);
  if (!g) return false;
  const o = e.one = new T.Mesh(g, shade);
  o.name = "whole"; o.castShadow = true; o.receiveShadow = true; o.userData.preserve = o.userData.shadow = true; o.raycast = () => {};
  // Near by it is there for its shadow alone: in the picture itself nothing is worked out for it.
  o.onBeforeRender = () => { if (o.material === shade) o.geometry.setDrawRange(0, 0); };
  o.onAfterRender = () => { o.geometry.setDrawRange(0, Infinity); };
  e.own = own; for (const x of own) x.castShadow = false;
  e.coat = coat(e); scene.add(o); return true;
}
export function wholes(cam, reach) {
  let built = false;
  for (const e of list) {
    if (e.wait > 0) { e.wait--; continue; }
    let r = e.scene, shown = r.visible; while (r.parent) { r = r.parent; shown &&= r.visible; }
    if (!shown || !r.isScene) continue;
    const d = a.setFromMatrixPosition(e.scene.matrixWorld).distanceTo(cam.position);
    if (!e.one) { if (built || e.none || d > 90) continue; built = true; if (!build(e)) { e.none = true; continue; } }
    const far = d > reach + (e.far ? -1 : 1) && (!e.calm || e.calm());
    if (far === !!e.far) continue;
    // The machine may stand for another one now, with another coat of paint.
    if (far && coat(e) !== e.coat) {
      if (built) continue;
      e.one.removeFromParent(); e.one.geometry.dispose(); e.one = null; built = true; build(e);
    }
    e.far = far; e.one.material = far ? plain : shade; e.one.userData.shadow = !far;
    for (const o of e.own) { o.userData.whole = far; o.layers.mask = far ? 0 : 1; }
  }
}
