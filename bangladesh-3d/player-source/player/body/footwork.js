// Whole-body responses that start at the feet: hard stops, landings, slopes,
// near falls and sitting down on the ground.
import * as T from 'three'
import {R} from '../rge/physics.js'
import {reach,pos,setRot} from './reach.js'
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
  const TH=-.55,KN=.6
  let PUSH=4.3 // The controller's take-off speed.
  // Which of a take and its mirror image is closer to the legs as they are now.
  const swing=joints.map((b,i)=>/Leg$/.test(rig.names[i])?i:-1).filter(i=>i>=0)
  function nearer(name,time,otherwise){
    const cost=[false,true].map(m=>{rig.sample(name,time,pose,m);return swing.reduce((n,i)=>n+pose[i].angleTo(joints[i].quaternion),0)})
    return Math.abs(cost[0]-cost[1])<.05?otherwise:cost[1]<cost[0]
  }
  function jumping(dt,wish,animation){
    const {momentum}=actor
    air=actor.grounded?0:air+dt
    if(!actor.grounded&&(!leap||leap.down)){
      const name=momentum.speed>1.7?'LeapRun':'LeapStand'
      // The recorded runner leaves from the right foot.
      const p=animation.phase
      leap={name,mirror:name==='LeapRun'&&nearer(name,jumps[name].off,p>.25&&p<.72),t:jumps[name].off,w:0,down:0,out:0,jumped:actor.rise>2,from:leap?.w||0}
    }
    // Knees bend and arms swing back before the feet leave.
    if(actor.windup!=null&&actor.grounded&&(!leap||leap.down)){
      leap={name:'LeapStand',mirror:false,t:.10,w:0,down:0,out:0,jumped:true,from:0,wind:0}
    }
    if(!leap)return
    if(leap.wind!=null&&actor.grounded&&!leap.down){
      if(actor.windup==null){leap=null;return}
      leap.wind+=dt
      const clip=rig.clips.LeapStand
      leap.t=.10+.32*Math.min(1,actor.windup);leap.w=ease(leap.wind,0,.14)
      rig.sample('LeapStand',Math.min(leap.t,clip.duration),pose)
      joints.forEach((b,i)=>b.quaternion.slerp(pose[i],leap.w))
      bones.Head.rotateX(.42*leap.w)
      model.updateMatrixWorld(true)
      model.position.y+=clamp(group.position.y-.85+pose.hips.y-.012-pos(bones.Hips).y,-.36,.03)*leap.w
      model.updateMatrixWorld(true)
      return
    }
    if(leap.wind!=null){leap.from=leap.w;leap.wind=null;PUSH=actor.axes.leap||4.3}
    const j=jumps[leap.name],clip=rig.clips[leap.name]
    if(!actor.grounded){
      // Follow the real flight: rising, floating at the top, reaching down.
      const u=clamp((PUSH-actor.rise)/(2*PUSH),0,1)
      leap.t=Math.max(leap.t,j.off+(j.touch-.03-j.off)*u)
      leap.w=Math.max(leap.from*(1-ease(air,0,.2)),ease(air,0,leap.name==='LeapRun'?.21:leap.jumped?.13:.34))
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
    // The takes were leaps for distance: here the arms swing and the legs
    // spread less, and the knees come up a little on the way.
    const long=leap.name==='LeapRun',fly=actor.grounded?0:leap.w*Math.sin(Math.PI*clamp((PUSH-actor.rise)/(2*PUSH),0,1))
    leap.soft=actor.grounded?Math.max(0,(leap.soft??0)-dt*4):1
    joints.forEach((b,i)=>b.quaternion.slerp(pose[i],leap.w*(1-(leap.soft||0)*(/(Arm|Hand)/.test(rig.names[i])?.5:long&&/Leg|Foot|Toe/.test(rig.names[i])?.3:0))))
    if(!long&&fly>0)for(const n of ['Left','Right']){bones[n+'UpLeg'].rotateX(TH*fly);bones[n+'Leg'].rotateX(KN*fly)}
    bones.Head.rotateX(.2*leap.w) // Eyes on the landing.
    model.updateMatrixWorld(true)
    if(leap.down){
      const y=group.position.y-.85+pose.hips.y-.012-pos(bones.Hips).y
      model.position.y+=clamp(y,-.36,.03)*leap.w
      model.updateMatrixWorld(true)
    }
  }
  // Sitting on something: the recording gives the body, the bench its height
  // and the ground the feet.
  const BENCH={down:1.5,low:1.75,up:5.55,end:6.8}
  const flat=legs.map(l=>l.foot.getWorldQuaternion(new T.Quaternion()).premultiply(model.getWorldQuaternion(new T.Quaternion()).invert()))
  function benchPose(dt){
    const {bench}=seat
    seat.time+=dt
    if(seat.stage==='down'){seat.t+=dt*1.1;if(seat.t>=BENCH.down)seat.stage='sit'}
    else if(seat.stage==='sit'){
      // Drift back and forth through the quiet part of the recording.
      seat.hold=(seat.hold||0)+dt*.6
      const span=BENCH.up-BENCH.low,u=seat.hold%(2*span)
      seat.t=damp(seat.t,BENCH.low+(u<span?u:2*span-u),4,dt)
    }else{
      seat.t+=dt*1.15
      if(seat.t>=BENCH.end){seat=null;return false}
    }
    const t=seat.t
    rig.sample('Bench',t,pose)
    joints.forEach((b,i)=>b.quaternion.copy(pose[i]))
    // The performer folded right over a low stool. A bench needs less.
    model.updateMatrixWorld(true)
    const nose=b=>Math.asin(clamp(-rig.live(b,new V(0,0,1)).y,-1,1))
    const over=Math.max(0,nose('Spine2')-(bench.upright?.04:.52))*(bench.upright?ease(seat.t,.9,1.5)*(1-ease(seat.t,BENCH.up,BENCH.up+.4)):1)
    if(over){for(const n of ['Spine','Spine1','Spine2'])bones[n].rotateX(-over*(bench.upright?.33:.27));model.updateMatrixWorld(true)}
    const down=Math.max(0,nose('Head')-.38)
    if(down){bones.Neck.rotateX(-down*.35);bones.Head.rotateX(-down*.6)}
    // 0 standing, 1 on the seat.
    const deep=seat.deep??=Math.min(...Array.from({length:30},(_,i)=>rig.sample('Bench',BENCH.low+i*.1,[]).hips.y))
    rig.sample('Bench',t,pose)
    const k=clamp((rig.tall-pose.hips.y)/(rig.tall-deep),0,1)
    model.position.copy(origin)
    model.updateMatrixWorld(true)
    const ground=group.position.y-.85
    const goal=local(new V(0,0,-bench.back*ease(k,0,1))).add(group.position)
    goal.y=ground+T.MathUtils.lerp(pose.hips.y,bench.top+.105,k)
    model.position.add(goal.sub(pos(bones.Hips)))
    model.updateMatrixWorld(true)
    legs.forEach((l,i)=>{
      const s=i?-1:1,own=pos(l.foot),w=ease(k,0,.35)
      const over=bench.over||0,far=over*ease(k,.04+.10*i,.62+.12*i),at=local(new V(s*(.115+.07*w),0,.05-.03*i+far-(bench.upright?.13*w:0))).add(group.position)
      // Over a bench that stands at a table the feet are lifted one after the other.
      at.y=ground+.078+(over?.44*Math.sin(Math.PI*far/over):0)
      reach(l.thigh,l.knee,l.foot,own.lerp(at,Math.max(w,.0)),local(new V(s*(.16+.30*w),.35,1)))
      setRot(l.foot,l.foot.getWorldQuaternion(new T.Quaternion()).slerp(model.getWorldQuaternion(new T.Quaternion()).multiply(flat[i]),Math.max(w,.4)))
    })
    model.updateMatrixWorld(true)
    if(bench.bed)lieDown(dt)
    return true
  }
  // From the edge of the bed down on his back and up again: the trunk goes over
  // to the pillow while the legs come up after it.
  const sat=[]
  function lieDown(dt){
    const bed=seat.bench.bed
    seat.lie=clamp((seat.lie||0)+(seat.want&&seat.stage==='sit'?dt/2.3:-dt/2),0,1)
    if(!seat.lie)return
    const u=ease(seat.lie,0,1),late=ease(seat.lie,.25,1),hips=bones.Hips,from=pos(hips),turn=hips.getWorldQuaternion(new T.Quaternion())
    joints.forEach((b,i)=>(sat[i]??=new T.Quaternion()).copy(b.quaternion))
    stands();joints.forEach((b,i)=>b.quaternion.copy(upright[i]));model.updateMatrixWorld(true)
    const f=local(new V(0,0,1)),head=new V(-Math.sin(bed.a),0,-Math.cos(bed.a)),m=(x,y,z)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
    const flat=m(head.clone().cross(Y),head,Y.clone()).multiply(m(Y.clone().cross(f),Y.clone(),f).invert()).multiply(hips.getWorldQuaternion(new T.Quaternion()))
    joints.forEach((b,i)=>b.quaternion.slerpQuaternions(sat[i],upright[i],/Leg|Foot|Toe/.test(rig.names[i])?late:u))
    hips.quaternion.copy(hips.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(turn.slerp(flat,u)))
    const goal=from.lerp(bed.p.clone().add(new V(0,.075,0)).addScaledVector(head,.03),u);goal.y+=.07*Math.sin(Math.PI*u)
    // On his back: a pillow under the head, arms beside him, slow breath.
    bones.Head.rotateX(.16*u);bones.Spine.rotateX(.07*u);bones.Spine2.rotateX(.05*u);bones.Spine1.rotateX(.014*u*Math.sin(seat.time*1.25))
    model.updateMatrixWorld(true);model.position.add(goal.sub(pos(hips)));model.updateMatrixWorld(true)
    const belly=late*ease(u,.5,1)
    for(const [side,s] of [['Left',1],['Right',-1]]){
      const left=head.clone().cross(Y).normalize(),rest=pos(bones[side+'Arm']).addScaledVector(head,-.62*rig.leg).addScaledVector(left,s*.11).setY(bed.p.y+.075)
      reach(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],pos(bones[side+'Hand']).lerp(rest,belly),left.clone().multiplyScalar(s).addScaledVector(Y,.12))
      bones[side+'Hand'].quaternion.slerp(new T.Quaternion(),belly)
    }
    model.updateMatrixWorld(true)
  }
  const stands=()=>{if(!upright.length){rig.sample('SitRise',rig.clips.SitRise.duration,pose);pose.forEach(q=>upright.push(q.clone()));upright.y=pose.hips.y}}
  // Down on the ground the way men sit in the village: feet apart, a deep squat,
  // one hand to the ground behind, down on the seat, knees up and wide, forearms
  // resting on them. The feet never leave their place. Drawn by hand, no recording.
  // u, hips up, hips back, trunk forward, hands to: knees, ground behind
  const LOW=[[0,0,0,0,0,0],[.30,.62,.13,.62,.75,0],[.56,.32,.12,.70,1,0],[.76,.21,.25,.42,.35,1],[.90,.125,.33,.20,.4,.9],[1,.118,.335,.30,1,0]]
  function low5(u){
    const i=Math.max(1,LOW.findIndex(k=>k[0]>=u)),a=LOW[i-1],b=LOW[i],w=ease(u,a[0],b[0])
    return a.map((n,k)=>n+(b[k]-n)*w)
  }
  const upright=[]
  function groundPose(u,t){
    stands()
    const [,up,back,lean,knees,ground]=low5(u),w=ease(u,0,.22),breath=.012*Math.sin(t*1.5),high=u<.30?T.MathUtils.lerp(upright.y,.62,ease(u,0,.30)):up
    joints.forEach((b,i)=>b.quaternion.copy(upright[i]))
    model.position.copy(origin);model.updateMatrixWorld(true)
    // The bend is shared between the hips and the back; the face stays up.
    bones.Hips.rotateX(lean*.42);bones.Spine.rotateX(lean*.24+breath);bones.Spine1.rotateX(lean*.20);bones.Spine2.rotateX(lean*.14)
    bones.Neck.rotateX(-lean*.32);bones.Head.rotateX(-lean*.42)
    model.updateMatrixWorld(true)
    bones.Head.rotateY(.16*Math.sin(t*.37)*Math.min(1,t/3))
    const base=group.position.y-.85,goal=local(new V(0,0,-back)).add(group.position)
    goal.y=base+high
    model.position.add(goal.sub(pos(bones.Hips)));model.updateMatrixWorld(true)
    legs.forEach((l,i)=>{
      const s=i?-1:1,at=local(new V(s*.165,0,.14-.02*i)).add(group.position);at.y=base+.082
      reach(l.thigh,l.knee,l.foot,pos(l.foot).lerp(at,w),local(new V(s*(.30+.12*w),.25+1.1*ease(u,.5,.95),1-.6*ease(u,.5,.95))))
      const out=new T.Quaternion().setFromAxisAngle(Y,s*.30)
      setRot(l.foot,l.foot.getWorldQuaternion(new T.Quaternion()).slerp(model.getWorldQuaternion(new T.Quaternion()).multiply(out).multiply(flat[i]),w))
    })
    model.updateMatrixWorld(true)
    for(const [side,s] of [['Left',1],['Right',-1]]){
      const knee=pos(bones[side+'Leg']),hand=bones[side+'Hand']
      // Forearm across the knee, the hand hanging loose in front of it.
      const rest=knee.clone().add(local(new V(-s*.07,.035,.13)))
      reach(bones[side+'Arm'],bones[side+'ForeArm'],hand,pos(hand).lerp(rest,knees*(s<0?1-ground:1)),local(new V(s*.75,-.55,-.2)))
      if(s<0&&ground>.01){
        const prop=local(new V(-.27,0,-back-.20)).add(group.position);prop.y=base+.085
        reach(bones[side+'Arm'],bones[side+'ForeArm'],hand,pos(hand).lerp(prop,ground),local(new V(-.5,0,-1)))
      }
      hand.rotateX(.25*knees*(1-(s<0?ground:0)))
    }
    model.updateMatrixWorld(true)
  }
  return {
    get leaping(){return leap?.w||0},
    get slope(){return Math.abs(grade)},
    get lean(){return clamp(.42*grade,-.09,.13)},
    get hurry(){return 1+.55*off*strength},
    get halting(){return !!halt},
    get seat(){return seat?.lie>.5&&seat.want?'lie':seat?.stage||null},
    lie(){if(seat?.bench?.bed)seat.want=true},
    // How far the hands may rest on the thighs, on a bench.
    get lap(){return seat?.bench?ease(seat.t,.95,1.6)*(1-ease(seat.t,BENCH.up,BENCH.up+.45))*(1-ease(seat.lie||0,0,.3)):0},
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
          deep:T.MathUtils.lerp(.30,.44,T.MathUtils.smoothstep(momentum.speed,3,5.3))}
      }
      if(halt){
        const c=rig.clips.Halt
        halt.t+=dt
        const go=wish>.05||!actor.grounded||off>.1
        const v=Math.min(momentum.speed,rig.speed('Halt',halt.t)*halt.k)
        if(go||v<.5||halt.t>c.duration-.06)halt.out+=dt
        axes.drive=halt.out?null:v
        halt.w=ease(halt.t,0,.3)*(1-ease(halt.out,0,.34))
        if(halt.out>.34)halt=null
        else{
          rig.sample('Halt',halt.t,pose,halt.mirror)
          halt.contact=pose.contact
          const w=halt.w*halt.deep
          // He threw his arms out for balance on a slippery floor. Not needed here.
          joints.forEach((b,i)=>b.quaternion.slerp(pose[i],w*(/Arm|Hand|Shoulder/.test(rig.names[i])?.22:/Spine|Neck|Head/.test(rig.names[i])?.4:1)))
          // Brake with the legs; keep the chest up and the eyes ahead.
          const up=halt.w*T.MathUtils.smoothstep(momentum.speed,.6,3.2);bones.Spine1.rotateX(-.10*up);bones.Spine2.rotateX(-.08*up);bones.Head.rotateX(-.08*up)
          // He came to that stop bent over to one side. Upright over the hips instead.
          model.updateMatrixWorld(true)
          const lift=pos(bones.Neck).sub(pos(bones.Hips)),tip=Math.atan2(lift.dot(local(new V(1,0,0))),lift.y)*.85*halt.w
          setRot(bones.Spine,bones.Spine.getWorldQuaternion(new T.Quaternion()).premultiply(new T.Quaternion().setFromAxisAngle(local(new V(0,0,1)),tip)))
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
    sit(bench){
      if(seat)return false
      if(bench)seat={stage:'down',t:0,time:0,bench,feet:legs.map(l=>pos(l.foot)),turn:model.rotation.y}
      else seat={stage:'down',t:0,time:0}
      return true
    },
    stand(){if(seat?.lie>0){seat.want=false;return}if(seat?.bench){if(seat.stage!=='up'){seat.t=seat.stage==='down'?Math.max(BENCH.up,BENCH.end-seat.t):Math.max(BENCH.up,seat.t);seat.stage='up'}}
      else if(seat&&seat.stage!=='up')seat={stage:'up',t:seat.stage==='down'?seat.t:1,time:0}},
    sitting(dt){
      if(!seat)return false
      if(seat.bench)return benchPose(dt)
      seat.time+=dt
      if(seat.stage==='down'){seat.t+=dt/1.55;if(seat.t>=1)seat={stage:'sit',t:1,time:0}}
      else if(seat.stage==='up'){seat.t-=dt/1.3;if(seat.t<=0){seat=null;return false}}
      groundPose(seat.t,seat.stage==='sit'?seat.time:0)
      return true
    }
  }
}
