// A vehicle that comes between the camera and him is not gone from one picture
// to the next: it grows thin, grain by grain, and he is seen through it.
import * as T from 'three'
const ready=new WeakSet(),own=new WeakMap()
const code=`#include <clipping_planes_fragment>
if(thin>0.){float g=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(g<thin)discard;}`
function patch(m){
  if(m.userData.thin)return m
  const thin={value:0},was=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m)
  // Not to be copied with the rest: each has its own.
  Object.defineProperty(m.userData,'base',{value:[was,key],enumerable:false})
  Object.defineProperty(m.userData,'thin',{value:thin,enumerable:false})
  m.onBeforeCompile=function(s,r){was.call(this,s,r);s.uniforms.thin=thin;s.fragmentShader='uniform float thin;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',code)}
  const name=key();m.customProgramCacheKey=()=>name+'|thin'
  m.needsUpdate=true;return m
}
// From the beginning, so that nothing has to be made ready in the middle of the game.
export function prepare(model){
  if(ready.has(model))return;ready.add(model)
  model.traverse(o=>{if(o.isMesh&&o.name!=='whole'&&o.material&&!Array.isArray(o.material))patch(o.material)})
}
// k: 0 as it is, 1 not there.
export function thin(model,k){
  prepare(model)
  let list=own.get(model)
  if(k<=0){if(list){for(const [o,first] of list)o.material=first;own.delete(model)}return}
  if(!list){
    list=[]
    model.traverse(o=>{if(!o.isMesh||o.name==='whole'||!o.material||Array.isArray(o.material))return
      const first=o.material,m=ghost(model,first)
      list.push([o,first,m]);o.material=m})
    own.set(model,list)
  }
  // What was changed on the thing itself meanwhile, its paint or a lamp.
  for(const [o,first,m] of list){if(o.material!==m){o.material=m}m.userData.thin.value=k;if(m.color&&first.color)m.color.copy(first.color);if(m.emissive&&first.emissive){m.emissive.copy(first.emissive);m.emissiveIntensity=first.emissiveIntensity}}
}
const ghosts=new WeakMap()
function ghost(model,first){
  let mine=ghosts.get(model);if(!mine)ghosts.set(model,mine=new Map())
  let m=mine.get(first);if(m)return m
  patch(first) // painted anew since it was first seen
  m=first.clone();[m.onBeforeCompile,m.customProgramCacheKey]=first.userData.base
  mine.set(first,patch(m));return m
}
