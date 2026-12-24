// How he carries himself over his steps. The recordings give the legs; the
// marker sets behind them say little about the pelvis, so it came out stiff and
// the trunk hung back. Here the hips go with the legs, the weight goes over the
// foot that carries it, the shoulders answer and the arms hang from them.
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
import {reach,pos,rot,setRot} from './reach.js'
import {createHand} from './grip.js'
const {clamp,damp,lerp,smoothstep}=M,DEG=Math.PI/180
export function createCarriage(rig,legs){
  const {bones}=rig,q=new Q(),axis=new V(),u=new V(),f=new V(),wide=[0,0],drop=[null,null],bend=[0,0],hinge=[new V(),new V()]
  const palms=['Left','Right'].map(n=>createHand(bones,n)),want=new Q()
  let side=0,rate=0,lead=0,lean=0,own=0,live=false
  const turn=(b,x,y,z,a)=>{if(Math.abs(a)<1e-5)return;setRot(b,rot(b).premultiply(q.setFromAxisAngle(axis.set(x,y,z),a)));b.updateMatrixWorld(true)}
  return {
    forget(){live=false;side=rate=lead=lean=0;drop[0]=drop[1]=null;wide[0]=wide[1]=bend[0]=bend[1]=0},
    // speed in m/s, on: weight of each foot, yaw: where the body faces.
    // own: the take is a man's whole walk as recorded, and stays that way.
    update(dt,w,speed,on,yaw,step=1,plain=false){
      if(w<.002){if(live)this.forget();return}
      const S=Math.sin(yaw),C=Math.cos(yaw),run=smoothstep(speed,2.1,3.6),go0=smoothstep(speed,.35,1.2)*w
      own=live?damp(own,plain?1:0,9,dt):plain?1:0;const go=go0*(1-own)
      const ahead=v=>v.x*S+v.z*C,left=v=>v.x*C-v.z*S
      const feet=legs.map(l=>[pos(l.foot),rot(l.foot),pos(l.knee).sub(pos(l.thigh))])
      // Shorter or longer steps, and feet nearly under him: they were set wide.
      const mid=pos(bones.Hips),near=1-lerp(.06,.28,run)*w*(1-own),far=1+(step-1)*w
      for(const [p] of feet){u.copy(p).sub(mid);const a=ahead(u)*far,b=left(u)*near;p.x=mid.x+S*a+C*b;p.z=mid.z+C*a-S*b}
      const reachable=clamp(ahead(u.copy(feet[0][0]).sub(feet[1][0]))/lerp(.62,.80,run),-1,1)
      if(!live){lead=reachable;live=true}
      lead=damp(lead,reachable,30,dt)
      // The weight passes from foot to foot like a mass, not like a switch.
      const quick=lerp(11,22,run);rate+=dt*(quick*quick*(on[0]-on[1]-side)-1.5*quick*rate);side+=dt*rate
      const over=clamp(side,-1,1)
      // Pelvis: forward with the leading leg, down on the free side, over the foot.
      const list=over*1.1*DEG*go,yawing=-lead*lerp(2.5,3.5,run)*DEG*go
      const hips=bones.Hips
      turn(hips,S,0,C,list);turn(hips,0,1,0,yawing)
      const shift=over*lerp(.010,.004,run)*go,to=pos(hips);to.x+=C*shift;to.z-=S*shift
      hips.position.copy(hips.parent.worldToLocal(to));hips.updateMatrixWorld(true)
      // The feet stay where the recording had them.
      legs.forEach((l,i)=>{reach(l.thigh,l.knee,l.foot,feet[i][0],feet[i][2]);setRot(l.foot,feet[i][1])});hips.updateMatrixWorld(true)
      // Chest: level again, turned against the hips, and brought up over them.
      const back=pos(bones.Neck).sub(pos(hips)),now=Math.atan2(ahead(back),back.y)
      const wish=lerp(lerp(2.6,4,smoothstep(speed,.8,1.8)),9,run)*DEG
      lean=damp(lean,clamp(wish-now,-3*DEG,8*DEG),2.2,dt)
      for(const n of ['Spine','Spine1','Spine2']){
        turn(bones[n],S,0,C,-(list*.33+over*lerp(.3,0,run)*DEG*go));turn(bones[n],0,1,0,-yawing*lerp(1,.72,run));turn(bones[n],C,0,-S,lean*go*.33)
      }
      for(const n of ['Neck','Head']){turn(bones[n],0,1,0,yawing*lerp(1,.58,run));turn(bones[n],S,0,C,over*.4*DEG*go*(1-run))};turn(bones.Neck,C,0,-S,-lean*go*.45);turn(bones.Head,C,0,-S,-lean*go*.45)
      // Arms: near the body, and in a run bent about square.
      ;['Left','Right'].forEach((n,i)=>{
        const s=i?-1:1,arm=bones[n+'Arm'],fore=bones[n+'ForeArm'],hand=bones[n+'Hand']
        u.copy(pos(fore)).sub(pos(arm));f.copy(pos(hand)).sub(pos(fore))
        const elbow=u.angleTo(f)
        if(own>.01)turn(arm,C,0,-S,Math.atan2(ahead(u),-u.y)*clamp((1-step)*.9,0,.4)*own*go0)
        // On these collar bones the recorded shoulders sit up by the ears. A man at
        // ease lets them hang: the middle comes down, the swing of a step stays.
        const collar=bones[n+'Shoulder'],c=pos(arm).sub(pos(collar)),fall=clamp(-11*DEG-Math.atan2(c.y,s*left(c)),-26*DEG,3*DEG)
        drop[i]=drop[i]==null?fall:damp(drop[i],fall,2.5,dt)
        turn(collar,S,0,C,s*drop[i]*go0);turn(arm,S,0,C,s*(6*DEG*own-drop[i])*go0)
        turn(arm,C,0,-S,-(lean*.9+lerp(2,0,run)*DEG)*go)
        u.copy(pos(fore)).sub(pos(arm))
        wide[i]=damp(wide[i],clamp(lerp(12.5,17,run)*DEG-Math.asin(clamp(s*left(u)/u.length(),-1,1)),-9*DEG,10*DEG),2.5,dt)
        turn(arm,S,0,C,s*wide[i]*go)
        // Short slow steps swing the arms less.
        turn(arm,C,0,-S,Math.atan2(ahead(u),-u.y)*clamp(lerp(.12+(1-step)*.9,0,run),0,.5)*go)
        const more=lerp(-elbow*.25+clamp(Math.atan2(ahead(u),-u.y)+.1,0,.6)*.25,clamp(97*DEG-elbow,0,45*DEG)*.62,run)*go
        bend[i]=damp(bend[i],more,10,dt)
        u.copy(pos(fore)).sub(pos(arm));f.copy(pos(hand)).sub(pos(fore));const a=u.cross(f).normalize().applyQuaternion(rot(arm).invert())
        // A nearly straight arm does not tell which way it bends: remember.
        if(hinge[i].lengthSq()<.5)hinge[i].copy(a);else hinge[i].lerp(a,Math.min(1,smoothstep(elbow,.15,.7)*12*dt)).normalize()
        a.copy(hinge[i]).applyQuaternion(rot(arm));turn(fore,a.x,a.y,a.z,bend[i])
        // The whole arm hangs in one plane: the forearm follows the upper arm out
        // from the body instead of folding across the belly.
        u.copy(pos(fore)).sub(pos(arm));f.copy(pos(hand)).sub(pos(fore))
        const out=Math.asin(clamp(s*left(u)/u.length(),-1,1))*.75,now=Math.asin(clamp(s*left(f)/f.length(),-1,1))
        const by=clamp(out-now,-.35,.75)*(1-run*.75)*go,flat=f.dot(u.set(S,0,C))/f.length()
        u.set(S,0,C).multiplyScalar(-f.y).add(axis.set(0,flat*f.length(),0));if(u.lengthSq()>1e-6){u.normalize();turn(fore,u.x,u.y,u.z,s*by)}
        // Palms to the thighs, thumbs ahead, fingers half closed.
        const palm=palms[i];f.copy(pos(hand)).sub(pos(fore)).normalize()
        const fingers=f.clone().addScaledVector(u.set(S,0,C),.10),inward=new V(-s*C,0,s*S).addScaledVector(u.set(S,0,C),-lerp(.45,.05,run))
        want.copy(palm.turn({fingers:fingers.normalize(),palm:inward.normalize()}))
        const d=want.clone().multiply(rot(hand).invert()),twist=2*Math.atan2(d.x*f.x+d.y*f.y+d.z*f.z,d.w),tw=Math.atan2(Math.sin(twist),Math.cos(twist))
        turn(fore,f.x,f.y,f.z,tw*.55*go0)
        hand.quaternion.slerp(rot(hand.parent).invert().multiply(want),go0*.92);palm.close(lerp(.36,.8,run),go0*.9)
      })
    }
  }
}
