// A car or a rickshaw standing between the camera and him is not sawn open to
// see him: as long as it is in the way it is not drawn at all.
import * as T from 'three'
const V = T.Vector3
// Half the width, height, front and back of each, in its own directions.
const SIZE = { pickup: [.98, 2.1, 2.45, -3.0], cng: [.72, 1.75, 1.4, -1.45], easybike: [.7, 1.85, 1.36, -1.32], porag: [.62, 1.7, 1.2, -1.16], tractor: [.88, 2.3, 2, -2.4], rickshaw: [.66, 1.8, 1, -1.75], van: [.66, .95, 1, -1.8] }
export function blocking(ph, s, cam) {
  const a = new V(), b = new V(), q = new T.Quaternion(), hidden = new Set()
  function between([w, h, front, back], body, most) {
    q.copy(body.rotation()).invert(); const o = body.translation()
    a.copy(cam.position).sub(o).applyQuaternion(q); b.set(s.p.x, s.p.y + 1, s.p.z).sub(o).applyQuaternion(q)
    let t0 = 0, t1 = most
    for (const [p, d, lo, hi] of [[a.x, b.x - a.x, -w, w], [a.y, b.y - a.y, 0, h], [a.z, b.z - a.z, back, front]]) {
      if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue }
      const u = (lo - p) / d, v = (hi - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v))
      if (t0 > t1) return false
    }
    return true
  }
  // Seen through a wall the picture begins some way off. A car that lies partly
  // before that would be left as a loose bonnet and a pillar or two.
  const at = new V()
  function sawn([w, h, front, back], body) {
    const near = cam.near; if (near < .3) return false
    const o = body.translation(), y = Math.tan(cam.fov * Math.PI / 360) * 1.1, x = y * cam.aspect
    if (Math.hypot(o.x - cam.position.x, o.z - cam.position.z) > near + 5) return false
    q.copy(body.rotation())
    for (let i = -1; i <= 1; i++) for (let j = 0; j <= 2; j++) for (let k = 0; k <= 8; k++) {
      at.set(i * w, j * h / 2, back + (front - back) * k / 8).applyQuaternion(q).add(o).applyMatrix4(cam.matrixWorldInverse)
      const d = -at.z; if (d > .05 && d < near && Math.abs(at.x) < d * x && Math.abs(at.y) < d * y) return true
    }
    return false
  }
  // Close enough to touch it, it would fill half the picture.
  const beside = ([w, h, front, back], body) => {
    a.copy(cam.position).sub(body.translation()).applyQuaternion(q.copy(body.rotation()).invert())
    return Math.abs(a.x) < w + .3 && a.y < h + .3 && a.y > -.3 && a.z < front + .3 && a.z > back - .3
  }
  return () => {
    cam.updateMatrixWorld()
    const law = s.custody === 'held' || s.custody === 'ride'
    const test = (model, size, body, own) => {
      // While he is led to the car the camera looks for a free way itself.
      const on = !own && !s.first && model.visible && (between(size, body, law ? .12 : .93) || sawn(size, body) || !law && beside(size, body))
      if (on) { model.visible = false; hidden.add(model) }
    }
    for (const c of ph.police?.cars || []) test(c.g, SIZE.pickup, c.car.body, ph.police.driving && ph.police.seat.car === c || s.custody === 'ride')
    // Those for hire: gone as long as the lens is in one, with all who sit in it.
    const gone = s.unseen ??= new Set(); gone.clear()
    for (const f of ph.fares?.list || []) if (SIZE[f.id] && f.v.model) {
      const own = s.riding && ph.transport?.cart === f.v.car
      const on = !own && !s.first && !law && (f.v.model.visible || f.unseen) && beside(SIZE[f.id], f.v.car.body)
      if (on) { f.v.model.visible = false; f.unseen = true; for (const p of [f.driver, ...f.riders]) if (p) gone.add(p) } else if (f.unseen) { f.unseen = false; f.v.model.visible = true }
    }
    for (const u of ph.transport?.all || []) {
      if (hidden.delete(u.model) && u.slot) u.model.visible = true
      if (u.slot && SIZE[u.id]) test(u.model, SIZE[u.id], u.cart.body, (s.riding || s.pushing) && ph.transport.cart === u.cart)
    }
  }
}
