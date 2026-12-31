// What each of them does with the hours of his schedule. Every one of these is a
// coroutine that goes there on foot, does it, and can be broken off at any time.
const {hypot,PI,random,atan2}=Math
export function routines({S,P,car,manor,s}){
 const out={},hour=()=>S.hour(),away=(m,p)=>hypot(m.x-p.x,m.z-p.z)
 // Goes to a place and stays: on the seat if there is one, behind the door if it is a home.
 function*be(m,name,{clip='idle',time=20,pace=1.2,state='working',until}={}){
  const p=P.at(name,m);if(!p)return;if(!p.seat&&!p.inside&&m.range<120){const q=S.beside(m,p);if(q)Object.assign(p,q)}if(p.inside&&m.inside)return yield*S.wait(time)
  yield*S.go(m,p,{pace,stop:p.seat?.35:.4})
  if(p.inside){m.fsm.to('sleeping');m.inside=true;try{yield*S.wait(time)}finally{m.inside=false}return}
  if(p.yaw!==undefined&&!p.seat)yield*S.turn(m,p.yaw)
  yield*S.stay(m,{time,clip,yaw:p.seat?p.seat.yaw:p.yaw,at:p.seat,state:p.seat?'seated':state,until})
 }
 const R={
  sleep:function*(m){yield*be(m,this.at,{time:60})},
  station:function*(m){yield*be(m,this.at,{time:60})},
  away:function*(m){yield*be(m,this.at,{time:60})},
  wash:function*(m){yield*be(m,'bath',{time:40,clip:'work'})},
  eat:function*(m){yield*be(m,this.at,{clip:P.at(this.at,m).seat?'eat':'idle',time:45})},
  kitchen:function*(m){for(const c of ['cook','dishes','cook','idle'])yield*be(m,'kitchen',{clip:c,time:14})},
  sweep:function*(m){const l=this.at==='court'?[[-3,-9.6],[-4.6,-7.4],[-2,-6.2],[1,-6.4]]:this.at==='porch'?[[-3.2,-13.7],[-1.4,-13.6],[-5,-13.7]]:[[-.3,-15.4],[.6,-16.9],[-1.2,-17.5]];for(const [x,z] of l){yield*S.go(m,manor.at([x,z,0]),{pace:.9});yield*S.stay(m,{time:9,clip:'sweep'})}},
  garden:function*(m){if(m.id==='kashem')for(const [x,z] of [[4,6.2],[6.4,4.6],[5.2,2.8],[2.4,3.4]]){yield*S.go(m,manor.at([x,z,0]),{pace:1});yield*S.stay(m,{time:12,clip:'work'})}else yield*be(m,this.at,{time:50})},
  gate:function*(m){yield*be(m,'gatekeeper',{time:35,clip:'idle'});yield*S.go(m,manor.at([1.7,7.7,0]),{pace:.9});yield*S.stay(m,{time:9,clip:'watch',yaw:manor.at([0,0,0]).yaw})},
  guard:function*(m){const n=m.id==='alom'?[2.6,9.6]:[-2.6,9.6];if(this.at==='sleep')return yield*be(m,'servant',{time:60});yield*S.go(m,manor.at([...n,0]),{pace:1.2});yield*S.stay(m,{time:40,clip:'guard',yaw:manor.at([0,0,0]).yaw});if(random()<.4){for(const [x,z] of [[0,6.5],[m.id==='alom'?6:-6,3],[m.id==='alom'?6.4:-6.6,-4]])yield*S.go(m,manor.at([x,z,0]),{pace:1.1})}},
  car:function*(m){if(car.busy)return yield*S.wait(5);const p=car.ready()?car.beside('driver'):manor.at([-8.6,-3,0]);const q=manor.at([-7.95,-1.2,0]);yield*S.go(m,q,{pace:1.2});yield*S.stay(m,{time:22,clip:'work',yaw:atan2(p.x-q.x,p.z-q.z)});yield*S.stay(m,{time:14,clip:'lean',yaw:manor.at([0,0,0]).yaw})},
  study:function*(m){yield*be(m,this.at,{time:60,clip:'phone'})},
  phone:function*(m){yield*be(m,this.at,{time:40,clip:'phone'});yield*S.go(m,manor.at([5.3,2.2,0]),{pace:1.1});yield*S.stay(m,{time:18,clip:'phone'})},
  house:function*(m){yield*be(m,'living',{time:25});yield*be(m,'dining',{time:18,clip:'work'})},
  loiter:function*(m){yield*be(m,'teastall',{time:35,clip:'talk',state:'talking'})},
  shop:function*(m){yield*be(m,'market',{time:28,clip:'talk'});const p=P.at('market',m);yield*S.go(m,{x:p.x-9,z:97.6,y:p.y});yield*S.stay(m,{time:18,clip:'show',yaw:PI})},
  yard:function*(m){yield*be(m,'kyard',{time:30,clip:'work'})},walk:function*(m){yield*be(m,'kyard',{time:14});yield*S.go(m,P.W(P.rival.door[0]+7,P.rival.door[1]+2),{pace:1.4});yield*S.stay(m,{time:9,clip:'watch'})},
  visit:function*(m){yield*be(m,'teastall',{time:30,clip:'talk',state:'talking'});yield*shake(m,3);yield*S.go(m,P.W(16,102.3));yield*shake(m,3)},
  camp:function*(m){yield*be(m,m.party==='ana'?'kcamp':'camp',{time:28,clip:random()<.5?'talk':'idle',state:'talking'})},
  office:function*(m){if(m.id==='shafiq')return yield*be(m,'pa',{time:40,clip:random()<.5?'write':'phone'});yield*be(m,this.at)},
  meeting:function*(m){yield*be(m,this.at,{time:45,clip:'watch'})},
  visitors:function*(m){
   // They wait on the bench; one after the other they are let in to him.
   if(m.id==='motaleb')return yield*be(m,'desk',{time:40,clip:'talk'})
   yield*be(m,this.at,{time:10+14*random()});if(out.inside)return;out.inside=m;try{yield*be(m,'visitor1',{time:17,clip:'talk'})}finally{if(out.inside===m)out.inside=null}},
  rest:function*(m){yield*be(m,this.at,{time:60})},
  family:function*(m){yield*be(m,this.at,{time:60,clip:random()<.4?'talk':'idle'})},
  supporters:function*(m){yield*be(m,'camp',{time:40,clip:'speech',state:'talking'})},
  home:function*(m){yield*be(m,'porch',{time:20,clip:'phone'});yield*be(m,'sofa1',{time:60})},
  secret:function*(m){
   // Behind the closed door he is another man.
   out.private=true;try{yield*be(m,'desk',{time:22,clip:'talk'});S.of('shafiq')&&S.say(m,S.any(m,out.ORDERS));yield*be(m,'office',{time:12,clip:'angry'});yield*be(m,'office',{time:16,clip:'phone'});yield*be(m,'desk',{time:40,clip:'talk'})}finally{out.private=false}},
  study2:null,
 }
 out.ORDERS=['এত তাড়াহুড়া কইরা কই যান?']
 // From one to the other: a hand for everybody, and a smile.
 function*shake(m,n=4){
  const l=[];S.grid.near(m.x,m.z,9,o=>{if(o!==m&&!o.inside&&!o.inCar&&o.fsm.state!=='sleeping'&&(o.doing()?.pri??0)<3&&m.recognise(o)!=='enemy')l.push(o)});l.sort((a,b)=>away(m,a)-away(m,b))
  for(const o of l.slice(0,n)){
   if(o.gone||away(m,o)>14)continue;const it={name:'greeted',pri:3,*run(){o.face=atan2(m.x-o.x,m.z-o.z);let t=0;while(away(m,o)>1.25&&t<9){o.face=atan2(m.x-o.x,m.z-o.z);t+=yield}o.clip='shake';yield*S.wait(1.9);o.clip=o.opinion(m.id)>.5?'talk':'idle';yield*S.wait(1.5);o.clip=null;o.face=undefined}}
   o.order(it);yield*S.go(m,()=>{const a=atan2(m.x-o.x,m.z-o.z);return {x:o.x+Math.sin(a)*.85,z:o.z+Math.cos(a)*.85,y:o.y}},{pace:1.25,stop:.3,most:12});yield*S.turn(m,atan2(o.x-m.x,o.z-m.z));m.clip='shake';S.say(m,'আসসালামু আলাইকুম!');yield*S.wait(1.9);m.clip='talk';yield*S.wait(1.6);m.clip=null
   o.remember('greeted',{who:m.id,weight:.35,good:.5});o.relate(m.id,{like:.03*(1-o.traits.honesty*.5),trust:m.traits.honesty>.5?.03:.008})
  }
 }
 // ---- the chairman's way through the day, with the car ----------------------------------------
 function*trip(m,to,there){
  if(out.campaign)return false // while they campaign he is at hand
  const pa=S.of('shafiq'),ride=car.call([[m,'rear'],...pa&&!pa.gone?[[pa,'front']]:[]],to);if(!ride)return false;out.trip=ride
  try{
   if(pa)pa.order({name:'escort',pri:3,*run(){yield*S.go(pa,manor.at([.9,10.4,0]),{pace:1.5});if(!(yield*car.ride(pa,ride,'front')))return;while(!ride.back&&!ride.over){const b={x:m.x-Math.sin(m.yaw)*1.4+Math.cos(m.yaw)*.8,z:m.z-Math.cos(m.yaw)*1.4-Math.sin(m.yaw)*.8,y:m.y};if(away(pa,b)>1.6)yield*S.go(pa,b,{pace:1.6,stop:.7,most:15});else yield*S.stay(pa,{time:2,yaw:m.yaw,clip:random()<.3?'phone':'idle'})}if(!ride.over)yield*car.return(pa,ride,'front')}})
   yield*S.go(m,manor.at([-.4,10.2,0]),{pace:1.15});yield*S.turn(m,manor.at([0,0,0]).yaw);if(!(yield*car.ride(m,ride,'rear')))return false
   yield*there();if(!ride.over)yield*car.return(m,ride,'rear');yield*S.go(m,manor.at('porch'),{pace:1.15});return true
  }finally{ride.back=true;out.trip=null}
 }
 const CHAIR={
  office:{keep:()=>!!out.trip,*run(m){
   const ok=yield*trip(m,P.W(-55,-326),function*(){const u=P.at('union');yield*S.go(m,u,{pace:1.15});yield*shake(m,3);let k=0;while(hour()<12.4&&hour()>8&&k<150){k+=20;yield*S.stay(m,{time:14,clip:random()<.7?'speech':'phone',yaw:0,state:'talking'});yield*S.go(m,P.W(-55+(random()*6-3),-332.6),{pace:.9})}});if(!ok)yield*be(m,'desk',{time:40,clip:'phone'})}},
  meeting:{keep:()=>!!out.trip,*run(m){yield*be(m,'dais',{clip:'speech',time:30,state:'talking'})}},
  market:{keep:()=>!!out.trip,*run(m){
   const ok=yield*trip(m,P.W(60,98),function*(){
    for(const [x,z] of [[46,102.3],[26,102.3],[6,97.8],[-11,97.4],[16,97.8]]){if(hour()>17.2)break;yield*S.go(m,P.W(x,z),{pace:1.1});yield*shake(m,3);yield*S.stay(m,{time:7,clip:'talk',state:'talking'})}
    yield*S.go(m,P.at('camp',m),{pace:1.2});let k=0;while(hour()<18.8&&hour()>15&&k<900){k+=24;yield*S.stay(m,{time:18,clip:'speech',yaw:0,state:'talking'});yield*shake(m,2);yield*S.go(m,P.at('camp',m),{pace:1})}});if(!ok)yield*be(m,'dais',{time:40,clip:'phone'})}},
 }
 // Those who only live here: at home by night, by day in the yard, at the stalls or over tea.
 const homely=function*(m,time){yield*S.go(m,{x:m.home[0],z:m.home[1],y:m.home[2]},{pace:1.1});m.inside=true;try{yield*S.wait(time)}finally{m.inside=false}}
 const errand=function*(m,i){
  const h=hour(),k=i%6
  if(h<6.4||h>20.6||h<8&&k<2)return yield*homely(m,30+20*random())
  if(k===0){for(let u=0;u<2;u++){yield*S.go(m,P.W(-22+((i*17+u*31)%84),i%2?102.6:97.4),{pace:1.15});yield*S.stay(m,{time:18+16*random(),clip:random()<.5?'show':'talk',yaw:i%2?0:PI})}return}
  if(k===1&&h>14&&h<20){const a=i*1.3;yield*S.go(m,P.W(-13+1.6*Math.cos(a),96.4+.9*Math.sin(a)),{pace:1.1});yield*S.stay(m,{time:40+20*random(),clip:random()<.6?'talk':'watch',yaw:a+PI,state:'talking'});return}
  if(k===2&&random()<.6)return yield*homely(m,40)
  const a=random()*6.28,r=1.5+2*random();yield*S.go(m,P.W(m.home[0]+r*Math.sin(a),m.home[1]+r*Math.cos(a)),{pace:1});yield*S.stay(m,{time:14+20*random(),clip:['work','idle','sweep','watch','talk'][random()*5|0]})
 }
 out.voter=m=>{const i=+m.id.slice(1);return {run:()=>errand(m,i)}}
 out.routine=(m,slot)=>{
  if(m.voter)return out.voter(m,slot)
  const own=m.id==='motaleb'&&CHAIR[slot.what];if(own)return {keep:own.keep,run:()=>own.run(m)}
  const f=R[slot.what]||R.house;return {run:()=>f.call(slot,m)}
 }
 return Object.assign(out,{be,shake,R})
}
