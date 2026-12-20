import {Vector3 as V,Line3} from 'three'
import {solve} from './pose'
import {impact} from './impact'
const Y=new V(0,1,0)
export function combat(s,c,ph,people,man){
 const B=man.bones
 const bones={Hips:B.Pelvis,Spine:B.Spine,Spine1:B.Chest,Spine2:B.UpperChest,Neck:B.Neck||B.Head.parent,Head:B.Head}
 for(const side of ['Left','Right'])for(const [key,name] of Object.entries({Arm:'Arm',ForeArm:'Forearm',Hand:'Hand',UpLeg:'Thigh',Leg:'Shin',Foot:'Foot',ToeBase:'Toe'}))
  bones[side+key]=B[name+side[0]]
 const actor={player:s,bones,model:man.root,h:1.7,cfg:{mass:68,skinWidth:.015}}
 let next=0,side=1,swing,blocking=false
 function allowed(){return s.ground&&!s.down&&!s.custody&&!s.riding&&!s.boating&&!s.pushing&&!s.action&&!s.carry&&!s.swim&&!s.seat&&!s.jumpStage&&!s.short}
 function start(push=false){
  if(!allowed()||blocking||s.t<next||s.stamina<12)return
  side=-side;s.stamina-=12;next=s.t+.64
  swing={at:s.t,push};s.striking=true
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
  let best,dist=Infinity
  for(const a of people.residents){
   if(!a.model||a.fall)continue
   const delta=a.model.position.clone().sub(s.p),d=delta.length()
   if(d>1.23||d>=dist||delta.dot(forward)<d*.54)continue
   for(const [height,radius] of [[.72,.305],[.82,.29],[.93,.21]]){
    const center=a.model.position.clone().addScaledVector(Y,a.h*height)
    if(segment.closestPointToPoint(center,true,new V()).distanceTo(center)>radius)continue
    const eye=s.p.clone().addScaledVector(Y,1.35),ray=center.sub(eye)
    const hit=ph.cast(eye,ray.clone().normalize(),ray.length())
    if(hit&&hit.collider.handle!==a.collider.handle)continue
    best=a;dist=d;break
   }
  }
  if(!best)return
  swing.hit=true
  const dir=best.model.position.clone().sub(s.p).setY(0).normalize()
  const rear=dir.dot(new V(0,0,1).applyQuaternion(best.model.quaternion))>0
  const force=(swing.push?1.65:3.55)*(rear?1.2:1)*68/best.cfg.mass+s.speed*.33
  if(force>3||best.hurt>s.t)impact(best,ph.world,dir.clone().multiplyScalar(force).setY(.42))
  else {best.vx+=dir.x*force;best.vz+=dir.z*force;best.pause=.45}
  best.hurt=s.t+4
  c.police.report(best.police?'officer':'assault',best)
 }
 function pose(){
  if(!allowed()){swing=null;blocking=false;s.striking=false}
  if(actor.fall){actor.fall.pose();return}
  const t=swing?(s.t-swing.at)/.48:0
  if(t>=1){swing=null;s.striking=false}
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
  for(const sign of [-1,1]){
   if(swing&&!swing.push&&sign!==side)continue
   const k=sign>0?'L':'R',arm=B['Arm'+k],hand=B['Hand'+k]
   const reach=swing?Math.sin(Math.PI*t)**2:0
   const target=new V(sign*(s.custody?.09:.13),s.custody?1:1.44,s.custody?-.24:.23+.56*reach).applyAxisAngle(Y,s.angle).add(s.p)
   solve(arm,B['Forearm'+k],hand,target,new V(sign,-1,-.3).applyAxisAngle(Y,s.angle))
   if(swing){
    const fist=hand.getWorldPosition(new V()).addScaledVector(forward,.09)
    if(!swing.hit&&t>.24&&t<.72)contact(swing[k]||fist,fist,forward)
    swing[k]=fist
   }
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
 const punch=button('ঘুষি',()=>start()),guard=button('ব্লক',()=>blocking=allowed()&&!swing),give=button('আত্মসমর্পণ',()=>c.police.give())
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
  guard.hidden=punch.hidden=!allowed()
  give.hidden=!s.police.level||!allowed()
  bar.firstChild.textContent=c.police.status()
 },get blocking(){return blocking}}
}
