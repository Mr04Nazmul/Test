// The day of those who live here: at work from sunrise, home at noon to bathe,
// pray and eat, at work again until sunset, a while with the others at the
// shops in the evening, and home for the night. A man prays in the afternoon
// where he works. They walk there by road and go in at their own door.
import {homes,stores} from '../structures.js'
import {outer} from '../land.js'
import {byRoad,sites} from './school/plan.js'
import {steer} from './crowd.js'
import {devotion} from './devotion.js'
const {hypot,atan2,sin,cos,abs,PI,max}=Math
//            from  to    where
const DAY=[[88,520,'work'],[520,805,'home'],[805,1128,'work'],[1128,1325,'home'],[1325,1505,'evening']]
export const ASR=[1000,1062]
export const whereabouts=(t,shift=0)=>DAY.find(([a,b])=>t>=a+shift&&t<b+shift)?.[2]||'home'
const spot=(b,x,z)=>[b.x+x*cos(b.a)+z*sin(b.a),b.z-x*sin(b.a)+z*cos(b.a)]
let houses=null
const all=()=>houses??=[...sites.map(b=>({id:b.id,door:b.door,gate:b.gate})),...outer.sites.filter(b=>b.kind==='home').map(b=>({id:b.id,door:spot(b,0,.7),gate:b.access[0]}))]
export function routine({residents,s,ph,cam,now,clear}){
 let wait=0,turn=0
 const taken=new Set()
 function plan(a){
  const mid=[(a.x+a.bx)/2,(a.z+a.bz)/2],near=(l,p,most)=>{let best=null,d=most;for(const o of l){const k=hypot(p(o)[0]-mid[0],p(o)[1]-mid[1]);if(k<d&&!taken.has(o.id)){best=o;d=k}}return best}
  const home=near(all(),h=>h.gate,170);if(home)taken.add(home.id)
  const shop=near(stores,b=>[b.matrix.elements[12],b.matrix.elements[14]],130),e=shop?.matrix.elements,at=(x,z)=>[e[0]*x+e[8]*z+e[12],e[2]*x+e[10]*z+e[14]]
  const k=a.i%3*.9,evening=shop?[...at(-2.2+k,3.1),...at(1.6-k,3.4)]:null
  return {work:[a.x,a.z,a.bx,a.bz],home,evening,shift:(a.i*37%41)-20,at:'work'}
 }
 const own=a=>!a.police&&!a.keeper&&a.bx!==undefined&&!a.far&&a.follow===undefined&&!a.pick
 const want=(a,t)=>{const w=whereabouts(t,a.day.shift);return w==='evening'&&!a.day.evening?'home':w}
 const seen=a=>{const p=a.body.translation(),c=cam.position,x=p.x-c.x,z=p.z-c.z,d=hypot(x,z),e=cam.matrixWorld.elements;return d<7||(x*-e[8]+z*-e[10])/(d*hypot(e[8],e[10])||1)>.35}
 const route=(a,w)=>{if(w==='home')return;[a.x,a.z,a.bx,a.bz]=a.day[w];a.y=undefined}
 // From where he is to where he has to be.
 function journey(a,w){
  const p=a.body.translation(),from=[p.x,p.z],h=a.day.home,to=w==='home'?h?.gate:a.day[w];if(!to)return []
  const far=hypot(to[0]-p.x,to[1]-p.z),road=far>9?byRoad(from,to):null,l=(road||[]).map(q=>[q[0],q[1]])
  return [...l,[to[0],to[1]],...(w==='home'?[h.door]:[])]
 }
 function arrive(a){const w=a.goal;a.goal=a.path=null;a.day.at=w;if(w==='home'){clear(a);a.inside=true}else{route(a,w);a.toward=true;a.pause=1}}
 function walk(a,p,range,dt){
  let g=a.path[0];while(g&&hypot(g[0]-p.x,g[1]-p.z)<(a.path.length>1?.8:.4)){a.path.shift();g=a.path[0];a.late=0}
  if(!g){arrive(a);return {dx:0,dz:0,go:false,yaw:a.model?.rotation.y||0}}
  // What holds him up he leaves behind; where nobody sees it he is simply there.
  a.late=(a.late||0)+dt*(a.blocked>.3?3:.35);if(a.late>9){a.late=0;if(a.path.length>1)a.path.shift();else if(!seen(a)||range>15){arrive(a);return null}}
  if(a.goal==='home'&&a.path.length===1){const f=homes.find(o=>o.id===a.day.home.id)?.floors?.[0];if(f?.door&&hypot(p.x-f.door.x,p.z-f.door.z)<1.9)ph.village?.open?.(f)}
  const o=steer(a,residents,p,s,dt,g[0]-p.x,g[1]-p.z,false);return {...o,go:true,pace:a.blocked>.3?.8:undefined}
 }
 // His prayer: he stands still, facing as the mosques do.
 function pray(a,p,range,dt,t){
  if(!a.devout){const lib=ph.village?.lib?.['0'+a.appearance];if(!a.rig||!lib)return null;a.devout=devotion(lib,a.rig.bones);if(!a.devout)return null}
  if(a.prayed!==true){a.prayed=true;a.devout.pray(2)}
  return a.devout.busy?{dx:0,dz:0,go:false,yaw:a.facingQibla??=ph.village.qibla(p.x,p.z)}:null
 }
 function mood(a,p,range,dt){
  const t=now()
  if(a.devout?.busy)return pray(a,p,range,dt,t)||{dx:0,dz:0,go:false,yaw:a.facingQibla}
  if([3,5,6].includes(a.appearance)&&a.day.at==='work'&&!a.goal&&t>ASR[0]+a.day.shift&&t<ASR[1]+a.day.shift+40){if(a.prayed!==true&&t<ASR[1]+a.day.shift){const m=pray(a,p,range,dt,t);if(m)return m}}
  else a.prayed=false
  return a.goal?walk(a,p,range,dt):null
 }
 function update(dt){
  if((wait-=dt)>0)return;wait=.12;const t=now();if(!residents.length)return
  // One of them at a time is enough.
  for(let n=0;n<8;n++){const a=residents[turn=(turn+1)%residents.length];if(!own(a))continue
   a.day??=plan(a);const w=want(a,t)
   if(!a.model){if(a.loading)continue;a.goal=a.path=null;if(w!==a.day.at||!a.settled){a.settled=true;a.day.at=w;route(a,w)}a.inside=w==='home';continue}
   a.settled=true;a.plan=mood
   if(a.goal===w||!a.goal&&a.day.at===w||a.fall||a.aboard||a.away||a.quarrel||a.devout?.busy)continue
   if(w==='home'&&!a.day.home){if(!seen(a)&&a.day.at!==w){a.day.at=w;clear(a);a.inside=true}continue}
   a.goal=w;a.path=journey(a,w);a.late=0
  }
 }
 return {update,want}
}
