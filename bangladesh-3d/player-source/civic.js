import { rong, soling, rangin } from './purono.js';
import { turf, agacha } from './flora.js';
import { hoist } from './flag.js';
import * as T from "three";
import layout from "./layout.json";
import { plant } from "./nursery.js";
import {
  brick,
  lime,
  sheet,
  plank,
  earth,
  moss,
  packets,
  jar,
  cap,
  bottle,
  food,
  round,
  glass,
  rev,
  flat,
  iron,
} from "./market.js";
const { PI, sin, cos } = Math;
const paint = rong(), bricks = soling();
// What each building is painted with: the wall, the band at its foot, its shutters.
const COATS = {
  mosque: { wall: 0xf1f0e4, trim: 0xf7f6ee, shut: 0x1f6b4a, m: rangin(0x2f7d5b, 2.49, 1.0, 99) },
  high: { wall: 0xf0dfb4, trim: 0xf6efdc, shut: 0x2d5f86, m: rangin(0x7c2f27, 2.32, 0.95, 3.6) },
  primary: { wall: 0xf0cf83, trim: 0xf5ecd6, shut: 0x2f6f5a, m: rangin(0x2f6b50, 2.32, 0.95, 99) },
  clinic: { wall: 0xe9efe9, trim: 0xf4f5ee, shut: 0x3a7a94, m: rangin(0x3f86a0, 2.32, 0.95, 99) },
  union: { wall: 0xecd3a6, trim: 0xf5ead2, shut: 0x5a3a26, m: rangin(0x9a4632, 2.32, 0.95, 99) },
};
const GRASS = [[1.0, 1.02, 0.7], [0.9, 1.0, 0.62], [1.2, 1.04, 0.8]].map((c) => new T.Color().setRGB(...c));
const SPARED = [[1.55, 1.5, 1.0], [1.3, 1.4, 0.85], [1.75, 1.55, 1.1]].map((c) => new T.Color().setRGB(...c));
const steel = paint;
let wallM = COATS.high.m, coat = COATS.high;
const wear = (c) => { coat = c; wallM = c.m; };
// Pictures and mottoes painted on the walls (scan/boards.cjs), cut from one sheet.
const murals = (() => {
  if (typeof document === "undefined") return null;
  const map = new T.TextureLoader().load("./mural.jpg"); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const m = new T.MeshStandardMaterial({ map, roughness: 0.85 }), cut = (y0, y1) => { const g = new T.PlaneGeometry(), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setY(i, 1 - (u.getY(i) ? y0 : y1)); return g; };
  return { m, big: cut(0, 0.5), line: [0, 1, 2, 3].map((k) => cut(0.5 + k / 8 + 0.004, 0.5 + (k + 1) / 8 - 0.004)) };
})();
const panels = Array.from({ length: 22 }, (_, i) => {
  let map = new T.TextureLoader().load("./market/board" + i + ".jpg");
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide });
});
const copper = new T.MeshStandardMaterial({
  metalness: 0.44,
  roughness: 0.43,
  side: T.DoubleSide,
});
const shade = new T.MeshStandardMaterial({
  color: 0xfdf5d8,
  emissive: 0xffd18a,
  emissiveIntensity: 0.46,
});
// The prayer carpet: a niche for every man, shoulder to shoulder, woven; and
// the pale polished floor under it.
function woven(w, h, draw, nx, ny, rough) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(nx, ny);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshStandardMaterial({ map, roughness: rough });
}
export const saf = (nx, ny) =>
  woven(
    128,
    240,
    (x, w, h) => {
      x.fillStyle = "#0f4636";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#c2a45f";
      x.fillRect(0, 0, w, 5);
      x.fillStyle = "#6f1d24";
      x.fillRect(0, 5, w, 15);
      x.fillStyle = "#c2a45f";
      x.fillRect(0, 20, w, 3);
      for (let i = 0; i < 8; i++) {
        x.beginPath();
        x.arc(8 + i * 16, 12.5, 3.2, 0, 7);
        x.fill();
      }
      const niche = (i) => {
        x.beginPath();
        x.moveTo(8 + i, h);
        x.lineTo(8 + i, 92);
        x.bezierCurveTo(8 + i, 58, 48, 54 + i, 64, 32 + i * 1.6);
        x.bezierCurveTo(80, 54 + i, w - 8 - i, 58, w - 8 - i, 92);
        x.lineTo(w - 8 - i, h);
      };
      niche(0);
      x.fillStyle = "#176049";
      x.fill();
      x.strokeStyle = "#c2a45f";
      x.lineWidth = 2.6;
      x.stroke();
      niche(8);
      x.lineWidth = 1;
      x.stroke();
      x.fillStyle = "#b99a58";
      for (const [X, Y, r] of [[64, 74, 6], [64, 90, 3.4], [54, 82, 3], [74, 82, 3], [18, 44, 3.4], [110, 44, 3.4], [64, 150, 2.4], [40, 180, 2.4], [88, 180, 2.4], [64, 212, 2.4]]) {
        x.beginPath();
        x.arc(X, Y, r, 0, 7);
        x.fill();
      }
      const d = x.getImageData(0, 0, w, h);
      for (let i = 0; i < d.data.length; i += 4) {
        const k = 0.86 + 0.2 * Math.random() + ((i / 4 / w) & 1 ? 0.05 : 0);
        for (let j = 0; j < 3; j++) d.data[i + j] *= k;
      }
      x.putImageData(d, 0, 0);
    },
    nx,
    ny,
    1,
  );
