// The board over the queue of autos: what the place is, on two iron posts that
// are as solid as they look.
import * as T from "three";
export function standSign(scene, ph, x = -79.45, z = 94.2) {
  const at = ph.floor(new T.Vector3(x, 2.3, z), 0.6, 1.4)?.y ?? 2;
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256;
  const g = c.getContext("2d"), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const draw = () => {
    g.fillStyle = "#0d5a36"; g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = "#f2d36b"; g.lineWidth = 10; g.strokeRect(14, 14, 996, 228);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
    g.font = '800 104px "Baloo Da 2","Noto Sans Bengali",sans-serif'; g.fillText("সিএনজি স্ট্যান্ড", 512, 102, 920);
    g.fillStyle = "#f2d36b"; g.font = '600 46px "Noto Sans Bengali",sans-serif'; g.fillText("রূপনগর অটোরিকশা মালিক সমিতি", 512, 196, 900);
    map.needsUpdate = true;
  };
  draw(); document.fonts?.ready.then(draw);
  const group = new T.Group(); group.position.set(x, at, z);
  const iron = new T.MeshStandardMaterial({ color: 0x3f4a4c, metalness: 0.6, roughness: 0.55 });
  const put = (geometry, material, px, py, pz) => { const m = new T.Mesh(geometry, material); m.position.set(px, py, pz); m.castShadow = true; group.add(m); return m; };
  const post = new T.CylinderGeometry(0.04, 0.04, 2.8, 10);
  for (const k of [-1.5, 1.5]) {
    put(post, iron, k, 1.3, 0);
    ph.world.createCollider(ph.R.ColliderDesc.cylinder(1.4, 0.05).setTranslation(x + k, at + 1.3, z));
  }
  const back = new T.MeshStandardMaterial({ color: 0x0b4a2d, roughness: 0.7 }), face = new T.MeshStandardMaterial({ map, roughness: 0.6 });
  put(new T.BoxGeometry(3.2, 0.8, 0.05), [back, back, back, back, face, face], 0, 2.3, 0.05);
  scene.add(group);
}
