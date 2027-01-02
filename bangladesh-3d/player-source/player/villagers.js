import {routine} from './routine.js'
import {impact} from './impact.js'
import {labour} from './labour.js'
import {trades} from './trade.js'
import {loadCaptures,createRig,poseBlend} from './body/captures.js'
import {createLiving} from './body/living.js'
import {createActivities} from './body/activities.js'
import {createMeeting} from './body/meeting.js'
import {residentMotion} from './resident-motion.js'
import {createManner,manners} from './body/manner.js'
import {softBody} from './body/flesh.js'
import {speakingFace} from './lips.js'
import {showResident} from './face/mind.js'
import {now as air} from './sense.js'
import {MEALS,TEATIME,serves} from './instinct.js'
// Why somebody stops for a while: at the shops that serve it a meal, tea or water,
// anywhere else a call or a smoke, and often nothing at all.
function pastime(a,lady,ph){
 // He eats when he is hungry and has the money; the hour only makes it likelier.
 const F=ph.folk,w=F?.of(a)
 if(w&&a.model){
  const at=serves(ph,a.model.position.x,a.model.position.z,7),meal=MEALS.some(([b,e])=>air.t>=b&&air.t<e)
  if(at>=10&&F.weigh(w,'eat',(meal?.3:.12)+.76*w.hunger,{cost:EATS})>=.62&&F.pay(w,null,EATS,'food')){F.aim(w,'eat',w.hunger);a.pause=Math.max(a.pause,15);return 'eat'}
  if(at===1&&F.weigh(w,'tea',(TEATIME()?.3:0)+.8*w.thirst,{cost:10})>=.62&&F.pay(w,null,10,'tea')){F.aim(w,'tea',w.thirst);return 'tea'}
  if(at&&w.thirst>.4){F.aim(w,'water',w.thirst);return 'water'}
  if(w.fear>.5||w.hunger>.85||ph.onRoad?.(a.model.position.x,a.model.position.z))return null
  return !lady&&a.figure!=='hujur'&&a.pause>9&&Math.random()<.2+.5*w.stress?'smoke':Math.random()<.25+.5*w.company?'phone':null
 }
 const t=air.t,r=Math.random(),at=a.model&&serves(ph,a.model.position.x,a.model.position.z,7)
 if(at>=10&&MEALS.some(([b,e])=>t>=b&&t<e)&&a.pause>9&&r<.55)return 'eat'
 if(at===1&&TEATIME()&&r<.7)return 'tea'
 if(at&&r<.45)return 'water'
 if(Math.random()<.45||a.model&&ph.onRoad?.(a.model.position.x,a.model.position.z))return null
 return !lady&&a.figure!=='hujur'&&a.pause>9&&Math.random()<.35?'smoke':'phone'
}
const EATS=40
// What the thing he has just done was good for.
const sated=(a,F)=>{const w=F?.of(a);if(!w)return;if(a.does==='eat')F.eat(w);if(a.does==='tea'||a.does==='water')w.thirst=a.does==='tea'?0:.15;if(a.does==='tea'||a.does==='smoke')w.stress*=.7;if(a.does==='phone')w.company*=.5}
import {bodies,figureOf} from './figures.js'
import {residentBrain} from './resident-brain.js'
import {contacts} from './contact.js'
import {createBrawl} from './brawl.js'
import {createFighter,createFlinch} from './body/fight.js'
import {prepare,velocity} from './crowd'
import {temper} from './temper.js'
import {STEP,line as spirit} from './moods.js'
import {uniform} from './uniform.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {standingArms,relaxedWalk} from './arms.js'
import * as T from 'three'
import {outer} from '../land.js'
import {pickers} from '../teahouse.js'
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
  ['10-Rubel','rubel','রুবেল','দোকানের কর্মচারী',1.735, 50,175.5,56,175.5],
  ['11-Rokeya','rokeya','রোকেয়া','দাদি',1.52, 135.5,151.5,132,156],
  ['12-Shefali','shefali','শেফালী','গৃহিণী',1.58, -8,181,-13,182],
  ['13-Jobbar','jobbar','জব্বার','ইউনিয়ন সদস্য',1.66, -52.6,-316,-46,-316],
  ['14-Harun','harun','হারুন','মসজিদের মুয়াজ্জিন',1.68, -297,235,-302,236],
  ['15-Liton','liton','লিটন','খামারি',1.68, -23.6,-210,-17,-210],
  ['16-Moyna','moyna','ময়না','সেলাই শিক্ষিকা',1.60, -176.6,169.5,-171,169],
  ['17-Nasima','nasima','নাসিমা','স্বাস্থ্যকর্মী',1.59, -352,-45,-346,-45],
  ['18-Jamal','jamal','জামাল','ভ্যানচালক',1.72, -39.5,66,-39.5,72],
  // Twenty more, with faces of their own (people-tools/newfaces.mjs), well apart, so that there are never many of them near at one time.
  ['19-Shiuli','mitu','শিউলি','কলেজছাত্রী',1.58, 32,104,40,104],
  ['20-Badal','polash','বাদল','ফেরিওয়ালা',1.69, -52,103,-60,103],
  ['21-Sohel','arif','সোহেল','ডাকপিয়ন',1.71, 74,104,82,104],
  ['22-Parul','sathi','পারুল','সবজি বিক্রেতা',1.57, -112,96,-106,96],
  ['23-Motin','kashem','মতিন চাচা','কৃষক',1.66, 60,-226,60,-220],
  ['24-Rina','lipi','রিনা','নার্স',1.59, 146,-210,146,-204],
  ['25-Shamim','rony','শামীম','কলেজছাত্র',1.73, 156,104,164,104],
  ['26-Halima','kohinur','হালিমা খালা','ধাত্রী',1.53, 20,140,20,146],
  ['27-Kalam','monir','কালাম','কাঠমিস্ত্রি',1.67, -62,-212,-56,-212],
  ['28-Tara','moyna','তারা','নকশিকাঁথার কারিগর',1.58, 98,176,104,176],
  ['29-Rubina','rubina','রুবিনা','দর্জি',1.59, -20,104,-13,104],
  ['30-Asma','asma','আসমা','পিঠা বিক্রেতা',1.56, 118,96,125,96],
  ['31-Poly','poly','পলি','গানের শিক্ষিকা',1.61, 78,-226,78,-219],
  ['32-Tareq','tareq','তারেক','ইলেকট্রিশিয়ান',1.72, -138,104,-131,104],
  ['33-Foyez','foyez','ফয়েজ','ওষুধের দোকানি',1.69, 50,104,57,104],
  ['34-Bashir','bashir','বশির','মিষ্টির কারিগর',1.66, -36,104,-43,104],
  ['35-Salam','idris','হাফেজ সালাম','মক্তবের শিক্ষক',1.70, 60,-250,60,-243],
  ['36-Sentu','sentu','সেন্টু','অটোচালক',1.68, 176,96,184,96],
  ['37-Nitai','nitai','নিতাই','কুমার',1.67, -62,-190,-56,-190],
  ['38-Rasel','rasel','রাসেল','ক্রিকেট খেলোয়াড়',1.76, 20,160,20,167]
]
// The young men stand up for themselves; the old, and the women, get away.
const brave=new Set(['rahim','nahid','babul','selim','rubel','liton','jamal','tareq','polash','foyez','rony','sentu','rasel'])

