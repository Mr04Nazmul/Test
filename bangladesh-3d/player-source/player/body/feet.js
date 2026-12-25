// His sandals come off: the straps on the foot turn to skin and the sole goes,
// and the same sandals, cut out of the figure, can stand on the ground.
import * as T from 'three'
const V=T.Vector3,TOP='.104'
// Brown leather is darker than skin and, unlike the trousers, not grey.
const LEATHER='float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)),strap=(1.-smoothstep(.085,.15,lum))*smoothstep(.12,.24,(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.004));'
export function feet(model){
 const bare={value:new T.Vector2(0,0)};let mesh=null
 model.traverse(o=>{if(!o.isSkinnedMesh)return;mesh??=o;const m=o.material,compile=m.onBeforeCompile,key=m.customProgramCacheKey
  m.onBeforeCompile=function(s,r){compile.call(this,s,r);s.uniforms.bare=bare
   s.vertexShader='varying vec3 vFoot;\n'+s.vertexShader.replace('void main() {','void main() {\nvFoot=position;')
   s.fragmentShader='varying vec3 vFoot;uniform vec2 bare;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(vFoot.y<'+TOP+'&&(vFoot.x>0.?bare.x:bare.y)>.5){'+LEATHER+'if(strap>.4&&vFoot.y<.021)discard;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.165,.095)*(.86+2.2*lum),strap);}')}
  m.customProgramCacheKey=function(){return key.call(this)+'bare'};m.needsUpdate=true})
 return {bare,mesh}
}
export function sandals(mesh){
 const g=mesh.geometry,p=g.attributes.position,index=g.index,out=[]
 for(const k of [1,-1]){
  const list=[],on=i=>p.getY(i)<+TOP&&p.getX(i)*k>0
  for(let i=0;i<index.count;i+=3){const t=[0,1,2].map(j=>index.getX(i+j));if(t.every(on))list.push(...t)}
  const map=new Map(),pos=[],nor=[],uv=[],idx=[];for(const i of list){let n=map.get(i);if(n===undefined){map.set(i,n=pos.length/3);pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i));uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i))}idx.push(n)}
  let z0=9,z1=-9;for(let i=2;i<pos.length;i+=3){z0=Math.min(z0,pos[i]);z1=Math.max(z1,pos[i])}
  const mean=(a,b)=>{let x=0,z=0,n=0;for(let i=0;i<pos.length;i+=3)if(pos[i+2]>=a&&pos[i+2]<=b){x+=pos[i];z+=pos[i+2];n++}return [x/n,z/n]},L=z1-z0,h=mean(z0,z0+L*.25),t=mean(z1-L*.25,z1),yaw=Math.atan2(t[0]-h[0],t[1]-h[1]),c=[(h[0]+t[0])/2,(h[1]+t[1])/2]
  const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(pos,3));s.setAttribute('normal',new T.Float32BufferAttribute(nor,3));s.setAttribute('uv',new T.Float32BufferAttribute(uv,2));s.setIndex(idx);s.translate(-c[0],0,-c[1]);s.rotateY(-yaw)
  const m=new T.MeshStandardMaterial({map:mesh.material.map,roughness:.8,side:T.DoubleSide});m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{'+LEATHER+'if(strap<.4)discard;}')};m.customProgramCacheKey=()=>'sandal'
  const o=new T.Mesh(s,m);o.castShadow=o.receiveShadow=true;o.visible=false;o.userData.preserve=true;out.push(o)
 }
 return out
}
