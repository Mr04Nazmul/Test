// Who goes where, when and how, for the 150 students and their teachers.
// Nothing here draws anything: every position follows from the day and the
// second of the day, so it can be checked without the game (check-school.mjs).
import {PLACES} from './sellers.js'
import layout from '../../layout.json' with {type:'json'}
import parcels from '../../parcels.json' with {type:'json'}
import alignments from '../../alignments.json' with {type:'json'}
const {sin,cos,hypot,abs,min,max,floor,ceil,round,atan2,PI,sqrt}=Math

import {DAY,T,clock} from './clock.js'
import {outer} from '../../land.js'
import grounds from '../../playgrounds.json' with {type:'json'}
import owners from '../../televisions.json' with {type:'json'}
import {KINDS,FIT,slots} from './games.js'
export {DAY,T,clock}

const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const shuffle=(list,r)=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

// ---- the school ------------------------------------------------------------
// Local metres from the front of the old building, +z towards the gate.
const plot=layout.buildings.find(b=>b.type==='secondary')
export const SCHOOL={x:plot.x,z:plot.z-26,gate:plot.depth/2-1+26,half:plot.width/2-1}
export const at=(x,z)=>[SCHOOL.x+x,SCHOOL.z+z]
export const LOW=2.32,HIGH=6.045,WING=-27
// Rooms with a blackboard: five downstairs, six upstairs, two in the new wing.
const BN='০১২৩৪৫৬৭৮৯';export const bangla=n=>String(n).replace(/\d/g,d=>BN[d])
const names=[[6,'ক'],[6,'খ'],[6,'গ'],[7,'ক'],[7,'খ'],[7,'গ'],[7,'ঘ'],[8,'ক'],[8,'খ'],[9,'ক'],[9,'খ'],[10,'ক'],[10,'খ']]
export const rooms=[
 ...[WING-3,WING+3].map(x=>({x,wing:true,y:LOW,base:2.32})),
 ...[1,2,3,4,5].map(k=>({x:-15+6*k,y:LOW,base:2.32})),
 ...[0,1,2,3,4,5].map(k=>({x:-15+6*k,up:true,y:HIGH,base:5.92})),
].map((r,i)=>({...r,i,grade:names[i][0],section:names[i][1],name:bangla(names[i][0])+'ম '+names[i][1]}))
// Two to a bench, three rows on either side of the aisle.
export const seats=rooms.flatMap(r=>[0,1,2].flatMap(j=>[-1,1].flatMap(s=>[-.42,.42].map(q=>({
 room:r.i,row:j,side:s,x:r.x+s*1.51+q,z:-.93+1.12*j+.47,y:r.base+.4825,inner:q*s<0})))))
export const GOAL={x:15,z:44,wide:3,high:2.45},PITCH={x:15,z0:35,z1:53}

// ---- roads -----------------------------------------------------------------
const roads=layout.roads.map(r=>({...r,points:alignments[r.id]||r.points}))
// Corners and the stretches between them.
function net(){
 const nodes=[],lookup=new Map(),links=[]
 const node=(x,z)=>{const k=round(x*5)+','+round(z*5);if(!lookup.has(k)){lookup.set(k,nodes.length);nodes.push([x,z]);links.push([])}return lookup.get(k)}
 const join=(a,b,w)=>{if(a===b)return;const l=hypot(nodes[a][0]-nodes[b][0],nodes[a][1]-nodes[b][1]);links[a].push([b,l,w]);links[b].push([a,l,w])}
 return {nodes,links,node,join}
}
const pieces=roads=>roads.flatMap(r=>r.points.slice(1).map((b,i)=>({a:r.points[i],b,w:r.width,road:r.id,cuts:[0,1]})))
const foot=(s,x,z)=>{const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=max(0,min(1,((x-s.a[0])*dx+(z-s.a[1])*dz)/(dx*dx+dz*dz||1)));return {t,x:s.a[0]+dx*t,z:s.a[1]+dz*t,d:hypot(x-s.a[0]-dx*t,z-s.a[1]-dz*t)}}
function cross(spans){
 for(const s of spans){s.x0=min(s.a[0],s.b[0])-6;s.x1=max(s.a[0],s.b[0])+6;s.z0=min(s.a[1],s.b[1])-6;s.z1=max(s.a[1],s.b[1])+6}
 const list=[...spans].sort((a,b)=>a.x0-b.x0),wide=max(...spans.map(s=>s.x1-s.x0)),near=s=>{let i=0,j=list.length;while(i<j){const m=i+j>>1;list[m].x0<s.x0-wide?i=m+1:j=m}const out=[];for(;i<list.length&&list[i].x0<s.x1;i++){const o=list[i];if(o.x1>s.x0&&o.z0<s.z1&&o.z1>s.z0)out.push(o)}return out}
 for(const s of spans)for(const o of near(s)){
 if(o===s||o.road===s.road)continue
 // Roads cross, or one ends on the other.
 for(const p of [o.a,o.b]){const f=foot(s,...p);if(f.d<o.w/2+.6)s.cuts.push(f.t),(o.joins??=[]).push([p,[f.x,f.z]])}
 const x1=s.a[0],z1=s.a[1],dx=s.b[0]-x1,dz=s.b[1]-z1,ex=o.b[0]-o.a[0],ez=o.b[1]-o.a[1],c=dx*ez-dz*ex
 if(abs(c)<1e-6)continue
 const t=((o.a[0]-x1)*ez-(o.a[1]-z1)*ex)/c,u=((o.a[0]-x1)*dz-(o.a[1]-z1)*dx)/c
 if(t>=0&&t<=1&&u>=0&&u<=1)s.cuts.push(t)
}return spans}
function knit(spans,{node,join}){for(const s of spans){
 const list=[...new Set(s.cuts.map(t=>+t.toFixed(6)))].sort((a,b)=>a-b).map(t=>node(s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t))
 for(let i=1;i<list.length;i++)join(list[i-1],list[i],s.w)
 for(const [p,q] of s.joins||[])join(node(...p),node(...q),s.w)
}}
const town=net(),{nodes,links,node}=town,spans=cross(pieces(roads))
// A door leads to the nearest point of the road it was laid out to.
function hook([x,z]){let best=null;for(const s of spans){const f=foot(s,x,z);if(!best||f.d<best.d-.01)best={...f,s}}best.s.cuts.push(best.t);return [best.x,best.z]}

const spot=(b,x,z)=>[b.x+x*cos(b.a)+z*sin(b.a),b.z-x*sin(b.a)+z*cos(b.a)]
export const sites=[
 ...layout.buildings.filter(b=>b.type==='home').map((b,i)=>({id:b.id,x:b.x,z:b.z,a:b.rotation*PI/180,n:i,front:2.9,access:b.access})),
 ...parcels.sites.filter(b=>b.kind==='home').map(b=>({id:b.id,x:b.x,z:b.z,a:b.a,n:b.variant,front:.7,access:b.access})),
]
for(const b of sites){b.door=spot(b,0,b.front);b.gate=b.access[0];b.road=hook(b.access[1])}
// Where they play when school is over.
export const playgrounds=grounds.map((p,i)=>({...p,i,road:hook(p.road)}))
const gate=at(0,SCHOOL.gate),mouth=hook(at(0,83))
knit(spans,town)
function reach(root,most=Infinity){const far=nodes.map(()=>Infinity),via=[];far[root]=0;const open=new Set([root]);while(open.size){let i=-1;for(const j of open)if(i<0||far[j]<far[i])i=j;open.delete(i);if(far[i]>most)break;for(const [j,l,w] of links[i])if(far[i]+l<far[j]-1e-9){far[j]=far[i]+l;via[j]=[i,w];open.add(j)}}return {far,via,root}}
const root=node(...mouth),{far,via}=reach(root)
for(const p of playgrounds)p.node=node(...p.road)
const ways_=new Map(),toward=p=>ways_.get(p)||ways_.set(p,reach(p.node,330)).get(p)
// Road corners from a node to a playground.
function path_(from,p){const {via,root}=toward(p),out=[];let i=from,w=via[i]?.[1]||3;out.push([...nodes[i],w]);while(i!==root){const [j,k]=via[i];out.push([...nodes[j],k]);i=j}return out}
for(const b of sites){b.node=node(...b.road);b.far=far[b.node]+hypot(b.gate[0]-b.road[0],b.gate[1]-b.road[1])}
// The few houses with a television. It stands on the veranda, beside the door;
// those who watch sit in the yard before it.
export const televisions=owners.map((id,i)=>{const b=sites.find(b=>b.id===id),s=(x,z)=>spot(b,x,b.front+z);return {kind:'tv',i,id,node:b.node,road:b.road,gate:b.gate,at:s(1.6,2.9),face:b.a+PI,tv:[...s(1.75,.62),2.31,b.a],lamp:[...s(2.85,1.2),2.31],mast:[...s(4.02,-.4),2]}})
// From a home's stretch of road to the school: [x, z, road width] corners.
function streets(b){const out=[];let i=b.node,w=via[i]?.[1]||3;out.push([...nodes[i],w]);while(i!==root){const [j,k]=via[i];out.push([...nodes[j],k]);i=j}return out}

