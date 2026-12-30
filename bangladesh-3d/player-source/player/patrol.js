// A police car with somebody at the wheel who knows the roads: along the way it
// is given, slower in the bends and for whoever is in front, and it can turn
// round where it stands. It is moved, not pushed; the player's own driving is
// the business of running.js.
import * as T from 'three'
import {showing} from './between.js'
import {polyline,sample,byRoad,smooth} from './school/plan.js'
const V=T.Vector3,Q=T.Quaternion,{sin,cos,hypot,atan2,abs,min,max,PI,sqrt,tan}=Math,clamp=T.MathUtils.clamp
const diff=(a,b)=>atan2(sin(a-b),cos(a-b)),LOCK=.62
export const YARD={x:102,z:87,gate:96}
// `front` and `rear`: where its axles are.
export function patrol(a,ph,{ground,ahead,front:A=1.34,rear:B=-1.75}){
 const BASE=A-B
 const {world,R}=ph,body=a.car.body,at={x:0,y:0,z:0,yaw:0,pitch:0},q=new Q(),e=new T.Euler(0,0,0,'YXZ')
 let on=false,line=null,s=0,v=0,steer=0,turns=null,limit=13,wait=0,off=0,then=null,bed=[],spin=0,retreat=null
 const level=(x,z)=>abs(x-YARD.x)<7.6&&z>82&&z<YARD.gate+.1?2.056:ground(x,z)
 function take(){
  if(on)return;on=true;a.ai=api
  const p=body.translation(),f=new V(0,0,1).applyQuaternion(q.copy(body.rotation()));at.x=p.x;at.z=p.z;at.y=p.y;at.yaw=atan2(f.x,f.z)
  body.setEnabled(true);body.setBodyType(R.RigidBodyType.KinematicPositionBased,true);v=0;steer=0
 }
 function free(){
  if(!on)return;on=false;a.ai=null;ramp(false);line=turns=retreat=null
  body.setBodyType(R.RigidBodyType.Dynamic,true);body.setLinvel({x:0,y:0,z:0},true);body.setAngvel({x:0,y:0,z:0},true)
 }
 function put(x,z,yaw){at.x=x;at.z=z;at.yaw=yaw;at.y=level(x,z);line=turns=retreat=null;v=0;steer=0;move(1/60);body.setTranslation(at,true);body.setRotation(q,true)}
 function move(dt){
  const fx=sin(at.yaw),fz=cos(at.yaw),front=level(at.x+fx*A,at.z+fz*A),back=level(at.x+fx*B,at.z+fz*B),k=min(1,dt*9)
  at.y+=(back+(front-back)*(-B/BASE)-at.y)*k;at.pitch+=(atan2(back-front,BASE)-at.pitch)*k
  q.setFromEuler(e.set(at.pitch,at.yaw,0));body.setNextKinematicTranslation({x:at.x,y:at.y,z:at.z});body.setNextKinematicRotation(q)
 }
 // `points` as [x, z]; ends standing at the last of them.
 function follow(points,{speed=13,done=null,straight=false}={}){
  line=polyline(straight?points:smooth(points));s=0;limit=speed;then=done;wait=0
  // Where on it the car is by now.
  let best=1e9;for(let d=0;d<min(25,line.length);d+=.5){const o=sample(line,d,{}),l=hypot(o.x-at.x,o.z-at.z);if(l<best){best=l;s=d}}
  const o=sample(line,min(line.length,s+4),{});if(abs(diff(atan2(o.x-at.x,o.z-at.z),at.yaw))>1.75)about(atan2(o.x-at.x,o.z-at.z))
 }
 // Straight back, away from what is before it, as far as there is room.
 function back(far,speed=4){line=turns=null;then=null;retreat={left:far,speed,t:0}}
 // Forwards, back and forwards again, to face the other way.
 function about(yaw){turns={yaw,k:1,n:0,left:.95};v=0}
 function drive(o,want,dt){
  const acc=want>v?5.4:11;v+=clamp(want-v,-acc*dt,acc*dt)
  steer+=clamp(clamp(o,-LOCK,LOCK)-steer,-2.8*dt,2.8*dt)
  at.yaw+=v*tan(steer)/BASE*dt
  // It runs on its rear axle.
  const rx=at.x-sin(at.yaw)*0,rz=at.z-cos(at.yaw)*0;at.x=rx+sin(at.yaw)*v*dt;at.z=rz+cos(at.yaw)*v*dt;spin=v*dt
  for(const w of a.car.axles){const r=w.r||.35;w.spin+=spin/r;w.y=r}
 }
 function tick(dt){
  if(!on)return
  if(retreat){
   const shut=ahead(at,abs(v),0,-1,2.2+abs(v)*.5);retreat.t+=dt
   const o={x:at.x+sin(at.yaw)*(B-1.4),z:at.z+cos(at.yaw)*(B-1.4)},sunk=abs(level(o.x,o.z)-at.y)>.45||ph.danger?.over?.(o.x,at.y,o.z,.9)
   if(shut||sunk||retreat.left<=0||retreat.t>6){drive(0,0,dt);if(abs(v)<.15){v=0;retreat=null}}
   else{const u=v;drive(.12*retreat.speed/4,max(-retreat.speed,u-3.6*dt),dt);retreat.left-=abs(v)*dt}
  }else if(turns){
   const d=diff(turns.yaw,at.yaw)
   if(abs(d)<.5||turns.n>7){turns=null}
   else{
    turns.side??=d>0?1:-1;turns.left-=abs(v*tan(steer)/BASE)*dt
    // Not over anybody who is still in the way of its nose or its tail.
    const shut=ahead(at,v,0,turns.k,4.2)&&(turns.wait=(turns.wait||0)+dt)<7
    if(shut)drive(steer,0,dt);else drive(turns.side*turns.k*LOCK,abs(steer-turns.side*turns.k*LOCK)>.25&&abs(v)>.4?0:3.6*turns.k,dt)
    if(turns.left<0){turns.k*=-1;turns.n++;turns.left=1.0}
   }
  }else if(line){
   const look=2.6+v*.42;let gap=1e9,near=s
   for(let d=max(0,s-1);d<min(line.length,s+3+v*.2);d+=.25){const o=sample(line,d,{}),l=hypot(o.x-at.x,o.z-at.z);if(l<gap){gap=l;near=d}}
   s=max(s,near);const left=line.length-s,o=sample(line,min(line.length,s+look),{}),far=sample(line,min(line.length,s+look+v*1.1),{}),here=sample(line,s,{})
   // Round whoever is slower, on the right of him, if there is nobody there.
   const block=ahead(at,v,0),room=block&&!block.stop&&block.d<14?!ahead(at,v,1.9):false
   off+=clamp((room?1.9:block?off:0)-off,-1.6*dt,1.6*dt)
   const h=o.yaw??atan2(o.x-here.x,o.z-here.z),tx=o.x-cos(h)*off,tz=o.z+sin(h)*off
   const ang=diff(atan2(tx-at.x,tz-at.z),at.yaw),bend=abs(diff(atan2(far.x-o.x,far.z-o.z),at.yaw))
   let want=min(limit,sqrt(2*5.2*max(0,left-.1))+.25,bend>.12?max(3.4,limit*(1-bend*.8)):limit)
   if(block){
    wait+=dt;const gapTo=block.d-(block.stop?2.1:1.2)
    if(!room||block.stop)want=min(want,gapTo<=.2?0:sqrt(2*4*gapTo));else want=min(want,6.5,sqrt(2*4*max(0,gapTo))+max(0,off-1)*3)
    // Those who do not get out of the way are passed at a crawl.
    if(!block.stop&&(gapTo>.2?wait>3:wait>9))want=max(want,gapTo>.2?1.7:.8)
   }else wait=max(0,wait-dt*2)
   api.blocked=wait
   drive(atan2(2*BASE*sin(ang),max(1.5,hypot(tx-at.x,tz-at.z))),want,dt)
   if(left<.35||left<1.2&&v<.3&&!block){line=null;v=0;const f=then;then=null;f?.()}
  }else drive(steer*.9,0,dt)
  move(dt)
 }
 // For getting in and out at the back: its floor, the benches and the two steps
 // as things to stand on, instead of the shape the driving uses.
 function ramp(open){
  for(const c of bed)world.removeCollider(c,true);bed=[]
  for(let i=0;i<body.numColliders();i++)body.collider(i).setEnabled(!open)
  if(!open)return
  const add=(w,h,d,x,y,z)=>bed.push(world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(...local(x,y,z).toArray()).setRotation(q)))
  add(1.60,.07,1.52,0,.70,-2.19);add(1.72,1.3,.06,0,1.35,-1.44);add(1.8,1.1,3.95,0,.95,.55)
  for(const k of [1,-1]){add(.31,.37,1.38,k*.555,.92,-2.18);add(.06,.7,1.5,k*.87,1.05,-2.2);add(.15,.6,.1,k*.83,.92,-2.96)}
  // The two steps are walked up as one slope, a little below their edges.
  const rise=.735,run=1.26,k=atan2(rise,run),l=hypot(rise,run)/2,mid=local(0,rise/2-.04*cos(k),-2.94-run/2+.04*sin(k))
  bed.push(world.createCollider(R.ColliderDesc.cuboid(.42,.04,l).setTranslation(mid.x,mid.y,mid.z).setRotation(q.clone().multiply(new Q().setFromAxisAngle(new V(1,0,0),-k)))))
 }
 const glass=new Q(),now=()=>showing()&&on?glass.copy(body.rotation()):q
 const local=(x,y,z)=>new V(x,y,z).applyQuaternion(now()).add(showing()&&on?body.translation():at)
 const api={at,take,free,put,follow,back,about,tick,ramp,local,level,blocked:0,get q(){return now()},get on(){return on},get speed(){return v},get steer(){return steer},get busy(){return !!(line||turns||retreat)},get left(){return line?line.length-s:0},get turning(){return !!turns},stop(){line=turns=retreat=null;then=null},byRoad}
 return api
}
