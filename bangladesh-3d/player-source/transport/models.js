import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";
const files = import.meta.glob("./*.glb", {
  query: "?url",
  import: "default",
  eager: true,
});
export async function loadModel(id) {
  const url = files["./" + id + ".glb"];
  if (!url) throw Error("Unknown vehicle");
  const { scene } = await new GLTFLoader(new T.LoadingManager()).loadAsync(url);
  scene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
    }
  });
  return scene;
}