// The way by road from one place to another, for the police: road corners from
// the point of the road nearest to `from` to the one nearest to `to`. They know
// the roads of the whole land, which nobody at the school has to.
let land,lanes
function all(){
 if(!land){knit(cross(pieces([...roads,...outer.roads])),land=net())
  // Each stretch by squares of 16 m, so that a question about one place is quick.
  lanes=new Map();land.links.forEach((l,i)=>{for(const [j,,w] of l)if(j>i){const a=land.nodes[i],b=land.nodes[j],s=[a[0],a[1],b[0]-a[0],b[1]-a[1],w],r=max(.5,w/2)
   for(let u=Math.floor((min(a[0],b[0])-r)/16);u<=Math.floor((max(a[0],b[0])+r)/16);u++)for(let v=Math.floor((min(a[1],b[1])-r)/16);v<=Math.floor((max(a[1],b[1])+r)/16);v++){const k=u*4096+v;(lanes.get(k)||lanes.set(k,[]).get(k)).push(s)}}})}
 return land
}
const beside=(s,x,z)=>{const t=max(0,min(1,((x-s[0])*s[2]+(z-s[1])*s[3])/(s[2]*s[2]+s[3]*s[3]||1)));return hypot(x-s[0]-s[2]*t,z-s[1]-s[3]*t)}
// How far from the middle of the nearest road, less half its width.
export function offRoad(x,z){const {nodes,links}=all();let d=1e9;links.forEach((l,i)=>{for(const [j,,w] of l)if(j>i){const a=nodes[i],b=nodes[j];d=min(d,beside([a[0],a[1],b[0]-a[0],b[1]-a[1]],x,z)-w/2)}});return d}
// Well on a road.
export function onRoad(x,z){all();return (lanes.get(Math.floor(x/16)*4096+Math.floor(z/16))||[]).some(s=>beside(s,x,z)<=max(.5,s[4]/2-.4))}
// The nearest place on any road. All stretches lie in one row of numbers, and
// what was asked before is remembered: the gates and doors are always the same.
let row=null;const asked=new Map()
// A quiet spot to sit: so far from every road that nothing brushes past.
export const quiet=(x,z,r=2)=>!onRoad(x,z)&&[0,1,2,3,4,5,6,7].every(i=>!onRoad(x+r*Math.sin(i*Math.PI/4),z+r*Math.cos(i*Math.PI/4)))
function nearRoad([x,z]){
 const id=x+','+z,old=asked.get(id);if(old!==undefined)return old
 if(!row){const l=[];land.links.forEach((e,i)=>{for(const [j,len,w] of e)if(j>i){const a=land.nodes[i],b=land.nodes[j],dx=b[0]-a[0],dz=b[1]-a[1];l.push(a[0],a[1],dx,dz,dx*dx+dz*dz||1,min(w,4)*.2,i,j,len,w)}});row=new Float64Array(l)}
 let k=-1,d=Infinity
 for(let n=0;n<row.length;n+=10){const X=x-row[n],Z=z-row[n+1],dx=row[n+2],dz=row[n+3];let t=(X*dx+Z*dz)/row[n+4];t=t<0?0:t>1?1:t;const u=X-dx*t,v=Z-dz*t,m=d+row[n+5];if(m>0&&u*u+v*v<m*m*1.000001){const e=hypot(x-(row[n]+dx*t),z-(row[n+1]+dz*t))-row[n+5];if(e<d){d=e;k=n}}}
 let best=null;if(k>=0){const a0=row[k],a1=row[k+1],dx=row[k+2],dz=row[k+3],t=max(0,min(1,((x-a0)*dx+(z-a1)*dz)/row[k+4]));best={d,i:row[k+6],j:row[k+7],t,len:row[k+8],w:row[k+9],p:[a0+dx*t,a1+dz*t]}}
 if(asked.size>3000)asked.clear();asked.set(id,best);return best
}
export function byRoad(from,to){
 const {nodes,links}=all()
 const a=nearRoad(from),b=nearRoad(to);if(!a||!b)return null
 if(a.i===b.i&&a.j===b.j)return [[...a.p,a.w],[...b.p,b.w]]
 // Nearest first, from a heap: every step of the search costs next to nothing.
 const cost=new Float64Array(nodes.length).fill(Infinity),prev=[],K=[],F=[]
 const put=(k,f)=>{let i=K.length;while(i){const p=i-1>>1;if(F[p]<=f)break;K[i]=K[p];F[i]=F[p];i=p}K[i]=k;F[i]=f}
 const take=()=>{const k=K[0],l=K.pop(),f=F.pop(),n=K.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&F[c+1]<F[c])c++;if(F[c]>=f)break;K[i]=K[c];F[i]=F[c];i=c}K[i]=l;F[i]=f}return k}
 for(const [k,d] of [[a.i,a.t*a.len],[a.j,(1-a.t)*a.len]]){cost[k]=d;put(k,d)}
 const done=new Uint8Array(nodes.length);while(K.length&&!(done[b.i]&&done[b.j])){const i=take();if(done[i])continue;done[i]=1;for(const [j,l,w] of links[i]){const c=cost[i]+l*(w<2.6?1.6:1);if(c<cost[j]-1e-9){cost[j]=c;prev[j]=[i,w];put(j,c)}}}
 const di=cost[b.i]+b.t*b.len,dj=cost[b.j]+(1-b.t)*b.len;let k=di<dj?b.i:b.j;if(!isFinite(cost[k]))return null
 const out=[[...b.p,b.w]];for(;;){out.unshift([...nodes[k],prev[k]?.[1]||a.w]);if(!prev[k])break;k=prev[k][0]}
 out.unshift([...a.p,a.w]);return tidy(out)
}
export const smooth=points=>soften(curve(points,3.4))

