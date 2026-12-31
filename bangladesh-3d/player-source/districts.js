import { narikel, TILE, bera, agacha, turf, kolapata, kolarong, kolagach } from './flora.js';
import {clearView,glance} from './sight.js'
import {airUniforms,airCode,airFrond} from './wind.js'
import {clearance} from "./nature.js"
import {kit,worn,gamcha,yard} from './rural.js'
let cloth,packed
const wallBrick=worn(brick,2.35), plaster=worn(lime,2.8,false,true), tinWall=worn(sheet,1.7,true)
import * as T from "three";
import plan from "./parcels.json";
import owners from "./televisions.json";
import { sites, fallow, outer } from "./land.js";
import { measured } from "./film.js";
import { rangin } from './purono.js';
import { brick, lime, sheet, plank, iron, packets, bottle } from "./market.js";
import { saf, front, musalla } from "./civic.js";
const carpet = saf(21, 7),
  ahead = front(21, 1);
const { sin, cos, PI } = Math,
  V = T.Vector3;
const white = 0xfff2d0,
  timber = 0x8b6a4a,
  jade = 0x167771,
  ink = 0x233133,
  red = 0xb4442a;
const paint = [
  0x47a8a2, 0xf3c574, 0xe26943, 0xa1c779, 0x6797c4, 0xd68396, 0x3c736d,
];
const civic = {
  madrasa: "রূপনগর নূরানী মাদ্রাসা",
  hall: "রূপনগর সমাজ কল্যাণ কেন্দ্র",
  eidgah: "রূপনগর ঈদগাহ মাঠ",
  graves: "রূপনগর কবরস্থান",
  bus: "রূপনগর সিএনজি স্ট্যান্ড",
  stand: "রূপনগর রিকশা স্ট্যান্ড",
  masjid: "রূপনগর পাড়া জামে মসজিদ",
};
// How the small public buildings are painted: wall, its colour, shutters.
const COATS = {
  masjid: [rangin(0x2f7d5b, null, 1, 99), 0xf1f0e4, 0x4a6b5a],
  madrasa: [rangin(0x2e6b4c, null, 1, 99), 0xeee0a8, 0x50707e],
  hall: [rangin(0x8f3b2c, null, 1, 99), 0xf0d2a0, 0x5f6b4c],
};
const LAZY = [];
const cube = measured(new T.BoxGeometry()),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 10),
  ball = new T.SphereGeometry(0.5, 10, 7),
  dome = new T.SphereGeometry(0.5, 22, 9, 0, Math.PI * 2, 0, Math.PI / 2),
  ring = new T.TorusGeometry(0.43, 0.06, 6, 20),
  plane = new T.PlaneGeometry();
const gable = (() => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0], 3)); g.setAttribute("normal", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); return g; })();
// A grave: earth heaped up long and low, slumped by the rains.
const heap = (() => { const g = new T.SphereGeometry(0.5, 14, 7, 0, PI * 2, 0, PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.05 * sin(x * 17 + z * 9) + 0.05 * cos(z * 21 - x * 6); p.setXYZ(i, Math.sign(x) * Math.abs(x * 2) ** 0.7 / 2 * k, y * k + 0.03 * sin(x * 31 + z * 27), z * k); } g.computeVertexNormals(); return g; })();
// Straw thrown round a pole (chal.jpg).
const rick = new T.LatheGeometry([[0.94, 0], [1, 0.1], [1.03, 0.26], [0.97, 0.42], [0.84, 0.58], [0.6, 0.76], [0.32, 0.9], [0.03, 1]].map(([x, y]) => new T.Vector2(x, y)), 18);
{ const p = rick.attributes.position, u = rick.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.045 * sin(a * 3 + p.getY(i) * 5) + 0.03 * sin(a * 7 + p.getY(i) * 13); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); u.setXY(i, u.getX(i) * 3, p.getY(i)); } rick.computeVertexNormals(); }
let thatch = null;
const strawed = () => thatch ??= (() => { const map = new T.TextureLoader().load("./chal.jpg"); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; const m = new T.MeshStandardMaterial({ map, roughness: 1 }); m.userData.preserve = true; return m; })();
const wash = 0xf4f0e6, moss = 0x5f8d72;
const tinBounds=new V(6.08,.044,2.74);
const up = new V(0, 1, 0),
  temp = new T.Object3D(),
  basis = new T.Matrix4();
const batches = new Map(),
  cells = [],
  signs = new Map();
let current, range, solid, plain, soil, clay, weave, dark, straw;
// Static plot ranges share one GPU buffer per material/shape. Compact only
// visible ranges, keeping transforms in world space for the physics index.
function put(
  g,
  m,
  c,
  x,
  y,
  z,
  w,
  h,
  d,
  rx = 0,
  ry = 0,
  rz = 0,
  collide = false,
) {
  temp.position.set(x, y, z);
  temp.scale.set(w, h, d);
  if (rx.isQuaternion) temp.quaternion.copy(rx);
  else temp.rotation.set(rx, ry, rz, "YXZ");
  temp.updateMatrix();
  const mat = temp.matrix.clone().premultiply(basis);
  if (collide) {
    const pos = new V(),
      size = new V(),
      q = new T.Quaternion();
    mat.decompose(pos, q, size);
    // The slim collision rails represent full visible bamboo and picket runs.
    const fence=m===plank&&((w===5.64&&d===.05)||(w===.055&&d===16))
    if(fence){size.y=w===5.64?1.25:1.19;pos.y=2+size.y/2}
    solid?.push({ pos, size, q, type:fence?'fence': m === plank ? "wood" : m === soil ? "soil" : "concrete" });
  }
  // Sheets overhead stop nobody but the camera (player/physics.js).
  else if (g === cube && y - h / 2 > 1.5 && [w, h, d].sort((a, b) => a - b)[1] > 0.8) {
    const pos = new V(), size = new V(), q = new T.Quaternion();
    mat.decompose(pos, q, size);
    solid?.push({ pos, size, q, cover: true });
  } else if ((g === tube || g === ball) && m !== foliage && Math.min(w, h, d) > 0.9) {
    // So does a minaret or a stack of straw, which he can walk into.
    const pos = new V(), size = new V(), q = new T.Quaternion();
    mat.decompose(pos, q, size);
    solid?.push({ pos, size, q, cover: true, round: g === ball ? "ball" : "tube" });
  }
  if (!g) return; // Collision-only legacy footprint for the Blender shell.
  const key = m.id + "-" + g.id;
  if (!batches.has(key)) batches.set(key, { m, g, n: 0 });
  const b = batches.get(key);
  b.n++;
  const groups = current.ranges[range];
  if (!groups.has(b)) groups.set(b, []);
  groups.get(b).push([mat, new T.Color(c)]);
}
const box = (m, c, ...args) => put(cube, m, c, ...args);
const block = (m, c, x, y, z, w, h, d) =>
  box(m, c, x, y, z, w, h, d, 0, 0, 0, true);
