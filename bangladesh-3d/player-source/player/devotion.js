// The prayer of those who are not in the mosque: a farmer beside his field, a
// shopkeeper behind his counter. The poses are the ones the village has.
import {frame,strike} from './school/poses.js'
import {rakats} from './village/plan.js'
import * as T from 'three'
export function devotion(lib,bones){
 const joints=lib.joints.map(n=>bones[n]),hips=bones.Hips;if(joints.some(b=>!b))return null
 const was=joints.map(()=>new T.Quaternion()),at=new T.Vector3(),q=new T.Quaternion(),p=new T.Vector3(),f={};let clip='qiyam',phase=0,old=null,fade=1,pace=.24,w=0,wish=0,t=0,list=null,kept=false,after=null
 const take=(c,d=.24,force)=>{if(c===clip&&!force)return;old={...frame(lib.clips[clip],phase,{})};fade=0;pace=d;clip=c;phase=0}
 return {get w(){return w},get busy(){return !!list||wish>0||w>0},get clip(){return clip},
  pray(count=2,quick=false){list=rakats(count,quick);t=0;wish=1;clip='qiyam';phase=0;old=null;fade=1},
  // Sitting on the ground for as long as it is asked again.
  sit(c='mat'){if(list)return;wish=1;take(c,.8)},rise(){if(!list&&wish)wish=0},stop(){list=null;wish=0},
  undo(){if(!kept)return;kept=false;joints.forEach((b,i)=>b.quaternion.copy(was[i]));hips.position.copy(at)},
  update(dt){
   w=Math.max(0,Math.min(1,w+(wish?dt:-dt)/.8));if(!wish&&!w)return
   if(list){t+=dt;let u=t-1.2,i=0;if(u>=0){while(i<list.length&&u>=list[i][1]){u-=list[i][1];i++}
     if(i>=list.length){list=null;wish=0}else{const [c,d]=list[i],k=lib.clips[c];if(after!==i){take(c,.24,true);after=i}phase=k.loop?u/k.dur:Math.min(1,u/Math.min(d,k.dur*1.15))}}}
   else phase+=dt/lib.clips[clip].dur
   fade=Math.min(1,fade+dt/pace);joints.forEach((b,i)=>was[i].copy(b.quaternion));at.copy(hips.position);kept=true
   strike(lib,joints,hips,frame(lib.clips[clip],phase,f),old,fade*fade*(3-2*fade))
   const e=w*w*(3-2*w);if(e<1){joints.forEach((b,i)=>b.quaternion.copy(q.copy(was[i]).slerp(b.quaternion,e)));hips.position.lerpVectors(at,p.copy(hips.position),e)}
  }}
}
