import {Vector3, Quaternion, MathUtils} from 'three'
import {impact} from './impact.js'
import {moves,chain,mark} from './body/fight.js'

const flat=(a,b)=>new Vector3(a.x-b.x,0,a.z-b.z)
const length=m=>m.to-m.from
// What a blow costs him, and what is behind it when he is out of breath.
const COST={jab:4,cross:5,body:5,hook:7,kick:10,shove:5,pound:5,stomp:7}
const strength=s=>.5+.5*MathUtils.smoothstep(s.stamina??100,0,38)

// A blow lands on someone: they are thrown back a step, or down once they have
// taken enough. `from` is the direction of the blow.
export function wound(a,world,dir,name,power=1){
  const move=moves[name]
  if(a.fall)return
  // Somebody with his fists up takes part of it on the arms, the sooner the
  // more often the same blow comes. Nobody parries what comes from behind.
  const yaw=a.model?.rotation.y||0,behind=dir.x*Math.sin(yaw)+dir.z*Math.cos(yaw)>.35
  a.same=a.lastBlow===name?(a.same||0)+1:0;a.lastBlow=name
  if(!behind&&a.rig&&name!=='shove'&&(a.guard||0)>.45&&!a.strike&&Math.random()<Math.min(.72,(a.police?.32:.22)+.16*a.same)){
    a.stun=(a.stun||0)+move.stun*.22*power;a.sore=1.2;a.combo=null
    a.flinch?.hit(dir,{...move,head:move.head*.2,trunk:move.trunk*.4,soft:true})
    a.knock={x:dir.x*move.push*.7,z:dir.z*move.push*.7,time:0,span:.26,block:true};a.alarm=.1
    return 'block'
  }
  power*=behind?1.25:1;a.combo=null
  a.stun=(a.stun||0)+move.stun*power;a.sore=2.6;a.wave=0
  if(!a.rig||a.stun>=100){
    // The blow goes through the head or the belly, not the whole body: they
    // crumple about where they stand.
    const side=new Vector3(dir.z,0,-dir.x).multiplyScalar(-move.side*(name==='hook'?.55:.15))
    a.daze=.5+Math.random()*.7;a.stun=0;a.strike=null
    impact(a,world,dir.clone().add(side).normalize().multiplyScalar(name==='kick'||name==='shove'?2.0:1.45*(.8+.2*power)),'ko')
    return
  }
  a.flinch?.hit(dir,move)
  a.knock={x:dir.x*move.push*1.5*power,z:dir.z*move.push*1.5*power,time:0,span:.5+.1*move.push}
}

// The chest of someone on the ground; nothing once they are getting up.
const prone=a=>{
  const f=a.fall,p=f&&!f.rising&&f.parts[2]?.body.translation()
  return p&&f.parts[0].body.translation().y<a.body.translation().y-a.h/2+.55?new Vector3().copy(p):null
}
function beside(a,chest,from,range,free){
  const hips=a.fall.parts[0].body.translation(),x=chest.x-hips.x,z=chest.z-hips.z,l=Math.hypot(x,z)||1
  const side=(from.x-chest.x)*z-(from.z-chest.z)*x<0?-1:1
  // The near side, or the other if a bench or a wall is in the way.
  for(const k of [side,-side]){const g={x:chest.x+z/l*k*range,z:chest.z-x/l*k*range};if(free(g))return g}
  return null
}
// The body on the ground takes the blow: chest pressed down, head and legs jerk.
function jolt(a,name){
  const k=name==='stomp'?1.3:1
  for(const {body,part} of a.fall.parts){
    const v=body.linvel(),y=part==='chest'||part==='spine'?-.7:part==='head'?.9:part==='thigh'||part==='calf'?.8:.5
    body.setLinvel({x:v.x+(Math.random()-.5)*.5*k,y:v.y+y*k,z:v.z+(Math.random()-.5)*.5*k},true)
  }
  a.daze=Math.min(3,(a.daze||0)+.5);a.beaten=(a.beaten||0)+1
}

