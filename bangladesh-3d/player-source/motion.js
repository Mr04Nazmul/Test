import {wind} from './wind.js'
import * as T from "three";
import { scene, V, smoke, rand } from "./world.js";
import { weather, shower, uniforms } from "./sky.js";
import { rainfall } from "./rainfall.js";
let c = document.createElement("canvas");
c.width = c.height = 64;
let ctx = c.getContext("2d"),
  g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
g.addColorStop(0, "white");
g.addColorStop(1, "transparent");
ctx.fillStyle = g;
ctx.fillRect(0, 0, 64, 64);
let map = new T.CanvasTexture(c);
let wisps = [];
for (let i = 0; i < 5400; i++) rand(); // what comes after stays as it was
const pour = rainfall(scene);
let birds = [];
for (let i = 0; i < 24; i++) {
  let o = new T.Group(),
    small = i >= 10;
  let mat = new T.MeshBasicMaterial({
    color: small ? 0xffc35b : 0x312626,
    side: T.DoubleSide,
  });
  for (let side of [-1, 1]) {
    let wing = new T.BufferGeometry();
    wing.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [0, 0, -0.14, side * 0.42, 0.06, 0, side * 0.57, 0, 0.24, 0, 0, 0.14],
        3,
      ),
    );
    wing.setIndex([0, 1, 2, 0, 2, 3]);
    o.add(new T.Mesh(wing, mat));
  }
  if (small) o.scale.setScalar(0.135);
  birds.push(o);
  scene.add(o);
}
export function animate(t, cam) {
  if (!wisps.length)
    for (let p of smoke)
      for (let j = 0; j < 14; j++) {
        let o = new T.Sprite(
          new T.SpriteMaterial({ map, transparent: true, depthWrite: false }),
        );
        scene.add(o);
        wisps.push({ o, p, j });
      }
  for (let { o, p, j } of wisps) {
    let a = (t * 0.118 + j / 14) % 1;
    o.position
      .copy(p)
      .add(
        new V(
          wind.x * a * (4 + 14 * a) + 0.28 * Math.sin(12 * a + t),
          6 * a * (1 - 0.55 * wind.strength),
          wind.z * a * (4 + 14 * a) + 0.3 * Math.cos(t + a * 8),
        ),
      );
    o.scale.setScalar(0.7 + 3 * a);
    o.material.opacity = (1 - a) * 0.37;
  }
  birds.forEach((o, i) => {
    let small = i >= 10,
      a = t * (small ? 1 : 0.19) + i * 0.23;
    o.position.set(
      small ? -11 + 4 * Math.sin(a) : 10 + 39 * Math.sin(a),
      small
        ? 2.9 + 0.46 * Math.sin(t * 3 + i)
        : 18 + i * 0.56 + Math.sin(a * 3),
      small ? 9 + 6 * Math.cos(a + i) : -50 + 19 * Math.cos(a) + i,
    );
    o.rotation.y = -a - 1.57;
    o.children[0].rotation.z = Math.sin(t * (small ? 23 : 5) + i) * 0.64;
    o.children[1].rotation.z = -o.children[0].rotation.z;
  });
  pour(t, cam, weather === "Rain" ? .8 : weather === "Cycle" ? shower.k : 0, uniforms.power.value);
}
