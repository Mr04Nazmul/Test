import owners from './televisions.json';
// Houses and shops modelled in Blender (village_kit.py). Every unit is a set of
// meshes, one per material, drawn as instances and streamed round the camera.
import * as T from "three";
import { purono } from "./purono.js";
import { phone, shared } from "./lean.js";
import { glance } from "./sight.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const V = T.Vector3, texture = (url, ...rep) => {
  const map = shared(new T.TextureLoader().load(url), url + " unturned");
  map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 4;
  map.flipY = false;
  return map;
};
export const units = {}, info = {};
const make = (o, K = T.MeshLambertMaterial) => {
  const m = new K({ vertexColors: true, side: T.DoubleSide, ...o });
  m.userData.preserve = true;
  return m;
};
export const materials = {};
if (typeof document !== "undefined") {
  for (const n of ["wood", "tin", "plaster", "bera", "thatch", "clay"]) materials[n] = make({ map: texture("./village/" + n + ".jpg") });
  materials.limewash = make({ map: materials.plaster.map });
  materials.joinery = make({ map: materials.wood.map });
  materials.brick = make({ map: texture("./market/brickc.jpg") });
  materials.label = make({ map: texture("./village/labels.jpg"), alphaTest: 0 });
  materials.paint = make({});
  materials.grain = make({});
  materials.cloth = make({});
  materials.metal = make({ specular: 0x777770, shininess: 38 }, T.MeshPhongMaterial);
  materials.mirror = make({ specular: 0xffffff, shininess: 90, emissive: 0x20282b }, T.MeshPhongMaterial);
  materials.glass = make({ transparent: true, opacity: 0.3, depthWrite: false }, T.MeshPhongMaterial);
  materials.net = make({ transparent: true, opacity: 0.35, depthWrite: false });
  materials.glow = new T.MeshBasicMaterial({ color: 0xffb765, toneMapped: false });
  // Lit by sun and sky alone, without the reflections the other materials have.
  for (const [k, m] of Object.entries(materials)) if (k !== "glow") m.color.setScalar({ tin: 2.3, wood: 2.1, joinery: 2, clay: 1.75, thatch: 1.7, bera: 1.6, brick: 1.6, plaster: 1.55, limewash: 1.55, metal: 1.6 }[k] || 1.35);
  for (const k of ["plaster", "limewash", "brick", "tin", "clay", "thatch"]) purono(materials[k], k);
  // Low sun drew a pattern like scales on the straw: only its underside throws the shadow.
  materials.thatch.shadowSide = T.BackSide;
  // Grains of rice and lentils, woven sacking: too fine for a picture, so a pattern.
  const pattern = (m, code) => {
    m.onBeforeCompile = (s) => {
      s.vertexShader = "varying vec2 cloth;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ncloth=uv;");
      s.fragmentShader = "varying vec2 cloth;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + code);
    };
    m.customProgramCacheKey = () => code.length + "cloth";
  };
  pattern(materials.grain, "vec2 g=floor(cloth*46.);float n=fract(sin(dot(g,vec2(12.9,78.2)))*43758.5);float f=1.-smoothstep(.2,.9,fwidth(cloth.x*46.));diffuseColor.rgb*=1.+f*(n*.62-.31);");
  pattern(materials.cloth, "vec2 g=cloth*220.;float f=1.-smoothstep(.2,.7,fwidth(g.x)+fwidth(g.y));diffuseColor.rgb*=1.+f*.16*(sin(g.x*6.283)*sin(g.y*6.283))-.05*sin(cloth.y*31.+sin(cloth.x*9.));{float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),n=.5+.25*sin(cloth.x*7.3+2.*sin(cloth.y*4.1))+.25*sin(cloth.y*11.+1.7*sin(cloth.x*13.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(1.08,1.,.86),.24+.26*n)*(.66+.36*n);}");
  new T.FileLoader().setResponseType("json").load("./village/kit.json", (d) => Object.assign(info, d));
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load("./village/kit.glb", ({ scene }) => {
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const name = o.userData.name.split(".")[0], kind = o.material.name;
      // Quantised positions carry their scale in the node; fold it in.
      const g = o.geometry, unit = g.clone();
      const p = g.attributes.position, out = new Float32Array(p.count * 3), v = new V();
      for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(out, i * 3);
      unit.setAttribute("position", new T.BufferAttribute(out, 3));
      unit.computeBoundingSphere();
      (units[name] ??= []).push({ g: unit, kind });
    });
    dress();
  });
}
// What every house has gathered in the years since it was built, and what one
// still sees of it from the far side of the pond: a slab over each window, the
// pillars in the walls, a tank and bare iron on the roof, a pipe; laths on tin
// and bamboo. The windows are where the kit has them.
function dress() {
  const box = (w, h, d, x, y, z, c = 0.8, turnY = 0) => {
    const g = new T.BoxGeometry(w, h, d).rotateY(turnY).translate(x, y, z), n = g.attributes.position.count, p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < n; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) * 0.35, p.getY(i) * 0.35);
    g.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => (Array.isArray(c) ? c[i % 3] : c)), 3)); return g;
  };
  const tube = (r, h, x, y, z, c, k = 10) => { const g = new T.CylinderGeometry(r, r, h, k).translate(x, y, z), n = g.attributes.position.count; g.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => c[i % 3]), 3)); return g; };
  const WINDOWS = [[-3.5, -1.5, 1], [3.5, -1.5, 1], [-3.5, -4, 1], [3.5, -4, 1], [-1.65, -5.4, 0]];
  const add = (names, kind, parts) => { const g = mergeGeometries(parts.map((p) => p.toNonIndexed())); g.computeBoundingSphere(); for (const n of names) units[n]?.push({ g, kind }); };
  for (const [house, floors, roof] of [["HomePucca", 1, 3.1], ["HomeTwo", 2, 5.8], ["HomeSemi", 1, 0]]) {
    const wall = [], dark = [];
    for (let f = 0; f < floors; f++) {
      for (const [x, z, side] of WINDOWS) wall.push(side ? box(0.46, 0.07, 1.36, x + Math.sign(x) * 0.27, 2.46 + f * LIFT, z) : box(1.5, 0.07, 0.46, x, 2.46 + f * LIFT, z - 0.29));
    }
    const top = roof ? roof - 0.1 : 2.75;
    for (const [x, z] of [[-3.56, -5.46], [3.56, -5.46], [0.35, -5.46], [-3.56, -2.75], [3.56, -2.75]]) wall.push(box(0.26, top - 0.25, 0.26, x, 0.25 + (top - 0.25) / 2, z, 0.72));
    add([house, house + "Far"], "plaster", wall);
    dark.push(tube(0.05, top, 2.4, top / 2, -5.6, [0.3, 0.3, 0.29], 6));
    if (roof) {
      dark.push(tube(0.55, 1.05, 2.3, roof + 0.72, -4.2, [0.035, 0.037, 0.04], 14), tube(0.2, 0.12, 2.3, roof + 1.3, -4.2, [0.03, 0.03, 0.035], 10), box(1.3, 0.2, 1.3, 2.3, roof + 0.1, -4.2, 0.3));
      for (const x of [-3.7, 3.7]) for (const z of [-5.6, 1.85]) for (const k of [-1, 1]) dark.push(tube(0.012, 0.85, x + k * 0.05, roof + 0.9, z + k * 0.04, [0.2, 0.1, 0.06], 4));
    }
    add([house, house + "Far"], "paint", dark);
  }
  // On the shops' roofs lies what keeps the tin down and what nobody took away. All of
  // it rests on the roof as it is modelled.
  const ray = new T.Raycaster(), down = new V(0, -1, 0), topOf = (unit, x, z) => {
    let y = 0;
    for (const { g, kind } of units[unit] || []) if (kind === "tin" || kind === "plaster") {
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })); ray.set(new V(x, 9, z), down);
      for (const h of ray.intersectObject(m)) y = Math.max(y, h.point.y);
    }
    return y;
  };
  for (const shop of ["ShopTin", "ShopBrick"]) {
    const bamboo = [], loads = [];
    for (const [z, x, l] of [[-3.3, -0.2, 6.1], [-2.5, 0.3, 5.6], [-0.9, -0.3, 5.9]]) { const y = Math.max(topOf(shop, x - l / 3, z), topOf(shop, x + l / 3, z)); if (y) bamboo.push(tube(0.04, l, 0, 0, 0, [0.3, 0.21, 0.1], 6).rotateZ(Math.PI / 2).rotateY(0.02 * (z + 2)).translate(x, y + 0.045, z)); }
    for (const [x, z, a] of [[-2.6, -2.9, 0.3], [-1.1, -3.4, 1.2], [0.7, -2.9, 0.1], [2.3, -3.3, 0.7], [-2.1, -0.7, 0.5], [0.2, -0.6, 1.4], [1.9, -1.1, 0.2]]) { const y = topOf(shop, x, z); if (y) loads.push(box(0.25, 0.08, 0.12, x, y + 0.05, z, [0.13, 0.035, 0.02], 0)); }
    { const x = 1.2, z = -2.75, y = topOf(shop, x, z); if (y) loads.push(new T.TorusGeometry(0.24, 0.085, 7, 16).rotateX(-Math.PI / 2 + 0.33).translate(x, y + 0.1, z)); }
    for (const g of loads) if (!g.attributes.color) g.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.03), 3));
    if (bamboo.length) add([shop, shop + "Far"], "wood", bamboo);
    if (loads.length) add([shop, shop + "Far"], "paint", loads);
  }
  {
    const Y = topOf("ShopPucca", 0.4, -1.4) || 3.1, stuff = [], timber = [], sacks = [];
    stuff.push(tube(0.5, 0.95, 2.1, Y + 0.78, -2.9, [0.035, 0.037, 0.04], 14), tube(0.18, 0.1, 2.1, Y + 1.3, -2.9, [0.03, 0.03, 0.035], 10));
    for (const e of [-0.36, 0.36]) stuff.push(box(0.24, 0.3, 1.1, 2.1 + e, Y + 0.15, -2.9, [0.12, 0.035, 0.02]));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) stuff.push(box(0.24, 0.07, 0.115, -2.3 + i * 0.26 + j * 0.12, Y + 0.04 + j * 0.075, -3.1 + 0.02 * ((i * 7 + j) % 3), [0.15 - 0.03 * ((i + j) % 3), 0.042, 0.024]));
    stuff.push(tube(0.025, 3.6, 0.4, Y + 0.04, -3.45, [0.2, 0.21, 0.2], 6).translate(-0.4, -Y - 0.04, 3.45).rotateZ(Math.PI / 2).translate(0.4, Y + 0.04, -3.45));
    for (let i = 0; i < 4; i++) timber.push(box(2.3 - 0.2 * i, 0.05, 0.13, -1.3 + 0.1 * i, Y + 0.015 + 0.05 * (i >> 1), -0.75 + 0.17 * (i % 2), 0.2, 0.05 * i));
    for (const [x, z, a] of [[0.6, -1.9, 0.4], [1.05, -1.75, 1.1], [0.8, -1.5, 0.2]]) sacks.push((() => { const g = new T.SphereGeometry(0.27, 9, 6).scale(1.35, 0.42, 0.8); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * Math.sin(p.getX(i) * 23 + z * 9) * Math.sin(p.getZ(i) * 19 + x * 7); p.setXYZ(i, p.getX(i) * k, Math.max(-0.06, p.getY(i) * k), p.getZ(i) * k); } g.computeVertexNormals(); } g.rotateY(a).translate(x, Y + 0.05, z); g.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: g.attributes.position.count * 3 }, (_, i) => [0.115, 0.083, 0.05][i % 3]), 3)); return g; })());
    add(["ShopPucca", "ShopPuccaFar"], "paint", stuff); add(["ShopPucca", "ShopPuccaFar"], "wood", timber); add(["ShopPucca", "ShopPuccaFar"], "paint", sacks);
  }
  // Tin and bamboo are nailed to a frame that shows outside.
  const laths = [];
  for (const y of [0.55, 1.05, 2.62]) laths.push(box(7.1, 0.07, 0.05, 0, y, -5.45, 0.34), box(0.05, 0.07, 5.4, -3.55, y, -2.7, 0.34), box(0.05, 0.07, 5.4, 3.55, y, -2.7, 0.34));
  for (const x of [-3.52, -1.2, 1.2, 3.52]) laths.push(box(0.12, 2.6, 0.1, x, 1.5, -5.46, 0.28));
  for (const x of [-3.54, 3.54]) laths.push(box(0.1, 2.6, 0.12, x, 1.5, -2.75, 0.28));
  add(["HomeTin", "HomeTinFar", "HomeBera", "HomeBeraFar"], "wood", laths);
  mudHouse(topOf, box, tube, add);
}