// Everybody has their own way of speaking to him, and remembers a blow.
const words={
  '01-Rahim':['কী ভাই, ভালো? চা খাইবেন?','আসেন ভাই, বসেন একটু'],
  '02-Moriom':['কেমন আছো বাবা?','সাবধানে যাইও বাবা'],
  '03-Kader':['কী মিয়া, কাম-কাইজ নাই?','রাস্তায় ঘুরঘুর করেন ক্যান?'],
  '04-Amina':['ভালো আছো? বাসার সবাই ভালো?','রোদে ঘুইরো না বাবা'],
  '05-Nahid':['কী দেখেন? চিনেন আমারে?','আরে ভাই! মজা করলাম, কেমন আছেন?'],
  '06-Kabir':['পড়াশোনা চলছে তো?','সময়ের মূল্য দিও']}
const greeting=a=>{if(!a.beaten&&a.met!==undefined&&a.mood&&(a.mood==='cross'||a.mood==='scold'||Math.random()<.65))return spirit(a.id,a.appearance===2||a.appearance===4,a.mood,a.brave);const l=words[a.id]||['কেমন আছেন?'];return a.beaten?'আমার কাছে আইবেন না!':l[a.met=((a.met??-1)+1)%l.length]}

// `shared`: the pictures on it are those of others too.
function release(model,shared=false) {
  const resources = new Set()
  model.traverse(o=>{
    if(!o.isMesh)return
    resources.add(o.geometry)
    if(o.skeleton)resources.add(o.skeleton)
    for(const m of [o.material].flat()){
      resources.add(m)
      if(!shared)for(const tex of Object.values(m))if(tex?.isTexture)resources.add(tex)
    }
  })
  model.removeFromParent()
  for(const r of resources)r.dispose()
}

