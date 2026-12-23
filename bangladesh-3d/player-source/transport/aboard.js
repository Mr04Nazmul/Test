// Into the boat from a landing or out of the water, and back.
//
// Marks are [seconds, away from the keel, up, forward] in metres in the frame of
// the boat, on the side he comes from. The boards lie at .2, the gunwale at .55
// and the thwart he rows from at z = -1.94, right behind the open part.
import * as T from "three";
import { track } from "./mount.js";
const { smoothstep } = T.MathUtils;
const BOARDS = 0.2,
  ANKLE = BOARDS + 0.105,
  SEAT = [0, 0.67, -1.94];
export const RIM = { u: 0.89, y: 0.56 };
const REST = { inner: [-0.185, 0.305, -1.35], outer: [0.185, 0.305, -1.35] };
const later = (d, marks) => marks.map(([t, ...v]) => [t + d, ...v]);

// Turning to the bow, sitting down and taking up the oars: the same for both.
const settle = (d) => ({
  hips: later(d, [
    [0, 0.12, BOARDS + 0.835, -1.5],
    [0.2, 0.02, BOARDS + 0.835, -1.54],
    [0.52, 0, 0.8, -1.74],
    [0.8, 0, 0.675, -1.91],
    [0.96, 0, 0.66, -1.94],
    [1.2, ...SEAT],
  ]),
  outer: later(d, [
    [0.24, 0.42, ANKLE, -1.42],
    [0.36, 0.3, ANKLE + 0.055, -1.38],
    [0.48, ...REST.outer],
  ]),
  inner: later(d, [
    [0, -0.03, ANKLE, -1.47],
    [0.48, -0.03, ANKLE, -1.47],
    [0.58, -0.11, ANKLE + 0.05, -1.41],
    [0.7, ...REST.inner],
  ]),
  outerFoot: later(d, [[0.2, 0, 40], [0.34, 14, 14], [0.5, 0, -4]]),
  innerFoot: later(d, [[0, 0, 36], [0.44, 0, 30], [0.56, 14, 8], [0.7, 0, -4]]),
  pelvis: later(d, [[0.02, 50, 8, 0], [0.2, 22, 6, 0], [0.4, 4, 14, 0], [0.58, 0, 27, 0], [0.84, 0, 14, 0], [1.1, 0, 6, 0]]),
  chest: later(d, [[0.02, 42, 16, 0], [0.2, 16, 15, 0], [0.4, 0, 27, 0], [0.58, 0, 44, 0], [0.84, 0, 34, 0], [1.1, 0, 20, 0]]),
  look: later(d, [[0, 34, 40, 0], [0.24, 6, 36, 0], [0.6, 0, 30, 0], [0.95, 0, 34, 0], [1.4, 0, 6, 0]]),
  bench: (t) => smoothstep(t, d + 0.4, d + 0.68) * (1 - smoothstep(t, d + 0.88, d + 1.04)),
  oar: (t) => smoothstep(t, d + 0.92, d + 1.16),
  lift: (t) => smoothstep(t, d + 1.14, d + 1.78),
  // From here on he sits as he rows.
  blend: (t) => 1 - smoothstep(t, d + 1.3, d + 1.8),
  time: d + 1.82,
});

