// At the wheel the stick makes way for what a vehicle has: two arrows to steer
// under one thumb, brake and gas under the other, the horn between them.
//
// A thumb is either down or not, a steering wheel is not: what the arrows and
// pedals ask for comes on within a moment and goes off again as softly.
import './drivebar.css'
const { min, max, abs, sign } = Math
const arrow = '<svg viewBox="0 0 100 100"><path d="M74 14 22 50l52 36z"/></svg>'
const horn = '<svg viewBox="0 0 120 100"><path d="M10 38h22L82 12v76L32 62H10z"/><path d="M24 62h16l7 26H31z"/><path class="ring" d="M94 34q10 16 0 32M106 22q18 28 0 56"/></svg>'
const lever = '<svg viewBox="0 0 120 100"><circle cx="60" cy="50" r="27" fill="none" stroke="currentColor" stroke-width="8"/><path d="M22 18q-20 32 0 64M98 18q20 32 0 64" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M55 33h10l-2 21h-6zM56 59h8v8h-8z"/></svg>'
const pedal = (id, w, tread) => `<svg viewBox="0 0 100 190"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#8d959b"/><stop offset=".5" stop-color="#4d5459"/><stop offset="1" stop-color="#2a2f33"/></linearGradient></defs><path fill="url(#${id})" d="M${50 - w} 22q0-14 14-14h${2 * w - 28}q14 0 14 14l-${w - 24} 146q-1 14-14 14h-${20}q-13 0-14-14z"/>${tread}</svg>`
const ribs = (a, b, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), y = 32 + t * 128, w = a + (b - a) * t; return `<path class="rib" d="M${50 - w} ${y}H${50 + w}"/>` }).join('')
export function driveBar(root, s, input) {
  const bar = document.createElement('div')
  bar.className = 'drive'
  bar.innerHTML = `<div class="steer"><i data-z="left" aria-label="বামে">${arrow}</i><i data-z="right" aria-label="ডানে">${arrow}</i></div>
  <div class="hoot"><i data-z="horn" aria-label="হর্ন">${horn}</i><i data-z="hand" aria-label="হ্যান্ডব্রেক">${lever}</i></div>
  <div class="pedals"><i data-z="brake" aria-label="ব্রেক">${pedal('pedalA', 44, ribs(30, 14, 7))}<small>ব্রেক</small></i><i data-z="gas" aria-label="গ্যাস">${pedal('pedalB', 40, ribs(26, 13, 9))}<small>গ্যাস</small></i></div>`
  root.append(bar)
  const zones = Object.fromEntries([...bar.querySelectorAll('[data-z]')].map((e) => [e.dataset.z, e])), fingers = new Map(), down = {}
  const gasText = zones.gas.querySelector('small')
  function mark() {
    const now = new Set(fingers.values())
    for (const [k, e] of Object.entries(zones)) { const on = now.has(k); if (on !== !!down[k]) { down[k] = on; e.classList.toggle('down', on) } }
  }
  // Within its own group a thumb slides from one to the other without lifting.
  for (const group of bar.children) {
    const own = [...group.querySelectorAll('[data-z]')]
    const at = (e) => own.map((z) => { const q = z.getBoundingClientRect(); return [abs(e.clientX - (q.left + q.right) / 2), z.dataset.z] }).sort((a, b) => a[0] - b[0])[0][1]
    group.addEventListener('pointerdown', (e) => {
      if (e.button) return
      e.preventDefault()
      try { group.setPointerCapture(e.pointerId) } catch {}
      fingers.set(e.pointerId, at(e)); mark()
      if (e.pointerType === 'touch') navigator.vibrate?.(8)
    })
    group.addEventListener('pointermove', (e) => { if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, at(e)); mark() } })
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) group.addEventListener(n, (e) => { if (fingers.delete(e.pointerId)) mark() })
  }
  const ease = (a, b, up, off, dt) => { const r = (b === 0 || sign(b) !== sign(a || b) ? off : up) * dt; return a + max(-r, min(r, b - a)) }
  let steer = 0, gas = 0, still = 0, rolled = false, shown = false
  function reset() { fingers.clear(); mark(); steer = gas = still = 0; rolled = false }
  return {
    reset,
    get shown() { return shown },
    // Once a picture, after stick and keys have been read.
    read(dt) {
      const d = s.drive
      if (!!d !== shown) { shown = !!d; document.body.classList.toggle('driving', shown); reset() }
      document.body.classList.toggle('at-wheel', d?.kind === 'car')
      input.brake = 0; input.horn = input.hand = false
      if (!d) return
      zones.hand.hidden = d.kind === 'cycle' || d.kind === 'tiller'; zones.horn.hidden = d.kind === 'tiller'
      const word = d.kind === 'cycle' ? 'প্যাডেল' : 'গ্যাস'
      if (gasText.textContent !== word) gasText.textContent = word
      // The faster it goes the calmer the hand.
      const want = max(-1, min(1, (down.right ? 1 : 0) - (down.left ? 1 : 0) + input.x)), v = abs(d.speed)
      steer = ease(steer, want, 6 / (1 + v * .05), 9, dt)
      gas = ease(gas, down.gas || input.y > 0 ? (down.gas ? 1 : input.y) : 0, 6, 9, dt)
      input.x = steer
      const foot = down.brake || input.y < -.1
      input.y = foot ? 0 : gas
      // The brake holds. Kept down after it has come to a stop, it backs out.
      if (foot) {
        if (d.speed > .4) rolled = true
        still = d.speed < .4 ? still + dt : 0
        if (still > (rolled ? .55 : .12)) input.y = -1
        else input.brake = 1
      } else { still = 0; rolled = false }
      input.horn = !!down.horn; input.hand = !!down.hand
      input.analog = true
    },
  }
}