export function villagers(scene,ph,s,tell,sound,cam,now){
  const loader=new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder)
  const world=ph.world
  const residents=routes.map(([id,figure,name,role,h,x,z,bx,bz],i)=>
    ({id,name,role,h,x,z,bx,bz,i,figure,appearance:bodies[figure],brave:brave.has(figure),retry:0,progress:0}))
  // Somebody in every village out in the country.
  outer.folk.forEach(({look,...a},k)=>residents.push({...a,i:k%6,figure:figureOf(look,k),appearance:look,retry:0,progress:0}))
  // The women who pluck the tea.
  residents.push(...pickers(s).map((a,k)=>Object.assign(a,{figure:figureOf(a.appearance,k>>1)})))
  // A policeman: `more` has his name and rank, and what tells him what to do.
  function officer(id,x,z,more){
    const a={id,name:'পুলিশ',role:'রূপনগর থানা',h:1.71,x,z,bx:x,bz:z,appearance:6,
      i:10,retry:0,progress:0,police:true,...more}
    residents.push(a)
    return a
  }
  // Somebody who was here already in another part, such as a shopkeeper, with
  // the figure he had, where he stood.
  function adopt(more,file,captures,p,yaw){
    const a={h:1.67,retry:0,progress:0,bx:more.x,bz:more.z,...more}
    residents.push(a);prepare(a);a.brain=residentBrain(a);a.shared=true
    try{raise(a,file.scene,file.animations,captures,{x:p.x,y:p.y+a.h/2+.02,z:p.z},yaw)}
    catch(e){residents.splice(residents.indexOf(a),1);console.warn('Nobody there',a.id,e);return null}
    return a
  }
  function dismiss(a){
    a.removed=true
    if(a.model)clear(a)
    residents.splice(residents.indexOf(a),1)
  }
  let loading=0,clock=0
  function distance(a){const p=a.model&&(a.away||a.duty||a.goal)?a.body.translation():a;return Math.hypot(s.p.x-p.x,s.p.z-p.z)}
  function clear(a){
    a.devout=a.goal=a.path=null;a.trade=null;a.prayed=false
    a.fall?.dispose();a.fall=null
    world.removeCharacterController(a.control)
    world.removeRigidBody(a.body)
    a.lip?.drop();a.lip=null
    a.mixer.stopAllAction()
    a.mixer.uncacheRoot(a.model)
    release(a.model,a.shared)
    a.meet=false;a.quarrel=a.away=a.dodge=null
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
      const url=a.figure
        ? './characters/gram/'+a.figure+'.glb'
        : a.appearance
        ? './characters/village-'+String(a.appearance).padStart(2,'0')+'.glb'
        : './villagers/'+(a.police?'police.glb':a.id+'-NPC.glb')
      const [file,captures]=await Promise.all([loader.loadAsync(url),loadCaptures()])
      model=file.scene
      if(a.removed||!a.far&&distance(a)>24){release(model);return}
      const pos=a.aboard?{x:a.x,y:-40,z:a.z}:a.y!==undefined?{x:a.x,y:a.y+a.h/2+.04,z:a.z}:spot(a)
      if(!pos){release(model);a.retry=clock+1;return}
      raise(a,model,file.animations,captures,pos)
      model=null
    }catch(e){
      if(model)release(model)
      a.retry=clock+20
      console.warn('Villager unavailable',a.id,e)
    }finally{loading--;a.loading=false}
  }
  // Puts the figure on its feet: the ways it moves, and the body it has here.
  function raise(a,model,animations,captures,pos,yaw){
      const file={animations}
      if(a.shared){model=clone(model);model.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.material=o.material.clone()}})}
      if(a.appearance){
        const bounds=new T.Box3().setFromObject(model,true)
        const scale=a.h/(bounds.max.y-bounds.min.y)
        model.scale.multiplyScalar(scale)
        model.position.y=-bounds.min.y*scale
        const wrapper=new T.Group()
        wrapper.add(model)
        model=wrapper
      }
      const paint=a.police&&uniform(model,a.h,a.appearance,a.rank,!!a.figure)
      model.name=a.id
      model.traverse(o=>{
        if(a.face&&o.morphTargetInfluences?.length>=a.face)o.morphTargetInfluences[a.face-1]=1
        // Buttons, belt and badge throw no shadow of their own.
        if(o.isMesh){const g=o.geometry;o.receiveShadow=true;o.castShadow=(g.index?g.index.count:g.attributes.position.count)>1500;o.frustumCulled=false}
      })
      model.userData.slim=4.8
      // Villagers share the player's captures. A rig without the full set of
      // joints keeps the simpler recovery.
      let rig=null
      try{rig=createRig(model,captures)}catch(e){console.info('Basic movement for',a.id)}
      const acting=rig&&createActivities(rig,model,model)
      // Their gait is the recorded one too, at each villager's own leg length.
      const gait={},own=a.figure&&!a.police?manners(a.figure,a.i):null,manner=rig&&own&&createManner(rig,model,own)
      if(rig){
        model.updateMatrixWorld(true)
        const ankle=rig.bones.LeftFoot.getWorldPosition(new T.Vector3()).y
        const woman=(a.appearance===2||a.appearance===4)&&!a.police
        for(const key of ['Walk','Run','Back']){
          const take=key==='Walk'&&!woman&&!own?'Stride':key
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
        a.fighter=createFighter(rig,model,acting?.hands);a.flinch=createFlinch(rig,model,1.55);a.strike=a.knock=null;a.stun=a.guard=0
        a.setYaw=y=>{model.rotation.y=y};a.stand=0
        a.vigor=[1.18,1.4,1.28,1.32,1.55,1.24][a.i%6]
        a.recovered=()=>{a.fighter.reset();brawl.up(a);a.blend.start(.4);a.pose?.settle();a.living.play('dust')}
      }
      a.rig=rig;a.acting=acting;a.meet=false
      if(rig)a.flesh=softBody(model,!!a.figure)
      if(manner)a.cfg={...a.cfg,walkSpeed:a.cfg.walkSpeed*own.pace,calm:true}
      a.manner=manner
      if(paint)paint()
      a.lip=a.appearance?speakingFace(model,a.figure||a.appearance):null
      a.pose=residentMotion(model,world,()=>manner?.reset())
      const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x,pos.y,pos.z))
      const collider=world.createCollider(R.ColliderDesc.capsule(a.h/2-a.cfg.capsuleRadius,a.cfg.capsuleRadius).setMass(a.cfg.mass).setSolverGroups(0x0010ffdf),body)
      const control=world.createCharacterController(a.cfg.skinWidth)
      control.enableSnapToGround(a.cfg.footSnapDistance)
      control.enableAutostep(a.cfg.stepHeight,a.cfg.stepMinWidth,false)
      control.setMaxSlopeClimbAngle(a.cfg.slopeLimitDeg*Math.PI/180)
      Object.assign(a,{model,mixer,actions,body,collider,control,action:'Idle',toward:true,
        pause:1+a.i*.23,wave:0,cooldown:0,blocked:0,offset:pos.z-a.z})
      model.position.set(pos.x,pos.y-a.h/2,pos.z)
      model.rotation.y=yaw??a.facing??Math.atan2(s.p.x-pos.x,s.p.z-pos.z)
      if(a.aboard&&!a.solid)body.setEnabled(false)
      scene.add(model)
  }
  const life=now&&routine({residents,s,ph,cam,now,clear})
  function update(dt){
    clock+=dt;life?.update(dt)
    for(const a of [...residents])if(a.model&&!a.far&&distance(a)>27){clear(a);if(a.keeper){residents.splice(residents.indexOf(a),1);a.gone?.(a)}}
    if(loading<2){
      const next=residents.filter(a=>!a.model&&!a.loading&&!a.inside&&clock>=a.retry&&!a.keeper&&(a.far||distance(a)<20))
        .sort((a,b)=>distance(a)-distance(b))[0]
      if(next)load(next)
    }
    for(const a of residents)if(a.model){
      showResident(a,s,ph,dt)
      if(a.fall){a.fall.pose();a.flesh?.update(dt);continue}
      // On a seat, of a car or behind a desk, and on the way there or back.
      if(a.aboard){a.aboard(a,dt);a.flesh?.update(dt);continue}
      const p=a.body.translation()
      a.model.position.set(p.x,p.y-a.h/2-a.cfg.skinWidth,p.z)
      if(a.shift){a.shift.multiplyScalar(Math.exp(-dt*5));a.model.position.add(a.shift);if(a.shift.lengthSq()<1e-5)a.shift=null}
      a.devout?.undo();a.pose(a,s,dt)
      a.model.updateMatrixWorld(true);if(!a.devout?.w)mind.gesture(a,dt);ph.manner?.bones(a,dt);a.after?.(a,dt);if(a.devout?.busy){a.devout.update(dt);a.model.updateMatrixWorld(true)}
      a.flesh?.update(dt)
    }
    for(const a of [...residents])if(a.leaving)a.home(a)
    mind.update(dt)
  }
  // Run into by the cycle or van the player is riding.
  function struck(a,p){
    if(a.coolImpact>1)return false
    const c=ph.danger.hit(p.x,p.y-a.h/2,p.z);if(!c)return false
    const speed=Math.min(c.v,10),v=new T.Vector3(c.ux*speed,0,c.uz*speed)
    a.daze=Math.min(1.6,speed*.2);if(c.mine||c.own){ph.law?.crime('hit',a,2.5);mind.hurt(a);mind.alarm(a)}
    ph.runover.slow(c,62)
    impact(a,ph.world,v.multiplyScalar(.85),'hit')
    return !!a.fall
  }
  const mind=temper(s,ph,residents,cam);ph.temper=mind
  const strike=contacts(s,ph,residents,sound),brawl=createBrawl(s,ph,residents,sound,mind)
  createMeeting(s,ph,residents,tell)
  const last=s.p.clone(),spot_=new T.Vector3(),ground_=(x,z,y)=>ph.floor(spot_.set(x,y+.3,z),.7,1.7)?.y??y,craft=trades({scene,ph,s,residents,floor:ground_}),toil=labour({scene,s,residents,floor:ground_})
  function tick(dt){
    toil.tick(dt);craft.tick(dt)
    strike(dt)
    const rate=s.p.distanceTo(last)<1?1/dt:0
    s.motionX=(s.p.x-last.x)*rate;s.motionZ=(s.p.z-last.z)*rate;last.copy(s.p)
    for(const a of residents)if(a.model){
      if(a.fall){a.fall.tick(dt);continue}
      if(a.aboard)continue
      const p=a.body.translation(),m=a.model
      const range=Math.hypot(p.x-s.p.x,p.z-s.p.z)
      a.pause-=dt
      a.cooldown-=dt
      a.wave-=dt
      if(struck(a,p))continue
      // By him, and with a reason: he has come up and stands before that one, they are
      // talking, or it is one who greets him of his own accord.
      const beside=range<3.4&&Math.abs(s.p.y+a.h/2-p.y)<1.1&&!s.riding&&!s.boating
      const near=beside&&(ph.attention.spoken(p.x,p.z,p.y-a.h/2,2.1)||a.meet||a.cooldown>27||a.talk?.until>mind.clock||!a.greeted&&a.i%3===0&&!a.police&&a.cooldown<=0&&(!ph.folk||ph.folk.weigh(ph.folk.of(a),'greet',.72)>=.62)&&ph.attention.hello())
      // A stop has a reason: a call. Whoever is spoken to puts the thing away.
      if(a.calls){if(!(a.pause>0)||near||a.fall||a.away||a.quarrel||a.angry>0){a.calls=false;if(a.acting?.id===a.does)a.acting.stop()}}
      else if(a.pause>6&&!near&&a.acting&&!a.acting.id&&!a.police&&!a.keeper){a.does=pastime(a,mind.lady(a),ph);if(a.does){a.calls=true;a.acting.start(a.does)}else a.pause=6}
      // At work or on the way, everybody takes a breather now and then.
      if(a.calls&&!a.acting?.id){sated(a,ph.folk);a.calls=false;a.pause=Math.min(a.pause,1)}
      else if(!a.calls&&!near&&a.acting&&!a.acting.id&&!a.police&&!a.keeper&&!a.fall&&!a.away&&!a.quarrel&&!(a.angry>0)&&!a.meet&&!a.duty&&!a.goal&&!a.talk&&!a.calling&&!a.devout?.busy&&!(a.fearful>mind.clock)&&!mind.mishap&&mind.clock>(a.breather??=mind.clock+8+Math.random()*70)){
        a.breather=mind.clock+80+Math.random()*110;a.does=pastime(a,mind.lady(a),ph);if(a.does){a.pause=a.does==='smoke'?42:24;a.calls=true;a.acting.start(a.does)}
      }
      if(near&&a.cooldown<=0&&!s.action&&!s.message&&!a.duty&&!a.away&&!a.quarrel&&!(a.fearful>mind.clock)&&!a.keeper&&!a.devout?.busy){
        const dir=new T.Vector3(s.p.x-p.x,0,s.p.z-p.z).normalize()
        if(!ph.cast(s.p.clone().setY(p.y+.36),dir.negate(),range-.42)){
          if(!a.police&&a.i%3===0&&!a.greeted&&a.actions.Wave)a.wave=a.actions.Wave.getClip().duration
          a.greeted=true;a.cooldown=32
          const hello=a.police||s.fight>0||mind.mishap||s.visit||s.voice&&!s.voice.quiet?'':greeting(a);if(hello)s.voice?.aired();tell(a.name+' · '+a.role);if(hello&&mind.say(a,hello)){ph.chatter?.met(a,hello);if(!s.riding)a.talk={who:s,until:a.toned+1.6}}
        }
      }
      // A word with him, and then he has his work to go on with.
      const stays=near&&!craft.busy(a)&&(!a.work||a.cooldown<=0||a.cooldown>27||s.voice?.talking(a.id)||a.talk?.until>mind.clock)
      const choice=a.brain.decide({actors:residents,p,s,near:stays},dt),mood=(a.police&&(a.soul?.deed||a.post)&&a.plan&&!s.custody&&!(a.angry>0)&&!a.knock?a.plan(a,p,range,dt):null)||(a.duty&&!a.knock&&!a.strike?a.duty(a,p,range,dt,brawl):null)||brawl.tick(a,p,range,dt)||mind.tick(a,p,range,dt)||a.plan?.(a,p,range,dt);if(!a.model)continue
      a.pace=mood?.pace??(!mood&&!a.police&&a.mood&&a.cfg.walkSpeed?a.cfg.walkSpeed*STEP[a.mood]:undefined);{const w=ph.folk&&!a.keeper&&ph.folk.of(a);if(w)a.pace=a.pace===undefined?(a.police||!a.cfg.walkSpeed?undefined:a.cfg.walkSpeed*ph.folk.vigour(w)):a.pace*(a.police?Math.max(.88,Math.min(1.05,ph.folk.vigour(w))):ph.folk.vigour(w))}if(mood)a.pause=0
      let {dx,dz,free}=choice
      if(mood?.dx!==undefined)({dx,dz,free}=mood)
      const greet=mood?mood.face:a.meet||!free&&((stays&&!a.patrol)||a.wave>0)
      const yaw=mood?.yaw!==undefined?mood.yaw:craft.facing(a)!==null?craft.facing(a):greet?Math.atan2(s.p.x-p.x,s.p.z-p.z):a.pause>0?m.rotation.y:Math.atan2(dx,dz)
      const turn=Math.atan2(Math.sin(yaw-m.rotation.y),Math.cos(yaw-m.rotation.y))
      // At ease one turns by stepping round, not like a top.
      const spin=a.cfg.calm&&!mood&&!free?Math.min(2.6,.5+3*Math.abs(turn)):mood?a.cfg.turnSpeed||6:a.cfg.turnSpeed
      m.rotation.y+=T.MathUtils.clamp(turn,-spin*dt,spin*dt)
      const move=mood?mood.go&&(mood.face||mood.yaw!==undefined||Math.abs(turn)<.9):!greet&&a.pause<=0&&Math.abs(turn)<.25
      const delta=velocity(a,dt,dx,dz,move,free)
      const rises=a.buoy?.(a,p,dt);if(rises!=null)delta.y=rises
      if(mood?.push){a.vx=mood.push.x;a.vz=mood.push.z;delta.x=a.vx*dt;delta.z=a.vz*dt}
      {const w=!a.police&&ph.danger.inside(p.x,p.y-a.h/2,p.z,.28);if(w){const l=Math.hypot(w.x,w.z),k=Math.min(1,5*dt/l);delta.x+=w.x*k;delta.z+=w.z*k}}
      // Who stands there stands there: walked into, he is not slid away like a
      // chair. Pressed for a while, he makes room, a policeman later than others.
      a.pressed=range<.72&&s.meddle&&!s.riding?(a.pressed||0)+dt:Math.max(0,(a.pressed||0)-dt*2)
      if(a.pressed>(a.police?3.2:1.3)){a.pressed=0;a.yields=1.6;mind.pushed(a)}
      a.yields=Math.max(0,(a.yields||0)-dt)
      const firm=!move&&!mood?.push&&!a.yields&&!s.riding&&!ph.police?.driving&&ph.capsule?.handle
      a.control.computeColliderMovement(a.collider,delta,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,firm===false||firm===undefined?undefined:c=>c.handle!==firm)
      const d=a.control.computedMovement()
      if(a.control.computedGrounded())a.vy=0
      const speed=Math.hypot(d.x,d.z)/dt
      a.blocked=move&&speed<.35?a.blocked+dt:0
      a.body.setNextKinematicTranslation({x:p.x+d.x,y:p.y+d.y,z:p.z+d.z})
      const action=a.wave>0?'Wave':mood?.push&&a.actions.Back?speed>.25?'Back':'Idle':speed>1.8?'Run':speed>.35?'Walk':'Idle'
      if(action!==a.action){
        // Setting off again before he has quite stopped: ease out of the pose on screen.
        if(a.manner&&(action==='Walk'||a.actions[action].getEffectiveWeight()>.01&&a.actions[action].isRunning()))a.blend.start(.35)
        const fade=a.cfg.calm&&!mood?.32:.21
        a.actions[a.action].fadeOut(fade)
        const next=a.actions[action].reset().fadeIn(fade);a.pose.start(()=>next.play())
        a.action=action
      }
      if(action==='Run')a.actions.Run.timeScale=speed/(a.actions.Run.getClip().pace||a.cfg.runSpeed)
      if(action==='Back')a.actions.Back.timeScale=speed/(a.actions.Back.getClip().pace||.9)
      if(action==='Walk')a.actions.Walk.timeScale=speed/(a.actions.Walk.getClip().pace||1.22)
    }
  }
  return {update,tick,residents,craft,wears:figure=>residents.some(a=>a.shared&&a.figure===figure),officer,dismiss,adopt,mind,brawl}
}
