import { lurch } from "./accident.js";
// Getting into a car, driving it and getting out again.
//
// It is a high car: he opens the door by its handle, takes hold of the wheel,
// steps up on the running board, brings the other leg over the sill, sits down
// and pulls the door shut after him. The way out is the same backwards, and he
// swings the door shut from outside.
//
// Marks are [seconds, away from the middle of the car, up, forward] in metres,
// on the side of the door he uses. The "inner" limbs are those next to the car
// when he faces the way it does.
import * as T from "three";
import { track } from "./mount.js";
import { createFigure } from "./figure.js";
import { aside, wayRound } from "./way.js";
import { HELM } from "../player/precinct.js";
import { lay } from "../player/body/grip.js";
const V = T.Vector3,
  Q = T.Quaternion,
  up = new V(0, 1, 0),
  { smoothstep, clamp, damp, lerp } = T.MathUtils,
  rad = Math.PI / 180;
// How far a door goes, and where he stands to open it.
export const WIDE = 53 * rad;
const STAND = { u: 1.42, z: -0.55, turn: 58 };
const PEDAL = { inner: [0.305, 0.77, 0.39], outer: [0.505, 0.77, 0.39] },
  SEAT = [0.4, 1.06, -0.185],
  BOARD = [0.955, 0.53, 0];

export function gettingIn({ start, floor }) {
  const g = (u, z) => floor(u, z) + 0.1,
    { inner, outer } = start,
    first = [1.27, g(1.27, -0.12), -0.12];
  return {
    time: 3.55,
    free: 3.25,
    view: (t) => smoothstep(t, 1.7, 3.5),
    hips: track([
      [0, ...start.hips],
      [0.4, 1.38, 0.875 + floor(1.4, -0.5), -0.52],
      [0.66, 1.43, 0.862 + floor(1.4, -0.5), -0.63],
      [0.98, 1.46, 0.872 + floor(1.4, -0.5), -0.59],
      [1.18, 1.38, 0.882 + floor(1.4, -0.4), -0.41],
      [1.36, 1.25, 0.876 + floor(1.3, -0.2), -0.2],
      [1.6, 1.1, 0.94, -0.1],
      [1.86, 0.93, 1.11, -0.09],
      [2.08, 0.73, 1.165, -0.13],
      [2.3, 0.53, 1.115, -0.185],
      [2.48, 0.42, 1.045, -0.21],
      [2.66, 0.4, 1.06, -0.205],
      [3, ...SEAT],
    ]),
    inner: track([
      [1.02, ...inner.at],
      [1.16, (inner.at[0] + first[0]) / 2, first[1] + 0.09, (inner.at[2] + first[2]) / 2],
      [1.31, ...first],
      [1.62, ...first],
      [1.78, 1.15, 0.42, -0.1],
      [1.93, 0.95, 0.8, 0.05],
      [2.08, 0.68, 0.88, 0.23],
      [2.26, 0.43, 0.83, 0.41],
      [2.42, ...PEDAL.inner],
    ]),
    outer: track([
      [1.28, ...outer.at],
      [1.42, 1.2, 0.38, -0.24],
      [1.54, 1, 0.62, -0.05],
      [1.64, ...BOARD],
      [2.42, ...BOARD],
      [2.56, 0.94, 0.74, 0.09],
      [2.7, 0.8, 0.88, 0.24],
      [2.84, 0.61, 0.84, 0.4],
      [2.96, ...PEDAL.outer],
    ]),
    // Toes down, and the way they point.
    innerFoot: track([
      [0, 0, inner.face],
      [0.98, 0, inner.face],
      [1.1, 24, 50],
      [1.24, -12, 30],
      [1.33, 0, 26],
      [1.52, 2, 26],
      [1.68, 38, 24],
      [1.9, 42, 14],
      [2.1, 16, 2],
      [2.3, -8, -2],
      [2.46, -22, -2],
    ]),
    outerFoot: track([
      [0, 0, outer.face],
      [1.22, 4, outer.face],
      [1.36, 30, 28],
      [1.54, 0, 10],
      [1.66, -4, 6],
      [1.9, 4, 6],
      [2.36, 12, 0],
      [2.52, 34, -4],
      [2.7, 12, -4],
      [2.86, -12, -4],
      [3, -24, -4],
    ]),
    pelvis: track([
      [0, start.turn, 0, 0],
      [0.4, 60, 9, 0],
      [0.7, 56, 1, 0],
      [1, 46, 3, 0],
      [1.35, 42, 7, 0],
      [1.62, 34, 15, 3],
      [1.88, 22, 26, 6],
      [2.1, 6, 25, 4],
      [2.32, -10, 12, 2],
      [2.5, -14, -4, 3],
      [2.8, -9, -11, 2],
      [3.1, 0, -13, 0],
    ]),
    chest: track([
      [0, start.turn, 0, 0],
      [0.4, 56, 15, 2],
      [0.7, 62, 2, 0],
      [1, 52, 8, 0],
      [1.35, 38, 15, 0],
      [1.62, 27, 27, 2],
      [1.88, 13, 41, 6],
      [2.1, 0, 42, 9],
      [2.32, -18, 26, 21],
      [2.5, -30, 14, 25],
      [2.78, -30, 10, 23],
      [3, -17, 5, 11],
      [3.2, -2, -3, 0],
      [3.5, 0, -5, 0],
    ]),
    // Eyes on the handle, on the step, the seat, the door, then the road.
    look: track([
      [0, start.turn, 0, 0],
      [0.25, 70, 24, 0],
      [0.7, 44, 20, 0],
      [1.15, 46, 26, 0],
      [1.5, 40, 38, 0],
      [1.9, 24, 34, 0],
      [2.2, 2, 28, 0],
      [2.5, -34, 20, 0],
      [2.85, -42, 18, 0],
      [3.1, -14, 6, 0],
      [3.35, 0, 0, 0],
    ]),
    // Degrees the door stands open, as his arm wants it.
    door: track([
      [0.4, 0],
      [0.55, 6],
      [0.82, 31],
      [1.06, 50],
      [1.16, 53],
      [1.96, 53],
      [2.14, 41],
      [2.32, 26],
      [2.54, 15],
      [2.76, 11],
      [2.94, 7],
      [3.06, 3],
      [3.12, 0],
    ]),
    outerHand: [
      ["handle", (t) => smoothstep(t, 0.06, 0.36) * (1 - smoothstep(t, 0.78, 0.98))],
      ["pull", (t) => smoothstep(t, 1.28, 1.56) * (1 - smoothstep(t, 3.12, 3.26))],
      ["rim", (t) => smoothstep(t, 3.18, 3.48)],
    ],
    innerHand: [["rim", (t) => smoothstep(t, 1.4, 1.74)]],
    // He first takes the rim on the side nearest to him.
    slide: (t) => 1 - smoothstep(t, 2, 2.6),
  };
}

