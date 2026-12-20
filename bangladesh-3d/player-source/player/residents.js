import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {deltaAngle, idleProfile, makeLook, updateLook} from './npc-idle.mjs';

const civilians = [
  ['01-Rahim',-24.4,96.7,.10], ['02-Karim',-14.8,97.1,-.31],
  ['03-Babul',-4.4,97,.28], ['04-Harun',6.7,96.7,.03],
  ['05-Nahid',16.1,97,.40], ['06-Kabir',27.5,97,-.24],
  ['07-Selim',-119,46.6,1.25], ['08-Anis',104.6,-221,.13],
  ['09-Jalal',367.6,80.9,.17], ['10-Rafiq',-349.8,-44.5,2.88],
  ['11-Kamal',-53.7,-329.9,.37], ['12-Jasim',-31.8,96.4,-.54],
];
const police = [
  // Precinct driveway, outside sidewalk, reception apron and precinct fence.
  [100,92,0], [104,103,Math.PI], [99.3,86.6,.30],
  [111.3,96,-1.50], [94.0,96,1.64],
  [52.5,96.2,0], [-39.8,96.0,.10], [126.8,103.8,2.8],
  [-92,93,.55], [219.8,104,2.9], [367.5,91.3,.10],
];
const UP = new T.Vector3(0,1,0), radius = 55;
const TMP = new T.Vector3(), DIR = new T.Vector3(), STEP = new T.Vector3();
const Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), Q3 = new T.Quaternion();
const assetURL = (name)=>new URL(`npc/${name}`,document.baseURI).href;

function boneNamed(model,names) {
  let match;
  model.traverse(o=>{
    if(o.isBone && !match && names.includes(o.name.toLowerCase().replace(/[^a-z]/g,'')))match=o;
  });
  return match;
}