const rug = saf(27, 7);
// In front of the rows the carpet goes on without niches, up to the wall; and
// on it lies the imam's own prayer mat.
const speckle = (x, w, h) => {
  const d = x.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    const k = 0.88 + 0.2 * Math.random();
    for (let j = 0; j < 3; j++) d.data[i + j] *= k;
  }
  x.putImageData(d, 0, 0);
};
export const front = (nx, ny) =>
  woven(
    128,
    128,
    (x, w, h) => {
      x.fillStyle = "#176049";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#b99a58";
      for (const [X, Y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]])
        for (const [a, b, r] of [[0, 0, 5], [11, 0, 2.6], [-11, 0, 2.6], [0, 11, 2.6], [0, -11, 2.6]]) {
          x.beginPath();
          x.arc(X + a, Y + b, r, 0, 7);
          x.fill();
        }
      speckle(x, w, h);
    },
    nx,
    ny,
    1,
  );
export const musalla = woven(
  256,
  432,
  (x, w, h) => {
    x.fillStyle = "#c8ab66";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#6f1722";
    x.fillRect(5, 12, w - 10, h - 24);
    x.strokeStyle = "#d8bf80";
    x.lineWidth = 3;
    x.strokeRect(14, 22, w - 28, h - 44);
    x.strokeRect(36, 46, w - 72, h - 92);
    x.fillStyle = "#d8bf80";
    for (let i = 0; i < 24; i++)
      for (const X of [25, w - 25]) {
        x.beginPath();
        x.arc(X, 36 + i * 15.6, 4, 0, 7);
        x.fill();
      }
    x.beginPath();
    x.moveTo(54, h - 60);
    x.lineTo(54, 178);
    x.bezierCurveTo(54, 118, 108, 112, 128, 66);
    x.bezierCurveTo(148, 112, w - 54, 118, w - 54, 178);
    x.lineTo(w - 54, h - 60);
    x.closePath();
    x.fillStyle = "#1b4a5e";
    x.fill();
    x.stroke();
    x.fillStyle = "#d8bf80";
    for (const [X, Y, r] of [[128, 128, 9], [128, 152, 5], [112, 140, 5], [144, 140, 5], [128, 330, 6], [90, 330, 4], [166, 330, 4]]) {
      x.beginPath();
      x.arc(X, Y, r, 0, 7);
      x.fill();
    }
    speckle(x, w, h);
  },
  1,
  1,
  1,
);
const ahead = front(27, 3);
const tile = woven(
  128,
  128,
  (x, w, h) => {
    x.fillStyle = "#cfc6b2";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = ["#b9ad95", "#e2dccb", "#a99b82", "#d8cfbb"][i % 4];
      x.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
    }
    x.strokeStyle = "#9d927c";
    x.lineWidth = 1.5;
    x.strokeRect(0, 0, w, h);
  },
  36,
  30,
  0.42,
);
const ring = new T.TorusGeometry(0.33, 0.024, 9, 32);
const arch = new T.TorusGeometry(1.22, 0.136, 10, 40, PI);
const disk = new T.CircleGeometry(1, 40);
export function civic(
  { scene, put, rod, box, parent, grid, plain, flush, time, straw },
  kit,
) {
  const { board, rail, prop, tin } = kit;
  const column = (x, y, z, h, d = 0.13, c = 0xd3d0b7, m = wallM) =>
    rail([x, y, z], [x, y + h, z], d, c, m);
  const start = (b, dx = 0, dz = 0, h = 0) => {
    const a = (b.rotation * PI) / 180;
    parent
      .makeRotationY(a)
      .setPosition(
        b.x + dx * cos(a) + dz * sin(a),
        2 + h,
        b.z + dz * cos(a) - dx * sin(a),
      );
  };
  const sign = (i, x, y, z, w) =>
    put(flat, panels[i], 0xffffff, x, y, z, w, w * 0.19, 1);
  function table(x, z, w, d, h = 0.83) {
    board(x, h, z, w, 0.085, d);
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        board(
          x + a * (w / 2 - 0.075),
          h * 0.5,
          z + b * (d / 2 - 0.068),
          0.071,
          h,
          0.077,
        );
  }
  const pack = grid(8, 9, (u, v) => [
    u - 0.5,
    v - 0.5,
    0.19 * sin(PI * u) * sin(PI * v) + 0.014 * sin(u * 22 + v),
    u,
    v,
    1,
  ]);
  function bag(i, x, y, z, w, h) {
    for (let k of [-1, 1])
      put(pack, packets[i % 8], 0xffffff, x, y, z, w, h, w * k);
  }
  function drink(x, y, z, i) {
    put(bottle, glass, 0xb7e2ed, x, y, z, 1.43, 1.38, 1.43);
    put(
      food,
      plain,
      [0x7c4520, 0xe2ad3a, 0x819449][i % 3],
      x,
      y,
      z,
      0.68,
      1.75,
      0.68,
    );
    put(cap, plain, 0xc51a19, x, y + 0.38, z, 0.26, 0.5, 0.26);
  }
  // All local origins are in metres on the finished site. +Z faces the gate.
  function fan(x, z, h) {
    column(x, h - 0.52, z, 0.52, 0.037, 0x38291b, iron);
    put(round, iron, 0x765a3b, x, h - 0.5, z, 0.154, 0.085, 0.154);
    for (let k = 0; k < 3; k++) {
      let a = (k * PI * 2) / 3 + 0.3;
      box(
        iron,
        0xa29273,
        x + 0.41 * sin(a),
        h - 0.54,
        z + 0.41 * cos(a),
        0.145,
        0.024,
        0.69,
        0,
        a,
        0.07,
      );
    }
    box(shade, 0xffffff, x, h - 0.036, z + 1.23, 1.24, 0.064, 0.13);
  }
  const slabs = new Map();
  function slab(w, h, t, holes) {
    const key = [w, h, t, holes].join();
    if (!slabs.has(key)) {
      const door = holes.find((o) => o[1] === 0), out = new T.Shape();
      out.moveTo(-w / 2, 0);
      if (door) { out.lineTo(door[0], 0); out.lineTo(door[0], door[3]); out.lineTo(door[0] + door[2], door[3]); out.lineTo(door[0] + door[2], 0); }
      out.lineTo(w / 2, 0); out.lineTo(w / 2, h); out.lineTo(-w / 2, h); out.closePath();
      for (const [x, y, a, b] of holes) if (y) { const p = new T.Path(); p.moveTo(x, y); p.lineTo(x, y + b); p.lineTo(x + a, y + b); p.lineTo(x + a, y); p.closePath(); out.holes.push(p); }
      const g = new T.ExtrudeGeometry(out, { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2);
      // What stops him (player/physics.js): the wall between, below and above the openings.
      const solids = g.userData.solids = [], part = (x, X, y, Y) => { if (X - x > 0.01 && Y - y > 0.01) solids.push([(x + X) / 2, (y + Y) / 2, 0, X - x, Y - y, t]); };
      let at = -w / 2;
      for (const [x, y, a, b] of [...holes].sort((p, q) => p[0] - q[0])) { part(at, x, 0, h); part(x, x + a, 0, y); part(x, x + a, y + b, h); at = x + a; }
      part(at, w / 2, 0, h);
      slabs.set(key, g);
    }
    return slabs.get(key);
  }
  function facade(cx, z, door, paint, top = 3.6) {
    // 6 m bay, 1.2 m door and glazed or barred openings
    // One slab with the openings cut out, so that no joints show.
    put(slab(6, top, 0.23, [[-2.56, 1.12, 1.52, 1.46], [1.04, 1.12, 1.52, 1.46], ...(door ? [[-0.6, 0, 1.2, 2.54]] : [])]), wallM, paint, cx, 0, z, 1, 1, 1);
    for (const side of [-1, 1]) {
      let x = cx + side * 1.8;
      for (let y of [1.12, 2.58]) board(x, y, z, 1.72, 0.086, 0.31);
      for (let k = -4; k <= 4; k++)
        column(x + k * 0.17, 1.12, z, 1.46, 0.022, 0x224535, iron);
      // Steel shutters, thrown open flat against the wall.
      for (const s of [-1, 1]) {
        box(steel, coat.shut, x + s * 0.98, 1.85, z + 0.14, 0.39, 1.44, 0.035);
        for (const y of [1.32, 1.68, 2.04, 2.4]) box(steel, coat.shut, x + s * 0.98, y, z + 0.165, 0.33, 0.035, 0.02);
      }
      box(wallM, coat.trim, x, 2.72, z + 0.24, 1.8, 0.07, 0.36);
    }
    if (door) {
      for (let side of [-1, 1])
        board(cx + side * 0.59, 1.27, z, 0.082, 2.54, 0.27);
    }
  }
  function surround(b, w, d) {
    start(b);
    for (let s of [-1, 1]) {
      box(lime, 0xcfc6b2, s * w, 0.5, 0, 0.24, 1.14, 2 * d);
      box(lime, 0x9c9584, s * w, 1.09, 0, 0.34, 0.08, 2 * d);
      for (let n = -d; n <= d; n += 3.5) box(lime, 0xb9b09c, s * w, 0.58, n, 0.36, 1.3, 0.34);
      box(lime, 0xeeddc4, (s * (w + 2.4)) / 2, 0.52, d, w - 2.4, 1.18, 0.24);
      box(brick, 0xc5a287, s * 2.53, 1.41, d, 0.54, 2.89, 0.54);
      box(lime, 0xf8eedb, s * 2.53, 2.9, d, 0.71, 0.18, 0.71);
      for (let n = 5; n < w; n += 4)
        box(brick, 0xa57c61, s * n, 0.74, d, 0.38, 1.56, 0.39);
    }
    box(lime, 0xcfc6b2, 0, 0.5, -d, 2 * w, 1.14, 0.25);
    box(lime, 0x9c9584, 0, 1.09, -d, 2 * w, 0.08, 0.35);
    for (let n = -w; n <= w; n += 3.5) box(lime, 0xb9b09c, n, 0.58, -d, 0.34, 1.3, 0.37);
    // Nobody mows along the foot of the wall.
    const luck = (k) => { const v = sin(k * 57.31 + w * 3) * 43758.5; return v - Math.floor(v); };
    const tuft = (x, z, n) => {
      const k = luck(n) * (0.75 + 0.45 * sin(n * 0.23)); if (k < 0.38 || !turf) return;
      const q = 0.34 + 0.6 * luck(n + 400); put(turf, agacha, GRASS[n % 3], x, 0.02, z, q, q * (0.7 + 0.8 * k), q, 0, n * 2.4);
    };
    let n = 0;
    for (let z = -d + 0.4; z < d; z += 0.62) for (const s of [-1, 1]) tuft(s * (w - 0.35 - 0.5 * luck(n + 90)), z, n++);
    for (let x = -w + 0.4; x < w; x += 0.62) for (const s of [-1, 1]) if (s < 0 || Math.abs(x) > 3.2) tuft(x, s * (d - 0.4 - 0.5 * luck(n + 90)), n++);
  }
  // Grass creeps in over the edges of a path.
  function fringe(half, from, to) {
    const luck = (k) => { const v = sin(k * 91.17 + half * 7) * 43758.5; return v - Math.floor(v); };
    for (let z = from, n = 0; z < to; z += 0.34, n++) for (const s of [-1, 1]) {
      const k = luck(n * 2 + s) * (0.62 + 0.5 * sin(z * 0.9 + s * 2) * sin(z * 0.37 + half)); if (k < 0.4 || !turf) continue;
      const q = 0.26 + 0.34 * luck(n + 70 * s);
      put(turf, agacha, GRASS[n % 3], s * (half - 0.05 + 0.3 * luck(n * 3 + s)), 0.03, z, q, q * (0.6 + 0.6 * k), q, 0, n * 2.4);
    }
  }
  // The top of a building: a low wall round the roof, a water tank, pipes down the back.
  function crown(x0, x1, y) {
    const mid = (x0 + x1) / 2, w = x1 - x0;
    for (const z of [5.33, -3.33]) box(wallM, coat.trim, mid, y + 0.22, z, w, 0.44, 0.13);
    for (const x of [x0 + 0.06, x1 - 0.06]) box(wallM, coat.trim, x, y + 0.22, 1, 0.13, 0.44, 8.6);
    box(lime, 0x9a9384, x1 - 3, y + 0.16, -1.6, 1.5, 0.34, 1.5);
    column(x1 - 3, y + 0.33, -1.6, 1.12, 1.16, 0x15181b, plain);
    column(x1 - 3, y + 1.45, -1.6, 0.12, 0.42, 0x101214, plain);
    for (const x of [x0 + 1.2, x1 - 1.2]) column(x, -y + 0.2 + y, -3.42, y, 0.085, 0x74736c, iron);
  }
  // The back of a room seen from outside: two shuttered windows, each under its
  // slab, a pillar between the rooms and the tarred foot of the wall.
  function rear(x) {
    for (const s of [-1.45, 1.45]) {
      box(plain, 0x2a211a, x + s, 1.95, -3.125, 1.3, 1.36, 0.03);
      for (const k of [-1, 1]) {
        box(plank, 0x3f6b58, x + s + k * 0.31, 1.95, -3.145, 0.57, 1.24, 0.035);
        for (const y of [1.55, 1.95, 2.35]) box(plank, 0x335848, x + s + k * 0.31, y, -3.17, 0.5, 0.05, 0.02);
      }
      box(wallM, 0xc9bfa8, x + s, 2.76, -3.33, 1.65, 0.08, 0.46);
      box(wallM, 0xc9bfa8, x + s, 1.24, -3.19, 1.5, 0.07, 0.16);
    }
    for (const s of [-3, 3]) box(wallM, 0xd9cfb8, x + s, 1.8, -3.17, 0.3, 3.6, 0.14);
    box(wallM, 0x5d574b, x, 0.2, -3.14, 6, 0.5, 0.05);
  }
  // A blackboard, the teacher's desk and six benches for twelve.
  function lessons(x) {
    box(plank, 0x503b29, x, 1.88, -2.82, 3.9, 1.64, 0.14);
    box(plain, 0x173b31, x, 1.88, -2.737, 3.71, 1.48, 0.032);
    board(x, 1.09, -2.66, 3.86, 0.052, 0.19);
    table(x - 0.92, -1.99, 1.55, 0.65);
    for (let j = 0; j < 3; j++)
      for (let s of [-1, 1]) {
        const X = x + s * 1.51,
          Z = -0.93 + 1.12 * j;
        table(X, Z, 1.78, 0.43, 0.75);
        table(X, Z + 0.46, 1.78, 0.31, 0.44);
        box(plain, j % 2 ? 0x326d7d : 0xb0462c, X + 0.33, 0.823, Z, 0.26, 0.042, 0.19, 0, 0.14);
        box(plain, 0xeee6d7, X - 0.39, 0.81, Z, 0.21, 0.018, 0.28);
      }
  }
  // The new building: two more classrooms, so that all 150 students have a seat
  // (the old one has room for 132). player/school/plan.js knows it as WING.
  function wing(b, d, paint) {
    const W = -27;
    start(b, W, d);
    box(brick, 0xb39472, 0, 0.09, 1, 12.7, 0.46, 8.7);
    for (let j = 0; j < 3; j++) box(wallM, 0xb9ad97, 0, 0.23 - j * 0.12, 5.55 + j * 0.36, 4.5, 0.2, 0.38);
    start(b, W, d, 0.32);
    box(wallM, coat.trim, 0, 3.61, 1, 12.84, 0.23, 8.82);
    box(wallM, paint, 0, 3.47, 5.22, 12.68, 0.51, 0.23);
    for (let k = 0; k <= 2; k++) {
      const x = k * 6 - 6;
      box(wallM, paint, x, 1.8, 0, 0.2, 3.6, 6.23);
      box(wallM, coat.trim, x, 1.8, 5.08, 0.32, 3.6, 0.34);
      if (k < 2) box(wallM, coat.trim, x + 3, 1.8, 5.08, 0.22, 3.6, 0.26);
    }
    for (const x of [-3, 3]) {
      facade(x, 3, true, paint);
      box(wallM, paint, x, 1.8, -3, 6, 3.6, 0.23);
      rear(x);
      fan(x, 0, 3.47);
      lessons(x);
    }
    for (const [x, z, w, q] of [[0, 5.28, 12.9, 0.2], [0, -3.28, 12.9, 0.2], [-6.35, 1, 0.2, 8.7], [6.35, 1, 0.2, 8.7]]) box(wallM, coat.trim, x, 3.92, z, w, 0.42, q);
  }
  // The stairs are inside: a bay of their own at the end of the building,
  // between the verandas below and above. In from the veranda, up eleven steps,
  // round on the landing and up eleven more. player/school/plan.js walks them.
  function stairwell(X, paint) {
    const W = 4, mid = X + W / 2, low = 0.32, top = 4.045, n = 11, rise = (top - low) / (2 * n), run = 0.34, Z = 2.85, back = Z - (n - 1) * run, half = low + n * rise;
    const wall = (x, y, z, w, h, d) => box(wallM, paint, x, y, z, w, h, d), pale = 0xd8d2c2, x1 = X + 0.98, x2 = X + W - 0.98, wide = 1.76;
    box(brick, 0xb39472, mid + 0.17, 0.09, 1, W, 0.46, 8.7);
    for (let j = 0; j < 3; j++) box(wallM, 0xb9ad97, mid, 0.23 - j * 0.12, 5.55 + j * 0.36, 3.5, 0.2, 0.38);
    for (const y of [low, low + 3.6]) {
      wall(X + W, y + 1.8, 0, 0.2, 3.6, 6.23);
      wall(mid, y + 3.47, 5.22, W + 0.34, 0.51, 0.23);
      box(wallM, coat.trim, X + W, y + 1.8, 5.08, 0.32, 3.6, 0.34);
    }
    // The back wall has a barred window over the landing.
    wall(mid, 1.62, -3, W, 2.6, 0.23);
    wall(mid, 5.92, -3, W, 3.2, 0.23);
    for (const q of [-1, 1]) wall(mid + q * 1.45, 3.62, -3, 1.1, 1.4, 0.23);
    for (let k = -3; k <= 3; k++) rail([mid + k * 0.24, 2.9, -3], [mid + k * 0.24, 4.34, -3], 0.028, 0x5a5650, iron);
    // The upper veranda goes on in front of the stairs; the roof covers it all.
    box(wallM, coat.trim, mid + 0.21, low + 3.61, 4.13, W, 0.23, 2.56);
    box(wallM, coat.trim, mid + 0.21, low + 7.21, 1, W, 0.23, 8.82);
    box(wallM, 0xc06a50, mid, low + 4.16, 5.16, W, 0.97, 0.16);
    box(wallM, 0xffdfb4, mid, low + 4.69, 5.16, W, 0.11, 0.26);
    box(wallM, 0xc06a50, X + W, low + 4.16, 4.1, 0.16, 0.97, 2.0);
    box(wallM, 0xffdfb4, X + W, low + 4.69, 4.1, 0.26, 0.11, 2.0);
    // Up on the left, round, and up on the right.
    for (let j = 1; j < n; j++) {
      const z = Z - (j - 0.5) * run, a = j * rise, c = half + j * rise, y = back + (j - 0.5) * run;
      box(wallM, pale, x1, low + a / 2, z, wide, a, run);
      box(wallM, pale, x2, c - 0.24, y, wide, 0.48, run);
      box(wallM, 0xa85f4c, x1, low + a - 0.012, z + run / 2 - 0.02, wide, 0.03, 0.045);
      box(wallM, 0xa85f4c, x2, c - 0.012, y - run / 2 + 0.02, wide, 0.03, 0.045);
    }
    box(wallM, pale, mid, half - 0.12, (back - 2.9) / 2, W - 0.2, 0.24, back + 2.9);
    // Under the second flight it is walled up.
    wall(x2 - wide / 2 + 0.05, 1.15, 1.15, 0.1, 1.66, 3.4);
    wall(x2, 1.95, Z - 0.05, wide, 3.3, 0.1);
    // Handrails between the flights and round the opening upstairs.
    const iro = 0x7b3b2c, post = (x, y, z) => rail([x, y, z], [x, y + 0.92, z], 0.034, iro, iron), h = 0.92;
    rail([mid - 0.06, low + h + rise, Z], [mid - 0.06, half + h, back], 0.06, iro, iron);
    rail([mid + 0.06, half + h, back], [mid + 0.06, top + h, Z + 0.1], 0.06, iro, iron);
    for (let j = 1; j < n; j += 2) {
      post(mid - 0.06, low + j * rise, Z - (j - 0.5) * run);
      post(mid + 0.06, half + j * rise, back + (j - 0.5) * run);
    }
    for (let k = 0; k <= 6; k++) post(X + 0.16 + k * 0.29, top, Z + 0.06);
    rail([X + 0.1, top + h, Z + 0.06], [mid, top + h, Z + 0.06], 0.06, iro, iron);
    rail([X + 0.1, top + 0.45, Z + 0.06], [mid, top + 0.45, Z + 0.06], 0.035, iro, iron);
    box(shade, 0xffffff, mid, low + 7.05, -0.4, 1.24, 0.064, 0.13);
  }
  function school(b, idx) {
    let high = idx === 18,
      education = idx <= 19,
      count = education ? (high ? 6 : 4) : 2,
      w = count * 6,
      d = education ? (high ? -26 : -16) : -3;
    wear(high ? COATS.high : education ? COATS.primary : idx === 20 ? COATS.clinic : COATS.union);
    const paint = coat.wall;
    if (education) surround(b, b.width / 2 - 1, b.depth / 2 - 1);
    start(b, 0, d);
    box(brick, 0xb39472, 0, 0.09, 1, w + 0.7, 0.46, 8.7);
    for (let j = 0; j < 3; j++)
      box(wallM, 0xb9ad97, 0, 0.23 - j * 0.12, 5.55 + j * 0.36, 4.5, 0.2, 0.38);
    for (let floor = 0; floor < (high ? 2 : 1); floor++) {
      start(b, 0, d, 0.32 + 3.6 * floor);
      box(wallM, coat.trim, 0, 3.61, 1, w + 0.84, 0.23, 8.82);
      box(wallM, paint, 0, 3.47, 5.22, w + 0.68, 0.51, 0.23);
      for (let k = 0; k <= count; k++) {
        let x = k * 6 - w / 2;
        box(wallM, paint, x, 1.8, 0, 0.2, 3.6, 6.23);
        box(wallM, coat.trim, x, 1.8, 5.08, 0.32, 3.6, 0.34);
        box(
          wallM,
          coat.trim,
          x + 3 * (k < count ? 0.5 : -0.5),
          1.8,
          5.08,
          0.22,
          3.6,
          0.26,
        );
      }
      if (floor) {
        box(wallM, 0xc06a50, 0, 0.56, 5.16, w, 0.97, 0.16);
        box(wallM, 0xffdfb4, 0, 1.09, 5.16, w, 0.11, 0.26);
      }
      for (let k = 0; k < count; k++) {
        let x = -w / 2 + k * 6 + 3;
        facade(x, 3, true, paint);
        box(wallM, paint, x, 1.8, -3, 6, 3.6, 0.23);
        rear(x);
        fan(x, 0, 3.47);
        if (education && (floor || k > 0)) {
          lessons(x);
          box(plain, 0xffffff, x + 0.16, 1.126, -2.64, 0.11, 0.02, 0.016);
        } else {
          table(x - 1.25, 0.55, 2.21, 0.86);
          prop("stool", x - 1.26, 0.04, -0.44, 0.51);
          if (idx === 20) {
            table(x + 1.9, -0.86, 1.2, 2.85, 0.61);
            box(plain, 0xf0f2e7, x + 1.9, 0.75, -0.86, 1.2, 0.2, 2.83);
          } else table(x + 1.67, 0.12, 1.71, 0.57, 0.45);
          for (let j = 0; j < 4; j++) {
            board(x, 0.55 + j * 0.54, -2.62, 4.44, 0.069, 0.52);
            for (let f = 0; f < 11; f++)
              if (idx === 20)
                drink(x - 1.98 + 0.38 * f, 0.59 + j * 0.54, -2.58, f);
              else
                board(
                  x - 1.99 + 0.15 * f,
                  0.78 + j * 0.54,
                  -2.56,
                  0.118,
                  0.36,
                  0.31,
                  [0x824a32, 0x376e58, 0xaa8057][f % 3],
                );
          }
          for (let s of [-1, 1])
            board(x + s * 2.1, 1.36, -2.63, 0.094, 2.2, 0.52);
        }
      }
    }
    start(b, 0, d);
    const cap = high ? 7.58 : 3.98;
    sign(idx, 0, cap + 0.21, 5.54, education ? 9.2 : 5.68);
    box(
      plank,
      0xffffff,
      0,
      cap + 0.21,
      5.46,
      education ? 9.34 : 5.83,
      education ? 1.88 : 1.16,
      0.13,
    );
    if (high) {
      stairwell(w / 2, paint);
      wing(b, d, paint);
      start(b, 0, d);
    }
    crown(-w / 2 - 0.42, w / 2 + (high ? 4.2 : 0.42), high ? 7.64 : 4.04);
    if (murals) {
      const side = w / 2 + 0.115;
      if (high) for (const k of [0, 1]) put(murals.line[k], murals.m, 0xffffff, k * 24 - 12, 4.48, 5.262, 7.4, 0.9, 1);
      else for (const s of [-1, 1]) {
        if (education) put(murals.big, murals.m, 0xffffff, s * side, 2.45, 0, 4.9, 2.45, 1, 0, s * PI / 2);
        else put(murals.line[idx === 20 ? 2 : 3], murals.m, 0xffffff, s * side, 2.35, 0, 5.4, 0.68, 1, 0, s * PI / 2);
      }
    }
    if (education) {
      column(-8, 0, 11, 7.5, 0.073, 0xb2b3a8, iron);
      hoist(scene, new T.Vector3(-8, 7.4, 11).applyMatrix4(parent));
      let Z = high ? 44 : 29;
      // Tufts the ball and the feet have spared: more of them the further from the game.
      for (let n = 0; turf && n < (high ? 620 : 260); n++) {
        const lot = (k) => { const v = sin(n * 12.99 + k * 78.23) * 43758.5; return v - Math.floor(v); };
        const x = (lot(1) - 0.5) * (b.width - 6), z = Z + (lot(2) - 0.42) * 38, far = Math.hypot(x / (high ? 17 : 10), (z - Z) / 11);
        if (Math.abs(x) < 2.6 || z > b.depth / 2 - 2 - d || lot(3) > far * far * 0.75 || 0.5 + 0.5 * sin(x * 0.37 + 2 * sin(z * 0.21)) < lot(4) * 0.8) continue;
        const q = 0.3 + 0.5 * lot(5); put(turf, agacha, SPARED[n % 3], x, 0.02, z, q * 1.15, q * 0.7, q * 1.15, 0, n);
      }
      for (let s of [-1, 1]) {
        let X = s * (w / 2 - 3);
        for (let j of [-1, 1])
          column(X, 0, Z + 3 * j, 2.45, 0.1, 0xffffff, plain);
        rail([X, 2.45, Z - 3], [X, 2.45, Z + 3], 0.1, 0xffffff, plain);
      }
    }
    start(b);
    for (let j = d + 6.6; j < b.depth / 2; j++)
      box(bricks, 0xffffff, 0, 0.039, j, 3, 0.09, 1.01);
    fringe(1.5, d + 6.6, b.depth / 2);
    parent.identity();
  }
  function mosque(b) {
    wear(COATS.mosque);
    surround(b, 20, 17.7);
    start(b);
    const ivory = COATS.mosque.wall,
      green = 0x2f7d5b;
    box(lime, 0xb7b0a0, 0, 0.19, 1.1, 18.84, 0.59, 15.3);
    for (let j = 0; j < 4; j++)
      box(
        wallM,
        ivory,
        0,
        0.36 - 0.119 * j,
        8.9 + 0.345 * j,
        7 + j * 0.43,
        0.26,
        0.38,
      );
    for (let j = 0; j < 9; j++)
      box(bricks, 0xffffff, 0, 0.04, 10 + j, 4.3, 0.092, 1.02);
    fringe(2.15, 9.6, 18.4);
    start(b, 0, 0, 0.49);
    for (let i = -1; i <= 1; i++) facade(i * 6, 5.91, true, ivory, 4.84);
    for (let s of [-1, 1]) {
      box(wallM, ivory, s * 5.08, 2.42, -6.22, 8, 4.84, 0.32);
      put(slab(12.16, 4.84, 0.26, [-4.64, -1.6, 1.44, 4.48].map((z) => [z + 0.08 - 0.98, 1.34, 1.96, 2.04])), wallM, ivory, 9 * s, 0, -0.08, 1, 1, 1, 0, -PI / 2);
      for (let z of [-4.64, -1.6, 1.44, 4.48]) {
        for (let k = -4; k <= 4; k++)
          column(9 * s, 1.34, z + k * 0.21, 2.04, 0.038, green, iron);
      }
      for (let z of [-3, 2.5]) {
        column(3.7 * s, 0, z, 4.78, 0.42, ivory);
        for (let y of [0.05, 0.32, 4.42])
          box(wallM, ivory, 3.7 * s, y, z, 0.62, 0.26, 0.62);
      }
      for (let j = 0; j < 4; j++)
        board(s * 6.64, 0.16 + j * 0.29, 6.44, 2.56, 0.046, 0.61);
      for (let x of [5.42, 7.86]) board(s * x, 0.62, 6.44, 0.064, 1.22, 0.61);
    }
    box(wallM, ivory, 0, 4.87, 1.04, 19, 0.33, 15.39);
    for (let i = -3; i <= 3; i++) {
      put(arch, paint, 0xe9e2d0, i * 2.59, 3.22, 8.22, 1, 1, 1);
      for (let s of [-1, 1]) {
        let x = i * 2.59 + s * 1.22;
        column(x, 0, 8.22, 4.76, 0.23, ivory);
        for (let y of [0.1, 3.11, 4.53])
          column(x, y, 8.22, 0.18, 0.34, green, paint);
      }
    }
    for (let j = 0; j < 3; j++)
      box(
        wallM,
        j === 1 ? green : ivory,
        0,
        5.06 + j * 0.18,
        8.41,
        19,
        0.19,
        0.29,
      );
    box(steel, 0x3a3128, 0, 5.24, 8.76, 5.56, 1.08, 0.05);
    sign(17, 0, 5.24, 8.79, 5.4);
    const dome = rev(
      [
        [0, 0],
        [2.32, 0],
        [2.32, 0.45],
        [2.52, 0.68],
        [2.4, 1.34],
        [2.06, 1.86],
        [1.48, 2.34],
        [0.52, 2.75],
        [0.07, 3.12],
        [0, 3.16],
      ],
      56,
    );
    put(dome, paint, green, 0, 5.02, -0.3, 1.33, 1.33, 1.33);
    column(0, 9, -0.3, 1.37, 0.102, 0xe2b544, iron);
    for (let s of [-1, 1]) {
      put(dome, paint, green, 6.55 * s, 5, 1, 0.58, 0.58, 0.58);
      column(s * 6.55, 6.76, 1, 0.81, 0.074, 0xdca23e, iron);
    }
    for (let j = 0; j < 4; j++) {
      const y = j * 4.2 - 0.48,
        X = 11.1;
      column(X, y, 6, 4.22, 2.04 - 0.26 * j, ivory);
      for (let k = 0; k < 10; k++) {
        let a = k * 0.6283,
          r = 0.937 - 0.124 * j;
        box(
          paint,
          green,
          X + r * sin(a),
          y + 2,
          6 + r * cos(a),
          0.178,
          2.55,
          0.155,
          0,
          a,
        );
      }
      column(X, y + 3.67, 6, 0.27, 2.84 - 0.24 * j, green, paint);
      column(X, y + 3.94, 6, 0.27, 2.69 - 0.24 * j, ivory);
    }
    put(dome, paint, green, 11.1, 16.29, 6, 0.39, 0.45, 0.39);
    column(11.1, 17.53, 6, 1.13, 0.088, 0xe4b54b, iron);
    // Qibla recess, pulpit and rows face local -Z.
    box(wallM, 0xd7c3a3, 0, 2.42, -7.09, 2.44, 4.84, 0.21);
    for (let s of [-1, 1]) box(wallM, ivory, 1.12 * s, 2.4, -6.6, 0.16, 4.8, 1);
    put(arch, plain, 0xe1b662, 0, 2.44, -5.99, 0.92, 0.92, 0.91);
    for (let s of [-1, 1])
      column(s * 1.1, 0, -5.98, 2.49, 0.21, 0xd7b27b, plain);
    for (let j = 0; j < 5; j++)
      board(2.16, 0.125 + j * 0.19, -4.17 - 0.34 * j, 1.04, 0.22, 0.36);
    for (let s of [-1, 1]) {
      column(2.16 + s * 0.5, 0, -4.03, 1, 0.071, 0xb19677, plank);
      column(2.16 + s * 0.5, 0, -5.68, 1.85, 0.071, 0xb19677, plank);
      rail([2.16 + s * 0.5, 0.98, -4.03], [2.16 + s * 0.5, 1.84, -5.68], 0.08);
    }
    box(tile, 0xc9c0ad, 0, 0.002, 1.1, 18.5, 0.012, 15.1);
    box(tile, 0xc9c0ad, 0, 0.002, -6.6, 2.1, 0.012, 0.86);
    box(ahead, 0xffffff, 0, 0.018, -4.93, 17.82, 0.03, 2.23);
    box(musalla, 0xffffff, 0, 0.036, -5.0, 0.82, 0.014, 1.38);
    box(rug, 0xffffff, 0, 0.018, 0.56, 17.82, 0.03, 8.75);
    for (let x of [-5.6, 0, 5.6]) for (let z of [-2.4, 2.05]) fan(x, z, 4.69);
    start(b, -14, 3);
    box(lime, 0xaaa493, 0, 0.14, 0, 3.9, 0.35, 7);
    box(wallM, 0xe6d8c8, -1.55, 0.82, 0, 0.34, 1.4, 6.96);
    for (let k = -2; k <= 2; k++) {
      column(0.04, 0.28, k * 1.23, 0.41, 0.54, 0xdedbc9, wallM);
      rail(
        [-1.4, 0.94, k * 1.23],
        [-1.04, 0.94, k * 1.23],
        0.077,
        0x989086,
        iron,
      );
      column(-1.04, 0.79, k * 1.23, 0.18, 0.063, 0x99928b, iron);
    }
    parent.identity();
  }
  mosque(layout.buildings[0]);
  flush();
  for (let i = 1; i <= 4; i++) {
    school(layout.buildings[i], 17 + i);
    flush();
  }
}
