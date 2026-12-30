// Mouths that speak and faces that feel. The drawing is in face/shader.js, what
// a face does by itself in face/feel.js; here a face is put on a figure.
import * as T from 'three'
import {chart,plate,hold,free,marks,faceUniforms,FACE,JAW,WETS,FLAT} from './face/shader.js'
import {faceOf} from './figures.js'
import {createFeeling} from './face/feel.js'
export {chart,plate,hold,free,marks,faceUniforms,FACE,JAW,WETS,FLAT}
const HEAD=['mixamorigHead','mixamorig:Head','Head']
// A figure with bones: in the pose it was made in it stands upright, and its
// height gives the scale. Returns one metre upwards in its own measure.
// `parts`: all the pieces he is made of, for his height.
export function skinnedLips(mesh,i=mesh.skeleton.bones.findIndex(b=>HEAD.includes(b.name)),parts=[mesh]){
 const g=mesh.geometry;if(i<0)return null
 if(!g.userData.lipUnit){
  const q=new T.Vector3(),J=new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert());let lo=1e9,hi=-1e9
  const up=(k,part=mesh)=>q.fromBufferAttribute(part.geometry.attributes.position,k).applyMatrix4(part.bindMatrix)
  for(const part of parts)for(let k=0;k<part.geometry.attributes.position.count;k+=3){up(k,part);lo=Math.min(lo,q.y);hi=Math.max(hi,q.y)}
  if(!(hi>lo))return null
  const u=1.7/(hi-lo),turn=new T.Matrix3().getNormalMatrix(mesh.bindMatrix)
  chart(g,(k,v)=>{up(k);v.copy(q).sub(J).multiplyScalar(u)},(k,v)=>v.fromBufferAttribute(g.attributes.normal,k).applyMatrix3(turn).normalize());g.userData.lipUnit=1/u
 }
 return new T.Vector3(0,g.userData.lipUnit,0).applyMatrix3(new T.Matrix3().setFromMatrix4(mesh.bindMatrix.clone().invert()))
}
// Puts the face into a material. `own` are the uniforms of this one face, `down`
// one metre upwards as the points of the mesh are measured.
export function facedMaterial(m,id,picture,own,down){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey?.bind(m)
 m.customProgramCacheKey=()=>'face'+(key?.()||'')
 m.onBeforeCompile=(s,r)=>{
  before?.call(m,s,r);faceUniforms(s,id,picture);Object.assign(s.uniforms,own,{lipDown:{value:down}})
  s.vertexShader='attribute vec4 lip;varying vec3 vLip;uniform vec4 faceB;uniform vec3 lipDown;\n'+JAW+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float d=jawAt(fromLips(lip.xy),fm[6].z,faceB.y)*step(.001,lip.z);transformed-=lipDown*d;vLip=vec3(lip.x,lip.y-d,lip.z);}')
  s.fragmentShader='varying vec3 vLip;uniform vec4 faceA,faceB;uniform vec2 faceC;\n'+FACE+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=faceOver(diffuseColor.rgb,vLip.xy,vLip.z,faceA,faceB,faceC);').replace('#include <roughnessmap_fragment>',WETS).replace('#include <normal_fragment_maps>',FLAT)
 }
 m.needsUpdate=true
}
// One figure of its own. `value` is how far he has his mouth open as he speaks.
// `drop()` when he is taken away.
export function speakingFace(model,kind){
 const id=String(faceOf[kind]||kind);if(!marks(id))return null
 // More than one model may be the same man: they share what is felt.
 const parts=[];for(const m of [model].flat())m.traverse(o=>{if(o.isSkinnedMesh&&!Array.isArray(o.material))parts.push(o)})
 // Of the new people the head is a piece of its own; hats and glasses are others.
 const face=parts.filter(o=>o.material.name==='Head'),on=face.length?face:parts
 const own={faceA:{value:new T.Vector4()},faceB:{value:new T.Vector4()},faceC:{value:new T.Vector2()}},picture=hold(plate(id));let put=0,head=null
 for(const mesh of on){
  const i=mesh.skeleton.bones.findIndex(b=>HEAD.includes(b.name));if(i<0)continue
  const down=skinnedLips(mesh,i,Array.isArray(model)?[mesh]:parts);if(!down)continue
  head??=mesh.skeleton.bones[i];facedMaterial(mesh.material,id,picture,own,down);put++
 }
 if(!put){free(picture);return null}
 let gone=false
 return createFeeling({A:own.faceA.value,B:own.faceB.value,C:own.faceC.value,head,drop(){if(!gone){gone=true;free(picture)}}})
}
