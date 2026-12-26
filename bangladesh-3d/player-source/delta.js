import {SimplifyModifier} from 'three/addons/modifiers/SimplifyModifier.js'
import { grey, shared } from "./lean.js";
import {clearView} from './sight.js'
import {airUniforms,airCode,airTree} from './wind.js'
import {crown,leafage,leafShadow,HEIGHT} from './foliage.js'
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export const grasses = {},
  roads = {};
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
if (typeof document !== "undefined") {
  for (const url of ["./delta-blades.glb","./floodplain.glb"]) loader.load(url, ({ scene }) =>
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const g = (grasses[o.name] = o.geometry),
        p = g.attributes.position;
      if (!g.attributes.color) {
        const rgb = [],
          uv = [];
        for (let i = 0; i < p.count; i++) {
          const t = T.MathUtils.clamp(
            p.getY(i) / (o.name === "Dhan" ? 1 : 0.3),
            0,
            1,
          );
          rgb.push(0.37 + 0.72 * t, 0.44 + 0.59 * t, 0.36 + 0.45 * t);
          uv.push(p.getX(i), t);
        }
        g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
        g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      }
    }),
  );
  loader.load("./lanes.glb", ({ scene }) =>
    scene.traverse((o) => {
      if (o.isMesh) roads[o.name] = o.geometry;
    }),
  );
}

// Slice Blender's indexed road into local surfaces so Rapier can sleep distant stretches.
export function roadSections(scene, r, mat) {
  const g = roads[r.id];
  if (!g) return false;
  const ids = g.index.array,
    uv = g.attributes.uv;
  for (let start = 0; start < ids.length; start += 48 * 40) {
    const end = Math.min(ids.length, start + 48 * 40);
    const indices = [],
      positions = [],
      normals = [],
      tex = [],
      side = [],
      seen = new Map();
    for (let j = start; j < end; j++) {
      const i = ids[j];
      if (!seen.has(i)) {
        seen.set(i, seen.size);
        for (const [attr, arr] of [
          [g.attributes.position, positions],
          [g.attributes.normal, normals],
        ])
          arr.push(attr.getX(i), attr.getY(i), attr.getZ(i));
        tex.push(uv.getX(i), uv.getY(i));
        side.push((6 * uv.getX(i)) / r.width - 1);
      }
      indices.push(seen.get(i));
    }
    const chunk = new T.BufferGeometry();
    for (const [name, data, n] of [
      ["position", positions, 3],
      ["normal", normals, 3],
      ["uv", tex, 2],
      ["verge", side, 1],
    ])
      chunk.setAttribute(name, new T.Float32BufferAttribute(data, n));
    chunk.setIndex(indices);
    const mesh = new T.Mesh(chunk, mat);
    mesh.name = "road";
    mesh.userData.siteID = r.id;
    mesh.userData.preserve = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  delete roads[r.id];
  return true;
}

// Trunk and boughs of a tree eighty metres off: a third of their faces.
function sparse(g,level){
  if(level<3)return g
  try{const plain=new T.BufferGeometry(),n=g.attributes.position.count
    for(const [k,size] of [['position',3],['normal',3],['uv',2],['color',3]]){const a=g.attributes[k];if(!a)continue;const out=new Float32Array(n*size);for(let i=0;i<n;i++)for(let j=0;j<size;j++)out[i*size+j]=a.getComponent(i,j);plain.setAttribute(k,new T.BufferAttribute(out,size))}
    plain.setIndex(g.index&&[...g.index.array])
    const o=new SimplifyModifier().modify(plain,Math.floor(n*.62));if(o.attributes.color&&o.attributes.normal&&o.attributes.uv)return o}catch(e){console.warn(e)}
  return g
}
export function canopyModels(scene, time, stock, groups) {
  const texture = (id, color = true) => {
    const t = shared(new T.TextureLoader().load("./" + id), id);
    if (color) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const wood = new T.MeshStandardMaterial({
    map: texture("bark_brown_01_diff.jpg"),
    normalMap: texture("bark_brown_01_nor_gl.jpg", false),
    roughnessMap: grey(texture("bark_brown_01_rough.jpg", false), T.RGFormat),
    vertexColors: true,
    side: T.DoubleSide,
  });
  // Bark and shadows go with the crown.
  const swayed=(m,leaves)=>{m.onBeforeCompile=s=>{airUniforms(s);s.vertexShader=airCode+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n"+airTree(leaves));clearView(s)};m.customProgramCacheKey=()=>"sway"+leaves;return m}
  swayed(wood,0);wood.userData.wind=true
  const stem=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});stem.onBeforeCompile=s=>{airUniforms(s);s.vertexShader=airCode+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+airTree(0))};stem.customProgramCacheKey=()=>'stemshadow'
  const painted=texture("leaves.webp"),foliage=leafage(painted,.05),veil=leafShadow(painted)
  const sources=loader.loadAsync("./crowns.glb"),woods=[["grove2.glb",[0]],["crowns.glb",[1,2,3]]]
  for(const [url,levels] of woods)
  Promise.all([sources,url==="crowns.glb"?sources:loader.loadAsync("./"+url)]).then(([{scene:crowns},{scene:root}]) => {
    const selected = new Map();
    stock.forEach((t, i) => {
      const species =
        t.group === "orchard"
          ? i % 3 === 1
            ? "Jackfruit"
            : "Mango"
          : t.height < 4
            ? "Bush"
            : t.height > 9 && i % 4 === 0
              ? "Banyan"
              : ["Neem", "Mango", "Jackfruit"][i % 3];
      const key = species + (Math.floor(t.rotation * 17) & 1);
      if (!selected.has(key)) selected.set(key, []);
      selected.get(key).push(t);
    });
    for(const level of levels) for (const [id, trees] of selected) {
      const prefix=level?'L'+Math.min(2,level):'';
      const parts = [];
      for (const kind of ["Wood", "Leaf"]) {
        const geom = kind === "Wood" ? sparse(root.getObjectByName(prefix+id + kind).geometry,level) : crown(id,crowns.getObjectByName("L1"+id+"Leaf").geometry,level);
        const m = kind === "Wood" ? wood : foliage;
        const batch = new T.InstancedMesh(geom, m, trees.length);
        batch.name = "stand/Delta " + id + kind;
        batch.count = 0;
        batch.frustumCulled = false;
        // Only the persistent crown casts foliage shadows across detail bands.
        batch.castShadow = kind==="Wood" || level===2
        batch.receiveShadow=true
        if(kind==="Wood")batch.customDepthMaterial=stem
        if(kind==="Leaf" && level===2){
          batch.customDepthMaterial=veil
        }
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
        scene.add(batch);
        parts.push({ batch, source: new T.Matrix4() });
      }
      const metrics={height:HEIGHT[id],min:[0,0,0]}
      if(level>=2){
        groups.push({trees,parts:[parts.pop()],level:-1,reach:level,metrics:metrics})
      }
      if(level<2){
        const detail=parts.pop()
        groups.push({trees,parts:[detail],level,detail:true,metrics:metrics})
      }
      groups.push({
        trees,
        parts,
        level,
        metrics: metrics,
        native: true,
      });
    }
  });
}
