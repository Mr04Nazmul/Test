// Mouths that move. None of the figures has a jaw, so the lower lip and chin are
// drawn down in the shader and the dark between the lips is painted in.
import * as T from 'three'
// Where the lips meet: height over and distance before the head joint, in metres
// of a grown person of 1.7.
const ASIDE={5:-.006}
const LIPS={1:.055,2:.060,3:.055,4:.066,5:.060,6:.065,
 rahim:0.0363,moriom:0.0412,kader:0.0395,amina:0.0499,nahid:0.0405,kabir:0.0452,hujur:0.0455,babul:0.0418,selim:0.0330,rubel:0.0442,rokeya:0.0485,shefali:0.0512,jobbar:0.0463,harun:0.0445,liton:0.0413,moyna:0.0382,nasima:0.0508,jamal:0.0494,shop1:0.0460,shop2:0.0358,shop3:0.0424,shop4:0.0412,shop5:0.0391,shop6:0.0431}
export const lipLine=k=>LIPS[k]||LIPS[+k]||.06
// Per vertex: aside of and above the middle of the mouth, and how much it is face.
// `at(i,v)` gives the vertex upright in metres, looking along +z.
export function lips(g,at,{y,width=1}){
 const n=g.attributes.position.count,out=new Float32Array(n*3),v=new T.Vector3();let front=-9
 // The lips are what stands out furthest at that height.
 for(let i=0;i<n;i++){at(i,v);if(Math.abs(v.x)<.02&&Math.abs(v.y-y)<.014)front=Math.max(front,v.z)}
 // A part of him without a mouth, such as his clothes, stays as it is.
 front=front<-8?9:front-.05
 for(let i=0;i<n;i++){at(i,v);out[i*3]=v.x/width;out[i*3+1]=(v.y-y)/width;out[i*3+2]=T.MathUtils.smoothstep(v.z,front,front+.035)*(1-T.MathUtils.smoothstep(Math.abs(v.x)/width,.03,.07))}
 g.setAttribute('lip',new T.BufferAttribute(out,3))
}
// How far a vertex goes down: nothing above the lips, all of it from the lower
// lip to the chin, nothing again at the throat.
export const DROP='lip.z*smoothstep(.003,-.004,lip.y)*smoothstep(-.085,-.045,lip.y)*.0095'
export const INSIDE=`{float o=vLip.w;if(o>.03&&vLip.z>.3){vec2 e=vec2(vLip.x/(.021-.004*o),(vLip.y+.0012+.0022*o)/(.0008+.0042*o));float k=1.-smoothstep(.55,1.05,dot(e,e));
 vec3 deep=mix(vec3(.045,.012,.010),vec3(.42,.36,.31),smoothstep(.15,.45,e.y)*(1.-smoothstep(.62,.8,e.y))*step(.35,o)*.55);diffuseColor.rgb=mix(diffuseColor.rgb,deep,k*smoothstep(.03,.16,o));}}`
// The same for a figure with bones: in the pose it was made in it stands upright,
// and its height gives the scale. Returns one metre upwards in its own measure.
const HEAD=['mixamorigHead','mixamorig:Head','Head']
// `parts`: all the pieces he is made of, for his height.
export function skinnedLips(mesh,kind,i=mesh.skeleton.bones.findIndex(b=>HEAD.includes(b.name)),parts=[mesh]){
 const g=mesh.geometry;if(i<0)return null
 if(!g.userData.lipUnit){
  const q=new T.Vector3(),J=new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert());let lo=1e9,hi=-1e9
  const up=(k,part=mesh)=>q.fromBufferAttribute(part.geometry.attributes.position,k).applyMatrix4(part.bindMatrix)
  for(const part of parts)for(let k=0;k<part.geometry.attributes.position.count;k+=3){up(k,part);lo=Math.min(lo,q.y);hi=Math.max(hi,q.y)}
  if(!(hi>lo))return null
  const u=1.7/(hi-lo);lips(g,(k,v)=>{up(k);v.copy(q).sub(J).multiplyScalar(u);v.x-=ASIDE[+kind]||0},{y:lipLine(kind)});g.userData.lipUnit=1/u
 }
 return new T.Vector3(0,g.userData.lipUnit,0).applyMatrix3(new T.Matrix3().setFromMatrix4(mesh.bindMatrix.clone().invert()))
}
// One figure of its own. Gives what is set to 0..1 as he speaks.
export function speakingFace(model,kind){
 const open={value:0},parts=[];model.traverse(o=>{if(o.isSkinnedMesh&&!Array.isArray(o.material))parts.push(o)})
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh||Array.isArray(mesh.material))return
  const i=mesh.skeleton.bones.findIndex(b=>HEAD.includes(b.name));if(i<0)return
  const down=skinnedLips(mesh,kind,i,parts);if(!down)return
  const m=mesh.material,before=m.onBeforeCompile,key=m.customProgramCacheKey?.bind(m)
  m.customProgramCacheKey=()=>'lips'+(key?.()||'')
  m.onBeforeCompile=(s,r)=>{
   before?.call(m,s,r);s.uniforms.lipOpen=open;s.uniforms.lipDown={value:down}
   s.vertexShader='attribute vec3 lip;varying vec4 vLip;uniform float lipOpen;uniform vec3 lipDown;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLip=vec4(lip,lipOpen);transformed-=lipDown*lipOpen*'+DROP+';')
   s.fragmentShader='varying vec4 vLip;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+INSIDE)
  }
  m.needsUpdate=true
 })
 return open
}