export function gettingOut({ floor }) {
  const g = (u, z) => floor(u, z) + 0.1,
    first = [1.26, g(1.26, -0.12), -0.12],
    out = [1.53, g(1.53, -0.34), -0.34],
    last = [1.42, g(1.42, -0.68), -0.68];
  return {
    time: 3,
    view: (t) => 1 - smoothstep(t, 0.15, 2.3),
    hips: track([
      [0, ...SEAT],
      [0.36, 0.42, 1.06, -0.2],
      [0.76, 0.5, 1.095, -0.185],
      [1, 0.65, 1.14, -0.15],
      [1.25, 0.86, 1.125, -0.1],
      [1.5, 1.08, 0.985, -0.08],
      [1.68, 1.23, 0.88 + floor(1.25, -0.12), -0.12],
      [1.95, 1.35, 0.868 + floor(1.35, -0.2), -0.27],
      [2.25, 1.45, 0.876 + floor(1.45, -0.5), -0.47],
      [2.6, 1.46, 0.885 + floor(1.45, -0.55), -0.55],
    ]),
    outer: track([
      [0.32, ...PEDAL.outer],
      [0.48, 0.63, 0.85, 0.38],
      [0.64, 0.87, 0.85, 0.21],
      [0.79, 0.97, 0.67, 0.07],
      [0.91, ...BOARD],
      [1.72, ...BOARD],
      [1.85, 1.24, 0.42, -0.1],
      [1.98, 1.47, out[1] + 0.09, -0.27],
      [2.07, ...out],
    ]),
    inner: track([
      [0.9, ...PEDAL.inner],
      [1.05, 0.43, 0.86, 0.39],
      [1.2, 0.67, 0.89, 0.23],
      [1.34, 0.93, 0.79, 0.05],
      [1.48, 1.14, 0.45, -0.07],
      [1.62, ...first],
      [2.08, ...first],
      [2.21, 1.35, first[1] + 0.075, -0.42],
      [2.36, ...last],
    ]),
    outerFoot: track([
      [0.26, -24, -4],
      [0.5, 6, -10],
      [0.72, 18, -8],
      [0.86, 10, 0],
      [0.95, -2, 4],
      [1.5, 6, 6],
      [1.74, 32, 8],
      [1.92, 6, 22],
      [2.1, 0, 34],
    ]),
    innerFoot: track([
      [0.84, -22, -2],
      [1.06, 10, -4],
      [1.3, 22, -2],
      [1.5, 26, 4],
      [1.58, 16, 8],
      [1.7, 0, 10],
      [1.98, 6, 10],
      [2.12, 28, 24],
      [2.3, 0, 52],
      [2.4, 0, 58],
    ]),
    pelvis: track([
      [0, 0, -13, 0],
      [0.35, -8, -5, 0],
      [0.75, -22, 9, 4],
      [1, -22, 21, 8],
      [1.25, -15, 22, 6],
      [1.5, -6, 14, 0],
      [1.7, 6, 8, -2],
      [1.95, 24, 5, 0],
      [2.25, 44, 5, 0],
      [2.6, 50, 2, 0],
      [3, 50, 0, 0],
    ]),
    chest: track([
      [0, 0, -5, 0],
      [0.3, -13, 5, 7],
      [0.6, -26, 14, 13],
      [0.9, -24, 34, 8],
      [1.15, -14, 41, 4],
      [1.45, -3, 27, 0],
      [1.7, 10, 15, 0],
      [1.95, 28, 12, 2],
      [2.25, 53, 13, 0],
      [2.5, 56, 6, 0],
      [3, 50, 0, 0],
    ]),
    look: track([
      [0, 0, 0, 0],
      [0.22, -36, 20, 0],
      [0.7, -38, 34, 0],
      [1.2, -16, 44, 0],
      [1.6, 8, 34, 0],
      [2, 14, 16, 0],
      [2.4, 60, 14, 0],
      [2.75, 56, 4, 0],
      [3, 50, 0, 0],
    ]),
    door: track([
      [0.28, 0],
      [0.42, 6],
      [0.66, 21],
      [0.9, 37],
      [1.16, 53],
      [2.1, 53],
      [2.3, 36],
      [2.5, 12],
      [2.6, 0],
    ]),
    outerHand: [
      ["rim", (t) => 1 - smoothstep(t, 0, 0.14)],
      // He pushes it open and lets it swing on.
      ["pull", (t) => smoothstep(t, 0.08, 0.28) * (1 - smoothstep(t, 0.66, 0.92))],
      ["edge", (t) => smoothstep(t, 1.8, 2.06) * (1 - smoothstep(t, 2.3, 2.62))],
    ],
    innerHand: [["rim", (t) => 1 - smoothstep(t, 1.36, 1.62)]],
    slide: (t) => smoothstep(t, 0.7, 1.25),
    end: { u: 1.46, z: -0.55, turn: 50 },
  };
}

