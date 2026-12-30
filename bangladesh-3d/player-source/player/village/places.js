// Finds, on the real ground, where the people of a neighbourhood can stand to
// fish, where they bathe, where a curtain fits beside the tubewell and where one
// talks by the road. `yield`s while it looks; the way itself comes from ways.js.
import {ponds} from '../../land.js'
import {byRoad,quiet} from '../school/plan.js'
import {homes as houses,stores} from '../../structures.js'
import {room as inner} from './household.js'
const {sin,cos,hypot,atan2,PI,min,abs}=Math
// In the kitchen: the hearth's pot off its middle, and where she squats before it.
const POT=.3,HEARTH=-.06
// Where one sits down on a mat: by the house, not by the road nor before a shop.
// The washing hangs across the yard at 4.44 m: nobody has it in his face.
export const under=(x,z)=>abs(z-4.44)>1.15||x<1.0||x>8.2
export const sits=(x,z)=>quiet(x,z)&&!stores.some(b=>hypot(b.matrix.elements[12]-x,b.matrix.elements[14]-z)<6.5)
export function*survey(par,{ways,bank,river,level,kids}){
 const {m,homes}=par,out={ponds:[],baths:new Map(),stoops:new Map(),yards:new Map(),gardens:[],tea:[],talks:[],booths:[]}
 const free=(x,z,y=level(x,z),r=.3)=>[[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([a,b])=>ways.level(Math.round((x+a)*2),Math.round((z+b)*2),y,.35)>=0)
 function*route(from,to,most=70){const j=ways.ask({x:from[0],y:level(from[0],from[1]),z:from[1]},{x:to[0],y:level(to[0],to[1]),z:to[1]},{most});let n=0;while(!j.done){if(++n>900){j.dead=true;return null}yield 'wait'}return j.way?.whole?j.way.points.map(p=>[p.x,p.z]):null}
 if(!homes.length)return out
 // The rooms they live in.
 for(const b of homes){const f=houses.find(h=>h.id===b.id)?.floors[0],e=f?.matrix.elements;if(e)b.room=inner({x:e[12],z:e[14],a:b.a},f.room.at(-1),kids?.has(b.id))}
 const mid=homes.reduce((s,h)=>[s[0]+h.gate[0]/homes.length,s[1]+h.gate[1]/homes.length],[0,0])
 // ---- water: its shore as a row of points, each with the way to the water ----
 const shores=[...ponds.map(([x,z,w,h],i)=>({id:'pond'+i,x,z,d:hypot(x-mid[0],z-mid[1]),ring:()=>{const l=[],n=Math.round((w+h)*1.9);for(let i=0;i<n;i++){const a=i/n*2*PI,s=sin(a),c=cos(a);let lo=0,hi=(w+h);for(let k=0;k<18;k++){const q=(lo+hi)/2;bank(x+s*q,z+c*q)<3?lo=q:hi=q}l.push([x+s*lo,z+c*lo,-s,-c])}return l}})),
  ...[mid[1]-90,mid[1]-30,mid[1]+30,mid[1]+90].map((z0,i)=>{const side=mid[0]<river(z0)?-1:1;return {id:'river'+i,river:true,x:river(z0),z:z0,d:hypot(river(z0)-mid[0],z0-mid[1])-8,ring:()=>{const l=[];for(let k=-10;k<=10;k++){const z=z0+k*1.5;let lo=0,hi=60;for(let q=0;q<18;q++){const u=(lo+hi)/2;bank(river(z)+side*u,z)<3?lo=u:hi=u}l.push([river(z)+side*lo,z,-side,0])}return l}}})]
  .filter(p=>p.d<230).sort((a,b)=>a.d-b.d)
 for(const s of shores){
  if(out.ponds.length>=3)break;yield
  const ring=s.ring(),road=byRoad([s.x,s.z],[s.x+.1,s.z])?.[0];if(!road)continue
  const order=ring.map((p,i)=>({i,d:hypot(p[0]-road[0],p[1]-road[1])})).filter(e=>free(ring[e.i][0],ring[e.i][1])).sort((a,b)=>a.d-b.d);if(order.length<8||order[0].d>70){continue}
  const hub=order[0].i,h=ring[hub],way=yield*route(road,h);if(!way){continue}
  // Along the bank from there, both ways, as far as nothing is in the way.
  const n=ring.length,spots=[];for(const dir of [1,-1]){const trail=[[h[0],h[1]]];for(let k=dir>0?0:1;k<(s.river?11:n/2);k++){const p=ring[s.river?hub+dir*k:((hub+dir*k)%n+n)%n];if(!p||!free(p[0],p[1])||k&&ways.line(trail.at(-1)[0],trail.at(-1)[1],level(...trail.at(-1)),p[0],p[1])===null)break;if(k)trail.push([p[0],p[1]]);spots.push({p,k:k*dir,back:[...trail].reverse()})}}
  spots.sort((a,b)=>a.k-b.k);if(spots.length<8){continue}
  const away=[...way].reverse(),make=(q,depth,step=0)=>{const [x,z,u,v]=q.p;return {key:s.id,p:[x+u*step,z+v*step,NaN,atan2(u,v)],out:[...(step?[[x,z]]:[]),...q.back.slice(1),...away,[road[0],road[1]]],water:[x+u*depth,z+v*depth]}}
  const pick=(a,b)=>spots.filter((_,i)=>i>=a*spots.length&&i<b*spots.length),every=(l,k)=>l.filter((_,i)=>i%k===0)
  // Fishermen at the two ends of it, those who bathe in the middle.
  const wade=q=>{for(let d=1;d<9;d+=.15){const y=level(q.p[0]+q.p[2]*d,q.p[1]+q.p[3]*d);if(y<-.62)return y>-1.15?d:0}return 0}
  const fish=pick(0,.40),cast=pick(.70,1),baths=every(pick(.44,.66),2).map(q=>({q,d:wade(q)})).filter(e=>e.d)
  out.ponds.push({id:s.id,river:!!s.river,x:s.x,z:s.z,stands:every(fish,3).slice(0,6).map(q=>make(q,5.6,1.95)),casts:every(cast.slice(1),4).slice(0,2).map(q=>make(q,7.8,2.1)),waters:baths.slice(0,5).map(({q,d})=>make(q,d+2,d))})
 }
 // ---- the yard before each house ------------------------------------------------
 for(const b of homes){
  yield;const at=(x,z)=>[b.x+x*cos(b.a)+z*sin(b.a),b.z-x*sin(b.a)+z*cos(b.a)],near=b.front+1.4,from=at(0,near)
  const seen=(x,z)=>{const p=at(x,z);return free(p[0],p[1])&&ways.line(from[0],from[1],level(...from),p[0],p[1])!==null}
  const [man,woman]=[-1,1].map(s=>{for(const x of [2.3,2.9,1.7,3.6])for(const z of [2.2,3,1.6,3.8])if(seen(s*x,b.front+z)&&under(s*x,b.front+z)&&sits(...at(s*x,b.front+z)))return {key:b.id,yard:true,p:[...at(s*x,b.front+z),NaN,b.a+(s>0?-.7:.7)],out:[from]};return null})
  if(man&&woman)out.stoops.set(b.id,{man,woman})
  // Where she cooks and washes up, where she sweeps, and a bed of vegetables.
  if(!out.yards.has(b.id)){
   const room=(x,z,r)=>{const p=at(x,z);return seen(x,z)&&free(p[0],p[1],level(...p),r)},turned=(x,z,a)=>[...at(x,z),NaN,b.a+a],dry=(x,z)=>abs(z-4.44)>.8||x<1.5||x>7.9,kept=[man,woman].filter(Boolean).map(q=>q.p),clear=(x,z,d)=>kept.every(q=>hypot(q[0]-at(x,z)[0],q[1]-at(x,z)[1])>d),y={}
   const work=(name,d)=>{for(const s of [1,-1])for(const x of [3.6,4.3,5,2.9])for(const z of [1.5,2.3,3.1,3.9,5.4,6.2]){const X=s*x,Z=b.front+z,f=X+s*d;if(y[name]||!dry(X,Z)||!dry(f,Z)||!room(X,Z,.35)||!room(f,Z,.45)||!clear(X,Z,1.2)||!clear(f,Z,1.0))continue;y[name]={key:b.id,yard:true,p:turned(X,Z,s*PI/2),out:[from],thing:[...at(f,Z),b.a-s*PI/2]};kept.push(at(X,Z),at(f,Z));return}}
   work('dishes',.52)
   // She cooks where the hearth is: under the roof of the kitchen beside the house.
   const [kx,kz]=b.front>2?[5.3,-5.7]:[6.1,-2.4],step=at(kx+POT,kz+1.75);if(free(...step)){const way=yield*route(from,step,34);if(way)y.cook={key:b.id,yard:true,p:[...at(kx+POT-.28,kz+HEARTH),2.14,b.a+2.54],out:[step,...way.reverse(),from],thing:[...at(kx+POT,kz-.47),b.a,2.18]}}
   y.sweep=[[-1.6,1.5],[-.5,2.3],[.7,1.6],[1.7,2.5],[.6,3.4],[-.9,3.6]].filter(([x,z])=>room(x,b.front+z,.3)).map(([x,z],i)=>({key:b.id,yard:true,p:turned(x,b.front+z,(i%2?.6:-.6)),out:[from]}));out.yards.set(b.id,y)
   if(out.gardens.length<6)search:for(const s of [1,-1])for(const x of [4.6,5.6,6.6,7.6])for(const z of [6.5,5,8,3.5,-1]){const X=s*x,Z=b.front+z;let good=clear(X,Z,2.6);for(let i=-1;i<=1&&good;i++)for(let j=-2;j<=2&&good;j++)good=free(...at(X+i*1.25,Z+j*.9),level(...at(X,Z)),.25);if(!good||!seen(X-s*1.6,Z))continue
    out.gardens.push({home:b.id,x:at(X,Z)[0],z:at(X,Z)[1],a:b.a,work:[-1,1].map(k=>({key:b.id,yard:true,p:turned(X-s*1.42,Z+k*.95,s*PI/2),out:[at(X-s*1.6,Z),from]}))});break search}
  }
  if(!par.people.some(a=>a.role==='woman'&&a.home===b)||out.baths.has(b.id))continue
  // A curtain of cloth on four poles by the tubewell, where there is room for it.
  const well=b.near&&b.front>2?[5.63,4.58]:[-5.67,4.3];let best=null
  for(let x=-8;x<=8;x+=.5)for(let z=-3;z<=9;z+=.5){const [X,Z]=at(x,z),d=hypot(x-well[0],z-well[1]);if(d<1.3||d>6||abs(x)<1.6&&z>0||best&&d>=best.d)continue;const y=level(X,Z);let ok=true;for(let i=-1;i<=1&&ok;i++)for(let j=-1;j<=1&&ok;j++)ok=free(X+i*.85,Z+j*.85,y,.2);if(ok)best={d,x,z,X,Z}}
  if(!best)continue
  const face=b.a+(best.x>0?-PI/2:PI/2),door=[best.X+1.55*sin(face),best.Z+1.55*cos(face)],way=free(...door)&&(yield*route(from,door,24));if(!way)continue
  const booth={x:best.X,z:best.Z,a:face,home:b.id,tone:(b.n||0)%5};out.booths.push(booth)
  out.baths.set(b.id,{booth,at:{key:b.id,yard:true,p:[best.X,best.Z,NaN,face+PI],out:[door,...way.reverse(),from]}})
 }
 // ---- the benches of the shops and tea stalls near by, for the evening ------------
 for(const b of stores.map(b=>({b,d:hypot(b.matrix.elements[12]-mid[0],b.matrix.elements[14]-mid[1])-(b.type===1?45:0)})).sort((p,q)=>p.d-q.d).map(e=>e.b)){
  if(out.tea.length>=9)break;const e=b.matrix.elements;if(hypot(e[12]-m.x,e[14]-m.z)>170||!b.benches.length)continue;yield
  const at=(x,z)=>[e[0]*x+e[8]*z+e[12],e[2]*x+e[10]*z+e[14]],w=byRoad(at(0,5),at(0,5.1))?.[0],front=at(0,3.4);if(!w||hypot(w[0]-front[0],w[1]-front[1])>16)continue
  for(const q of b.benches.slice(0,4)){if(q.chair)continue;const step=[q.x+.62*sin(q.a),q.z+.62*cos(q.a)];if(!free(step[0],step[1],level(...step),.15))continue;const way=yield*route(step,[w[0],w[1]],26);if(!way)continue;const k=q.clone().applyMatrix4(b.inverse).z<0?-.3:-.36;out.tea.push({key:b.id,p:[q.x+k*cos(q.a),q.z-k*sin(q.a),q.y-.445,q.a],out:[step,...way.slice(1)],shop:b.id})}
 }
 // The bench on the veranda, where the neighbours look in.
 for(const b of homes){
  const h=houses.find(h=>h.id===b.id);if(!h)continue;yield;const from=[b.x+(b.front+1.4)*sin(b.a),b.z+(b.front+1.4)*cos(b.a)]
  for(const q of h.benches.slice(0,2)){const step=[q.x+.62*sin(q.a),q.z+.62*cos(q.a)],y=ways.level(Math.round(step[0]*2),Math.round(step[1]*2),q.y-.45,.35);if(!(y>=0))continue
   for(const k of [-.36,.36])out.tea.push({key:b.id,yard:true,p:[q.x+k*cos(q.a),q.z-k*sin(q.a),q.y-.445,q.a],out:[step,from],shop:b.id,veranda:true})}
 }
 // ---- where one meets, by the roads between the houses and the mosque -------------
 let g=0;for(const b of homes.slice(0,9)){
  yield;const w=byRoad(b.gate,m.walk);if(!w)continue
  for(const f of [.3,.7]){const i=Math.max(1,Math.floor(w.length*f)),[x0,z0]=w[i-1],[x1,z1,wd]=w[i]||w.at(-1),l=hypot(x1-x0,z1-z0);if(l<4)continue
   for(const side of [1,-1]){const c=[x0+(x1-x0)*.5+(z1-z0)/l*side*(wd/2+1.25),z0+(z1-z0)*.5-(x1-x0)/l*side*(wd/2+1.25)];if(out.talks.some(t=>hypot(t.p[0]-c[0],t.p[1]-c[1])<9))continue
    const a=b.a+f*4,pts=[0,1,2].map(k=>[c[0]+.62*sin(a+k*2.1),c[1]+.62*cos(a+k*2.1),NaN,a+k*2.1+PI]);if(!pts.every(p=>free(p[0],p[1])))continue
    const r=[x0+(x1-x0)*.5,z0+(z1-z0)*.5];if(ways.line(...r,level(...r),c[0],c[1])===null)continue
    g++;for(const p of pts)out.talks.push({key:'talk'+g,group:g,p,out:[r]});break}}
 }
 return out
}