export function fromLand({ start, stand: [us, ys, zs] }) {
  const d = 1.36,
    rest = settle(d),
    { inner, outer } = start,
    high = Math.max(0.79, ys + 0.24),
    mid = (us + 0.42) / 2;
  return {
    time: rest.time,
    // How much of his weight the boat carries.
    load: (t) => smoothstep(t, 0.7, 0.98),
    hips: track([
      [0, ...start.hips],
      [0.28, us + 0.02, ys + 0.858, zs],
      [0.46, us - 0.14, ys + 0.835, zs - 0.06],
      [0.64, mid + 0.1, (ys + BOARDS) / 2 + 0.89, (zs - 1.5) / 2 - 0.06],
      [0.8, 0.66, BOARDS + 0.86, -1.47],
      [0.94, 0.5, BOARDS + 0.77, -1.5],
      [1.16, 0.3, BOARDS + 0.8, -1.5],
      ...rest.hips,
    ]),
    outer: track([
      [0.2, ...outer.at],
      [0.36, us - 0.2, ys + 0.27, zs],
      [0.53, 1, high, -1.36],
      [0.67, 0.62, 0.62, -1.42],
      [0.79, 0.42, ANKLE, -1.42],
      ...rest.outer,
    ]),
    inner: track([
      [0.62, ...inner.at],
      [0.78, us - 0.22, ys + 0.3, (zs - 1.5) / 2 - 0.1],
      [0.95, 0.98, high + 0.02, -1.54],
      [1.12, 0.52, 0.66, -1.56],
      [1.26, 0.12, 0.4, -1.5],
      ...rest.inner,
    ]),
    outerFoot: track([[0, 0, outer.face], [0.16, 2, outer.face], [0.32, 26, 78], [0.6, 6, 74], [0.74, 12, 70], [0.86, 0, 66], ...rest.outerFoot]),
    innerFoot: track([[0, 0, inner.face], [0.44, 2, inner.face], [0.64, 40, 84], [0.92, 24, 78], [1.2, 8, 52], ...rest.innerFoot]),
    pelvis: track([[0, start.turn, 0, 0], [0.28, 84, 3, 0], [0.55, 84, 9, 4], [0.86, 80, 14, 0], [1.14, 68, 12, 0], ...rest.pelvis]),
    chest: track([[0, start.turn, 0, 0], [0.28, 84, 10, 0], [0.55, 80, 17, 2], [0.9, 72, 29, 0], [1.14, 60, 23, 0], ...rest.chest]),
    look: track([[0, start.turn, 0, 0], [0.2, 86, 34, 0], [0.8, 72, 44, 0], ...rest.look]),
    // Arms out for balance: [away from the body, up, forward].
    arms: track([[0.15, 0, 0, 0], [0.55, 0.2, 0.18, 0.06], [0.9, 0.27, 0.22, 0.12], [1.3, 0.14, 0.12, 0.08], [1.7, 0, 0, 0]]),
    rim: { inner: () => 0, outer: () => 0 },
    ...pick(rest),
  };
}

