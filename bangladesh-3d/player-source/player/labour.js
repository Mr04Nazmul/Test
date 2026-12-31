// Those who live here and are not at a counter have something to carry: sacks,
// baskets, for the women the water jar. What lies at one end of their way is
// taken to the other piece by piece, and when all of it is there, back again.
// Nothing comes from nowhere: it is on his head, or it lies where he put it.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {onRoad} from './school/plan.js'
const {sin,cos,hypot,atan2,abs}=Math,V=T.Vector3
const NEVER=/hujur|harun|kader|kabir|nasima|jobbar|rokeya/
const tint=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,k=new T.Color(c),a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
let shapes=null
function make(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide}),lathe=(p,c)=>tint(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),20),c)
 const sack=new T.SphereGeometry(1,16,12),p=sack.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=v=>Math.sign(v)*Math.abs(v)**.62;p.setXYZ(i,s(x)*.31+.012*sin(z*19+y*7),s(y)*.115+.115-.012*cos(x*9),s(z)*.19+.010*sin(x*23))}sack.computeVertexNormals()
 const greens=[...Array(26)].map((_,i)=>{const a=i*2.4,r=.21*Math.sqrt((i+.5)/26);return tint(new T.SphereGeometry(.052+.012*sin(i*5),7,5).scale(1,.8,1).translate(r*cos(a),.17+.05*(1-r/.21)+.012*sin(i*3),r*sin(a)),['#5d8a35','#6fa040','#8a3f63','#4b7a30','#c9512e'][i%5])})
 return {mat,sack:mergeGeometries([tint(sack,'#c2ab7d'),tint(new T.BoxGeometry(.05,.03,.12).translate(.325,.12,0),'#8d7a52')]),basket:mergeGeometries([lathe([[0,0],[.17,0],[.21,.06],[.25,.16],[.262,.175],[.25,.18],[.20,.07],[0,.02]],'#a98448'),...greens]),
  jar:mergeGeometries([lathe([[0,0],[.075,.004],[.14,.07],[.158,.14],[.14,.21],[.075,.265],[.055,.29],[.062,.315],[.092,.335],[.088,.342],[.050,.315],[.045,.29]],'#b9bfc4')])}
}
const REACH=.6,LIFT=1.05,SET=.85
export function labour({scene,s,ph,residents,floor}){
 const lady=a=>a.appearance===2||a.appearance===4
 const fit=a=>!a.police&&!a.keeper&&!a.pick&&a.bx!==undefined&&a.follow===undefined&&!(NEVER.test(a.figure)&&/^\d\d-[A-Z]/.test(a.id))&&hypot(a.bx-a.x,a.bz-a.z)>3.5&&a.role!=='রিকশাচালক'
 const end=(a,k)=>k?[a.bx,a.bz]:[a.x,a.z]
 const under=(x,y,z,r=.3)=>!!ph.danger?.over(x,y,z,r)
 // Out of his arms and onto the ground. What he bears no longer knows of it:
 // letting go it would else take it along once more.
 function drop(a,w,x,z){const o=w.on,from=o.parent?o.getWorldPosition(new V()):null;w.on=w.step=null;if(w.meet)w.meet.thing=null;scene.add(o);o.scale.setScalar(1);const y=floor(x,z,w.y);if(from&&hypot(from.x-x,from.y-y,from.z-z)>.2){falling.push({o,from,to:new V(x,y,z),t:0});o.position.copy(from)}else o.position.set(x,y,z);o.rotation.set(0,a.model?.rotation.y??0,0);o.visible=true;if(a.acting?.id===w.act)a.acting.stop()}
 // Beside the way and not in it, not under a car, and no two in one place.
 function heap(a,w,k){
  const [x,z]=end(a,k),[u,v]=end(a,1-k),l=hypot(x-u,z-v)||1,fx=(x-u)/l,fz=(z-v)/l;let last=null
  for(const d of [.85,-.85,1.4,-1.4,2.1,-2.1,2.9,-2.9])for(let n=0;n<4;n++){
   const g=.1+.6*n,X=x+fz*d+fx*g,Z=z-fx*d+fz*g;if(w.items.some(i=>i.o!==w.on&&hypot(i.o.position.x-X,i.o.position.z-Z)<.58))continue
   last??=[X,Z];const y=floor(X,Z,w.y);if(onRoad(X,Z)||abs(y-w.y)>.5||under(X,y,Z)||ph.ways?.free&&!ph.ways.free(X,Z,y))continue
   return [X,Z]
  }
  return last||[x+fz*.85,z-fx*.85]
 }
 function begin(a){
  shapes??=make();const act=lady(a)?'jar':'load',kind=lady(a)?'jar':a.i%2?'sack':'basket',w={act,from:0,items:[],on:null,was:a.toward,y:0,step:null,meet:null};const p=a.body.translation();w.y=p.y-a.h/2
  for(let k=0;k<(act==='jar'?2:3);k++){const [x,z]=heap(a,w,0),o=new T.Mesh(shapes[kind],shapes.mat);o.castShadow=o.receiveShadow=true;o.name='burden';o.position.set(x,floor(x,z,w.y),z);o.rotation.y=k*1.3+a.i;scene.add(o);w.items.push({o,at:0})}
  return w
 }
 const over=(a)=>{if(!a.work)return;for(const {o} of a.work.items)o.removeFromParent();a.work=null}
 const able=a=>!a.fall&&!a.away&&!a.quarrel&&!(a.angry>0)&&!a.meet&&!a.aboard&&!a.duty
 const falling=[]
 // What stands on the ground has a body: his feet go round it and not into it.
 // Takes from a step what would lead in, and lets him out who is in it.
 function keepOut(p,d){
  for(const a of residents){
   const w=a.work;if(!w||abs(a.x-p.x)+abs(a.z-p.z)>60&&abs(a.bx-p.x)+abs(a.bz-p.z)>60)continue
   for(const {o} of w.items){
    if(o===w.on||o.parent!==scene)continue
    const q=o.position,R=w.act==='jar'?.40:.47;if(abs(q.y-p.y)>.45)continue
    const x=p.x+d.x-q.x,z=p.z+d.z-q.z,l=hypot(x,z);if(l>=R)continue
    const k=Math.min(R-l,.035+hypot(d.x,d.z)),u=l||1;d.x+=(l?x/u:1)*k;d.z+=z/u*k
   }
  }
 }
 function tick(dt){
  for(let i=falling.length;i--;){const q=falling[i];q.t+=dt;const k=Math.min(1,q.t/.42);if(q.o.parent!==scene||k===1){if(q.o.parent===scene)q.o.position.copy(q.to);falling.splice(i,1);continue}q.o.position.lerpVectors(q.from,q.to,k);q.o.position.y=q.from.y+(q.to.y-q.from.y)*k*k}
  for(const a of residents){
   if(!a.model){if(a.work)over(a);continue}
   if(!fit(a)||a.goal||a.day&&a.day.at!=='work'){if(a.work&&!a.work.on){a.work.step=null;if(hypot(a.x-s.p.x,a.z-s.p.z)>14||a.goal||a.day?.at!=='work')over(a)}else if(a.work)drop(a,a.work,...spotOf(a));continue}
   const w=a.work??=begin(a),free=able(a)
   // Whatever comes between: it falls to the ground where he is.
   if(w.on&&(!free||a.acting?.id!==w.act||a.acting.leaving)){const it=w.items.find(i=>i.o===w.on);it.lost=true;drop(a,w,...spotOf(a));continue}
   if(!free){w.step=null;continue}
   if(w.step)continue
   if(a.pause>3.4&&a.pause<20)a.pause=1.4+a.i%3*.7
   if(w.was===a.toward)continue
   // He has come to an end and turns round: `here` is where he stands.
   const here=a.toward?0:1
   if(w.on){w.was=a.toward;const at=heap(a,w,here);w.step={k:'put',at,here,t:0};continue}
   if(here!==w.from||a.acting?.id){w.was=a.toward;continue}
   const it=w.items.filter(i=>(i.at===here||i.lost)&&!under(i.o.position.x,i.o.position.y,i.o.position.z)).pop();w.was=a.toward
   if(!it){if(!w.items.some(i=>i.at===here||i.lost))w.from=1-here;continue}
   w.step={k:'take',it,at:[it.o.position.x,it.o.position.z],here,t:0}
  }
 }
 // The few steps to it, and down to it: he takes it up from where it lies, and
 // lays it where it is to lie, with his own hands.
 function step(a,p,dt){
  const w=a.work,q=w?.step;if(!q||!able(a))return null
  const x=q.at[0]-p.x,z=q.at[1]-p.z,d=hypot(x,z),stay={yaw:q.yaw??(q.yaw=atan2(x,z)),face:false,go:false,dx:0,dz:0,free:false};q.t+=dt
  if(q.busy){
   if(q.t<q.busy)return stay
   if(q.k==='put'){const it=w.items.find(i=>i.o===w.on);w.step=null;if(!it)return null;drop(a,w,...q.at);it.at=q.here;it.lost=false;if(w.items.every(i=>i.at===q.here))w.from=q.here}
   w.step=null;return null
  }
  q.yaw=null
  // Somebody stands in his way to it, or a car: he lets it be, or puts it down here.
  if(q.t>9){w.step=null;if(q.k==='put'){const it=w.items.find(i=>i.o===w.on);it.lost=true;drop(a,w,...spotOf(a))}return null}
  if(d>REACH)return {face:false,go:true,dx:x,dz:z,free:false,pace:.95}
  q.yaw=atan2(x,z);stay.yaw=q.yaw
  if(abs(atan2(sin(q.yaw-a.model.rotation.y),cos(q.yaw-a.model.rotation.y)))>.22||hypot(a.vx,a.vz)>.12){if(d<.42)return {yaw:q.yaw,face:false,go:false,dx:0,dz:0,free:false,push:{x:-x/(d||1)*.5,z:-z/(d||1)*.5}};return stay}
  q.t=0
  if(q.k==='take'){
   const {it}=q,o=it.o;if(a.acting?.id)return stay
   w.meet={thing:o,from:o.position.clone(),turn:o.rotation.y};if(!a.acting?.start(w.act,w.meet)){w.step=null;return null}
   it.lost=false;it.at=-1;w.on=o;q.busy=LIFT
  }else{w.meet.to=new V(q.at[0],floor(q.at[0],q.at[1],w.y),q.at[1]);w.meet.down=0;w.meet.span=SET;q.busy=SET}
  return stay
 }
 const spotOf=a=>{const p=a.body.translation(),y=a.model.rotation.y;return [p.x+.55*sin(y),p.z+.55*cos(y)]}
 ph.keepOut=keepOut
 return {tick,step,fit}
}
