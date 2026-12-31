// Those who live here and are not at a counter have something to carry: sacks,
// baskets, for the women the water jar. What lies at one end of their way is
// taken to the other piece by piece, and when all of it is there, back again.
// Nothing comes from nowhere: it is on his head, or it lies where he put it.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {onRoad} from './school/plan.js'
const {sin,cos,hypot,atan2,PI}=Math,V=T.Vector3
const NEVER=/hujur|harun|kader|kabir|nasima|jobbar|rokeya|kashem|idris|kohinur|lipi|poly|arif|foyez|nitai/
const tint=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,k=new T.Color(c),a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
let shapes=null
function make(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide}),lathe=(p,c)=>tint(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),20),c)
 const sack=new T.SphereGeometry(1,16,12),p=sack.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=v=>Math.sign(v)*Math.abs(v)**.62;p.setXYZ(i,s(x)*.31+.012*sin(z*19+y*7),s(y)*.115+.115-.012*cos(x*9),s(z)*.19+.010*sin(x*23))}sack.computeVertexNormals()
 const greens=[...Array(26)].map((_,i)=>{const a=i*2.4,r=.21*Math.sqrt((i+.5)/26);return tint(new T.SphereGeometry(.052+.012*sin(i*5),7,5).scale(1,.8,1).translate(r*cos(a),.17+.05*(1-r/.21)+.012*sin(i*3),r*sin(a)),['#5d8a35','#6fa040','#8a3f63','#4b7a30','#c9512e'][i%5])})
 return {mat,sack:mergeGeometries([tint(sack,'#c2ab7d'),tint(new T.BoxGeometry(.05,.03,.12).translate(.325,.12,0),'#8d7a52')]),basket:mergeGeometries([lathe([[0,0],[.17,0],[.21,.06],[.25,.16],[.262,.175],[.25,.18],[.20,.07],[0,.02]],'#a98448'),...greens]),
  jar:mergeGeometries([lathe([[0,0],[.075,.004],[.14,.07],[.158,.14],[.14,.21],[.075,.265],[.055,.29],[.062,.315],[.092,.335],[.088,.342],[.050,.315],[.045,.29]],'#b9bfc4')])}
}
export function labour({scene,s,residents,floor}){
 const lady=a=>a.appearance===2||a.appearance===4
 const fit=a=>!a.police&&!a.keeper&&!a.pick&&a.bx!==undefined&&a.follow===undefined&&!(NEVER.test(a.figure)&&/^\d\d-[A-Z]/.test(a.id))&&hypot(a.bx-a.x,a.bz-a.z)>3.5&&a.role!=='রিকশাচালক'
 const end=(a,k)=>k?[a.bx,a.bz]:[a.x,a.z]
 function drop(a,w,x,z){const o=w.on;w.on=null;scene.add(o);o.scale.setScalar(1);o.position.set(x,floor(x,z,w.y),z);o.rotation.set(0,w.turn+=1.3,0);o.visible=true;if(a.acting?.id===w.act)a.acting.stop()}
 // Beside the way, not in it.
 const heap=(a,k,n)=>{const [x,z]=end(a,k),[u,v]=end(a,1-k),l=hypot(x-u,z-v)||1,fx=(x-u)/l,fz=(z-v)/l;let side=.85;for(const d of [.85,-.85,1.4,-1.4,2.1,-2.1,2.9,-2.9])if(!onRoad(x+fz*d,z-fx*d)){side=d;break}return [x+fz*side+fx*(.1+.42*n),z-fx*side+fz*(.1+.42*n)]}
 function begin(a){
  shapes??=make();const act=lady(a)?'jar':'load',kind=lady(a)?'jar':a.i%2?'sack':'basket',w={act,from:0,items:[],on:null,was:a.toward,turn:a.i,y:0};const p=a.body.translation();w.y=p.y-a.h/2
  for(let k=0;k<(act==='jar'?2:3);k++){const o=new T.Mesh(shapes[kind],shapes.mat);o.castShadow=o.receiveShadow=true;o.name='burden';const [x,z]=heap(a,0,k);o.position.set(x,floor(x,z,w.y),z);o.rotation.y=k*1.3+a.i;scene.add(o);w.items.push({o,at:0})}
  w.from=0;return w
 }
 const over=(a)=>{if(!a.work)return;for(const {o} of a.work.items)o.removeFromParent();a.work=null}
 function tick(dt){
  for(const a of residents){
   if(!a.model){if(a.work)over(a);continue}
   if(!fit(a)||a.goal||a.day&&a.day.at!=='work'){if(a.work&&!a.work.on){if(hypot(a.x-s.p.x,a.z-s.p.z)>14||a.goal||a.day?.at!=='work')over(a)}else if(a.work)drop(a,a.work,...spotOf(a));continue}
   const w=a.work??=begin(a),free=!a.fall&&!a.away&&!a.quarrel&&!(a.angry>0)&&!a.meet&&!a.aboard&&!a.duty
   // Whatever comes between: it falls to the ground where he is.
   if(w.on&&(!free||a.acting?.id!==w.act||a.acting.leaving)){const it=w.items.find(i=>i.o===w.on);it.lost=true;drop(a,w,...spotOf(a));continue}
   if(a.pause>3.4&&a.pause<20&&free)a.pause=1.4+a.i%3*.7
   if(w.was===a.toward)continue
   // He has come to an end and turns round: `here` is where he stands.
   w.was=a.toward;const here=a.toward?0:1
   if(w.on){const it=w.items.find(i=>i.o===w.on),n=w.items.filter(i=>i!==it&&i.at===here&&!i.lost).length;drop(a,w,...heap(a,here,n));it.at=here;a.pause=Math.max(a.pause,.9);if(w.items.every(i=>i.at===here))w.from=here;continue}
   if(!free||here!==w.from||a.acting?.id)continue
   const it=w.items.filter(i=>i.at===here||i.lost).pop();if(!it){w.from=1-here;continue}
   it.lost=false;it.at=-1;w.on=it.o;const from=it.o.position.clone();it.o.removeFromParent();a.acting?.start(w.act,{thing:it.o,from});a.pause=Math.max(a.pause,1.2)
  }
 }
 const spotOf=a=>{const p=a.body.translation(),y=a.model.rotation.y;return [p.x+.55*sin(y),p.z+.55*cos(y)]}
 return {tick,fit}
}