// Locomotion alone never starts a fight. Recheck the target when the blow
// arrives so a missed strike cannot affect someone who moved away.
export function contacts(s,ph,residents,sound=()=>{}){
  const ready=()=>!s.custody&&s.ground&&!s.action&&!s.short&&!s.carry&&!s.swim&&!s.riding&&
    !s.boating&&!s.pushing&&!s.fall&&!s.seat&&!s.jumpStage&&!s.vault&&!s.rest&&!s.meet
  function target(reach,cone=.55,only=null){
    if(!ready())return
    let best
    const chest=s.p.clone();chest.y+=1.18
    for(const a of residents){
      if(!a.model||a.fall||only&&a!==only)continue
      const p=a.body.translation(),d=flat(p,s.p),distance=d.length()
      if(distance>reach||Math.abs(p.y-s.p.y-a.h/2)>.48)continue
      d.normalize()
      if(d.x*Math.sin(s.angle)+d.z*Math.cos(s.angle)<cone)continue
      const hit=ph.cast(chest,d,distance)
      if(hit&&hit.collider.handle!==a.collider.handle)continue
      best={a,d,distance};reach=distance
    }
    return best
  }
  // Somebody lying within reach, and where their chest is.
  function lying(reach){
    if(!ready())return
    let best
    for(const a of residents){
      const p=a.model&&prone(a);if(!p||Math.abs(p.y-s.p.y)>.7)continue
      const d=flat(p,s.p),distance=d.length()
      if(distance<reach){best={a,d:d.normalize(),distance};reach=distance}
    }
    return best
  }
  ph.contactAvailable=()=>!!target(1.15)
  // The buttons show while someone is near enough to go up to, or in a fight.
  ph.fightAvailable=()=>s.fight>0||!!target(2.6,-.2)||!!lying(1.8)||ready()&&(!!s.school?.mind?.ahead(2.2,.1)||!!ph.rouse?.(true))
  let last='',ago=9
  function begin(kind){
    let move=kind
    ph.rouse?.() // A shopkeeper near him comes out of his part.
    if(kind==='punch'){
      const i=chain.indexOf(last)
      move=ago<.75&&i>=0?chain[(i+1)%chain.length]:chain[0]
    }
    let found=target(2.6,-.2),low=false
    if(!found&&kind!=='shove'&&(found=lying(2))){low=true;move=kind==='kick'?'stomp':'pound'}
    s.strike={kind,move,low,time:0,hit:false,a:found?.a||null,go:null,wait:0,face:found?Math.atan2(found.d.x,found.d.z):s.angle}
    // Those of the school keep their own distance: he only turns to them.
    const other=!found&&s.school?.mind?.ahead(2.2,-.2);if(other)s.strike.face=Math.atan2(other.x,other.z)
    // Too far for the blow: take the steps first.
    if(low||found&&found.distance>moves[move].range+.10)s.strike.go=found.d
    s.fight=3.2
    return true
  }
  ph.strike=kind=>{
    if(!ready())return false
    if(s.strike){
      // Pressed again during a blow: the next one follows from it.
      if(!s.strike.go&&s.strike.time>.08)s.strike.next=kind
      return true
    }
    return begin(kind)
  }
  return dt=>{
    s.fight=Math.max(0,(s.fight||0)-dt);ago+=dt
    const strike=s.strike
    if(!strike)return
    if(!ready()){s.strike=null;return}
    const move=moves[strike.move],a=strike.a,there=a?.model&&(strike.low?prone(a):!a.fall&&a.body.translation())
    if(there){
      const d=flat(there,s.p),l=d.length()
      strike.face=Math.atan2(d.x,d.z)
      if(strike.low){
        // Beside the chest, never on top of them.
        if(strike.go)strike.spot=beside(a,there,s.p,move.range,g=>ph.standing({x:g.x,y:s.p.y,z:g.z}))
        const g=strike.spot
        // No room beside them: leave it.
        if(!g){s.strike=null;return}
        const x=g.x-s.p.x,z=g.z-s.p.z,far=Math.hypot(x,z)
        strike.wait+=dt
        if(strike.go){
          if(far<.16||strike.wait>1.8)strike.go=null
          else{strike.go.set(x/far,0,z/far);strike.slow=Math.min(1,.25+far*1.1);return}
        }
        strike.hold={x:MathUtils.clamp(x*4,-.9,.9),z:MathUtils.clamp(z*4,-.9,.9)}
      }else if(strike.go){
        strike.wait+=dt
        if(l<=move.range+.08+.10*(s.speed||0)||strike.wait>1.1)strike.go=null
        else strike.go=d.divideScalar(l)
        if(strike.go)return
      }
    }else strike.go=null
    strike.time+=dt
    if(!strike.hit&&strike.time>=move.at){
      strike.hit=true;const force=strength(s);s.stamina=Math.max(0,(s.stamina??100)-(COST[strike.move]||4))
      const down=strike.low&&there&&flat(there,s.p).length()<move.range+.4
      if(down){sound(strike.move);strike.landed=true;ph.struck?.(a,strike.move);jolt(a,strike.move);s.fight=2}
      const contact=!strike.low&&target(move.range+.34,.45)
      if(contact){sound(strike.move);strike.landed=true;ph.struck?.(contact.a,strike.move);const held=wound(contact.a,ph.world,contact.d,strike.move,force);s.fight=3.2;s.jar={at:s.t,k:held?.35:Math.min(1,moves[strike.move].stun/36)*force}}
      else if(!strike.low&&s.school?.mind?.blow(strike.move)){sound(strike.move);strike.landed=true;s.fight=3.2}
    }
    if(strike.next&&strike.hit&&strike.time>move.at+(strike.move==='kick'||strike.move==='stomp'?.55:.17)||strike.time>=length(move)){
      const next=strike.next
      last=strike.move;ago=0;s.strike=null
      if(next)begin(next)
    }
  }
}
export const aimAt=strike=>{
  const a=strike.a
  if(strike.low){const p=a?.model&&prone(a);return p?p.add(new Vector3(0,.10,0)):null}
  return a?.model&&!a.fall&&a.rig&&moves[strike.move].limb?mark(a.rig,moves[strike.move].aim):null
}

