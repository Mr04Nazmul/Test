// How a person carries himself. The recorded walk gives the rhythm; here every
// villager gets his own length of step, back, shoulders and hands. Standing, the
// weight rests on one leg and goes over to the other now and then, and nobody
// turns on the spot without moving his feet.
import {MathUtils as M,Quaternion as Q,Vector3 as V} from 'three'
import {pos,rot,setRot,reach} from './reach.js'
import {createHand} from './grip.js'
const {damp,clamp,smootherstep:ease}=M
const near=a=>Math.atan2(Math.sin(a),Math.cos(a))

// step: length of a step against the recorded one, pace: walking speed, stoop:
// back bent forward, gaze: where the eyes rest, wide/out: how the feet stand,
// rest: what the hands do while standing, walk: what they do on the way.
const plain={step:.92,pace:1,stoop:.02,gaze:-.05,wide:.105,out:.22,rest:['hang'],walk:null,swing:.15}
const old={step:.74,pace:.72,stoop:.11,gaze:-.13,wide:.10,out:.26,swing:.35}
const woman={step:.76,pace:.84,stoop:.02,gaze:-.09,wide:.075,out:.14,swing:.30}
const people={
  rahim:{pace:.95,side:'Right',stoop:.05,rest:['gamcha','hang','hip'],walk:'gamcha'},
  moriom:{...woman,rest:['front','hang','shawl']},
  kader:{...old,rest:['back','front'],walk:'back'},
  amina:{...woman,pace:.80,rest:['shawl','front','hang'],walk:'shawl'},
  nahid:{pace:1.05,step:.96,rest:['hip','hang','gamcha'],swing:0},
  kabir:{pace:.93,step:.88,stoop:0,rest:['back','fold','hang']},
  hujur:{pace:.84,step:.82,gaze:-.12,rest:['front','back'],swing:.3},
  babul:{stoop:.06,wide:.125,rest:['gamcha','hip','hang']},
  selim:{side:'Right',pace:.97,stoop:.05,rest:['fold','hang','hip']},
  rubel:{pace:1.08,step:.98,stoop:-.01,gaze:-.02,rest:['hip','fold','hang'],swing:0},
  rokeya:{...woman,...old,step:.62,pace:.60,stoop:.19,wide:.08,rest:['front','shawl'],walk:'shawl'},
  shefali:{...woman,rest:['front','hip','hang']},
  jobbar:{pace:.82,step:.84,stoop:-.02,gaze:-.02,wide:.12,rest:['back','fold'],walk:'back'},
  harun:{...old,pace:.80,step:.80,stoop:.06,rest:['front','back']},
  liton:{rest:['gamcha','hang','fold'],pace:1.02},
  moyna:{...woman,pace:.92,step:.82,stoop:0,rest:['shawl','front','hip']},
  nasima:{...woman,pace:.90,rest:['front','hang']},
  jamal:{stoop:.05,wide:.12,rest:['hip','hang','fold']},
  shop4:{...old,rest:['front','back']},shop5:{side:'Right',...old,stoop:.07,rest:['gamcha','back']},shop3:{rest:['gamcha','front']},shop1:{rest:['fold','hang']},
  mitu:{...woman,pace:.92,step:.82,stoop:0,rest:['shawl','front']},jhuma:{...woman,pace:.90,step:.80,rest:['front','hip','shawl']},poly:{...woman,stoop:0,rest:['front','hang','shawl']},
  sathi:{...woman,rest:['hip','front','hang']},rubina:{...woman,pace:.80,rest:['front','hip']},lipi:{...woman,pace:.90,rest:['shawl','front','hang'],walk:'shawl'},asma:{...woman,pace:.80,rest:['hip','shawl']},kohinur:{...woman,...old,step:.66,pace:.66,stoop:.14,wide:.08,rest:['front','shawl']},
  kashem:{...old,rest:['back','front'],walk:'back'},idris:{pace:.84,step:.82,gaze:-.12,rest:['front','back'],swing:.3},bashir:{pace:.86,step:.84,stoop:-.02,wide:.125,rest:['gamcha','hip','fold']},nitai:{...old,step:.80,pace:.80,stoop:.05,rest:['gamcha','back']},rasel:{pace:1.08,step:.98,stoop:-.01,rest:['hip','fold','hang'],swing:0}
}
export const manners=(id,serial=0)=>({...plain,...(people[id]||{rest:[['hang','fold'],['hip','hang'],['back','hang']][serial%3]})})

