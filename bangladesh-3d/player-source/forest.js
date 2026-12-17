import {canopyModels} from "./delta.js"
import {rise} from './nature.js'
import * as T from "three";
import stock from "./grove.js";
const groups = [], temp = new T.Object3D(), color = new T.Color();
export function prepareForest(scene,clock){
  canopyModels(scene,clock,stock,groups)
}
const mvp = new T.Matrix4(),
  frustum = new T.Frustum(),
  sphere = new T.Sphere();
export function streamForest(cam, q) {
  cam.updateMatrixWorld();
  frustum.setFromProjectionMatrix(
    mvp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
  );
  const { x, y, z } = cam.position;
  const high = [7, 12, 18, 23, 28][q],
    mid = 34 + q*10;
  for (let { trees, parts, level, metrics, detail } of groups) {
    let n = 0;
    for (let t of trees) {
      const d = Math.hypot(x - t.x, z - t.z, y - 5);
      const near=T.MathUtils.smoothstep(d,high*.76,high*1.24)
      const weight=detail?(level===0?1-near:near*(1-T.MathUtils.smoothstep(d,mid*.74,mid))):1
      if (!weight ||
        (!detail && level>=0 && (d < high ? 0 : d < mid ? 1 : 2) !== level) ||
        d > Math.max(250 + q * 41, y * 3.5)
      )
        continue;
      sphere.center.set(t.x, 2 + rise(t.x,t.z) + t.height * 0.5, t.z);
      sphere.radius = t.radius + t.height * 0.56;
      if (y < 500 && d > 14 && (detail||d>85) && !frustum.intersectsSphere(sphere)) continue;
      let s = t.height / metrics.height;
      temp.position.set(t.x, 1.94 + rise(t.x,t.z) - metrics.min[1] * s, t.z);
      temp.scale.setScalar(s);

      temp.rotation.y = t.rotation;
      temp.updateMatrix();
      color.setRGB(
        0.82 + 0.16 * Math.sin(t.z),
        0.98 + 0.18 * Math.cos(t.x),
        weight,
      );
      for (let { batch, source } of parts) {
        batch.setMatrixAt(n, mvp.multiplyMatrices(temp.matrix, source));
        batch.setColorAt(n, color);
      }
      n++;
    }
    for (let { batch } of parts) {
      batch.visible = n > 0;
      batch.count = n;
      if (n) {
        batch.instanceMatrix.needsUpdate = true;
        batch.instanceColor.needsUpdate = true;
      }
    }
  }
}
