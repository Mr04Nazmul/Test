import {woods} from "./nature.js"
import original from "./planting.json";
import plan from "./parcels.json";
import { outerTrees, roads, line, ponds, fields, sites } from "./land.js";
import { clearance } from "./nature.js";
import { worn } from "./worn.js";
import { pave } from "./stalls.js";
import { pasture } from "./player/habitat.js";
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
// By the roads they stand closer: a green tunnel in the mist, as in any village.
const { sin, abs, max, hypot, floor } = Math;
const river = (z) => 266 + 41 * sin((z - 244) * 0.008) + 22 * sin(z * 0.016) + 0.19 * max(0, z - 180);
const wet = (x, z) => abs(x - river(z)) < 27 || ponds.some(([a, b, w, h]) => hypot((x - a) / (w + 5), (z - b) / (h + 5)) < 1.05);
const dice = (x, z, k) => { const v = sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - floor(v); };
// Farmers' yards beside the roads (gohal.js), wherever there is room for one.
export const yards = [];
{
  const inside = (x, z) => fields.some(([a, b, c, d]) => x > a - 1 && x < c + 1 && z > b - 1 && z < d + 1);
  const free = (x, z) => abs(x) < 1480 && abs(z) < 1480 && z > -340 && !(x > -80 && x < 140 && z > 60 && z < 140) && !wet(x, z) && !inside(x, z) && worn(x, z) === 0 && !pasture.some(([u, v]) => hypot(u - x, v - z) < 9);
  for (const r of roads) {
    if (r.width < 2.6) continue;
    const p = line(r); let left = 12;
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1], u = p[i][0] - x, v = p[i][1] - z, L = hypot(u, v); let d = left;
      for (; d < L; d += 7) for (const e of [-1, 1]) {
        const o = e * (r.width / 2 + 9.6), X = x + u * d / L + v / L * o, Z = z + v * d / L - u / L * o, a = Math.atan2(-e * v / L, e * u / L);
        if (yards.some((q) => hypot(q.x - X, q.z - Z) < (hypot(X, Z) < 420 ? 95 : 210)) || !free(X, Z)) continue;
        const at = clearance(X, Z); let ok = true;
        for (let i = -4; i < 5 && ok; i++) for (let j = -3; j < 4 && ok; j++) { const lx = i * 2.3, lz = j * 2.1, A = X + lx * Math.cos(a) + lz * sin(a), B = Z - lx * sin(a) + lz * Math.cos(a); ok = at(A, B) && free(A, B); }
        if (ok) yards.push({ x: X, z: Z, a });
      }
      left = d - L;
    }
  }
}
// Swept bare: nothing is sown on them (clearance() in nature.js).
for (const y of yards) pave(y.x, y.z, 18.9, 13.4, y.a);
const yarded = (x, z, m) => yards.some((y) => { const dx = x - y.x, dz = z - y.z; return abs(dx * Math.cos(y.a) - dz * sin(y.a)) < 9.4 + m && abs(dx * sin(y.a) + dz * Math.cos(y.a)) < 6.4 + m; });
function avenue(there) {
  const map = new Map(), key = (x, z) => floor(x / 16) * 4096 + floor(z / 16), out = [];
  const add = (x, z, r) => { const k = key(x, z); (map.get(k) || map.set(k, []).get(k)).push([x, z, r]); };
  const full = (x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, b, r] of map.get(key(x + i * 16, z + j * 16)) || []) if (hypot(a - x, b - z) < r) return true; return false; };
  for (const t of there) add(t.x, t.z, t.height < 4 ? 2.5 : 7.5);
  for (const s of sites) if (s.access?.[1]) add(...s.access[1], 5);
  for (const r of roads) {
    if (r.width < 2.6) continue;
    const p = line(r), wide = r.width >= 4.4, step = wide ? 7.2 : 10.5;
    for (const side of [-1, 1]) { let left = step * dice(...p[0], side); for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1], u = p[i][0] - x, v = p[i][1] - z, L = hypot(u, v); let d = left;
      for (; d < L; d += step) {
        const e = side * (r.width / 2 + 2.3 + 2.4 * dice(x + d, z, 3)), X = x + u * d / L + v / L * e, Z = z + v * d / L - u / L * e;
        if (abs(X) > 1490 || abs(Z) > 1490 || X > -70 && X < 130 && Z > 66 && Z < 134 || wet(X, Z) || full(X, Z) || worn(X, Z) > 0 || yarded(X, Z, 1)) continue;
        if (fields.some(([a, b, c, g]) => X > a - 1 && X < c + 1 && Z > b - 1 && Z < g + 1)) continue;
        const free = clearance(X, Z); if (![[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].every(([a, b]) => free(X + a, Z + b))) continue;
        add(X, Z, 6.5); const k = dice(X, Z, 1);
        out.push({ id: "path-" + out.length, x: X, z: Z, height: 7.2 + 4 * k, radius: 2.6 + k, lane: !wide, rotation: 6.28 * dice(X, Z, 2), asset: "tree_small_02", group: "roadside", outer: true });
      }
      left = d - L;
    } }
  }
  // Every pond lies in the shade: trees close round it, two deep, with gaps to the water.
  for (const [cx, cz, w, h] of ponds) for (const [off, step] of [[8.5, 7.5], [16, 9.5]]) for (let a = off; a < off + 6.28; a += step / max(w, h)) {
    const r = 1 + 0.067 * sin(3 * a) + 0.042 * sin(7 * a + cx) + (off + 3.5 * dice(a, cx, 4)) / Math.min(w, h), X = cx + w * Math.cos(a) * r, Z = cz + h * sin(a) * r;
    if (abs(X) > 1490 || abs(Z) > 1490 || X > -70 && X < 130 && Z > 66 && Z < 134 || abs(X - river(Z)) < 27 || full(X, Z) || worn(X, Z) > 0 || yarded(X, Z, 2)) continue;
    if (fields.some(([a, b, c, g]) => X > a - 1 && X < c + 1 && Z > b - 1 && Z < g + 1)) continue;
    const free = clearance(X, Z); if (![[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => free(X + a, Z + b))) continue;
    add(X, Z, 5.5); const k = dice(X, Z, 1);
    out.push({ id: "pukur-" + out.length, x: X, z: Z, height: 7.5 + 4 * k, radius: 2.6 + k, rotation: 6.28 * dice(X, Z, 2), asset: "tree_small_02", group: "pukur", outer: true });
  }
  return out;
}

