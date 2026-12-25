// Sitting on the ground, for a shopkeeper at night. The poses are the ones the
// village has. (Nobody prays outside the mosque.)
import {frame,strike} from './school/poses.js'
import * as T from 'three'
export function devotion(lib,bones){
 const joints=lib.joints.map(n=>bones[n]),hips=bones.Hips;if(joints.some(b=>!b))return null
 const was=joints.map(()=>new T.Quaternion()),at=new T.Vector3(),q=new T.Quaternion(),p=new T.Vector3(),f={};let clip='mat',phase=0,old=null,fade=1,pace=.24,w=0,wish=0,kept=false
 const take=(c,d=.24,force)=>{if(c===clip&&!force)return;old={...frame(lib.clips[clip],phase,{})};fade=0;pace=d;clip=c;phase=0}
 return {get w(){return w},get busy(){return wish>0||w>0},get clip(){return clip},
  // Sitting on the ground for as long as it is asked again.
  sit(c='mat'){wish=1;take(c,.8)},rise(){wish=0},stop(){wish=0},
  undo(){if(!kept)return;kept=false;joints.forEach((b,i)=>b.quaternion.copy(was[i]));hips.position.copy(at)},
  update(dt){
   w=Math.max(0,Math.min(1,w+(wish?dt:-dt)/.8));if(!wish&&!w)return
   phase+=dt/lib.clips[clip].dur
   fade=Math.min(1,fade+dt/pace);joints.forEach((b,i)=>was[i].copy(b.quaternion));at.copy(hips.position);kept=true
   strike(lib,joints,hips,frame(lib.clips[clip],phase,f),old,fade*fade*(3-2*fade))
   const e=w*w*(3-2*w);if(e<1){joints.forEach((b,i)=>b.quaternion.copy(q.copy(was[i]).slerp(b.quaternion,e)));hips.position.lerpVectors(at,p.copy(hips.position),e)}
  }}
}
