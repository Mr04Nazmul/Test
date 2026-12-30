// Jalil and the white car of the house. He waits by it; when he is told to he
// goes to it, opens the door, gets in, starts it and drives out of the gate; at
// the front he stops and waits until the chairman sits behind him. Then by the
// roads, behind and round whoever else is on them, to where they want to go, and
// home again, backwards under the roof.
import * as T from 'three'
import {patrol} from '../patrol.js'
import {byRoad,polyline,sample} from '../school/plan.js'
const V=T.Vector3,Q=T.Quaternion,Y=new V(0,1,0),{sin,cos,PI,hypot,atan2,abs,min,max}=Math
export const SEAT={driver:{p:[-.401,1.04,-.24],door:'R',side:-1,out:[-1.62,.2],hands:true},rear:{p:[.42,1.04,-1.02],door:'RL',side:1,out:[1.70,-.85]},rear2:{p:[-.42,1.04,-1.02],door:'RR',side:-1,out:[-1.70,-.85]},front:{p:[.401,1.04,-.24],door:'L',side:1,out:[1.62,.2]}}
const near=(a,b)=>atan2(sin(a-b),cos(a-b))
// The body has front doors only that open. Its back doors are cut out of it where
// their seams are: one half of the picture leaves them out, a copy shows only them.
const Z=[-1.415,-.515],Yd=[.42,1.80],X=.66,REAR=1.15
function backDoors(a){
 const open={value:new T.Vector2()},g=a.g;g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),leaves={}
 const cut=(m,mesh,keep)=>{const to={value:inv.clone().multiply(mesh.matrixWorld)},was=m.onBeforeCompile,key=m.customProgramCacheKey?.bind(m);m.onBeforeCompile=(s,r)=>{was?.call(m,s,r);s.uniforms.toCar=to;s.uniforms.ajar=open
   s.vertexShader='uniform mat4 toCar;varying vec3 vCar;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCar=(toCar*vec4(position,1.)).xyz;')
   s.fragmentShader='uniform vec2 ajar;varying vec3 vCar;\n'+s.fragmentShader.replace('void main() {',`void main() {\n bool leaf=vCar.z>${Z[0]}&&vCar.z<${Z[1]}&&vCar.y>${Yd[0]}&&vCar.y<${Yd[1]}&&abs(vCar.x)>${X}&&(vCar.y>.98||length(vCar.zy-vec2(-1.75,.38))>.50);\n ${keep?`if(!leaf||vCar.x*${keep.toFixed(1)}<0.)discard;`:'if(leaf&&(vCar.x>0.?ajar.x:ajar.y)>.004)discard;'}`)}
  m.customProgramCacheKey=()=>'backdoor'+keep+(key?.()||'');m.needsUpdate=true}
 const list=[];g.traverse(o=>{if(o.isMesh&&/^Body_(Paint|Glass|Black|Chrome|Plastic|Steel)/.test(o.parent.name))list.push(o)})
 for(const side of [1,-1]){const hinge=new T.Group();hinge.position.set(side*.90,0,Z[1]);hinge.visible=false;g.add(hinge);const inner=new T.Group();inner.position.set(-side*.90,0,-Z[1]);hinge.add(inner)
  for(const o of list){const m=o.material.clone();m.side=T.DoubleSide;const c=new T.Mesh(o.geometry,m);c.userData.preserve=true;c.castShadow=o.castShadow;c.receiveShadow=true;inv.clone().multiply(o.matrixWorld).decompose(c.position,c.quaternion,c.scale);inner.add(c);cut(m,o,side)}
  leaves[side]=hinge}
 for(const o of list){const m=o.material=o.material.clone();cut(m,o,0)}
 a.rear={open:{1:0,[-1]:0},want:{1:false,[-1]:false},tick(dt){for(const k of [1,-1]){const v=this.open[k]=T.MathUtils.damp(this.open[k],this.want[k]?1:0,6,dt);if(v<.004)this.open[k]=this.want[k]?v:0;leaves[k].visible=v>.004;leaves[k].rotation.y=-k*v*REAR}open.value.set(this.open[1],this.open[-1])}}
}
export function chauffeur({ph,s,S,manor,ground,B,fares,sound}){
 const state=out_(),W=(x,z)=>manor.site.world(x,z)
 function out_(){return {a:null,ai:null,where:'garage',riders:{},want:null,phase:'waits',busy:false,errors:[],trip:null,log:[],blow:0}}
 const out=state,note=p=>{out.phase=p;out.log.push(p);if(out.log.length>40)out.log.shift()}
 const A=manor.site.a,garage=()=>{const p=W(-9.78,-3.6);return {x:p.x,z:p.z,yaw:A}}
 // Out of the gate and round to the left: every fifteen centimetres of it.
 const exit=(()=>{const l=[];let x=-9.78,z=-3.6,yaw=0;const go=(d,k)=>{for(let e=0;e<d;e+=.15){yaw+=.15*k;x+=sin(yaw)*.15;z+=cos(yaw)*.15;const p=W(x,z);l.push([p.x,p.z,yaw+A,1,k])}};go(11.9,0);go(PI/2*4.7,1/4.7);go(5.6,0);return l})()
 const back=exit.map((p,i)=>[p[0],p[1],p[2],-1,p[4]]).reverse(),front=()=>exit.at(-1)
 async function begin(){
  while(!ph.police.family)await new Promise(r=>setTimeout(r,200))
  const a=out.a=ph.police.family;backDoors(a);const g=garage();a.home=[g.x,g.z,g.yaw];a.taken=true;a.chairs=true
  const f={id:'family',v:a,on:true,yaw:0},{ahead,clash}=fares.sense(f);out.f=f
  out.ai=patrol(a,ph,{ground,ahead:(at,v,sh,dir,n)=>out.blind?null:ahead(at,v,sh,dir,n),clash:null,front:1.39,rear:-1.75});out.clash=clash
  show(true);place(g)
 }
 function show(on){const a=out.a;a.away=!on;a.g.visible=on;a.car.body.setEnabled(on)}
 function place(g){const a=out.a;a.car.body.setTranslation({x:g.x,y:ground(g.x,g.z)+.02,z:g.z},true);a.car.body.setRotation(new Q().setFromAxisAngle(Y,g.yaw),true);out.ai.take();out.ai.put(g.x,g.z,g.yaw)}
 const at=()=>{const b=out.a.car.body,t=b.translation(),q=b.rotation();return {x:t.x,y:t.y,z:t.z,yaw:atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y)),q}}
 const local=(x,y,z)=>{const t=at();return new V(x,y,z).applyQuaternion(q0.copy(t.q)).add(v0.set(t.x,t.y,t.z))},q0=new Q(),v0=new V()
 const beside=k=>{const e=SEAT[k],p=local(e.out[0],0,e.out[1]);return {x:p.x,z:p.z,y:ground(p.x,p.z)}}
 const door=(k,on)=>{const e=SEAT[k],a=out.a;if(e.door==='L'||e.door==='R')a.want[e.side]=on;else a.rear.want[e.side]=on;sound?.('door',at())}
 const open=k=>{const e=SEAT[k],a=out.a;return e.door==='L'||e.door==='R'?a.doors.find(d=>d.side===e.side).open:a.rear.open[e.side]}
 // Where one sits in it, carried along as it goes.
 const seat=(k,m)=>{const e=SEAT[k],o={get x(){return local(...e.p).x},get y(){return local(...e.p).y},get z(){return local(...e.p).z},get yaw(){return at().yaw},get q(){return q2.copy(at().q)},floor:0,back:.30,feet:[-.30,.55],time:.95,car:true}
  if(e.hands)Object.defineProperty(o,'hands',{get(){const w=(out.ai?.steer||0)*-1.6,c=.165;return {Left:local(-.401+c*cos(w),1.32+c*sin(w)*.9,.20),Right:local(-.401-c*cos(w),1.32-c*sin(w)*.9,.20)}}});return o},q2=new Q()
 // ---- getting in and out, on their own feet ---------------------------------------------
 function*enter(m,k){
  yield*S.go(m,()=>beside(k),{pace:1.3,stop:.32,most:60});const e=SEAT[k];yield*S.turn(m,at().yaw+(e.side>0?-PI/2:PI/2));m.clip='show';door(k,true);let t=0;while(open(k)<.75&&t<2)t+=yield
  m.clip=null;m.fsm.to('riding');m.seat=seat(k,m);m.inCar=k;out.riders[k]=m;yield*S.wait(1.15);door(k,false);yield*S.wait(.5)
 }
 function*leave(m){
  const k=m.inCar;if(!k)return;door(k,true);let t=0;while(open(k)<.75&&t<2)t+=yield
  const p=beside(k);m.x=p.x;m.z=p.z;m.y=p.y;m.yaw=at().yaw+(SEAT[k].side>0?PI/2:-PI/2);m.seat=null;m.inCar=null;delete out.riders[k];m.fsm.to('idle');yield*S.wait(.8)
  const q=(()=>{const e=SEAT[k],o=local(e.out[0]*1.35,0,e.out[1]-.9);return {x:o.x,z:o.z}})();yield*S.go(m,q,{pace:1.0,stop:.3,most:4});door(k,false);yield*S.wait(.4)
 }
 const until=function*(f,most){let t=0;while(!f()&&t<most)t+=yield;return t<most}
 function*play(way,most=60){out.blind=false;out.ai.play(way);yield*until(()=>!out.ai.busy,most);if(out.ai.busy){const e=way.at(-1);out.ai.put(e[0],e[1],e[2])}}
 // By the road to a place, to stand at its left edge there.
 function*drive(to,{speed=9.5,yaw}={}){
  const o=at(),way=byRoad([o.x,o.z],[to.x,to.z]);if(!way)return false;let l=fares.leftSide(way).map(p=>[p[0],p[1]]);const d=l.at(-1);if(hypot(d[0]-to.x,d[1]-to.z)<3.2)l=[...l.slice(0,-1),[to.x,to.z]]
  l=l.filter((p,i)=>i===l.length-1||hypot(p[0]-o.x,p[1]-o.z)>4);l.unshift([o.x+sin(o.yaw)*.5,o.z+cos(o.yaw)*.5]);const line=polyline(l),time=line.length/speed*2.2+40;out.goal=to
  out.ai.follow(l,{speed});let t=0,stuck=0
  while(out.ai?.busy&&t<time){const dt=yield;t+=dt;out.way=line;stuck=abs(out.ai.speed)<.25?stuck+dt:0
   if(out.ai.blocked>2.5&&(out.blow||0)<=0){out.blow=5+4*Math.random();sound?.('horn',at());S.emit('horn',{who:'jalil',x:o.x=at().x,z:at().z})}
   if(stuck>2.5&&hypot(at().x-l.at(-1)[0],at().z-l.at(-1)[1])<5.5){out.ai.follow([[at().x,at().z],[at().x+.3*sin(at().yaw),at().z+.3*cos(at().yaw)]],{speed:1});break}
   // Nobody sees it and it does not get on: past whatever holds it.
   if(stuck>14&&hypot(at().x-s.p.x,at().z-s.p.z)>45){const q=at();let best=0,b=1e9;for(let u=0;u<line.length;u+=1){const p=sample(line,u,{}),h=hypot(p.x-q.x,p.z-q.z);if(h<b){b=h;best=u}}const p=sample(line,min(line.length,best+9),{}),n=sample(line,min(line.length,best+11),{});out.ai.put(p.x,p.z,atan2(n.x-p.x,n.z-p.z));out.ai.follow(l.filter((_,i)=>line.s[i]>best+10).concat([l.at(-1)]),{speed});stuck=0}
   if(stuck>9)out.blind=true;else if(stuck<=0)out.blind=false}
  if(out.ai.busy){const e=sample(line,line.length,{}),n=sample(line,line.length-2,{});if(hypot(e.x-s.p.x,e.z-s.p.z)>45&&hypot(at().x-s.p.x,at().z-s.p.z)>45)out.ai.put(e.x,e.z,atan2(e.x-n.x,e.z-n.z));else out.ai.follow([[at().x,at().z],[at().x+sin(at().yaw),at().z+cos(at().yaw)]],{speed:1})}
  if(yaw!==undefined&&abs(near(yaw,at().yaw))>.6){const q=at();out.blind=true;out.ai.follow([[q.x,q.z],[q.x+8*sin(yaw),q.z+8*cos(yaw)]],{speed:3});yield*until(()=>!out.ai.busy,18);out.blind=false}
  return true
 }
 const flash=side=>{if(out.a)out.a.blink=side}
 // ---- the errand: everything he does, one after the other -----------------------------------
 const ready=()=>!!out.a&&!!out.ai&&!out.lost
 // From the garage to the front of the house, where he waits.
 function*fetch(d){
  note('called');const seated=d.inCar==='driver'
  if(!seated){d.careful=true;yield*S.go(d,()=>beside('driver'),{pace:1.7,stop:.4,most:70});note('unlocks');out.a.blink=1;yield*S.wait(.25);out.a.blink=0;yield*enter(d,'driver');d.careful=false}
  note('starts');sound?.('start',at());out.running=true;yield*S.wait(.9);out.a.head=out.dark?.()||false
  if(out.where==='garage'){manor.want.car=true;yield*S.wait(1.3);note('drives out');flash(1);yield*play(exit);flash(0);manor.want.car=false;out.where='front'}
  note('waits at the gate')
 }
 function*home(d){
  note('drives home');const e=front(),o=at();if(out.where!=='front'){if(hypot(o.x-e[0],o.z-e[1])>3){yield*drive({x:e[0],z:e[1]},{yaw:e[2]})}const p=at();if(hypot(p.x-e[0],p.z-e[1])>1.2||abs(near(p.yaw,e[2]))>.2){out.blind=true;const u=[e[0]-9*sin(e[2]),e[1]-9*cos(e[2])];if(hypot(p.x-s.p.x,p.z-s.p.z)>50)out.ai.put(e[0],e[1],e[2]);else{out.ai.follow([[p.x,p.z],u],{speed:4});yield*until(()=>!out.ai.busy,25);out.ai.follow([u,[e[0],e[1]]],{speed:4});yield*until(()=>!out.ai.busy,20)}out.blind=false}out.where='front'}
 }
 function*park(d){
  note('parks');manor.want.car=true;yield*S.wait(1.4);flash(-1);yield*play(back,70);flash(0);manor.want.car=false;out.where='garage';out.running=false;out.a.head=false;note('switches off');yield*S.wait(.5);if(d.inCar)yield*leave(d);note('waits')
 }
 // `who` ride along: [mind, seat]. `then` is what they do there.
 out.call=(who,to,{wait=()=>true,name='trip'}={})=>{
  if(out.busy||!ready())return null;const d=S.of('jalil');if(!d||d.gone||d.fsm.state==='hurt'||d.fsm.state==='arrested')return null
  const trip={who,to,arrived:false,back:false,over:false,name};out.trip=trip;out.busy=true
  const guests=()=>who.map(([m])=>m),aboard=()=>who.every(([m,k])=>m.inCar===k||trip.lost)
  d.order({name:'chauffeur',pri:3.5,*run(){try{
   yield*fetch(d);trip.ready=true;let t=0;while(!aboard()&&t<120)t+=yield;if(!aboard()){trip.over=true;yield*park(d);return}
   note('sets off');yield*S.wait(.6);out.where='road';flash(-1);const g=drive(to);t=0;for(let r=g.next();!r.done;r=g.next(yield)){t+=1/30;if(t>2.5)flash(0)}flash(0)
   note('stopped');trip.arrived=true;out.where='there';yield*until(()=>guests().every(m=>!m.inCar),40);note('waits there')
   t=0;while(!trip.back&&t<900)t+=yield;t=0;while(!aboard()&&t<90)t+=yield;trip.homeward=true;yield*S.wait(.6);yield*home(d);trip.home=true;note('stopped at home');yield*until(()=>guests().every(m=>!m.inCar),40);yield*park(d)
  }finally{out.busy=false;trip.over=true;out.trip=null;d.careful=false}}})
  return trip
 }
 // What the passenger does: waits for the car, gets in; there he gets out again.
 out.ride=function*(m,trip,k){m.careful=true;let t=0;while(!trip.ready&&!trip.over&&t<150)t+=yield;if(trip.over)return false;yield*enter(m,k);while(!trip.arrived&&!trip.over)yield;yield*leave(m);m.careful=false;return true}
 out.return=function*(m,trip,k){trip.back=true;yield*enter(m,k);while(!trip.home&&!trip.over)yield;yield*leave(m)}
 out.tick=dt=>{for(const [k,m] of Object.entries(out.riders)){/* a day plan that ends on the way takes nobody's seat */if(m.inCar===k)m.seat??=seat(k,m);if(!m.seat)continue;m.x=m.seat.x;m.z=m.seat.z;m.y=at().y}
  if(!out.a)return;const a=out.a;a.rear.tick(dt);out.blow=max(0,(out.blow||0)-dt)
  // Driven off by the player it is his affair; it is fetched back later.
  if(ph.police.seat.car===a&&ph.police.seat.state!=='out'){if(!out.lost){out.lost=true;a.ai&&out.ai.free();for(const m of Object.values(out.riders)){const p=beside(m.inCar);Object.assign(m,p);m.seat=null;m.inCar=null}out.riders={};if(out.trip)out.trip.lost=out.trip.over=true;S.of('jalil')?.drop('chauffeur');out.busy=false;S.emit('shout',{who:'jalil',x:at().x,z:at().z});out.stolen?.()}return}
  if(out.lost){const p=at();if(hypot(p.x-s.p.x,p.z-s.p.z)>80){out.lost=false;place(garage());out.where='garage'}return}
  if(a.ai){out.ai.tick(dt);out.f.yaw=at().yaw}
 }
 out.at=at;out.garage=garage;out.enter=enter;out.leave=leave;out.beside=beside;out.exit=exit;out.begin=begin;out.ready=ready;out.drive=drive;out.home=home;out.park=park
 out.heard=d=>{if(!out.running||!out.a)return null;const p=at(),l=hypot(p.x-s.p.x,p.z-s.p.z);return l<d?{kind:'family',at:p,speed:abs(out.ai?.speed||0),d:l}:null}
 return out
}
