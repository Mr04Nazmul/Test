// What an accident does to whoever rides or drives. A light knock jerks him in
// his seat, a harder one leaves him bent over the bars or the wheel for a
// moment, and beyond that he is thrown.
import { Vector3 as V, MathUtils as M } from "three";
const up = new V(0, 1, 0);
const hurt = (s, k) => {
  s.injury = Math.min(100, (s.injury || 0) + k);
  s.health = Math.max(1, s.health - k);
  s.peace = 6;
};
// He stays where he sits. `jolt` is the speed lost in one step, in m/s. The
// vehicle takes it first: it is only a very hard blow that he feels himself.
// `shell`: he has a body of steel round him.
export function shaken(s, jolt, shell = false) {
  const bears = shell ? 11 : 6.5;
  s.jolted = { at: s.t, k: Math.min(1, 0.15 + jolt / 7), hold: jolt > bears ? Math.min(1.6, 0.3 + (jolt - bears) * 0.25) : 0 };
  s.crashed = jolt;
  if (jolt > bears) { hurt(s, (jolt - bears + 1) * 1.6); return true; }
  return false;
}
// How far the trunk is flung forward now, 0 to 1.
export function lurch(s) {
  const j = s.jolted;
  if (!j) return 0;
  const t = s.t - j.at;
  if (t < 0 || t > 1.2 + j.hold) return (s.jolted = null), 0;
  return j.k * M.smoothstep(t, 0, 0.1) * (1 - M.smoothstep(t, 0.14 + j.hold, 1.1 + j.hold));
}
// Not yet himself again: the hands do nothing useful.
export const dazed = (s) => !!s.jolted && s.jolted.hold > 0 && s.t >= s.jolted.at && s.t - s.jolted.at < 0.1 + s.jolted.hold;
// Off the vehicle, with the way it had. He clears it to the side with more
// room, and whatever stands on two wheels goes down on the other.
export function spill(s, ph, body, { v, lift, speed = v.length(), tips = false, out = 0 }) {
  const f = new V(0, 0, 1).applyQuaternion(body.rotation()).setY(0).normalize(), side = new V(f.z, 0, -f.x);
  const room = (k) => {
    const hit = ph.world.castRay(new ph.R.Ray({ x: s.p.x, y: s.p.y + 0.8, z: s.p.z }, { x: side.x * k, y: 0, z: side.z * k }), 3, true, ph.R.QueryFilterFlags.ONLY_FIXED);
    return hit ? hit.timeOfImpact : 3;
  };
  const a = room(1), b = room(-1), k = Math.abs(a - b) > 0.4 ? Math.sign(a - b) : Math.random() < 0.5 ? 1 : -1;
  if (lift > 0.3) v = v.clone().addScaledVector(side, k * (out || Math.min(2.1, 0.7 + speed * 0.2)));
  if (tips) {
    const w = body.angvel(), over = up.clone().cross(side).multiplyScalar(-k * 2.4);
    body.setAngvel({ x: w.x + over.x, y: w.y, z: w.z + over.z }, true);
  }
  s.jolted = null;
  s.riding = s.ground = false;
  s.speed = 0;
  s.fall = 1.62;
  s.tumble = { kind: "thrown", x: v.x, z: v.z, y: lift, force: Math.min(12, speed), from: body };
  s.crashed = Math.max(2, speed);
  hurt(s, speed * 1.8);
  s.limp = Math.min(1, speed * 0.13);
  // How long he feels it after he is up again, in seconds.
  s.hobble = Math.max(s.hobble || 0, speed < 2 ? 3 : Math.min(26, 6 + speed * 1.7));
  ph.temper?.wreck?.(speed);
}
// While he comes off it the vehicle does not hold him: its shapes let the body
// through until every limb is out of them.
export function release(world, body) {
  const held = [];
  for (let i = 0; i < body.numColliders(); i++) {
    const c = body.collider(i), g = c.collisionGroups();
    if (g & 2) { held.push([c, g]); c.setCollisionGroups((g & ~2) >>> 0); }
  }
  let time = 0;
  return (dt, own, over = false) => {
    time += dt;
    if (!held.length) return true;
    const inside = () => held.some(([c]) => c.isValid() && c.isEnabled() && !!world.intersectionWithShape(c.translation(), c.rotation(), c.shape, undefined, undefined, undefined, undefined, own));
    if (!over && (time < 0.4 || inside())) return false;
    for (const [c, g] of held.splice(0)) if (c.isValid()) c.setCollisionGroups(g);
    return true;
  };
}