// A shove: a short step, both arms straightening, knees giving, then a step
// back to an ordinary stand.
export function strikePose(human,s,solve){
  if(s.strike?.move!=='shove'||s.strike.go)return
  const {kind,time:t}=s.strike,{smoothstep:ss}=MathUtils
  const {model,bones}=human,punch=kind==='punch'
  const load=ss(t,0,.09)*(1-ss(t,.1,.2)),hit=ss(t,.1,.21)*(1-ss(t,.27,.5))
  const out=ss(t,.02,.2),back=ss(t,.48,.84),step=out*(1-back),guard=ss(t,0,.1)*(1-ss(t,.44,.82))
  const local=(x,y,z)=>new Vector3(x,y,z).applyQuaternion(model.quaternion)
  const at=b=>b.getWorldPosition(new Vector3())
  const feet=['Left','Right'].map(side=>({side,p:at(bones[side+'Foot']),q:bones[side+'Foot'].getWorldQuaternion(new Quaternion())}))
  model.position.y-=.075*step
  model.position.add(local(0,0,.13*step+.05*hit-.03*load))
  const turn=punch?.34*hit-.22*load:0
  bones.Hips.rotateY(turn*.7)
  bones.Spine.rotateY(turn*.4)
  bones.Spine2.rotateY(turn*.7)
  bones.Neck.rotateY(-turn*.8);bones.Head.rotateY(-turn*.8)
  bones.Spine.rotateX(.17*step+(punch?.07:.13)*hit+.04*load)
  bones.Head.rotateX(-.12*step-.06*hit)
  model.updateMatrixWorld(true)
  // The left foot steps out and home; the right stays, its heel lifting.
  for(const f of feet){
    const left=f.side==='Left'
    const lift=left?.055*(Math.sin(Math.PI*out)+Math.sin(Math.PI*back)):.045*hit
    const goal=f.p.add(local(0,lift,left?.30*step:-.04*step))
    const foot=bones[f.side+'Foot']
    solve(bones[f.side+'UpLeg'],bones[f.side+'Leg'],foot,goal,local(left?.06:-.06,.1,1))
    const q=new Quaternion().setFromAxisAngle(local(1,0,0),left?0:.42*hit).multiply(f.q)
    foot.quaternion.copy(foot.parent.getWorldQuaternion(new Quaternion()).invert().multiply(q))
    foot.updateMatrixWorld(true)
  }
  const chest=at(bones.Spine2)
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    const lead=!punch||sign<0,hand=bones[side+'Hand']
    const ready=punch?lead?local(-.17,-.03,.20-.10*load):local(.10,.09,.29):local(sign*.15,-.03,.25-.05*load)
    const goal=at(hand).lerp(ready.add(chest),guard)
    if(lead)goal.lerp(local(punch?-.03:sign*.14,punch?.10:.02,punch?.66:.60).add(chest),hit)
    solve(bones[side+'Arm'],bones[side+'ForeArm'],hand,goal,local(sign*(lead&&punch?.45:.6),-1,-.25))
    if(punch)for(const digit of ['Index','Middle','Ring','Pinky'])
      for(let j=1;j<=3;j++)bones[side+'Hand'+digit+j]?.rotateZ(-sign*guard*.94)
  }
}
