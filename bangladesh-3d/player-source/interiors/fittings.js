import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import kit from "./Workshop.glb?url";
import { plank } from "../market";
import { product, shops } from "../player/goods";
const half = Math.PI / 2,
  cache = new Map();
const labels = [
  "চাল ও ডাল",
  "গরম চা",
  "তাজা সবজি",
  "দেশি মাছ",
  "মৌসুমি ফল",
  "চালের আড়ত",
  "পোশাক",
  "সেলাই",
  "ওষুধ",
  "রূপালী সেলুন",
  "ভাত ও মাছ",
  "মিষ্টি",
  "সাইকেল মেরামত",
  "মোবাইল সেবা",
  "যন্ত্রপাতি",
  "খাতা ও কলম",
  "বীজ ও সার",
  "ফুচকা",
];
function compile(file) {
  for (const source of file.scene.children) {
    source.updateMatrixWorld(true);
    if (source.name === "Shears") {
      cache.set(source.name, source);
      continue;
    }
    const groups = new Map(),
      result = new T.Group();
    source.traverse((o) => {
      if (!o.isMesh) return;
      const list = groups.get(o.material) || [];
      list.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
      groups.set(o.material, list);
    });
    for (const [mat, parts] of groups) {
      if (["Teak", "OiledTimber"].includes(mat.name)) {
        mat.map = plank.map;
        mat.normalMap = plank.normalMap;
        mat.roughnessMap = plank.roughnessMap;
      }
      const geometry = mergeGeometries(parts);
      geometry.computeBoundingSphere();
      const m = new T.Mesh(geometry, mat);
      m.castShadow = m.receiveShadow = true;
      result.add(m);
      parts.forEach((g) => g.dispose());
    }
    cache.set(source.name, result);
  }
}
const cardCache = new Map();
function lettering(text) {
  if (!cardCache.has(text)) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f1deb2";
    ctx.fillRect(0, 0, 512, 128);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#93372b";
    ctx.strokeRect(7, 7, 498, 114);
    ctx.fillStyle = "#173d37";
    ctx.textAlign = "center";
    ctx.font = "bold 73px sans-serif";
    ctx.fillText(text, 256, 88, 466);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    cardCache.set(
      text,
      new T.Mesh(
        new T.PlaneGeometry(1, 0.25),
        new T.MeshStandardMaterial({ map, roughness: 0.88 }),
      ),
    );
  }
  return cardCache.get(text).clone();
}
const floors = new Map();
function finishFloor(group, branch, floor, trade) {
  const key = trade + ":" + branch;
  if (!floors.has(key)) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d"),
      tint = trade === 9 ? ["#b9b7a1", "#7e908b"] : ["#cec6b0", "#bab5a6"];
    ctx.fillStyle = "#5a5549";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = tint[(i + j) % 2];
        ctx.fillRect(i * 128 + 1, j * 128 + 1, 126, 126);
      }
    for (let i = 1; i < 14000; i++) {
      ctx.fillStyle = i % 3 ? "rgba(42,31,22,.11)" : "rgba(250,246,217,.27)";
      ctx.fillRect((i * 113.61) % 512, (i * i * 13.471) % 512, (i % 4) + 1, 2);
    }
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    const w = branch ? 5.76 : 6.1,
      d = branch ? 6.3 : 5.86;
    map.repeat.set(w / 1.48, d / 1.48);
    const tile = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshStandardMaterial({
        map,
        bumpMap: map,
        bumpScale: 0.004,
        roughness: 0.71,
      }),
    );
    tile.receiveShadow = true;
    tile.rotation.x = -Math.PI / 2;
    tile.position.set(0, floor, branch ? -1.54 : -0.27);
    floors.set(key, tile);
  }
  group.add(floors.get(key).clone());
}