// Where the hands go: from which bone, how far, elbow, fingers, palm, how closed.
// x is outwards on that hand's own side.
const poses={
  back:{both:true,at:(s,top)=>['Hips',[.028,.055,top?-.200:-.165]],pole:[1,-.25,-.55],fingers:[-.88,-.42,-.06],palm:[-.15,0,-1],shut:.42},
  front:{both:true,at:(s,top)=>['Hips',[.022,.030,top?.205:.170]],pole:[1,-.5,-.35],fingers:[-.80,-.58,.10],palm:[-.10,.05,-1],shut:.34},
  fold:{both:true,at:(s,top)=>['Spine2',top?[-.115,-.125,.185]:[-.085,-.165,.150]],pole:[.85,-1,.25],fingers:[-.90,top?.32:.10,-.22],palm:[-.12,-.10,-1],shut:.30},
  hip:{at:()=>['Hips',[.190,.100,.000]],pole:[1,.05,-.65],fingers:[-.55,-.62,.55],palm:[-.9,.1,-.35],shut:.40},
  // One end of the gamcha, or the edge of the sari, held on the chest.
  gamcha:{at:()=>['Spine2',[.110,-.150,.165]],pole:[.60,-1,-.25],fingers:[-.45,.62,.45],palm:[-.35,-.10,-1],shut:.85},
  shawl:{at:()=>['Spine2',[.050,-.125,.185]],pole:[.60,-1,-.05],fingers:[-.72,.66,.10],palm:[-.25,-.15,-1],shut:.75}
}

