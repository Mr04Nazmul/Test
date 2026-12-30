import {speakingFace} from './lips.js'
import {createSelf} from './face/mind.js'
import {release} from '../transport/accident.js'
import {strikePose,aimAt} from './contact.js'
import {createFighter,createFlinch} from './body/fight.js'
import {createBearing} from './body/bearing.js'
import {keepHold} from './body/grip.js'
import {impact} from './impact.js'
import {Vector3,Quaternion,MathUtils} from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {prepareHumanoid} from './rge/prepare.js'
import {spawnHumanoid,shirt} from './rge/motion.js'
import {attachDrivePlayer} from './drive-player.js'
import {createRig,loadCaptures} from './body/captures.js'
import {createAnatomy} from './body/anatomy.js'
import {loadLocomotion} from './body/locomotion.js'
import {loadJoints,fitJoints} from './body/joints.js'
import {feet} from './body/feet.js'

export async function attachRgePlayer(loader,root,bones,solve,scene,ph,s){
  const hd=new URLSearchParams(location.search).has('hd')
  const mobile='./characters/rge-mobile.glb'
  const [{scene:skin,animations},captures,walker,joints]=await Promise.all([hd
    ? loader.loadAsync('./characters/rge-blue.glb').catch(()=>loader.loadAsync(mobile))
    : loader.loadAsync(mobile),loadCaptures(),loadLocomotion(),loadJoints()])
  fitJoints(skin,joints)
  skin.name='RGE Blue'
  const template=clone(skin)
  prepareHumanoid(template,animations,captures)
  const human=spawnHumanoid(ph.runtime,scene,template,animations,{
    feet:s.p.clone(),character:ph.actor,captures,walker
  })
  human.model.traverse(m=>{
    if(m.isMesh){m.frustumCulled=false;m.castShadow=m.receiveShadow=true}
  })
  // Himself once more, for poses set by hand (the prayer), and his bare feet.
  human.bareFeet=feet(human.model)
  human.poses=(make,options)=>{const g=clone(template);g.position.y+=.85;return make(g,captures,options)}
  const cloth=shirt(skin),figure=createRig(skin,captures),folds=createAnatomy(figure)
  // One face for both of them: he walks as the one and rides as the other.
  const face=speakingFace([human.model,skin],'player'),self=face&&createSelf(face,s,ph,()=>human.living.active)
  const interact=attachDrivePlayer(root,bones,skin,animations,solve,ph.runtime.world)
  const player={model:human.group,body:ph.actor.body,player:true,h:1.7,cfg:{mass:68,skinWidth:.015},rig:human.rig,stand:.85,
    setYaw:y=>{human.model.rotation.y=y},
    recovered(){
      human.handover.start(.4)
      if(s.hobble>4){human.living.play('sore');s.ouch=true}
      else if(s.limp>.12)human.living.play('dust')
    }}
  // Start a fall from the pose of the riding figure.
  function adopt(){
    root.updateMatrixWorld(true)
    human.model.rotation.y=s.angle
    human.group.updateMatrixWorld(true)
    const bend=[]
    skin.traverse(b=>{if(b.isBone){const to=human.bones[b.name.replace(/^mixamorig[:_]?/,'')];if(to)bend.push([b,to])}})
    for(const [b,to] of bend){
      const q=to.parent.getWorldQuaternion(new Quaternion()).invert().multiply(b.getWorldQuaternion(new Quaternion()))
      to.quaternion.copy(q);to.updateMatrixWorld(true)
    }
    const [hips]=bend.filter(([b])=>/Hips$/.test(b.name))
    human.group.position.add(hips[0].getWorldPosition(new Vector3()).sub(hips[1].getWorldPosition(new Vector3())))
    human.group.updateMatrixWorld(true)
  }
  let loose=null
  let enabled=true,entry=null,carried=null
  const lying=human.model.position.clone()
  ph.fallen=()=>player.fall // The falling body, for the checks.
  ph.recover=dt=>{
    if(!player.fall)return false
    ph.beforeStep?.(dt)
    ph.runtime.fixedUpdate(dt)
    human.model.position.copy(lying)
    const fall=player.fall
    fall.tick(dt)
    // The vehicle he came off is solid for him again once he is clear of it.
    if(loose?.(dt,c=>fall.parts.some(p=>p.body.handle===c.parent()?.handle),!player.fall||!fall.parts.length||!!fall.rising))loose=null
    player.fall?.pose()
    // Getting up is his own doing again, starting at the speed the body has.
    if(fall.rising){human.finish(dt,1,false,1,fall.rising);fall.settle()}
    else{human.anatomy.update(1,false);human.model.updateMatrixWorld(true);human.solid.update(dt);human.ground.update(dt,true);human.model.updateMatrixWorld(true);human.inertia.fling(dt,human.bones);human.model.updateMatrixWorld(true);human.cloth.update(dt,0,human.wind)}
    s.p.copy(human.group.position)
    s.p.y-=.85
    if(!player.fall){
      s.fall=0;s.speed=0;s.ground=true;s.jumpStage=null;s.tumble=null
      s.angle=human.model.rotation.y
      human.animation.rest()
      ph.actor.reset(ph.capsule,true)
      human.enable(true)
      enabled=true
      player.recovered()
    }
    return true
  }
  const special=()=>s.short&&!ph.actor?.low||s.riding||s.pushing||s.boating||s.swim||s.seat||
    s.action||s.carry||s.sleep||s.fall||ph.police?.driving
  ph.stepping=()=>enabled
  ph.playerRig=()=>enabled?human.rig:null
  const fighter=createFighter(human.rig,human.model,human.acting.hands),flinch=createFlinch(human.rig,human.model)
  const firm={},steady={},down=[0,0],since=[9,9]
  // How much room there is ahead for a kick: 0 a wall before his knees, 1 plenty.
  function space(){
    const c=ph.actor.body.translation(),a=human.model.rotation.y,ball=new ph.R.Ball(.14),way={x:Math.sin(a),y:0,z:Math.cos(a)}
    let far=1.1
    for(const y of [-.05,-.45]){
      const hit=ph.world.castShape({x:c.x,y:c.y+y,z:c.z},{x:0,y:0,z:0,w:1},way,ball,0,far,true,ph.R.QueryFilterFlags.EXCLUDE_SENSORS|ph.R.QueryFilterFlags.ONLY_FIXED,undefined,undefined,ph.actor.body)
      if(hit)far=Math.min(far,hit.time_of_impact)
    }
    return MathUtils.smoothstep(far,.4,1.05)
  }
  const bearing=human.bearing=createBearing(human.rig,human.acting,human.model,human.group)
  ph.updateHuman=dt=>{
    if(player.fall)return
    if(s.fall>0&&(enabled||s.tumble?.kind==='thrown')&&!s.swim&&!s.riding){
      human.group.position.copy(ph.actor.body.translation())
      human.enable(false)
      player.collider=ph.capsule
      if(s.tumble?.kind==='thrown')adopt()
      const t=s.tumble||{x:Math.sin(s.angle)*(.6+s.speed),z:Math.cos(s.angle)*(.6+s.speed),y:-1.2,kind:'drop'}
      const go=new Vector3(t.x,t.y??-.3,t.z).clampLength(.8,t.from?8:6.5)
      // After an accident he lies there until he has got his breath back.
      player.daze=s.beat>0?s.beat:t.from?Math.min(3.4,.3+(t.force||0)*.27):Math.min(1.6,(t.force||0)*.14)
      player.vigor=1.55-.3*(s.fatigue||0)/100-.24*Math.min(1,(s.injury||0)/100)-(t.from?.42*Math.min(1,(t.force||0)/9):0)
      if(t.from)loose=release(ph.world,t.from)
      impact(player,ph.world,go,t.kind)
      if(player.fall)return
      human.enable(true)
    }
    const active=!special()
    if(enabled!==active){
      // And the other way: what he does next begins in the pose he is in now.
      if(!active&&human.group.visible)entry={time:0,hips:human.bones.Hips.getWorldPosition(new Vector3()),
        turns:Object.keys(figure.bones).filter(n=>human.bones[n]).map(n=>[figure.bones[n],human.bones[n].quaternion.clone()])}
      enabled=active
      // In the water or on a vehicle nobody goes on eating: it would never end.
      if(!active&&human.acting.id){human.acting.cancel();s.using=null;s.puff=0}
      // Sitting on the bank and slipping in: the water has him up at once, or he never could swim.
      if(s.swim&&(s.rest||s.seated)){human.footing.reset();human.animation.rest();s.rest=s.seated=s.bench=s.seek=null;s.lay=false}
      human.group.position.copy(ph.actor.body.translation())
      human.model.rotation.y=s.angle
      // The figure of the vehicle and this one are the same man in the same pose.
      if(enabled)for(const n in human.bones)if(figure.bones[n])human.bones[n].quaternion.copy(figure.bones[n].quaternion)
      human.group.updateMatrixWorld(true)
      human.enable(enabled)
    }
    if(!enabled)return
    const c=human.condition
    // Only an accident shows in his walk, and it wears off.
    c.limp=.8*MathUtils.smoothstep(s.hobble||0,0,11)
    // Tiredness shows in the breath and at rest. It does not change his walk:
    // a saved game with no energy left would otherwise limp along for ever.
    c.weary=0
    c.tired=Math.min(.3,Math.max(MathUtils.smoothstep(s.fatigue||0,55,95),MathUtils.smoothstep(22-(s.energy??100),0,18),.55*MathUtils.smoothstep(s.hunger||0,78,98)))
    c.sleepy=MathUtils.smoothstep(s.fatigue||0,40,90)
    c.winded=!!s.winded
    if(s.stumble){human.stagger(s.stumble.x,s.stumble.z,s.stumble.k);s.stumble=null}
    if(s.gesture){human.living.play(s.gesture);s.gesture=null}
    // Nobody stretches or yawns while he weeps or is in a rage.
    if(['Stretch','Yawn'].includes(human.living.active)&&['cry','sad','pain','angry','rage','afraid'].includes(s.shows?.name))human.living.stop()
    if(s.use){
      if(s.use==='stop')human.acting.stop()
      else if(!human.acting.id||s.with){human.living.stop();human.acting.start(s.use,s.with)}
      s.use=s.with=null
    }
    // Food and cups are put away before walking on. A call can go on.
    const id=human.acting.id
    if(id&&!s.meet&&(s.strike||s.jumpStage||s.speed>(['phone','smoke'].includes(id)?2.2:.55)))human.acting.stop()
    ph.meetingTick?.(dt,human,s.meddle)
    if(s.rest==='down'&&human.footing.seat===null)human.footing.sit(s.bench)
    if(s.rest==='up'||!s.rest&&human.footing.seat)human.footing.stand()
    if(s.lay&&human.footing.seat==='sit'){human.footing.lie();s.lay=false}
    human.vault=s.vault
    human.fixedUpdate(dt)
    if(id&&id!==human.acting.id&&!human.acting.leaving)s.used=id
    s.using=human.acting.id;s.puff=human.acting.puff
    s.seated=human.footing.seat
    if(s.rest==='up'&&!s.seated){s.rest=null;human.handover.start(.35);human.animation.rest()}
    human.room.pass=s.strike||s.fight>1.5?c=>ph.residents.some(a=>a.collider&&a.collider.handle===c.handle)||!!ph.fray?.near().some(a=>a.collider.handle===c.handle):null
    strikePose(human,s,solve)
    const calm=s.rest||s.vault||s.jumpStage||s.using||s.meet||!s.ground
    fighter.update(dt,s.strike&&{move:s.strike.move,time:s.strike.time,go:s.strike.go,low:s.strike.low,room:s.strike.room??=space(),target:()=>aimAt(s.strike)},
      s.fight>0&&!calm?Math.min(1,s.fight/.6):0,s.p.y,MathUtils.smoothstep(ph.actor.speed,.15,.6),s.shield&&!calm?1:0,s.dodge||s.slip)
    if(s.struck){flinch.hit(s.struck.dir,s.struck.move);s.struck=null}
    flinch.update(dt,!s.strike)
    // Shopping in the hand, or the rod.
    const free=!s.using&&!s.meet&&!s.rest&&!s.vault&&!s.strike&&!s.jumpStage&&s.ground
    // A foot takes the weight: that is the moment it is heard.
    for(const i of [0,1]){
      const on=human.support(i),v=ph.actor.speed;since[i]+=dt
      if(on>.5&&down[i]<=.5&&since[i]>.2&&s.ground&&!s.jumpStage&&!s.vault&&!s.rest&&v>.22){
        since[i]=0;ph.footfall?.(MathUtils.clamp(.32+v*.11,.3,1))
      }
      down[i]=on
    }
    bearing.update(dt,{thing:s.using||s.meet?null:human.goods||null,cast:s.cast||null,busy:!free,quick:ph.actor.speed})
    human.finish(dt,s.strike?2.2:1,true,s.vault?3:1)
    // What the hands have hold of outside himself: the rod, another hand.
    keepHold(human.bones,human.acting.hands,bearing.rod>.97?bearing.grips:human.acting.grips,steady,dt)
    human.acting.seat();bearing.seat(dt)
    ph.custodyPose?.(human,dt);ph.visitPose?.(human,dt)
    s.angle=human.model.rotation.y
  }
  human.model.rotation.y=s.angle
  return {rge:human,grasping:interact.hands,syncAppearance(state,dt){
    self?.tick(dt)
    skin.visible=!player.fall&&!!special()
    human.group.visible=root.visible&&!skin.visible
    if(!skin.visible)entry=carried=null
    if(skin.visible){
      interact(state,dt)
      if(entry){
        entry.time+=dt
        const w=1-MathUtils.smootherstep(entry.time,0,.3),{Hips}=figure.bones
        if(w>0){
          for(const [b,q] of entry.turns)b.quaternion.slerp(q,w)
          root.updateMatrixWorld(true)
          Hips.position.copy(Hips.parent.worldToLocal(Hips.getWorldPosition(new Vector3()).lerp(entry.hips,w)))
        }else entry=null
      }
      const h=Math.min(.05,Math.max(0,dt))
      if(h&&captures){
        root.updateMatrixWorld(true);folds.update()
        const {Hips}=figure.bones,on=ph.carrier,to=on&&{on,p:new Vector3().copy(on.translation()),q:new Quaternion().copy(on.rotation())}
        // Whatever he sits on takes him along: his own weight is felt against it, not
        // against the road. Else a picture that comes late leaves him metres behind.
        if(to&&carried?.on===on)human.inertia.carry(to.q.clone().multiply(carried.q.clone().invert()),carried.p,to.p)
        carried=to
        human.inertia.update(h,figure.bones,skin,by=>Hips.position.copy(Hips.parent.worldToLocal(Hips.getWorldPosition(new Vector3()).add(by))))
        skin.updateMatrixWorld(true)
        keepHold(figure.bones,interact.hands,interact.grips||{},firm,h)
      }
      cloth.update(dt,s.speed,.55)
    }
  }}
}