// ---- paths -----------------------------------------------------------------
// A path is points along the ground with the distance walked up to each. `y` is
// NaN on open ground, whose height the game knows, and given inside buildings.
export function polyline(points){
 const n=points.length,x=new Float32Array(n),z=new Float32Array(n),y=new Float32Array(n),s=new Float32Array(n)
 points.forEach((p,i)=>{x[i]=p[0];z[i]=p[1];y[i]=p[2]??NaN;if(i)s[i]=s[i-1]+hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])})
 return {x,y,z,s,n,length:s[n-1]}
}
// Corners taken in a curve of about `r` metres, never wider than the corner allows.
function curve(points,r){
 const out=[points[0]]
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1],l=hypot(a[0]-b[0],a[1]-b[1]),m=hypot(c[0]-b[0],c[1]-b[1]),k=min(r,l*.45,m*.45)
  // As good as straight on: nothing to round off.
  if(k<.03||r<3&&l<2&&m<2&&abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))<.06*l*m&&(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])>0){out.push(b);continue}
  const p=b.map((v,j)=>v+(a[j]-v)*k/l),q=b.map((v,j)=>v+(c[j]-v)*k/m)
  for(let t=0;t<=1;t+=.2)out.push(b.map((v,j)=>(1-t)**2*p[j]+2*t*(1-t)*v+t*t*q[j]))
 }
 out.push(points.at(-1));return out
}
// At a junction the way may run a few steps past the corner and back: cut that.
function tidy(list){
 const a=[list[0]];for(const p of list.slice(1,-1))if(hypot(p[0]-a.at(-1)[0],p[1]-a.at(-1)[1])>1)a.push(p);a.push(list.at(-1))
 for(let i=1;i<a.length-1;){const p=a[i-1],q=a[i],r=a[i+1],u=[q[0]-p[0],q[1]-p[1]],v=[r[0]-q[0],r[1]-q[1]],l=hypot(...u),m=hypot(...v)
  if((u[0]*v[0]+u[1]*v[1])/(l*m||1)<-.15&&min(l,m)<7){a.splice(i,1);i=max(1,i-1)}else i++}
 return a
}
// Keep left, as everybody does here. `side(width)`: how far from the middle.
function lane(corners,side,r,room=.55){
 corners=tidy(corners);if(r>3)corners=curve(corners,6)
 const pts=[];for(let i=1;i<corners.length;i++){const [x,z]=corners[i-1],[u,v,w]=corners[i],n=max(1,ceil(hypot(u-x,v-z)));for(let k=0;k<n;k++)pts.push([x+(u-x)*k/n,z+(v-z)*k/n,w])}
 pts.push(corners.at(-1));if(pts.length<3)return pts.map(p=>[p[0],p[1]])
 const mean=(i,k,h)=>{h=min(h,i,pts.length-1-i);let a=0;for(let j=i-h;j<=i+h;j++)a+=pts[j][k];return a/(2*h+1)}
 const soft=pts.map((_,i)=>[mean(i,0,r),mean(i,1,r),mean(i,2,3)])
 return soft.map((p,i)=>{const a=soft[max(0,i-2)],b=soft[min(soft.length-1,i+2)],dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)||1
  let d=side(p[2]);while(d>-.6&&trunk(p[0]+dz/l*d,p[1]-dx/l*d)<room)d-=.15
  return [p,dz/l,-dx/l,d]
 }).map((q,i,all)=>{ // round a tree in good time
  let d=0,n=0;for(let j=max(0,i-2);j<=min(all.length-1,i+2);j++){let k=9;for(let h=max(0,j-2);h<=min(all.length-1,j+2);h++)k=min(k,all[h][3]);d+=k;n++}
  d/=n;return [q[0][0]+q[1]*d,q[0][1]+q[2]*d]
 })
}
// What has wheels turns in a wide curve.
function soften(points){
 const p=polyline(points),n=ceil(p.length/.8);let q=Array.from({length:n+1},(_,i)=>{const o=sample(p,p.length*i/n,{});return [o.x,o.z]})
 for(let k=0;k<3;k++)q=q.map((v,i)=>{const h=min(2,i,q.length-1-i);let x=0,z=0;for(let j=i-h;j<=i+h;j++){x+=q[j][0];z+=q[j][1]}return [x/(2*h+1),z/(2*h+1)]})
 return q
}
const wood=new Map()
export function plant(trees){nigh.clear();for(const t of trees){const k=floor(t.x/2)*1e4+floor(t.z/2);(wood.get(k)||wood.set(k,[]).get(k)).push(t)}}
// Round the trunks beside the path, coming near and leaving gently.
function clearOf(way){
 const points=[way[0]];for(let i=1;i<way.length;i++){const a=way[i-1],b=way[i],k=a[2]===b[2]||a[2]===undefined&&b[2]===undefined?Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/.5):1;for(let j=1;j<k;j++)points.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k,...a.slice(2)]);points.push(b)}
 const side=new Map(),n=points.length,ox=new Float32Array(n),oz=new Float32Array(n)
 for(let i=1;i<n-1;i++){const [x,z]=points[i];let b=null,d=.66;for(const t of stand(x,z)){const l=hypot(t.x-x,t.z-z);if(l<d){d=l;b=t}}
  // Past each trunk on one side only.
  if(b){const [ax,az]=points[i-1],[cx,cz]=points[i+1],l=hypot(cx-ax,cz-az)||1,u=(cx-ax)/l,v=(cz-az)/l,lat=(x-b.x)*v-(z-b.z)*u,s=side.get(b)??(side.set(b,lat<0?-1:1),lat<0?-1:1),k=max(0,sqrt(max(0,.66*.66-((x-b.x)*u+(z-b.z)*v)**2))-lat*s)*s;ox[i]=v*k;oz[i]=-u*k}}
 return points.map((p,i)=>{let x=0,z=0;for(let j=max(0,i-4);j<=min(n-1,i+4);j++){const w=1-abs(i-j)/5;if(hypot(ox[j],oz[j])*w>hypot(x,z)){x=ox[j]*w;z=oz[j]*w}}return x||z?[p[0]+x,p[1]+z,...p.slice(2)]:p})
}
// The trees of a square of 2 m and of those around it.
const nigh=new Map()
function stand(x,z){const u=floor(x/2),v=floor(z/2),k=u*1e4+v;let l=nigh.get(k);if(!l){l=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)l.push(...wood.get(k+i*1e4+j)||[]);nigh.set(k,l)}return l}
// A kite needs the open sky. Nothing may stand within the sweep of its line, for
// what it touches it stays caught in: how far off the nearest crown is.
export function sky(x,z,a){
 let room=99;for(const l of wood.values())for(const w of l){const dx=w.x-x,dz=w.z-z;if(hypot(dx,dz)>50)continue
  for(let k=-2;k<3;k++){const u=sin(a+k*.21),v=cos(a+k*.21),s=max(0,min(29,dx*u+dz*v));room=min(room,hypot(dx-u*s,dz-v*s)-(w.radius||4.5))}}
 return room
}
const upward=(x,z)=>{let best=1.5,a=null;for(let k=0;k<24;k++){const r=sky(x,z,k*PI/12);if(r>best){best=r;a=k*PI/12}}return a}
export const trunk=(x,z)=>{let d=9;for(const t of stand(x,z))d=min(d,hypot(t.x-x,t.z-z));return d}
export function sample(path,d,out={}){
 d=max(0,min(path.length,d));const {s,x,y,z}=path;let a=0,b=path.n-1
 while(b-a>1){const m=a+b>>1;s[m]<=d?a=m:b=m}
 const f=(d-s[a])/(s[b]-s[a]||1);out.x=x[a]+(x[b]-x[a])*f;out.z=z[a]+(z[b]-z[a])*f
 const u=y[a],v=y[b];out.y=u!==u||v!==v?NaN:u+(v-u)*f;return out
}

// ---- ways inside the school ------------------------------------------------
const inside=(...list)=>list.map(([x,z,y])=>[...at(x,z),y])
// Between the main path and a room's door. `out` keeps to the other side.
function hall(r,out){
 const k=out?1:-1,z=out?3.75:4.45,door=[r.x+k*.22,3.3,r.y]
 // The stairs, in their bay at the end of the building: civic.js, stairwell().
 if(r.up){
  const X=out?20.75:19.3,a=out?19.4:18.6,b=out?20.65:21.4,turn=out?-1.05:-1.8,mid=4.18
  return inside([k*.8,9],[k*.8+1,8.2],[X-.8,8.2-k*.4],[X,7.2],[X,6.45],[X,5.35,LOW],[a,out?4.2:3.7,LOW],[a,2.95,LOW],[a,-.5,mid],[a,turn,mid],[b,turn,mid],[b,-.6,mid],[b,2.8,HIGH],[b,z-.35,HIGH],[b-.5,z,HIGH],[r.x+k*.3,z,HIGH],door)
 }
 const x=r.wing?WING:0
 return inside([k*.8,r.wing?10:9],...(r.wing?[[-20,out?10.2:8.9]]:[]),[x+k*1.1,6.9],[x+k*1.1,6.45],[x+k*1.1,5.35,LOW],[x+k*1.1,z+.1,LOW],[r.x+k*.3,z,LOW],door)
}
const bench=(r,s)=>inside([r.x+.05*s.side,2.5,r.y],[r.x+.2*s.side,s.z+.62,r.y],[r.x+.42*s.side,s.z+.31,r.y],[s.x,s.z+.31,r.y])
const lead=(z0,z1,k,w=0)=>inside([k*(.8+w),z0],[k*(.8+w),(z0+z1)/2],[k*(.8+w),z1])
const back=list=>[...list].reverse()

