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
    listed=now;const had=new Set(small);small.length=0;casters.length=0
    gather(scene);scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.isBatchedMesh){heavy(o);caster(o)}if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.isBatchedMesh||!o.geometry||o.name==="ground"||o.name==="surface"||o.name==="atmosphere"||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.frustumCulled===false)return;if(!had.has(o)&&o.layers.mask!==1)return;small.push(o)})
  }
  const n=Math.min(small.length,220),k=height/(2*Math.tan(cam.fov*Math.PI/360));seen.setFromMatrixPosition(cam.matrixWorld)
  for(let i=0;i<n;i++){
    const o=small[turn++%small.length],g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const b=g.boundingSphere;if(!(b.radius>0))continue
    const e=o.matrixWorld.elements,w=Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]))
    const px=b.radius*w*k/Math.max(.1,at.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(seen)-b.radius*w)
    o.layers.mask=o.userData.whole||px<(o.layers.mask?1.3:1.7)?0:1
  }
}

// ---- only what he sees ------------------------------------------------------
//
// Whoever he is: his own body is always drawn whole.
let hero=null
export const mine=o=>{hero=o}
// Behind the haze nothing is drawn: boats, houses and people two hundred metres
// off are not to be told from it. They are away only while the picture is made,
// as whether they are there at all is for others to say.
const loose=[],away=[],ball=new T.Sphere(),lens=new T.Frustum(),both=new T.Matrix4(),nothing=()=>{}
function gather(scene){
  loose.length=0
  for(const o of scene.children){
    // The chairman's house is one piece for each stuff, and stands where it is.
    if(o.name==='Chairman\u2019s house'){for(const c of o.children)if(c.isMesh&&!c.isInstancedMesh&&c.geometry){if(!c.geometry.boundingSphere)c.geometry.computeBoundingSphere();loose.push([c,c.geometry.boundingSphere])}continue}
    if(o===hero||o.isLight||o.isCamera||o.isInstancedMesh||!o.children.length)continue
    if(o.children.length>30&&o.children.every(c=>c.isMesh&&!c.children.length)){
      // Built once, these houses stand where they are.
      if(/^(Village houses|New neighbourhoods)$/.test(o.name)&&!o.userData.set){o.userData.set=true;o.updateMatrixWorld(true);for(const c of o.children){c.matrixAutoUpdate=false;c.updateMatrixWorld=nothing}}
      for(const c of o.children){const g=c.geometry;if(c.isInstancedMesh||c.isSkinnedMesh||!g?.attributes?.position)continue;if(!g.boundingSphere)g.computeBoundingSphere();if(g.boundingSphere.radius<60)loose.push([c,g.boundingSphere])}
    }else if(o.position.lengthSq()>1)loose.push([o,null])
  }
}
export function onlyNear(cam,reach){
  if(cam.position.y>60)return
  cam.updateMatrixWorld();lens.setFromProjectionMatrix(both.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const [o,b] of loose){
    if(!o.visible)continue
    let d
    if(b){ball.copy(b).applyMatrix4(o.matrixWorld);d=ball.center.distanceTo(cam.position)-ball.radius}
    else d=o.position.distanceTo(cam.position)-14
    // Too far to throw a shadow before him, and not where he looks: not either.
    const slim=!b&&o.userData.slim
    if(d>reach||!b&&(slim||d>52)&&!lens.intersectsSphere(ball.set(o.position,slim||14))){o.visible=false;away.push(o)}
  }
}
export function bringBack(){for(const o of away)o.visible=true;away.length=0;for(const o of unlit)o.castShadow=true;unlit.length=0}
// Half of what a frame draws in the bazaar is the picture of the shadows, and
// most of that is people and cycles behind him. One whose shadow cannot fall
// where he looks is left out of it, and on a phone (`far`) a small one far off.
const casters=[],unlit=[]
function caster(o){
  if(!o.castShadow)return
  const g=o.geometry;if(!g?.attributes?.position)return
  if(!g.boundingSphere)g.computeBoundingSphere()
  if(g.boundingSphere.radius<4)casters.push(o)
}
export function fewerShadows(cam,sun,far=Infinity){
  if(cam.position.y>60)return
  cam.updateMatrixWorld();lens.setFromProjectionMatrix(both.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const long=Math.min(16,2.4*Math.sqrt(Math.max(0,1-sun.y*sun.y))/Math.max(.1,sun.y))
  for(const o of casters){
    if(!o.castShadow)continue
    if(o.isSkinnedMesh){const e=o.skeleton.bones[0]?.matrixWorld.elements;if(!e)continue;ball.center.set(e[12],e[13],e[14]);ball.radius=1.5}
    else ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld)
    if(ball.radius>4)continue
    // The higher it is, the further off its shadow lies.
    const r=ball.radius+long*Math.max(1,(ball.center.y-cam.position.y+3)/2.4),d=ball.center.distanceTo(cam.position)-ball.radius
    ball.radius=r
    if(d>far||!lens.intersectsSphere(ball)){o.castShadow=false;unlit.push(o)}
  }
}
// What is hidden need not be told every time where its hundred pieces are. When
// it is shown again that is done first.
export function walkOnlyShown(scene){
  const still=T.Object3D.prototype.updateMatrixWorld;let turn=0
  scene.updateMatrixWorld=function(force){
    if(this.matrixAutoUpdate)this.updateMatrix()
    if(this.matrixWorldNeedsUpdate||force){this.matrixWorld.copy(this.matrix);this.matrixWorldNeedsUpdate=false;force=true}
    if(force)return still.call(this,true)
    // Thousands of single pieces lie hidden, most of them for good: a few of
    // them each time; and those that stand still have nothing to be told.
    const l=this.children,n=l.length;turn=(turn+1)%16
    for(let i=0;i<n;i++){const o=l[i];if(o.visible||o===hero||o.isLight||o.isCamera){if(o.matrixAutoUpdate||o.matrixWorldNeedsUpdate||o.children.length)o.updateMatrixWorld()}else if(i%16===turn&&!o.children.length)o.updateMatrixWorld()}
  }
}
// ---- as fine as it can be seen ------------------------------------------------
//
// A man of thirty thousand faces who is forty points high in the picture needs a
// tenth of them. The thinner weaves use the same corners, so clothes, bones and
// colours stay as they are; they are worked out on the side (thin.worker.js).
const fine=new Map(),weaves=new Map(),waiting=new Map(),middle=new T.Vector3();let worker=null,step=0
const SHARE=[.3,.09],ERROR=[.012,.045]
function heavy(o){
  if(fine.has(o))return
  const g=o.geometry,n=g?.index?.count;if(!n||n<12000||o.name==='ground'||o.name==='horizon'||o.name==='surface'||o.name==='atmosphere')return
  for(let q=o;q;q=q.parent)if(q===hero)return
  if(g.groups.length>1||Object.keys(g.morphAttributes).length||g.drawRange.count!==Infinity)return
  fine.set(o,{full:g,level:0})
}
// The same figure in other clothes has the same corners.
const sign=g=>{const p=g.attributes.position,i=g.index;let k=p.count+'/'+i.count;for(let j=0;j<8;j++){const a=Math.floor((j+.5)/8*p.count);k+='/'+p.getX(a).toFixed(4)+','+p.getY(a).toFixed(4)+','+i.getX(Math.floor((j+.3)/8*i.count))}return k}
function thinner(g){
  const key=sign(g),had=weaves.get(key);if(had)return had
  if(waiting.has(key))return null
  waiting.set(key,1)
  try{
    if(!worker){
      worker=new Worker(new URL('./thin.worker.js',import.meta.url),{type:'module'})
      worker.onmessage=({data:{key,list}})=>{weaves.set(key,list.map(a=>a&&new T.BufferAttribute(a,1)))}
      worker.onerror=e=>{console.warn('No thinner weaves',e.message);worker.terminate()}
    }
    const p=g.attributes.position,at=new Float32Array(p.count*3),ix=new Uint32Array(g.index.count)
    for(let i=0;i<p.count;i++){at[i*3]=p.getX(i);at[i*3+1]=p.getY(i);at[i*3+2]=p.getZ(i)}
    for(let i=0;i<ix.length;i++)ix[i]=g.index.getX(i)
    worker.postMessage({key,at,ix,share:SHARE,error:ERROR},[at.buffer,ix.buffer])
  }catch(e){console.warn(e)}
  return null
}
const like=(g,index)=>{const o=new T.BufferGeometry();for(const k of Object.keys(g.attributes))o.setAttribute(k,g.attributes[k]);o.setIndex(index);o.boundingSphere=g.boundingSphere;o.boundingBox=g.boundingBox;return o}
// Shadows are thrown by the thinnest weave there is: on the ground nobody can tell.
export function slimShadows(renderer){
  const map=renderer.shadowMap,draw=map.render
  map.render=function(...args){
    if(!(map.enabled&&(map.autoUpdate||map.needsUpdate)))return draw.apply(this,args)
    const was=[]
    for(const [o,e] of fine){
      if(!o.castShadow||!o.visible||e.level===2||o.geometry!==e.full&&o.geometry!==e.thin)continue
      let q=e.shade;if(!q||q.attributes.position!==e.full.attributes.position){const ix=weaves.get(e.sign??=sign(e.full))?.[1];if(!ix)continue;q=e.shade=like(e.full,ix)}
      was.push(o,o.geometry);o.geometry=q
    }
    try{return draw.apply(this,args)}finally{for(let i=0;i<was.length;i+=2)was[i].geometry=was[i+1]}
  }
}
export function asSeen(cam,height,keen=1){
  step=(step+1)%6;let i=0,best=null,most=0
  // What costs most before his eyes is thinned first, some at a time.
  const ask=(e,o,g,d)=>{const w=g.index.count/(1+d*.15)*(o.isSkinnedMesh?2:1);if(w>most&&!waiting.has(e.sign??=sign(g))){most=w;best=e}}
  const k=height/(2*Math.tan(cam.fov*Math.PI/360))
  for(const [o,e] of fine){
    if(i++%6!==step||!o.layers.mask)continue
    let top=o,shown=o.visible;while(top.parent){top=top.parent;shown&&=top.visible}
    if(!top.isScene){fine.delete(o);continue}
    // Somebody gave it another body meanwhile.
    if(o.geometry!==e.full&&o.geometry!==e.thin){e.full=o.geometry;e.thin=null;e.shade=e.sign=null;e.level=0;if(!(e.full.index?.count>=12000)){fine.delete(o);continue}}
    const g=e.full;if(!g.boundingSphere)g.computeBoundingSphere()
    const b=o.isSkinnedMesh&&o.boundingSphere||g.boundingSphere,s=o.matrixWorld.elements
    const size=b.radius*Math.sqrt(s[0]*s[0]+s[1]*s[1]+s[2]*s[2]),d=Math.max(.3,middle.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(cam.position))
    const px=2*size*k/d,faces=px*px*.55*keen*(e.level?1:.85)*(o.userData.shadow?.12:1),n=g.index.count/3
    const level=faces>n*.6?0:faces>n*SHARE[0]*.5?1:2
    if(level===e.level){if(shown&&o.castShadow&&d<30&&level<2)ask(e,o,g,d);continue}
    if(level){
      const list=weaves.get(e.sign??=sign(g));if(!list){if(shown)ask(e,o,g,d);continue}
      const ix=list[level-1];if(!ix)continue
      e.thin=(e.kept??=[])[level]?.attributes.position===g.attributes.position?e.kept[level]:e.kept[level]=like(g,ix)
    }
    e.level=level;o.geometry=level?e.thin:g
  }
  if(best&&waiting.size-weaves.size<3)thinner(best.full)
}

// In the mirror of the water there are trees, banks, boats and people, but not
// every blade and pot, which the waves would blur to nothing.
const specks=[],speck=o=>o.userData.speck??=(()=>{const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();o.getMatrixAt(0,unit);return g.boundingSphere.radius*unit.getMaxScaleOnAxis()<1.3})(),unit=new T.Matrix4()
export function withoutSpecks(scene,draw){
  for(const o of scene.children){
    if(!o.isInstancedMesh||!o.visible||!o.count)continue
    if(speck(o)){o.visible=false;specks.push(o)}
  }
  try{draw()}finally{for(const o of specks)o.visible=true;specks.length=0}
}

// A leaf throws a shadow one can see from near by, a crown from further off.
export function shadowOf(o,distance,q){
  if(!o.isInstancedMesh||q>1||!o.count)return
  const casts=o.userData.casts??=o.castShadow;if(casts)o.castShadow=distance<(speck(o)?14:42)
}
