import {woods} from "./nature.js"
import original from "./planting.json";
import plan from "./parcels.json";
import { outerTrees } from "./land.js";
// The yard of the police station: no branches over the cars or before its door.
const yard = (t) => Math.hypot(Math.max(0, Math.abs(t.x - 102) - 7.8), Math.max(0, Math.abs(t.z - 87) - 9.4)) < (t.radius ?? 3.5);
const all = woods(original
  .map((t) => {
    const p = plan.moved[t.id];
    return p ? { ...t, x: p[0], z: p[1] } : t;
  })
  .concat(plan.trees)).filter((t) => !yard(t)).concat(outerTrees);
// Of all that were planted only some stand: one looks through between them, and
// they are tall. Here they are further apart, there closer, never in rows.
const lot = (t) => { const v = Math.sin(t.x * 12.9898 + t.z * 78.233) * 43758.5453; return v - Math.floor(v); };
const apart = (t) => t.height < 4 ? 17 : t.group === "orchard" ? 13 :
  21 + 7 * Math.sin(t.x * 0.021 + 1.3 * Math.sin(t.z * 0.017)) * Math.cos(t.z * 0.019);
function thinned(trees) {
  const SIZE = 28, map = new Map(), key = (x, z) => Math.floor(x / SIZE) * 1000 + Math.floor(z / SIZE), stay = new Set();
  const first = new Map(trees.map((t) => [t, lot(t) + t.height * 0.05]));
  for (const t of [...trees].sort((a, b) => first.get(b) - first.get(a))) {
    const r = apart(t); let free = true;
    for (let i = -1; i < 2 && free; i++) for (let j = -1; j < 2 && free; j++)
      for (const o of map.get(key(t.x + i * SIZE, t.z + j * SIZE)) || []) if ((o.x - t.x) ** 2 + (o.z - t.z) ** 2 < r * r) { free = false; break; }
    if (!free) continue;
    const k = key(t.x, t.z); if (!map.has(k)) map.set(k, []);
    map.get(k).push(t); stay.add(t);
  }
  return trees.filter((t) => stay.has(t)).map((t) => {
    if (t.height < 4) return t;
    const height = Math.max(9.5, t.height * 1.15);
    return { ...t, height, radius: Math.min(t.radius * 1.15, t.radius * height / t.height) };
  });
}
export default thinned(all);
