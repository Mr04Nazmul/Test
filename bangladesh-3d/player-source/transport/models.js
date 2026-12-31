import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as T from "three";
import { board } from "./plates.js";
import { whole } from "./whole.js";
const files = import.meta.glob(["./*.glb", "./motor/*.glb"], {
  query: "?url",
  import: "default",
  eager: true,
});
const cache = new Map();
export async function loadModel(id, driven = true) {
  const url = files["./" + id + ".glb"] || files["./motor/" + id + ".glb"];
  if (!url) throw Error("Unknown vehicle");
  if (!cache.has(id))
    cache.set(id, new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder).loadAsync(url));
  const scene = (await cache.get(id)).scene.clone(true);
  scene.traverse((o) => {
    if (o.isMesh) {
      o.receiveShadow = true;
      // Trim and glass throw no shadow anyone would miss.
      o.castShadow = !/^(Chrome|Steel|Signs|Lens|Lamp|Glass|Window|Mirror|Piping|Meter|Disc|Chain|Cage|Inner|Vinyl|Bench|Alloy)/.test(o.material.name);
    }
  });
  if (id === 'rickshaw') scene.add(board());
  return driven ? whole(scene) : scene;
}
