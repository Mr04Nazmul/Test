// A car or a rickshaw standing between the camera and him is not sawn open to
// see him: as long as it is in the way it is thin as a mist.
import * as T from 'three'
import {prepare, thin} from './fade.js'
const V = T.Vector3
// Half the width, height, front and back of each, in its own directions.
const SIZE = { pickup: [.98, 2.1, 2.45, -3.0], cng: [.72, 1.75, 1.4, -1.45], easybike: [.7, 1.85, 1.36, -1.32], porag: [.62, 1.7, 1.2, -1.16], tractor: [.88, 2.3, 2, -2.4], rickshaw: [.66, 1.8, 1, -1.75], van: [.66, .95, 1, -1.8] }
export function blocking(ph, s, cam) {
  const a = new V(), b = new V(), q = new T.Quaternion()
  function between([w, h, front, back], body, most, up = 1, side = 0) {
    q.copy(body.rotation()).invert(); const o = body.translation(), e = cam.matrixWorld.elements
    a.copy(cam.position).sub(o).applyQuaternion(q); b.set(s.p.x + e[0] * side, s.p.y + up, s.p.z + e[2] * side).sub(o).applyQuaternion(q)
    let t0 = 0, t1 = most
    for (const [p, d, lo, hi] of [[a.x, b.x - a.x, -w, w], [a.y, b.y - a.y, 0, h], [a.z, b.z - a.z, back, front]]) {
      if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue }
      const u = (lo - p) / d, v = (hi - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v))
      if (t0 > t1) return false
    }
    return true
  }
  // A corner that comes before his elbow hides nobody: only when most of him is
  // behind it, and for longer than a moment, does it fade, and it is there again
  // as soon as it leaves most of him free.
  const HIM = [[1.6, 0], [1.3, .2], [1.3, -.2], [.95, 0], [.5, .1], [.5, -.1]], since = new Map()
  function covers(model, [w, h, front, back], body, was) {
    const size = [w - .07, h - .05, front - .06, back + .06]
    let n = 0; for (const [up, side] of HIM) if (between(size, body, .93, up, side)) n++
    const want = n >= (was ? 3 : 5); if (want === was) { since.delete(model); return was }
    const t0 = since.get(model); if (t0 === undefined) { since.set(model, s.t); return was }
    if (Math.abs(s.t - t0) < .16) return was
    since.delete(model); return want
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
  // How thin each has become. Even at its thinnest a breath of it stays, so that
  // he knows what he stands behind; only one the lens itself is in goes entirely.
  const thinned = new Map(), MOST = .93
  function fade(model, want, dt, whole) {
    prepare(model)
    let k = thinned.get(model) || 0; if (!k && !want) return 0
    const goal = want ? whole ? 1 : MOST : 0
    k = dt > 0 ? k < goal ? Math.min(goal, k + dt / .22) : Math.max(goal, k - dt / .3) : goal
    if (k > 0) thinned.set(model, k); else thinned.delete(model)
    thin(model, k); model.userData.thinned = k; return k
  }
  const on = new Set()
  return dt => {
    cam.updateMatrixWorld()
    const law = s.custody === 'held' || s.custody === 'ride', here = new Set()
    const test = (model, size, body, own) => {
      if (!model.visible) return 0
      here.add(model)
      const at = body.translation(), away = Math.hypot(at.x - s.p.x, at.z - s.p.z) > 14
      // While he is led to the car the camera looks for a free way itself.
      const inside = !own && !s.first && !away && (!law && beside(size, body) || sawn(size, body))
      const want = inside || !own && !s.first && !away && (law ? between(size, body, .12) : covers(model, size, body, on.has(model)))
      if (want) on.add(model); else on.delete(model)
      return fade(model, want, dt, inside)
    }
    for (const c of ph.police?.cars || []) test(c.g, SIZE.pickup, c.car.body, ph.police.driving && ph.police.seat.car === c || s.custody === 'ride')
    // Those for hire: with them all who sit in it.
    const gone = s.unseen ??= new Set(); gone.clear()
    for (const f of ph.fares?.list || []) if (SIZE[f.id] && f.v.model)
      if (test(f.v.model, SIZE[f.id], f.v.car.body, false) > .5) for (const p of [f.driver, ...f.riders]) if (p) gone.add(p)
    for (const u of ph.transport?.all || []) if (u.slot && SIZE[u.id]) test(u.model, SIZE[u.id], u.cart.body, (s.riding || s.pushing) && ph.transport.cart === u.cart)
    // Put away meanwhile, or no longer his concern.
    for (const m of thinned.keys()) if (!here.has(m)) { thinned.delete(m); on.delete(m); thin(m, 0); m.userData.thinned = 0 }
  }
}
