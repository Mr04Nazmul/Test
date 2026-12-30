import { dazed, lurch, shaken, spill } from "../accident.js";
// On and off a motorcycle or into the front of an auto-rickshaw, and driving it.
//
// A motorcycle is mounted from the side he comes from: a hand on the bar, the
// near leg back and over the seat, down, the stand kicked up. Standing still
// one foot is on the ground. An auto is stepped into from either side.
// Marks as in ../mount.js: [seconds, away from the vehicle, up, forward].
import { beam } from "../headlight.js";
import * as T from "three";
import { key, say } from "../../player/touch.js";
import { lay } from "../../player/body/grip.js";
import { track } from "../mount.js";
import { createFigure } from "../figure.js";
import { lifting, lying } from "../lift.js";
import { make as built } from "./drive.js";
// How much quicker than at leisure he gets on and off: he knows his vehicle.
const QUICK = 1.75;
const V = T.Vector3, Q = T.Quaternion, up = new V(0, 1, 0), rad = Math.PI / 180, { smoothstep, clamp, lerp, damp } = T.MathUtils;
const RIDER = 72;
let figure;

function astride({ start, floor, seat, peg, lean }) {
  const g = (u, z) => floor(u, z) + 0.1, { inner, outer } = start, [, sy, sz] = seat;
  const a = [0.33, g(0.33, sz + 0.02), sz + 0.02], b = [0.4, g(0.4, sz + 0.2), sz + 0.2];
  return {
    time: 2.8,
    hips: track([[0, ...start.hips], [0.36, 0.45, 0.885 + floor(0.45, sz), sz + 0.12], [0.62, 0.41, 0.875 + floor(0.4, sz), sz + 0.09], [0.86, 0.32, 0.925, sz + 0.05], [1.06, 0.2, 0.985, sz + 0.02], [1.26, 0.07, 0.97, sz], [1.48, 0, sy + 0.085, sz], [1.62, 0, sy + 0.07, sz], [1.95, 0, sy + 0.085, sz]]),
    outer: track([[0, ...outer.at], [0.14, (outer.at[0] + b[0]) / 2, Math.max(outer.at[1], b[1]) + 0.08, (outer.at[2] + b[2]) / 2], [0.3, ...b], [1.95, ...b]]),
    inner: track([[0.3, ...inner.at], [0.42, (inner.at[0] + a[0]) / 2, a[1] + 0.07, (inner.at[2] + a[2]) / 2], [0.54, ...a], [0.62, ...a],
      [0.76, 0.38, 0.42, sz - 0.3], [0.9, 0.33, 0.9, sz - 0.5], [1.03, 0.07, 1.13, sz - 0.56], [1.15, -0.2, 1.06, sz - 0.42], [1.3, -0.33, 0.74, sz - 0.1], [1.45, -0.32, 0.36, sz + 0.08], [1.62, -peg[0], peg[1], peg[2]]]),
    pelvis: track([[0, start.turn, 0, 0], [0.32, 30, 7, -2], [0.6, 28, 12, -3], [0.86, 30, 24, 12], [1.06, 24, 28, 24], [1.24, 10, 20, 14], [1.48, 0, 8, 0], [1.95, 0, lean * 0.45, 0]]),
    chest: track([[0, start.turn, 0, 0], [0.32, 24, 16, -5], [0.6, 20, 24, -6], [0.86, 14, 34, -5], [1.06, 6, 37, -2], [1.24, 1, 32, 0], [1.5, 0, lean + 6, 0], [1.95, 0, lean, 0]]),
    look: track([[0, start.turn, 0, 0], [0.25, 32, 28, 0], [0.6, 24, 34, 0], [1, 8, 26, 0], [1.4, 0, 12, 0], [1.8, 0, 0, 0]]),
    innerFoot: track([[0.28, 0, inner.face], [0.4, 14, 8], [0.54, 0, 6], [0.62, 4, 6], [0.76, 44, 10], [0.9, 62, 36], [1.03, 56, 44], [1.2, 34, 26], [1.45, 6, 8], [1.7, 2, 4]]),
    outerFoot: track([[0, 0, outer.face], [0.14, 14, outer.face / 2], [0.3, 0, 6], [0.9, 12, 4], [1.2, 20, 4], [1.5, 6, 6], [1.9, 0, 6]]),
    knee: track([[0, 0.1, 0.2, 1], [0.62, 0, 0.1, 1], [0.76, 0.3, 0, 1], [0.87, 0.8, -0.28, 0.45], [0.98, 1, -0.15, 0.08], [1.1, 1, 0.15, 0.1], [1.24, 0.8, 0.4, 0.7], [1.5, 0.35, 0.2, 1]]),
    outerHand: (t) => smoothstep(t, 0.08, 0.42), innerHand: (t) => smoothstep(t, 0.3, 0.72),
    // Up in the saddle the left foot swings the stand up behind it; only then
    // does the engine start. Getting off it comes down first.
    stand: (t) => 1 - smoothstep(t, 2.04, 2.36), ride: (t) => smoothstep(t, 1.2, 1.6), free: 2.4,
    kick: (t) => [smoothstep(t, 1.74, 2.0) * (1 - smoothstep(t, 2.4, 2.72)), smoothstep(t, 2.04, 2.36)],
  };
}
// `peg` is where his ankles rest, `out` where he stands beside it.
function aboard({ start, floor, seat, peg, out }) {
  const g = (u, z) => floor(u, z) + 0.1, { inner, outer } = start, [, sy, sz] = seat, F = peg[1], h = F - 0.437, w = out[0] - 0.98, d = out[1] - 0.36, f = peg[2] - 0.47;
  return {
    time: 2.15,
    hips: track([[0, ...start.hips], [0.36, 0.95 + w, 0.895 + floor(0.95, 0.38), 0.36 + d], [0.62, 0.82 + w, 0.9 + h * 0.35, 0.38 + d], [0.86, 0.58 + w * 0.6, 0.985 + h, 0.37 + d], [1.08, 0.33, 1.0 + h, 0.33 + (d + f) / 2], [1.32, 0.1, Math.max(0.93 + h, sy + 0.11), (0.24 + f + sz) / 2], [1.54, 0, sy + 0.075, sz - 0.01], [2.15, 0, sy + 0.085, sz]]),
    inner: track([[0.1, ...inner.at], [0.26, inner.at[0] - 0.05, g(0.8, 0.4) + 0.16, 0.38 + d], [0.42, 0.66 + w * 0.7, F + 0.123, 0.4 + d], [0.58, 0.36, F, 0.38 + f], [1.12, 0.36, F, 0.38 + f], [1.26, 0.1, F + 0.08, 0.44 + f], [1.42, -0.16, F, 0.47 + f]]),
    outer: track([[0.84, ...outer.at], [0.96, outer.at[0] - 0.03, g(0.95, 0.4) + 0.14, 0.3 + d], [1.12, 0.72 + w * 0.7, F + 0.143, 0.38 + d], [1.3, 0.44, F + 0.123, 0.45 + f], [1.52, 0.17, F, 0.47 + f]]),
    pelvis: track([[0, start.turn, 0, 0], [0.4, 40, 10, 0], [0.7, 34, 22, 5], [1, 20, 30, 5], [1.3, 5, 20, 0], [1.6, 0, -6, 0], [2.15, 0, -4, 0]]),
    chest: track([[0, start.turn, 0, 0], [0.4, 36, 22, 0], [0.7, 28, 46, 4], [1, 14, 52, 6], [1.3, 2, 32, 2], [1.6, 0, 10, 0], [2.15, 0, 7, 0]]),
    look: track([[0, start.turn, 0, 0], [0.3, 40, 30, 0], [0.9, 22, 40, 0], [1.4, 2, 18, 0], [1.9, 0, 2, 0]]),
    innerFoot: track([[0.1, 0, inner.face], [0.26, 20, 30], [0.46, 8, 20], [0.58, 0, 14], [1.12, 4, 8], [1.26, 14, 4], [1.42, -4, 2], [1.7, -14, 2]]),
    outerFoot: track([[0.8, 4, outer.face], [0.98, 32, 26], [1.2, 16, 12], [1.52, 0, 4], [1.75, -14, 4]]),
    knee: track([[0, 0.05, 0.3, 1], [2, 0.05, 0.3, 1]]),
    outerHand: (t) => smoothstep(t, 1.24, 1.7), innerHand: (t) => smoothstep(t, 0.86, 1.36),
    stand: () => 0, ride: (t) => smoothstep(t, 1.1, 1.7), free: 1.75,
  };
}

