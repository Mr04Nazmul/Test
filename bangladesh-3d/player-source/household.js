// Both housing systems supply their own instancing and room-local transforms.
import * as T from "three";
const turned = (points) =>
  new T.LatheGeometry(
    points.map((p) => new T.Vector2(...p)),
    20,
  );
const jar = turned([
  [0, 0],
  [0.088, 0],
  [0.124, 0.054],
  [0.143, 0.15],
  [0.117, 0.212],
  [0.066, 0.25],
  [0.059, 0.306],
  [0.08, 0.314],
  [0.08, 0.33],
  [0.05, 0.33],
  [0.044, 0.294],
  [0.048, 0.257],
  [0.098, 0.204],
  [0.12, 0.15],
  [0, 0.04],
]);
const plate = turned([
  [0, 0],
  [0.09, 0],
  [0.147, 0.04],
  [0.146, 0.05],
  [0.09, 0.014],
  [0, 0.014],
]);
const can = turned([
  [0, 0],
  [0.065, 0],
  [0.068, 0.01],
  [0.063, 0.014],
  [0.063, 0.144],
  [0.069, 0.149],
  [0.069, 0.165],
  [0, 0.165],
]);
const dial = new T.CylinderGeometry(0.205, 0.205, 0.048, 36);
const rim = new T.TorusGeometry(0.203, 0.016, 6, 36);
const palette = [0xb84933, 0x286968, 0xd59337, 0x375078, 0x884458];
export function household({ box, put, plain, plank, iron }, x, y, z, seed) {
  const wood = (dx, dy, dz, w, h, d, c = 0x995d39) =>
    box(plank, c, x + dx, y + dy, z + dz, w, h, d);
  const vessel = (g, m, c, a, b, d, k = 1) =>
    put(g, m, c, x + a, y + b, z + d, k, k, k);
  // Shelves fixed to the rear wall over the work surface.
  for (const a of [-0.82, 0.82]) wood(a, 0.516, -0.234, 0.05, 1.032, 0.08);
  const wall = z < -4 ? -5.42 : -2.83;
  for (const a of [-0.82, 0.82])
    wood(a, 0.49, (wall - z - 0.234) / 2, 0.05, 0.07, z - 0.234 - wall);
  for (const h of [0.48, 1]) wood(0, h, -0.11, 1.74, 0.038, 0.34);
  const accent = palette[seed % 5];
  vessel(jar, plain, 0xb7613b, -0.59, 0, 0, 1.26);
  for (let i = 0; i < 4; i++)
    vessel(plate, iron, 0xd8d7cd, 0.54, i * 0.025, 0.04);
  for (let i = 0; i < 3; i++) {
    const dx = 0.24 + i * 0.21;
    vessel(can, plain, 0xf3e7cf, dx, 0.499, -0.09);
    vessel(can, plain, palette[(seed + i) % 5], dx, 0.664, -0.09, 0.99);
  }
  if (seed % 3 === 0) {
    for (let i = 0; i < 6; i++) {
      const h = 0.216 + 0.038 * (i % 3);
      box(
        plain,
        palette[(i + seed) % 5],
        x - 0.69 + 0.077 * i,
        y + 0.499 + h / 2,
        z - 0.074,
        0.073,
        h,
        0.19,
      );
      box(
        plain,
        0xf1d198,
        x - 0.69 + 0.077 * i,
        y + 0.55,
        z + 0.023,
        0.064,
        0.012,
        0.006,
      );
    }
  } else {
    vessel(jar, plain, accent, -0.54, 0.499, -0.08, 0.85);
    vessel(jar, plain, 0xd69757, -0.29, 0.499, -0.08, 0.66);
  }
  for (let i = 0; i < 4; i++)
    vessel(can, iron, 0xb7bdba, -0.65 + 0.156 * i, 1.019, -0.1);
  // Kitchen wall clock with separate dial, bezel, ticks and hands.
  const cx = x + 0.41,
    cy = y + 1.31,
    cz = wall + 0.025;
  put(dial, plain, 0xfff3d8, cx, cy, cz, 1, 1, 1, Math.PI / 2);
  put(rim, plain, accent, cx, cy, cz + 0.024, 1, 1, 1);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    box(
      plain,
      0x302c28,
      cx + 0.17 * Math.sin(a),
      cy + 0.17 * Math.cos(a),
      cz + 0.026,
      0.009,
      0.029,
      0.004,
      0,
      0,
      -a,
    );
  }
  for (const [a, len] of [
    [-1, 0.095],
    [0.86, 0.149],
  ])
    box(
      plain,
      0x292522,
      cx + len * 0.5 * Math.sin(a),
      cy + len * 0.5 * Math.cos(a),
      cz + 0.032,
      0.014,
      len,
      0.008,
      0,
      0,
      -a,
    );
}
