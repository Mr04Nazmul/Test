// Whole-body responses that start at the feet: hard stops, landings, slopes,
// near falls and sitting down on the ground.
import * as T from 'three'
import {R} from '../rge/physics.js'
import {reach,pos} from './reach.js'
const V=T.Vector3,Y=new V(0,1,0),{clamp,damp,smootherstep:ease}=T.MathUtils
export function createFootwork({rig,model,group,legs,actor,world,origin}){
  let halt=null,sink=0,sinkRate=0,drop=0,grade=0,lastY=null,off=0,strength=0,seat=null,leap=null,air=0
  const pose=[],{bones,joints}=rig
  const local=v=>v.applyQuaternion(model.quaternion)
  const front=()=>{ // positive when the left foot leads
    const d=pos(legs[0].foot).sub(pos(legs[1].foot)).applyQuaternion(model.quaternion.clone().invert())
    return d.z
  }
  // Carry the model so that its hips meet a point given over the ground.
  function carry(x,y,z,w){
    model.updateMatrixWorld(true)
    const goal=local(new V(x,0,z)).add(group.position)
    goal.y=group.position.y-.85+y
    const now=pos(bones.Hips)
    model.position.addScaledVector(goal.sub(now),w)
  }
  // Seconds into the recorded jumps: feet leaving, feet touching, finished.
  const jumps={LeapStand:{off:.42,touch:1.03,end:1.72},LeapRun:{off:.10,touch:.67,end:1.0}}
  const PUSH=4.3 // The controller's take-off speed.
  function jumping(dt,wish,animation){
    const {momentum}=actor
    air=actor.grounded?0:air+dt
    if(!actor.grounded&&(!leap||leap.down)){
      const name=momentum.speed>1.7?'LeapRun':'LeapStand'
      // The recorded runner leaves from the right foot.
      const p=animation.phase
      leap={name,mirror:name==='LeapRun'&&p>.25&&p<.72,t:jumps[name].off,w:0,down:0,out:0,jumped:actor.rise>2,from:leap?.w||0}
    }
    if(!leap)return
    const j=jumps[leap.name],clip=rig.clips[leap.name]
    if(!actor.grounded){
      // Follow the real flight: rising, floating at the top, reaching down.
      const u=clamp((PUSH-actor.rise)/(2*PUSH),0,1)
      leap.t=Math.max(leap.t,j.off+(j.touch-.03-j.off)*u)
      leap.w=Math.max(leap.from*(1-ease(air,0,.2)),ease(air,0,leap.jumped?.13:.34))
    }else{
      if(!leap.down){
        leap.top=leap.w;leap.t=Math.max(leap.t,j.touch-.02)
        if(leap.name==='LeapRun'&&leap.w>.5)animation.phase=leap.mirror?.84:.34
      }
      leap.down+=dt;leap.t+=dt*(leap.name==='LeapStand'?1.12:1)
      if(wish>.05||leap.name==='LeapRun'||leap.t>j.end-.35||leap.top<.6)leap.out+=dt
      leap.w=leap.top*(1-ease(leap.out,0,leap.name==='LeapRun'?.26:.34))
      if(leap.w<=.001){leap=null;return}
    }
    rig.sample(leap.name,Math.min(leap.t,clip.duration),pose,leap.mirror)
    joints.forEach((b,i)=>b.quaternion.slerp(pose[i],leap.w))
    bones.Head.rotateX(.2*leap.w) // Eyes on the landing.
    model.updateMatrixWorld(true)
    if(leap.down){
      const y=group.position.y-.85+pose.hips.y-.012-pos(bones.Hips).y
      model.position.y+=clamp(y,-.36,.03)*leap.w
      model.updateMatrixWorld(true)
    }
  }
  return {
    get leaping(){return leap?.w||0},
    get lean(){return clamp(.42*grade,-.09,.13)},
    get hurry(){return 1+.55*off*strength},
    get halting(){return !!halt},
    get seat(){return seat?.stage||null},
    get offBalance(){return off},
    reset(){halt=null;actor.axes.drive=null;sink=sinkRate=drop=grade=off=0;lastY=null;seat=leap=null},
    // Knees and hips absorb the measured touchdown speed.
    land(v){sinkRate+=clamp(v,0,9)*(leap?.w>.5?.16:.62)},
    stagger(k){off=1;strength=k},
    support(i){
      if(leap?.down&&leap.name==='LeapStand'&&leap.w>.5)return 1
      if(!halt||halt.w<.5)return undefined
      return halt.contact>>(halt.mirror?1-i:i)&1
    },
    update(dt,forward,settle,animation){
      const {momentum,axes}=actor,wish=Math.hypot(axes.x,axes.z)
      // Take over the stop with recorded steps while the shoes grip.
      if(!halt&&!leap&&actor.grounded&&wish<.05&&momentum.speed>2.6&&momentum.state.mu>.56&&off<.1){
        rig.sample('Halt',0,pose)
        const lead=rig.halt??=(()=>{
          const a=new V(0,-1,0),l=rig.axis('Halt',0,a.clone(),'LeftUpLeg').z,r=rig.axis('Halt',0,a.clone(),'RightUpLeg').z
          return l-r
        })()
        halt={t:0,w:0,mirror:front()*lead<0,k:momentum.speed/Math.max(1,rig.speed('Halt',0)),contact:0,out:0,
          // A jog needs a shallow brake, a sprint a deeper one.
          deep:T.MathUtils.lerp(.42,.62,T.MathUtils.smoothstep(momentum.speed,3,5.3))}
      }
      if(halt){
        const c=rig.clips.Halt
        halt.t+=dt
        const go=wish>.05||!actor.grounded||off>.1
        const v=Math.min(momentum.speed,rig.speed('Halt',halt.t)*halt.k)
        if(go||v<.5||halt.t>c.duration-.06)halt.out+=dt
        axes.drive=halt.out?null:v
        halt.w=ease(halt.t,0,.16)*(1-ease(halt.out,0,.34))
        if(halt.out>.34)halt=null
        else{
          rig.sample('Halt',halt.t,pose,halt.mirror)
          halt.contact=pose.contact
          const w=halt.w*halt.deep
          joints.forEach((b,i)=>b.quaternion.slerp(pose[i],w))
          // Brake with the legs; keep the chest up and the eyes ahead.
          const up=halt.w*T.MathUtils.smoothstep(momentum.speed,.6,3.2);bones.Spine1.rotateX(-.10*up);bones.Spine2.rotateX(-.08*up);bones.Head.rotateX(-.08*up)
          model.updateMatrixWorld(true)
          const y=group.position.y-.85+pose.hips.y-.012-pos(bones.Hips).y
          model.position.y+=clamp(y,-.3,.03)*w
        }
      }
      jumping(dt,wish,animation)
      // Spring from the landing, on top of any deliberate bend.
      sinkRate+=dt*(-150*sink-17*sinkRate);sink+=sinkRate*dt
      sink=clamp(sink,-.01,.21)
      // Lower the pelvis for the foot standing lower down the slope.
      const base=group.position.y-.85
      let low=0
      if(actor.grounded){
        for(const {foot} of legs){
          const p=pos(foot)
          const hit=world.castRay(new R.Ray({x:p.x,y:base+.4,z:p.z},{x:0,y:-1,z:0}),.75,true,R.QueryFilterFlags.ONLY_FIXED)
          if(hit)low=Math.min(low,.4-hit.timeOfImpact)
        }
        if(low<-.24)low=0 // Standing on an edge: the foot has nothing under it.
      }
      drop=damp(drop,-low*(actor.speed<.4?1:.55),11,dt)
      if(lastY!=null&&actor.grounded&&actor.speed>.4)grade=damp(grade,clamp((group.position.y-lastY)/dt/actor.speed,-.6,.6),5,dt)
      else grade=damp(grade,0,5,dt)
      lastY=group.position.y
      off=Math.max(0,off-dt/.95)
      model.position.y-=Math.min(.24,sink+drop+settle+.05*off*strength)
      model.updateMatrixWorld(true)
    },
    // Arms go out while balance is in doubt.
    arms(){
      if(off<.01)return
      const w=ease(off,0,.35)*(1-ease(off,.86,1))*Math.min(1,.45+strength*.55),beat=off*13
      for(const [side,s] of [['Left',1],['Right',-1]]){
        const goal=pos(bones.Spine2).add(local(new V(s*(.50+.05*Math.sin(beat)),-.02+.13*Math.sin(beat+s),.17+.10*Math.cos(beat*.8+s))))
        reach(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],goal,local(new V(s*.3,-1,-.5)),w)
      }
    },
    sit(){if(!seat){seat={stage:'down',t:rig.clips.SitRise.duration,time:0};return true}return false},
    stand(){if(seat&&seat.stage!=='up')seat={stage:'up',t:seat.stage==='down'?seat.t:0,time:0}},
    sitting(dt){
      if(!seat)return false
      const rise=rig.clips.SitRise,hold=rig.clips.SitGround
      seat.time+=dt
      if(seat.stage==='down'){
        // Lowering is the recorded rise run backwards.
        seat.t-=dt*1.55
        rig.sample('SitRise',Math.max(0,seat.t),pose)
        if(seat.t<=0)seat={stage:'sit',t:0,time:0}
      }else if(seat.stage==='sit'){
        const u=seat.time/4.2,d=hold.duration
        rig.sample('SitGround',d*(.5+.5*Math.cos(u*Math.PI)),pose)
      }else{
        seat.t+=dt*1.35
        rig.sample('SitRise',Math.min(rise.duration,seat.t),pose)
        if(seat.t>=rise.duration){seat=null;return false}
      }
      joints.forEach((b,i)=>b.quaternion.copy(pose[i]))
      // Meet the ordinary standing height at either end.
      const near=seat.stage==='sit'?0:1-ease(rise.duration-seat.t,0,.5)
      model.position.copy(origin)
      carry(pose.hips.x*(1-near),pose.hips.y,pose.hips.z*(1-near),1-near)
      return true
    }
  }
}
