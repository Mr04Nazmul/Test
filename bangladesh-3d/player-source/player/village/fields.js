// The day of those who work the land: with the hoe on the bare half of a plot,
// weeding, cutting and carrying off what is ripe on the other, sowing by hand,
// and on some plots one who ploughs behind a power tiller. They sit down to
// eat at noon, rest now and then, go home at dusk and come back in the morning.
// Pure arithmetic like plan.js: legs that follow each other without a gap.
import {byRoad,polyline,sites as houses,smooth,sample} from '../school/plan.js'
import {T,DAY} from '../school/clock.js'
import {sites,fallow,outer} from '../../land.js'
import {START,BREAK} from './plan.js'
const {sin,cos,PI,hypot,atan2,min,max,floor,abs}=Math
const spot=(b,x,z)=>[b.x+x*cos(b.a)+z*sin(b.a),b.z-x*sin(b.a)+z*cos(b.a)]
const random=k=>()=>{k=k+0x6D2B79F5|0;let t=Math.imul(k^k>>>15,1|k);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
let n=0
export const farms=sites.filter(b=>b.kind==='farm').map((b,i)=>({...b,i,bare:fallow(b),plough:fallow(b)&&n++%2===1}))
// Where the bars of the tiller are before him who walks behind it.
export const AHEAD=1.8,PLOUGH=.62
// Up and down the bare half, each furrow beside another, and round again.
const ROWS=[6,7.9,9.8,11.7,12.6,10.8,8.9,7],TOP=2.6,END=-10.6
const lap=b=>{const p=[];ROWS.forEach((x,i)=>{const d=i%2?[END,TOP]:[TOP,END];p.push(spot(b,x,d[0]),spot(b,x,d[1]))});p.push(spot(b,ROWS[0],TOP));return smooth(p)}
let all=null
const nearest=b=>{all??=[...houses.map(h=>({id:h.id,door:h.door,gate:h.gate})),...outer.sites.filter(h=>h.kind==='home').map(h=>({id:h.id,door:spot(h,0,.7),gate:h.access[0]}))];const g=b.access[1];return all.map(h=>[hypot(h.gate[0]-g[0],h.gate[1]-g[1]),h]).sort((p,q)=>p[0]-q[0]).slice(0,4).map(e=>e[1])}
// Who works on it: what each of them does, in turn.
export const crew=b=>b.plough?['plough','hoe','weed']:b.bare?['hoe','sow','weed']:['weed','haul','haul']
export function hands(b){
 const homes=nearest(b),way=k=>{const h=homes[k%max(1,homes.length)];if(!h)return null;const w=byRoad(b.access[1],h.gate);return w&&w.reduce((s,p,i)=>i?s+hypot(p[0]-w[i-1][0],p[1]-w[i-1][1]):0,0)<600?{h,pts:[...w.map(p=>[p[0],p[1]]),h.gate,h.door]}:null}
 return crew(b).map((job,k)=>{const w=way(k)||way(k+1)||way(k+2);return {job,k,home:w?.h.id,day:day=>workday(b,job,k,w,day)}})
}
export function workday(b,job,k,home,day){
 const r=random((b.i+1)*7919+day*977+k*131),legs=[],at=(x,z,yaw=0)=>[...spot(b,x,z),NaN,b.a+yaw]
 // In metres of the plot, the road at +z: a path runs down the middle of it.
 let t=START,X=0,Z=12,here=at(0,12)
 const gate=[0,17.4],side=k===1?-1:1,rest=[side>0?6.6+k*.45:-5.3,15.4]
 const bare=x=>b.bare&&x>1.5
 const push=g=>{legs.push({dress:'day',...g});t=g.t1}
 const stay=(d,clip,o={})=>{if(d>.05)push({k:'stay',t0:t,t1:t+d,clip,p:here,...o})}
 const move=(pts,to,v,o={})=>{const path=polyline([[here[0],here[1],NaN],...pts.map(p=>[p[0],p[1],NaN]),[to[0],to[1],NaN]]);if(path.length>.08)push({k:'move',t0:t,t1:t+path.length/v+.45,clip:'walk',path,ramp:.35,v,...o});here=to}
 // Over bare ground straight there, else back to the path, along it and in again.
 const go=(x,z,yaw,o={},v=1.15)=>{
  const p=[],out=Z>13.4,to=z>13.4
  if(out!==to){if(out)p.push([0,15.3]);else p.push([.1,min(Z,4)],[0,12.6]);if(to)p.push([0,15.3]);else p.push([0,12.6],[.1,min(z,4)])}
  else if(!out&&!(bare(x)&&bare(X)&&max(z,Z)<4.2)&&(abs(x-X)>.8))p.push([.1,min(Z,4)],[.1,min(z,4)])
  move(p.map(q=>spot(b,...q)),at(x,z,yaw),v,o);X=x;Z=z}
 const tool={hoe:'hoe',weed:'hoe',sow:'seed',haul:'sickle',plough:'hoe'}[job],T1={tool}
 // ---- one turn of each kind of work ---------------------------------------------
 let row=0,lane=0,last=null
 const lanes=b.plough?[2.5,3.6,4.6]:[2.6,4.4,6.2]
 const turns={
  hoe(){const z=(b.plough?1.5:2)-(row%9)*1.35,x=lanes[lane%lanes.length]+(r()-.5)*.5;go(x,z,(lane%2?0:PI)+(r()-.5)*.5,T1);stay(15+12*r(),'hoe',{...T1,work:'field'});if(++row%9===0)lane++},
  weed(){const s=b.bare?-1:k?1:-1,z=11.4-(row%17)*1.45;go(.42*s,z,s*PI/2+(r()-.5)*.3,T1);stay(20+16*r(),'weed',{...T1,work:'field'});row++},
  sow(){const x=[8.2,9.9,11.6][lane%3],down=lane%2===0,z=down?1.6-(row%8)*1.75:-10.6+(row%8)*1.75;go(x,z,down?PI:0,T1,.9);stay(5.2,'sow',{...T1,work:'field'});if(++row%8===0)lane++},
  // Some of it cut, bound and put on his head, and carried out to the straw.
  haul(){const s=k===1?-1:1,z=(k===1?10.6:-1)-(row%7)*1.5;row++;go(.42*s,z,s*PI/2,T1);stay(24+14*r(),'cut',{...T1,work:'field'});stay(1.6,'loaded',{load:true,lift:true});const x=s*(6.1+r()*.8);go(x,15.5,s*PI/2,{clip:'load',load:true,work:'haul'},1.0);stay(1.5,'loaded',{load:true,lift:true,down:true});stay(3+3*r(),'stack',{work:'haul'})},
  // The man's way; the machine is always a little ahead of him on it.
  plough(){go(ROWS[0],TOP,PI);if(!last){last=lap(b)}const path=polyline(last.map(p=>[p[0],p[1],NaN])),d=path.length/PLOUGH+.45;stay(1.4,'steady',{rig:true});push({k:'move',t0:t,t1:t+d,clip:'steer',path,ramp:.5,v:PLOUGH,rig:true,work:'plough'});here=at(ROWS[0],TOP,PI);stay(1.2,'steady',{rig:true})},
 }
 // From `t` until `until`: work, and a short rest now and then.
 function toil(until){
  let since=t+60*r()
  while(until-t>(job==='plough'?262:75)){
   if(t-since>230){go(rest[0],rest[1],-side*.2);stay(34+20*r(),'ground',{work:'noon'});since=t}else turns[job]()
  }
  if(until-t>16){go(rest[0],rest[1],0);stay(max(0,until-t),'ground',{work:'noon'})}else stay(until-t,'idle')
 }
 const noon=(job==='plough'?START+285:575)+k*22+r()*30,dusk=T.dusk-70-r()*60+k*14,dawn=DAY+96+r()*45
 toil(noon);go(rest[0],rest[1],0);stay(75+20*r(),'meal',{work:'lunch'});stay(30+20*r(),'ground',{work:'noon'})
 toil(dusk)
 // Home by the road, the hoe on the shoulder, and in at the door.
 const road=[spot(b,...gate),...b.access.map(p=>[p[0],p[1]])],pts=[...road,...(home?home.pts:[])]
 const take=job==='haul'?{}:{tool:job==='sow'?undefined:'hoe'}
 go(0,15.4,0);move(pts.slice(0,-1),[...pts.at(-1).slice(0,2),NaN,0],1.2,take);const door=here
 const back=polyline([...pts].reverse().map(p=>[p[0],p[1],NaN])),need=back.length/1.2+.45
 stay(max(1,dawn-need-t),'idle',{hid:true});push({k:'move',t0:t,t1:t+need,clip:'walk',path:back,ramp:.35,v:1.2,...take});here=at(...gate,PI);X=0;Z=17.4
 go(0,15.4,PI);toil(BREAK)
 // Cut at the end of the day it all began with.
 const day_=legs.filter(g=>g.t0<BREAK);day_.at(-1).t1=max(day_.at(-1).t1,BREAK);return day_
}
// Where the tiller is: before him while he has it, otherwise where he left it,
// which is always the beginning of his round.
export function rig(b,leg,d,out){
 const m=leg?.rig&&leg.k==='move'?(sample(leg.path,d,one),one):null
 if(!m){[out.x,out.z]=spot(b,ROWS[0],TOP-AHEAD);out.yaw=b.a+PI;return out}
 let q=sample(leg.path,min(leg.path.length,d+AHEAD),two);if(d+AHEAD>leg.path.length)q=sample(leg.path,d+AHEAD-leg.path.length,two)
 const dx=q.x-m.x,dz=q.z-m.z,l=hypot(dx,dz)||1;out.x=m.x+dx/l*AHEAD;out.z=m.z+dz/l*AHEAD;out.yaw=atan2(dx,dz);return out
}
const one={},two={}
