import {canopyModels} from "./delta.js"
import {plantFlora} from "./flora.js"
import {rise} from './nature.js'
import {lift,glance,HAZE,sun} from './sight.js'
import * as T from "three";
import stock from "./grove.js";
import {roads,line} from "./land.js";
const groups = [], temp = new T.Object3D(), color = new T.Color();
export function prepareForest(scene,clock){
  canopyModels(scene,clock,stock.filter(t=>!t.look),groups);plantFlora(scene,stock,groups)
}
// By squares: whole squares out of reach are passed over at once.
const CELL=80
const known=new WeakMap() // the same trees stand in several groups
function squares(g){
  if(known.has(g.trees))return known.get(g.trees)
  const map=new Map()
  for(const [i,t] of g.trees.entries()){
    const k=Math.floor(t.x/CELL)*1000+Math.floor(t.z/CELL)
    if(!map.has(k))map.set(k,{x:(Math.floor(t.x/CELL)+.5)*CELL,z:(Math.floor(t.z/CELL)+.5)*CELL,trees:[]})
    map.get(k).trees.push(i)
  }
  const all=[...map.values()];known.set(g.trees,all);return all
}
const mvp = new T.Matrix4(), look = glance(), frustum = look.frustum, shade = new T.Sphere();
export function streamForest(cam, q) {
  if (!look.ask(cam, q)) return;
  const { x, y, z } = cam.position;
  const high = [7, 12, 18, 23, 28][q],
    mid = 34 + q*10, far = Math.max(HAZE[q], y * 3.5), thin = q < 2 ? 78 : 130, fade = y < 60 ? far - 26 : 1e9, up = (y - 5) * (y - 5);
  for (const group of groups) {
    const { trees, parts, level, detail } = group, blocks = (group.blocks ??= squares(group));
    // Beyond this nothing of the group is drawn.
    const most = detail ? (level === 0 ? high * 1.24 : mid) : level === 0 ? high : level === 1 ? mid : level === 2 && y < 450 ? thin : far, least = level === 3 ? thin : 0;
    // From high above every crown is a speck: fewer of them, each wider, and no trunks.
    const step = y > 450 ? Math.max(1, Math.round(trees.length / 420)) : 1, wide = Math.sqrt(step);
    if (step > 1 && level === 2 || y >= 450 && level === 3) { for (const { batch } of parts) batch.visible = false; continue; }
    // A tree stands still: where it is drawn is worked out once.
    const kept = group.kept ??= stand(group);
    let n = 0, close = 0, count = 0;
    // Those near him first, as only they throw a shadow anybody sees.
    for (let turn = 0; turn < 2; turn++) {
      for (const block of blocks) if (Math.hypot(x - block.x, z - block.z) < (turn ? most : Math.min(most, SHADE)) + CELL * .71 && Math.hypot(x - block.x, z - block.z) > least - CELL * .71) for (const i of block.trees) {
        const t = trees[i], dx = x - t.x, dz = z - t.z, d = Math.sqrt(dx * dx + dz * dz + up);
        if (d > far || (d < SHADE) !== !turn) continue;
        if (step > 1 && count++ % step) continue;
        let weight = 1;
        if (detail) {
          const near = T.MathUtils.smoothstep(d, high*.76, high*1.24);
          weight = level===0 ? 1-near : near*(1-T.MathUtils.smoothstep(d,mid*.74,mid));
          if (!weight) continue;
        } else if (level>=0 && (d < high ? 0 : d < mid ? 1 : d < thin || y >= 450 ? 2 : 3) !== level) continue;
        else if (level < 0 && group.reach !== (d < thin || y >= 450 ? 2 : 3)) continue;
        if (level < 0 && d > fade) weight = Math.max(.02, (far - d) / 26);
        // One he does not see is drawn only if its shadow may fall where he looks.
        if (y < 500 && d > 14 && !frustum.intersectsSphere(kept.spheres[i])) {
          if (detail || d > SHADE) continue;
          shade.copy(kept.spheres[i]); shade.center.addScaledVector(sun.value, -shade.center.y / Math.max(.25, sun.value.y));
          if (!frustum.intersectsSphere(shade)) continue;
        }
        for (let k = 0; k < parts.length; k++) {
          const { batch } = parts[k], from = kept.at[k], to = batch.instanceMatrix.array, o = n * 16, p = i * 16;
          for (let j = 0; j < 16; j++) to[o + j] = from[p + j];
          if (step > 1) for (let j = 0; j < 3; j++) { to[o + j] *= wide; to[o + 8 + j] *= wide; }
          if (!batch.instanceColor) batch.setColorAt(n, color);
          const c = batch.instanceColor.array;
          c[n * 3] = kept.tint[i * 2]; c[n * 3 + 1] = kept.tint[i * 2 + 1]; c[n * 3 + 2] = weight;
        }
        n++;
      }
      if (!turn) close = n;
    }
    for (const { batch } of parts) {
      batch.visible = n > 0;
      batch.count = n;
      batch.userData.close = close;
      if (n) for (const a of [batch.instanceMatrix, batch.instanceColor]) {
        a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true;
      }
    }
  }
}
// The shadows reach some fifty metres; trees behind that need not be drawn for them.
const SHADE = 66;
// Along the wide roads the trunks are painted, as the road people do it: that is
// told to the bark by two more in the first number of the tint (delta.js).
const kept = new WeakMap();
let wide = null;
const stretches = () => wide ??= roads.filter((r) => !(r.width < 4.4)).flatMap((r) => { const p = line(r), reach = r.width / 2 + 7; return p.slice(1).map(([a, b], i) => { const [x, z] = p[i], u = a - x, v = b - z; return { x, z, u, v, l: u * u + v * v || 1, reach, x0: Math.min(x, a) - reach, x1: Math.max(x, a) + reach, z0: Math.min(z, b) - reach, z1: Math.max(z, b) + reach }; }); });
function painted(t) {
  if (kept.has(t)) return kept.get(t);
  const yes = !!t.look && t.look !== "Shukna" && stretches().some((s) => {
    if (t.x < s.x0 || t.x > s.x1 || t.z < s.z0 || t.z > s.z1) return false;
    const k = Math.max(0, Math.min(1, ((t.x - s.x) * s.u + (t.z - s.z) * s.v) / s.l));
    return Math.hypot(t.x - s.x - k * s.u, t.z - s.z - k * s.v) < s.reach;
  });
  kept.set(t, yes); return yes;
}
function stand({ trees, parts, metrics }) {
  const bark = parts.length && parts.every(({ batch }) => batch.name.endsWith("Wood"));
  const at = parts.map(() => new Float32Array(trees.length * 16)), tint = new Float32Array(trees.length * 2);
  const spheres = trees.map((t, i) => {
    const up = rise(t.x, t.z), s = t.height / metrics.height;
    temp.position.set(t.x, 1.94 + up - metrics.min[1] * s, t.z);
    temp.scale.setScalar(s); temp.rotation.y = t.rotation; temp.updateMatrix();
    parts.forEach(({ source }, k) => mvp.multiplyMatrices(temp.matrix, source).toArray(at[k], i * 16));
    tint[i * 2] = 0.82 + 0.16 * Math.sin(t.z) + (bark && painted(t) ? 2 : 0); tint[i * 2 + 1] = 0.98 + 0.18 * Math.cos(t.x);
    return new T.Sphere(new T.Vector3(t.x, 2 + up + t.height * 0.5 + lift(s) * 0.7, t.z), t.radius + t.height * 0.56 + lift(s) * 0.4);
  });
  for (const { batch } of parts) if (batch.castShadow) {
    let all = 0;
    batch.onBeforeShadow = () => { all = batch.count; batch.count = batch.userData.close; };
    batch.onAfterShadow = () => { batch.count = all; };
  }
  return { at, tint, spheres };
}