function furnish(b) {
  const group = new T.Group(),
    walls = [],
    objects = [];
  b.g.add(group);
  const base = b.branch ? 0.138 : b.i === 0 ? 0.229 : 0.196;
  const tiled = [6, 8, 9, 11].includes(b.i);
  const tileDepth = 0.048;
  const floor = tiled ? base + tileDepth : base;
  if (tiled) {
    finishFloor(group, b.branch, floor, b.i);
    walls.push([
      new T.Vector3(0, floor - tileDepth / 2, b.branch ? -1.54 : -0.27),
      b.branch ? 5.76 : 6.1,
      tileDepth,
      b.branch ? 6.3 : 5.86,
    ]);
  }
  const z = b.branch ? -2.33 : b.i === 0 ? -0.47 : -1.47;
  const x = b.i === 0 && !b.branch ? -0.62 : -1.49;
  function place(o, name, X, Y, Z, yaw = 0) {
    o.position.set(X, Y + floor, Z);
    o.rotation.y = yaw;
    o.name = name + "-" + b.serial + "-" + objects.length;
    group.add(o);
    objects.push(o);
    return o;
  }
  const add = (name, ...args) => place(cache.get(name).clone(), name, ...args);
  const stock = (i, j, ...args) =>
    place(product(shops[i].goods[j]), "sample-" + i + "-" + j, ...args);
  function block(x, y, z, w, h, d) {
    walls.push([new T.Vector3(x, floor + y, z), w, h, d]);
  }
  function counter() {
    add("Vanity", x, 0, z);
    block(x, 0.47, z, 1.84, 0.944, 0.55);
    place(
      lettering(labels[b.i]),
      "plaque",
      x,
      0.788,
      z + 0.306,
    ).scale.setScalar(0.67);
  }
  const top = 0.944;
  function jar(dx, label) {
    add("Jar", x + dx, top, z);
    place(
      lettering(label),
      "label",
      x + dx,
      top + 0.084,
      z + 0.075,
    ).scale.setScalar(0.119);
  }
  function food(i, j, offset, n = 3) {
    add("Basket", x + offset, top, z);
    for (let k = 0; k < n; k++) {
      const a = (k * 2 * Math.PI) / n;
      stock(
        i,
        j,
        x + offset + 0.101 * Math.cos(a),
        top + 0.064,
        z + 0.101 * Math.sin(a),
        a,
      ).scale.setScalar(0.87);
    }
  }
  if (b.i !== 9 && b.i !== 6) counter();
  switch (b.i) {
    case 9: {
      const back = b.branch ? -4.69 : -3.197;
      add("Chair", 0, 0, back + 1.63, Math.PI);
      block(0, 0.395, back + 1.63, 0.63, 0.79, 0.54);
      add("Vanity", 0, 0, back + 0.302);
      block(0, 0.47, back + 0.302, 1.84, 0.944, 0.55);
      add("Lamp", 0, 2.285, back + 0.052);
      add("Comb", -0.19, top, back + 0.46, 0.16);
      add("Bin", 1.23, 0, back + 0.89);
      add("Frame", 0, 1.005, back + 0.045);
      b.mirrorAnchor = place(new T.Group(), "mirror", 0, 1.575, back + 0.081);
      b.shears = add("Shears", 0.39, top + 0.006, back + 0.47, -0.24);
      for (let j = 0; j < 3; j++)
        stock(9, 0, -0.74 + j * 0.161, top, back + 0.22).scale.setScalar(
          0.81 + j * 0.09,
        );
      add("Jar", 0.68, top, back + 0.19);
      place(lettering("রূপালী সেলুন"), "sign", 0, 2.42, back + 0.025);
      break;
    }
    case 0:
      add("Scale", x - 0.63, top, z);
      add("Eggs", x - 0.215, top, z);
      add("Till", x + 0.53, top, z);
      stock(0, 2, x + 0.101, top, z);
      for (let j = 0; j < 2; j++) {
        add("Grain", x - 0.59 + j * 0.445, 0, z + 0.51);
      }
      break;
    case 1:
      add("Stove", x - 0.61, top, z);
      add("Kettle", x - 0.61, top + 0.155, z);
      for (let j = 0; j < 3; j++)
        add("Cup", x - 0.223 + j * 0.155, top, z + 0.123);
      add("Spoon", x - 0.121, top, z - 0.073);
      jar(0.35, "চা");
      jar(0.55, "চিনি");
      jar(0.75, "দুধ");
      add("Bin", x - 0.93, 0, z + 0.56);
      add("Bench", x, 0, z + 1.07);
      block(x, 0.224, z + 1.07, 1.52, 0.448, 0.35);
      break;
    case 2:
    case 4:
      food(b.i, 0, -0.62);
      food(b.i, 1, 0);
      food(b.i, 2, 0.62);
      break;
    case 3:
      for (const dx of [-0.64, -0.13]) {
        add("Tray", x + dx, top, z);
        for (let j = 0; j < 2; j++)
          stock(3, j, x + dx, top + 0.052, z + 0.126 * j - 0.063).rotation.x =
            -half;
      }
      add("Scale", x + 0.59, top, z);
      break;
    case 5:
      add("Scale", x + 0.56, top, z);
      for (let j = 0; j < 3; j++) add("Grain", x - 0.7 + j * 0.435, top, z);
      break;
    case 6:
      add("Rack", x, 0, z);
      block(x, 0.83, z, 1.48, 1.66, 0.55);
      add("Bench", x, 0, z + 1);
      block(x, 0.224, z + 1, 1.52, 0.448, 0.35);
      for (let j = 0; j < 3; j++)
        stock(6, j, x - 0.47 + j * 0.48, 0.448, z + 1);
      break;
    case 7:
      add("Machine", x, top, z);
      add("Shears", x + 0.56, top + 0.006, z);
      stock(7, 1, x - 0.61, top, z);
      break;
    case 8:
      add("Dispensary", x - 0.25, top, z);
      add("Clipboard", x + 0.425, top, z, 0.12);
      for (let j = 0; j < 3; j++)
        add("Bottle", x + 0.721, top, z + (j - 1) * 0.14);
      break;
    case 10:
    case 17:
      add("Pot", x - 0.62, top, z);
      add("Tray", x - 0.12, top, z);
      add("Spoon", x + 0.215, top, z);
      if (b.i === 10) {
        add("Cup", x + 0.566, top, z);
        stock(0, 6, x + 0.76, top, z);
      } else food(17, 0, 0.62);
      break;
    case 11:
      for (const dx of [-0.59, 0, 0.59]) {
        add("Tray", x + dx, top, z);
        for (let j = 0; j < 6; j++)
          stock(
            11,
            dx === 0 ? 1 : 0,
            x + dx + 0.101 * ((j % 3) - 1),
            top + 0.009,
            z + (j < 3 ? -0.05 : 0.05),
          ).scale.setScalar(0.62);
      }
      break;
    case 12:
      add("Hammer", x - 0.55, top, z);
      add("Pump", x + 0.58, top, z);
      add("Rail", x, 2.35, z - 0.175);
      for (let j = 0; j < 2; j++)
        add("Tyre", x - 0.433 + j * 0.86, 1.707, z - 0.175);
      break;
    case 13:
      for (let j = 0; j < 6; j++)
        add("Handset", x - 0.74 + 0.16 * j, top, z, 0.09 * j);
      add("Till", x + 0.58, top, z);
      break;
    case 14:
      for (let j = 0; j < 3; j++)
        add("Hammer", x - 0.64 + j * 0.41, top, z, 0.26 * j);
      add("Pump", x + 0.6, top, z);
      break;
    case 15:
      for (let j = 0; j < 6; j++) add("Ledger", x - 0.7 + j * 0.275, top, z);
      break;
    case 16:
      add("Spade", x + 0.64, 0, z + 0.41);
      stock(16, 1, x - 0.58, top, z);
      add("Scale", x + 0.12, top, z);
      break;
  }
  if ([0, 1, 13, 17].includes(b.i)) {
    const height = b.branch ? 2.71 : b.i === 0 ? 2.99 : 3.15;
    const rackZ = b.branch ? 1.37 : b.i === 0 ? 1.55 : 2.44;
    add("Rail", -0.93, height - 0.51, rackZ);
    for (let j = 0; j < 8; j++) {
      const sample =
        b.i === 13
          ? stock(13, j % 2, -1.67 + j * 0.209, height - 0.722, rackZ)
          : stock(
              j % 2,
              j % 2 ? 5 : 8,
              -1.67 + j * 0.209,
              height - 0.775,
              rackZ,
            );
      sample.rotation.z = 0.035 * Math.sin(j + b.serial);
    }
  }
  group.updateWorldMatrix(true, true);
  b.fitted = { group, walls, objects, colliders: [] };
}
export function workshops(stalls, ph, s) {
  let load, mirror;
  const q = new T.Quaternion();
  function update() {
    for (const b of stalls) {
      const d = b.g.position.distanceTo(s.p);
      if (d < 19 && !b.fitted) {
        if (!load)
          load = new GLTFLoader()
            .setMeshoptDecoder(MeshoptDecoder)
            .loadAsync(kit)
            .then(compile)
            .catch((e) => console.error("Shop kit", e));
        if (cache.size) furnish(b);
      }
      if (!b.fitted) continue;
      const { walls, group, colliders } = b.fitted;
      group.visible = d < 16;
      if (d < 10 && !colliders.length) {
        for (const [p, w, h, l] of walls) {
          const a = group.localToWorld(p.clone());
          colliders.push(
            ph.world.createCollider(
              R.ColliderDesc.cuboid(w / 2, h / 2, l / 2)
                .setTranslation(a.x, a.y, a.z)
                .setRotation(group.getWorldQuaternion(q)),
            ),
          );
        }
      }
      if (d > 13 && colliders.length)
        for (const c of colliders.splice(0)) ph.world.removeCollider(c, true);
      if (b.mirrorAnchor && d < 5.5) {
        if (!mirror)
          mirror = new Reflector(new T.PlaneGeometry(1.628, 1.019), {
            textureWidth: 512,
            textureHeight: 320,
            multisample: 0,
            clipBias: 0.003,
            color: 0xbabdc0,
          });
        if (mirror.parent !== b.mirrorAnchor) b.mirrorAnchor.add(mirror);
        mirror.visible = true;
      } else if (mirror && mirror.parent === b.mirrorAnchor)
        mirror.visible = false;
    }
  }
  return update;
}