// Call in the bind pose.
export function createManner(rig,model,own,random=Math.random){
  const {bones}=rig,size=rig.leg/.8,hands={Left:createHand(bones,'Left'),Right:createHand(bones,'Right')}
  model.updateMatrixWorld(true)
  const home=rot(model).invert(),origin=pos(model),put=new V(),ax=new V(),q=new Q(),kept=new V(),sides=[['Left',1],['Right',-1]]
  const feet=sides.map(([n,s])=>{
    const thigh=bones[n+'UpLeg'],knee=bones[n+'Leg'],foot=bones[n+'Foot'],p=pos(foot).sub(origin).applyQuaternion(home),t=pos(bones[n+'ToeBase']).sub(pos(foot)).applyQuaternion(home)
    return {s,thigh,knee,foot,high:p.y,z:p.z,long:pos(thigh).distanceTo(pos(knee))+pos(knee).distanceTo(pos(foot)),
      // The foot turned straight ahead.
      flat:new Q().setFromAxisAngle(new V(0,1,0),-Math.atan2(t.x,t.z)).multiply(home.clone().multiply(rot(foot))),p:null}
  })
  let turned=0,yaw=0,ahead=new V(),beside=new V(),held=false,plant=0,rise=0,load=random()<.5?-.8:.8,want=load,wait=3+random()*5,lead=random()<.5?1:-1,clock=random()*90,nod=null
  let pose=own.rest[0],side=own.side||(random()<.5?'Left':'Right'),shown=0,change=5+random()*12,next=null
  const drop=[null,null]
  const world=(x,y,z,out=new V())=>out.copy(model.position).addScaledVector(beside,x).addScaledVector(ahead,z).setY(model.position.y+y)
  const spin=(b,axis,a)=>{setRot(b,rot(b).premultiply(q.setFromAxisAngle(axis,a)));b.updateMatrixWorld(true)}
  const dir=(v,s)=>new V().addScaledVector(beside,v[0]*s).addScaledVector(ahead,v[2]).setY(v[1]).normalize()
  function stance(f){return world(f.s*own.wide*size,f.high,f.z+f.s*lead*.045*size)}
  function legs(dt,still,ankles){
    // Take the feet over where the walk left them.
    if(still&&!feet[0].p)feet.forEach((f,i)=>{
      const [p,r]=ankles[i],toe=new V(0,0,1).applyQuaternion(r.clone().multiply(f.flat.clone().invert()))
      f.p=p.clone();f.yaw=Math.atan2(toe.x,toe.z);f.t=p.y>model.position.y+f.high+.03?0:null;f.from=p.clone();f.was=f.yaw
      if(f.t==null)f.p.y=model.position.y+f.high
    })
    plant=damp(plant,still?1:0,9,dt)
    if(!still&&plant<.02){plant=0;feet.forEach(f=>f.p=null)}
    if(!feet[0].p)return
    if(still){
      const off=feet.map(f=>{const g=stance(f);return Math.max(Math.hypot(g.x-f.p.x,g.z-f.p.z)/.075,Math.abs(near(yaw+f.s*own.out-f.yaw))/.40)})
      if(feet.every(f=>f.t==null)){
        const i=off[0]>off[1]?0:1
        if(off[i]>1){const f=feet[i];f.t=0;f.from=f.p.clone();f.was=f.yaw;want=-f.s*Math.max(.5,Math.abs(want))}
      }
    }
    for(const f of feet){
      const y=model.position.y+f.high
      if(f.t==null){f.p.y=damp(f.p.y,y,20,dt);continue}
      f.t+=dt/.40
      const u=ease(f.t,0,1),g=stance(f)
      f.p.lerpVectors(f.from,g,u);f.p.y=M.lerp(f.from.y,y,u)+.055*Math.sin(Math.PI*Math.min(1,f.t));f.yaw=f.was+near(yaw+f.s*own.out-f.was)*u
      if(f.t>=1)f.t=null
    }
  }
  function hand(name,s,def,top,w){
    if(w<.002)return
    const [bone,o]=def.at(s,top),h=hands[name],at=pos(bones[bone]).add(put.set(0,0,0).addScaledVector(beside,o[0]*s*size).addScaledVector(ahead,o[2]*size)).add(new V(0,o[1]*size,0))
    const from=pos(h.hand),goal=from.clone().lerp(at,w).addScaledVector(def.at(s,top)[1][2]<0?beside:ahead,(o[2]<0?s*.13:.08)*size*Math.sin(Math.PI*w))
    // The elbow goes over from where it is, it does not jump.
    const arm=pos(bones[name+'Arm']),line=from.clone().sub(arm).normalize(),bend=pos(bones[name+'ForeArm']).sub(arm).projectOnPlane(line)
    const pole=dir(def.pole,s).lerp(bend.lengthSq()>1e-6?bend.normalize():ahead.clone().negate(),1-w)
    reach(bones[name+'Arm'],bones[name+'ForeArm'],h.hand,goal,pole)
    const fore=bones[name+'ForeArm'];fore.updateMatrixWorld(true)
    h.hand.quaternion.slerp(rot(fore).invert().multiply(h.turn({fingers:dir(def.fingers,s),palm:dir(def.palm,s)})),w)
    h.hand.updateMatrixWorld(true)
    grips.push([h,.24+(def.shut-.24)*w])
  }
  const grips=[]
  return {
    own,
    // Undo what was added to the hips, before the mixer writes again.
    before(){if(held){bones.Hips.position.copy(kept);held=false}},
    reset(){feet.forEach(f=>f.p=null);plant=shown=0;held=false;nod=null;drop[0]=drop[1]=null},
    // After the mixer. `free` is how much the arms may do what they like.
    update(dt,{still,speed,free=1,calm=1,soles=null}){
      if(!(dt>0))return
      clock+=dt;model.updateMatrixWorld(true)
      ahead.set(0,0,1).applyQuaternion(model.quaternion).setY(0).normalize();beside.set(ahead.z,0,-ahead.x);yaw=Math.atan2(ahead.x,ahead.z)
      kept.copy(bones.Hips.position);held=true
      const hips=pos(bones.Hips),ankles=feet.map(f=>[pos(f.foot),rot(f.foot)])
      const walk=calm*(1-M.smoothstep(speed,1.9,2.4))
      legs(dt,still&&calm>.5,ankles)
      const stood=plant
      // Shorter steps than the recorded ones.
      feet.forEach((f,i)=>{
        const [p,r]=ankles[i],u=p.clone().sub(hips).dot(ahead)
        p.addScaledVector(ahead,u*(own.step-1)*walk*(1-stood))
        if(f.p&&stood){p.lerp(f.p,stood);r.slerp(q.setFromAxisAngle(ax.set(0,1,0),f.yaw).multiply(f.flat),stood)}
      })
      // No sole below the ground: a pitched foot is higher at the ankle.
      if(soles)feet.forEach((f,i)=>{ankles[i][0].y+=Math.max(0,model.position.y-soles[i]-ankles[i][0].y)*walk*(1-stood)})
      // The weight goes over to the other leg.
      if((wait-=dt)<0){wait=6+random()*9;want=(want>0?-1:1)*(.55+random()*.45);if(random()<.45)lead=-lead}
      load=damp(load,want,2.1,dt)
      const sway=(load+.10*Math.sin(clock*.9)+.06*Math.sin(clock*1.7+1))*stood
      bones.Hips.updateMatrixWorld(true)
      const goal=pos(bones.Hips)
      if(stood){
        // Over the feet, wherever these are.
        const mid=feet[0].p.clone().add(feet[1].p).multiplyScalar(.5),lean=mid.sub(hips);lean.y=0
        goal.addScaledVector(ahead,(lean.dot(ahead)+.035*size)*stood*.8).addScaledVector(beside,lean.dot(beside)*stood*.8+sway*.042*size)
        
      }
      const move=goal.sub(hips)
      // As high as the legs allow: a man walks on straight legs, not in a crouch.
      const room=Math.min(...feet.map((f,i)=>{
        const a=pos(f.thigh).add(move),c=ankles[i][0],d=Math.hypot(a.x-c.x,a.z-c.z),l=f.long*.992
        return Math.sqrt(Math.max(.01,l*l-d*d))-(a.y-c.y)
      }))
      rise=damp(rise,clamp(room*.95,-.09,.07),30,dt)
      move.y+=stood?M.lerp(rise*walk,room-.004*size,stood):rise*walk
      bones.Hips.position.copy(bones.Hips.parent.worldToLocal(hips.clone().add(move)));bones.Hips.updateMatrixWorld(true)
      // Pelvis up on the loaded side, shoulders the other way.
      if(stood){
        spin(bones.Hips,ahead,sway*.062);spin(bones.Hips,ax.set(0,1,0),-sway*.05)
        spin(bones.Spine,ahead,-sway*.075);spin(bones.Spine2,ahead,-sway*.030);spin(bones.Spine2,ax.set(0,1,0),sway*.05)
        spin(bones.Head,ahead,sway*.035)
      }
      feet.forEach((f,i)=>{
        const [p,r]=ankles[i],toe=new V(0,0,1).applyQuaternion(r.clone().multiply(q.copy(f.flat).invert()))
        const w=Math.max(stood,walk);if(w<.01)return
        reach(f.thigh,f.knee,f.foot,p,toe.setY(0).normalize().multiplyScalar(.6).add(ahead),w)
        f.foot.parent.updateMatrixWorld(true);setRot(f.foot,r);f.foot.updateMatrixWorld(true)
      })
      // Back and neck.
      const bend=own.stoop*calm
      if(bend){ax.copy(beside);spin(bones.Spine,ax,bend*.3);spin(bones.Spine1,ax,bend*.4);spin(bones.Spine2,ax,bend*.3)}
      const eyes=Math.asin(clamp(rig.live('Head',new V(0,0,1)).y,-1,1)),off=clamp(eyes-own.gaze-.035*Math.sin(clock*.43)*stood,-.5,.5)
      nod=nod==null?off:damp(nod,off,3,dt)
      spin(bones.Neck,beside,nod*.4*calm);spin(bones.Head,beside,nod*.6*calm)
      // Eyes wander a little, never frozen.
      spin(bones.Head,ax.set(0,1,0),(.10*Math.sin(clock*.31)+.06*Math.sin(clock*.83+2))*stood)
      // Shoulders hang; on these figures the recordings push them up to the ears.
      sides.forEach(([n,s],i)=>{
        const collar=bones[n+'Shoulder'],arm=bones[n+'Arm'],d=pos(arm).sub(pos(collar)),keep=rot(arm)
        const fall=clamp(-.30-Math.atan2(d.y,s*d.dot(beside)),-.45,.05)
        drop[i]=drop[i]==null?fall:damp(drop[i],fall,2.5,dt)
        spin(collar,ahead,s*drop[i]*calm);setRot(arm,keep);arm.updateMatrixWorld(true)
      })
      // Hands: one habit for a while, then another.
      const now=still?pose:own.walk
      if(still&&(change-=dt)<0&&own.rest.length>1){
        change=9+random()*16;let p;do p=own.rest[Math.floor(random()*own.rest.length)];while(p===pose)
        next=[p,own.side||own.walk&&p===own.walk?side:random()<.5?'Left':'Right']
      }
      const going=next||now!==turned||!poses[now]
      shown=clamp(shown+(going||free<.5?-1:1)*dt/.85,0,1)
      if(shown===0){if(next){[pose,side]=next;next=null}turned=still?pose:own.walk}
      grips.length=0
      const def=poses[turned],w=ease(shown,0,1)*free
      if(def&&w>.002)for(const [n,s] of sides)if(def.both||n===side)hand(n,s,def,n===side,w)
    },
    // Fingers, after everything else has closed them loosely.
    fingers(){for(const [h,c] of grips)h.close(c)}
  }
}