// ---- the roll --------------------------------------------------------------
const RACK={x:-32.6,z:11,step:.62}
const PACE={walk:1.34,run:2.75,ride:4.0,rick:4.2,adult:1.35}
export function enrol(students,marks,seed=1971){
 const r=random(seed*7+3),n=students.length
 if(seats.length<n)throw Error('Only '+seats.length+' seats for '+n)
 // The smaller ones are in the lower classes and sit in front.
 const line={boy:[],girl:[]};[...students].sort((a,b)=>a.height/(a.kind==='boy'?1.41:1.39)-b.height/(b.kind==='boy'?1.41:1.39)).forEach(a=>line[a.kind].push(a))
 const order=[...rooms.keys()].sort((a,b)=>rooms[a].grade-rooms[b].grade),roll=new Map()
 for(const kind of ['boy','girl']){
  const side=kind==='boy'?1:-1,list=line[kind];let k=0
  order.forEach((i,q)=>{
   const own=list.slice(k,k+=ceil((list.length-k)/(order.length-q))),room=seats.filter(s=>s.room===i&&s.side===side)
   own.sort((a,b)=>a.height-b.height).forEach((a,j)=>roll.set(a.id,room[j]))
  })
 }
 // Every student has a home of their own; the nearest 150 of the 200 houses
 // that can be reached, some next to the school and some at the village's edge.
 const near=sites.filter(b=>b.far<Infinity).sort((a,b)=>a.far-b.far)
 if(near.length<n+rooms.length)throw Error('Only '+near.length+' homes')
 // The teachers have some of the houses round the school.
 const close=near.filter(b=>b.far>180&&b.far<330),spare=rooms.map((_,i)=>close[floor((i+.5)*close.length/rooms.length)]),own=shuffle(near.filter(b=>!spare.includes(b)).slice(0,n),r)
 const people=students.map((a,i)=>{
  const home=own[i],d=home.far,luck=r()
  // Near ones walk. Further off most have a cycle and some take a rickshaw: more
  // of those than about twenty stood in one long queue along the road.
  const mode=d<(roll.get(a.id).room>=7?205:245)?'walk':d<(roll.get(a.id).room>=7?250:320)?(luck<(a.kind==='boy'?.3:.12)?'cycle':'walk'):luck<(a.kind==='boy'?.9:.74)?'cycle':'rickshaw'
  return {...a,i,home,mode,seat:roll.get(a.id),room:rooms[roll.get(a.id).room],early:r(),scale:a.height/(a.kind==='boy'?1.5:1.46),pace:d>690?1.06:.94+r()*.14}
 })
 const staff=rooms.map((room,i)=>({id:'teacher-'+(i+1),teacher:true,i:n+i,room,home:spare[i],look:['03','02','06','04'][i%4],pace:1,shade:r(),scale:1}))
 // One rickshaw and one puller for every student who comes by rickshaw.
 const cycles=people.filter(a=>a.mode==='cycle');cycles.forEach((a,i)=>{a.slot=i})
 const ricks=people.filter(a=>a.mode==='rickshaw').map((a,i)=>({id:'rick-'+(i+1),i,rider:a,home:a.home}))
 const count={'-1':0,1:0}
 // Those who leave the big road soonest have to stop nearest to the gate.
 const leaves=k=>{const way=streets(k.home);let i=way.length-1;while(i>0&&abs(way[i-1][1]-at(0,83)[1])<4)i--;return way[i][0]-SCHOOL.x}
 for(const k of ricks)k.off=leaves(k)
 for(const k of [...ricks].sort((a,b)=>abs(a.off)-abs(b.off))){
  const side=k.off<0?-1:1;k.side=side
  let x;do x=side*(6.2+3.4*count[side]++);while([-.9,0,.9].some(d=>[78.7,79.9].some(z=>trunk(...at(x+d,z))<.75)))
  k.x=x;k.rider.rick=k
 }
 for(const a of [...people,...staff])a.inside=indoors(a.home,marks)
 const haunts=new Map(people.map(a=>[a,playgrounds.map(p=>({p,d:toward(p).far[a.home.node]+hypot(a.home.gate[0]-a.home.road[0],a.home.gate[1]-a.home.road[1])})).filter(q=>q.d<230).sort((a,b)=>a.d-b.d)]))
 return {near:haunts,people,staff,ricks,cycles,marks,seed}
}
// The chair and the bed of a home, and the way to its door.
function indoors(b,marks){
 const kind='Room'+((b.n+(b.n>>3))%2?'B':'A'),m=marks?.[kind]?.marks||{},f=(x,z)=>spot(b,x,b.front+z)
 const chair=m.chair?.[0]||[1.88,.76,-1.05,PI/2],bed=m.bed?.at(-1)||[-1.4,.75,-2.2]
 return {chair:[...f(chair[0],chair[2]),2+chair[1]],face:b.a+(chair[3]||0),bed:[...f(bed[0],bed[2]),2+bed[1]],a:b.a,way:[[...f(chair[0]*.6,-1.4),LOW],[...f(0,-.9),LOW],[...f(0,.4),LOW],[...f(0,1.75),LOW],[...f(0,2.6)]]}
}

// ---- one day ---------------------------------------------------------------
// Legs follow each other without a gap. Every one says where he is from t0 to t1:
//  stay  at p                         move  along a path at speed v
//  shift from p to q                  aboard  on the rickshaw, wherever that is
//  game  the match or the chase decides, near p
// p is [x, z, y or NaN, yaw]. `seat` means y is the seat he sits on.
const leg=(k,t0,t1,clip,o)=>({k,t0,t1,clip,...o})
const RAMP={walk:.35,run:.5,ride:1.5,roll:1.8}
export const along=(g,t)=>{ // distance covered, starting and stopping gently
 const u=max(0,min(g.t1-g.t0,t-g.t0)),R=min(g.ramp,(g.t1-g.t0)/2),v=g.path.length/max(.01,g.t1-g.t0-R),e=g.t1-g.t0-u
 return u<R?v*u*u/2/R:e<R?g.path.length-v*e*e/2/R:v*(u-R/2)
}
const lasts=(path,v,ramp)=>path.length/v+min(ramp,path.length/v)
const aim=(p,q)=>atan2(q[0]-p[0],q[1]-p[1])
const end=(path,i=path.n-1)=>[path.x[i],path.z[i],path.y[i]]
const heading=(path,last)=>{const a=last?max(0,path.length-.4):0;const p=sample(path,a),q=sample(path,a+.4);return atan2(q.x-p.x,q.z-p.z)}

