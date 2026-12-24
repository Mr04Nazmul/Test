import {airUniforms,airCode,airTree} from './wind.js'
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

export function canopyModels(scene, time, stock, groups) {
  const texture = (id, color = true) => {
    const t = new T.TextureLoader().load("./" + id);
    if (color) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const wood = new T.MeshStandardMaterial({
    map: texture("bark_brown_01_diff.jpg"),
    normalMap: texture("bark_brown_01_nor_gl.jpg", false),
    roughnessMap: texture("bark_brown_01_rough.jpg", false),
    vertexColors: true,
    side: T.DoubleSide,
  });
  // Bark and shadows go with the crown.
  const swayed=(m,leaves)=>{m.onBeforeCompile=s=>{airUniforms(s);s.vertexShader=airCode+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n"+airTree(leaves))};m.customProgramCacheKey=()=>"sway"+leaves;return m}
  swayed(wood,0);wood.userData.wind=true
  const foliage = ["delta-leaves.png", "delta-spray.png"].map((name) => {
    const mat = new T.MeshLambertMaterial({
      map: texture(name),
      vertexColors: true,
      alphaTest: 0.36,
      side: T.DoubleSide,
    });
    mat.onBeforeCompile = (s) => {
      airUniforms(s);
      // The blue channel carries coverage. Restore the original tint before shading.
      s.vertexShader="varying float coverage;\n"+s.vertexShader.replace("#include <color_vertex>",`#include <color_vertex>
        coverage=instanceColor.b;
        vColor.b=color.b*.76;`)
      s.fragmentShader="varying float coverage;\n"+s.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
        if(coverage<1. && coverage<fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;`)
      s.vertexShader =
        airCode +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
       `+airTree(.07),
        );
      s.fragmentShader = s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
       #if NUM_DIR_LIGHTS > 0
       outgoingLight+=.19*diffuseColor.rgb*directionalLights[0].color*max(0.,-dot(normal,directionalLights[0].direction));
       #endif
       #include <opaque_fragment>`,
      );
    };
    return mat;
  });
  // Carry a persistent broadleaf layer at every distance. Reuse the actual
  // leaf cutouts from the near trees, including their colour and transparency.
  const crown=foliage[0].clone()
  crown.onBeforeCompile=foliage[0].onBeforeCompile
  crown.alphaTest=.25
  const atlas=document.createElement("canvas")
  atlas.width=atlas.height=512
  const ctx=atlas.getContext('2d')
  crown.map=new T.CanvasTexture(atlas)
  crown.map.colorSpace=T.SRGBColorSpace
  crown.map.anisotropy=2
  new T.ImageLoader().load("./delta-leaves.png",image=>{
    for(let i=0;i<66;i++){
      const a=i*2.39996,r=173*Math.sqrt(i/66)
      const h=102+35*Math.sin(i*43)
      ctx.save()
      ctx.translate(256+r*Math.cos(a),256+r*Math.sin(a))
      ctx.rotate(a+Math.PI/2+.48*Math.sin(i*3))
      ctx.drawImage(image,(i%5)*image.width/5,0,image.width/5,image.height*.49,-h*.23,-h*.64,h*.46,h)
      ctx.restore()
    }
    crown.map.needsUpdate=true
  })
  const heights=new Map()
  for(const [url,levels] of [["grove2.glb",[0]],["crowns.glb",[1,2]]])
  loader.load("./"+url, ({ scene: root }) => {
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
      const prefix=level?'L'+level:'';
      const parts = [];
      for (const kind of ["Wood", "Leaf"]) {
        const geom = root.getObjectByName(prefix+id + kind).geometry;
        const m = kind === "Wood" ? wood : level===2&&!id.startsWith("Neem") ? crown : foliage[+(level>0 || id.startsWith("Neem"))];
        const batch = new T.InstancedMesh(geom, m, trees.length);
        if(level===2&&kind==="Leaf")geom.scale(1.055,1,1.055)
        batch.name = "stand/Delta " + id + kind;
        batch.count = 0;
        batch.frustumCulled = false;
        // Only the persistent crown casts foliage shadows across detail bands.
        batch.castShadow = kind==="Wood" || level===2
        batch.receiveShadow=true
        if(kind==="Leaf" && level===2){
          batch.customDepthMaterial=swayed(new T.MeshDepthMaterial({
            depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest,side:T.DoubleSide
          }),0)
        }
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
        scene.add(batch);
        parts.push({ batch, source: new T.Matrix4() });
      }
      const bounds = parts[1].batch.geometry.boundingBox;
      if(!heights.has(id))heights.set(id,{height:bounds.max.y,min:[0,0,0]})
      if(!level)heights.get(id).height=bounds.max.y
      if(level===2){
        groups.push({trees,parts:[parts.pop()],level:-1,metrics:heights.get(id)})
      }
      if(level<2){
        const detail=parts.pop()
        groups.push({trees,parts:[detail],level,detail:true,metrics:heights.get(id)})
      }
      groups.push({
        trees,
        parts,
        level,
        metrics: heights.get(id),
        native: true,
      });
    }
  });
}
