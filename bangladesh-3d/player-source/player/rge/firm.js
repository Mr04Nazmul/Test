// The navy figure keeps the body he was modelled with, whatever he does. The
// recordings bend the back, drop the shoulders and hold the arms wide; in a loose
// shirt that looks like a sack. Here the trunk is one straight piece on top of the
// hips: it leans a little as a whole, and only hips, knees and arms fold.
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
import {pos,rot,setRot,reach} from '../body/reach.js'

const TRUNK=['Spine','Spine1','Spine2','Neck'],SIDES=[['Left',1],['Right',-1]]
export function createFirm({model,bones,legs}){
  // As he stands at first.
  const held=[...TRUNK,...SIDES.map(([s])=>s+'Shoulder')].filter(n=>bones[n]).map(n=>[n,bones[n].quaternion.clone()])
  const turn=new Q(),axis=new V(),at=n=>pos(bones[n])
  let much=0,loose=1,most=.05,deep=0
  const swing=(b,from,to,k=1)=>{turn.setFromUnitVectors(from,to);if(k<1)turn.slerp(new Q(),1-k);setRot(b,turn.clone().multiply(rot(b)));b.updateMatrixWorld(true)}
  return {
    // free: the hands hold nothing and rest on nothing. lean: how far forward at most.
    update(dt,{on=true,free=true,lean=.05,low=0}={}){
      much=M.damp(much,on?1:0,on?9:30,dt);loose=M.damp(loose,free?1:0,9,dt);most=M.damp(most,lean,8,dt);deep=M.damp(deep,low,8,dt)
      if(much<.002)return
      model.updateMatrixWorld(true)
      const up=new V(0,1,0),ahead=new V(0,0,1).applyQuaternion(rot(model)),aside=new V(ahead.z,0,-ahead.x)
      const feet=legs.map(l=>[pos(l.foot),rot(l.foot),pos(l.knee)]),look=rot(bones.Head)
      const arms=SIDES.map(([s])=>({arm:rot(bones[s+'Arm']),fore:rot(bones[s+'ForeArm']),hand:rot(bones[s+'Hand']),at:at(s+'Hand'),elbow:at(s+'ForeArm').sub(at(s+'Arm')).normalize()}))
      const old=at('Neck').sub(at('Hips')).normalize()
      // An arm above the shoulder takes the shoulder with it.
      const raised=arms.map(a=>M.smoothstep(a.elbow.y,-.35,.35))
      for(const [n,q] of held){
        const side=SIDES.findIndex(([s])=>n===s+'Shoulder')
        bones[n].quaternion.slerp(q,much*(side<0?1:1-raised[side]))
      }
      model.updateMatrixWorld(true)
      const now=at('Neck').sub(at('Hips')).normalize()
      const f=Math.atan2(old.dot(ahead),old.y),r=Math.atan2(old.dot(aside),old.y)
      const lf=(f>0?most:.03)*Math.tanh(f/(f>0?most:.03)),lr=.05*Math.tanh(r/.05)
      swing(bones.Hips,now,up.clone().addScaledVector(ahead,Math.tan(lf)).addScaledVector(aside,Math.tan(lr)).normalize(),much)
      model.updateMatrixWorld(true)
      // With a straight back it takes deeper knees to get the head as low.
      model.position.y-=deep*much;model.updateMatrixWorld(true)
      // The feet stay where they were.
      legs.forEach((l,i)=>{
        const [foot,q,knee]=feet[i],pole=knee.sub(pos(l.thigh)).addScaledVector(ahead,.25)
        reach(l.thigh,l.knee,l.foot,foot,pole);l.foot.updateWorldMatrix(true,false);setRot(l.foot,q)
      })
      setRot(bones.Head,look.slerp(rot(bones.Head),.35*much))
      model.updateMatrixWorld(true)
      SIDES.forEach(([s,side],i)=>{
        const a=arms[i],[arm,fore,hand]=['Arm','ForeArm','Hand'].map(n=>bones[s+n])
        setRot(arm,a.arm);arm.updateMatrixWorld(true);setRot(fore,a.fore);fore.updateMatrixWorld(true);setRot(hand,a.hand);hand.updateMatrixWorld(true)
        // Hands that hold or lean on something stay there, the elbow close to him.
        if(loose<.98){
          const pole=a.elbow.clone().addScaledVector(aside,-side*Math.max(0,a.elbow.dot(aside)*side-.18)).addScaledVector(up,-.12)
          reach(arm,fore,hand,a.at,pole,much*(1-loose));arm.updateMatrixWorld(true);setRot(hand,a.hand);hand.updateMatrixWorld(true)
        }
        const w=much*loose*(1-raised[i]);if(w<.01)return
        // Free arms hang beside him and swing straight forward and back.
        for(const [b,child,wide] of [[arm,fore,.17],[fore,hand,.03]]){
          const d=pos(child).sub(pos(b)).normalize(),x=d.dot(aside)*side
          if(x<=wide)continue
          const to=d.clone().addScaledVector(aside,-side*(x-wide)).normalize()
          swing(b,d,to,w)
        }
        const d=pos(hand).sub(pos(fore)).normalize(),e=pos(fore).sub(pos(arm)).normalize()
        swing(fore,d,d.clone().lerp(e,.35).normalize(),w)
        // The hand goes on in the line of the forearm instead of standing off from it.
        const knuckle=bones[s+'HandMiddle1'];if(!knuckle)return
        hand.updateMatrixWorld(true);const h=pos(knuckle).sub(pos(hand)).normalize(),line=pos(hand).sub(pos(fore)).normalize()
        swing(hand,h,h.clone().lerp(line,.65).normalize(),w)
      })
      model.updateMatrixWorld(true)
    },
    reset(){much=0}
  }
}
