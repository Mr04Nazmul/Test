import {Vector3, Quaternion, MathUtils} from 'three'
import {impact} from './impact.js'
import {moves,chain,kicks,damage,mark} from './body/fight.js'

const flat=(a,b)=>new Vector3(a.x-b.x,0,a.z-b.z)
const length=m=>m.to-m.from
// What a blow costs him, and what is behind it when he is out of breath.
const COST={jab:4,cross:5,body:5,hook:7,kick:10,shove:5,pound:5,stomp:7,left:6,upper:7,swing:9,front:9,round:12}
// How far apart the two stand when it lands.
const NEAR={shove:.70,upper:.62,swing:.68,body:.64,kick:.86,front:.92,round:.84}
const strength=s=>.5+.5*MathUtils.smoothstep(s.stamina??100,0,38)

// A blow lands on someone: they are thrown back a step, or down once they have
// taken enough. `from` is the direction of the blow.
// What somebody can take before he stays down.
export const vigour=a=>a.police?125:a.appearance===3?70:100
export function wound(a,world,dir,name,power=1,sure=false,fell=null){
  const move=moves[name]
  if(a.fall)return
  a.vital??=vigour(a);a.seen=8
  // Somebody with his fists up takes part of it on the arms, the sooner the
  // more often the same blow comes. Nobody parries what comes from behind.
  const yaw=a.model?.rotation.y||0,behind=dir.x*Math.sin(yaw)+dir.z*Math.cos(yaw)>.35
  a.same=a.lastBlow===name?(a.same||0)+1:0;a.lastBlow=name
  if(!sure&&!behind&&a.rig&&name!=='shove'&&((a.guard||0)>.45||a.takes>1)&&!a.strike&&!a.knock?.open&&Math.random()<Math.min(.72,(a.police?.32:.22)+.16*a.same+(a.angry>0?.17*(a.takes||0):0))){
    a.stun=(a.stun||0)+move.stun*.22*power;a.vital=Math.max(1,a.vital-damage(move)*.2*power);a.sore=1.2;a.combo=a.tell=null
    a.flinch?.hit(dir,{...move,head:move.head*.2,trunk:move.trunk*.4,soft:true})
    a.knock={x:dir.x*move.push*.7,z:dir.z*move.push*.7,time:0,span:.26,block:true};a.alarm=0;a.takes=0;a.spite=true
    return 'block'
  }
  power*=behind?1.25:1
  // Light blows do not stop an angry man who has begun to strike: they hit each other.
  if(!sure&&!behind&&!move.heavy&&name!=='shove'&&a.angry>0&&!a.timid&&(a.tell||a.strike&&!a.strike.hit)&&(a.stun||0)<70&&a.vital>damage(move)*power&&Math.random()<.55){
   a.stun=(a.stun||0)+move.stun*power;a.vital-=damage(move)*power;a.sore=1.6;if(!a.crowd)a.flinch?.hit(dir,{...move,head:move.head*.7,trunk:move.trunk*.7});return
  }
  a.takes=(a.takes||0)+1;a.combo=a.tell=null;a.vital-=damage(move)*power
  a.stun=(a.stun||0)+move.stun*power;a.sore=2.6;a.wave=0
  // Worn out he stays down for a good while; a great blow fells one who reels already.
  const out=a.vital<=0&&name!=='shove'
  if(!a.rig||a.stun>=100||out||move.fells&&power>.8&&a.stun>62){
    // The blow goes through the head or the belly, not the whole body: they
    // crumple about where they stand.
    const side=new Vector3(dir.z,0,-dir.x).multiplyScalar(-move.side*(name==='hook'?.55:.15))
    a.daze=out?9+Math.random()*6:.5+Math.random()*.7;a.out=out;a.stun=0;a.strike=null
    if(fell){fell(a,dir,name,out);return 'down'}
    impact(a,world,dir.clone().add(side).normalize().multiplyScalar(['kick','front','round','shove'].includes(name)?2.0:1.45*(.8+.2*power)),'ko')
    return 'down'
  }
  a.flinch?.hit(dir,move)
  a.knock={x:dir.x*move.push*1.5*power,z:dir.z*move.push*1.5*power,time:0,span:(sure?.85:.5)+.1*move.push}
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
  a.vital=Math.max(-20,(a.vital??vigour(a))-7);if(a.vital<=0&&!a.out){a.out=true;a.daze=7+Math.random()*3}else a.daze=Math.max(a.out?a.daze:0,Math.min(3,(a.daze||0)+.5))
}