// He is standing in the boat already: feet to their places, and he sits down.
export function fromInside({ start }) {
  const d = 0.3,
    rest = settle(d),
    { inner, outer } = start;
  const step = (t, from, to) => [
    [t, ...from],
    [t + 0.13, (from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 0.06, (from[2] + to[2]) / 2],
    [t + 0.27, ...to],
  ];
  return {
    time: rest.time,
    load: () => 1,
    hips: track([[0, ...start.hips], [0.26, 0.01, BOARDS + 0.85, -1.47], ...rest.hips.slice(1)]),
    outer: track(step(0.04, outer.at, REST.outer)),
    inner: track(step(0.36, inner.at, REST.inner)),
    outerFoot: track([[0.04, 0, outer.face], [0.17, 14, outer.face / 2], [0.31, 0, -4]]),
    innerFoot: track([[0.36, 0, inner.face], [0.49, 14, inner.face / 2], [0.63, 0, -4]]),
    pelvis: track([[0, start.turn, 0, 0], [0.45, 0, 6, 0], ...rest.pelvis.slice(2)]),
    chest: track([[0, start.turn, 0, 0], [0.45, 0, 12, 0], ...rest.chest.slice(2)]),
    look: track([[0, start.turn, 0, 0], [0.34, 0, 34, 0], ...rest.look.slice(2)]),
    arms: track([[0, 0, 0, 0], [0.4, 0.12, 0.1, 0.06], [0.85, 0, 0, 0]]),
    rim: { inner: () => 0, outer: () => 0 },
    ...pick(rest),
  };
}

export function fromWater({ start }) {
  const d = 2.42,
    rest = settle(d),
    { inner, outer } = start;
  return {
    time: rest.time,
    load: (t) => 0.75 * smoothstep(t, 0.45, 1.05) + 0.25 * smoothstep(t, 1.3, 1.7),
    hips: track([
      [0, ...start.hips],
      [0.4, 1.4, -0.14, -1.5],
      [0.64, 1.34, -0.27, -1.5],
      [0.94, 1.17, 0.2, -1.5],
      [1.18, 1.05, 0.58, -1.5],
      [1.44, 0.92, 0.79, -1.5],
      [1.7, 0.68, 0.86, -1.5],
      [1.9, 0.42, 0.94, -1.5],
      [2.04, 0.32, 1.0, -1.5],
      [2.2, 0.26, 1.02, -1.5],
      ...rest.hips,
    ]),
    // The leg on the open side goes over first, wide of him; by the shelter there
    // is no room to swing one.
    outer: track([
      [0, ...outer.at],
      [0.36, 1.62, -0.8, -1.36],
      [0.66, 1.5, -1.0, -1.36],
      [0.92, 1.56, -0.55, -1.36],
      [1.3, 1.6, -0.02, -1.36],
      [1.62, 1.5, 0.3, -1.36],
      [1.86, 1.22, 0.62, -1.32],
      [2.02, 0.92, 0.8, -1.3],
      [2.18, 0.62, 0.66, -1.36],
      [2.3, 0.42, ANKLE, -1.42],
      ...rest.outer,
    ]),
    inner: track([
      [0, ...inner.at],
      [0.36, 1.7, -0.72, -1.64],
      [0.62, 1.52, -1.02, -1.64],
      [0.94, 1.62, -0.5, -1.64],
      [1.14, 1.52, 0.02, -1.74],
      [1.32, 1.32, 0.5, -1.98],
      [1.5, 0.92, 0.8, -2.06],
      [1.68, 0.42, 0.74, -1.86],
      [1.84, 0.04, 0.4, -1.56],
      [1.94, -0.03, ANKLE, -1.47],
      ...rest.inner,
    ]),
    outerFoot: track([[0, 60, outer.face], [0.4, 55, 88], [1.6, 66, 88], [2.02, 48, 80], [2.2, 12, 62], [2.34, 0, 50], ...rest.outerFoot]),
    innerFoot: track([[0, 60, inner.face], [0.4, 55, 88], [1.1, 62, 88], [1.5, 42, 92], [1.72, 20, 70], [1.94, 0, 40], ...rest.innerFoot]),
    pelvis: track([[0, start.turn, 55, 0], [0.4, 88, 28, 0], [0.64, 88, 12, 0], [0.94, 88, 30, 0], [1.18, 88, 54, 0], [1.44, 84, 62, 6], [1.7, 78, 50, 6], [2, 70, 28, 0], [2.24, 60, 14, 0], ...rest.pelvis]),
    chest: track([[0, start.turn, 55, 0], [0.4, 88, 24, 0], [0.64, 88, 16, 0], [0.94, 88, 42, 0], [1.18, 86, 66, 0], [1.44, 82, 70, 0], [1.7, 74, 62, 0], [2, 64, 42, 0], [2.24, 52, 24, 0], ...rest.chest]),
    look: track([[0, start.turn, 0, 0], [0.4, 88, -14, 0], [0.9, 88, 6, 0], [1.3, 82, 34, 0], [1.9, 64, 44, 0], ...rest.look]),
    arms: track([[1.6, 0, 0, 0], [1.95, 0.14, 0.1, 0.1], [2.5, 0.05, 0.05, 0], [2.7, 0, 0, 0]]),
    rim: {
      outer: (t) => smoothstep(t, 0.08, 0.36) * (1 - smoothstep(t, 1.84, 2.1)),
      inner: (t) => smoothstep(t, 0.14, 0.42) * (1 - smoothstep(t, 1.36, 1.6)),
    },
    ...pick(rest),
  };
}
const pick = ({ bench, oar, lift, blend }) => ({ bench, oar, lift, blend });

// Oars back on the thwart, up, and over the side.
const rise = {
  hips: [
    [0.7, ...SEAT],
    [0.9, 0, 0.7, -1.86],
    [1.12, 0, 0.86, -1.68],
    [1.36, 0.06, BOARDS + 0.83, -1.54],
  ],
  pelvis: [[0.62, 0, 6, 0], [0.86, 0, 24, 0], [1.08, 0, 27, 0], [1.36, -16, 9, 0]],
  chest: [[0.62, 0, 20, 0], [0.86, 0, 45, 0], [1.08, -2, 42, 0], [1.36, -28, 18, 0]],
  look: [[0, 0, 4, 0], [0.24, 0, 32, 0], [0.8, -4, 26, 0], [1.2, -44, 34, 0]],
  bench: (t) => smoothstep(t, 0.6, 0.78) * (1 - smoothstep(t, 1.02, 1.24)),
  oar: (t) => 1 - smoothstep(t, 0.54, 0.7),
  lift: (t) => 1 - smoothstep(t, 0.02, 0.56),
  blend: (t) => smoothstep(t, 0, 0.4),
};

export function toLand({ stand: [us, ys, zs] }) {
  const high = Math.max(0.8, ys + 0.24);
  return {
    time: 3,
    load: (t) => 1 - smoothstep(t, 1.98, 2.24),
    ...pick(rise),
    hips: track([
      ...rise.hips,
      [1.6, 0.34, BOARDS + 0.82, -1.52],
      [1.84, 0.62, BOARDS + 0.86, -1.5],
      [2.04, 1, (ys + BOARDS) / 2 + 0.93, (zs - 1.5) / 2 - 0.05],
      [2.24, us - 0.24, ys + 0.86, zs - 0.03],
      [2.42, us - 0.08, ys + 0.838, zs],
      [2.75, us, ys + 0.885, zs],
    ]),
    outer: track([
      [1.24, ...REST.outer],
      [1.38, 0.32, ANKLE + 0.07, -1.42],
      [1.52, 0.46, ANKLE, -1.52],
      [2.0, 0.46, ANKLE, -1.52],
      [2.14, 0.76, 0.7, -1.5],
      [2.28, 1.12, high, (zs - 1.5) / 2 - 0.1],
      [2.42, us - 0.12, ys + 0.2, zs - 0.14],
      [2.54, us + 0.02, ys + 0.1, zs - 0.13],
    ]),
    inner: track([
      [1.52, ...REST.inner],
      [1.66, 0.12, 0.52, -1.4],
      [1.82, 0.62, 0.82, -1.37],
      [1.96, 1.02, high, (zs - 1.4) / 2],
      [2.1, us - 0.18, ys + 0.18, zs + 0.1],
      [2.2, us - 0.06, ys + 0.1, zs + 0.12],
    ]),
    outerFoot: track([[1.2, 0, -4], [1.38, 14, -34], [1.52, 0, -60], [1.84, 4, -60], [2.04, 38, -72], [2.3, 18, -84], [2.5, 0, -92]]),
    innerFoot: track([[1.46, 0, -4], [1.62, 26, -40], [1.9, 6, -78], [2.08, -8, -84], [2.24, 0, -82]]),
    pelvis: track([...rise.pelvis, [1.6, -50, 9, 0], [1.86, -78, 10, 4], [2.1, -84, 9, 0], [2.4, -88, 5, 0], [2.8, -88, 0, 0]]),
    chest: track([...rise.chest, [1.6, -62, 17, 0], [1.86, -82, 21, 2], [2.1, -86, 24, 0], [2.4, -88, 12, 0], [2.8, -88, 0, 0]]),
    look: track([...rise.look, [1.6, -80, 38, 0], [2.1, -88, 34, 0], [2.6, -88, 2, 0]]),
    arms: track([[1.3, 0, 0, 0], [1.75, 0.2, 0.16, 0.08], [2.12, 0.26, 0.2, 0.1], [2.6, 0, 0, 0]]),
    rim: { inner: () => 0, outer: () => 0 },
    end: { u: us, z: zs, turn: -88 },
  };
}

export function toWater() {
  return {
    time: 3.55,
    load: (t) => 1 - smoothstep(t, 2.92, 3.18),
    ...pick(rise),
    // High on the near leg until the other foot is over the gunwale, then down on
    // the gunwale itself.
    hips: track([
      ...rise.hips,
      [1.6, 0.36, BOARDS + 0.83, -1.52],
      [1.84, 0.42, BOARDS + 0.85, -1.5],
      [2.0, 0.54, BOARDS + 0.77, -1.5],
      [2.2, 0.78, 0.78, -1.5],
      [2.36, 0.87, 0.69, -1.5],
      [2.86, 0.88, 0.68, -1.5],
      [3.02, 1.08, 0.54, -1.5],
      [3.24, 1.4, 0.05, -1.5],
      [3.55, 1.6, -0.3, -1.5],
    ]),
    // The second leg comes round in front of him while he turns on the gunwale.
    outer: track([
      [1.24, ...REST.outer],
      [1.38, 0.32, ANKLE + 0.07, -1.45],
      [1.52, 0.46, ANKLE, -1.6],
      [2.02, 0.46, ANKLE, -1.6],
      [2.28, 0.5, ANKLE + 0.08, -1.63],
      [2.46, 0.48, 0.7, -1.84],
      [2.6, 0.86, 0.78, -2.0],
      [2.74, 1.2, 0.6, -1.86],
      [2.9, 1.26, 0.2, -1.64],
      [3.22, 1.5, -0.62, -1.6],
      [3.55, 1.62, -1.02, -1.6],
    ]),
    inner: track([
      [1.52, ...REST.inner],
      [1.66, 0.1, 0.44, -1.32],
      [1.78, 0.48, 0.62, -1.28],
      [1.92, 0.8, 0.76, -1.34],
      [2.04, 1.08, 0.7, -1.38],
      [2.2, 1.24, 0.35, -1.38],
      [2.4, 1.28, 0.16, -1.38],
      [3.0, 1.34, -0.02, -1.38],
      [3.24, 1.55, -0.7, -1.38],
      [3.55, 1.66, -1.06, -1.38],
    ]),
    outerFoot: track([[1.2, 0, -4], [1.38, 14, -34], [1.52, 0, -64], [2.02, 6, -70], [2.28, 46, -80], [2.46, 30, -108], [2.6, 20, -122], [2.9, 34, -92], [3.55, 55, -88]]),
    innerFoot: track([[1.46, 0, -4], [1.62, 26, -40], [1.9, 8, -76], [2.2, 24, -88], [3.55, 58, -88]]),
    pelvis: track([...rise.pelvis, [1.6, -52, 10, 0], [1.86, -70, 2, 0], [2.1, -84, -4, 0], [2.36, -96, -8, 0], [2.6, -122, -10, 0], [2.84, -92, 0, 0], [3.0, -88, 6, 0], [3.24, -88, 14, 0], [3.55, -88, 20, 0]]),
    chest: track([...rise.chest, [1.6, -62, 20, 0], [1.86, -78, 16, 0], [2.1, -90, 16, 0], [2.36, -98, 10, 0], [2.6, -116, 4, 0], [2.84, -94, 20, 0], [3.24, -88, 14, 0], [3.55, -88, 22, 0]]),
    look: track([...rise.look, [1.6, -80, 40, 0], [2.3, -90, 34, 0], [2.56, -108, 30, 0], [2.9, -88, 30, 0], [3.4, -88, -6, 0]]),
    high: {
      outer: (t) => 1.9 * smoothstep(t, 2.34, 2.48) * (1 - smoothstep(t, 2.74, 2.96)),
      inner: (t) => 0.7 * smoothstep(t, 1.64, 1.8) * (1 - smoothstep(t, 2, 2.2)),
    },
    arms: track([[2.3, 0, 0, 0], [2.56, 0.12, 0.2, 0.12], [2.9, 0, 0, 0], [3.2, 0.24, 0.34, 0.1], [3.55, 0.28, 0.3, 0.24]]),
    rim: {
      // Off the edge while the leg comes round over it.
      outer: (t) => smoothstep(t, 1.9, 2.16) * (1 - smoothstep(t, 2.3, 2.44)) + smoothstep(t, 2.76, 2.9) * (1 - smoothstep(t, 2.98, 3.12)),
      inner: (t) => smoothstep(t, 1.98, 2.26) * (1 - smoothstep(t, 2.98, 3.12)),
    },
    end: { u: 1.6, z: -1.5, turn: -88 },
  };
}