export async function motoring(s, ph, man, cart, model, id, local, near, panel, sides, scene) {
  figure ??= createFigure(man);
  const m = built(id), auto = m.wheels > 2, tractor = id === "tractor", shell = auto, part = (n) => model.getObjectByName(n);
  const place = (o) => { model.updateMatrixWorld(true); return model.worldToLocal(o.getWorldPosition(new V())); };
  const seat = place(part("Seat")).toArray(), grips = { L: part("GripL"), R: part("GripR") }, fork = part("Fork"), lamp = part("Lamp");
  const rest = place(part("PegL")).toArray(), peg = auto ? [0.165, rest[1] + 0.04, rest[2] - 0.06] : [rest[0] - 0.015, rest[1] + 0.085, rest[2] - 0.075];
  const lean = { commuter: 7, naked: 12, sport: 27 }[id] ?? 7, sweep = { commuter: [-0.28, 0], naked: [-0.24, 0], sport: [-0.3, -0.18], tractor: [-0.75, 0.1] }[id] ?? [-0.24, 0];
  const lights = {};
  model.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name;
    if (n.startsWith("Lamp")) {
      const m = (lights[n] ??= o.material.clone());
      if (!m.emissive.getHex()) m.emissive.copy(m.color);
      m.emissiveIntensity = 0;
      o.material = m;
    }
  });
  const button = document.createElement("button"), make = (cls, text) => { const b = document.createElement("button"); b.className = cls; b.textContent = text; return b; };
  button.className = "mount";
  const readout = panel.querySelector("output"), stop = make("ride-brake", "ব্রেক"), horn = make("ride-bell", "হর্ন" + key("N")), lampKey = make("ride-lamp", "আলো" + key("L"));
  panel.firstElementChild.after(button);
  panel.append(stop, horn, lampKey);
  let state = "walk", t = 0, clip = null, brake = false, pull = false, held = false, down = 0, blocked = false, on = false, blink = 0, applied = false, breath = 0, lift, roll = 0, crash = 0, over = 0, stalled = 0;
  const lifter = lifting(s, ph, man, cart, model, 1.05), eyes = new V();
  const forward = () => new V(0, 0, 1).applyQuaternion(cart.body.rotation());
  const yawOf = () => { const f = forward(); return Math.atan2(f.x, f.z); };
  const inside = (p) => p.clone().sub(cart.body.translation()).applyQuaternion(new Q().copy(cart.body.rotation()).invert());
  const floor = (u, z) => { const p = local(sides.k * u, 0, z), hit = ph.floor(p, 0.3, 0.7); return hit ? clamp(hit.y - p.y, -0.16, 0.16) : 0; };
  const wet = () => -cart.body.translation().y;
  const atRest = () => { const v = cart.body.linvel(); return Math.abs(cart.speed) < 0.2 && (cart.axles.every((w) => w.ground) || Math.hypot(v.x, v.y, v.z) < 0.12); };
  const out = auto ? [m.side, m.at] : [0.52, seat[2] + 0.1];
  const active = () => state !== "walk";
  const away = () => {
    for (const k of [sides.k, -sides.k]) { const stand = ph.foothold(local(k * out[0], 0, out[1]), cart.body); if (stand) return { k, stand }; }
  };
  // Wedged where there is no room beside the seat: any clear ground close by.
  const anywhere = () => {
    for (const far of [0.25, 0.6, 1, 1.5]) for (const z of [out[1], -0.8, 1.3, -1.9]) for (const k of [sides.k, -sides.k]) for (const y of [0, 0.35, -0.35]) {
      const p = local(k * (out[0] + far), 0, z); p.y = cart.body.translation().y + y;
      const stand = ph.foothold(p, cart.body);
      if (stand) return stand;
    }
  };
  const movement = (start) => (auto ? aboard : astride)({ start, floor, seat, peg, lean, out });
  function begin() {
    if (s.pushing || lying(cart.body) || !near() || !atRest() || wet() > 0.35 || !ph.foothold(sides.stand(sides.k), cart.body)) return false;
    clip = movement(figure.stance(s, inside, yawOf(), sides.k));
    state = "mount"; t = 0; blocked = false; down = 0;
    s.riding = true;
    ph.onBoard(cart.body, auto ? 0.05 : -0.2);
    cart.body.wakeUp();
    return true;
  }
  function toggle() {
    if (state === "walk") return begin();
    if (state === "ride") return (state = "braking"), true;
    return false;
  }
  button.onclick = toggle;
  function setUp(then) {
    if (state !== "walk" || s.pushing || Math.abs(cart.speed) > 0.3) return false;
    if (!auto && !near()) return false;
    if (auto) {
      // Four hundred kilos: everyone who is about lends a hand.
      state = "righting"; t = 0; lift = then;
      cart.body.wakeUp();
      return true;
    }
    if (!lifter.begin(then)) return false;
    cart.stand = 0;
    state = "lift";
    return true;
  }
  function clear() {
    ph.offBoard();
    cart.load(0);
    cart.running = false;
    state = "walk"; t = 0; down = 0;
    brake = held = pull = s.riding = false;
    s.speed = 0;
    s.poles = s.elbows = null;
  }
  function thrown(v, high = 0.9) {
    s.p.copy(local(0, 0.12, auto ? 0.4 : 0.1));
    clear();
    // From an auto he goes out at the open side, not through the windscreen.
    spill(s, ph, cart.body, { v: v.clone().multiplyScalar(auto && high > 0.3 ? 0.25 : 0.72), speed: v.length(), lift: auto ? Math.min(high, 0.4) : high, tips: !auto && high > 0.3, out: auto ? 3.4 : 0 });
  }
  const press = (el, set) => {
    el.onpointerdown = (e) => { try { el.setPointerCapture(e.pointerId); } catch {} set(true); };
    el.onpointerup = el.onpointercancel = el.onlostpointercapture = () => set(false);
  };
  press(stop, (a) => (brake = a));
  press(horn, (a) => (held = a));
  lampKey.onclick = () => (on = !on);
  addEventListener("blur", () => (brake = held = pull = false));
  addEventListener("keydown", (e) => {
    if (!active()) return;
    if (e.code === "Space") pull = true;
    if (e.code === "KeyN") held = true;
    if (e.code === "KeyL" && !e.repeat) on = !on;
  });
  addEventListener("keyup", (e) => { if (e.code === "Space") pull = false; if (e.code === "KeyN") held = false; });

  function tick(dt, input) {
    if (!active()) return false;
    if (state === "lift") { if (!lifter.tick(dt)) { state = "walk"; } return true; }
    if (state === "righting") {
      t += dt;
      const b = cart.body, r = up.clone().applyQuaternion(b.rotation()), axis = r.clone().cross(up);
      if (axis.lengthSq() < 1e-4) axis.copy(forward());
      const a = Math.acos(clamp(r.y, -1, 1));
      b.setAngvel(axis.normalize().multiplyScalar(Math.min(1.9, a * 4)), true);
      const lv = b.linvel(); b.setLinvel({ x: lv.x * 0.9, y: a > 0.4 ? Math.max(lv.y, 0.35) : lv.y, z: lv.z * 0.9 }, true);
      if (a < 0.12 || t > 4) { state = "walk"; b.setAngvel({ x: 0, y: 0, z: 0 }, true); lift?.(); }
      return false;
    }
    if (dazed(s)) input = { x: 0, y: 0 };
    const pilot = state === "ride";
    if (pilot && wet() > 0.45) state = "braking";
    // Pulling the stick back brakes, and from a standstill backs up.
    const y = pilot ? clamp(input.y, -1, 1) : 0, moving = cart.speed > 0.45;
    const hard = brake || input.brake > 0;
    const slide = pilot && (pull || !!input.hand);
    const slow = !pilot || hard || (y < -0.1 && moving) || (y > 0.1 && cart.speed < -0.4);
    const power = slow || Math.abs(y) < 0.08 ? 0 : y;
    if (power || input.x) blocked = false;
    const before = new V().copy(cart.body.linvel());
    cart.step(dt, { power, turn: pilot ? -input.x : 0, brake: !slow ? (Math.abs(cart.speed) < 0.5 && !power && !slide ? 0.6 : 0) : pilot && !hard ? Math.min(1, Math.abs(y) + 0.15) : 1, hand: slide ? (auto ? 1 : 0.55) : 0, wet: !!s.wetGround });
    const broke = ph.wreck?.through(cart, dt) || 0;
    ph.wreck?.tyres(cart, dt);
    ph.advanceRide();
    const jolt = before.clone().sub(new V().copy(cart.body.linvel())).setY(0).length(), fast = before.length();
    crash = Math.max(0, crash - dt);
    if (state === "ride" || state === "braking") {
      // First the machine is dented and broken; it takes a real crash to throw him off it.
      const most = ph.yields?.(cart.body.translation()) ? 9.5 : 7.8;
      if (jolt > 1.6 && !crash) { ph.wreck?.blow(cart, model, before); if (cart.whole < 0.1 && cart.running) { cart.running = false; stalled = 2.6; } }
      if (!auto && fast > 7 && jolt > most) return thrown(before.clampLength(0, 13)), true;
      if (jolt > 1.2 && !crash) { crash = 0.45; shaken(s, jolt, shell); }
      if (broke > 0.8) s.jar = { at: s.t, k: Math.min(1, 0.3 + broke * 0.2) };
      if (stalled > 0 && (stalled -= dt) <= 0) { cart.running = true; s.ignition = true; }
      // The auto has a roof and sides: whatever it hits, he stays at the wheel.
      // On its side he hangs on till it lies still, and climbs out.
      if (auto && lying(cart.body)) {
        over = new V().copy(cart.body.linvel()).length() < 0.35 ? over + dt : 0;
        if (over > 0.9) {
          const stand = anywhere();
          over = 0;
          if (stand) { s.p.copy(stand); clear(); s.hobble = Math.max(s.hobble || 0, 5); ph.temper?.wreck?.(3); return true; }
        }
      } else over = 0;
      if (!auto && (lying(cart.body) || cart.lost)) {
        const aside = up.clone().applyQuaternion(cart.body.rotation()).setY(0).normalize();
        thrown(new V().copy(cart.body.linvel()).setY(0).clampLength(0, 11).addScaledVector(aside, 1.4), 0.12);
        return true;
      }
    }
    if (state === "braking" && atRest()) {
      const way = away();
      if (!way && wet() > 0.45) { s.p.copy(local(sides.k * out[0], 0.05, 0)); clear(); return true; }
      const near = !way && anywhere();
      if (near) { s.p.copy(near); clear(); return true; }
      if (!way) { state = "ride"; blocked = true; }
      else {
        sides.k = way.k;
        const z = out[1], u = out[0], f = floor(u, z);
        clip = movement({ hips: [u, 0.885 + f, z - 0.02], turn: auto ? 30 : 12, inner: { at: [u - 0.1, 0.1 + f, z - 0.04], face: 20 }, outer: { at: [u + 0.1, 0.1 + f, z + 0.05], face: 12 } });
        state = "dismount"; t = clip.time; cart.running = false;
      }
    }
    if (state === "mount") {
      t = Math.min(clip.time, t + dt * QUICK);
      if (!cart.running && t > clip.free) cart.running = true, (s.ignition = true);
      if (t === clip.time) { state = "ride"; cart.load(RIDER); down = auto ? 0 : 1; }
    } else if (state === "dismount") {
      t = Math.max(0, t - dt * QUICK);
      if (t === 0) {
        const way = away();
        s.p.copy(way && way.k === sides.k ? way.stand : local(sides.k * out[0], 0.03, out[1]));
        s.angle = yawOf() - sides.k * (auto ? 30 : 12) * rad;
        clear();
        s.ground = true;
        ph.place();
        return true;
      }
    }
    const going = state === "mount" || state === "dismount";
    if (!auto) cart.stand = going ? clip.stand(t) : 0;
    const [u, , z] = going ? clip.hips(t) : seat;
    s.p.copy(local(sides.k * (going ? u : 0), 0, z));
    s.angle = yawOf() - (going ? sides.k * clip.pelvis(t)[0] * rad : 0);
    const diff = Math.PI - yawOf() - s.yaw;
    s.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * (Math.abs(cart.speed) > 1 ? 3.4 : 1.4)));
    s.ground = true;
    s.speed = s.verticalSpeed = 0;
    s.stamina = Math.min(100, s.stamina + dt * 3);
    s.horn = (held || !!input.horn) && !going;
    // On two wheels a foot comes down as it stops.
    const wants = !auto && !going && Math.abs(cart.speed) < 0.9 && !(power > 0) ? 1 : 0;
    down += clamp(wants - down, -dt * 3.2, dt * 4.5);
    blink = Math.abs(input.x) > 0.35 && pilot && Math.abs(cart.speed) < 9 ? -Math.sign(input.x) : 0;
    return true;
  }
  function restore() { lifter.restore(); if (applied) figure.restore(); applied = false; }
  const hand = (n) => {
    const a = n === "L" ? 1 : -1, d = (x, y, z) => new V(x, y, z).transformDirection(fork.matrixWorld);
    const lies = lay(n === "L" ? "Left" : "Right", d(a, sweep[1], sweep[0]), d(0, -0.93, auto ? 0.36 : 0.3), { tilt: 0.1, toward: d(0, 0.1, 1) });
    return { point: grips[n].getWorldPosition(new V()), ...lies, solid: { is: "rod", r: 0.0175, axis: lies.axis } };
  };
  function shine() {
    const now = active() && state !== "righting" && state !== "lift";
    const set = (n, a) => lights[n] && (lights[n].emissiveIntensity = lights[n].userData.broken ? 0 : a);
    set("LampHead", on && now ? 4 : cart.running ? 0.5 : 0);
    set("LampBrake", now && cart.braking > 0.1 ? 3.4 : on && now ? 0.7 : 0);
    const tick = Math.sin(s.t * 9) > 0 ? 3 : 0;
    set("LampBlinkL", now && blink > 0 ? tick : 0); set("LampBlinkR", now && blink < 0 ? tick : 0);
    if (now) {
      beam.intensity = on ? 110 : 0;
      lamp.getWorldPosition(beam.position);
      beam.target.position.copy(beam.position).addScaledVector(forward(), 12).addScaledVector(up, -0.85);
      beam.target.updateMatrixWorld();
    }
  }
  function paint() {
    button.hidden = !!s.pushing;
    stop.hidden = horn.hidden = lampKey.hidden = !active() || state === "lift" || state === "righting";
    if (!active()) { if (lights.LampHead?.emissiveIntensity || beam.owner === cart) { shine(); if (beam.owner === cart) { beam.intensity = 0; beam.owner = null; } } return false; }
    panel.hidden = false;
    beam.owner = cart;
    say(button, { mount: "উঠছেন…", ride: "নামুন" + key("R"), braking: "থামছে…", dismount: "নামছেন…", lift: "তুলছেন…", righting: "সোজা করছেন…" }[state]);
    lampKey.classList.toggle("lit", on);
    if (state === "righting") { say(readout, "সবাই মিলে ঠেলছে"); return false; }
    if (state === "lift") { say(readout, ""); lifter.paint(); return applied = true; }
    say(readout, blocked ? "নামার জায়গা নেই" : Math.round(Math.abs(cart.speed) * 3.6) + " km/h · " + (cart.gear < 0 ? "R" : Math.abs(cart.speed) < 0.3 && cart.gas < 0.05 ? "N" : cart.gear));
    const k = sides.k, going = state === "mount" || state === "dismount", w = going ? clip.ride(t) : 1;
    const level = new Q().copy(cart.body.rotation()), body = new V().copy(cart.body.translation());
    if (!auto && down > 0) model.quaternion.multiply(new Q().setFromAxisAngle(new V(0, 0, 1), -k * 0.075 * down));
    model.updateMatrixWorld(true);
    const flat = (u, y, z) => new V(k * u, y, z).applyQuaternion(level).add(body), own = (u, y, z) => model.localToWorld(new V(k * u, y, z));
    // Over ground first, then with the machine as it leans.
    const at = (u, y, z) => flat(u, y, z).lerp(own(u, y, z), w), frame = level.clone().slerp(model.quaternion, w);
    breath = Math.sin(s.t * 1.5);
    const tilt = -Math.asin(clamp(new V(1, 0, 0).applyQuaternion(frame).y, -1, 1));
    roll += (tilt - roll) * 0.25;
    const comp = going ? 0 : (-k * roll) / rad, dive = going ? 0 : cart.braking * Math.min(1, Math.abs(cart.speed) / 6) * 4 - cart.gas * 2;
    const tuck = going ? 0 : clamp((Math.abs(cart.speed) - 12) / 16, 0, 1) * (id === "sport" ? 12 : 5);
    const P = going ? clip.pelvis(t) : [0, (auto ? -4 : lean * 0.45) + (auto ? 22 : 10) * lurch(s), 0], C = going ? clip.chest(t) : [0, lean + dive + tuck + 0.5 * breath + (auto ? 54 : 34) * lurch(s), comp * 0.25], L = going ? clip.look(t) : [-k * cart.steer * 26, 2, comp * 0.7];
    const H = going ? clip.hips(t) : [k * down * 0, seat[1] + 0.085, seat[2] - (id === "sport" ? 0.02 * tuck / 12 : 0)];
    const foot = (which) => {
      const near = which === "outer";
      if (going) {
        const [pitch, face] = clip[which + "Foot"](t), at = clip[which](t), [w, back] = clip.kick && near === k > 0 ? clip.kick(t) : [0, 0];
        if (!w) return { at, pitch, face, knee: near ? undefined : clip.knee(t) };
        const p = [(near ? 1 : -1) * lerp(0.235, 0.205, back), lerp(0.2, 0.3, back), lerp(0.1, -0.2, back)];
        return { at: [0, 1, 2].map((i) => lerp(at[i], p[i], w)), pitch: lerp(pitch, 8 + 26 * back, w), face: lerp(face, 12, w), knee: near ? [-0.2 * w, 0.2, 1] : [0.35, 0.2, 1] };
      }
      const p = [near ? peg[0] : -peg[0], peg[1], peg[2]];
      if (auto) return { at: p, pitch: near === (k < 0) ? -16 + 14 * cart.braking : -15, face: near ? 4 : 2, knee: [near ? -0.25 : 0.25, 0.4, 1] };
      if (!near || !down) return { at: p, pitch: 2, face: 3, knee: [near ? -0.3 : 0.3, 0.3, 1] };
      // Off the peg, out and down to the road.
      const e = smoothstep(down, 0, 1), g = model.worldToLocal(flat(0.36, 0.1 + floor(0.36, seat[2] + 0.2), seat[2] + 0.2)), q = [g.x * k, g.y, g.z];
      return { at: p.map((v, i) => lerp(v, q[i], e) + (i === 0 ? 0.06 * Math.sin(Math.PI * e) : 0)), pitch: lerp(2, 0, e), face: lerp(3, 7, e), knee: [-0.35, 0.3, 1] };
    };
    const hands = { [k > 0 ? "outer" : "inner"]: { grip: hand("L"), w: 1 }, [k > 0 ? "inner" : "outer"]: { grip: hand("R"), w: 1 } };
    if (going) { hands.inner.w = clip.innerHand(t); hands.outer.w = clip.outerHand(t); }
    figure.pose(s, { k, frame, at, body: new Q().setFromAxisAngle(up, s.angle).slerp(frame, w), hips: H, pelvis: P, chest: C, look: L, feet: { inner: foot("inner"), outer: foot("outer") }, hands });
    applied = true;
    man.bones.Head.getWorldPosition(eyes).add(new V(0, 0.08, 0.15).applyQuaternion(frame));
    shine();
    return true;
  }
  return {
    active, tick, paint, restore, toggle, setUp, lift: lifter, motor: true, eyes, begin,
    get view() { return state === "ride" || state === "braking" ? 1 : active() && clip ? clip.ride(t) : 0; },
    get metrics() { return { state, t: state === "walk" ? 0 : clip && (state === "mount" || state === "dismount") ? t / clip.time : 1, side: sides.k, down }; },
    set lamp(a) { on = a; },
  };
}