export function school(roll,day){
 const arrived=new Map()
 const {people,staff,ricks}=roll,r=random(roll.seed*131+day*977),plan=new Map(),news=[]
 // Who is late today: never two in one class, and some more often than others.
 const late=new Map(),taken=new Set()
 for(const a of shuffle(people,r).sort((a,b)=>(a.early<.16?0:1)-(b.early<.16?0:1))){if(late.size>=9)break;if(taken.has(a.room.i)||r()<.45)continue;taken.add(a.room.i);late.set(a,late.size)}
 // ---- tiffin
 const match=day%2===0?{girls:day%4===2}:null,play=new Map(),circle=new Map()
 const pool=shuffle(people,r)
 if(match){
  const kind=match.girls?'girl':'boy',side=people.filter(a=>a.kind===kind&&a.room.grade>=8).sort((a,b)=>b.height-a.height)
  const eleven=shuffle(side.slice(0,24),r).slice(0,12)
  match.players=eleven;eleven.forEach((a,i)=>play.set(a,{game:'ball',n:i}))
 }
 const chase=pool.filter(a=>!play.has(a)&&a.room.grade<=7&&!a.room.up).slice(0,10);chase.forEach((a,i)=>play.set(a,{game:'chase',n:i}))
 if(match){let n=0;for(const a of pool)if(!play.has(a)&&n<14&&a.early>.35){play.set(a,{watch:n++})}}
 // The rest sit and stand with their friends. Each day a few change places with
 // another circle, and what they find there are new friends.
 const friends=kind=>{
  const list=people.filter(a=>a.kind===kind).sort((a,b)=>a.room.grade-b.room.grade||a.room.i-b.room.i||a.i-b.i)
  for(let d=1;d<=day;d++){const q=random(roll.seed+d*313+(kind==='boy'?5:9));for(let k=0;k<3;k++){const i=floor(q()*(list.length-9)),j=i+4+floor(q()*5);if(d===day)news.push([list[i],list[j]]);[list[i],list[j]]=[list[j],list[i]]}}
  const out=[];for(let i=0;i<list.length;){const n=kind==='girl'?4:3+(i%2);out.push(list.slice(i,i+n));i+=n}
  return out.map(g=>g.filter(a=>!play.has(a))).filter(g=>g.length)
 }
 const groups=['girl','boy'].flatMap(friends)
 // Too few left for a talk: they join the next circle.
 for(let i=0;i<groups.length;i++)if(groups[i].length<2){const to=groups.findIndex((g,j)=>j!==i&&g[0].kind===groups[i][0].kind&&g.length>1&&g.length<6);if(to>=0){groups[to].push(...groups[i]);groups.splice(i--,1)}}
 const yard=[]
 for(const z of [60,55.5,51,46.5,42,37.5])for(const x of [-28.5,-24,-19.8,19.8,24.3,29])if(z<56||abs(x)>0)yard.push([x,z])
 for(const z of [13,17.5,22,26.5])for(const x of [-26,-21,-16,-11,-6,6,10.5,15])if(hypot(x+8,z-11)>2.4&&!(x===-26&&z<14))yard.push([x,z])
 const spots=shuffle(yard,r),rail=shuffle(rooms.filter(q=>q.up).flatMap(q=>[q.x-1.5,q.x+1.5]),r)
 for(const g of groups){
  const high=g.every(a=>a.room.up)&&rail.length&&r()<.6,c=high?[rail.pop(),4.55]:spots.pop(),sit=!high&&g[0].kind==='girl'&&r()<.45,turn=r()*6.28,R=sit?.95:max(.62,.24*g.length)
  g.forEach((a,i)=>{
   if(high){const x=c[0]+(i-(g.length-1)/2)*.6;circle.set(a,{p:[...at(x,4.72),HIGH,(i%2?-1:1)*.5*(i<g.length/2?1:-1)],clip:i%2?'talk':'lean'})}
   else{const w=turn+i/g.length*2*PI,p=at(c[0]+R*sin(w),c[1]+R*cos(w));circle.set(a,{p:[...p,NaN,w+PI],clip:sit?'ground':i===day%g.length?'talk':'chat'})}
  })
 }
 // Many a circle has a game of its own; the free pitch is for those who run.
 const party=new Map(),sets=[]
 const gather=(set,list)=>{Object.assign(set,{n:list.length,kids:list,seed:floor(r()*97)});set.spots=slots(set);sets.push(set);list.forEach((a,i)=>party.set(a,{set,n:i}))}
 {let kites=0,line=null;for(const g of groups){const c=circle.get(g[0]);if(!c||c.p[2]===HIGH||g.length<2||g.length>5||r()<.3)continue
   const x=g.reduce((v,a)=>v+circle.get(a).p[0],0)/g.length,z=g.reduce((v,a)=>v+circle.get(a).p[1],0)/g.length,girls=g[0].kind==='girl'
   const kind=girls?(g.length>2&&r()<.75?'iching':'marble'):!kites&&g.length<5&&z>SCHOOL.z+30&&(line=upward(x,z))!==null&&++kites?'kite':g.length<5&&r()<.6?'lattu':'marble'
   gather({kind,at:[x,z],r:1.4,a:kind==='iching'?0:kind==='kite'?line:r()*6.28},g)}
  if(!match){const free=pool.filter(a=>!play.has(a)&&!party.has(a)&&!a.room.up),of=(kind,n)=>free.filter(a=>a.kind===kind&&!party.has(a)).slice(0,n);
   for(const [kind,rx,rz,who] of [['hoop',12.4,7,[...of('boy',3),...of('girl',1)]],['khol',7,3.4,[]]]){const list=who.length?who:[...of('girl',1),...of('boy',2)];if(list.length>=KINDS[kind].min)gather({kind,at:at(0,GOAL.z),r:7,rx,rz,a:0},list)}}}
 // At tiffin some circles go out to the sellers at the gate; after school others stop there.
 const stands=()=>shuffle(PLACES.map(q=>({...q,p:[...at(q.x,q.z),NaN,q.face]})),r),noon=new Map(),dusk=stands()
 {const free=stands();for(const g of shuffle(groups,r)){if(g.some(a=>party.has(a)||a.room.up||circle.get(a)?.p[2]===HIGH)||g.length>4||noon.size>13)continue
  const v=[...new Set(free.map(q=>q.v))].find(v=>free.filter(q=>q.v===v).length>=min(g.length,v.at.length))||free[0].v
  for(const a of g){const i=max(0,free.findIndex(q=>q.v===v));noon.set(a,free.splice(i,1)[0])}}}
 // ---- the students
 for(const a of people){
  const legs=[],B=a.home,I=a.inside,s=a.seat,room=a.room,seat=[...at(s.x,s.z),s.y,PI],stand=[...at(s.x,s.z+.31),room.y,PI]
  const push=(k,dt,clip,o)=>{const t=legs.length?legs.at(-1).t1:0;legs.push(leg(k,t,t+dt,clip,o))}
  const move=(points,mode,o={})=>{const path=polyline(points),clip=mode==='ride'?'ride':mode,ramp=RAMP[mode],v=PACE[mode]*a.pace;push('move',lasts(path,v,ramp),clip,{path,ramp,...o})}
  const until=(t,clip,o)=>{const from=legs.length?legs.at(-1).t1:0;if(t>from)legs.push(leg('stay',from,t,clip,o))}
  const wide=a.i%3*.18,sway=(a.i*.618%1)*.9-.4
  const walkside=w=>max(.45,w/2-.5-wide),rideside=w=>min(1.25,w*.27)
  const settle=clip=>push('shift',.9,clip,{p:stand,q:seat,seat:1})
  const enter=(from,mode,o)=>move([...curve([...from,...hall(room,false),...bench(room,s)],.3)],mode,o)
  const leave=to=>curve([...back(bench(room,s)),...back(hall(room,true)),...to],.3)
  // Morning: the way to school is laid out first and then timed from its end.
  const road=streets(B),home=[...I.way,[...B.gate]],indoor=[I.chair[0],I.chair[1],LOW]
  const go=[]
  const start=legs.length
  until(0,'sit',{});
  const chair={p:[...I.chair,I.face],seat:1},bed={p:[...I.bed,I.a],bed:1}
  const scolded=late.has(a),door=[...at(room.x-.1,3.62),room.y]
  const arrive=(from,mode)=>{
   if(!scolded)return enter(from,mode)
   // He is stopped at the door and has to listen before he may go in.
   move(curve([...from,...hall(room,false).slice(0,-1),door],.3),'run',{late:1})
   push('stay',6.5,'bow',{p:[...door,PI],scold:1})
   move(curve([door,...bench(room,s)],.3),'walk')
  }
  const cycleHome=[...spotOf(B,1.7,.9),NaN,B.a+PI/2+.2]
  const slot=a.slot,row=slot>=26?1:0,rack=a.mode==='cycle'?[...at(RACK.x+row*2.1,RACK.z+(slot%26)*RACK.step),NaN,PI/2]:null
  const before=rack&&[...at(RACK.x+row*2.1+1.55,RACK.z+(slot%26)*RACK.step)]
  const beside=(p,d=.42)=>[p[0]+d*cos(p[3]),p[1]-d*sin(p[3]),NaN,p[3]]
  push('move',2.4,'walk',{path:polyline([indoor,I.way[0]]),ramp:.35,carry:1})
  if(a.mode==='walk'){
   const path=[...curve(home,.4),...lane(road,walkside,2),...lead(76,60,-1,sway),...lead(50,12,-1,sway)]
   arrive(path,'walk')
  }else if(a.mode==='cycle'){
   move(curve([...I.way,[...beside(cycleHome)]],.4),'walk',{cycle:cycleHome})
   push('shift',1.1,'ride',{p:beside(cycleHome),q:cycleHome,cycle:'with',mount:1})
   move(curve([[cycleHome[0],cycleHome[1]],[...B.gate],...lane(road,rideside,4,.7),...inside([-.9,78],[-.9,66],[-1.6,58],[-16,32],[-24,before[1]-SCHOOL.z+3],[before[0]-SCHOOL.x,before[1]-SCHOOL.z])],1.8),'ride',{cycle:'with'})
   const here=[...before,NaN,heading(legs.at(-1).path,1)]
   push('shift',.9,'walk',{p:here,q:beside(here,-.45),cycle:here})
   push('shift',1.8,'walk',{p:beside(here,-.45),q:beside(rack,-.33),cycle:[here,rack]})
   arrive([[...beside(rack,-.33)].slice(0,2),[before[0]+.7,before[1]],...inside([-14,room.wing?11:13],[-3,room.wing?10.5:11])].slice(0,room.wing?2:4),'walk')
   legs.forEach((g,i)=>{if(i>5)g.cycle=rack})
  }else{
   const k=a.rick,q=k.way??=ways(k,ricks.filter(q=>q.way).map(q=>q.way.start));
   move([...curve([...I.way,[...B.gate],[...beside(q.start,.95)].slice(0,2)],.4)],'walk')
   k.board=legs.length;push('shift',1.3,'seat',{p:beside(q.start,.95),q:'rick',climb:1})
   push('aboard',lasts(q.go,PACE.rick,RAMP.roll)+.4,'seat',{})
   push('shift',1.2,'walk',{p:'rick',q:beside(q.stop,k.side<0?-.95:.95),climb:-1})
   const o=beside(q.stop,k.side<0?-.95:.95)
   const verge=lane([[o[0],at(0,78.25)[1],1],[...at(k.side*1.6,78.25),1]],()=>0,1,.62);arrive([[o[0],o[1]],...verge,...lead(77.9,60,-1,sway),...lead(50,12,-1,sway)],'walk')
  }
  settle('sit')
  // Time it: seated some while before the bell, the late ones after it.
  const trip=legs.at(-1).t1
  let due=scolded?T.bell+9+r()*26+6.5:T.bell-6-(a.early*.75+r()*.25)*130-(room.up?0:4)
  const set=max(T.out-6+r()*10,due-trip)
  for(const g of legs){g.t0+=set;g.t1+=set}
  legs.unshift(leg('stay',T.out-18-a.early*8,set,'sit',chair),);legs.unshift(leg('stay',0,legs[0].t0,'lie',{...bed,home:1}))
  if(a.mode==='rickshaw'){a.rick.due={...a.rick.due,start:legs[2+a.rick.board].t1,arrive:legs[2+a.rick.board+1].t1}}
  if(a.mode==='cycle')for(const g of legs){if(!g.cycle)g.cycle=cycleHome}
  const park=rack?{cycle:rack}:{}
  for(const g of legs)if(g.k!=='stay'&&g.k!=='shift'||g.scold)g.carry=1
  until(T.bell,r()<.5?'chat-sit':'sit',{p:seat,seat:1,...park})
  // ---- class, tiffin, class
  const study=(t1)=>{let t=legs.at(-1).t1;while(t<t1-.01){const dt=min(t1-t,9+r()*14);until(t+dt,r()<.55?'write':'sit',{p:seat,seat:1,...park});t+=dt}}
  const turn=(s.row===2?0:s.row===1?2.4:4.8)+(s.inner?0:1.2)+(s.side>0?.6:0)
  study(T.tiffin+.6+turn+r()*.5)
  push('shift',.8,'walk',{p:seat,q:stand,up:1,...park})
  const role=play.get(a),mate=party.get(a);let goal,clip,extra={}
  if(role?.game==='ball'){goal=kickoff(role.n);clip='idle';extra={game:'ball',n:role.n}}
  else if(role?.game==='chase'){goal=[...at(24+2.6*sin(role.n*.63),29+2.6*cos(role.n*.63)),NaN,role.n*.63+PI];clip='idle';extra={game:'chase',n:role.n}}
  else if(mate){goal=mate.set.spots[mate.n].slice();goal=[goal[0],goal[1],NaN,goal[2]];clip='idle';extra={game:'play',n:mate.n,set:mate.set}}
  else if(role){const k=role.watch,up=k%2;goal=[...at(-11+3.4*(k>>1)+r()*.8,up?54.9+r()*.5:32.9-r()*.5),NaN,up?PI:0];clip='watch'}
  else if(noon.has(a)){goal=noon.get(a).p;clip='eat';extra={shop:noon.get(a).v.id}}
  else{const c=circle.get(a);goal=c.p;clip=c.clip}
  const high=goal[2]===HIGH,fast=role?.game||mate||extra.shop||r()<.3?'run':'walk'
  const out=high?curve([...back(bench(room,s)),...inside([room.x+.22,3.3,room.y],[room.x+.4,4.0,HIGH]),[goal[0],goal[1],HIGH]],.25)
   :extra.shop?[...leave(lead(12,72,1,sway*.5)),...past(goal,1,sway)]
   :[...leave([]),...around([goal[0],goal[1]],1)]
  move(out,fast,park)
  const ret=high?curve([[goal[0],goal[1],HIGH],...inside([room.x-.4,4.0,HIGH],[room.x-.22,3.3,room.y]),...bench(room,s)],.25):extra.shop?[...past(goal,-1,sway),...curve([...lead(72,12,-1,sway*.5),...hall(room,false),...bench(room,s)],.3)]:[...back(around([goal[0],goal[1]],-1)),...curve([...hall(room,false),...bench(room,s)],.3)]
  const homeward=role?.game||mate||extra.shop||room.up&&!high?'run':'walk',rp=polyline(ret),rv=PACE[homeward]*a.pace,need=lasts(rp,rv,RAMP[homeward])
  let from=legs.at(-1).t1,leaveAt=T.back-need-2-r()*9-(5-turn)
  if(leaveAt<from+3)leaveAt=from+3
  legs.push(leg(extra.game?'game':'stay',from,leaveAt,clip,{p:goal,...extra,...park}))
  push('move',need,homeward,{path:rp,ramp:RAMP[homeward],...park})
  push('shift',.9,'sit',{p:stand,q:seat,seat:1,...park})
  // ---- the last lesson, and home the way he came
  study(T.close+1+turn*1.25+(room.i*5%13)*1.35+r()*.6)
  push('shift',.8,'walk',{p:seat,q:stand,up:1,...park})
  const first=legs.length,linger=!scolded&&r()<.25?6+r()*22:0
  if(a.mode==='walk'){
   const stop=linger&&dusk.pop()
   if(stop){const p=stop.p;move([...leave(lead(12,72,1,sway*.5)),...past(p,1,sway)],'walk');push('stay',linger+8,a.carry==='books'?'chat':'eat',{p,shop:stop.v.id});move([...past(p,0,sway),...lane(turned(road),walkside,2).filter(q=>hypot(q[0]-p[0],q[1]-p[1])>6),...curve([[...B.gate],...back(I.way),indoor],.4)],'walk')}
   else move([...leave(lead(12,78,1,sway)),...lane(turned(road),walkside,2),...curve([[...B.gate],...back(I.way),indoor],.4)],'walk')
  }else if(a.mode==='cycle'){
   const y0=beside(rack,-.33)
   move([...leave(inside([3,room.wing?10.5:11.5],[-10,14])),[before[0]+.7,before[1]],[y0[0],y0[1]]],'walk',{cycle:rack})
   const ready=[before[0]+.9,before[1],NaN,PI/2],on=beside(ready,-.45)
   push('shift',1.5,'walk',{p:y0,q:on,cycle:[rack,ready]})
   push('shift',1.1,'ride',{p:on,q:ready,cycle:'with',mount:1})
   move(curve([[ready[0],ready[1]],[ready[0]+3,ready[1]+.6],...inside([-16,50],[.4,61],[.9,66],[.9,79]),...lane(turned(road),rideside,4,.7),[...B.gate],[...beside(cycleHome,1.4)].slice(0,2)],1.8),'ride',{cycle:'with'})
   const here=[...end(legs.at(-1).path).slice(0,2),NaN,heading(legs.at(-1).path,1)]
   push('shift',.9,'walk',{p:here,q:beside(here,-.45),cycle:here})
   push('shift',1.5,'walk',{p:beside(here,-.45),q:beside(cycleHome),cycle:[here,cycleHome]})
   move(curve([[...beside(cycleHome)].slice(0,2),...back(I.way),indoor],.4),'walk',{cycle:cycleHome})
  }else{
   const k=a.rick,q=k.way,o=beside(q.stop,k.side<0?-.95:.95)
   move([...leave(lead(12,77.9,1,sway)),...back(lane([[o[0],at(0,78.25)[1],1],[...at(k.side*1.6,78.25),1]],()=>0,1,.62)),[o[0],o[1]]],'walk')
   push('shift',1.3,'seat',{p:o,q:'rick',climb:1});k.due.leave=legs.at(-1).t1
   push('aboard',lasts(q.back,PACE.rick,RAMP.roll)+.4,'seat',{});k.due.home=legs.at(-1).t1
   const d=beside(q.drop,.95)
   push('shift',1.2,'walk',{p:'rick',q:d,climb:-1})
   move(curve([[d[0],d[1]],[...B.gate],...back(I.way),indoor],.4),'walk')
  }
  for(let i=first;i<legs.length;i++)legs[i].carry=1
  // Home. The uniform comes off first, whatever he does then.
  const tail=a.mode==='cycle'?{cycle:cycleHome}:{};arrived.set(a,legs.at(-1).t1)
  push('stay',4.5+r()*3,'change',{p:[...indoor,I.face],...tail});push('stay',4,'change',{p:[...indoor,I.face],home:1,...tail})
  plan.set(a,legs)
 }
 evening()
 // ---- the afternoon at home, and the evening
 function evening(){
  const {near}=roll,crew=new Map(),list=shuffle(people.filter(a=>arrived.get(a)<T.dusk-190),r)
  for(const p of playgrounds){const fit=FIT[p.kind],kind=fit[(day+p.i)%fit.length];crew.set(p,{kind,p,kids:[]})}
  // To a place not far off, best one where somebody is already.
  const suits=(kind,a)=>kind==='swim'?(a.kind==='girl'?70:-25):kind==='iching'?(a.kind==='boy'?45:-25):kind==='hoop'||kind==='kite'?-15:kind==='mango'?-12:0
  const pick=(a,not)=>{let best=null,b=1e9;for(const {p,d} of near.get(a)){const c=crew.get(p),n=c.kids.length;if(c===not||c.shut||n>=KINDS[c.kind].max||d>190)continue;if(n&&abs(arrived.get(c.kids[0])-arrived.get(a))>150)continue;const v=d+suits(c.kind,a)-(n?55:0);if(v<b){b=v;best=c}}best?.kids.push(a)}
  for(const a of list)pick(a)
  // Too few for a game: they go where others are.
  for(const c of [...crew.values()].sort((a,b)=>a.kids.length-b.kids.length))if(c.kids.length&&c.kids.length<KINDS[c.kind].min){c.shut=true;const l=c.kids;c.kids=[];for(const a of l)pick(a,c)}
  for(const c of crew.values())if(c.kids.length<KINDS[c.kind].min)c.kids=[]
  const lit=new Set(televisions),dim=new Set(playgrounds.filter(p=>p.kind==='boats'||p.kind==='swim')),night=new Map()
  const direct=p=>p.kind==='pond'||p.edge?atan2(p.edge[0]-p.at[0],p.edge[1]-p.at[1]):atan2(p.road[0]-p.at[0],p.road[1]-p.at[1])
  const put=(set,p)=>{const {spots:_,...rest}=set;Object.assign(set,rest,{p,at:p.at,edge:p.edge,r:p.r||3.2,tall:p.tall,tv:p.tv,lamp:p.lamp,seed:floor(r()*97),a:p.face??direct(p)+(set.kind==='iching'?PI/2:0),n:set.kids.length,out:1});set.spots=slots(set);
   // Round the trees on it, or between them.
   if(p.kind==='wide'&&(set.kind==='hoop'||set.kind==='khol')){let best=-1,way;for(let R=set.r-.8;R>=3.4&&best<1.3;R-=.35)for(let k=0;k<9&&best<1.3;k++){const o=k?min(1.6,set.r-.8-R+.5):0,c=[p.at[0]+o*sin(k*PI/4),p.at[1]+o*cos(k*PI/4)];let d=9;for(let j=0;j<40;j++)d=min(d,trunk(c[0]+R*sin(j*PI/20),c[1]+R*cos(j*PI/20)));if(d>best){best=d;way=[c,R]}}
    set.at=way[0];set.rx=set.rz=way[1];delete set.track;set.spots=slots(set)}
   // Not with his back in the next tree.
   if(set.kind==='mango')for(const k of [.35,-.35,.7,-.7,1.05,-1.05]){if(set.spots.every(q=>trunk(q[0],q[1])>.62))break;set.a=direct(p)+k;set.spots=slots(set)}
   sets.push(set);return set}
  const tools=a=>{const legs=plan.get(a),tail=a.mode==='cycle'?{cycle:legs.at(-1).cycle,home:1}:{home:1},I=a.inside,B=a.home,indoor=[I.chair[0],I.chair[1],LOW],side=w=>max(.45,w/2-.5-a.i%3*.18)
   const move=(points,mode)=>{const path=polyline(clearOf(points)),t=legs.at(-1).t1;legs.push(leg('move',t,t+lasts(path,PACE[mode]*a.pace,RAMP[mode]),mode,{path,ramp:RAMP[mode],...tail}))}
   const stay=(t,clip,o)=>{const f=legs.at(-1).t1;if(t>f+.01)legs.push(leg('stay',f,t,clip,{...o,...tail}))}
   return {legs,tail,I,B,indoor,side,move,stay,trim:q=>q.length>2?q.slice(1,-1):q}}
  // From home to a place on a playground, back again, and from one to another.
  const goto_=(a,from,p,s,mode)=>{const k=tools(a),road=k.trim(lane(path_(from??k.B.node,p),k.side,2)),head=from===undefined?[...k.I.way,[...k.B.gate]]:[[k.legs.at(-1).p[0],k.legs.at(-1).p[1]],[...nodes[from]]];if(from===undefined)head.unshift(k.indoor);k.move(curve([...head,...road,[...p.road],...(p.gate?[[...p.gate]]:[]),...(p.edge?[[p.at[0],p.at[1]]]:[]),[s[0],s[1]]],.4),mode)}
  const homeward=(a,p,mode)=>{const k=tools(a),s=k.legs.at(-1).p,road=k.trim(lane(turned(path_(k.B.node,p)),k.side,2));return curve([[s[0],s[1]],...(p.edge?[[p.at[0],p.at[1]]]:[]),...(p.gate?[[...p.gate]]:[]),[...p.road],...road,[...k.B.gate],...back(k.I.way),k.indoor],.4)}
  for(const c of crew.values()){if(!c.kids.length)continue;const set=put({kind:c.kind,kids:c.kids},c.p),end=T.dusk+(r()-.5)*36
   // Whoever comes last is not waited for longer than this.
   c.kids.forEach((a,i)=>{const s=set.spots[i];goto_(a,undefined,c.p,s,r()<.6||near.get(a).find(q=>q.p===c.p).d>90?'run':'walk')})
   set.kids.forEach((a,i)=>{const s=set.spots[i],k=tools(a);k.legs.push(leg('game',k.legs.at(-1).t1,max(end,k.legs.at(-1).t1+20),'idle',{p:[s[0],s[1],NaN,s[2]],game:'play',n:i,set,...k.tail}))})
   // After dark: the television, or the fireflies by the water.
   const some=[...lit,...dim].map(p=>({p,d:toward(p).far[c.p.node]})).filter(q=>q.d<150&&(night.get(q.p)?.length||0)+c.kids.length<=(lit.has(q.p)?8:5)).sort((a,b)=>a.d-b.d+(lit.has(a.p)?-40:0)-(lit.has(b.p)?-40:0))[0]
   if(some&&r()<.8)for(const a of c.kids){const h=toward(some.p).far[a.home.node]+hypot(a.home.gate[0]-a.home.road[0],a.home.gate[1]-a.home.road[1]);if(h<190)(night.get(some.p)||night.set(some.p,[]).get(some.p)).push([a,c.p])}
  }
  for(const [p,who] of night){if(who.length<2)continue;const set=put({kind:lit.has(p)?'tv':'fire',kids:who.map(q=>q[0])},p)
   who.forEach(([a,from],i)=>{const s=set.spots[i];goto_(a,from.node,p,s,toward(p).far[from.node]>75?'run':'walk');const k=tools(a),path=polyline([[s[0],s[1]],[s[0]+1,s[1]]]);k.legs.push(leg('game',k.legs.at(-1).t1,T.late,'idle',{p:[s[0],s[1],NaN,s[2]],game:'play',n:i,set,...k.tail}))
    // Home in time to be in bed before the day is over.
    const g=k.legs.at(-1),need=lasts(polyline(homeward(a,p)),PACE.run*a.pace,RAMP.run);g.t1=max(g.t0+4,min(T.late+r()*14,DAY-22-need));k.home=p})
  }
  for(const a of people){const k=tools(a),last=k.legs.at(-1),chair={p:[...k.I.chair,k.I.face],seat:1},bed={p:[...k.I.bed,k.I.a],bed:1}
   if(last.set)k.move(homeward(a,last.set.p),last.set.kind==='tv'||last.set.kind==='fire'?'run':'walk')
   // Slate and chalk by the light of the lamp, then to bed.
   const t=k.legs.at(-1).t1;if(t<T.sleep-30){k.legs.push(leg('shift',t,t+.9,'sit',{p:[...k.indoor,k.I.face],q:[...k.I.chair,k.I.face],seat:1,...k.tail}));k.stay(min(T.sleep-20,max(t+30,T.dusk+40)),'write',chair);k.stay(T.sleep+a.early*60,'slate',chair)}
   k.stay(DAY,'lie',bed)
  }
 }
 // ---- the teachers walk in before everybody and look after their own class
 for(const a of staff){
  const legs=[],room=a.room,I=a.inside,road=streets(a.home),push=(k,dt,clip,o)=>{const t=legs.length?legs.at(-1).t1:0;legs.push(leg(k,t,t+dt,clip,o))},until=(t,clip,o)=>{const f=legs.length?legs.at(-1).t1:0;if(t>f)legs.push(leg('stay',f,t,clip,o))}
  const move=points=>{const path=polyline(points);push('move',lasts(path,PACE.adult,.4),'walk',{path,ramp:.4})}
  const desk=[...at(room.x+.55,-1.75),room.y,0],aisle=inside([room.x,2.5,room.y],[room.x,.2,room.y],[room.x+.12,-1.2,room.y],[room.x+.55,-1.75,room.y])
  const post=i=>[...at(-15.8+(i%4)*1.05,-.1+floor(i/4)*.62+1.0),LOW,(i%4<2?1:-1)*PI/2]
  const indoor=[I.chair[0],I.chair[1],LOW]
  move([...curve([indoor,...I.way,[...a.home.gate]],.4),...lane(road,w=>max(.45,w/2-.6),2),...lead(76,60,-1),...curve([...lead(50,12,-1),...hall(room,false),...aisle],.3)])
  const trip=legs[0].t1,set=max(16+a.i%5*2,T.bell-60-(a.i%7)*8-trip);legs[0].t0+=set;legs[0].t1+=set
  {const up=max(5,set-11),down=min(up,16);legs.unshift(leg('stay',up,set,'idle',{p:[...indoor,I.face]}));if(up>down+4)legs.unshift(leg('stay',down,up,'sit',{p:[...I.chair,I.face],seat:1}));legs.unshift(leg('stay',5,up>down+4?down:up,'idle',{p:[...indoor,I.face]}))}legs.unshift(leg('stay',0,5,'lie',{p:[...I.bed,I.a],bed:1}))
  const teach=t1=>{let t=legs.at(-1).t1;while(t<t1-.01){const dt=min(t1-t,8+r()*10);until(t+dt,r()<.6?'teach':'idle',{p:desk});t+=dt}}
  // Somebody comes late: the teacher goes to the door and has a word with him.
  const kid=people.find(q=>q.room===room&&late.has(q)),g=kid&&plan.get(kid).find(l=>l.scold)
  if(g){
   const spot=[...at(room.x-.05,2.5),room.y,0],way=curve(back(aisle),.3),len=lasts(polyline([...way.slice(0,-1),spot]),PACE.adult,.4)
   teach(g.t0-len*.35);move([...way.slice(0,-1),spot]);until(max(legs.at(-1).t1+.5,g.t1-1.3),'scold',{p:spot,scold:kid})
   move([spot,...inside([room.x-.42,1.6,room.y],[room.x-.42,-.6,room.y],[room.x+.2,-1.45,room.y],[room.x+.55,-1.75,room.y])])
  }
  teach(T.tiffin+16)
  // At tiffin half of them drink tea in the office, the others watch the children.
  const down=[...curve([...back(aisle),...back(hall(room,true))],.3)],n=a.i%2
  const seen=[...at([-13,-4.5,4.5,13,21,-18][floor(a.i/2)%6],[30.5,24,31,24,14,30.5][floor(a.i/2)%6]),NaN,0]
  if(room.up||n===0){const p=[...at(room.x+1.6,4.0),room.y,0];move(curve([...back(aisle),...inside([room.x+.2,3.3,room.y],[room.x+.5,3.9,room.y],[room.x+1.6,4.0,room.y])],.3));until(T.back-14,'idle',{p});move(curve([...inside([room.x+1.6,4.0,room.y],[room.x+.5,3.9,room.y],[room.x+.2,3.3,room.y]),...aisle],.3))}
  else{move([...down,...around([seen[0],seen[1]],1)]);const p2=polyline([...back(around([seen[0],seen[1]],-1)),...curve([...hall(room,false),...aisle],.3)]);until(T.back-lasts(p2,PACE.adult,.4)-6,'idle',{p:seen});push('move',lasts(p2,PACE.adult,.4),'walk',{path:p2,ramp:.4})}
  teach(T.close+22+(a.i%6)*2.5)
  move([...curve([...back(aisle),...back(hall(room,true)),...lead(12,78,1)],.3),...lane(turned(road),w=>max(.45,w/2-.6),2),...curve([[...a.home.gate],...back(I.way),indoor],.4)])
  {const f=legs.at(-1).t1;until(f+11,'idle',{p:[...indoor,I.face]});until(T.sleep-90,'write',{p:[...I.chair,I.face],seat:1})}until(DAY,'lie',{p:[...I.bed,I.a],bed:1})
  plan.set(a,legs)
 }
 // ---- the rickshaws
 for(const k of ricks){
  const {start,go,stop,back,drop,turn}=k.way,d=k.due,legs=[],R=RAMP.roll
  const until=(t,o)=>{const f=legs.length?legs.at(-1).t1:0;if(t>f)legs.push(leg('stay',f,t,'wait',o))},roll=(path)=>{const t=legs.at(-1).t1;legs.push(leg('move',t,t+lasts(path,PACE.rick,R),'ride',{path,ramp:R}))}
  until(d.start,{p:start});legs[0].early=1
  roll(go);until(d.leave,{p:stop});roll(back);until(d.home+2.5,{p:drop})
  const f=legs.at(-1).t1;legs.push(leg('move',f,f+lasts(turn,1.5,.6),'ride',{path:turn,ramp:.6}));until(DAY,{p:start});plan.set(k,legs)
 }
 // A game goes on while all of them are there.
 for(const s of sets){s.from=0;s.to=1e9;for(const a of s.kids){const g=plan.get(a).find(l=>l.set===s);s.from=max(s.from,g.t0+1.2);s.to=min(s.to,g.t1)}}
 return {day,plan,sets,arrived,late:[...late.keys()],match,chase,groups,news,play}
}
const turned=road=>[...road].reverse().map((p,i,l)=>[p[0],p[1],(l[i-1]||p)[2]])
function spotOf(b,x,z){const g=b.gate,d=[b.door[0]-g[0],b.door[1]-g[1]],l=hypot(...d)||1,k=min(z+.6,l*.4);return [g[0]+d[0]/l*k+d[1]/l*x,g[1]+d[1]/l*k-d[0]/l*x]}
// From the gate to a place before a stall, along the front of the others: out (1),
// back in (-1), or from there up to the road (0).
function past(p,k,w){const x=p[0]-SCHOOL.x,z=p[1]-SCHOOL.z,q=(x<0?77.3:77)+w*.2
 // To the west two trees stand in the strip: inside the first, outside the second.
 const mid=x>0?[[1.7,q-.6]]:x>-6?[[-1.4,74.6],[-3.4,75.6]]:[[-1.4,74.6],[-3.4,75.5],[-6.4,76.7],...(x<-11?[[-10.4,q+.1],[-13.2,q+.1]]:[])],way=curve(inside([.8*(x<0?-1:1)+w*.3,72.5],...mid,[x,x<0&&x>-6?76.4:q],[x,z]),.5);return k===1?way:k===-1?back(way):[[p[0],p[1]],...inside([x,q],[x,80.4])]}