// Locomotion alone never starts a fight. Recheck the target when the blow
// arrives so a missed strike cannot affect someone who moved away.
export function contacts(s,ph,residents,sound=()=>{}){
  // The people of the village stand among them.
  const all=()=>{const l=ph.fray?.near();return l?.length?[...residents,...l]:residents}
  const ready=()=>!s.custody&&!s.dodge&&s.ground&&!s.action&&!s.short&&!s.carry&&!s.swim&&!s.riding&&
    !s.boating&&!s.pushing&&!s.fall&&!s.seat&&!s.jumpStage&&!s.vault&&!s.rest&&!s.meet
  function target(reach,cone=.55,only=null){
    if(!ready())return
    let best
    const chest=s.p.clone();chest.y+=1.18
    for(const a of all()){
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
  // The one he means: where the stick points, else the nearest who is after him.
  function meant(reach){
    const w=s.wish,l=w?Math.hypot(w.x,w.z):0;let best=null,least=1e9
    if(!ready())return
    for(const a of all()){
      if(!a.model||a.fall||a.aboard)continue
      const p=a.body.translation(),d=flat(p,s.p),distance=d.length();if(distance>reach||Math.abs(p.y-s.p.y-a.h/2)>.48)continue
      d.normalize();const way=l>.3?(d.x*w.x+d.z*w.z)/l:null,front=d.x*Math.sin(s.angle)+d.z*Math.cos(s.angle)
      if(way===null?front<-.2&&!(a.angry>0):way<.35)continue
      const cost=distance-(way===null?front*.5+(a.angry>0?.6:0):way*2.2);if(cost>=least)continue
      const chest=s.p.clone();chest.y+=1.18;const hit=ph.cast(chest,d,distance);if(hit&&hit.collider.handle!==a.collider.handle)continue
      least=cost;best={a,d,distance}
    }
    return best
  }
  // Somebody lying within reach, and where their chest is.
  function lying(reach){
    if(!ready())return
    let best
    for(const a of all()){
      const p=a.model&&prone(a);if(!p||Math.abs(p.y-s.p.y)>.7)continue
      const d=flat(p,s.p),distance=d.length()
      if(distance<reach){best={a,d:d.normalize(),distance};reach=distance}
    }
    return best
  }
  ph.contactAvailable=()=>!!target(1.15)
  // The buttons show while someone is near enough to go up to, or in a fight.
  ph.fightAvailable=()=>s.fight>0||!!target(2.6,-.2)||!!target(1.5,-1.1)||!!lying(1.8)||ready()&&(!!s.school?.mind?.ahead(2.2,.1)||!!ph.fares?.mark(1.9,.1)||!!ph.fares?.mark(1.4,-1.1)||!!ph.rouse?.(true))
  let last='',ago=9
  // ---- defence ------------------------------------------------------------------
  // The arms go up while the button is held. Pressed as a blow is on its way he
  // slips it and hits back at once; pressed with the stick he steps aside.
  const threat=()=>{
    let best=null,soon=.46
    for(const a of all()){
      if(!a.model||a.fall||!(a.strike&&!a.strike.hit||a.tell))continue
      const t=a.strike?moves[a.strike.move].at-a.strike.time:a.tell.t+moves[a.tell.set[0]].at
      if(t<-.02||t>soon||flat(a.body.translation(),s.p).length()>1.75)continue
      soon=t;best=a
    }
    return best
  }
  ph.threat=threat
  ph.shield=on=>{
    if(!on){s.shield=false;return true}
    if(s.custody||!s.ground||s.fall||s.rest||s.vault||s.jumpStage||s.riding||s.boating||s.swim||s.carry||s.meet)return false
    const a=threat(),w=s.wish,l=w?Math.hypot(w.x,w.z):0;s.fight=Math.max(s.fight||0,3.2)
    if(a){
      const p=a.body.translation(),d=flat(p,s.p),m=a.strike?.move||a.tell.set[0];d.normalize()
      if(a.strike)a.strike.hit=true;a.strike=a.tell=a.combo=null;a.alarm=1.2
      a.knock={x:0,z:0,time:0,span:.55,open:true};a.stun=(a.stun||0)+8
      const move=['round','front','kick'].includes(m)?'swing':Math.random()<.5?'upper':'left'
      s.strike={kind:'punch',move,low:false,time:.06,hit:false,a,go:null,wait:0,face:Math.atan2(d.x,d.z),counter:true}
      s.slip={x:d.z*.5,z:-d.x*.5,t:.2};s.counters=(s.counters||0)+1;s.stamina=Math.min(100,(s.stamina??100)+6);s.shield=false;sound('shove');return true
    }
    if(l>.4&&!s.strike&&(s.stamina??100)>6&&!(s.t-(s.dodged??-9)<.55)){s.dodged=s.t;s.dodge={x:w.x/l,z:w.z/l,t:.30};s.stamina-=6;sound('shove');return true}
    if(s.strike&&!s.strike.hit)s.strike=null
    s.shield=true;return true
  }
  function begin(kind){
    let move=kind
    ph.fray?.rouse();ph.rouse?.() // A shopkeeper near him comes out of his part.
    if(kind==='punch'){
      const i=chain.indexOf(last)
      move=ago<.75&&i>=0?chain[(i+1)%chain.length]:chain[0]
    }else if(kind==='kick'){
      // After two blows of the fist the heavy kick; else one after the other.
      const i=kicks.indexOf(last),n=chain.indexOf(last)
      move=ago<.9&&(i>=0||n>=1)?kicks[n>=3?2:n>=1?1:(i+1)%kicks.length]:'kick'
    }
    let found=meant(3)||target(2.6,-.2)||target(1.5,-1.1),low=false
    if(!found&&kind!=='shove'&&(found=lying(2))){low=true;move=kind==='kick'?'stomp':'pound'}
    s.strike={kind,move,low,time:0,hit:false,a:found?.a||null,go:null,wait:0,missed:false,face:found?Math.atan2(found.d.x,found.d.z):s.angle}
    // Those of the school keep their own distance: he only turns to them.
    const other=!found&&(s.school?.mind?.ahead(2.2,-.2,p=>!p.guest)||ph.fares?.mark(1.8,-.2)||ph.fares?.mark(1.4,-1.1));if(other){s.strike.face=Math.atan2(other.x,other.z);s.strike.other=true}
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
    if(s.dodge&&(s.dodge.t-=dt)<=0)s.dodge=null
    if(s.slip&&(s.slip.t-=dt)<=0)s.slip=null
    if(s.shield){s.fight=Math.max(s.fight,1);if(s.fall||s.custody||s.riding||s.swim||!s.ground)s.shield=false}
    // Whom he keeps his eyes on: the nearest of those who are after him.
    let foe=null,near=3.3,n=0
    if(s.fight>0&&!s.fall&&!s.custody)for(const a of all())if(a.model&&!a.fall&&a.angry>0){const l=flat(a.body.translation(),s.p).length();if(l<6)n++;if(l-(a===s.foe?.a?.35:0)<near){near=l;foe=a}}
    s.crowd=n;s.foe=foe?{a:foe,angle:Math.atan2(foe.body.translation().x-s.p.x,foe.body.translation().z-s.p.z),d:near}:null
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
        if(l<=move.range+.05+.10*(s.speed||0)||strike.wait>1.1)strike.go=null
        else strike.go=d.divideScalar(l)
        if(strike.go)return
      }
    }else strike.go=null
    strike.time+=dt
    // He goes into the blow with a step, so that it gets there.
    if(there&&!strike.low){
      const d=flat(there,s.p),l=d.length()||1,gap=l-(NEAR[strike.move]||.66)
      strike.hold=!strike.hit&&gap>.02?{x:d.x/l*Math.min(2.5,gap*9),z:d.z/l*Math.min(2.5,gap*9)}:null
    }
    // The same towards a vehicle, which does not stand still for him.
    if(strike.other&&!there&&!strike.hit){
      const m=ph.fares?.mark(2,-.6),gap=m?m.d-.6:0
      strike.hold=gap>.02?{x:m.x*Math.min(3.4,gap*9),z:m.z*Math.min(3.4,gap*9)}:null
      if(m)strike.face=Math.atan2(m.x,m.z)
    }
    if(!strike.hit&&strike.time>=move.at){
      strike.hit=true;const force=strength(s);s.stamina=Math.max(0,(s.stamina??100)-(COST[strike.move]||4))
      const down=strike.low&&there&&flat(there,s.p).length()<move.range+.4
      if(down){sound(strike.move);strike.landed=true;ph.struck?.(a,strike.move);a.crowd?ph.fray.jolt(a):jolt(a,strike.move);s.fight=2}
      const contact=!strike.low&&(strike.a&&target(move.range+.40,.3,strike.a)||target(move.range+.34,.45))
      if(contact){sound(strike.move);strike.landed=true;ph.struck?.(contact.a,strike.move);const held=wound(contact.a,ph.world,contact.d,strike.move,force*(strike.counter?1.45:1),strike.counter,contact.a.crowd?ph.fray.fell:null);s.fight=3.2;s.jar={at:s.t,k:held==='block'?.35:Math.min(1.25,moves[strike.move].stun/36)*force}
        // For a moment everything stands still in the blow; longer when it was the last one.
        const over=held==='down'&&!all().some(b=>b!==contact.a&&b.model&&!b.fall&&b.angry>0&&flat(b.body.translation(),s.p).length()<7)
        s.stop=held==='block'?{t:.03,k:.15}:over&&move.heavy?{t:.5,k:.3}:{t:move.heavy||held==='down'||strike.counter?.085:.045,k:.08}}
      else if(!strike.low&&(s.school?.mind?.blow(strike.move)||ph.fares?.strike(strike.move,strike.other))){sound(strike.move);strike.landed=true;s.fight=3.2}
      else if(!strike.low){strike.missed=true;sound('shove')}
    }
    if(strike.next&&strike.hit&&strike.time>move.at+({kick:.55,stomp:.55,front:.34,round:.40,swing:.30,upper:.22}[strike.move]||.17)||strike.time>=length(move)){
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
