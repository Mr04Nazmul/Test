import {impact} from './impact.js'
import {loadCaptures,createRig,poseBlend} from './body/captures.js'
import {createLiving} from './body/living.js'
import {createActivities} from './body/activities.js'
import {createMeeting} from './body/meeting.js'
import {residentMotion} from './resident-motion.js'
import {createManner,manners} from './body/manner.js'
import {softBody} from './body/flesh.js'
import {residentBrain} from './resident-brain.js'
import {contacts} from './contact.js'
import {createBrawl} from './brawl.js'
import {createFighter,createFlinch} from './body/fight.js'
import {prepare,velocity} from './crowd'
import {standingArms,relaxedWalk} from './arms.js'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

// Id, figure, display name, occupation, rest height, footpath endpoints (metres).
export const routes = [
  ['01-Rahim','rahim','রহিম','চাষি',1.722, 98,392,105,392],
  ['02-Moriom','moriom','মরিয়ম','গৃহিণী',1.60, -24,94.6,-21.3,94.6],
  ['03-Kader','kader','আবদুল কাদের','গ্রামের মুরুব্বি',1.655, 5,105,10,105],
  ['04-Amina','amina','আমিনা','গৃহিণী',1.57, 193,95,201,95],
  ['05-Nahid','nahid','নাহিদ','দিনমজুর',1.704, 367,83,368,88],
  ['06-Kabir','kabir','কবির','স্কুলশিক্ষক',1.705, 105,-218,105,-212],
  ['07-Hujur','hujur','মাওলানা ইদ্রিস','মাদ্রাসার হুজুর',1.70, -156,97.5,-164,97.5],
  ['08-Babul','babul','বাবুল','রিকশাচালক',1.67, -78,103,-85,103],
  ['09-Selim','selim','সেলিম','জেলে',1.69, 226,89,230,94],
  ['10-Rubel','rubel','রুবেল','বাসের যাত্রী',1.735, 50,175.5,56,175.5],
  ['11-Rokeya','rokeya','রোকেয়া','দাদি',1.52, 135.5,151.5,132,156],
  ['12-Shefali','shefali','শেফালী','গৃহিণী',1.58, -8,181,-13,182],
  ['13-Jobbar','jobbar','জব্বার','ইউনিয়ন সদস্য',1.66, -52.6,-316,-46,-316],
  ['14-Harun','harun','হারুন','মসজিদের মুয়াজ্জিন',1.68, -297,235,-302,236],
  ['15-Liton','liton','লিটন','খামারি',1.68, -23.6,-210,-17,-210],
  ['16-Moyna','moyna','ময়না','সেলাই শিক্ষিকা',1.60, -176.6,169.5,-171,169],
  ['17-Nasima','nasima','নাসিমা','স্বাস্থ্যকর্মী',1.59, -352,-45,-346,-45],
  ['18-Jamal','jamal','জামাল','ভ্যানচালক',1.72, -39.5,66,-39.5,72]
]
const women=new Set(['moriom','amina','rokeya','shefali','moyna','nasima'])
// The young men stand up for themselves; the old, and the women, get away.
const brave=new Set(['rahim','nahid','babul','selim','rubel','liton','jamal'])

function release(model) {
  const resources = new Set()
  model.traverse(o=>{
    if(!o.isMesh)return
    resources.add(o.geometry)
    if(o.skeleton)resources.add(o.skeleton)
    for(const m of [o.material].flat()){
      resources.add(m)
      for(const tex of Object.values(m))if(tex?.isTexture)resources.add(tex)
    }
  })
  model.removeFromParent()
  for(const r of resources)r.dispose()
}

