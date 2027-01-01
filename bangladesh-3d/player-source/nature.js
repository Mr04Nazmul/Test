import {barren} from './worn.js'
import {airUniforms,airCode,airStalk} from './wind.js'
import {mire} from './mire.js'
import {stall,laid,paved} from './stalls.js'
import {TOP,PEAK,SHED,offWalk,open as teaOpen,ROW,LANE} from './teapath.js'
import {roads,bridges,fields,sites as plots,line,LIMIT} from './land.js'
import {grasses} from "./delta.js"
import {maath,NEAR,dwindle,AFAR,afarM,clump,vergeSquares,turf,agacha,kochugach,bichuti,fuljhar,jhorapata} from "./flora.js"
import grove from "./grove.js"
import {glance} from './sight.js'
import {bent,middle,press,presses,trodden,aside,wader} from './real.js'
import * as T from 'three'
import layout from './layout.json' with {type:'json'}
const {sin,cos,abs,hypot,max,min}=Math
// Compact support keeps road elevations and parcels fixed.
export function rise(x,z){
 if(z>-350)return 0
 let h=0
 for(const [a,b,w,d,v] of ridges){
  const t=1-((x-a)/w)**2-((z-b)/d)**2
  if(t>0)h+=v*t*t
 }
 return h*(1+.051*sin(x*.18+z*.06)+.033*cos(z*.21))
}
// The tea hills of the north, the same numbers as in outskirts.py.
export const hills=[[-50,-770,75,88,17],[115,-790,58,96,15],[-262,-775,74,100,20],[110,-946,64,42,10],[-255,-935,68,50,13],
 [40,-1118,112,88,20],[-226,-1114,56,86,15],[-424,-1112,88,90,18],[-55,-1365,84,100,22],[-300,-1366,112,98,24]]
