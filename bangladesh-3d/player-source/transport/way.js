// The way on foot round a vehicle to the place he gets on from.
import { Vector3 as V } from "three";

// `solid` are boxes [x0, x1, z0, z1] in the vehicle's own frame, `round` the
// places [x, z] he may walk by. Gives the points to walk through, in the world,
// without the goal itself.
export function wayRound(ph, model, body, here, there, solid, round) {
  const goal = model.worldToLocal(there.clone()).setY(0),
    from = model.worldToLocal(here.clone()).setY(0),
    M = 0.27;
  const clear = (a, b) => {
    const n = Math.ceil(a.distanceTo(b) / 0.06);
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(b, i / Math.max(1, n));
      if (
        p.distanceTo(from) > 0.2 &&
        p.distanceTo(goal) > 0.12 &&
        solid.some(([x0, x1, z0, z1]) => p.x > x0 - M && p.x < x1 + M && p.z > z0 - M && p.z < z1 + M)
      )
        return false;
    }
    return true;
  };
  const spots = [from, goal];
  for (const [x, z] of round) {
    const p = new V(x, 0, z);
    if (ph.foothold(model.localToWorld(p.clone()).setY(here.y), body)) spots.push(p);
  }
  const far = spots.map((_, i) => (i ? Infinity : 0)),
    via = [],
    open = new Set(spots.keys());
  while (open.size) {
    const i = [...open].reduce((a, b) => (far[b] < far[a] ? b : a));
    open.delete(i);
    if (i === 1 || far[i] === Infinity) break;
    for (const j of open) {
      const d = far[i] + spots[i].distanceTo(spots[j]) + 0.15;
      if (d < far[j] && clear(spots[i], spots[j])) (far[j] = d), (via[j] = i);
    }
  }
  const way = [];
  for (let i = via[1]; i; i = via[i]) way.unshift(model.localToWorld(spots[i].clone()));
  return way;
}