// Over the yard between the steps and a spot, round the flagpole.
function around(p,k){
 const from=at(k*1.1,7.2),pole=at(-8,11),out=[from],dx=p[0]-from[0],dz=p[1]-from[1],l=dx*dx+dz*dz,t=((pole[0]-from[0])*dx+(pole[1]-from[1])*dz)/l
 if(t>0&&t<1){const q=[from[0]+dx*t,from[1]+dz*t],o=[q[0]-pole[0],q[1]-pole[1]],m=hypot(...o);if(m<1.1)out.push([pole[0]+(m>.01?o[0]/m:0)*1.3,pole[1]+(m>.01?o[1]/m:1)*1.3])}
 out.push(p);return out
}
// Where the players stand at the start: two keepers and five each before them.
export function kickoff(n){const s=n%2?1:-1,k=n>>1,q=[[14,0],[9,-4.5],[9,4.5],[5,0],[2.6,-5],[2.6,5]][k];return [...at(s*q[0],GOAL.z+q[1]),NaN,-s*PI/2]}
// The rickshaw's own ways. It waits by the road, facing the school.
function ways(k,taken){
 const road=streets(k.home),side=w=>min(1.15,w*.25),x=k.x,z=79.75
 const all=lane(road,side,5,1.1);let from=0;while(from<all.length-20&&taken.some(q=>hypot(q[0]-all[from][0],q[1]-all[from][1])<3.4))from++
 const go=all.slice(from),a=go[0],b=go[min(3,go.length-1)],yaw=aim(a,b)
 // On the road's edge at home, out of everybody's way.
 const start=[a[0]+cos(yaw)*.35,a[1]-sin(yaw)*.35,NaN,yaw],stop=[...at(x,z),NaN,-k.side*PI/2]
 taken.push(start)
 const near=go.filter(p=>k.side<0?p[0]<at(x-7,0)[0]:p[0]>at(x+7,0)[0]||abs(p[1]-at(0,83)[1])>4)
 const goPath=polyline(soften(curve([[start[0],start[1]],...near.slice(2),[...at(x+k.side*1.5,z)],[...at(x,z)]],2)))
 // Round in the road, and back along its other side.
 const homeward=lane(turned(road),side,5,1.1),u=x-k.side*1.2
 const rest=homeward.filter(p=>k.side<0?p[0]<at(u-4,0)[0]:p[0]>at(u+4,0)[0]||abs(p[1]-at(0,83)[1])>4)
 const loop=[[...at(x,z)],[...at(u,z)],[...at(u-k.side*1.6,z+1.2)],[...at(u-k.side*2.1,z+2.7)],[...at(u-k.side*1.5,z+4.3)],[...at(u,z+4.9)],[...at(u+k.side*2.5,z+4.7)]]
 const backPath=polyline(soften(curve([...loop,...rest],1.2))),e=end(backPath),h=heading(backPath,1),drop=[e[0],e[1],NaN,h]
 const f=[sin(h),cos(h)],c=[start[0]-e[0],start[1]-e[1]],turn=polyline(curve([[e[0],e[1]],[e[0]+f[0]*1.6,e[1]+f[1]*1.6],[e[0]+f[0]*2.3+c[0]*.5,e[1]+f[1]*2.3+c[1]*.5],[start[0]+f[0]*1.6,start[1]+f[1]*1.6],[start[0],start[1]]],1))
 return {start,go:goPath,stop,back:backPath,drop,turn}
}