// The house of mud: the flowers painted by the door have half worn off; straw hangs
// ragged from the eaves, and split bamboo holds the roof down against the storms.
function mudHouse(topOf, box, tube, add) {
  const lot = (i, k = 0) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (const part of units.HomeMud || []) if (part.kind === "paint") {
    const g = part.g.index ? part.g.toNonIndexed() : part.g, p = g.attributes.position, c = g.attributes.color, keep = { position: [], normal: [], color: [] };
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, flower = p.getZ(i) < 0.24 && y > 0.6;
      const worn = 0.5 + 0.3 * Math.sin(x * 9 + y * 5) + 0.35 * Math.sin(y * 7.3 - x * 3);
      if (flower && (c.getX(i) > 1.8 * c.getY(i) || lot(i) < 0.18 + 0.6 * worn)) continue;
      for (let k = i; k < i + 3; k++) {
        keep.position.push(p.getX(k), p.getY(k), p.getZ(k)); keep.normal.push(g.attributes.normal.getX(k), g.attributes.normal.getY(k), g.attributes.normal.getZ(k));
        const f = flower ? 0.5 : 1; keep.color.push(c.getX(k) * f, c.getY(k) * f * (flower ? 0.93 : 1), c.getZ(k) * f * (flower ? 0.82 : 1));
      }
    }
    const n = new T.BufferGeometry(); for (const [k, a] of Object.entries(keep)) n.setAttribute(k, new T.Float32BufferAttribute(a, 3)); n.computeBoundingSphere(); part.g = n;
  }
  const roof = units.HomeMud?.find((o) => o.kind === "thatch"); if (!roof) return;
  // Where the roof ends, below: measured on the roof itself.
  const at = roof.g.attributes.position, low = (x, front) => { let y = 9, z = 0; for (let i = 0; i < at.count; i++) if (Math.abs(at.getX(i) - x) < 1.1 && (front ? at.getZ(i) > -1 : at.getZ(i) < -4.5) && at.getY(i) < y + 0.02) { if (at.getY(i) < y - 0.02 || (front ? at.getZ(i) > z : at.getZ(i) < z)) { y = Math.min(y, at.getY(i)); z = at.getZ(i); } } return [y, z]; };
  const pos = [], nor = [], col = [], uv = [];
  for (const front of [true, false]) for (let i = 0; i < 760; i++) {
    const x = -3.96 + 7.92 * (i + lot(i, 1)) / 760, [y, z] = low(Math.max(-3, Math.min(3, x)), front), e = front ? 1 : -1;
    if (y > 8) continue;
    const l = 0.03 + 0.12 * lot(i, 2) ** 2, w = 0.004 + 0.009 * lot(i, 3), lean = (lot(i, 4) - 0.5) * 0.09, t = 0.10 + 0.2 * lot(i, 5);
    pos.push(x - w, y + 0.06, z - 0.01 * e, x + w, y + 0.06, z - 0.01 * e, x + lean, y - l, z + 0.05 * e * lot(i, 6)); for (let k = 0; k < 3; k++) { nor.push(0, 0.5, 0.86 * e); col.push(t, t * 0.86, t * 0.62); uv.push(0, 0); }
  }
  const fringe = new T.BufferGeometry(); fringe.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); fringe.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); fringe.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  fringe.computeBoundingSphere(); units.HomeMud.push({ g: fringe, kind: "paint" });
}

