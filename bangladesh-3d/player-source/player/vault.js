// What stands in front of the player, and how a person would get past it.
import { Vector3 as V, MathUtils } from "three";
const up = new V(0, 1, 0), down = new V(0, -1, 0);

// With `near`, a wall that still has to be reached is reported as {far}.
export function inspectRail(ph, s, near = false) {
  const dir = new V(Math.sin(s.angle), 0, Math.cos(s.angle));
  const at = (x, h) => s.p.clone().addScaledVector(dir, x).addScaledVector(up, h);
  const fast = s.speed > 2.4, range = fast ? 2.3 : 1.35;
  let d = Infinity;
  for (let h = 0.3; h < 1.9; h += 0.1) {
    const hit = ph.cast(at(0, h), dir, range);
    if (!hit) continue;
    if (hit.collider.parent()) return; // People, carts and doors are not walls.
    d = Math.min(d, hit.timeOfImpact);
  }
  if (d < 0.12 || d > range) return;
  // The surface under a point, measured from the player's feet.
  const TOP = 2.15;
  const surface = (x, from = TOP, reach = from + 1.2) => {
    const hit = ph.cast(at(x, from), down, reach);
    return hit && hit.timeOfImpact > 0.005 && !hit.collider.parent() ? from - hit.timeOfImpact : null;
  };
  const h = surface(d + 0.03);
  if (h == null || h < 0.3 || h > 1.95) return;
  if (near && d > (fast ? 0.95 : h < 0.62 ? 0.34 : 0.5)) return { far: d, dir };
  let w = 0.03;
  while (w < 1.2) {
    const y = surface(d + w + 0.04);
    if (y == null || Math.abs(y - h) > 0.1) break;
    w += 0.04;
  }
  const open = (x, y, height) => !ph.cast(at(x, y + 0.08), up, height);
  const through = (y, to) => !ph.cast(at(0, y), dir, to);
  if (!open(0, 0.1, Math.max(1.7, h + 0.75)) || !through(h + 0.3, d + Math.min(w, 0.3))) return;
  // Nobody jumps onto somebody.
  if (ph.taken?.(at(d + Math.min(w, 0.4), h).x, s.p.y + h, at(d + Math.min(w, 0.4), h).z)) return;
  const base = { dir, start: s.p.clone(), angle: s.angle, d, w, h, time: 0, fast, speed: s.speed };
  // Over: narrow, with somewhere to put the feet beyond it.
  if (w < 0.66) {
    const kind = h < 0.56 ? "step" : fast && h < 0.88 ? "hurdle" : h < 0.8 ? "hop" : "climb";
    const length = Math.max(d + w + (kind === "climb" ? 0.55 : kind === "hurdle" ? 0.75 : kind === "step" ? 0.31 : 0.42), 0);
    const y = surface(length, h + 0.15);
    if (y != null && y > -1.1 && y < h - 0.22 && open(length, y, 1.6) && ph.footing(at(length, y)) &&
        through(h + 0.3, length) && through(h + 0.85, length) && open(d + w / 2, h, 1.2))
      return { ...base, kind, length, end: y, span: 9 };
  }
  // Up: wide enough to stand on.
  if (w > 0.3) {
    const length = d + Math.min(0.42, w / 2 + 0.02);
    if (open(length, h, 1.55) && open(d + 0.05, h, 1.3))
      return { ...base, kind: h < 0.62 ? "mount" : "climb", length, end: h, span: 9 };
  }
}

// Carries the player along the way that inspectRail has found clear.
export function crossRail(ph, s, dt) {
  const a = s.vault, smooth = MathUtils.smoothstep;
  a.time += dt;
  const u = Math.min(1, a.time / a.span);
  // The figure plans the way (body/scale.js); the player goes where its hips go.
  const hips = a.path?.(a.time), rest = a.path?.(a.span);
  if (hips) {
    s.p.copy(a.start).addScaledVector(a.dir, hips.z * smooth(u, 0, 0.1));
    s.p.y += hips.y - rest.y + a.end + (rest.y - a.end - a.path(0).y) * (1 - smooth(u, 0, 0.6));
  }
  if (u >= 1) s.p.copy(a.start).addScaledVector(a.dir, a.length).addScaledVector(up, a.end);
  ph.step(new V(), false);
  s.angle = a.angle;
  s.ground = true; s.short = false; s.speed = 0; s.verticalSpeed = 0;
  if (u >= 1) {
    s.vault = null; s.jumpStage = null; s.jumpTime = 0;
    ph.actor.keep = { x: 0, z: 0 };
    // A runner keeps most of the pace.
    if (a.fast) { const v = a.speed * (a.kind === "hurdle" ? 0.8 : 0.45); ph.actor.keep = { x: a.dir.x * v, z: a.dir.z * v }; s.speed = v; }
  }
}

