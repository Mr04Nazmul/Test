import * as T from "three";
// Opt-in low-power path. Keep base colour textures, silhouettes and alpha cutouts.
// Preserve terrain, water and wind shaders that depend on custom attributes.
const materials = new WeakMap();
export function economy(scene) {
  scene.traverseVisible((o) => {
    if (
      !o.isMesh ||
      o.name === "ground" ||
      o.name === "surface" ||
      o.name === "atmosphere"
    )
      return;
    const m = o.material;
    if (
      !m.isMeshStandardMaterial ||
      m.alphaTest ||
      o.isSkinnedMesh ||
      o.userData.preserve
    )
      return;
    if (!materials.has(m)) {
      const lite = new T.MeshLambertMaterial({
        color: m.color,
        map: m.map,
        side: m.side,
        vertexColors: m.vertexColors,
        transparent: m.transparent,
        opacity: m.opacity,
        emissive: m.emissive,
      });
      if (m.defines?.METRES) lite.defines = { METRES: m.defines.METRES };
      if (m.userData.wind) {
        lite.onBeforeCompile = m.onBeforeCompile;
        lite.customProgramCacheKey = m.customProgramCacheKey;
      }
      materials.set(m, lite);
    }
    o.material = materials.get(m);
  });
}

// Single things too small to be seen from where he is are not drawn: a cup on a
// table three hundred metres off is a call to the graphics chip like any other.
// Done a slice at a time. `layers` is used, as `visible` belongs to others.
const small=[];let turn=0,listed=-1e9;const at=new T.Vector3(),seen=new T.Vector3()
export function tiny(scene,cam,height,now){
  if(now-listed>6){
    listed=now;const had=new Set(small);small.length=0
    scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.isBatchedMesh||!o.geometry||o.name==="ground"||o.name==="surface"||o.name==="atmosphere"||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.frustumCulled===false)return;if(!had.has(o)&&o.layers.mask!==1)return;small.push(o)})
  }
  const n=Math.min(small.length,220),k=height/(2*Math.tan(cam.fov*Math.PI/360));seen.setFromMatrixPosition(cam.matrixWorld)
  for(let i=0;i<n;i++){
    const o=small[turn++%small.length],g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const b=g.boundingSphere;if(!(b.radius>0))continue
    const e=o.matrixWorld.elements,w=Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]))
    const px=b.radius*w*k/Math.max(.1,at.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(seen)-b.radius*w)
    o.layers.mask=o.userData.whole||px<(o.layers.mask?1.3:1.7)?0:1
  }
}