// ---- the village's houses and shops ---------------------------------------
import layout from "./layout.json" with { type: "json" };
import { sites as plots, OLD } from "./land.js";
import { shops as trades } from "./trades.js";
import { yards } from "./grove.js";
const TINTED = new Set(["tin", "limewash", "joinery", "cloth"]);
const HOMES = ["HomeTin", "HomeBera", "HomeSemi", "HomeMud", "HomePucca", "HomeTwo"];
const LIFT = 2.73; // from one floor to the next
// Where the front wall stands on the plot, and the kitchen beside it.
export const FRONT = { main: 2.9, parcel: 0.7, shop: 2.9, branch: 1.7 };
export const homes = [], stores = [], lamps = [];
const places = [], pools = new Map(), up = new V(0, 1, 0), one = new V(1, 1, 1);
const sheetTone = [0xfffaf0, 0xf2eee4, 0xe2e4e2, 0xdab8a4, 0xfaf6ec], wallTone = [0xffffff, 0xd2e6dc, 0xf6e2b8, 0xd6e4f0, 0xf3d6c4, 0xe9efc9], doorTone = [0x9c2f2a, 0x8f2a2a, 0xa63a30, 0x7d2624, 0x9c2f2a, 0x4f7f74], clothTone = [0xffffff, 0xd8c89a, 0xc4664a, 0x7fae72, 0xb7a0c8];
const color = (h) => new T.Color(h);
function put(unit, far, matrix, range, tint) {
  const at = new V().setFromMatrixPosition(matrix), p = { unit, far, matrix, at, range, tint, sphere: new T.Sphere(at.clone().add(new V(0, 2.6, 0)), 6.4), shown: true };
  places.push(p); return p;
}
function walls(unit, matrix, out) {
  const turn = new T.Quaternion().setFromRotationMatrix(matrix);
  for (const [x, y, z, w, h, d, a, type, tilt = 0] of info[unit]?.solids || [])
    out.push({ pos: new V(x, y, z).applyMatrix4(matrix), size: new V(w, h, d), q: turn.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(tilt, a, 0, "YXZ"))), type });
  const mesh = cover(unit);
  if (mesh) out.push({ pos: new V().setFromMatrixPosition(matrix), q: turn, cover: mesh });
}
// Roofs, awnings and gables that nobody can bump into: only the camera minds them
// (player/physics.js). Taken from the shape a house has from afar.
const SHEETS = new Set(["tin", "thatch", "bera", "limewash", "plaster", "brick", "clay", "cloth"]), covers = {};
function cover(unit) {
  if (unit in covers) return covers[unit];
  const at = [];
  for (const { g, kind } of (/^(Home|Shop|Kitchen)/.test(unit) && (units[unit + "Far"] || units[unit])) || []) if (SHEETS.has(kind)) {
    const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, v = (i) => (ix ? ix.getX(i) : i);
    for (let i = 0; i < n; i += 3) if (p.getY(v(i)) + p.getY(v(i + 1)) + p.getY(v(i + 2)) > 5.7) for (let k = 0; k < 3; k++) at.push(p.getX(v(i + k)), p.getY(v(i + k)), p.getZ(v(i + k)));
  }
  return (covers[unit] = at.length ? new Float32Array(at) : null);
}
const mark = (unit, name) => info[unit]?.marks[name] || [];
const frame = (x, z, a, dx, dz, y = 2) => new T.Matrix4().makeRotationY(a).setPosition(x + dx * Math.cos(a) + dz * Math.sin(a), y, z - dx * Math.sin(a) + dz * Math.cos(a));
const seat = ([x, y, z, a], m, yaw, chair) => Object.assign(new V(x, y, z).applyMatrix4(m), { a: a + yaw, chair });
function lamp(id, matrix, at, kind) {
  const l = { id, kind, pos: new V(...at).applyMatrix4(matrix), on: null };
  l.matrix = new T.Matrix4().setPosition(l.pos); lamps.push(l); return l;
}
export function settle(scene) {
  const out = (scene.userData.extensionSolids ??= []);
  // Out in the country they are worked out when he comes near.
  const later = [], near = scene.userData.nearSolids;
  const solids = (unit, m) => { const x = m.elements[12], z = m.elements[14]; Math.max(Math.abs(x), Math.abs(z)) < OLD ? walls(unit, m, out) : later.push({ x, z, unit, m }); };
  scene.userData.nearSolids = (x, z, add) => {
    near?.(x, z, add);
    for (const l of later) if (!l.done && Math.hypot(l.x - x, l.z - z) < 96) { l.done = true; const list = []; walls(l.unit, l.m, list); list.forEach(add); }
  };
  const sites = [
    ...layout.buildings.filter((b) => b.type === "home").map((b, i) => ({ id: b.id, x: b.x, z: b.z, a: (b.rotation * Math.PI) / 180, n: i, front: FRONT.main, kitchen: [5.3, -5.7] })),
    ...plots.filter((b) => b.kind === "home").map((b) => ({ id: b.id, x: b.x, z: b.z, a: b.a, n: b.variant, front: FRONT.parcel, kitchen: [6.1, -2.4] })),
    // The farmers' yards by the roads (gohal.js): a house of mud, right of the cow shed.
    ...yards.map((y, i) => ({ id: "gohal-" + i, x: y.x + 4.65 * Math.cos(y.a), z: y.z - 4.65 * Math.sin(y.a), a: y.a, n: 3 + 6 * (i * 7 + 1), front: -0.75, kitchen: null })),
  ];
  for (const b of sites) {
    const kind = HOMES[b.n % 6], m = frame(b.x, b.z, b.a, 0, b.front), pick = (list, k = 1) => color(list[Math.floor(b.n / 6 + k) % list.length]);
    const tint = { tin: kind === "HomeSemi" ? color(0xffffff) : pick(sheetTone), limewash: pick(wallTone, b.n % 6), joinery: pick(doorTone, b.n % 5) };
    put(kind, kind + "Far", m, 1, tint); solids(kind, m, out);
    if (b.kitchen) { const km = frame(b.x, b.z, b.a, ...b.kitchen); put("Kitchen", null, km, 0.55); solids("Kitchen", km, out); }
    if (owners.includes(b.id)) { info.Television ??= { solids: [[1.75, 0.86, 0.62, 1, 1.1, 0.56, 0, "wood"], [4.02, 2.7, -0.4, 0.08, 5.4, 0.08, 0, "wood"]], marks: {} }; solids("Television", m, out); }
    const glow = put(null, "Glow", m, 1); glow.window = true;
    const home = { id: b.id, kind, benches: mark(kind, "bench").map((q) => Object.assign(seat(q, m, b.a), { wall: true })), front: b.front, matrix: m, a: b.a, x: m.elements[12], z: m.elements[14], floors: [] };
    for (let f = 0; f < (kind === "HomeTwo" ? 2 : 1); f++) {
      const fm = m.clone().setPosition(m.elements[12], 2 + f * LIFT, m.elements[14]), room = (b.n + (b.n >> 3) + f) % 2 ? "RoomB" : "RoomA", id = b.id + (f ? ".2" : "");
      put(room, null, fm, 0.42); solids(room, fm, out);
      const light = lamp(id, fm, mark(room, "bulb")[0] || [0, 2.3, -2.4], "home");
      if (!f) glow.lamp = light;
      const leaves = [["LeafL", -0.5, 1], ["LeafR", 0.5, -1]].map(([unit, x, s]) => { const p = put(unit, null, new T.Matrix4(), 1, tint); p.side = s; p.hinge = [x, 0.32, -0.05]; return p; });
      const floor = { id, home, matrix: fm, lamp: light, room, leaves, angle: 0, goal: 0, open: false, y: 2 + f * LIFT + 0.32,
        door: new V(0, 0.32, 0).applyMatrix4(fm), beds: mark(room, "bed").map(([x, y, z], i) => { const out = x < 0 ? (i || room === "RoomA" ? 1.07 : 1.02) : -0.845; // The head lies at the back wall; he sits down beside the middle, clear of the bedposts.
          return { p: new V(x + (x < 0 ? (room === "RoomA" ? 0.345 : 0.32) : 0), y, z).applyMatrix4(fm), side: new V(x + out, 0.32, z + 0.42).applyMatrix4(fm), a: b.a, face: b.a + (Math.sign(out) * Math.PI) / 2 }; }),
        chairs: mark(room, "chair").map((q) => seat(q, fm, b.a, true)), inverse: fm.clone().invert() };
      swing(floor, 0); home.floors.push(floor);
    }
    homes.push(home);
  }
  const branches = plots.filter((b) => b.kind === "shop");
  const all = layout.buildings.filter((b) => b.id.startsWith("shop")).map((b) => ({ id: b.id, x: b.x, z: b.z, a: (b.rotation * Math.PI) / 180, front: FRONT.shop }))
    .concat(branches.map((b) => ({ id: b.id, x: b.x, z: b.z, a: b.a, front: FRONT.branch })));
  all.forEach((b, serial) => {
    const branch = serial >= 17, k = serial - 17, type = branch ? [1, 0, 3, 2, 4, 5, 8, 10, 9, 7, 13, 12, 16, 17][k % 14] : serial;
    // Cloth and phones are kept behind masonry, tea and vegetables under tin.
    const kind = [0, 1, 0, 0, 1, 0, 2, 1, 2, 0, 1, 2, 0, 2, 1, 1, 1, 0][type], shell = ["ShopTin", "ShopBrick", "ShopPucca"][(kind + (branch && k > 13 ? 1 : 0)) % 3];
    const m = frame(b.x, b.z, b.a, 0, b.front), fit = "Fit" + type;
    put(shell, shell + "Far", m, 1, { tin: color(sheetTone[serial % 5]), cloth: color(clothTone[serial % 5]) }); put(fit, null, m, 0.62); solids(shell, m, out); solids(fit, m, out);
    if (type === 1) { const [x, y, z] = mark(fit, "kettle")[0]; b.kettle = put("Kettle", null, m.clone().multiply(new T.Matrix4().makeRotationY(0.4).setPosition(x, y, z)), 0.5); }
    stores.push({ ...b, marks: info[fit]?.marks || {}, benches: ["bench", "chair"].flatMap((n) => mark(fit, n).map((q) => seat(q, m, b.a, n === "chair"))), serial, branch, type, shell, matrix: m, inverse: m.clone().invert(), name: trades[type][branch ? 1 + (k >= 14 ? 1 + (Math.floor(k / 14) - 1) % 2 : 0) : 0], lamp: lamp(b.id, m, mark(shell, "bulb")[0], "shop") });
  });
  for (const b of stores) b.title = b.name.split("|")[0];
  signs(scene);
  for (const p of places) for (const u of [p.unit, p.far]) if (u) { const n = pools.get(u)?.n || 0; pools.set(u, { n: n + 1 }); }
  const light = info.HomeTin ? new T.SphereGeometry(0.042, 12, 9).scale(1, 1.2, 1) : null;
  units.BulbOn = [{ g: light, kind: "lit" }]; units.BulbOff = [{ g: light, kind: "dull" }];
  materials.lit = new T.MeshBasicMaterial({ color: 0xffe2a4, toneMapped: false }); materials.dull = new T.MeshLambertMaterial({ color: 0xd8d6cc });
  for (const u of ["BulbOn", "BulbOff"]) pools.set(u, { n: lamps.length });
  const group = new T.Group(); group.name = "Village houses"; scene.add(group);
  for (const [name, pool] of pools) {
    const far = name.endsWith("Far"), limit = far || /Bulb|Glow/.test(name) ? pool.n : Math.min(pool.n, /Leaf/.test(name) ? 40 : 14);
    const at = new T.InstancedBufferAttribute(new Float32Array(limit * 16), 16).setUsage(T.DynamicDrawUsage);
    pool.limit = limit; pool.at = at; pool.count = 0; pool.meshes = [];
    for (const { g, kind } of units[name] || []) {
      const o = new T.InstancedMesh(g, materials[kind], 0); o.instanceMatrix = at; o.userData.preserve = true; o.userData.kind = kind;
      o.frustumCulled = false; o.visible = false; o.matrixAutoUpdate = false;
      o.castShadow = !["glass", "net", "label", "mirror", "glow", "lit", "dull", "grain"].includes(kind) && !/Fit|Room/.test(name) && !(far && kind === "joinery");
      o.receiveShadow = !["glow", "lit"].includes(kind);
      if (TINTED.has(kind) && /^(Home|Shop|Leaf)/.test(name)) o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(limit * 3).fill(1), 3).setUsage(T.DynamicDrawUsage);
      if (kind === "glass" || kind === "net") o.renderOrder = 3;
      group.add(o); pool.meshes.push(o);
    }
  }
}
const turn = new T.Matrix4();
/** Swing the two leaves of a door to an angle, 0 shut. */
export function swing(floor, angle) {
  if (Math.abs(angle - floor.angle) > 1e-4) look.soon();
  floor.angle = angle;
  for (const p of floor.leaves) {
    p.matrix.copy(floor.matrix).multiply(turn.makeRotationY(p.side * angle).setPosition(...p.hinge));
    p.at.setFromMatrixPosition(p.matrix); p.sphere.center.copy(p.at).y += 1; p.sphere.radius = 1.5;
  }
}
// All names painted on one sheet, so all the boards are one draw.
function signs(scene) {
  const names = [...new Set(stores.map((s) => s.name))], rows = Math.ceil(names.length / 2), W = 768, H = 110;
  const canvas = document.createElement("canvas"); const small = phone ? 0.6 : 1; canvas.width = W * 2 * small; canvas.height = H * rows * small;
  const ctx = canvas.getContext("2d"); ctx.scale(small, small); const ground = ["#0b5a4f", "#1b4478", "#a3271a", "#5b2f6d", "#c07a10", "#173a24"], ink = ["#ffe9a8", "#ffffff", "#ffe34d"];
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const paint = () => names.forEach((name, i) => {
    const x = (i % 2) * W, y = Math.floor(i / 2) * H, [title, line] = name.split("|");
    const shade = ctx.createLinearGradient(0, y, 0, y + H); shade.addColorStop(0, ground[i % 6]); shade.addColorStop(1, ground[(i + 1) % 6] + "cc");
    ctx.fillStyle = "#222"; ctx.fillRect(x, y, W, H); ctx.fillStyle = shade; ctx.fillRect(x, y, W, H);
    ctx.strokeStyle = "#f3c74a"; ctx.lineWidth = 5; ctx.strokeRect(x + 7, y + 7, W - 14, H - 14);
    ctx.fillStyle = "#0008"; ctx.font = '800 56px "Baloo Da 2","Noto Sans Bengali",sans-serif'; ctx.fillText(title, x + W / 2 + 3, y + 45, W - 60);
    ctx.fillStyle = ink[i % 3]; ctx.fillText(title, x + W / 2, y + 42, W - 60);
    ctx.font = '600 24px "Noto Sans Bengali",sans-serif'; ctx.fillStyle = "#fff"; ctx.fillText(line, x + W / 2, y + 87, W - 60);
  });
  paint();
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  document.fonts?.ready.then(() => { paint(); map.needsUpdate = true; });
  const pos = [], uv = [], index = [], normal = [];
  stores.forEach((s, k) => {
    const [y, z] = { ShopTin: [3.02, 0.196], ShopBrick: [3.06, 0.246], ShopPucca: [3.2, 0.596] }[s.shell], i = names.indexOf(s.name), u = (i % 2) / 2, v = 1 - (Math.floor(i / 2) + 1) / rows, n = new V(0, 0, 1).transformDirection(s.matrix);
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(...new V((a - 0.5) * 4.98, y + (b - 0.5) * 0.69, z).applyMatrix4(s.matrix).toArray()); uv.push(u + a / 2, v + b / rows); normal.push(...n.toArray()); }
    index.push(4 * k, 4 * k + 1, 4 * k + 2, 4 * k, 4 * k + 2, 4 * k + 3);
  });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new T.Float32BufferAttribute(normal, 3)); g.setIndex(index);
  const o = new T.Mesh(g, new T.MeshLambertMaterial({ map })); o.name = "Shop signs"; o.userData.preserve = true; o.frustumCulled = false;
  const holder = new T.Group(); holder.name = "Shop signs"; holder.add(o); scene.add(holder);
}
const look = glance(7), frustum = look.frustum, pool3 = [];
export const bright = (l, night) => (l.on ?? (night && l.dim !== true));
let night = false;
export const nightfall = (v) => { night = v; };
export const dark = () => night;
export function streamStructures(cam, q, scene) {
  if (!look.ask(cam, q)) return;
  for (const p of pools.values()) p.count = 0;
  const eye = cam.position, near = 27 + 7 * q, reach = Math.max(150 + 55 * q, eye.y * 3.2);
  const add = (name, matrix, tint) => {
    const pool = pools.get(name); if (!pool || pool.count >= pool.limit) return;
    matrix.toArray(pool.at.array, pool.count * 16);
    if (tint) for (const o of pool.meshes) { const c = o.instanceColor && tint[o.userData.kind]; if (o.instanceColor) (c || white).toArray(o.instanceColor.array, pool.count * 3); }
    pool.count++;
  };
  for (const p of places) {
    if (p.hidden) continue;
    const d = p.sphere.center.distanceTo(eye) - p.sphere.radius * 0.6;
    if (d > reach || (d > 9 && !frustum.intersectsSphere(p.sphere))) continue;
    if (p.window) { if (d > near * 0.42 && bright(p.lamp, night)) add("Glow", p.matrix); continue; }
    if (d < near * p.range) add(p.unit, p.matrix, p.tint);
    else if (p.far) add(p.far, p.matrix, p.tint);
  }
  for (const l of lamps) if (l.pos.distanceToSquared(eye) < 34 * 34) add(bright(l, night) ? "BulbOn" : "BulbOff", l.matrix);
  for (const pool of pools.values()) {
    pool.at.clearUpdateRanges(); pool.at.addUpdateRange(0, pool.count * 16); if (pool.count) pool.at.needsUpdate = true;
    for (const o of pool.meshes) { o.count = pool.count; o.visible = pool.count > 0; if (o.instanceColor && pool.count) o.instanceColor.needsUpdate = true; }
  }
  // The nearest three lamps that are burning really shine.
  if (!pool3.length) for (let i = 0; i < 3; i++) { const l = new T.PointLight(0xffc477, 0, 9, 1.5); pool3.push(l); scene.add(l); }
  const lit = lamps.map((l) => [l.pos.distanceToSquared(eye), l]).filter(([d, l]) => d < 1300 && bright(l, night)).sort((a, b) => a[0] - b[0]);
  pool3.forEach((l, i) => {
    const on = lit[i]?.[1] || (!i && !night && lamps.find((l) => l.pos.distanceToSquared(eye) < 16));
    // By day the light of the open door fills a room.
    const lamp = on && bright(on, night); l.intensity = on ? (night ? 9 : lamp ? 6 : 3.4) : 0; l.color.setHex(on && !lamp ? 0xe6ecf5 : 0xffc477);
    // Kept in the scene even when dark: adding a light makes every shader anew.
    if (on) l.position.copy(on.pos);
  });
}
const white = new T.Color(1, 1, 1);
