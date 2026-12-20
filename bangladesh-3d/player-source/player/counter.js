import * as T from "three";
import { plank, iron } from "../market.js";

const fronts = new Map();
const strip = new T.PlaneGeometry();
const frame = new T.BoxGeometry();

// One shared Bengali strip per shop type, registered to the live counter slots.
export function dressCounter(group, type, goods, satellite) {
  if (!satellite && type === 0) return; // Grocery has a different wraparound counter.
  const width = satellite ? 3.8 : 3.67,
    x = satellite ? -0.77 : -0.91;
  const top = satellite ? 1.185 : 1.1125,
    z = satellite ? 1.25 : 2.38;
  const depth = satellite ? 0.92 : 0.89;
  if (!fronts.has(type)) {
    const sheet = document.createElement("canvas");
    sheet.width = 2048;
    sheet.height = 96;
    const ctx = sheet.getContext("2d");
    ctx.fillStyle =
      [
        "#723629",
        "#885222",
        "#295c35",
        "#205370",
        "#4e5d24",
        "#836136",
        "#284566",
        "#553553",
        "#176660",
      ][type] || "#523728";
    ctx.fillRect(0, 0, 2048, 96);
    ctx.font = 'bold 57px "Noto Sans Bengali",sans-serif';
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe9b4";
    const pitch = 2048 / goods.length;
    goods.forEach(({ label }, i) => {
      ctx.fillText(
        label.replaceAll("-", " "),
        (i + 0.5) * pitch,
        65,
        pitch - 18,
      );
      if (i) ctx.fillRect(i * pitch, 18, 3, 60);
    });
    const map = new T.CanvasTexture(sheet);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    fronts.set(type, new T.MeshStandardMaterial({ map, roughness: 0.82 }));
  }
  const trim = new T.Mesh(strip, fronts.get(type));
  trim.position.set(x, top - 0.088, z + depth / 2 + 0.004);
  trim.scale.set(width, 0.171, 1);
  group.add(trim);
  if (![2, 3, 4, 11, 17].includes(type)) return;
  // Open slatted produce bins or stainless fish dividers. The counter is the base.
  const pieces = [];
  for (let i = 0; i <= goods.length; i++)
    pieces.push([
      x - width / 2 + (i * width) / goods.length,
      top + 0.039,
      z,
      0.016,
      0.078,
      depth - 0.042,
    ]);
  for (const sign of [-1, 1])
    for (const h of [0.014, 0.055])
      pieces.push([
        x,
        top + h,
        z + sign * (depth / 2 - 0.011),
        width,
        0.025,
        0.018,
      ]);
  const mesh = new T.InstancedMesh(
    frame,
    type === 3 ? iron : plank,
    pieces.length,
  );
  const mat = new T.Matrix4();
  pieces.forEach(([a, b, c, w, h, d], i) =>
    mesh.setMatrixAt(i, mat.makeScale(w, h, d).setPosition(a, b, c)),
  );
  group.add(mesh);
}