// Over to the other seat, when there is a wall beside the wheel.
export function slidingOver() {
  const foot = (from, to, t0, t1) =>
    track([
      [t0, ...from],
      [(t0 + t1) / 2, (from[0] - to[0]) / 2, 0.83, 0.42],
      [t1, -to[0], to[1], to[2]],
    ]);
  return {
    time: 1.5,
    view: () => 1,
    hips: track([
      [0, ...SEAT],
      [0.3, 0.27, 1.12, -0.13],
      [0.62, 0.02, 1.085, -0.15],
      [0.95, -0.24, 1.12, -0.13],
      [1.3, -0.4, 1.05, -0.205],
      [1.5, -0.4, 1.055, -0.205],
    ]),
    inner: foot(PEDAL.inner, PEDAL.outer, 0.05, 0.55),
    outer: foot(PEDAL.outer, PEDAL.inner, 0.6, 1.12),
    innerFoot: track([[0, -22, -2], [0.3, 4, 8], [0.55, -24, 4]]),
    outerFoot: track([[0, -24, -4], [0.6, -20, -4], [0.86, 4, 8], [1.12, -22, 2]]),
    pelvis: track([[0, 0, -13, 0], [0.35, 10, 10, 4], [0.95, 8, 10, 4], [1.4, 0, -13, 0]]),
    chest: track([[0, 0, -5, 0], [0.35, 14, 24, 2], [0.95, 10, 24, 2], [1.4, 0, -5, 0]]),
    look: track([[0, 0, 0, 0], [0.3, 30, 26, 0], [0.9, 16, 24, 0], [1.4, 0, 0, 0]]),
    door: () => [0],
    outerHand: [["dash", (t) => smoothstep(t, 0.05, 0.3) * (1 - smoothstep(t, 0.62, 0.95))]],
    innerHand: [["dash", (t) => smoothstep(t, 0, 0.2) * (1 - smoothstep(t, 0.72, 1.05))]],
    slide: () => 0,
  };
}

