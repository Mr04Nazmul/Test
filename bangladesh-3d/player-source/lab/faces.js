import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'meshoptimizer'
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(600,600);document.body.append(r.domElement)
r.toneMapping=T.NoToneMapping
const load=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
window.T=T
const HEAD=/^(mixamorig:?)?Head$/
window.shot=async(url,{yaw=0,half=.13,dy=.07,flat=true,wire=false}={})=>{
 const s=new T.Scene();s.background=new T.Color(0x8899aa);s.add(new T.HemisphereLight(0xffffff,0x999999,2));const d=new T.DirectionalLight(0xffffff,2);d.position.set(1,2,3);s.add(d)
 const g=await load.loadAsync(url),m=g.scene;s.add(m);m.updateMatrixWorld(true)
 let sk=[];m.traverse(o=>{if(o.isSkinnedMesh)sk.push(o);if(o.isMesh&&flat){o.material=new T.MeshBasicMaterial({map:o.material.map})};if(o.isMesh&&wire)o.material.wireframe=true})
 let lo=1e9,hi=-1e9,J=new T.Vector3(),q=new T.Vector3()
 if(sk.length){for(const o of sk){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=3){q.fromBufferAttribute(p,i).applyMatrix4(o.bindMatrix);lo=Math.min(lo,q.y);hi=Math.max(hi,q.y)}}
  const o=sk[0],i=o.skeleton.bones.findIndex(b=>HEAD.test(b.name.replace('_','')));J.setFromMatrixPosition(o.skeleton.boneInverses[i].clone().invert());
  for(const o of sk){const f=new T.Mesh(o.geometry,o.material);f.applyMatrix4(o.bindMatrix);s.add(f);o.visible=false}
 }else{const b=new T.Box3().setFromObject(m);J.set((b.min.x+b.max.x)/2,b.min.y+(b.max.y-b.min.y)*.3,0);lo=0;hi=1.7;console.log(url,JSON.stringify(b))}
 const u=(hi-lo)/1.7,c=new T.OrthographicCamera(-half*u,half*u,half*u,-half*u,.001*u,10*u);
 c.position.set(J.x+Math.sin(yaw)*u,J.y+dy*u,J.z+Math.cos(yaw)*u);c.lookAt(J.x,J.y+dy*u,J.z);r.render(s,c);return {u,J:J.toArray()}
}
window.ready=true
// The front of a face, flat and without light, in metres of a grown person from
// the head joint: x -.1….1, y -.02….18. School heads: from .06 under the mouth.
const MOUTHS={boy:1.5-.000325*580,girl:1.4133-.0003163*528}
window.plate=async(url,part,size=512)=>{
 r.setSize(size,size);const s=new T.Scene();s.background=new T.Color(0xff00ff);const m=(await load.loadAsync(url)).scene;m.updateMatrixWorld(true)
 const kid=/school\/([bg])\d/.exec(url),list=[];let u=1,J=new T.Vector3(),lo=1e9,hi=-1e9;const q=new T.Vector3()
 m.traverse(o=>{if(o.isMesh)list.push(o)})
 if(kid)J.set(0,MOUTHS[kid[1]==='b'?'boy':'girl']-.06,0)
 else{const o=list.find(o=>o.isSkinnedMesh),i=o.skeleton.bones.findIndex(b=>HEAD.test(b.name.replace('_','')));J.setFromMatrixPosition(o.skeleton.boneInverses[i].clone().invert())
  for(const o of list){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=3){q.fromBufferAttribute(p,i).applyMatrix4(o.bindMatrix);lo=Math.min(lo,q.y);hi=Math.max(hi,q.y)}}u=(hi-lo)/1.7}
 for(const o of list){if(kid&&!/0$/.test(o.name)||o.material.name==="Wear")continue;const f=new T.Mesh(o.geometry,new T.MeshBasicMaterial({map:o.material.map,color:o.material.color,side:part==='back'?T.DoubleSide:T.FrontSide}));if(!kid)f.applyMatrix4(o.bindMatrix);s.add(f)}
 const c=new T.OrthographicCamera(-.1*u,.1*u,.1*u,-.1*u,.001*u,3*u);c.position.set(J.x,J.y+.08*u,J.z+u);c.lookAt(J.x,J.y+.08*u,J.z);r.render(s,c);return {u,parts:list.map(o=>o.name+'/'+o.material.name)}
}
import {speakingFace} from '../player/lips.js'
import {FEELINGS} from '../player/face/feel.js'
import {time} from '../player/face/shader.js'
// One figure, lit, with a feeling held.
let stage=null
window.act=async(url,kind,feel,{yaw=0,half=.115,dy=.085,t=6,settle=3,raw,look,flat}={})=>{
 if(stage?.url!==url){const g=await load.loadAsync(url),m=g.scene,s=new T.Scene();s.background=new T.Color(0x8899aa);s.add(new T.HemisphereLight(0xffffff,0x8a7a66,2.1));const d=new T.DirectionalLight(0xfff2dd,2.6);d.position.set(1.2,2.2,3);s.add(d);s.add(m)
  const b=new T.Box3().setFromObject(m,true);m.updateMatrixWorld(true);const face=speakingFace(m,kind);stage={url,s,m,face,h:(b.max.y-b.min.y)/1.7}
  m.traverse(o=>{o.frustumCulled=false});await new Promise(r=>setTimeout(r,350))}
 const {s,m,face,h}=stage,J=new T.Vector3();m.traverse(o=>{if(o.isBone&&HEAD.test(o.name))o.getWorldPosition(J)})
 const c=new T.PerspectiveCamera(20,1,.01,20),d=half*h/Math.tan(Math.PI/18);c.position.set(J.x+Math.sin(yaw)*d,J.y+dy*h,J.z+Math.cos(yaw)*d);c.lookAt(J.x,J.y+dy*h,J.z)
 face.feel(feel);if(look)face.look(c.position);for(let i=0;i<settle*60;i++)face.tick(1/60);time.value=t
 if(raw){}
 r.setSize(700,700);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.9;r.render(s,c)
 return r.getContext().getError()
}
window.names=Object.keys(FEELINGS)
