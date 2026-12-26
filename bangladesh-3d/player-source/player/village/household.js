// Life within the four walls: who is at home cooks no air and stands in no
// corner, but eats, mends, folds the washing, sweeps, rests and sleeps. Every
// house has the same two kinds of room, so the places in them are known. Pure
// arithmetic like plan.js: legs that follow each other without a gap.
import {DAY,polyline} from '../school/plan.js'
import {T} from '../school/clock.js'
const {sin,cos,PI,min,max,floor}=Math
export const LOW=2.32
// In metres of the room, the door at 0,0: two places for each who lives there,
// none of them in the way of the others or of the door.
const SPOTS=[[[-1.7,-1.9,.9],[-.65,-3.0,.5]],[[1.05,-2.1,-.9],[.75,-3.7,-.2]],[[.15,-2.7,.1]]]
const BED={A:[[-2.16,-4.10]],B:[[-2.23,-4.15],[2.75,-4.20]]},SIDE={A:[[-1.35,-2.8]],B:[[-1.3,-3.5],[1.45,-3.6]]},MATS=[[-.75,-2.6],[.55,-2.9],[-.1,-2.75]]
const WAY=[[0,-.9,LOW],[0,.4,LOW],[0,1.75,LOW],[0,2.6]]
export const NIGHT=[T.sleep-140,DAY+72]
// Breakfast, the meal at noon and the one at night.
const MEALS=[[DAY+100,DAY+240],[850,1040],[T.dusk+130,T.dusk+330]]
// `b`: {id,x,z,a} with its middle at the door, `kind` 'A' or 'B', `kid`: a child sleeps here too.
// `lift`: how much higher the floor is than the lowest.
export const room=(b,kind,kid,lift=0)=>{
 const at=([x,z,y])=>[b.x+x*cos(b.a)+z*sin(b.a),b.z-x*sin(b.a)+z*cos(b.a),y===undefined?NaN:y+lift],spot=q=>[...at([q[0],q[1],LOW]),b.a+q[2]]
 return {at,lift,out:WAY.map(at),spots:SPOTS.map(l=>l.map(spot)),bed(slot){
  // Whose bed is taken by a child has a mat on the floor.
  const free=kind==='B'?kid?1:2:kid?0:1;if(slot<free)return {p:[...at([...BED[kind][slot],2.75]),b.a],side:at([...SIDE[kind][slot],LOW])}
  const q=MATS[slot%3];return {p:[...at([...q,LOW+.02]),b.a],side:at([q[0]+(slot?-.0:.0),q[1]+.75,LOW]),floor:true}}}
}
const WORK={woman:[['sweep',16],['quilt',36],['linen',30],['ground',22],['quilt',30],['linen',24]],man:[['basket',44],['mat-knee',30],['basket',38],['mat-lap',34],['ground',30]],boy:[['book',50],['mat-knee',22],['book',45]]}
const TOOL={sweep:'broom'}
// Fills the time from t0 to `until` for one who is at home at spots[slot][0].
// `push(leg)`; `yard`: places before the door where some of it is done by day.
export function live({push,t0,until,q,slot,role,r,dress='day',yard=null}){
 const own=q.spots[slot%3],home=own[0];let t=t0,here=home,n=floor(r()*30),ate=-1;const late=r()*95
 const stay=(to,clip,o={})=>{to=min(until,to);if(to>t+.01){push({k:'stay',t0:t,t1:to,clip,p:here,dress,room:true,...o});t=to}}
 const go=(pts,to,o={})=>{const path=polyline([here,...pts,to].map(p=>[p[0],p[1],p[2]??NaN]));if(path.length<.06){here=to;return}const d=path.length/1.05+.45;push({k:'move',t0:t,t1:t+d,clip:'walk',path,ramp:.35,dress,v:1.05,room:true,...o});t+=d;here=to}
 const left=()=>until-t,asleep=u=>u>=NIGHT[0]&&u<NIGHT[1]
 while(left()>14){
  if(asleep(t)){
   const b=q.bed(slot),up=min(until-9,NIGHT[1]+slot*11+r()*16);if(up<t+12)break
   go([],[...b.side.slice(0,3),b.p[3]]);const s=here
   push({k:'shift',t0:t,t1:t+1.4,clip:'lie',p:s,q:b.p,dress,room:true,bed:1});t+=1.4;here=b.p;stay(up-1.4,'lie',{bed:1,mat:b.floor?b.p:null})
   push({k:'shift',t0:t,t1:t+1.4,clip:'idle',p:b.p,q:s,dress,room:true});t+=1.4;here=s;go([],home);continue
  }
  // No further than bedtime, or he would sit over his work all night.
  const bed=t<NIGHT[0]?NIGHT[0]:1e9,end=u=>min(u,until-9,bed)
  const m=MEALS.findIndex(([a,b])=>t>=a+late&&t<b);if(m>=0&&m!==ate){ate=m;stay(end(t+44+r()*22),'meal',{meal:true});continue}
  const [clip,d]=WORK[role][n++%WORK[role].length],long=d*(.8+.5*r())
  const day=t>DAY+110||t<T.dusk-140
  if(yard?.length&&day&&clip!=='linen'&&r()<.45&&left()>long+34&&bed-t>long+34){
   const p=yard[floor(r()*yard.length)],o=TOOL[clip]?{tool:TOOL[clip]}:{};go(q.out,p,o);stay(t+long,clip,{...o,craft:true});go([...q.out].reverse(),home,o);continue
  }
  const to=own[n%own.length],o=TOOL[clip]?{tool:TOOL[clip]}:{};if(to!==here)go([],to,o);stay(end(t+long),clip,{...o,craft:true})
 }
 if(here!==home&&left()>4)go([],home)
 stay(until,'idle')
 return t
}
// The whole day of somebody no neighbourhood knows of.
export function dayAt({q,slot,role,seed,day,yard,start,end}){
 let k=seed*7919+day*977+slot*31|0;const r=()=>{k=k+0x6D2B79F5|0;let t=Math.imul(k^k>>>15,1|k);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},legs=[]
 live({push:g=>legs.push(g),t0:start,until:end,q,slot,role,r,yard});return legs
}