// The high wooded hills of the north-east, the same numbers as in outlands.py.
const wilds=[[1000,-1300,190,165,34],[815,-1345,110,112,19],[1215,-1330,130,130,22]]
const ridges=[[-42,-444,65,73,15],[18,-483,61,80,18],[26,-407,61,50,8],[-229,-493,48,30,5],[469,-434,40,76,9],...hills,...wilds]
const segments=[]
for(const {points,width} of [...roads.map(r=>({...r,points:line(r)})),...bridges,...layout.buildings.map(s=>({points:s.access,width:2})),...plots.map(s=>({points:s.access,width:2}))]){
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z
  segments.push({x,z,dx,dz,r:width*.5,len:dx*dx+dz*dz||1})
 }
}
const lots=[...plots,...layout.buildings.map(s=>({...s,w:s.width,d:s.depth,a:s.rotation*Math.PI/180}))].map(s=>({...s,c:cos(s.a),v:sin(s.a)}))
// By squares, so that a question about one place does not go through the whole land.
const SQUARE=32,squares=[new Map(),new Map()]
const file=(map,o,x0,z0,x1,z1)=>{for(let i=Math.floor(x0/SQUARE);i<=Math.floor(x1/SQUARE);i++)for(let j=Math.floor(z0/SQUARE);j<=Math.floor(z1/SQUARE);j++){const k=i*4096+j;(map.get(k)||map.set(k,[]).get(k)).push(o)}}
for(const t of segments)file(squares[0],t,min(t.x,t.x+t.dx)-12,min(t.z,t.z+t.dz)-12,max(t.x,t.x+t.dx)+12,max(t.z,t.z+t.dz)+12)
for(const t of lots){const r=8+hypot(t.w,t.d)/2;file(squares[1],t,t.x-r,t.z-r,t.x+r,t.z+r)}
export function clearance(x,z){
 const here=Math.floor(x/SQUARE)*4096+Math.floor(z/SQUARE)
 const near=(squares[0].get(here)||[]).filter(t=>abs(t.x+t.dx*.5-x)<abs(t.dx)*.5+12&&abs(t.z+t.dz*.5-z)<abs(t.dz)*.5+12)
 const sites=(squares[1].get(here)||[]).filter(t=>hypot(t.x-x,t.z-z)<8+hypot(t.w,t.d)/2)
 return (u,v)=>{
  if(paved(u,v))return false
  if(u>226.45&&u<234&&v>86.42&&v<88.9 || u>226.48&&u<229.1&&v>=88.9&&v<100)return false
  for(const t of sites){
   const a=u-t.x,b=v-t.z
   if(abs(a*t.c-b*t.v)<t.w*.5+.35&&abs(a*t.v+b*t.c)<t.d*.5+.35)return false
  }
  for(const t of near){
   const a=u-t.x,b=v-t.z,k=max(0,min(1,(a*t.dx+b*t.dz)/t.len))
   if((a-k*t.dx)**2+(b-k*t.dz)**2<(t.r+.08)**2)return false
  }
  return true
 }
}
// Places by the water that are used every day: nothing tall is sown there, and
// what stands there already goes. [x, z, radius]
const worn=new Map(),bareAt=(x,z)=>{for(const [a,b,r] of worn.get(Math.floor(x/8)*4096+Math.floor(z/8))||[])if((a-x)**2+(b-z)**2<r*r)return true;return false}
export function wear(spots){
 const hit=new Set();for(const t of spots){const [x,z,r]=t;for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){const k=i*4096+j;(worn.get(k)||worn.set(k,[]).get(k)).push(t);hit.add(i+'/'+j+'/')}}
 const none=new T.Matrix4()
 for(const [key,parts] of tiles)if(hit.has(key.slice(0,key.lastIndexOf('/')+1)))for(const o of parts){const a=o.instanceMatrix.array;let n=0;for(let i=0;i<a.length;i+=16)if(bareAt(a[i+12],a[i+14])){none.makeScale(0,0,0).setPosition(a[i+12],a[i+13],a[i+14]).toArray(a,i);n++}if(n)o.instanceMatrix.needsUpdate=true}
}
// How much of the grass is left, of what the ground could carry.
const SPARSE=.27
function tuft(kind){
 const p=[],c=[],index=[]
 for(let i=0;i<(kind===0?13:kind===1?23:11);i++){
  const a=i*2.39996,r=.36*(i%5)/5,len=.136+.115*(.5+.5*sin(i*9)),w=kind===2?.069:kind===1?.009:.014
  const steps=kind===0?3:6
  for(let j=0;j<=steps;j++){
   let u=j/steps,d=r+len*(.32*u+.51*u*u)*(kind===2?2:1),y=len*u*(1.35-.54*u)*(1-.29*cos(i*4))
   if(kind===2)y=.35*u-.27*u*u+.09*u*sin(i)
   let width=w*(kind===2?Math.pow(sin(u*Math.PI),.68):1-u*u)
   let o=p.length/3
   for(let k of [-1,1]){
    p.push(d*cos(a)-k*width*sin(a),y+k*width*.19,d*sin(a)+k*width*cos(a))
    const tint=(.18+.84*u)*(.92+k*.08)
    c.push(tint*(.68+.18*cos(i)),tint,tint*.53)
   }
   if(j)index.push(o-2,o-1,o,o,o-1,o+1)
  }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(index);g.computeVertexNormals()
 return g
}
// On the outer hills the tea stands close and nothing else grows under it.
export const tea=(x,z)=>z<-650&&hills.some(([a,b,w,d])=>((x-a)/w)**2+((z-b)/d)**2<.9)
// But on the footpaths between the rows, and round the round house, there is grass.
const lawn=(x,z)=>{
 const off=offWalk(x,z);if(off<.95||hypot(x-TOP[0],z-TOP[1])<4.2||hypot(x-SHED[0],z-SHED[1])<2)return false
 if(teaOpen(x,z))return true
 const h=hills.find(([a,b,w,d])=>((x-a)/w)**2+((z-b)/d)**2<.9);if(!h)return false
 const ring=hypot((x-h[0])/h[2],(z-h[1])/h[3])*min(h[2],h[3])/ROW,k=ring/LANE
 return ring<2||abs(k-Math.round(k))*LANE<.5
}
export const botanical=[]
const shapes=[0,1,2].map(tuft),tiles=new Map(),tmp=new T.Object3D(),color=new T.Color()
const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
let ready=false
let sow=null,lastX=0,lastZ=0
// Where a mat is spread no tuft stands: what grows there is taken away, and it
// is not sown again.
const bare=new Map()
let shade=null;const shed=()=>{shade=new Map();for(const t of grove){const r=min(9,t.radius||4);for(let i=Math.floor((t.x-r)/8);i<=Math.floor((t.x+r)/8);i++)for(let j=Math.floor((t.z-r)/8);j<=Math.floor((t.z+r)/8);j++){const k=i*4096+j;(shade.get(k)||shade.set(k,[]).get(k)).push([t.x,t.z,r])}};return shade}
const under=(x,z)=>(shade||shed()).get(Math.floor(x/8)*4096+Math.floor(z/8))||[]
const matted=(u,v)=>{if(stall(u,v))return true;for(const [x,z] of bare.get(Math.floor(u/8)+'/'+Math.floor(v/8))||[])if(hypot(u-x,v-z)<1.6)return true;return false}
export function spread(x,z){
 laid(x,z);const k=Math.floor(x/8)+'/'+Math.floor(z/8);if(bare.get(k)?.some(p=>hypot(p[0]-x,p[1]-z)<.3))return
 for(const i of new Set([-1.6,1.6].map(d=>Math.floor((x+d)/8))))for(const j of new Set([-1.6,1.6].map(d=>Math.floor((z+d)/8)))){const l=bare.get(i+'/'+j)||bare.set(i+'/'+j,[]).get(i+'/'+j);l.push([x,z])
  for(const [key,parts] of tiles)if(key.startsWith(i+'/'+j+'/'))for(const o of parts){const e=o.instanceMatrix.array;let n=0;for(let q=0;q<e.length;q+=16)if(hypot(e[q+12]-x,e[q+14]-z)<1.6){e.fill(0,q,q+11);n++}if(n)o.instanceMatrix.needsUpdate=true}}
}
// ---- grass seen from afar -------------------------------------------------------
//
// The tufts reach some twenty metres on a phone; beyond them the land used to lie
// bare until he came. Now wide clumps stand wherever grass grows, out to where the
// haze takes over, from the first picture on. They are found a plot at a time, always
// beyond the edge of what is shown.
const REACH=[95,115,130,150,170],found=new Map(),look=glance(20),ball=new T.Sphere(new T.Vector3(),7),turnUp=new T.Matrix4(),hue=new T.Color()
let far=null,farAll=false,farX=1e9,farZ=1e9,ring=[],roadside=[]
function plot(i,j,height,bank){
 const X=i*8+4,Z=j*8+4,out=[];if(abs(X)>LIMIT||abs(Z)>LIMIT)return out
 const free=clearance(X,Z);let seed=(i*19349663^j*83492791)^977
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let k=0;k<110;k++){
  const u=X-4+rand()*8,v=Z-4+rand()*8,a=rand(),b=rand(),c=rand(),e=rand()
  const wild=.5+.27*sin(u*.41+1.7*sin(v*.23))+.23*sin(v*.67-u*.19+sin(u*.9)),inside=min(1,max(0,(wild-.38)/.34)),thick=inside*inside*(3-2*inside)
  if(a>SPARSE*(.28+1.82*thick)*.84||!free(u,v)||bareAt(u,v)||barren(u,v)||matted(u,v))continue
  const h=height(u,v);if(h<.3||bank(u,v)<1.5||abs(u-102)<7.7&&v>77.8&&v<96.6||fields.some(([a,b,c,d])=>u>a&&u<c&&v>b&&v<d)||h>2.6&&tea(u,v)||offWalk(u,v)<1.4||mire(u,v)>.5||u>83&&u<134&&v>-223&&v<-213.4)continue
  const r=(.8+.5*b)*(.72+.34*thick),y=r*(.70+.85*wild*wild+.3*c)*.9
  spotF.position.set(u,h-.03,v);spotF.rotation.y=e*6.28;spotF.scale.set(r,y,r);spotF.updateMatrix()
  out.push([spotF.matrix.clone(),.88+.50*c,.95+.32*c,.66+.2*c,b])
 }
 return out
}
const spotF=new T.Object3D()
export function farGrass(scene,cam,q,height,bank){
 if(!clump)return
 if(!far){far=new T.InstancedMesh(clump,afarM,9000);far.name='Afar ghash';far.count=0;far.frustumCulled=false;far.receiveShadow=true;far.userData.preserve=true;far.setColorAt(0,hue.setRGB(1,1,1));far.instanceMatrix.setUsage(T.DynamicDrawUsage);far.instanceColor.setUsage(T.DynamicDrawUsage);scene.add(far);look.soon()}
 const p=cam.position,R=REACH[q];if(p.y>60){far.visible=false;farX=1e9;return}
 const jump=hypot(p.x-farX,p.z-farZ)
 if(jump>6||!farAll){
  // After a jump all at once; while he walks, some plots in each frame.
  let left=jump>60?1e9:5;farAll=true;farX=p.x;farZ=p.z;AFAR.value=R;ring=[]
  const E=R+10;for(let i=Math.floor((p.x-E)/8);i<=Math.floor((p.x+E)/8);i++)for(let j=Math.floor((p.z-E)/8);j<=Math.floor((p.z+E)/8);j++){
   const d=hypot(i*8+4-p.x,j*8+4-p.z);if(d>E)continue
   const key=i*4096+j;let l=found.get(key);if(!l){if(left--<=0){farAll=false;continue}found.set(key,l=plot(i,j,height,bank))}
   if(l.length)ring.push([i*8+4,j*8+4,l])
  }
  const v=vergeSquares(p,E,jump>60?1e9:2);roadside=v.out;if(!v.all)farAll=false
  if(found.size>2600)for(const k of found.keys()){const i=Math.round(k/4096),j=k-i*4096;if(hypot(i*8-p.x,j*8-p.z)>R*2)found.delete(k)}
  look.soon()
 }
 if(!look.ask(cam,q))return
 const at=far.instanceMatrix.array,tint=far.instanceColor.array;let n=0
 const put=(m,r,g,b)=>{m.toArray(at,n*16);tint[n*3]=r;tint[n*3+1]=g;tint[n*3+2]=b;n++}
 for(const [x,z,l] of ring){const d=hypot(x-p.x,z-p.z);ball.center.set(x,height(x,z),z);ball.radius=7;if(!look.frustum.intersectsSphere(ball))continue;const most=d>75?.34:d>45?.62:1;for(const e of l)if(e[4]<most&&n<9000)put(e[0],e[1],e[2],e[3])}
 for(const s of roadside){const d=hypot(s.x-p.x,s.z-p.z);ball.center.set(s.x,2,s.z);ball.radius=17;if(!look.frustum.intersectsSphere(ball))continue;const step=d>70?6:d>40?4:3,l=s.sown.grass;for(let k=0;k<l.length&&n<9000;k+=step)put(turnUp.copy(l[k][2]).scale(wide),l[k][3].r,l[k][3].g,l[k][3].b)}
 far.count=n;far.visible=n>0;far.instanceMatrix.clearUpdateRanges();far.instanceMatrix.addUpdateRange(0,n*16);far.instanceColor.clearUpdateRanges();far.instanceColor.addUpdateRange(0,n*3);far.instanceMatrix.needsUpdate=far.instanceColor.needsUpdate=true
}
const wide=new T.Vector3(1.15,1.5,1.15)
export function meadow(scene,cam,q,time,height,bank,grade=q){
 if(!ready){
  ready=true
  mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.37;\n#include <opaque_fragment>')
   airUniforms(s);s.uniforms.pressed=press;s.uniforms.bent=bent;s.uniforms.middle=middle;s.uniforms.wader=wader;s.uniforms.reach=NEAR
   s.vertexShader='uniform float reach;\n'+presses+airCode+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   `+dwindle()+airStalk(.95,2.4)+trodden+aside)
  }
 }
 const {x,y,z}=cam.position,range=[18,24,29,34,38][q],wanted=new Set(),all=!tiles.size||hypot(x-lastX,z-lastZ)>7
 // Stable seeded prefixes. Thin individual instances instead of swapping a tile.
 function densityAt(parts,d){
  for(const o of parts){
   o.visible=d<range+6
  }
 }
 const altitude=Math.max(0,y-height(x,z)-2);let best=null,wait=1e9,empty=0
 if(altitude<range+4)for(let i=Math.floor((x-range-4)/8);i<=Math.floor((x+range+4)/8);i++)for(let j=Math.floor((z-range-4)/8);j<=Math.floor((z+range+4)/8);j++){
  const X=i*8+4,Z=j*8+4,dist=hypot(X-x,Z-z,altitude)
  if(dist>range+4||abs(X)>LIMIT||abs(Z)>LIMIT)continue
  const key=[i,j,grade].join('/')
  wanted.add(key)
  if(tiles.has(key)){densityAt(tiles.get(key),dist);continue}
  // While he walks they are sown one at a time, the nearest first.
  if(!all){empty++;if(dist<wait){wait=dist;best=[i,j,best]}if(!(sow&&(sow[0]===i&&sow[1]===j||sow[2]?.[0]===i&&sow[2][1]===j)))continue}
  const free=clearance(X,Z),groups=Array.from({length:12},()=>[])
  let seed=(i*73856093 ^ j*19349663)^173
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let k=0;k<[310,545,870,1100,1330][grade];k++){
   const u=X-4+rand()*8,v=Z-4+rand()*8,h=height(u,v)
   if(abs(u)>LIMIT-.35||abs(v)>LIMIT-.35||h<-.055||!free(u,v)||bareAt(u,v))continue
   if(abs(u-102)<7.7 && v>77.8 && v<96.6)continue
   if(fields.some(([a,b,c,d])=>u>a&&u<c&&v>b&&v<d)||h>2.6&&tea(u,v)&&!lawn(u,v)||offWalk(u,v)<.95||hypot(u-SHED[0],v-SHED[1])<2.2||hypot(u-PEAK[0],v-PEAK[1])<4.2)continue
   const d=bank(u,v),density=.84+.21*sin(.94*u+sin(v))+.19*cos(v*1.47+u*.4)
   if(rand()>density||d<.3&&rand()<.83)continue
   if(u>83&&u<134&&v>-223&&v<-213.4&&rand()<.93)continue
   if(mire(u,v)>.12+.8*rand())continue
   let kind=d<3.65?1:rand()<.011?2:0
   if(grade>0&&d>2){
    const pick=rand()
    const type=pick<.004&&grade>1?2:pick<.016?1:pick<.21?0:-1
    if(botanical[type])kind=type+3
    if(kind===0&&botanical[3])kind=6
   }
   if(grasses.Short&&kind!==2&&kind!==5&&rand()<.38)kind=d<4?8:sin(u*.5)+cos(v*.45)>1.27?9:7
   const wild=.5+.27*sin(u*.41+1.7*sin(v*.23))+.23*sin(v*.67-u*.19+sin(u*.9))
   // As thin as the trees: small clumps here and there, open ground between them.
   const inside=min(1,max(0,(wild-.38)/.34)),thick=inside*inside*(3-2*inside);if(rand()>SPARSE*(.28+1.82*thick))continue
   const scale=(.69+.74*rand()+.38*density)*(.80+.36*wild)*(.72+.34*thick)
   if(barren(u,v)||matted(u,v)){rand();rand();rand();continue}
   groups[kind].push([u,h-.028,v,scale,rand()*6.28,rand(),.70+.85*wild*wild+.3*rand()])
  }
  // Under the trees lies what they have shed.
  const trees=under(X,Z);if(trees.length)for(let k=0;k<[14,22,34,46,60][grade];k++){const u=X-4+rand()*8,v=Z-4+rand()*8,c=rand(),a=rand()*6.28;if(!trees.some(([x,z,r])=>hypot(x-u,z-v)<r*(.4+.8*c))||!free(u,v))continue;const h=height(u,v);if(h<1.2||matted(u,v))continue;groups[c<.55?10:11].push([u,h,v,.7+.6*c,a,rand(),1])}
  let parts=[]
  groups.forEach((g,k)=>{
   if(!g.length)return
   const weed=k===2||k===5?kochugach:k===3?bichuti:k===4?fuljhar:k>=10?jhorapata[k-10]:null,card=k===0||k>=6&&k<9,o=new T.InstancedMesh(weed||(card?turf:grasses.Dry&&k===9?grasses.Dry:shapes[k]),weed||card?maath:mat,g.length)
   o.name='Meadow '+key;o.layers.set(1);o.receiveShadow=true;o.userData.preserve=true
   g.forEach(([u,h,v,r,a,c,tall],idx)=>{
    tmp.position.set(u,h,v);tmp.rotation.y=a;tmp.scale.set(r,k===1?r*3.4:r,r);if(weed)tmp.scale.setScalar(k>=10?r:r*[0,0,.75,.62,.5,.6][k]);else if(k>=3)tmp.scale.multiplyScalar(k===6?.96:k===3?.72:.73);if(k<10)tmp.scale.y*=weed?.8+.3*tall:tall;tmp.updateMatrix()
    o.setMatrixAt(idx,tmp.matrix)
    o.setColorAt(idx,weed?color.setRGB(1.05+.4*c,.98+.3*c,.80+.2*c):card?color.setRGB(.88+.50*c,.95+.32*c,.66+.2*c):k===9?color.setRGB(.47,.34,.135):k>=7?color.setRGB(.125+.14*c,.215+.16*c,.038):k>=3?color.setRGB(.70+c*.42,.78+c*.2,.56+c*.2):color.setRGB(.21+c*.17,.25+c*.12,.060+c*.05))
   })
   parts.push(o);scene.add(o)
  })
  for(const o of parts)o.computeBoundingSphere()
  densityAt(parts,dist)
  tiles.set(key,parts)
 }
 sow=best;if(best?.[2])best[2]=best[2].slice(0,2);lastX=x;lastZ=z;NEAR.value=range
 for(const [key,parts] of tiles)if(!wanted.has(key)){
  for(const o of parts){o.removeFromParent();o.dispose()}
  tiles.delete(key)
 }
}

// Place clustered stands only in unoccupied riparian or upland areas.
export function woods(base){
 const added=[]
 let seed=17071
 const rand=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296)
 const pockets=[[-78,-453],[-20,-486],[47,-434],[15,-381],[462,-380],[-56,-157],[-16,-195],[54,-135],[-77,-122],[23,-62],[291,62],[289,115],[214,48],[210,139],[276,151]]
 pockets.push([-96,-125],[-69,-72],[8,-208],[70,-170],[85,-123],[301,105],[309,45],[194,54],[191,126],[-90,-422],[-45,-487],[40,-468])
 for(const [x0,z0] of pockets)for(let i=0;i<80;i++){
  let a=rand()*6.283,r=rand()**.58*25,x=x0+r*cos(a),z=z0+r*sin(a)
  if(abs(x)>490||abs(z)>490||!clearance(x,z)(x,z))continue
  const bend=266+41*sin((z-244)*.008)+22*sin(z*.016)+.19*max(0,z-180)
  if(abs(x-bend)<30||layout.ponds.some(([a,b,w,h])=>hypot((x-a)/w,(z-b)/h)<1.29))continue
  const free=clearance(x,z)
  if(!Array.from({length:12},(_,j)=>free(x+4.6*cos(j*.524),z+4.6*sin(j*.524))).every(Boolean))continue
  if(layout.fields.some(([a,b,c,d])=>x>a-6&&x<c+6&&z>b-6&&z<d+6))continue
  if(base.some(t=>(t.x-x)**2+(t.z-z)**2<29)||added.some(t=>(t.x-x)**2+(t.z-z)**2<27))continue
  added.push({id:'riparian-'+added.length,x,z,height:5.2+rand()*6,radius:4.5,asset:rand()<.57?'tree_small_02':'jacaranda_tree',rotation:rand()*6.28,group:'woodland'})
 }
 // Plant broken stands rather than an evenly spaced ring. The same entries
 // drive canopy occlusion, render LOD and the Rapier trunk colliders.
 for(const [cx,cz,w,h] of layout.ponds){
  for(let k=0;k<15;k++){
   const heading=k*2.39996+cx*.71
   if(sin(heading*3+cz)<-.58)continue
   for(let j=0;j<6;j++){
    const a=heading+(rand()-.5)*.45
    const r=1+.067*sin(3*a)+.042*sin(7*a+cx)+(5.7+rand()*10)/min(w,h)
    const x=cx+cos(a)*r*w,z=cz+sin(a)*r*h
    if(abs(x)>488||abs(z)>488||layout.fields.some(([l,t,b,d])=>x>l&&x<b&&z>t&&z<d))continue
    const small=j>1,height=small?1.9+rand()*3:6.4+rand()*5.6,radius=height*.59
    const free=clearance(x,z)
    if(!free(x,z)||!Array.from({length:8},(_,i)=>free(x+radius*cos(i*.7854),z+radius*sin(i*.7854))).every(Boolean))continue
    if(base.some(t=>(t.x-x)**2+(t.z-z)**2<(radius+1.7)**2)||added.some(t=>(t.x-x)**2+(t.z-z)**2<(.56*(radius+t.radius))**2))continue
    added.push({id:'bank-tree-'+added.length,x,z,height,radius,rotation:rand()*6.28,asset:small?'island_tree_03':rand()>.38?'tree_small_02':'jacaranda_tree',group:'woodland'})
   }
  }
 }
 return base.concat(added)
}