// The nearest bench, stool, step or low wall that a person could sit on.
export function inspectSeat(ph, s) {
  const { world, R } = ph, found = [];
  world.intersectionsWithShape({ x: s.p.x, y: s.p.y + 0.5, z: s.p.z }, { x: 0, y: 0, z: 0, w: 1 }, new R.Ball(1.15), (c) => {
    if (!c.parent() && c.halfExtents?.()) found.push(c);
    return true;
  });
  let best;
  for (const c of found) {
    const e = c.halfExtents(), q = c.rotation(), m = c.translation();
    if (Math.abs(q.x) + Math.abs(q.z) > 0.03) continue;
    const top = m.y + e.y - s.p.y;
    if (top < 0.34 || top > 0.68) continue;
    const yaw = 2 * Math.atan2(q.y, q.w);
    const X = new V(Math.cos(yaw), 0, -Math.sin(yaw)), Z = new V(Math.sin(yaw), 0, Math.cos(yaw));
    const rel = s.p.clone().sub(new V(m.x, s.p.y, m.z));
    for (const [out, side, depth, width] of [[Z, X, e.z, e.x], [X, Z, e.x, e.z]]) {
      if (width < 0.17 || depth < 0.08 || (width < depth && depth > 0.35)) continue;
      const along = MathUtils.clamp(rel.dot(side), -Math.max(0, width - 0.24), Math.max(0, width - 0.24));
      for (const f of [1, -1]) {
        const face = out.clone().multiplyScalar(f);
        const edge = new V(m.x, s.p.y, m.z).addScaledVector(side, along).addScaledVector(face, depth);
        const p = edge.clone().addScaledVector(face, 0.31), distance = p.distanceTo(s.p);
        if (distance > 1.25 || (best && distance >= best.distance)) continue;
        const floor = ph.footing(p);
        if (!floor || Math.abs(floor.y - s.p.y) > 0.12) continue;
        const inward = Math.min(0.2, depth);
        const seat = edge.clone().addScaledVector(face, -inward);
        if (ph.cast(seat.clone().addScaledVector(up, top + 0.06), up, 0.85)) continue;
        if (ph.cast(p.clone().addScaledVector(up, 0.7), up, 0.95)) continue;
        const way = p.clone().sub(s.p), l = Math.hypot(way.x, way.z);
        if (l > 0.12 && ph.cast(s.p.clone().addScaledVector(up, 0.32), way.setY(0).normalize(), l + 0.1)) continue;
        best = { distance, p, angle: Math.atan2(face.x, face.z), back: 0.31 + inward, top: m.y + e.y - floor.y };
      }
    }
  }
  return best;
}

// Sitting down on the ground takes more room than standing: the legs go out in
// front, and rising again the body leans over them. Where there is a wall in the
// way he turns or takes a step first.
export function inspectFloor(ph, s, facing) {
  const { world, R } = ph, shape = new R.Cuboid(0.47, 0.36, 0.66);
  const open = (c) => {
    if (c.isSensor() || c.shape.type === R.ShapeType.TriMesh) return false;
    const g = c.collisionGroups() >>> 16;
    return g !== 0 && g !== 2;
  };
  let best = null;
  for (const turn of [0, 0.4, -0.4, 0.85, -0.85, 1.35, -1.35, 1.9, -1.9, 2.5, -2.5, Math.PI]) {
    const angle = facing + turn, front = new V(Math.sin(angle), 0, Math.cos(angle)), left = new V(front.z, 0, -front.x);
    for (const [ahead, aside] of [[0, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [-0.6, 0], [0.3, 0], [0, 0.6], [0, -0.6]]) {
      const cost = Math.abs(turn) * 0.35 + Math.hypot(ahead, aside);
      if (best && cost >= best.cost) continue;
      const p = s.p.clone().addScaledVector(front, ahead).addScaledVector(left, aside);
      const middle = p.clone().addScaledVector(front, 0.34).addScaledVector(left, 0.03).addScaledVector(up, 0.5);
      if (world.intersectionWithShape(middle, { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) }, shape, undefined, undefined, ph.capsule, undefined, open)) continue;
      const floor = cost ? ph.footing(p) : p;
      if (!floor || Math.abs(floor.y - s.p.y) > 0.12) continue;
      const feet = ph.floor(p.clone().addScaledVector(front, 0.75));
      if (!feet || Math.abs(feet.y - s.p.y) > 0.2) continue;
      best = { cost, p: floor, angle };
    }
  }
  return best;
}