// ---- where is he now -------------------------------------------------------
const tmp={},near=(a,b)=>atan2(sin(a-b),cos(a-b))
export function find(legs,t,hint=0){let i=hint<legs.length&&legs[hint].t0<=t?hint:0;while(i<legs.length-1&&legs[i].t1<=t)i++;return i}
// The rickshaw's own place, when somebody is on it, is passed in as `carrier`.
export function locate(g,t,out,carrier){
 const f=max(0,min(1,(t-g.t0)/(g.t1-g.t0||1)));out.d=0;out.v=0;out.lift=0
 if(g.k==='move'){
  const d=along(g,t),p=sample(g.path,d,tmp);out.x=p.x;out.y=p.y;out.z=p.z
  const w=g.clip==='ride'?min(1.5,g.path.length/4):.35;const q=sample(g.path,d+w,{}),b=sample(g.path,d-w,{});out.yaw=atan2(q.x-b.x,q.z-b.z)
  out.d=d;out.v=(along(g,t+.05)-along(g,t-.05))/.1
 }else if(g.k==='shift'){
  const u=f*f*(3-2*f),p=g.p==='rick'?carrier:g.p,q=g.q==='rick'?carrier:g.q
  out.x=p[0]+(q[0]-p[0])*u;out.z=p[1]+(q[1]-p[1])*u;out.y=p[2]+(q[2]-p[2])*u
  out.y=p[2]!==p[2]&&q[2]===q[2]?q[2]:out.y;out.yaw=p[3]+near(q[3],p[3])*u;out.d=hypot(q[0]-p[0],q[1]-p[1])*u;out.v=hypot(q[0]-p[0],q[1]-p[1])/(g.t1-g.t0)
 }else if(g.k==='aboard'){[out.x,out.z,out.y,out.yaw]=carrier}
 else{out.x=g.p[0];out.z=g.p[1];out.y=g.p[2];out.yaw=g.p[3]}
 out.f=f;return out
}
