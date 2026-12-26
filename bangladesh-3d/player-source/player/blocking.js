// A car or a rickshaw standing between the camera and him is not sawn open to
// see him: as long as it is in the way it is not drawn at all.
import * as T from 'three'
const V = T.Vector3
// Half the width, height, front and back of each, in its own directions.
const SIZE = { pickup: [.98, 2.1, 2.45, -3.0], cng: [.72, 1.75, 1.4, -1.45], rickshaw: [.66, 1.8, 1, -1.75], van: [.66, .95, 1, -1.8] }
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
  return () => {
    const law = s.custody === 'held' || s.custody === 'ride'
    const test = (model, size, body, own) => {
      // While he is led to the car the camera looks for a free way itself.
      const on = !own && !s.first && model.visible && between(size, body, law ? .12 : .93)
      if (on) { model.visible = false; hidden.add(model) }
    }
    for (const c of ph.police?.cars || []) test(c.g, SIZE.pickup, c.car.body, ph.police.seat.car === c || s.custody === 'ride')
    for (const u of ph.transport?.all || []) {
      if (hidden.delete(u.model) && u.slot) u.model.visible = true
      if (u.slot && SIZE[u.id]) test(u.model, SIZE[u.id], u.cart.body, (s.riding || s.pushing) && ph.transport.cart === u.cart)
    }
  }
}
