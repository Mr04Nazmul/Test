// A cycle on its side has to be set up again before anyone rides it. He
// crouches where the saddle lies, both hands on the top tube, brings it up on its
// wheels and steps in as it rises.
import * as T from "three";
import { track } from "./mount.js";
import { createFigure } from "./figure.js";
import { lay } from "../player/body/grip.js";
const V = T.Vector3,
  Q = T.Quaternion,
  up = new V(0, 1, 0),
  { smoothstep, clamp, lerp } = T.MathUtils,
  WHERE = 1.28, // from the wheels, clear of the bars when it lies flat
  BESIDE = 0.62, // and when it stands
  STEP = 0.02,
  TIME = 2.2;
export const upright = (body) => up.clone().applyQuaternion(body.rotation()).y;
// Half over and quite still, propped on its bars or its bed, is as good as lying.
const still = (v, w) => Math.hypot(v.x, v.y, v.z) < 0.08 && Math.hypot(w.x, w.y, w.z) < 0.08;
export const lying = (body) => { const u = upright(body); return u < 0.62 || (u < 0.8 && still(body.linvel(), body.angvel())); };

// `back`: how far it reaches behind.
export function lifting(s, ph, man, cart, model, back = 0.95) {
  let figure,
    now = null;
  // Its place on the ground, turned as it will stand, and the side it lies on.
  function lies() {
    const q = new Q().copy(cart.body.rotation()),
      f = new V(0, 0, 1).applyQuaternion(q);
    const o = new T.Object3D();
    o.position.copy(cart.body.translation());
    o.quaternion.setFromAxisAngle(up, Math.atan2(f.x, f.z));
    // The ground under it, not its own frame, which is above when it is on its head.
    const from = o.position.clone().setY(o.position.y + 0.6),
      floor = ph.world.castRay(new ph.R.Ray(from, new V(0, -1, 0)), 2.6, true, undefined, undefined, ph.capsule, cart.body, (c) => !c.isSensor() && !c.parent());
    if (floor) o.position.y = from.y - floor.timeOfImpact;
    o.updateMatrixWorld(true);
    // It may only lean, even on him: then he is close enough where he stands.
    const lean = clamp(upright(cart.body) / 0.5, 0, 1),
      here = o.worldToLocal(s.p.clone()),
      over = up.clone().applyQuaternion(q).dot(new V(1, 0, 0).applyQuaternion(o.quaternion));
    // On its head it lies to neither side: then the one he is on.
    const k = (Math.abs(over) < 0.25 && upright(cart.body) < 0 ? here.x : over) > 0 ? 1 : -1;
    const least = lerp(WHERE, BESIDE, lean);
    const u = Math.abs(here.z) < 0.5 && here.x * k > 0 ? clamp(here.x * k, least, WHERE) : WHERE;
    return { o, k, u, lean };
  }
  const place = ({ o, k, u }) => o.localToWorld(new V(k * u, 0.01, STEP));
  function begin(then) {
    const l = lies(),
      stand = ph.foothold(place(l), cart.body);
    if (!stand) return false;
    l.o.position.y = stand.y;
    l.o.updateMatrixWorld(true);
    figure ??= createFigure(man);
    const yaw = new T.Euler().setFromQuaternion(l.o.quaternion, "YXZ").y,
      inside = (p) => l.o.worldToLocal(p.clone());
    const start = figure.stance(s, inside, yaw, l.k),
      body = cart.body;
    const { outer, inner } = start,
      y = stand.y - l.o.position.y,
      rest = 0.093,
      { u, lean } = l,
      // As low as the tube is, and as high a step as there is way to go.
      low = y + 0.56 + 0.22 * lean,
      bend = 1 - 0.5 * lean,
      over = (from, to) => 0.02 + 0.15 * Math.min(1, Math.abs(from - to) / 0.35);
    now = {
      ...l,
      then,
      yaw,
      t: 0,
      from: { p: new V().copy(body.translation()), q: new Q().copy(body.rotation()) },
      to: { p: l.o.position.clone().setY(l.o.position.y + 0.02), q: l.o.quaternion.clone() },
      late: 0,
      over: 0.3 * smoothstep(-upright(body), 0.05, 0.6),
      hips: track([
        [0, ...start.hips],
        [0.3, u + 0.08, (y + 0.92 + low) / 2, STEP],
        [0.54, u + 0.15, low, STEP],
        [0.72, u + 0.14, low, STEP],
        [1.12, lerp(u + 0.1, 0.7, 0.45), Math.max(low, y + 0.78), STEP],
        [1.5, lerp(u + 0.1, 0.7, 0.8), 0.89, STEP],
        [1.8, 0.66, 0.92, 0.01],
        [TIME, 0.63, 0.925, 0.01],
      ]),
      outer: track([
        [0, ...outer.at],
        [0.12, outer.at[0], y + 0.16, (outer.at[2] + STEP + 0.16) / 2],
        [0.26, u - 0.08, y + rest, STEP + 0.16],
        [0.86, u - 0.08, y + rest, STEP + 0.16],
        [1.02, (u + 0.6) / 2, y / 2 + rest + over(u - 0.08, 0.68) / 1.6, STEP + 0.15],
        [1.18, 0.68, rest, STEP + 0.13],
      ]),
      inner: track([
        [0.2, ...inner.at],
        [0.32, inner.at[0], y + 0.15, (inner.at[2] + STEP - 0.16) / 2],
        [0.44, u - 0.02, y + rest, STEP - 0.16],
        [1.24, u - 0.02, y + rest, STEP - 0.16],
        [1.42, (u + 0.58) / 2, y / 2 + rest + over(u - 0.02, 0.6) / 1.6, STEP - 0.14],
        [1.6, 0.6, rest, STEP - 0.12],
      ]),
      outerFoot: track([[0, 0, outer.face], [0.14, 12, (outer.face + 74) / 2], [0.28, 0, 74], [0.84, 6, 74], [1.0, 26, 72], [1.18, 0, 66]]),
      innerFoot: track([[0.2, 0, inner.face], [0.34, 12, (inner.face + 92) / 2], [0.46, 0, 92], [1.18, 14, 92], [1.4, 26, 84], [1.6, 0, 74]]),
      pelvis: track([[0, start.turn, 0, 0], [0.3, 86, 20 * bend, 0], [0.56, 90, 46 * bend, 0], [0.74, 90, 45 * bend, 0], [1.14, 88, 32 * bend, 0], [1.6, 80, 15, 0], [TIME, 70, 2, 0]]),
      chest: track([[0, start.turn, 0, 0], [0.3, 86, 34 * bend, 0], [0.56, 90, 74 * bend, 0], [0.74, 90, 72 * bend, 0], [1.14, 88, 32 + 18 * bend, 0], [1.6, 80, 27, 0], [TIME, 70, 2, 0]]),
      look: track([[0, start.turn, 0, 0], [0.3, 88, 40, 0], [0.7, 90, 58, 0], [1.3, 86, 46, 0], [1.8, 74, 26, 0], [TIME, 66, 0, 0]]),
      hold: { outer: (t) => smoothstep(t, 0.26, 0.56) * (1 - smoothstep(t, 1.74, 2.06)), inner: (t) => smoothstep(t, 0.32, 0.6) * (1 - smoothstep(t, 1.84, TIME)) },
    };
    s.riding = true;
    ph.onBoard(body, undefined, false);
    body.wakeUp();
    return true;
  }
  const at = (u, y, z) => now.o.localToWorld(new V(now.k * u, y, z));
  // Whatever becomes of it, he is on his own feet again.
  function end(done) {
    const { then, k, o } = now;
    const stand = ph.foothold(o.localToWorld(new V(k * now.hips(now.t)[0], 0.01, STEP)), cart.body);
    if (stand) s.p.copy(stand);
    now = null;
    ph.offBoard();
    s.riding = false;
    s.ground = true;
    s.speed = 0;
    s.poles = s.elbows = null;
    if (done) then?.();
    return false;
  }
  // The frame is carried by his hands: it goes as fast as they do and no further
  // than what stands in its way lets it.
  function tick(dt) {
    const m = now,
      b = cart.body;
    // A longer way to the frame takes longer: his body is never flung across.
    const from = m.hips(m.t),
      far = (d) => Math.hypot(...m.hips(Math.min(TIME, m.t + d)).map((v, i) => v - from[i]));
    let step = dt;
    while (step > dt * 0.3 && far(step) > 2.9 * dt) step *= 0.85;
    m.t = Math.min(TIME, m.t + step);
    const w = smoothstep(m.t, 0.64, 1.72);
    if (m.t < (m.firm?.end ?? 1.8)) {
      const p = m.from.p.clone().lerp(m.to.p, w),
        q = m.from.q.clone().slerp(m.to.q, w);
      // On its saddle and bars it turns only if it is taken up off them first.
      p.y += m.over * smoothstep(w, 0, 0.12) * (1 - smoothstep(w, 0.5, 1));
      // Caught on something, on its head or against a wall, it is not given up: from
      // there his hands bring it round, whatever it rubs against.
      if (m.late > 0.3 && !m.firm) m.firm = { t: m.t, end: Math.max(1.72, m.t + 0.3), p: new V().copy(b.translation()), q: new Q().copy(b.rotation()) };
      if (m.firm) {
        const g = smoothstep(m.t, m.firm.t, m.firm.end);
        b.setRotation(m.firm.q.clone().slerp(m.to.q, g), true);
        b.setTranslation(m.firm.p.clone().lerp(m.to.p, g).setY(lerp(m.firm.p.y, m.to.p.y, g) + 0.35 * Math.sin(Math.PI * g) * Math.min(1, m.over * 3)), true);
        b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
      } else {
      const by = q.multiply(new Q().copy(b.rotation()).invert());
      if (by.w < 0) by.set(-by.x, -by.y, -by.z, -by.w);
      const a = 2 * Math.acos(Math.min(1, by.w)),
        n = new V(by.x, by.y, by.z);
      if (n.lengthSq() > 1e-12) n.normalize();
      b.setAngvel(n.multiplyScalar(Math.min(6, a / dt)), true);
      b.setLinvel(p.sub(b.translation()).divideScalar(dt).clampLength(0, 2.5), true);
      m.late = w > 0 && a > 0.5 ? m.late + dt : 0;
      }
    } else cart.step(dt, { brake: 1 });
    ph.advanceRide();
    const [u, , z] = m.hips(m.t);
    s.p.copy(at(u, 0, z));
    s.angle = m.yaw - (m.k * m.pelvis(m.t)[0] * Math.PI) / 180;
    s.ground = true;
    s.speed = s.verticalSpeed = 0;
    return m.t < TIME || end(true);
  }
  function paint() {
    const m = now,
      k = m.k,
      t = m.t;
    const along = new V(0, 0.2, 1).transformDirection(model.matrixWorld),
      away = new V(-k, 0, 0).applyQuaternion(m.o.quaternion);
    // Both hands over the top tube. As the frame comes up it turns in them.
    const grip = (which) => {
      const front = which === "outer",
        side = (front ? k : -k) > 0 ? "Left" : "Right";
      const { fingers, palm, axis } = lay(side, along, new V(0, -1, 0).addScaledVector(away, 0.25), { tilt: 0.12, toward: away });
      const point = model.localToWorld(front ? new V(0, 0.858, 0.21) : new V(0, 0.819, 0.02));
      return { grip: { point, fingers, palm, curl: 1, solid: { is: "rod", r: 0.0175, axis } }, w: m.hold[which](t) };
    };
    const foot = (which) => {
      const [pitch, face] = m[which + "Foot"](t);
      return { at: m[which](t), pitch, face };
    };
    figure.pose(s, {
      k,
      frame: m.o.quaternion.clone(),
      at,
      body: new Q().setFromAxisAngle(up, s.angle),
      hips: m.hips(t),
      pelvis: m.pelvis(t),
      chest: m.chest(t),
      look: m.look(t),
      feet: { inner: foot("inner"), outer: foot("outer") },
      hands: { inner: grip("inner"), outer: grip("outer") },
    });
  }
  return {
    begin,
    tick,
    paint,
    restore: () => figure?.restore(),
    get active() {
      return !!now;
    },
    // Where he does it, which way he looks, and the way there round it.
    spot() {
      const l = lies(),
        f = new V(-l.k, 0, 0).applyQuaternion(l.o.quaternion),
        box = l.k > 0 ? [-0.12, 1, -back, 0.95] : [-1, 0.12, -back, 0.95];
      return {
        p: place(l),
        face: Math.atan2(f.x, f.z),
        model: l.o,
        solid: [box],
        round: [1.32, -back - 0.37].flatMap((z) => [[l.k * 1.35, z], [-l.k * 0.5, z]]),
      };
    },
  };
}
