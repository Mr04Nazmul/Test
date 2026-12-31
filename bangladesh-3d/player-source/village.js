import {soling} from './purono.js'
const bricks=soling()
import * as T from "three";
import layout from "./layout.json";
import { iron, brick, lime, sheet, plank, earth, packets, moss } from "./market.js";
import { plant } from "./nursery.js";
const { sin, cos, PI } = Math,
  V = T.Vector3;
const linenNormal = new T.TextureLoader().load("./market/nor_gl.jpg");
const weave = [1, 2].map((i) => {
  let map = new T.TextureLoader().load("./market/col_" + i + ".jpg");
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    normalMap: linenNormal,
    side: T.DoubleSide,
    roughness: 0.96,
  });
});

export const registry = [];
export function makeKit({
  scene,
  put,
  rod,
  box,
  parent,
  grid,
  plain,
  flush,
  time,
  straw,
  bamboo,
  clay,
}) {
  let r = T.MathUtils.seededRandom;
  r(923);
  const storey = new T.Group();
  const rail = (a, b, w = 0.08, c = 0xab8660, m = plank) =>
      rod(new V(...a), new V(...b), w, c, m),
    prop = (id, x, y, z, h) => plant(put, time, id, x, y, z, h, r() * 6.28),
    board = (x, y, z, w, h, d, c = 0xc4a482) => box(plank, c, x, y, z, w, h, d);
  const tin = grid(148, 8, (u, v) => [
    (u - 0.5) * 7,
    cos(u * PI * 112) * 0.032 - v * 1.18,
    3.34 * v,
    u * 1.6,
    v,
    1,
  ]);
  const bottle = new T.LatheGeometry(
    [
      [0, 0],
      [0.057, 0],
      [0.06, 0.017],
      [0.06, 0.18],
      [0.027, 0.22],
      [0.024, 0.28],
      [0, 0.28],
    ].map((p) => new T.Vector2(...p)),
    12,
  );
  const drape = grid(48, 16, (u, v) => [
    u - 0.58 - v * 0.16,
    -v + 0.013 * sin(u * 19) * v,
    sin(u * 27 + v * 0.64) * (0.68 + 0.21 * v),
    u,
    v,
    0.8 + 0.19 * cos(u * 27),
  ]);
  const pillow = grid(24, 16, (u, v) => [
    u - 0.5,
    0.18 + 0.79 * Math.pow(sin(PI * u) * sin(PI * v), 0.36),
    v - 0.5,
    u,
    v,
    1,
  ]);

  // Bricks on edge from the gate to the steps of the house.
  function path(b) {
    parent.makeRotationY((b.rotation * PI) / 180).setPosition(b.x, 2, b.z);
    for (let i = 0; i < 2; i++) box(bricks, 0xffffff, 0, 0.014, 6 + i * 1.5, 1.83, 0.115, 1.51);
    parent.identity();
  }
  return { path, tin, bottle, board, prop, rail };
}
