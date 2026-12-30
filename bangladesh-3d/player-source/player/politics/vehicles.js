// Vehicles of the campaign: the same three-wheelers and motorcycles as others in
// the village drive, with horns on the roof or a flag behind; each has a driver
// of flesh and blood and goes by the roads round whoever is in its way.
import {patrol} from '../patrol.js'
import {byRoad,polyline,sample} from '../school/plan.js'
import {make} from '../../transport/motor/drive.js'
import * as T from 'three'
const V=T.Vector3,Q=T.Quaternion,{sin,cos,hypot,atan2,PI,min,abs}=Math
export function vehicles({G,S,out}){
 const {ph,s,fares,ground}=G,list=out.traffic,F={list},K=fares.kinds
 K.commuter??={w:.36,f:1.0,b:1.0,seats:[[0,.92,-.42]],drives:[0,.90,.02],speed:8}
 const SEATS={easybike:{driver:[0,.76,.3],back:[.27,.78,-.9],back2:[-.27,.78,-.9]},cng:{driver:[0,.76,.16],back:[.27,.78,-.76],back2:[-.27,.78,-.76]},commuter:{driver:[0,.86,-.06],back:[0,.90,-.48]}}
 F.call=async(id,from,to,{speed}={})=>{
  const v=await fares.vehicle(id),b=v.car.body,f={id,v,on:true,yaw:0,riders:{},hit:null};b.setEnabled(true);v.car.running=true
  const {ahead,clash,fits}=fares.sense(f),m=make(id);v.ai||patrol(v,ph,{ground,ahead,clash,fits,front:m.front,rear:m.rear}).take()
  f.put=(x,z,yaw)=>{f.yaw=yaw;v.ai.put(x,z,yaw)};f.at=()=>b.translation();f.local=(x,y,z)=>new V(x,y,z).applyQuaternion(b.rotation()).add(b.translation());f.speed=speed||K[id].speed
  // By the road, one place after the other; past whatever holds it for good when nobody looks.
  f.drive=function*(to,sp=f.speed){const o=f.at(),way=byRoad([o.x,o.z],[to[0],to[1]]);if(!way||way.length<2)return false;let l=fares.leftSide(way).map(p=>[p[0],p[1]]).filter((p,i,a)=>i===a.length-1||hypot(p[0]-o.x,p[1]-o.z)>3);l.unshift([o.x+.4*sin(f.yaw),o.z+.4*cos(f.yaw)]);const line=polyline(l);if(line.length<3)return true;v.ai.follow(l,{speed:sp});let stuck=0,t=0;const most=line.length/sp*2.5+25
   while(v.ai?.busy&&t<most){const dt=yield;t+=dt;stuck=abs(v.ai.speed)<.25?stuck+dt:0;if(stuck>3&&stuck-dt<=3){out.sound(id==='commuter'?'horn-bike':'horn-car',f.at(),.5);S.emit('horn',{who:f.riders.driver?.id,x:f.at().x,z:f.at().z})}if(stuck>9&&hypot(f.at().x-s.p.x,f.at().z-s.p.z)>40){const q=f.at();let u=0,b=1e9;for(let e=0;e<line.length;e+=1){const p=sample(line,e,{}),h=hypot(p.x-q.x,p.z-q.z);if(h<b){b=h;u=e}}u=min(line.length,u+8);const p=sample(line,u,{}),n=sample(line,min(line.length,u+2),{});f.put(p.x,p.z,atan2(n.x-p.x,n.z-p.z)||f.yaw);v.ai.follow(l.filter((_,i)=>line.s[i]>u+1).concat([l.at(-1)]),{speed:sp});stuck=0}if(stuck>25)break}
   return true}
  f.sit=(m,k)=>{const p=SEATS[id][k];f.riders[k]=m;m.inCar=k;m.fsm.to('riding');m.seat={get x(){return f.local(...p).x},get y(){return f.local(...p).y},get z(){return f.local(...p).z},get yaw(){return f.yaw},get q(){return q.copy(b.rotation())},back:id==='commuter'?-.12:.05,feet:id==='commuter'?[-.42,k==='driver'?.12:.10]:[-.42,.34],time:.6}
   if(k==='driver')Object.defineProperty(m.seat,'hands',{get:()=>({Left:f.local(id==='commuter'?.30:.26,id==='commuter'?1.03:1.05,p[2]+.52),Right:f.local(id==='commuter'?-.30:-.26,id==='commuter'?1.03:1.05,p[2]+.52)})})
   m.clip=k==='driver'?'steer':null}
  f.off=k=>{const m=f.riders[k];if(!m)return;const p=f.local(1.1,0,k==='driver'?.2:-.7);delete f.riders[k];m.seat=null;m.inCar=null;m.clip=null;m.x=p.x;m.z=p.z;m.y=ground(p.x,p.z);m.fsm.to('idle')}
  f.end=()=>{for(const k in f.riders)f.off(k);f.on=false;const i=list.indexOf(f);if(i>=0)list.splice(i,1);v.ai?.free();v.car.running=false;v.model.visible=false;b.setTranslation({x:0,y:-120-5*Math.random(),z:0},false);b.setEnabled(false);f.gear&&f.gear.removeFromParent()}
  // Horns and cloth on it.
  f.dress=g=>{f.gear=g;v.model.add(g)}
  const line=byRoad(from,to),a=line?.[0]||from,n=line?.[1]||to;v.model.visible=true;f.put(a[0],a[1],atan2(n[0]-a[0],n[1]-a[1]));list.push(f);return f
 }
 const q=new Q()
 F.tick=dt=>{for(const f of [...list]){if(!f.v.ai)continue;f.v.ai.tick(dt);for(const [k,m] of Object.entries(f.riders)){if(m.inCar===k&&!m.seat)f.sit(m,k);if(!m.seat)continue;m.x=m.seat.x;m.z=m.seat.z}const r=f.v.car.body.rotation();f.yaw=atan2(2*(r.x*r.z+r.w*r.y),1-2*(r.x*r.x+r.y*r.y));if(hypot(f.at().x-s.p.x,f.at().z-s.p.z)<160){f.v.model.visible=true;f.v.car.sync(f.v.model);const k=(n,v)=>{const L=f.v.lamps[n];if(L)L.emissiveIntensity=v},dark=out.dark();k('LampHead',dark?3.5:0);k('LampBrake',abs(f.v.ai.speed)<.5?2.4:dark?.6:0)}else f.v.model.visible=false}}
 return F
}