// How much quicker than at leisure he gets in and out.
const QUICK = 1.8;
export function cabin(s, ph, man) {
  const figure = createFigure(man);
  const steer = -1; // The wheel is on the right.
  let car = null,
    state = "out",
    clip = null,
    t = 0,
    k = steer,
    going = 0,
    path = [],
    next = null,
    lag = 0;
  const eyes = new V();
  // The upper body gives way to what the car does.
  const sway = { roll: 0, pitch: 0, vr: 0, vp: 0, speed: 0, heave: 0, vh: 0 };
  const body = () => car.car.body,
    local = (x, y, z) => new V(x, y, z).applyQuaternion(body().rotation()).add(body().translation()),
    at = (u, y, z) => local(k * u, y, z),
    inside = (p) => p.clone().sub(body().translation()).applyQuaternion(new Q().copy(body().rotation()).invert());
  const yaw = () => {
    const f = new V(0, 0, 1).applyQuaternion(body().rotation());
    return Math.atan2(f.x, f.z);
  };
  const floor = (u, z) => {
    const p = at(u, 0, z),
      hit = ph.floor(p, 0.3, 0.7);
    return hit ? clamp(hit.y - p.y, -0.16, 0.16) : 0;
  };
  // Room for him to stand, and for the door to swing.
  const room = (a, side, wide) => {
    const p = (u, y, z) => new V(side * u, y, z).applyQuaternion(a.car.body.rotation()).add(a.car.body.translation());
    if (![[STAND.u, STAND.z], [1.28, -0.12]].every(([u, z]) => ph.foothold(p(u, 0.12, z), a.car.body))) return false;
    if (!wide) return true;
    const from = p(0.98, 1, -0.1),
      dir = p(2.05, 1, 0.1).sub(from),
      l = dir.length();
    return !ph.cast(from, dir.normalize(), l, a.car.body);
  };
  const side = (a) => [steer, -steer].find((n) => room(a, n, true)) ?? [steer, -steer].find((n) => room(a, n, false));
  const pane = () => car.doors.find((d) => d.side === k);

  const turnOf = (x, y, z) => new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, new V().crossVectors(z, x), z));
  // Points on the car a hand can take, with the way the hand lies on them.
  const holds = {
    rim(which, slide) {
      if (k !== steer) return holds.dash(which);
      const a = which === "inner" ? -k : k; // 1 for his left hand.
      const home = a > 0 ? 24 : 156,
        near = k < 0 ? 118 : 62;
      const turn = clamp(car.rim.rotation.y, -1.1, 1.1) / rad;
      const psi = (lerp(home, which === "inner" ? near : home, slide) - turn) * rad;
      const helm = car.rim.parent,
        dir = (x, y, z) => new V(x, y, z).transformDirection(helm.matrixWorld);
      const radial = dir(Math.cos(psi), 0, Math.sin(psi)),
        n = dir(0, 1, 0),
        along = dir(-Math.sin(psi), 0, Math.cos(psi)).multiplyScalar(a > 0 ? 1 : -1);
      const lies = lay(a > 0 ? "Left" : "Right", along, radial.clone().multiplyScalar(-0.94).addScaledVector(n, -0.34), { tilt: 0.28, toward: n.clone().negate() });
      return {
        point: helm.localToWorld(new V(Math.cos(psi) * HELM, 0, Math.sin(psi) * HELM)),
        ...lies,
        solid: { is: "ring", R: HELM, r: 0.0125, turn: turnOf(radial, along, n) },
      };
    },
    dash(which) {
      const dir = (x, y, z) => new V(x, y, z).applyQuaternion(body().rotation());
      return { point: at(which === "inner" ? 0.2 : 0.5, 1.266, 0.47), fingers: dir(0, 0.05, 1), palm: dir(0, -1, 0.05), solid: { is: "flat", turn: new Q().copy(body().rotation()), thumb: "side" } };
    },
    // On the door: a bar with its thickness, which way it runs, where the palm is.
    door(which, x, y, z, bar, palm, toward, solid, tilt = 0) {
      const { door } = pane();
      const dir = (v) => new V(k * v[0], v[1], v[2]).transformDirection(door.matrixWorld);
      const lies = lay((which === "outer" ? k : -k) > 0 ? "Left" : "Right", dir(bar), dir(palm), { tilt, toward: dir(toward) });
      return { point: door.localToWorld(new V(k * x, y, z)), ...lies, solid: { ...solid, axis: lies.axis, ...(solid.gap && { wall: dir([-1, 0, 0]) }) } };
    },
    // `gap`: how far the skin of the door is behind the middle of the bar.
    handle: (which) => holds.door(which, 0.035, 1.161, -1.181, [0, 0, 1], [-0.87, -0.5, 0], [-0.5, 0.87, 0], { is: "rod", r: 0.0175, gap: 0.032, thumb: "under" }, 0.2),
    pull: (which) => holds.door(which, -0.102, 1.08, -0.74, [0, 0, 1], [0.5, -1, 0], [1, 0, 0], { is: "rod", r: 0.011 }, 0.25),
    // The back edge of the door, from outside or in.
    edge: (which) => holds.door(which, 0.0, 1.17, -1.34, [0, 1, 0], [-0.2, 0, 1], [1, 0, 0], { is: "rod", r: 0.02 }, 0.2),
  };
  const held = (list, which) => {
    let best = null;
    for (const [name, weight] of list) {
      const w = weight(t);
      if (w > 0 && (!best || w > best.w)) best = { name, w };
    }
    return best ? { grip: holds[best.name](which, clip.slide(t)), w: best.w } : { w: 0 };
  };
  const doorAt = (angle) => {
    const d = pane();
    d.door.rotation.y = -k * angle;
    d.door.updateMatrixWorld(true);
    d.open = angle / WIDE;
  };

  function board(a) {
    car = a;
    const start = figure.stance(s, inside, yaw(), k);
    clip = gettingIn({ start, floor });
    clip.from = (pane().open || 0) * WIDE;
    // The door stands open already: he goes straight past the handle.
    t = clip.begin = clip.from > 0.6 * WIDE ? 1.02 : 0;
    if (t) {
      const turn = [start.turn, 0, 0];
      for (const [name, was] of Object.entries({ hips: start.hips, pelvis: turn, chest: turn, look: turn })) {
        const f = clip[name];
        clip[name] = (x) => f(x).map((v, i) => lerp(was[i], v, smoothstep(x, clip.begin, clip.begin + 0.32)));
      }
      clip.outerHand.shift();
    }
    state = "in";
    s.riding = true;
    s.ground = true;
    s.speed = 0;
    ph.onBoard(a.car.body, 0);
    sway.speed = 0;
  }
  let bail = null;
  function leave() {
    if (state !== "in-seat") return false;
    const to = side(car);
    if (to === undefined) {
      // Neither door has room to open: out as best he can.
      bail = aside(ph, body(), { x: k * SEAT[0], z: SEAT[2] }, k);
      if (!bail) return false;
      state = "leaving";
      clip = gettingOut({ floor });
      t = clip.time;
      return true;
    }
    next = to;
    t = 0;
    if (to !== k) {
      state = "over";
      clip = slidingOver();
    } else {
      state = "leaving";
      clip = gettingOut({ floor });
      clip.from = pane().open * WIDE || 0;
    }
    return true;
  }

  return {
    get state() {
      return state;
    },
    get car() {
      return car;
    },
    get driving() {
      return state !== "out" && state !== "going";
    },
    // Hands on the wheel and the door shut.
    get ready() {
      return state === "in-seat" || (state === "in" && k === steer && t > clip.free);
    },
    get view() {
      return state === "in-seat" ? 1 : this.driving ? clip.view(t) : 0;
    },
    eyes,
    get metrics() {
      return { state, t, side: k, lag, ...sway };
    },
    controls: (d) => car === d.car && d.side === k && (state === "in" || state === "leaving"),
    // Walk to the door he can use, and in.
    enter(a) {
      if (state === "going") {
        state = "out";
        car = null;
        return true;
      }
      const to = side(a);
      if (to === undefined) return false;
      k = to;
      car = a;
      state = "going";
      going = 12;
      const doors = a.doors.filter((d) => d.open > 0.4).map((d) => (d.side > 0 ? [0.9, 1.9, 0.1, 0.9] : [-1.9, -0.9, 0.1, 0.9]));
      path = wayRound(
        ph,
        a.g,
        a.car.body,
        s.p,
        at(STAND.u, 0, STAND.z),
        [[-0.96, 0.96, -3.08, 2.6], ...doors],
        [1, -1].flatMap((n) => [[n * 1.42, -0.5], [n * 1.42, 3.05], [n * 1.42, -3.5], [n * 2.32, 1.3], [n * 2.32, -0.1]]),
      );
      return true;
    },
    leave,
    restore: figure.restore,
    // Before anything else has moved him: on foot to the door.
    walk(dt, input) {
      if (state !== "going") return;
      going -= dt;
      if (going <= 0 || s.jumpStage || s.fall || s.action || s.swim || s.pushing || s.riding || s.boating || Math.hypot(input.x, input.y) > 0.2 || Math.abs(car.car.speed) > 0.35) {
        state = "out";
        car = null;
        return;
      }
      const last = !path.length,
        d = (path[0]?.clone() || at(STAND.u, 0, STAND.z)).sub(s.p).setY(0),
        l = d.length();
      if (!last && l < 0.32) path.shift();
      const face = yaw() - k * STAND.turn * rad,
        off = Math.atan2(Math.sin(face - s.angle), Math.cos(face - s.angle));
      if (last && l < 0.17 && Math.abs(off) < 0.5 && s.speed < 0.44) return board(car);
      s.walkTo = {
        go: d.multiplyScalar((last ? clamp(l * 3.2, l > 0.05 ? 0.3 : 0, 2.6) : 2.6) / Math.max(0.01, l)),
        face: last && l < 0.6 ? face : null,
      };
    },
    tick(dt) {
      if (!this.driving) return false;
      t += dt * QUICK;
      if (state === "in" && t >= clip.time) {
        if (k !== steer) {
          state = "over";
          next = null;
          clip = slidingOver();
        } else state = "in-seat";
        t = 0;
      } else if (state === "over" && t >= clip.time) {
        k = -k;
        t = 0;
        if (next === k) {
          state = "leaving";
          clip = gettingOut({ floor });
          clip.from = pane().open * WIDE || 0;
        } else state = "in-seat";
      } else if (state === "leaving" && t >= clip.time) {
        const { u, z, turn } = clip.end,
          spot = at(u, 0.12, z);
        s.p.copy(bail || ph.foothold(spot, body()) || spot);
        bail = null;
        s.angle = yaw() - k * turn * rad;
        s.riding = false;
        s.ground = true;
        s.speed = 0;
        s.poles = null;
        ph.offBoard();
        ph.place();
        doorAt(0);
        state = "out";
        const was = car;
        car = s.carrier = null;
        return was;
      }
      const moving = state !== "in-seat",
        view = this.view;
      const [u, , z] = moving ? clip.hips(t) : SEAT;
      const foot = at(u, 0, z);
      foot.y += moving ? floor(Math.max(u, 1.1), z) * (1 - view) : 0;
      s.p.copy(foot).lerp(new V().copy(body().translation()), view);
      s.angle = yaw() - (moving ? k * clip.pelvis(t)[0] * rad : 0);
      s.ground = true;
      s.speed = 0;
      s.verticalSpeed = 0;
      // Springs of the trunk against the car's own accelerations.
      const v = car.car.speed,
        w = body().angvel().y,
        push = clamp((v - sway.speed) / dt, -9, 9),
        side = clamp(v * w, -8, 8);
      sway.speed = v;
      const spring = (x, vx, goal, stiff) => {
        const a = (goal - x) * stiff * stiff - 1.25 * stiff * vx;
        return [x + (vx + a * dt) * dt, vx + a * dt];
      };
      [sway.roll, sway.vr] = spring(sway.roll, sway.vr, side * 1.5, 9);
      [sway.pitch, sway.vp] = spring(sway.pitch, sway.vp, -push * 1.5, 10);
      [sway.heave, sway.vh] = spring(sway.heave, sway.vh, clamp(-body().linvel().y * 0.02, -0.03, 0.02), 16);
      return true;
    },
    // After the car is where it is this frame.
    paint(dt, input) {
      if (!this.driving) return;
      const moving = state !== "in-seat";
      const wheel = car.car.steer * 3.4;
      car.rim.rotation.y = damp(car.rim.rotation.y, wheel, 14, dt);
      const frame = new Q().copy(body().rotation()),
        view = this.view;
      const seated = state === "in" ? smoothstep(t, clip.free - 0.6, clip.free) : state === "leaving" ? 1 - smoothstep(t, 0, 0.3) : 1;
      if (moving) {
        const angle = clip.door(t)[0] * rad;
        if (state !== "over") doorAt(t < (state === "in" ? 1.5 : 2.1) ? Math.max(angle, clip.from) : angle);
      }
      const lead = car.car.steer * 34 * seated;
      const breath = Math.sin(s.t * 1.55);
      const roll = -k * sway.roll * seated,
        pitch = sway.pitch * seated;
      const P = moving ? clip.pelvis(t) : [0, -13 + 24 * lurch(s), 0],
        C = moving ? clip.chest(t) : [0, -5, 0],
        L = moving ? clip.look(t) : [0, 0, 0];
      const H = moving ? clip.hips(t) : SEAT;
      const gas = input.y > 0.05 ? input.y : 0,
        brake = car.car.braking ?? (!gas && Math.abs(car.car.speed) > 0.2 ? 1 : 0);
      this.gas = damp(this.gas || 0, gas, 9, dt);
      this.brake = damp(this.brake || 0, brake, 10, dt);
      const pedal = (which) => {
        const foot = [...PEDAL[which]];
        // The right foot does both: on the gas, or over on the brake.
        const right = (which === "outer") === k < 0;
        if (right) foot[0] += (k < 0 ? -0.075 : 0.075) * this.brake;
        return { at: foot, pitch: (right ? -20 + 11 * this.gas + 9 * this.brake : -22), face: which === "outer" ? -4 : -2 };
      };
      const foot = (which) => {
        if (!moving) return pedal(which);
        const [pitch, face] = clip[which + "Foot"](t);
        return { at: clip[which](t), pitch, face };
      };
      const home = (which) => ({ grip: holds.rim(which, 0), w: 1 });
      const report = figure.pose(s, {
        k,
        frame,
        at,
        body: new Q().setFromAxisAngle(up, s.angle).slerp(frame, view),
        hips: [H[0], H[1] + sway.heave * seated, H[2]],
        pelvis: P,
        chest: [C[0], C[1] + pitch + 0.5 * breath + 58 * lurch(s), C[2] - roll],
        look: [L[0] - k * lead, L[1] - pitch * 0.4 + 16 * lurch(s), L[2] - roll * 0.35],
        feet: { inner: foot("inner"), outer: foot("outer") },
        hands: moving
          ? { inner: held(clip.innerHand, "inner"), outer: held(clip.outerHand, "outer") }
          : { inner: home("inner"), outer: home("outer") },
      });
      lag = report.foot;
      man.bones.Head.getWorldPosition(eyes).add(new V(0, 0.072, 0.16).applyQuaternion(frame));
      s.carrier = { p: new V().copy(body().translation()), q: frame };
    },
  };
}
