import {Vector3 as V,Quaternion as Q} from 'three'
import {solve} from './pose'
import clip from './cmuStrike0205.json'
const axis=new V(0,1,0)
const slots=Object.fromEntries(clip.keys.map((k,i)=>[k,i*3]))
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
const smooth=(a,b,t)=>{const n=clamp((t-a)/(b-a));return n*n*(3-2*n)}
export const capturedRight={duration:.70,open:.23,close:.49,cooldown:.80,stamina:12,impulse:3.65}

export function makeCapturedPose(man,s,heading,side){
 const B=man.bones,root=man.root,origin=root.position.clone()
 const names=['Pelvis','Spine','Chest','UpperChest','ArmL','ForearmL','HandL','ArmR','ForearmR','HandR','ThighL','ShinL','FootL','ThighR','ShinR','FootR']
 const restore=names.map(n=>[B[n],B[n].quaternion.clone()])
 const foot={L:B.FootL.getWorldPosition(new V()),R:B.FootR.getWorldPosition(new V())}
 const footRotation={L:B.FootL.getWorldQuaternion(new Q()),R:B.FootR.getWorldQuaternion(new Q())}
 const finger={L:[],R:[]}
 for(const k of ['L','R'])for(let i=2;i<=5;i++)for(let j=1;j<=3;j++){
  const bone=B['finger'+i+'-'+j+k]
  if(bone){finger[k].push([bone,j]);restore.push([bone,bone.quaternion.clone()])}
 }
 const hands={L:B.HandL.getWorldPosition(new V()),R:B.HandR.getWorldPosition(new V())}
 const flip=side>0?-1:1
 const src=k=>flip===1?k:k.startsWith('Left')?'Right'+k.slice(4):k.startsWith('Right')?'Left'+k.slice(5):k
 const first=clip.frames[0]
 const direction=new V(Math.sin(heading),0,Math.cos(heading))
 const restorePose=()=>{
  root.position.copy(origin)
  for(const [b,q] of restore)b.quaternion.copy(q)
 }
 function apply(phase){
  restorePose()
  const n=clamp(phase)*(clip.frames.length-1),i=Math.floor(n),t=n-i
  const a=clip.frames[i],b=clip.frames[Math.min(i+1,clip.frames.length-1)]
  const at=o=>a[o]+(b[o]-a[o])*t
  const w=smooth(0,.20,phase)*(1-smooth(.66,1,phase))
  const local=(k,f)=>{const j=slots[src(k)];return new V((f?f[j]:at(j))*flip,f?f[j+1]:at(j+1),f?f[j+2]:at(j+2))}
  const world=(p)=>p.applyAxisAngle(axis,heading).add(s.p)
  const hips=local('Hips'),chest=local('Spine1').sub(hips)
  const shift=hips.clone().sub(local('Hips',first))
  shift.x=clamp(shift.x,-.09,.09)
  shift.z=clamp(shift.z,-.06,.13)
  shift.y=clamp(shift.y,-.06,.035)
  root.position.addScaledVector(shift.applyAxisAngle(axis,heading),w)
  const pelvis=clamp(at(33)*flip,-.34,.34)*w
  const torso=clamp(at(34)*flip,-.66,.66)*w-pelvis
  B.Pelvis.rotateY(pelvis)
  B.Spine.rotateY(torso*.45);B.Chest.rotateY(torso*.55)
  B.Spine.rotateX(clamp(Math.atan2(chest.z,chest.y),-.25,.36)*w*.60)
  B.Chest.rotateZ(-clamp(Math.atan2(chest.x,chest.y),-.32,.32)*w*.58)
  const fists={}
  for(const k of ['L','R']){
   const sideName=k==='L'?'Left':'Right'
   const thigh=B['Thigh'+k],shin=B['Shin'+k],ankle=B['Foot'+k]
   const sourceFoot=local(sideName+'Foot',first)
   const footGoal=world(sourceFoot.setY(0)).setY(foot[k].y)
   const pole=world(local(sideName+'Leg')).sub(thigh.getWorldPosition(new V()))
   solve(thigh,shin,ankle,foot[k].clone().lerp(footGoal,w),pole)
   ankle.quaternion.copy(ankle.parent.getWorldQuaternion(new Q()).invert().multiply(footRotation[k]))
   const arm=B['Arm'+k],elbow=B['Forearm'+k],hand=B['Hand'+k]
   const wrist=world(local(sideName+'Hand')),bend=world(local(sideName+'ForeArm')).sub(arm.getWorldPosition(new V()))
   solve(arm,elbow,hand,hands[k].clone().lerp(wrist,w),bend)
   const active=k===(side>0?'L':'R')
   const tip=B['finger3-1'+k]
   if(active&&tip){
    const wristAt=hand.getWorldPosition(new V())
    const from=tip.getWorldPosition(new V()).sub(wristAt).normalize()
    const to=wristAt.clone().sub(elbow.getWorldPosition(new V())).normalize()
    const parent=elbow.getWorldQuaternion(new Q())
    const straighten=new Q().setFromUnitVectors(from,to)
    const local=parent.clone().invert().multiply(straighten).multiply(parent)
    hand.quaternion.premultiply(new Q().slerp(local,w*.90))
   }
   const grip=w*(active?1:.48),sign=k==='L'?1:-1
   for(const [bone,joint] of finger[k])bone.rotateZ(sign*grip*(joint===1?.87:1.13))
   fists[k]=hand.getWorldPosition(new V()).addScaledVector(direction,.065)
  }
  return fists
 }
 return {apply,restore:restorePose}
}
