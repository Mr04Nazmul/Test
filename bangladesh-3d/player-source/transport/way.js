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

// Whether he can walk away from `p`, and is not shut in between the
// vehicle, which is in the way as well, and a wall.
export function leads(ph, p) {
  for (let i = 0; i < 12; i++) {
    const x = Math.cos((i * Math.PI) / 6), z = Math.sin((i * Math.PI) / 6);
    let y = p.y;
    if ([0.45, 0.9, 1.35].every((r) => {
      const q = ph.foothold(new V(p.x + x * r, y, p.z + z * r));
      if (q) y = q.y;
      return q;
    })) return true;
  }
  return false;
}

// There is always a way off. With no room at his own place he comes down as near
// by as he can: beside it, behind, in front, on this side of any wall. `from` is
// where he sits, `k` the side he would rather have. In the vehicle's own frame.
// `deep`: also down into water he can stand in.
export function aside(ph, body, from, k = 1, deep = false) {
  const turn = body.rotation(), base = body.translation(),
    out = (x, y, z) => new V(x, y, z).applyQuaternion(turn).add(base),
    seat = out(from.x, 0, from.z);
  const open = (p) => [0.55, 1.1].every((h) => {
    const a = seat.clone().setY(seat.y + h), d = p.clone().setY(p.y + h).sub(a), l = d.length();
    return !ph.world.castRay(new ph.R.Ray(a, d.divideScalar(l || 1)), l, true, ph.R.QueryFilterFlags.ONLY_FIXED | ph.R.QueryFilterFlags.EXCLUDE_SENSORS);
  });
  let tight = null;
  for (let far = 0.55; far < 3.8; far += 0.3)
    for (let i = 0; i < 16; i++) {
      // Straight out to his side first, then more and more round to the other.
      const a = ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 8;
      for (const y of deep ? [0, 0.35, -0.35, -0.7, -1.05] : [0, 0.35, -0.35]) {
        const p = ph.foothold(out(from.x + k * Math.cos(a) * far, y, from.z + Math.sin(a) * far), body);
        if (!p || !open(p)) continue;
        if (leads(ph, p)) return p;
        tight ??= p;
      }
    }
  return tight || ph.safe(seat);
}