const post = (m, c, x, y, z, r, h) => put(tube, m, c, x, y, z, r, h, r);
function pole(a, b, r, c, m = plank) {
  const start = new V(...a),
    end = new V(...b),
    v = end.clone().sub(start);
  put(
    tube,
    m,
    c,
    ...start.lerp(end, 0.5),
    r,
    v.length(),
    r,
    new T.Quaternion().setFromUnitVectors(up, v.normalize()),
  );
}
function sign(label, x, y, z, w, h) {
  if (!signs.has(label)) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 104;
    const ctx = canvas.getContext("2d");
    // A board painted by hand, years in the sun and rain.
    const [ground, letters] = [["#20584a", "#e9e4cf"], ["#dcd8c8", "#1d3f75"], ["#d8d3c0", "#8c2a1f"], ["#27486f", "#ece7d3"]][signs.size % 4];
    ctx.fillStyle = ground; ctx.fillRect(0, 0, 512, 104);
    ctx.strokeStyle = letters; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.7; ctx.strokeRect(7, 7, 498, 90); ctx.globalAlpha = 1;
    ctx.fillStyle = letters;
    ctx.font = 'bold 54px "Noto Sans Bengali",sans-serif';
    ctx.textAlign = "center";
    if (label.length > 14) ctx.font = 'bold 42px "Noto Sans Bengali",sans-serif';
    ctx.fillText(label, 256, label.length > 14 ? 67 : 71, 460);
    const luck = (k) => { const v = sin(k * 91.7 + label.length * 13.1) * 43758.5; return v - Math.floor(v); };
    for (let k = 0; k < 46; k++) { const x = luck(k) * 512, l = 20 + 84 * luck(k + 60); ctx.fillStyle = `rgba(62,50,34,${0.03 + 0.07 * luck(k + 9)})`; ctx.fillRect(x, 0, 1 + 5 * luck(k + 30), l); }
    for (let k = 0; k < 26; k++) { ctx.fillStyle = `rgba(96,52,26,${0.16 + 0.3 * luck(k + 5)})`; ctx.beginPath(); ctx.arc(luck(k + 200) * 512, k % 2 ? luck(k + 70) * 9 : 104 - luck(k + 70) * 9, 1 + 4 * luck(k + 90), 0, 7); ctx.fill(); }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    signs.set(label, new T.MeshStandardMaterial({ map, roughness: 0.74 }));
  }
  box(plank, timber, x, y, z, w, h, 0.09);
  put(plane, signs.get(label), 0xffffff, x, y, z + 0.052, w, h, 1);
}
function roof(x, z, y, w, d, c) {
  const rise = w * 0.17,
    span = Math.hypot(w / 2, rise);
  for (let k of [-1, 1]) {
    box(
      sheet,
      c,
      x + (k * w) / 4,
      y + rise / 2,
      z,
      span,
      0.105,
      d,
      0,
      0,
      -k * Math.atan(0.34),
    );
    box(plank, timber, x + (k * w) / 2, y - 0.08, z, 0.11, 0.16, d);
    box(
      plank,
      white,
      x + (k * w) / 4,
      y + rise / 2,
      z + d / 2,
      span,
      0.13,
      0.13,
      0,
      0,
      -k * Math.atan(0.34),
    );
  }
  box(iron, 0xb7afa2, x, y + rise + 0.06, z, 0.23, 0.12, d + 0.1);
  for (const k of [-1, 1]) put(gable, tinWall, 0xb9bcb8, x, y, z + k * (d / 2 - 0.3), w * 0.97, rise, 1);
  // The camera keeps out of the gable as well (see put): in strips, as it narrows.
  for (let i = -5; i <= 5; i++) for (const k of [-1, 1]) {
    const h = rise * (1 - Math.abs(i) / 5.6), pos = new V(), size = new V(), q = new T.Quaternion();
    if (h < 0.8 || y < 1.5) continue;
    temp.position.set(x + (w * i) / 12, y + h / 2, z + k * (d / 2 - 0.3)); temp.scale.set(w / 12 + 0.01, h, 0.1); temp.rotation.set(0, 0, 0, "YXZ"); temp.updateMatrix();
    temp.matrix.clone().premultiply(basis).decompose(pos, q, size);
    solid?.push({ pos, size, q, cover: true });
  }
}
function bench(x, z, w) {
  block(plank, 0xb47a42, x, 0.54, z, w, 0.13, 0.47);
  for (const i of [-1, 1])
    box(plank, timber, x + i * (w / 2 - 0.16), 0.31, z, 0.12, 0.42, 0.38);
}
function pump(x, z) {
  block(lime, 0x999888, x, 0.13, z, 1.45, 0.18, 1.2);
  block(iron, jade, x, 0.83, z, 0.17, 1.25, 0.17);
  post(iron, 0x28564e, x, 1.35, z, 0.25, 0.3);
  pole([x, 1.43, z], [x + 0.59, 1.13, z], 0.05, ink, iron);
  pole([x, 1.17, z], [x, 1.11, z + 0.35], 0.1, jade, iron);
  post(iron, 0x91b6c1, x, 0.39, z + 0.39, 0.36, 0.33);
  post(plain, 0x394c50, x, 0.56, z + 0.39, 0.31, 0.01);
}
// The yard round a house; the house itself comes from structures.js.
// Split bamboo tied to two rails, from a photograph (flora.js).
const panel = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
{ const [x, y, w, h] = TILE.bera, a = panel.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, (x + 2 + a.getX(i) * (w - 4)) / 2048, 1 - (y + 2 + (1 - a.getY(i)) * (h - 4)) / 1024); }
function house(s) {
  const n = s.variant, color = paint[n % paint.length],
    tin = [0xb34d30, 0x69949f, 0xd29661, 0x61766b, 0xc4bba8][n % 5];
  block(packed, 0xd3cebd, 0, -0.015, 4.9, 10, 0.145, 5.6); // he stands on it
  range = 1;
  pump(-5.67, 3.65 + (n % 4) * 0.45);
  for (let a of [-1, 1]) {
    const x = a * 7.66;
    block(plank, timber, x, 0.71, 0, 0.055, 0.07, 16);
    for (let l = -8; l < 9; l += 2)
      post(plank, 0x918444, x, 0.68, l, 0.096, 1.45);
    for (let y of [0.35, 0.77, 1.15])
      pole([x, y, -8], [x, y, 8], 0.075, 0xb19457);
    block(plank, timber, a * 1.7, 0.71, 8.25, 0.15, 1.5, 0.16);
    block(plank, timber, a * 4.68, 0.51, 8.24, 5.64, 0.09, 0.05);
    for (let l = 0; l < 2; l++)
      put(panel, bera, [0xffffff, 0xe9dcc4, 0xd8d2c6][(l + n) % 3], a * (3.3 + l * 2.76), 0, 8.27, 2.8, 1.36 + 0.09 * ((l + n) % 3), 1);
  }
  // Where the neighbours come to watch television the washing hangs further off.
  const off = owners.includes(s.id) ? 1.95 : 0;
  for (let a of [2, 5.4]) post(plank, timber, a + off, 1, 4.44, 0.08, 2.1);
  pole([2 + off, 1.93, 4.44], [5.4 + off, 1.93, 4.44], 0.022, ink);
  for (let j = 0; j < 3; j++)
    put(cloth.g,cloth.m,[0xb89c88,0x536b70,0xc7b99e,0x974c3e][(j+n)%4],
        2.55+off+j*1.05,1.946,4.44,.83+.07*j,.73+.14*((n+j)%3),1)
  // Separate wash hut, with an opening toward the yard.
  const hx = -5.94;
  for (const a of [-1, 1])
    block(sheet, 0xa6b8ac, hx + a * 0.91, 1.14, -7.18, 0.08, 2.4, 2);
  block(sheet, 0xb5a888, hx, 1.14, -8.18, 1.9, 2.4, 0.08);
  box(sheet, tin, hx, 2.42, -7.18, 2.22, 0.1, 2.33, 0.13);
  box(plank, jade, hx + 0.64, 1, -6.19, 0.58, 2, 0.1);
  range = 0;
}
function wheel(x, y, z, r) {
  put(ring, plain, ink, x, y, z, r, r, r);
  for (let j = 0; j < 6; j++)
    box(iron, 0xbbbbba, x, y, z, r * 0.84, 0.018, 0.02, 0, 0, (j * PI) / 6);
}
function cycle(x, z, hood) {
  if(['roadster','rickshaw','van'].includes(new URLSearchParams(location.search).get('transport')))return
  for (let k of [-1, 1]) wheel(x + k * 0.66, 0.41, z, 0.73);
  for (let [u, v, h] of [
    [-0.66, 0.41, 0.91],
    [0.66, 0.41, 0.91],
    [-0.66, 0.41, 0.4],
    [0.66, 0.41, 0.4],
  ]) {
    pole([x + u, v, z], [x + (h > 0.5 ? u * 0.68 : 0), h, z], 0.056, red, iron);
  }
  pole([x - 0.45, 0.91, z], [x + 0.45, 0.91, z], 0.05, red, iron);
  box(plank, ink, x - 0.36, 0.97, z, 0.35, 0.09, 0.23);
  box(iron, ink, x + 0.43, 1.04, z, 0.05, 0.05, 0.64);
  if (hood) {
    block(plank, jade, x - 0.74, 0.78, z, 0.83, 0.46, 1.18);
    box(plain, red, x - 1.08, 1.19, z, 0.14, 0.78, 1.15);
    for (let k of [-1, 1]) {
      wheel(x - 0.77, 0.41, z + 0.63 * k, 0.73);
      post(iron, ink, x - 1.06, 1.45, z + 0.54 * k, 0.045, 1.14);
    }
    box(sheet, 0xf1b439, x - 0.75, 1.96, z, 0.97, 0.12, 1.32, 0.0, 0, -0.13);
  }
}
function shop(s, i) {
  if (i % 3 === 0) {
    block(lime, 0x8c8074, -3.3, 3.24, 4.44, 0.16, 6.6, 0.16);
    box(iron, ink, -2.9, 5.88, 4.44, 1, 0.06, 0.1);
    box(dark, white, -2.5, 5.81, 4.44, 0.41, 0.09, 0.32);
  }
}
// The name of a village by the road, on two posts under a little roof.
function board(s) {
  for (const a of [-1, 1]) block(plank, timber, a * 2.1, 1.35, 0, 0.17, 2.7, 0.17);
  sign(s.label, 0, 2.05, 0.06, 4.4, 0.92);
  roof(0, 0, 2.66, 5, 0.9, red);
}
// Low walls, plastered and whitewashed, with a pillar every few metres.
function lowWall(a) {
  block(plaster, wash, a * 9.9, 0.42, 0, 0.16, 0.94, 20);
  box(plaster, 0xc9c4b4, a * 9.9, 0.91, 0, 0.25, 0.06, 20.1);
  for (let j = 0; j < 6; j++) { box(plaster, wash, a * 9.9, 0.5, -9.9 + j * 3.96, 0.3, 1.12, 0.3); box(plaster, 0xc9c4b4, a * 9.9, 1.08, -9.9 + j * 3.96, 0.38, 0.07, 0.38); }
}
function facility(s) {
  const k = s.kind;
  if (k === "board") return board(s);
  if (k === "bus" || k === "stand") {
    // An open shed: posts out of the wood, rafters, old tin.
    for (let a of [-1, 1]) { block(plank, 0x9a8468, a * 5, 1.57, -2, 0.13, 3.24, 0.13); post(plank, 0x8d7a5e, a * 5, 1.5, -3.6, 0.12, 3.1); post(plank, 0x8d7a5e, a * 5, 1.62, -0.3, 0.12, 3.3); pole([a * 5, 3.0, -3.8], [a * 5, 3.24, -0.1], 0.1, 0x83705a); }
    for (const z of [-3.6, -2, -0.3]) pole([-5.3, 3.02 + (z + 3.6) * 0.06, z], [5.3, 3.02 + (z + 3.6) * 0.06, z], 0.085, 0x83705a);
    box(tinWall, 0xb4b6b0, 0, 3.21, -2, 11, 0.035, 4.2, -0.06);
    sign(civic[k], 0, 3.01, 0.17, 3.2, 0.66);
    if (k === "stand") for (let j = 0; j < 3; j++) cycle(-3 + j * 3, -1, true);
    else {
      bench(-3, -1, 3);
      bench(1.5, -1, 3);
    }
    return;
  }
  const prayer = k === "masjid",
    yard = k === "graves" || k === "eidgah";
  for (let a of [-1, 1]) lowWall(a);
  if (yard) {
    for (let a of [-1, 1]) {
      block(plaster, wash, a * 2, 1.66, 9, 0.36, 3.45, 0.4);
      for (const [y, h, w] of [[0.3, 0.6, 0.48], [2.62, 0.1, 0.46], [3.42, 0.12, 0.54]]) box(plaster, y > 3 ? moss : 0xd9d3c2, a * 2, y, 9, w, h, w + 0.04);
    }
    sign(civic[k], 0, 3.0, 9, 3.6, 0.76);
    if (k === "graves") {
      const luck = (n) => { const v = sin(n * 12.9898 + s.x * 0.37) * 43758.5453; return v - Math.floor(v); };
      for (let a of [-1, 1])
        for (let j = 0; j < 15; j++) {
          const x = a * (2.5 + (j % 3) * 2.76),
            z = -7 + Math.floor(j / 3) * 3.2, n = j + (a > 0 ? 20 : 0), old = luck(n), turn = (luck(n + 50) - 0.5) * 0.12;
          put(null, soil, 0, x, 0.13, z, 2, 0.33, 1.18, 0, 0, 0, true);
          put(heap, soil, old < 0.3 ? 0x8d7a62 : old < 0.7 ? 0x6f6450 : 0x5e5a43, x, 0, z, 2.15, 0.62 - 0.26 * old, 1.25, 0, turn);
          // The older the grave, the more grass is on it.
          for (let i = 0; i < 4 + old * 15; i++) { const u = (luck(n * 31 + i) - 0.5) * 2.2, v = (luck(n * 17 + i + 99) - 0.5) * 1.5, r = Math.min(1, (u / 1.05) ** 2 + (v / 0.6) ** 2); put(turf, agacha, [0xffffe8, 0xe8f0d0, 0xfff4d8][i % 3], x + u, (0.62 - 0.26 * old) * 0.42 * Math.sqrt(1 - r), z + v, 0.62, 0.55 + 0.6 * luck(i + n), 0.62, 0, i * 2.1); }
          // A short concrete post with a black plate for the name.
          post(plaster, 0xb9b4a6, x - 1.12, 0.36, z, 0.1, 0.82);
          if (j % 2) box(plain, 0x15181a, x - 1.05, 0.66, z, 0.02, 0.2, 0.44, 0, turn);
          // Some are fenced with split bamboo, a few are walled and whitewashed.
          if (old > 0.78) { for (const b of [-1, 1]) { box(plaster, wash, x, 0.24, z + b * 0.72, 2.5, 0.52, 0.12); box(plaster, wash, x + b * 1.25, 0.24, z, 0.12, 0.52, 1.56); } }
          else if (old < 0.42) for (const b of [-1, 1]) { put(panel, bera, 0xf2e8d2, x, 0, z + b * 0.8, 2.6, 0.78, 1); put(panel, bera, 0xe6dcc6, x + b * 1.3, 0, z, 1.6, 0.74, 1, 0, PI / 2); }
        }
    } else {
      // The wall to pray towards, a niche in the middle and steps to preach from.
      block(plaster, wash, 0, 1, -9, 19, 2, 0.28);
      box(plaster, moss, 0, 2.03, -9, 19.1, 0.1, 0.38);
      for (let j = 0; j < 9; j++) { const x = -9.2 + j * 2.3; box(plaster, wash, x, 1.12, -9, 0.34, 2.3, 0.42); put(dome, plaster, moss, x, 2.27, -9, 0.42, 0.5, 0.42); }
      box(plaster, wash, 0, 1.6, -9, 3.4, 3.2, 0.36); box(plaster, moss, 0, 3.24, -9, 3.6, 0.12, 0.5);
      for (const a of [-1, 1]) { post(plaster, wash, a * 1.75, 1.9, -9, 0.42, 3.9); post(plaster, moss, a * 1.75, 3.85, -9, 0.56, 0.12); put(dome, plaster, moss, a * 1.75, 3.9, -9, 0.5, 0.9, 0.5); }
      box(plain, 0x50776a, 0, 1.05, -8.81, 1.1, 1.9, 0.03); put(dome, plain, 0x50776a, 0, 1.98, -8.83, 1.1, 1, 0.06);
      for (let j = 0; j < 3; j++) box(plaster, 0xd9d3c2, 1.15, 0.12 + j * 0.2, -8.05 - j * 0.28, 0.9, 0.24 + j * 0.4, 0.3);
      roof(0, -7, 3, 5, 3, 0xa9aba4);
    }
    return;
  }
  block(plaster, wash, 0, 0, -2, 15, 0.27, 12);
  const [coat, colour, leaf] = COATS[k] || COATS.hall;
  block(coat, colour, 0, 2, -8, 15, 4, 0.22);
  for (let a of [-1, 1]) {
    block(coat, colour, a * 7.45, 2, -2, 0.2, 4, 12);
    block(coat, colour, a * 5.64, 2, 2, 3.68, 4, 0.2);
    for (let i = 0; i < 3; i++)
      block(coat, 0xf3efe2, a * (1.54 + i * 2.76), 2, 3.81, 0.32, 4, 0.32);
  }
  // Windows with their steel shutters closed, a sill below and a sunshade above.
  for (const at of [-5.6, -2, 1.6].flatMap((z) => [[-1, 0, z], [1, 0, z]]).concat([-4.9, -1.6, 1.6, 4.9].map((x) => [0, x, 0]))) {
    if (at[0] && at[2] > 1) at[2] = 0.4;
    const side = at[0], bar = (m, c, u, y, out, w, h, t) => side ? box(m, c, side * (7.45 + out), y, at[2] + u, t, h, w) : box(m, c, at[1] + u, y, -8 - out, w, h, t);
    for (const e of [-1, 1]) { bar(iron, leaf, e * 0.36, 2.1, 0.115, 0.69, 1.4, 0.05); bar(iron, leaf, e * 0.36, 2.1, -0.115, 0.69, 1.4, 0.05); for (const y of [1.62, 1.94, 2.26, 2.58]) bar(iron, leaf, e * 0.36, y, 0.15, 0.6, 0.04, 0.03); }
    bar(plaster, 0xe9e4d4, 0, 1.34, 0.15, 1.7, 0.08, 0.2); bar(plaster, 0xe9e4d4, 0, 2.94, 0.3, 1.8, 0.08, 0.5);
  }
  block(plaster, moss, 0, 4.06, -2, 15.52, 0.31, 12.63);
  sign(s.label || civic[k], 0, 3.62, 4.19, 4.4, 0.86);
  if (prayer) {
    put(dome, plaster, 0x6f9c86, 0, 4.2, -2, 7.4, 6.14, 7.4);
    post(iron, 0xb99a58, 0, 7.55, -2, 0.13, 1.4);
    for (let a of [-1, 1]) {
      post(coat, colour, a * 7.14, 4.8, 3, 1.29, 9.68);
      for (let y of [4.34, 8.18, 9.6])
        post(plaster, moss, a * 7.14, y, 3, 1.74, 0.22);
      put(dome, plaster, 0x6f9c86, a * 7.14, 9.7, 3, 1.79, 2.19, 1.79);
    }
    box(carpet, white, 0, 0.142, -2.83, 13.86, 0.03, 8.96);
    box(ahead, white, 0, 0.142, -7.6, 13.86, 0.03, 0.58);
    box(musalla, white, 0, 0.16, -6.9, 0.82, 0.014, 1.38);
  } else {
    roof(0, -2, 4.24, 15.6, 12.7, 0xb0a59a);
    for (let a of [-1, 1])
      for (let j = 0; j < 5; j++) bench(a * 3.4, -5 + j * 1.53, 4.45);
    box(plain, 0x17433b, 0, 1.74, -7.83, 5, 2, 0.11);
  }
}
// Combine a whole patch of stalks into one indexed-by-instance clump.
function crop(type) {
  const p = [],
    uv = [],
    colors = [];
  let seed = 31;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tri = (a, b, c, col) => {
    const tint = new T.Color(col);
    for (const v of [a, b, c]) {
      p.push(...v);
      uv.push(v[0], v[1]);
      colors.push(
        ...tint
          .clone()
          .multiplyScalar(0.48 + 0.72 * v[1])
          .toArray(),
      );
    }
  };
  for (let i = 0; i < (type === 5 ? 6 : 13); i++) {
    const x = rand() - 0.5,
      z = rand() - 0.5,
      h = 0.71 + 0.45 * rand(),
      u = x + 0.13 * (rand() - 0.5);
    const green = [0x7c9b23, 0x638429, 0x538430, 0x478330, 0x6b992c, 0x55852a][
      type
    ];
    tri([x - 0.014, 0, z], [x + 0.014, 0, z], [u, h, z], green);
    tri([x, 0, z - 0.014], [x, 0, z + 0.014], [u, h, z + 0.01], green);
    for (let j = 0; j < 6; j++) {
      const a = rand() * PI * 2,
        b = 0.16 + rand() * 0.43,
        w = type === 3 || type === 4 ? 0.135 : 0.046;
      const X = x + 0.13 * cos(a),
        Z = z + 0.13 * sin(a);
      const A = [X + w * sin(a), b + 0.21, Z - w * cos(a)],
        B = [X - w * sin(a), b + 0.21, Z + w * cos(a)];
      tri([x, b, z], A, B, green);
      tri(
        A,
        B,
        [x + 0.29 * cos(a), b + 0.16 + rand() * 0.19, z + 0.29 * sin(a)],
        green,
      );
    }
    if (type === 2 || type === 0) {
      for (let j = 0; j < 6; j++) {
        const a = j * 2.4,
          d = type === 2 ? 0.055 : 0.027;
        const X = u + cos(a) * d,
          Z = z + sin(a) * d,
          H = h - rand() * 0.11;
        tri(
          [u, H, z],
          [X - d, H + 0.03, Z],
          [X + d, H + 0.06, Z + d],
          j % 2 ? 0xf8c405 : 0xffe143,
        );
        tri(
          [X, H + 0.02, Z - d],
          [X, H + 0.065, Z + d],
          [X + d, H, Z],
          0xeab921,
        );
      }
    }
  }
  const g = new T.BufferGeometry();
  for (const [key, arr, n] of [
    ["position", p, 3],
    ["uv", uv, 2],
    ["color", colors, 3],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(arr, n));
  g.computeVertexNormals();
  return g;
}
const crops = Array.from({ length: 6 }, (_, i) => crop(i));

// Broken earth in worn furrows, 13 by 28 metres.
const tilth = (() => {
  const nx = 52, nz = 64, p = [], uv = [], colors = [], c = new T.Color();
  const n = (i, j) => { const a = sin(i * 127.1 + j * 311.7) * 43758.5; return a - Math.floor(a); };
  const h = (i, j) => (i % nx && j % nz ? 0.035 + 0.03 * sin((i / nx) * 13 * PI * 2.5) + 0.05 * n(i, j) : -0.03);
  const at = (i, j) => [(i / nx - 0.5) * 12.6 + (n(j, i) - 0.5) * 0.1, h(i, j), (j / nz - 0.5) * 28 + (n(i + 9, j) - 0.5) * 0.2];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const t of [[[0, 0], [0, 1], [1, 0]], [[1, 0], [0, 1], [1, 1]]]) {
    const l = 0.75 + 0.35 * n(i * 3 + t[1][0], j * 7 + t[2][1]) + h(i, j) * 2.4;
    for (const [a, b] of t) { p.push(...at(i + a, j + b)); uv.push(0, 0); colors.push(...c.set(0x66523f).multiplyScalar(l).toArray()); }
  }
  const g = new T.BufferGeometry();
  for (const [k, v, m] of [["position", p, 3], ["color", colors, 3], ["uv", uv, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(v, m));
  g.computeVertexNormals();
  return g;
})();

function farm(s, i) {
  block(soil, 0x6f6352, 0, 0, 0, 29, 0.1, 32);
  // Every second farmer has half his land bare, waiting for the plough: there the
  // tiller and the tractor stand (transport/parking.js).
  const bare = fallow(s);
  if (bare) {
    range = 1;
    put(tilth, foliage, 0xffffff, 7.9, 0.05, -1, 1, 1, 1);
    range = 0;
  }
  for (let a of bare ? [-1] : [-1, 1])
    for (let j = 0; j < 9; j++) {
      const x = a * (1.58 + j * 1.41);
      box(soil, 0x5f5545, x, 0.11, -1, 1.19, 0.18, 28);
      range = 1;
      for (let l = 0; l < 37; l++) {
        const z = -14 + l * 0.74,
          h =
            [0.78, 1.7, 0.88, 0.44, 0.38, 2.2][i % 6] *
            (0.9 + 0.1 * sin(l + j));
        put(
          crops[i % 6],
          foliage,
          0xffffff,
          x + 0.06 * sin(j * l),
          0.17,
          z,
          1.04,
          h,
          0.79,
          0,
          l * 2.4 + j,
        );
      }
      range = 0;
      box(plain, 0x637834, x, 0.18, -1, 1.04, 0.08, 27.8);
      put(null, soil, 0, x, 0.11, -1, 1.19, 0.22, 28, 0, 0, 0, true);
    }
  box(iron, 0x3f4537, 0, 0.06, 14.12, 28, 0.04, 0.86);
  for (const e of [-1, 1]) { box(soil, 0x6a5f4c, 0, 0.09, 14.12 + e * 0.52, 28.2, 0.16, 0.26); range = 1; for (let l = 0; l < 26; l++) put(turf, agacha, l % 3 ? 0xf4f6dc : 0xfff2d0, -13.6 + l * 1.08, 0.12, 14.12 + e * (0.6 + 0.12 * sin(l * 5)), 0.9, 0.8 + 0.5 * sin(l * 3) ** 2, 0.9, 0, l * 2.3); range = 0; }
  block(plank, timber, 0, 0.13, 14.12, 2.08, 0.19, 1.45);
  pump(5, 15.6);
  for (let a of [-1, 1]) {
    put(rick, strawed(), a > 0 ? 0xf0dcae : 0xd9c498, a * 9, 0, 15.26, 1.12, 3.05, 1.12, 0, a);
    post(plank, 0x9a8a62, a * 9, 1.7, 15.26, 0.07, 3.5);
    // Nobody walks into the stack: eight sides, four slabs across each other.
    for (let k = 0; k < 4; k++) put(null, soil, 0, a * 9, 1.4, 15.26, 1.94, 2.7, 0.8, 0, (k * PI) / 4, 0, true);
  }
}
// Folded banana blades and separate opposing palm leaflets taper toward the tip.
function frond(feather) {
  const positions = [],
    colors = [],
    uv = [];
  function pt(t, x, h) {
    return [x, 0.54 * t - 0.89 * t * t + h, t];
  }
  function triangle(a, b, c) {
    for (const p of [a, b, c]) {
      positions.push(...p);
      colors.push(0.63 + p[2] * 0.48, 0.7 + p[2] * 0.4, 0.52 + p[2] * 0.41);
      uv.push(p[0], p[2]);
    }
  }
  for (let k = 0; k < 16; k++) {
    const t = k / 16,
      r = t + 0.0625;
    for (const j of [-1, 1]) {
      const edge = (t) =>
        j *
        (0.003 +
          (feather ? 0.14 : 0.21) * Math.pow(Math.max(0, sin(t * PI)), 0.62));
      const a = pt(t, 0, 0),
        b = pt(r, 0, 0),
        c = pt(t + (feather ? 0.11 : 0), edge(t), -0.055 * sin(t * PI));
      const d = pt(r + (feather ? 0.07 : 0), edge(r), -0.055 * sin(r * PI));
      triangle(a, b, c);
      triangle(b, c, d);
    }
  }
  const g = new T.BufferGeometry();
  for (const [k, v, n] of [
    ["position", positions, 3],
    ["color", colors, 3],
    ["uv", uv, 2],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(v, n));
  g.computeVertexNormals();
  return g;
}
const palm = frond(true);
const foliage = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
function garden(s) {
  const n = s.variant,
    tall = n % 3 !== 0,
    x = 5.85,
    z = -6.56,
    h = tall ? 7 + (n % 6) : 2.36;
  const tilt = tall ? 0.43 : 0.06;
  for (let j = 0; j < 5; j++) {
    const p = (t) => [x + tilt * t * t, h * t - 0.08, z];
    pole(
      p(j / 5),
      p((j + 1) / 5),
      (0.28 - j * 0.025) * (tall ? 1 : 1.3),
      tall ? 0xa48a63 : 0x94a247,
    );
  }
  if (!tall) for (const [leaf, tint, pitch, turn, long, wide] of kolagach(n)) put(leaf, kolarong, tint, x + tilt, h - 0.11, z, wide, long, long, pitch, turn);
  else for (let j = 0; j < 13; j++) {
    const l = tall ? 2.76 : 1.88;
    put(
      narikel,
      kolarong,
      j > 11 ? 0xa88a5c : j % 3 ? 0x7f9160 : 0x929c66,
      x + tilt,
      h - 0.11,
      z,
      l,
      l,
      l,
      -0.88 + j * 0.108,
      n + j * 2.4,
    );
  }
  range = 1;
  if (tall)
    for (let j = 0; j < 5; j++)
      put(
        ball,
        plain,
        0x8f9927,
        x + tilt + 0.2 * cos(j),
        h - 0.31,
        z + 0.2 * sin(j),
        0.23,
        0.33,
        0.23,
      );
  for (let j = 0; j < 16; j++) {
    const u = -6.99 + 0.33 * (j % 2),
      v = -4.6 + j * 0.46;
    for (let b of [-1, 1])
      put(
        kolapata[1],
        kolarong,
        j % 2 ? 0x699332 : 0x849a36,
        u,
        0.015,
        v,
        0.54,
        0.6,
        0.72,
        -0.92,
        b + j,
      );
    if (j % 3 === 0)
      put(ball, plain, 0xffb638, u, 0.44, v, 0.093, 0.072, 0.093);
  }
  if (n % 3 === 1) {
    for (let j = 0; j < 7; j++) {
      const t = j * 0.35;
      pole(
        [-6.62, 0.01, 1 + t],
        [-6.67 + 0.34 * sin(j), 4 + j * 0.32, 1 + t],
        0.085,
        0x86872d,
      );
      for (let u = 0; u < 8; u++)
        put(
          kolapata[1],
          kolarong,
          0x739438,
          -6.67,
          2.7 + u * 0.22,
          1 + t,
          0.37,
          0.84,
          1.1,
          -0.5,
          j + u,
        );
    }
  }
  range = 0;
}
function landing() {
  // West bank, north of the central bridge.
  const z = 88,
    x =
      266 +
      41 * sin((z - 244) * 0.008) +
      22 * sin(z * 0.016) -
      18 -
      3 * cos(0.026 * z) -
      1.5 * sin(z * 0.064);
  current = {
    ranges: [new Map(), new Map()],
    sphere: new T.Sphere(new V(x, 2, z), 21),
  };
  cells.push(current);
  basis.makeTranslation(x, 0, z);
  // Maintain the access collider, but blend the edge of the path with the bank.
  const track=soil.clone()
  track.userData.preserve=true
  track.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 localTrack;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalTrack=position.xz;')
    s.fragmentShader='varying vec2 localTrack;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 st=localTrack*vec2(.92,5.2);
    vec4 grit=texture2D(map,st);
    float edge=abs(localTrack.x)+.027*sin(st.y*6.9)+.018*cos(st.y*11.7)+.12*(grit.g-.26);
    if(edge>.48)discard;
    diffuseColor*=grit;
    diffuseColor.rgb*=mix(vec3(.71,.70,.65),vec3(.28,.55,.17),smoothstep(.32,.51,edge));`)
  }
  block(track, 0x8f8470, -5.92, 2.013, 5.94, 2.16, 0.103, 12.15);
  block(plank, timber, -4.78, 2.005, 0, 0.54, 0.2, 2.46);
  for (let j = 0; j < 10; j++)
    block(
      plank,
      0x9a8871,
      -4.34 + j * 0.45,
      2.005 - 0.16 * j,
      0,
      0.453,
      0.2,
      2.46,
    );
  for (let j = 0; j < 20; j++)
    block(
      plank,
      j % 2 ? 0x97866f : 0x8a7a65,
      0.098 + j * 0.34,
      0.54,
      0,
      0.335,
      0.19,
      2.48,
    );
  for (let j = 0; j < 5; j++)
    for (let a of [-1, 1])
      post(plank, timber, j * 1.64, -0.41, a * 1.15, 0.16, 3.3);
  for (let a of [-1, 1])
    pole([3, 1, 1.17], [5.1 + a * 2.56, 3.41, 3], 0.072, 0xba9855);
  for (let j = 0; j < 21; j++) {
    const t = j / 20;
    pole(
      [2.54 + 5.12 * t, 3.41, 3],
      [2.54 + 5.12 * t, 1 - 0.69 * sin(PI * t), 3],
      0.014,
      white,
    );
  }
  for (let j = 0; j < 9; j++)
    pole([2.54, 1 + j * 0.3, 3], [7.66, 1 + j * 0.3, 3], 0.015, white);
  for (let j = 0; j < 23; j++) {
    const a = 2 + j * 0.21,
      b = -4 + sin(j * 4);
    post(plain, 0x518641, a, 0.045, b, 0.41, 0.025);
    if (j % 5 === 0)
      for (let i = 0; i < 7; i++)
        put(
          ball,
          plain,
          0xffcee0,
          a + 0.08 * cos(i),
          0.114,
          b + 0.08 * sin(i),
          0.09,
          0.14,
          0.08,
          0.41,
          i,
        );
  }
}

// A single tuft mesh per instance instead of a draw call per blade.
function tuft() {
  const p = [],
    c = [];
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4,
      r = 0.46 * Math.sqrt(i / 36),
      x = cos(a) * r,
      z = sin(a) * r;
    const dx = 0.031 * sin(a),
      dz = 0.031 * cos(a),
      h = 0.55 + 0.29 * sin(19 * i);
    p.push(x - dx, 0, z + dz, x + dx, 0, z - dz, x * 1.48 + 0.07, h, z * 1.48);
    c.push(0.24, 0.33, 0.15, 0.39, 0.48, 0.24, 0.95, 1, 0.63);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
const grassTuft = tuft();
function doorstep(s, len) {
  const old = range;
  range = 1;
  for (const a of [-1, 1]) {
    for (let j = 1; j < 29; j += 4) {
      const t = j / 29,
        z = 5.1 + (len - 6.7) * t,
        x = a * (1.24 + 0.22 * cos(j * 72 + s.variant));
      if (z < 7.66 || Math.abs(z - 8.24) < 0.2) continue;
      put(
        grassTuft,
        foliage,
        j % 3 ? 0x88a737 : 0x749233,
        x,
        0.01,
        z,
        0.64,
        0.25 + 0.14 * sin(j + s.variant),
        0.53,
        0,
        j,
      );
    }
    for (let j = 1; j < 19; j += 4) {
      const x = a * (1.9 + j * 0.31),
        z = 8.76 + 0.29 * cos(j * 17 + s.variant);
      put(
        grassTuft,
        foliage,
        j % 2 ? 0x929e42 : 0x598324,
        x,
        0.015,
        z,
        0.95,
        0.46 + 0.25 * sin(j * 31),
        0.79,
        0,
        j,
      );
    }
    // Low broad-leaf understory inside the boundary, clear of the gate.
    for (let j = 1; j < 4; j += 2) {
      const x = a * (2.45 + j * 1.35),
        z = 7.73;
      if (s.variant % 4 === 0 && a > 0) continue;
      for (let k = 0; k < 6; k++) {
        const h = 0.58 + 0.28 * sin(k + j + s.variant);
        put(
          kolapata[1],
          kolarong,
          k % 2 ? 0x629334 : 0x438033,
          x,
          0.08,
          z,
          h,
          h,
          h,
          -1.06 + k * 0.09,
          k * 2.4 + j,
        );
      }
    }
  }
  range = old;
}
function verge(s) {
  const v = s.variant;
  range = 1;
  // Cluster grasses between gate and shoulder. Keep the 3.4 m gate clear.
  for (let j = 0; j < 14; j++) {
    const x =
      (j % 2 ? 1 : -1) * (1.95 + 5.59 * (0.5 + 0.5 * sin(j * 128.85 + v)));
    const z = 8.57 + 0.69 * (0.5 + 0.5 * cos(j * 54.7));
    const h = 0.17 + 0.24 * (0.5 + 0.5 * cos(j * 5.04 + v));
    for (let k = 0; k < 3; k++)
      put(
        kolapata[1],
        kolarong,
        k === 2 ? 0xa3b253 : 0x6a892e,
        x,
        0.013,
        z,
        0.17,
        h,
        h,
        -1.12,
        k * 2.08 + v,
      );
    if (!(j % 9))
      put(
        ball,
        plain,
        j % 2 ? white : 0xf2b642,
        x,
        h * 0.8,
        z,
        0.075,
        0.051,
        0.078,
      );
  }
  // Courtyard firewood, drying rack and earthen water jars.
  for (let j = 0; j < 7; j++) {
    const z = -2 + (j % 4) * 0.19;
    pole(
      [-6.22, 0.095 + Math.floor(j / 4) * 0.15, z],
      [-5.24, 0.095 + Math.floor(j / 4) * 0.15, z],
      0.164,
      0x956134,
    );
  }
  if (v % 4 === 0) {
    for (const x of [3.08, 5.46])
      for (const z of [5.32, 7.36])
        block(plank, timber, x, 1.12, z, 0.11, 2.29, 0.11);
    box(sheet, 0x935337, 4.27, 2.29, 6.34, 2.86, 0.093, 2.53, 0.118);
    for (let j = 0; j < 4; j++)
      box(plank, 0x825129, 4.27, 0.29 + j * 0.27, 7.36, 2.39, 0.09, 0.07);
    block(plank, 0xac7b4b, 4.22, 0.23, 5.47, 1.67, 0.47, 0.45);
    box(straw, 0xe0b140, 4.22, 0.49, 5.47, 1.61, 0.09, 0.41);
  }
  range = 0;
}
function utilities() {
  const poles = [];
  for (const s of sites.filter((s) => s.kind === "shop")) {
    const i = Number(s.id.split("-")[1]);
    if (i % 3) continue;
    const x = s.x - 3.3 * cos(s.a) + 4.44 * sin(s.a),
      z = s.z + 3.3 * sin(s.a) + 4.44 * cos(s.a);
    const neighbors = poles
      .filter((p) => p.street === s.street && Math.abs(s.a - p.a) < 0.42)
      .map((p) => ({ ...p, d: Math.hypot(x - p.x, z - p.z) }))
      .sort((a, b) => a.d - b.d);
    poles.push({ street: s.street, x, z, a: s.a });
    const p = neighbors[0];
    if (!p || p.d > 34) continue;
    current = {
      ranges: [new Map(), new Map()],
      sphere: new T.Sphere(new V(x, 7, z), p.d + 1),
    };
    cells.push(current);
    basis.identity();
    for (let line of [0, 0.21]) {
      const pt = (t) => [
        x + (p.x - x) * t,
        8.47 - line - 0.64 * sin(PI * t),
        z + (p.z - z) * t,
      ];
      for (let i = 0; i < 9; i++) pole(pt(i / 9), pt((i + 1) / 9), 0.025, ink);
    }
  }
}

export function districts(scene, materials) {
  ({ plain, soil, clay, weave, dark, straw } = materials);
  packed=yard(soil);cloth=gamcha(materials.time);
  solid = scene.userData.extensionSolids ??= [];
  foliage.onBeforeCompile = (shader) => {
    airUniforms(shader);
    shader.vertexShader =
      airCode +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + airFrond(.6,.05),
      );
    clearView(shader, 'leaf');
  };
  range = 0;
  landing();
  let i = 0,
    j = 0;
  const site = (s, i, j) => {
    current = {
      ranges: [new Map(), new Map()],
      sphere: new T.Sphere(new V(s.x, 4, s.z), Math.hypot(s.w, s.d) / 2 + 3),
    };
    range = 0;
    basis.makeRotationY(s.a).setPosition(s.x, 2, s.z);
    if (s.kind === "home") {
      house(s);
      range = 0;
      garden(s);
      verge(s);
    } else if (s.kind === "shop") shop(s, i);
    else if (s.kind === "farm") farm(s, j);
    else facility(s);
    const len = Math.hypot(s.access[1][0] - s.x, s.access[1][1] - s.z);
    if (s.kind === "home") doorstep(s, len);
    if (s.kind !== "board") block(
      packed,
      0xd6d1c0,
      0,
      0.018, // under the rim of the road, not through it
      (len + s.d * 0.25) / 2,
      s.kind === "shop" ? 5.95 : 2.4,
      0.133,
      len - s.d * 0.25,
    );
    return current;
  };
  // The chairman's house brings its own yard (player/politics/mansion.js).
  for (const s of plan.sites) if (s.kind !== "manor") cells.push(site(s, s.kind === "shop" ? i++ : i, s.kind === "farm" ? j++ : j));
  // Yards out in the country are set up when he comes near and cleared away
  // again far behind him. Only what he can bump into is kept.
  for (const s of outer.sites) {
    const n = Number(s.id.split("-")[1]), cell = { lazy: true, ranges: null, solids: null,
      sphere: new T.Sphere(new V(s.x, 4, s.z), Math.hypot(s.w, s.d) / 2 + 3),
      build() {
        const keep = solid, first = !cell.solids;
        solid = first ? (cell.solids = []) : null;
        cell.ranges = site(s, n, n).ranges;
        for (const h of holes) hew(cell, h);
        solid = keep;
      } };
    cells.push(cell); LAZY.push(cell);
  }
  const others = scene.userData.nearSolids;
  scene.userData.nearSolids = (x, z, add) => {
    others?.(x, z, add);
    for (const c of LAZY) if (!c.handed && Math.hypot(c.sphere.center.x - x, c.sphere.center.z - z) < 84 + c.sphere.radius) {
      if (!c.solids) c.build();
      c.handed = true; c.solids.forEach(add); c.solids.length = 0;
    }
  };
  utilities();
  pondPalms(materials);
  const group = new T.Group();
  group.name = "New neighbourhoods";
  if(kit.Areca){
    const fronds=batches.get(foliage.id+"-"+palm.id);
    if(fronds)batches.set(foliage.id+"-"+kit.Areca.id,{g:kit.Areca,m:foliage,n:fronds.n});
  }
  scene.add(group);
  for(const b of [...batches.values()]){
    const g=b.g.userData.distant
    if(g){
      b.far={g,m:b.m,n:b.n}
      batches.set(b.m.id+'-'+g.id,b.far)
    }
  }
  yards = group;
  for (const b of batches.values()) {
    const extra=b.g===cube ? [kit.Shutter,kit.Galvanized].reduce((sum,g)=>sum+(batches.get(b.m.id+"-"+g?.id)?.n||0),0):0
    raise(b, b.n+extra);
  }
}
let yards;
function raise(b, n) {
  const o = (b.o = new T.InstancedMesh(b.g, b.m, n));
  o.userData.preserve=!!b.m.userData.preserve || b.m===cloth.m;
  o.frustumCulled = false;
  o.castShadow = b.g !== plane;
  o.receiveShadow = true;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  o.setColorAt(0, new T.Color());
  o.instanceColor.setUsage(T.DynamicDrawUsage);
  o.count = 0;
  yards.add(o);
  return o;
}
// Twice the room, with what is in it.
function widen(o) {
  for (const k of ["instanceMatrix", "instanceColor"]) {
    const old = o[k], a = new T.InstancedBufferAttribute(new Float32Array(Math.max(64, old.count * 2) * old.itemSize), old.itemSize);
    a.array.set(old.array); a.setUsage(T.DynamicDrawUsage); o[k] = a;
  }
}
const look = glance(9);
// A piece broken out of a fence or a table (transport/wreck.js): every bar and
// board that runs through the box loses that much of its length, for good.
const holes = [], ends = [new V(), new V()], axis = new V(), inner = new T.Matrix4(), HEWN = new Set([cube, tube]);
function hew(cell, { inv, half, at, reach }) {
  if (!cell.ranges || cell.sphere.center.distanceTo(at) > cell.sphere.radius + reach) return 0;
  let n = 0, colour = null;
  for (const groups of cell.ranges) for (const [b, items] of groups) {
    if (!HEWN.has(b.g)) continue;
    for (let i = items.length; i--; ) {
      const [m, c] = items[i], e = m.elements, l = [0, 4, 8].map((k) => Math.hypot(e[k], e[k + 1], e[k + 2])), k = l.indexOf(Math.max(...l)), L = l[k];
      if (Math.hypot(e[12] - at.x, e[13] - at.y, e[14] - at.z) > L / 2 + reach) continue;
      const thick = [0, 1, 2].filter((j) => j !== k).map((j) => l[j]); if (Math.max(...thick) > 1.3) continue; // a floor or a wall
      axis.set(e[k * 4], e[k * 4 + 1], e[k * 4 + 2]);
      let a = 0, z = 1; ends[0].setFromMatrixPosition(m).addScaledVector(axis, -0.5).applyMatrix4(inv); ends[1].setFromMatrixPosition(m).addScaledVector(axis, 0.5).applyMatrix4(inv);
      for (const s of ["x", "y", "z"]) {
        const p = ends[0][s], d = ends[1][s] - p, h = half[s] + 0.05;
        if (Math.abs(d) < 1e-5) { if (Math.abs(p) > h) z = -1; continue; }
        const u = (-h - p) / d, w = (h - p) / d; a = Math.max(a, Math.min(u, w)); z = Math.min(z, Math.max(u, w));
      }
      if (z - a < 0.02) continue;
      const rest = [[0, a], [z, 1]].filter(([p, q]) => (q - p) * L > 0.14).map(([p, q]) => {
        const t = (p + q) / 2 - 0.5, r = inner.copy(m).clone(), f = r.elements; for (let j = 0; j < 3; j++) { f[12 + j] += axis.getComponent(j) * t; f[k * 4 + j] *= q - p; } return [r, c];
      });
      items.splice(i, 1, ...rest); n += 12; colour ??= "#" + c.getHexString();
    }
  }
  return { n, colour };
}
export function breakAway(pos, half, q) {
  const hole = { inv: new T.Matrix4().compose(pos, q, new V(1, 1, 1)).invert(), half: half.clone(), at: pos.clone(), reach: half.length() }; let n = 0, colour = null;
  for (const cell of cells) { const r = hew(cell, hole); if (r.n) { n += r.n; colour ??= r.colour; } }
  if (n) { holes.push(hole); if (holes.length > 80) holes.shift(); look.soon(); }
  return { n, colour };
}
export function streamDistricts(cam, q) {
  if (!look.ask(cam, q)) return;
  const radius = Math.max((q ? 135 : 86) + 48 * q, cam.position.y * 3);
  // Something new may have come with a yard that was only built to be bumped into.
  for (const b of batches.values()) if (b.o) b.o.count = 0; else if (yards) raise(b, b.n);
  let room = 2; // how many yards may be set up in one frame
  for (const cell of cells) {
    const d = cell.sphere.distanceToPoint(cam.position);
    if (cell.lazy) {
      if (cell.ranges && d > radius + 160) cell.ranges = null;
      if (!cell.ranges) {
        if (cam.position.y > 90 || d > Math.min(radius, 230) || (d > 60 && room < 1)) continue;
        cell.build(); room--; look.soon();
        for (const b of batches.values()) if (!b.o) raise(b, b.n);
      }
    }
    if (d > radius || (d > 40 && !look.frustum.intersectsSphere(cell.sphere)))
      continue;
    const near=d < 34 + q * 9
    for (let l = 0; l < (near ? 2 : 1); l++) {
      for (const [b, items] of cell.ranges[l]) {
        // Reduce the distant draw to the same bounding volume as the joinery.
        const proxy=!near && (b.g===kit.Shutter||b.g===kit.Galvanized)
        const o = b.far && !near ? b.far.o : b.g===palm && near && kit.Areca ? batches.get(b.m.id+"-"+kit.Areca.id).o : proxy ? batches.get(b.m.id+"-"+cube.id).o : b.o;
        for (const [m, c] of items) {
          if (o.count >= o.instanceMatrix.count) widen(o);
          o.setMatrixAt(o.count, proxy && b.g===kit.Galvanized ? basis.copy(m).scale(tinBounds) : m);
          o.setColorAt(o.count++, c);
        }
      }
    }
  }
  for (const { o } of batches.values()) {
    if (!o) continue;
    o.visible = o.count > 0;
    if (!o.visible) continue;
    for (const attr of [o.instanceMatrix, o.instanceColor]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, o.count * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
}
// Slender areca groups above the high-water line. Protect paths, gardens and farm lots.
function pondPalms({ponds,bank,height,trees,bark}) {
  let seed = 4319
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const stems = []
  for(const [cx,cz,w,h] of ponds) for(let i=0;i<49;i++) {
    const a=i*2.39996,
      r=1+.067*sin(3*a)+.042*sin(7*a+cx)+(5.5+rnd()*4)/Math.min(w,h),
      x=cx+cos(a)*w*r,z=cz+sin(a)*h*r,y=height(x,z)
    if(sin(a*4+cx)<-.35 || bank(x,z)<5 || y<1.88 || Math.abs(x)>492 || Math.abs(z)>492) continue
    const free=clearance(x,z)
    if(!free(x,z)||!Array.from({length:8},(_,k)=>free(x+2*cos(k*PI/4),z+2*sin(k*PI/4))).every(Boolean))continue
    if(trees.some(t=>Math.hypot(x-t.x,z-t.z)<7)||stems.some(t=>Math.hypot(x-t.x,z-t.z)<11))continue
    stems.push({x,z})
    const H=10+rnd()*7,lean=.2+.6*rnd()
    current={ranges:[new Map(),new Map()],sphere:new T.Sphere(new V(x,y+H/2,z),H/2+3)}
    cells.push(current)
    basis.makeRotationY(a).setPosition(x,y-.13,z)
    range=0
    const pt=t=>[-lean*t*t,H*t,0]
    for(let j=0;j<7;j++)pole(pt(j/7),pt((j+1)/7),.22-.013*j,j===6?0x899451:0x9d968a,bark)
    solid.push({pos:new V(x,y+1.38,z),size:new V(.22,2.82,.22),q:new T.Quaternion(),type:'wood'})
    for(let j=0;j<15;j++){
      let size=2.04+.88*rnd()
      put(narikel,kolarong,j>11?0xa88a5c:[0x7f9160,0x6d8452,0x929c66][j%3],...pt(1),size*1.35,size*1.25,size*1.3,-1.04+.107*j+.15*rnd(),2.4*j+a)
    }
    range=1
    for(let j=1;j<31;j++)put(tube,bark,0x958878,...pt(j/36),.23-j*.0025,.023,.23-j*.0025)
  }
  basis.identity()
  range=0
}
