import {Vector3 as V,Line3} from 'three'
import {solve} from './pose'
import {impact} from './impact'
import {profile as player} from './profile'
import {brawlClip,brawlPose,strikeSamples,impactSpeed} from './brawlMotion.js'
import {makeCapturedPose,capturedRight} from './capturedBrawl.js'
const Y=new V(0,1,0)
export function combat(s,c,ph,people,man){
 const useCapture=new URLSearchParams(location.search).has('mocapStrike')
 const B=man.bones
 const bones={Hips:B.Pelvis,Spine:B.Spine,Spine1:B.Chest,Spine2:B.UpperChest,Neck:B.Neck||B.Head.parent,Head:B.Head}
 for(const side of ['Left','Right'])for(const [key,name] of Object.entries({Arm:'Arm',ForeArm:'Forearm',Hand:'Hand',UpLeg:'Thigh',Leg:'Shin',Foot:'Foot',ToeBase:'Toe'}))
  bones[side+key]=B[name+side[0]]
 const actor={player:s,bones,model:man.root,h:player.height,cfg:player}
 let next=0,side=1,swing,blocking=false
 function allowed(){return s.ground&&!s.down&&!s.custody&&!s.riding&&!s.boating&&!s.pushing&&!s.action&&!s.carry&&!s.swim&&!s.seat&&!s.jumpStage&&!s.short}
 function start(push=false){
  const captured=useCapture&&!push
  const clip=captured?capturedRight:brawlClip(push)
  if(!allowed()||blocking||s.t<next||s.stamina<clip.stamina)return
  side=-side;s.stamina-=clip.stamina;next=s.t+clip.cooldown
  swing={at:s.t,push,clip,last:0,side,captured,heading:s.angle};s.striking=true
 }
 function fall(dir){
  if(!allowed()||!ph.capsule||s.t<(actor.until||0))return
  actor.collider=ph.capsule;actor.body=actor.collider.parent()
  impact(actor,ph.world,dir)
  s.down=!!actor.fall
 }
 function tick(dt){
  if(actor.fall){
   actor.fall.tick(dt)
   if(!actor.fall){s.down=false;actor.until=s.t+2}
  }
 }
 function contact(from,to,forward){
  const segment=new Line3(from,to)
  let best,first=Infinity,zone
  for(const a of people.residents){
   if(!a.model||a.fall)continue
   const delta=a.model.position.clone().sub(s.p),d=delta.length()
   if(d>1.26||delta.dot(forward)<d*.55)continue
   for(const [height,radius] of [[.72,.305],[.82,.29],[.93,.21]]){
    const center=a.model.position.clone().addScaledVector(Y,a.h*height)
    const t=segment.closestPointToPointParameter(center,true)
    const distance=segment.at(t,new V()).distanceTo(center)
    if(distance>radius||t+distance*.05>=first)continue
    const eye=s.p.clone().addScaledVector(Y,1.35),ray=center.sub(eye)
    const hit=ph.cast(eye,ray.clone().normalize(),ray.length())
    if(hit&&hit.collider.handle!==a.collider.handle)continue
    best=a;first=t+distance*.05;zone=height
   }
  }
  if(!best)return
  swing.hit=true
  const dir=best.model.position.clone().sub(s.p).setY(0).normalize()
  const rear=dir.dot(new V(0,0,1).applyQuaternion(best.model.quaternion))>0
  const force=impactSpeed(swing.clip,s.speed,player.mass,best.cfg.mass,rear)
  const repeated=!swing.push&&best.hurt>s.t
  const heavy=force>3||repeated
  if(heavy&&!swing.captured)impact(best,ph.world,dir.clone().multiplyScalar(force).setY(.26),zone)
  if(!best.fall){
   // The captured comparison stays under the walking controller on contact.
   // No upward impulse or dynamic handoff on an ordinary standing hit.
   const recoil=swing.captured?Math.min(1.35,force*.36):force
   best.vx+=dir.x*recoil;best.vz+=dir.z*recoil
   best.pause=swing.captured?.43:.28
   best.recoilUntil=s.t+(swing.captured?.59:.46);best.wave=0
   if(swing.captured)best.groundReaction={start:s.t,end:best.recoilUntil,x:dir.x,z:dir.z}
  }
  c.tell(best.fall?'আঘাত লেগেছে':'ধাক্কা লেগেছে')
  best.hurt=s.t+4
  c.police.report(best.police?'officer':'assault',best)
 }
 function pose(){
  if(!allowed()){swing=null;blocking=false;s.striking=false}
  if(actor.fall){actor.fall.pose();return}
  if(!swing&&!blocking&&!s.custody)return
  if(['ride','board','exit'].includes(s.custody)){
   const van=c.police.van
   const forward=van.at(0,0,1).sub(van.at(0,0,0))
   s.angle=Math.atan2(forward.x,forward.z)
   man.root.rotation.y=s.angle
   const hips=B.Pelvis.getWorldPosition(new V())
   man.root.position.y+=s.p.y+.56-hips.y
   for(const k of ['L','R']){
    const pole=new V(0,.8,1).applyAxisAngle(Y,s.angle)
    solve(B['Thigh'+k],B['Shin'+k],B['Foot'+k],s.p.clone().add(new V(k==='L'?.15:-.15,.15,.42).applyAxisAngle(Y,s.angle)),pole)
   }
  }
  const forward=new V(Math.sin(s.angle),0,Math.cos(s.angle))
  if(!swing){
   for(const sign of [-1,1]){
    const k=sign>0?'L':'R'
    const target=new V(sign*(s.custody?.09:.18),s.custody?1:1.46,s.custody?-.24:.28).applyAxisAngle(Y,s.angle).add(s.p)
    solve(B['Arm'+k],B['Forearm'+k],B['Hand'+k],target,new V(sign,-1,-.3).applyAxisAngle(Y,s.angle))
   }
   return
  }
  const {clip,at,side,push}=swing
  const t=Math.max(0,(s.t-at)/clip.duration)
  if(swing.captured){
   const {heading}=swing,k=side>0?'L':'R'
   const captured=makeCapturedPose(man,s,heading,side)
   const aim=new V(Math.sin(heading),0,Math.cos(heading))
   let previous
   if(!swing.hit)for(const phase of strikeSamples(clip,swing.last,t)){
    const point=captured.apply(phase)[k]
    if(previous)contact(previous,point,aim)
    previous=point
    if(swing.hit)break
   }
   if(t>=1){captured.restore();swing=null;s.striking=false}
   else{captured.apply(t);swing.last=t}
   return
  }
  const stable=[B.Spine,B.Chest,B.ArmL,B.ForearmL,B.ArmR,B.ForearmR].map(b=>[b,b.quaternion.clone()])
  function sample(phase,previous,detect){
   for(const [b,q] of stable)b.quaternion.copy(q)
   const {pull,reach,twist}=brawlPose(clip,phase)
   B.Spine.rotateY(push?0:side*twist*.38)
   B.Chest.rotateY(push?0:side*twist*.62)
   B.Chest.rotateX(reach*.12-pull*.06)
   const hits={}
   for(const sign of [-1,1]){
    const k=sign>0?'L':'R',active=push||sign===side
    const x=sign*(active?(push?.18:.16)+.085*pull-.035*reach:.20)
    const y=active?1.43+.036*reach-.069*pull:1.46
    const z=active?.29-.25*pull+(push?.41:.54)*reach:.23
    const target=new V(x,y,z).applyAxisAngle(Y,s.angle).add(s.p)
    const hand=B['Hand'+k]
    solve(B['Arm'+k],B['Forearm'+k],hand,target,new V(sign,-1,-.3).applyAxisAngle(Y,s.angle))
    if(active&&detect&&!swing.hit){
     const fist=hand.getWorldPosition(new V()).addScaledVector(forward,.07)
     if(previous?.[k])contact(previous[k],fist,forward)
     hits[k]=fist
    }
   }
   return hits
  }
  if(!swing.hit){
   let previous
   for(const phase of strikeSamples(clip,swing.last,t)){
    previous=sample(phase,previous,true)
    if(swing.hit)break
   }
  }
  if(t>=1){
   for(const [b,q] of stable)b.quaternion.copy(q)
   swing=null;s.striking=false
  }else{
   sample(t,null,false);swing.last=t
  }
 }
 const bar=document.createElement('div')
 bar.style.cssText='position:fixed;bottom:4%;left:50%;transform:translateX(-50%);z-index:15;text-align:center;color:#ffd584;text-shadow:0 1px 4px black;white-space:nowrap;touch-action:none'
 bar.innerHTML='<div></div>'
 document.body.append(bar)
 function button(text,fn){
  const b=document.createElement('button');bar.append(b);b.textContent=text
  b.style.cssText='border-radius:22px;background:#112329df;color:white;border:1px solid #eac578;padding:9px 13px;font:bold 16px sans-serif;margin:2px;touch-action:none'
  b.onpointerdown=e=>{e.stopPropagation();b.setPointerCapture(e.pointerId);fn()}
  return b
 }
 const punch=button('ঘুষি',()=>start()),shove=button('ধাক্কা',()=>start(true))
 const guard=button('ব্লক',()=>blocking=allowed()&&!swing),give=button('আত্মসমর্পণ',()=>c.police.give())
 guard.onlostpointercapture=()=>blocking=false
 window.addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='KeyH')start(e.shiftKey)
  if(e.code==='KeyG')blocking=allowed()&&!swing
 })
 window.addEventListener('keyup',e=>{if(e.code==='KeyG')blocking=false})
 window.addEventListener('blur',()=>blocking=false)
 return {tick,fall,start,pose(){
  pose()
  guard.hidden=shove.hidden=punch.hidden=!allowed()
  give.hidden=!s.police.level||!allowed()
  bar.firstChild.textContent=c.police.status()
 },get blocking(){return blocking},get moveScale(){return swing?(swing.captured?0:swing.push?.6:.67):blocking?.62:1}}
}