export function createResidents({scene, s, ph}) {
  const loader = new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder);
  const definitions = [
    ...civilians.map(([name,x,z,yaw],i)=>({id:`resident-${i+1}`,file:`${name}-NPC.glb`,x,z,yaw,slot:i,police:false})),
    ...police.map(([x,z,yaw],i)=>({id:`officer-${i+1}`,file:'Legends-of-Bengal-Police-Rigged.glb',x,z,yaw,slot:i,police:true})),
  ];
  const people = definitions.map(d=>{
    const object = new T.Group();
    object.name = d.id;
    object.position.set(d.x,2.15,d.z);
    object.rotation.y=d.yaw;
    object.visible=false;
    scene.add(object);
    return { ...d, object, profile:idleProfile(d.id,d.slot,d.police), look:makeLook(),
      eye:new T.Vector3(), headParentInverse:new T.Quaternion(), gaze:new T.Quaternion(), right:new T.Vector3(),
      route:null, goal:null, attention:null, animation:null, walkWeight:0, state:'unloaded', speed:0 };
  });
  const byId = new Map(people.map(p=>[p.id,p]));
  const assets = new Map();
  let requests=0, time=0, disposed=false;

  function getAsset(file) {
    if(!assets.has(file))assets.set(file,loader.loadAsync(assetURL(file)));
    return assets.get(file);
  }

  function activate(p) {
    p.state='loading';requests++;
    getAsset(p.file).then(gltf=>{
      if(disposed)return;
      const model=clone(gltf.scene);
      model.updateMatrixWorld(true);
      const bounds=new T.Box3().setFromObject(model,true), height=bounds.max.y-bounds.min.y;
      if(!Number.isFinite(height)||height<.1) throw new Error('Invalid NPC height');
      const scale=(p.police?1.76:1.70+.03*(p.slot%4))/height;
      model.scale.multiplyScalar(scale);
      model.position.y-=bounds.min.y*scale;
      model.traverse(o=>{
        if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}
        if(!p.police||!o.morphTargetInfluences)return;
        const names=Object.keys(o.morphTargetDictionary||{});
        const face=names.find(n=>n.toLowerCase().includes(`face_${String(p.slot).padStart(2,'0')}`)) ?? names[p.slot-1];
        o.morphTargetInfluences.fill(0);
        if(p.slot>0&&face!==undefined)o.morphTargetInfluences[o.morphTargetDictionary[face]]=1;
      });
      p.root=model;p.object.add(model);
      p.head=boneNamed(model,['head','mixamorighead','defhead','headbone','ccbasehead']);
      p.neck=boneNamed(model,['neck','neckone','mixamorigneck','defneck','ccbaseneck']);
      p.hips=boneNamed(model,['pelvis','hips','mixamorighips','defpelvis','hip']);
      p.headRest=p.head?.quaternion.clone();p.neckRest=p.neck?.quaternion.clone();
      p.hipsRest=p.hips?.quaternion.clone();
      p.mixer=new T.AnimationMixer(model);
      const clipMatch=(names)=>names.map(n=>gltf.animations.find(a=>a.name.toLowerCase()===n)).find(Boolean);
      const stand = p.police ? clipMatch(p.slot%3===0?['watchful','idle']:['idle','watchful']) : clipMatch(['idle','standing','stand','idle_a']);
      const walk=clipMatch(['walk','walking','walk_forward']);
      if(stand){
        p.idle=p.mixer.clipAction(stand);
        p.idle.play();
        p.idle.time=p.profile.phase%stand.duration;
        p.idle.timeScale=p.profile.speed;
      }
      if(walk){p.walk=p.mixer.clipAction(walk);p.walk.play();p.walk.setEffectiveWeight(0);}
      p.mixer.update(0);
      p.animation=stand?.name||'rest';
      p.state='ready';
    }).catch(err=>{p.state='unavailable';console.warn(`NPC ${p.id}: ${err.message}`);}).finally(()=>{requests--;});
  }

  function solid(origin, dir, distance) {
    const hit=ph.cast(origin,dir,distance);
    return !!hit && hit.timeOfImpact<distance-.025;
  }

  function visible(eye,target){
    DIR.subVectors(target,eye);
    const len=DIR.length();
    return len<.16||!solid(eye,DIR.divideScalar(len),len);
  }

  function clearStep(p,yaw,len){
    const x=Math.sin(yaw),z=Math.cos(yaw),base=p.object.position;
    DIR.set(x,0,z);
    for(const side of [-.19,0,.19]){
      TMP.set(base.x+side*z,base.y+.76,base.z-side*x);
      if(solid(TMP,DIR,len+.15))return false;
    }
    return true;
  }

  function roadRoute(p, goal){
    const here=p.object.position;
    // For precinct travel the main path connects through the centre of the real gate.
    const inside=(v)=>v.x>94.5&&v.x<109.5&&v.z>79&&v.z<96;
    const through=inside(here)!==inside(goal);
    if(!through)return [goal];
    const inGate={x:102,y:2.1,z:94.7},outGate={x:102,y:2.1,z:97.5};
    return inside(here)?[inGate,outGate,goal]:[outGate,inGate,goal];
  }

  function motion(p,dt,distance){
    p.speed=0;
    const object=p.object,pos=object.position;
    const touch=ph.floor(pos,.55,1.25);
    if(touch&&Math.abs(pos.y-touch.y)<.44)pos.y+= (touch.y-pos.y)*(1-Math.exp(-22*dt));
    if(!p.route?.length||distance>125)return;
    const next=p.route[0], dx=next.x-pos.x,dz=next.z-pos.z,len=Math.hypot(dx,dz);
    if(len<.32){p.route.shift();return;}
    const intended=Math.atan2(dx,dz);
    const biases=[0,.40,-.40,.76,-.76,1.12,-1.12], step=Math.min(len,dt*.78);
    const chosen=biases.find(a=>clearStep(p,intended+a,Math.min(.76,len)));
    if(chosen===undefined)return;
    const angle=intended+chosen;
    STEP.set(pos.x+Math.sin(angle)*step,pos.y,pos.z+Math.cos(angle)*step);
    const floor=ph.floor(STEP,.48,1.0);
    if(!floor||Math.abs(floor.y-pos.y)>.28)return;
    pos.x=STEP.x;pos.z=STEP.z;
    object.rotation.y+=deltaAngle(angle,object.rotation.y)*(1-Math.exp(-dt*8));
    p.speed=step/dt;
  }

  function paint(p,dt,distance,dtAnimate){
    const object=p.object,height=p.police?1.61:1.56;
    const walking=p.speed>.12;
    p.eye.copy(object.position).y+=height;
    let candidate=null;
    if(p.attention&&!walking){
      const target=p.attention;
      candidate={key:'event',position:target,visible:visible(p.eye,target),explicit:true,range:14};
    } else if(!walking&&distance<4.6&&!p.police&&!s.riding&&!s.boating){
      const target = new T.Vector3(s.p.x,s.p.y+(s.seat?.96:1.58),s.p.z);
      candidate={key:'passerby',position:target,visible:visible(p.eye,target),range:4.6};
    }
    updateLook(p.look,p.profile,dt,object.rotation.y,p.eye,candidate);
    if(!dtAnimate)return;
    p.walkWeight += ((walking?1:0)-p.walkWeight)*(1-Math.exp(-dtAnimate*12));
    if(p.walk){
      p.walk.setEffectiveWeight(p.walkWeight);
      p.walk.timeScale=walking?Math.max(.55,p.speed/(p.police?.43:1.4)):.70;
    }
    if(p.idle)p.idle.setEffectiveWeight(1-(p.walk?p.walkWeight:0));
    // Reset overlay each visual sample; mixer then restores any authored head/hips movement.
    if(p.head)p.head.quaternion.copy(p.headRest);
    if(p.neck)p.neck.quaternion.copy(p.neckRest);
    if(p.hips)p.hips.quaternion.copy(p.hipsRest);
    p.mixer.update(dtAnimate);
    if(!walking && p.head)p.head.quaternion.copy(p.headRest);
    if(!walking && p.neck)p.neck.quaternion.copy(p.neckRest);
    if(p.hips&&!walking){
      DIR.set(0,0,1);
      const phase=(time+p.profile.phase)*2*Math.PI/p.profile.period;
      Q3.setFromAxisAngle(DIR,p.profile.tilt+p.profile.sway*Math.sin(phase));
      p.hips.quaternion.premultiply(Q3);
    }
    if(p.head){
      object.updateMatrixWorld(true);
      p.head.parent.getWorldQuaternion(p.headParentInverse).invert();
      p.right.set(Math.cos(object.rotation.y),0,-Math.sin(object.rotation.y));
      Q1.setFromAxisAngle(UP,p.look.yaw);
      Q2.setFromAxisAngle(p.right,p.look.pitch);
      p.gaze.copy(p.headParentInverse).multiply(Q1).multiply(Q2).multiply(Q3.copy(p.headParentInverse).invert());
      p.head.quaternion.premultiply(p.gaze);
    }
    p.animation=walking&&p.walk?p.walk.getClip().name:p.idle?.getClip().name??'rest';
  }

  function update(dt) {
    if(disposed||!(dt>0)||!Number.isFinite(dt))return;
    dt=Math.min(.15,dt);time+=dt;
    const nearest=people.map(p=>[p,Math.hypot(p.object.position.x-s.p.x,p.object.position.z-s.p.z)])
      .sort((a,b)=>a[1]-b[1]);
    let visibleCount=0;
    for(const [p,d] of nearest){
      if(p.police) motion(p,dt,d);
      if(p.state==='unloaded'&&d<radius+12&&requests<2)activate(p);
      p.object.visible=p.state==='ready'&&d<radius&&visibleCount<10;
      if(!p.object.visible){p.frame=0;continue;}
      visibleCount++;
      p.frame=(p.frame||0)+dt;
      const render=p.frame>=(d>26?1/20:1/45);
      paint(p,dt,d,render?p.frame:0);
      if(render)p.frame=0;
    }
  }

  const snapshot=(p)=>({id:p.id,x:p.object.position.x,y:p.object.position.y,z:p.object.position.z,
    yaw:p.object.rotation.y,position:{x:p.object.position.x,y:p.object.position.y,z:p.object.position.z},
    speed:p.speed,state:p.state,visual:p.object.visible,animation:p.animation,
    profile:p.profile.name,gaze:{yaw:p.look.yaw,pitch:p.look.pitch},morph:p.police?p.slot:null,
    home:{x:p.x,y:2.15,z:p.z},
  });
  return {
    update,
    officers:()=>people.filter(p=>p.police).map(snapshot),
    residents:()=>people.filter(p=>!p.police).map(snapshot),
    setOfficerGoal(id,goal){
      const p=byId.get(id);
      if(!p?.police)return false;
      if(!goal){p.goal=null;p.route=null;return true;}
      if(!Number.isFinite(goal.x)||!Number.isFinite(goal.z))return false;
      if(p.goal&&Math.hypot(p.goal.x-goal.x,p.goal.z-goal.z)<.65)return true;
      p.goal={x:goal.x,y:goal.y??p.object.position.y,z:goal.z};
      p.route=roadRoute(p,p.goal);
      return true;
    },
    setOfficerAttention(id,target){
      const p=byId.get(id);
      if(!p?.police)return false;
      p.attention=target&&[target.x,target.y,target.z].every(Number.isFinite)?new T.Vector3(target.x,target.y,target.z):null;
      return true;
    },
    dispose(){disposed=true;for(const p of people){p.mixer?.stopAllAction();p.object.removeFromParent();}},
  };
}
