import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import stock from "./planting.json";
import shape from "./shapes.json";
const glb = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const groups = [],
  temp = new T.Object3D(),
  color = new T.Color();
export function prepareForest(scene, clock) {
  for (let asset of [...new Set(stock.map((t) => t.asset))]) {
    let trees = stock.filter((t) => t.asset === asset);
    for (let level = 0; level <= 2; level++) {
      let id = asset + "-" + level + ".glb";
      glb.load("./library/" + id, ({ scene: root }) => {
        root.updateMatrixWorld();
        const parts = [];
        root.traverse((o) => {
          if (!o.isMesh) return;
          const m = o.material;
          if (m.alphaTest) {
            m.side = T.DoubleSide;
            m.alphaTest = 0.26;
            m.onBeforeCompile = (s) => {
              s.uniforms.foliageTime = clock;
              s.vertexShader =
                "uniform float foliageTime;\n" +
                s.vertexShader.replace(
                  "#include <project_vertex>",
                  `#include <project_vertex>
       float bendWave=sin(1.36*foliageTime+instanceMatrix[3].x+position.y*6.);
       mvPosition.xyz+=(viewMatrix*vec4(.034*bendWave,.012*bendWave,0.,0.)).xyz;
       gl_Position=projectionMatrix*mvPosition;`,
                );
              s.fragmentShader = s.fragmentShader.replace(
                "#include <opaque_fragment>",
                `#if NUM_DIR_LIGHTS > 0
        outgoingLight+=diffuseColor.rgb*directionalLights[0].color*.075*max(0.,-dot(normal,directionalLights[0].direction));
        #endif
        #include <opaque_fragment>`,
              );
            };
          }
          const batch = new T.InstancedMesh(o.geometry, m, trees.length);
          batch.name = "stand/" + id + "/" + m.name;
          batch.count = 0;
          batch.frustumCulled = false;
          batch.castShadow = level < 2;
          batch.receiveShadow = true;
          if (m.alphaTest)
            batch.customDepthMaterial = new T.MeshDepthMaterial({
              depthPacking: T.RGBADepthPacking,
              map: m.map,
              alphaTest: 0.27,
              side: T.DoubleSide,
            });
          batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
          scene.add(batch);
          parts.push({ batch, source: o.matrixWorld.clone() });
        });
        groups.push({ trees, parts, level, metrics: shape[id] });
      });
    }
  }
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
  const high = [9, 14, 21, 32, 53][q],
    mid = high * 3.1;
  for (let { trees, parts, level, metrics } of groups) {
    let n = 0;
    for (let t of trees) {
      const d = Math.hypot(x - t.x, z - t.z, y - 5);
      if (
        (d < high ? 0 : d < mid ? 1 : 2) !== level ||
        d > Math.max(195 + q * 66, y * 3.5)
      )
        continue;
      sphere.center.set(t.x, 2 + t.height * 0.5, t.z);
      sphere.radius = t.radius + t.height * 0.56;
      if (y < 500 && d > 60 && !frustum.intersectsSphere(sphere)) continue;
      let s = t.height / metrics.height;
      temp.position.set(t.x, 1.94 - metrics.min[1] * s, t.z);
      temp.scale.setScalar(s);
      temp.rotation.y = t.rotation;
      temp.updateMatrix();
      color.setRGB(
        0.82 + 0.16 * Math.sin(t.z),
        0.98 + 0.18 * Math.cos(t.x),
        0.76,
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
