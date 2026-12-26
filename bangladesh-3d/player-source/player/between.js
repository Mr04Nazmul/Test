// Between two steps of the world.
//
// The world moves sixty times a second, the picture as often as the phone can
// draw it, and the two are never in step: at one picture nothing has moved, at
// the next it has moved twice. On foot nobody minds; at the wheel the road
// jerks. So what is drawn lies between the last two steps, at the right place
// for its moment, while all that reckons goes on with the true figures.
import * as T from 'three'
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), FAR = 1.4
const bodies = []
let on = false
export const showing = () => on
// From now on this one glides. While the picture is made it says where it is
// seen; at all other times where it is.
export function glide(body, vehicle = true) {
  const at = body.translation.bind(body), turn = body.rotation.bind(body)
  const m = { body, at, turn, p: new T.Vector3(), q: new T.Quaternion(), was: new T.Vector3(0, -999, 0), wasQ: new T.Quaternion(), live: false }
  body.translation = () => (on && m.live ? { x: m.p.x, y: m.p.y, z: m.p.z } : at())
  body.rotation = () => (on && m.live ? { x: m.q.x, y: m.q.y, z: m.q.z, w: m.q.w } : turn())
  body.userData = { ...body.userData, vehicle }
  bodies.push(m)
  return body
}
export function between(s) {
  const was = { p: new T.Vector3(), yaw: 0, angle: 0 }, step = { p: new T.Vector3(), yaw: 0, angle: 0 }, off = { p: new T.Vector3(), yaw: 0, angle: 0 }, seen = new T.Vector3(), q = new T.Quaternion()
  return {
    before() {
      was.p.copy(s.p); was.yaw = s.yaw; was.angle = s.angle
      for (const m of bodies) if ((m.live = m.body.isEnabled())) { m.was.copy(m.at()); m.wasQ.copy(m.turn()) }
    },
    after() {
      step.p.copy(s.p).sub(was.p); step.yaw = wrap(s.yaw - was.yaw); step.angle = wrap(s.angle - was.angle)
      if (step.p.length() > FAR) { step.p.set(0, 0, 0); step.yaw = step.angle = 0 }
    },
    // `k`: how much of the step from the last state to this one has passed.
    show(k) {
      off.p.copy(step.p).multiplyScalar(1 - k); off.yaw = step.yaw * (1 - k); off.angle = step.angle * (1 - k)
      s.p.sub(off.p); s.yaw -= off.yaw; s.angle -= off.angle; seen.copy(s.p)
      for (const m of bodies) if (m.live) {
        m.p.copy(m.at())
        if (m.p.distanceTo(m.was) > FAR || !m.body.isEnabled()) { m.live = false; continue }
        m.p.lerpVectors(m.was, m.p, k); m.q.slerpQuaternions(m.wasQ, q.copy(m.turn()), k)
      }
      on = true
    },
    hide() {
      if (!on) return
      on = false
      if (seen.distanceTo(s.p) < FAR) { s.p.add(off.p); s.yaw += off.yaw; s.angle += off.angle }
    },
  }
}