export function villagers(scene,ph,s,tell,sound){
  const loader=new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder)
  const world=ph.world
  const residents=routes.map(([id,appearance,name,role,h,x,z,bx,bz],i)=>
    ({id,name,role,h,x,z,bx,bz,i,appearance,woman:women.has(appearance),brave:brave.has(appearance),retry:0,progress:0}))
  function officer(id,x,z,bx,bz,face){
    const a={id,name:'পুলিশ',role:id==='station'?'বাজার ফাঁড়ি':'টহল',h:1.674,x,z,bx,bz,
      i:11+face,retry:0,police:true,face}
    residents.push(a)
    return a
  }
  function dismiss(a){
    a.removed=true
    if(a.model)clear(a)
    residents.splice(residents.indexOf(a),1)
  }
  let loading=0,clock=0
  function distance(a){return Math.hypot(s.p.x-a.x,s.p.z-a.z)}
  function clear(a){
    a.fall?.dispose();a.fall=null
    world.removeCharacterController(a.control)
    world.removeRigidBody(a.body)
    a.mixer.stopAllAction()
    a.mixer.uncacheRoot(a.model)
    release(a.model)
    a.meet=false
    a.manner=a.fighter=a.flinch=a.strike=a.knock=null;a.model=null;a.acting=a.pose=a.rig=a.living=a.flesh=null
  }
  function spot(a){
    // Terrain and road trimeshes are streamed by the same player physics world.
    for(const offset of [0,.6,-.6,1.2,-1.2,2,-2,3,-3,4,-4]){
      const z=a.z+offset
      const hit=world.castRay(new R.Ray({x:a.x,y:4,z},{x:0,y:-1,z:0}),4,true,
        undefined,undefined,undefined,undefined,c=>c.shapeType()===R.ShapeType.TriMesh)
      if(!hit)continue
      const y=4-hit.timeOfImpact
      if(y<.4||Math.hypot(s.p.x-a.x,s.p.z-z)<.9)continue
      const center={x:a.x,y:y+a.h/2+.04,z}
      if(!world.intersectionWithShape(center,{x:0,y:0,z:0,w:1},new R.Capsule(a.h/2-.27,.27)))
        return center
    }
  }
  async function load(a){
    prepare(a)
    a.brain=residentBrain(a)
    a.loading=true
    loading++
    let model
    try{
      const url=a.appearance
        ? './characters/gram/'+a.appearance+'.glb'
        : './villagers/'+(a.police?'police.glb':a.id+'-NPC.glb')
      const [file,captures]=await Promise.all([loader.loadAsync(url),loadCaptures()])
      model=file.scene
      if(a.appearance){
        const bounds=new T.Box3().setFromObject(model,true)
        const scale=a.h/(bounds.max.y-bounds.min.y)
        model.scale.multiplyScalar(scale)
        model.position.y=-bounds.min.y*scale
        const wrapper=new T.Group()
        wrapper.add(model)
        model=wrapper
      }
      if(a.removed||distance(a)>24){release(model);return}
      const pos=spot(a)
      if(!pos){release(model);a.retry=clock+1;return}
      model.name=a.id
      model.traverse(o=>{
        if(a.face&&o.morphTargetInfluences?.length>=a.face)o.morphTargetInfluences[a.face-1]=1
        if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}
      })
      // Villagers share the player's captures. A rig without the full set of
      // joints keeps the simpler recovery.
      let rig=null
      try{rig=createRig(model,captures)}catch(e){console.info('Basic movement for',a.id)}
      const acting=rig&&createActivities(rig,model,model)
      // Their gait is the recorded one too, at each villager's own leg length.
      const gait={},own=a.appearance?manners(a.appearance,a.i):null,manner=rig&&own&&createManner(rig,model,own)
      if(rig){
        model.updateMatrixWorld(true)
        const ankle=rig.bones.LeftFoot.getWorldPosition(new T.Vector3()).y
        for(const key of ['Walk','Run','Back']){
          const take=key==='Walk'&&!a.woman&&!own?'Stride':key
          const level=rig.bones.Hips.parent.worldToLocal(new T.Vector3(0,rig.stand(take,ankle),0)).y
          gait[key]=rig.clip(take,level,key==='Walk'?own?own.swing:.12+.08*(a.i%4):0,{as:key})
          gait[key].pace=captures.clips[take].stride*rig.leg/gait[key].duration*(key==='Walk'&&own?own.step:1)
        }
      }
      const mixer=new T.AnimationMixer(model)
      const actions={}
      for(const key of ['Idle','Walk','Run','Wave',...(rig?['Back']:[])]){
        const clip=T.AnimationClip.findByName(file.animations,key)
        if(!clip&&a.appearance&&key==='Wave')continue
        if(!clip&&key!=='Idle'&&key!=='Back')throw Error('Missing '+key)
        actions[key]=mixer.clipAction(key==='Idle'?standingArms(model,a.i):gait[key]||((key==='Walk'||key==='Run')?relaxedWalk(clip):clip))
      }
      if(actions.Wave)actions.Wave.setLoop(T.LoopOnce,1).clampWhenFinished=true
      actions.Idle.play().time=a.i*.31
      mixer.update(0)
      if(rig){
        a.living=createLiving(rig,model,Math.random,!!own);a.blend=poseBlend(rig.joints)
        a.fighter=createFighter(rig,model,acting?.hands);a.flinch=createFlinch(rig,model);a.strike=a.knock=null;a.stun=a.guard=0
        a.setYaw=y=>{model.rotation.y=y};a.stand=0
        a.vigor=[1.18,1.4,1.28,1.32,1.55,1.24][a.i%6]
        a.recovered=()=>{a.fighter.reset();brawl.up(a);a.blend.start(.4);a.pose?.settle();a.living.play('dust')}
      }
      a.rig=rig;a.acting=acting;a.meet=false
      if(rig)a.flesh=softBody(model)
      if(manner)a.cfg={...a.cfg,walkSpeed:a.cfg.walkSpeed*own.pace,calm:true}
      a.manner=manner
      a.pose=residentMotion(model,world,()=>manner?.reset())
      const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x,pos.y,pos.z))
      const collider=world.createCollider(R.ColliderDesc.capsule(a.h/2-a.cfg.capsuleRadius,a.cfg.capsuleRadius).setMass(a.cfg.mass),body)
      const control=world.createCharacterController(a.cfg.skinWidth)
      control.enableSnapToGround(a.cfg.footSnapDistance)
      control.enableAutostep(a.cfg.stepHeight,a.cfg.stepMinWidth,false)
      control.setMaxSlopeClimbAngle(a.cfg.slopeLimitDeg*Math.PI/180)
      Object.assign(a,{model,mixer,actions,body,collider,control,action:'Idle',toward:true,
        pause:1+a.i*.23,wave:0,cooldown:0,blocked:0,offset:pos.z-a.z})
      model.position.set(pos.x,pos.y-a.h/2,pos.z)
      model.rotation.y=Math.atan2(s.p.x-pos.x,s.p.z-pos.z)
      scene.add(model)
    }catch(e){
      if(model)release(model)
      a.retry=clock+20
      console.warn('Villager unavailable',a.id,e)
    }finally{loading--;a.loading=false}
  }
  function update(dt){
    clock+=dt
    for(const a of residents)if(a.model&&distance(a)>27)clear(a)
    if(loading<2){
      const next=residents.filter(a=>!a.model&&!a.loading&&clock>=a.retry&&distance(a)<20)
        .sort((a,b)=>distance(a)-distance(b))[0]
      if(next)load(next)
    }
    for(const a of residents)if(a.model){
      if(a.fall){a.fall.pose();a.flesh?.update(dt);continue}
      const p=a.body.translation()
      a.model.position.set(p.x,p.y-a.h/2-a.cfg.skinWidth,p.z)
      a.pose(a,s,dt)
      a.flesh?.update(dt)
    }
  }
  // Run into by the cycle or van the player is riding.
  function struck(a,p,cart){
    const v=new T.Vector3().copy(cart.linvel()).setY(0),speed=v.length()
    if(speed<1.6||a.coolImpact>1)return false
    const c=cart.translation(),d=new T.Vector3(p.x-c.x,0,p.z-c.z),dir=v.clone().divideScalar(speed)
    const ahead=d.dot(dir),aside=Math.abs(d.x*dir.z-d.z*dir.x)
    if(ahead<0||ahead>1.3+speed*.03||aside>.52||Math.abs(p.y-a.h/2-c.y)>1.1)return false
    a.daze=Math.min(1.6,speed*.2)
    impact(a,ph.world,v.multiplyScalar(.85),'hit')
    return !!a.fall
  }
  const strike=contacts(s,ph,residents,sound),brawl=createBrawl(s,ph,residents,sound)
  createMeeting(s,ph,residents,tell)
  const last=s.p.clone()
  function tick(dt){
    strike(dt)
    const rate=s.p.distanceTo(last)<1?1/dt:0
    s.motionX=(s.p.x-last.x)*rate;s.motionZ=(s.p.z-last.z)*rate;last.copy(s.p)
    for(const a of residents)if(a.model){
      if(a.fall){a.fall.tick(dt);continue}
      const p=a.body.translation(),m=a.model
      const range=Math.hypot(p.x-s.p.x,p.z-s.p.z)
      a.pause-=dt
      a.cooldown-=dt
      a.wave-=dt
      const cart=s.riding&&range<3.2&&ph.transport?.cart?.body
      if(cart&&struck(a,p,cart))continue
      const near=range<3.4&&Math.abs(s.p.y+a.h/2-p.y)<1.1&&!s.riding&&!s.boating
      if(near&&a.cooldown<=0&&!s.action&&!s.message){
        const dir=new T.Vector3(s.p.x-p.x,0,s.p.z-p.z).normalize()
        if(!ph.cast(s.p.clone().setY(p.y+.36),dir.negate(),range-.42)){
          if(!a.police&&a.i%3===0&&!a.greeted&&a.actions.Wave)a.wave=a.actions.Wave.getClip().duration
          a.greeted=true;a.cooldown=32
          tell(a.name+' · '+a.role)
        }
      }
      const choice=a.brain.decide({actors:residents,p,s,near},dt),mood=brawl.tick(a,p,range,dt)
      let {dx,dz,free}=choice
      if(mood?.dx!==undefined)({dx,dz,free}=mood)
      const greet=mood?mood.face:a.meet||!free&&((near&&!a.patrol)||a.wave>0)
      const yaw=greet?Math.atan2(s.p.x-p.x,s.p.z-p.z):a.pause>0?m.rotation.y:Math.atan2(dx,dz)
      const turn=Math.atan2(Math.sin(yaw-m.rotation.y),Math.cos(yaw-m.rotation.y))
      // At ease one turns by stepping round, not like a top.
      const spin=a.cfg.calm&&!mood&&!free?Math.min(2.6,.5+3*Math.abs(turn)):a.cfg.turnSpeed
      m.rotation.y+=T.MathUtils.clamp(turn,-spin*dt,spin*dt)
      const move=mood?mood.go&&(mood.face||Math.abs(turn)<.6):!greet&&a.pause<=0&&Math.abs(turn)<.25
      const delta=velocity(a,dt,dx,dz,move,free)
      if(mood?.push){a.vx=mood.push.x;a.vz=mood.push.z;delta.x=a.vx*dt;delta.z=a.vz*dt}
      a.control.computeColliderMovement(a.collider,delta,R.QueryFilterFlags.EXCLUDE_SENSORS)
      const d=a.control.computedMovement()
      if(a.control.computedGrounded())a.vy=0
      const speed=Math.hypot(d.x,d.z)/dt
      a.blocked=move&&speed<.35?a.blocked+dt:0
      a.body.setNextKinematicTranslation({x:p.x+d.x,y:p.y+d.y,z:p.z+d.z})
      const action=a.wave>0?'Wave':mood?.push&&a.actions.Back?speed>.25?'Back':'Idle':speed>1.8?'Run':speed>.35?'Walk':'Idle'
      if(action!==a.action){
        // Setting off again before he has quite stopped: ease out of the pose on screen.
        if(a.manner&&action==='Walk'||a.manner&&a.actions[action].getEffectiveWeight()>.01&&a.actions[action].isRunning())a.blend.start(.35)
        a.actions[a.action].fadeOut(a.cfg.calm&&!mood?.32:.21)
        a.actions[action].reset().fadeIn(a.cfg.calm&&!mood?.32:.21).play()
        a.action=action
      }
      if(action==='Run')a.actions.Run.timeScale=speed/(a.actions.Run.getClip().pace||a.cfg.runSpeed)
      if(action==='Back')a.actions.Back.timeScale=speed/(a.actions.Back.getClip().pace||.9)
      if(action==='Walk')a.actions.Walk.timeScale=speed/(a.actions.Walk.getClip().pace||1.22)
    }
  }
  return {update,tick,residents,officer,dismiss}
}
