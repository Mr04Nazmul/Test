// Getting on and off a pedal vehicle, from either side.
//
// The saddle stands higher than his legs are long, so he does what everybody
// does on a roadster: a step in, one foot on the near pedal, weight up onto it,
// and the other leg round behind and over the saddle.
//
// Marks are [seconds, away from the vehicle, up, forward], in metres, seen from
// the side he is on. "Near" and "far" are the hand grips and pedals; the "in"
// foot is the one next to the vehicle, which swings over, "out" the other one.
import * as T from "three";
const V = T.Vector3,
  Q = T.Quaternion,
  E = T.Euler,
  rad = Math.PI / 180;

// A curve through the marks that never swings beyond them, so a foot set down
// stays where it is and nothing stops dead at a mark in passing.
export function track(marks) {
  const n = marks.length,
    size = marks[0].length - 1,
    slopes = marks.map(() => new Array(size).fill(0));
  for (let c = 0; c < size; c++)
    for (let i = 1; i < n - 1; i++) {
      const h0 = marks[i][0] - marks[i - 1][0],
        h1 = marks[i + 1][0] - marks[i][0];
      const a = (marks[i][c + 1] - marks[i - 1][c + 1]) / h0,
        b = (marks[i + 1][c + 1] - marks[i][c + 1]) / h1;
      if (a * b > 0)
        slopes[i][c] = (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
    }
  return (t) => {
    if (t <= marks[0][0]) return marks[0].slice(1);
    if (t >= marks[n - 1][0]) return marks[n - 1].slice(1);
    let i = 1;
    while (marks[i][0] < t) i++;
    const a = marks[i - 1],
      b = marks[i],
      h = b[0] - a[0],
      x = (t - a[0]) / h,
      y = 1 - x;
    return slopes[i].map(
      (m, c) =>
        a[c + 1] * (1 + 2 * x) * y * y +
        b[c + 1] * (3 - 2 * x) * x * x +
        h * (slopes[i - 1][c] * x * y * y - m * x * x * y),
    );
  };
}

// `wide`: a cabin or a load bed begins right behind the saddle, so the leg is
// lifted beside it first and goes over closer to the body.
// `start`: where hips and feet are, `floor(u,z)`: height of the ground there.
export function gettingOn({ wide, start, floor }) {
  const g = (u, z) => floor(u, z) + 0.1;
  const step = [0.4, g(0.4, -0.25), -0.25],
    [hx, , hz] = start.hips,
    turn = start.turn;
  return {
    time: 1.62,
    // Hips: onto the inner foot, a small dip, up over the pedal, onto the saddle.
    hips: track([
      [0, hx, start.hips[1], hz],
      [0.3, 0.47, 0.872 + floor(0.45, -0.15), -0.12],
      [0.54, 0.41, 0.855 + floor(0.4, -0.2), -0.155],
      [0.78, 0.27, 0.965, -0.14],
      [0.98, 0.18, 1.04, -0.14],
      [1.15, 0.075, 1.055, -0.15],
      [1.36, 0, 0.99, -0.168],
      [1.47, 0, 0.972, -0.17],
      [1.62, 0, 0.99, -0.168],
    ]),
    inner: track([
      [0, ...start.inner],
      [0.05, ...start.inner],
      [0.17, (start.inner[0] + step[0]) / 2, Math.max(start.inner[1], step[1]) + 0.075, (start.inner[2] + step[2]) / 2],
      [0.31, ...step],
      [0.55, ...step],
      [0.68, 0.4, step[1] + 0.075, -0.255],
      ...(wide
        ? [
            [0.81, 0.45, 0.47, -0.27],
            [0.95, 0.41, 0.9, -0.41],
            [1.07, 0.1, 1.15, -0.53],
            [1.18, -0.2, 1.05, -0.44],
          ]
        : [
            [0.81, 0.42, 0.42, -0.44],
            [0.95, 0.33, 0.88, -0.65],
            [1.07, 0.06, 1.12, -0.67],
            [1.18, -0.21, 1.02, -0.5],
          ]),
      [1.3, -0.27, 0.78, -0.23],
      [1.45, -0.16, 0.6, -0.11],
    ]),
    innerRide: (t) => T.MathUtils.smoothstep(t, 1.24, 1.47),
    outer: track([
      [0, ...start.outer],
      [0.27, ...start.outer],
      [0.42, 0.5, 0.33 + floor(0.5, 0), 0.02],
      [0.56, 0.2, 0.36, -0.06],
    ]),
    outerRide: (t) => T.MathUtils.smoothstep(t, 0.44, 0.6),
    crank: (t) => T.MathUtils.smoothstep(t, 0.4, 0.86),
    // Degrees. Turned towards the vehicle, bent forward, inner hip raised.
    pelvis: track([
      [0, turn, start.bend ?? 0, 0],
      [0.32, 33, 8, -3],
      [0.56, 31, 17, -4],
      [0.8, 32, 27, 9],
      [1.0, 27, 32, 25],
      [1.15, 13, 27, 17],
      [1.36, 0, 9, 0],
      [1.62, 0, 4, 0],
    ]),
    chest: track([
      [0, turn, start.bend ?? 0, 0],
      [0.32, 27, 17, -7],
      [0.56, 22, 27, -9],
      [0.8, 15, 35, -7],
      [1.0, 7, 39, -2],
      [1.15, 1, 37, 1],
      [1.38, 0, 29, 0],
      [1.62, 0, 27, 0],
    ]),
    // Eyes on the near grip, on the pedal, then on the road.
    look: track([
      [0, turn, 0],
      [0.22, 34, 30],
      [0.52, 22, 40],
      [0.86, 8, 27],
      [1.2, 0, 13],
      [1.5, 0, 3],
    ]),
    outerHand: (t) => T.MathUtils.smoothstep(t, 0.06, 0.4),
    innerHand: (t) => T.MathUtils.smoothstep(t, 0.27, 0.66),
    // Toes down, toes out.
    innerFoot: track([
      [0, 0, start.innerOut ?? 6],
      [0.08, 14, 4],
      [0.24, -12, 4],
      [0.33, 0, 6],
      [0.54, 3, 6],
      [0.68, 38, 8],
      [0.82, 62, 14],
      [0.98, wide ? 48 : 66, 38],
      [1.1, wide ? 40 : 58, 44],
      [1.24, 34, 24],
      [1.45, 4, 5],
    ]),
    outerFoot: track([
      [0, 0, start.outerOut ?? 6],
      [0.29, 16, 6],
      [0.44, 4, 2],
      [0.58, -6, 0],
      [0.82, 6, 0],
      [1.0, 30, 0],
      [1.15, 30, 0],
      [1.4, 4, 4],
    ]),
    // Which way the inner knee points: [towards the far side, up, forward].
    knee: track([
      [0, 0.1, 0.2, 1],
      [0.62, 0, 0.1, 1],
      [0.8, 0.25, 0, 1],
      [0.9, 0.7, -0.3, 0.55],
      [0.98, 0.95, -0.22, 0.1],
      [1.08, 1, 0.05, 0.05],
      [1.18, 1, 0.35, 0.45],
      [1.3, 0.6, 0.45, 1],
      [1.45, 0.31, 0.25, 1],
    ]),
    // The cycle comes towards him as he takes hold, and goes under him as he
    // stands up on its pedal.
    tilt: track([
      [0.1, 0],
      [0.45, 4.5],
      [0.6, 3.5],
      [0.88, -4],
      [1.15, -1.5],
      [1.4, 0],
    ]),
    ride: (t) => T.MathUtils.smoothstep(t, 1.22, 1.56),
  };
}

export function gettingOff({ wide, floor }) {
  const g = (u, z) => floor(u, z) + 0.1,
    land = [0.43, g(0.43, -0.23), -0.23],
    last = [0.67, g(0.67, -0.03), -0.03];
  return {
    time: 1.5,
    hips: track([
      [0, 0, 0.99, -0.168],
      [0.14, 0.0, 0.982, -0.155],
      [0.42, 0.08, 1.055, -0.145],
      [0.58, 0.17, 1.04, -0.14],
      [0.78, 0.33, 0.94, -0.15],
      [0.94, 0.42, 0.862 + floor(0.42, -0.2), -0.16],
      [1.14, 0.47, 0.868 + floor(0.47, -0.15), -0.15],
      [1.5, 0.555, 0.885 + floor(0.55, -0.1), -0.12],
    ]),
    inner: track([
      [0.1, -0.16, 0.6, -0.11],
      [0.26, -0.27, 0.8, -0.22],
      ...(wide
        ? [
            [0.4, -0.21, 1.05, -0.44],
            [0.52, 0.08, 1.15, -0.53],
            [0.66, 0.41, 0.9, -0.41],
            [0.78, 0.46, 0.46, -0.28],
          ]
        : [
            [0.4, -0.21, 1.02, -0.5],
            [0.52, 0.06, 1.12, -0.67],
            [0.66, 0.35, 0.86, -0.63],
            [0.78, 0.44, 0.42, -0.4],
          ]),
      [0.92, land[0], land[1] + 0.03, land[2] - 0.02],
      [0.98, ...land],
    ]),
    innerRide: (t) => 1 - T.MathUtils.smoothstep(t, 0.08, 0.28),
    outer: track([
      [1.02, 0.2, 0.34, -0.09],
      [1.16, 0.45, 0.3 + floor(0.5, -0.05), -0.05],
      [1.34, ...last],
    ]),
    outerRide: (t) => 1 - T.MathUtils.smoothstep(t, 1.0, 1.12),
    crank: (t) => T.MathUtils.smoothstep(t, 0, 0.36),
    pelvis: track([
      [0, 0, 4, 0],
      [0.2, 2, 14, 2],
      [0.42, 14, 28, 16],
      [0.56, 26, 32, 24],
      [0.76, 32, 24, 8],
      [0.96, 30, 14, -3],
      [1.2, 22, 7, -2],
      [1.5, 14, 0, 0],
    ]),
    chest: track([
      [0, 0, 27, 0],
      [0.2, 1, 32, 0],
      [0.42, 4, 38, 0],
      [0.56, 9, 38, -2],
      [0.76, 17, 32, -5],
      [0.96, 22, 22, -5],
      [1.2, 19, 10, -2],
      [1.5, 14, 1, 0],
    ]),
    look: track([
      [0, 0, 3],
      [0.3, 14, 22],
      [0.7, 32, 36],
      [1.0, 28, 26],
      [1.5, 12, 2],
    ]),
    outerHand: (t) => 1 - T.MathUtils.smoothstep(t, 1.02, 1.46),
    innerHand: (t) => 1 - T.MathUtils.smoothstep(t, 0.58, 0.98),
    innerFoot: track([
      [0, 4, 5],
      [0.28, 30, 20],
      [0.44, wide ? 38 : 56, 42],
      [0.62, wide ? 46 : 62, 36],
      [0.8, 30, 14],
      [0.92, 16, 8],
      [1.02, 0, 7],
    ]),
    outerFoot: track([
      [0, 4, 4],
      [0.2, 6, 2],
      [0.42, 30, 0],
      [0.58, 28, 0],
      [0.9, 2, 2],
      [0.98, 4, 2],
      [1.14, 22, 5],
      [1.3, -8, 8],
      [1.4, 0, 8],
    ]),
    knee: track([
      [0, 0.31, 0.25, 1],
      [0.24, 0.65, 0.45, 1],
      [0.38, 1, 0.35, 0.45],
      [0.5, 1, 0.05, 0.05],
      [0.6, 0.95, -0.22, 0.1],
      [0.7, 0.7, -0.3, 0.55],
      [0.8, 0.25, 0, 1],
      [0.94, 0, 0.1, 1],
    ]),
    tilt: track([
      [0, 0],
      [0.4, -3.5],
      [0.7, 1.5],
      [0.95, 4.5],
      [1.35, 0],
    ]),
    ride: (t) => 1 - T.MathUtils.smoothstep(t, 0.02, 0.26),
  };
}

// Turn (towards the vehicle), bend and side bend as one rotation. `k` is the
// side he is on: 1 for the vehicle's left.
export const posture = (k, [turn, bend, hitch]) =>
  new Q().setFromEuler(new E(bend * rad, -k * turn * rad, -k * hitch * rad, "YXZ"));

// Neutral directions of the joints, taken from how the figure was built.
export function neutral(root, bones) {
  let skeleton;
  root.traverse((o) => {
    if (!skeleton && o.isSkinnedMesh && o.skeleton.bones.includes(bones.Pelvis))
      skeleton = o.skeleton;
  });
  const p = new V(),
    s = new V();
  return (name) => {
    const q = new Q();
    skeleton.boneInverses[skeleton.bones.indexOf(bones[name])].clone().invert().decompose(p, q, s);
    return q;
  };
}