function named(t) {
  if (t.height < 4) return t;
  const k = dice(t.x, t.z, 6), by = abs(t.x - river(t.z)) < 60;
  const clump = sin(t.x * 0.019 + 2 * sin(t.z * 0.013)) > 0.25;
  const look = t.group === "roadside" ? (t.lane && clump ? (k < 0.86 ? "Bash" : "Aam") : k < 0.55 ? "Koroi" : k < 0.76 ? "Aam" : k < 0.84 ? "Krishnachura" : k < 0.96 ? "Khejur" : "Koroi") : t.group === "orchard" ? "Aam" : t.group === "pukur" ? (k < 0.2 ? "Bash" : k < 0.55 ? "Koroi" : k < 0.86 ? "Aam" : k < 0.93 ? "Krishnachura" : "Khejur") : by ? (k < 0.12 ? "Jhau" : k < 0.5 ? "Bash" : k < 0.75 ? "Khejur" : "Koroi") : k < 0.24 ? "Bash" : k < 0.45 ? "Khejur" : k < 0.68 ? "Koroi" : k < 0.84 ? "Aam" : k < 0.90 ? "Krishnachura" : "Shukna";
  const height = { Khejur: 6.4, Bash: 8.2, Aam: 6.8, Jhau: 7.8, Koroi: 7.8, Krishnachura: 7, Shukna: 7.2 }[look] + 2.8 * dice(t.x, t.z, 8) + (t.group === "roadside" && look === "Koroi" ? 1.8 : 0);
  return { ...t, look, height };
}
const stand = thinned(all).filter((t) => !yarded(t.x, t.z, 1.5));
export default stand.concat(avenue(stand)).map(named);
