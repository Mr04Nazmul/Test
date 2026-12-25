// The tea gardens on the hills of the north: low clipped bushes in rows round the
// slope, with a footpath between every few rows. Set up square by square round him.
import {airUniforms,airCode,airStalk} from './wind.js'
import {hills,tea} from './nature.js'
import * as T from 'three'
const {sin,cos,PI,floor,hypot,abs}=Math,SIZE=20,squares=new Map(),tmp=new T.Object3D(),color=new T.Color()
let scene,height,near,far,mat
// Leaves standing up out of a flat-topped cushion, or only the cushion.
function bush(leaves,rings,turns){
 const pos=[],rgb=[],idx=[],shape=[[.40,0],[.60,.34],[.57,.66],[.36,.80],[0,.83]].slice(0,rings+1)
 if(rings<4)shape.push([0,.82])
 shape.forEach(([r,y],j)=>{for(let i=0;i<=turns;i++){const a=i/turns*2*PI,k=1+.1*sin(a*3+j)+.06*sin(a*5+j*2);pos.push(r*k*cos(a),y,r*k*sin(a));const l=.32+.75*y;rgb.push(l,l,l*.8)
  if(i&&j){const n=turns+1,q=j*n+i;idx.push(q-n-1,q-1,q,q-n-1,q,q-n)}}})
 for(let i=0;i<leaves;i++){
  const a=i*2.39996,r=.60*Math.sqrt((i+.5)/leaves),y=.84-.42*r**3*2.2,b=a+1.3*sin(i*7),n=pos.length/3,l=.13+.05*sin(i*5),w=.045
  const x=r*cos(a),z=r*sin(a),ux=cos(b),uz=sin(b)
  pos.push(x,y-.05,z,x+ux*l*.55-uz*w,y+.05,z+uz*l*.55+ux*w,x+ux*l*.55+uz*w,y+.05,z+uz*l*.55-ux*w,x+ux*l,y+.09,z+uz*l)
  const f=1.05+.5*sin(i*3)**2;rgb.push(.7,.7,.5,f,f,f*.62,f,f,f*.62,f*1.1,f*1.15,f*.6);idx.push(n,n+1,n+2,n+1,n+3,n+2)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();return g
}
export function teaGarden(s,h,clock){
 scene=s;height=h;near=bush(46,4,9);far=bush(0,2,5)
 mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{airUniforms(s);s.vertexShader=airCode+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+airStalk(.12,1.6))}
}
function square(i,j){
 const spots=[]
 for(const [a,b,w,d] of hills){
  // Rows are rings round the top of the hill, the same distance apart everywhere.
  const x0=i*SIZE,z0=j*SIZE,k=Math.min(w,d),step=1.32/k
  for(let ring=3;ring*step<.93;ring++){
   if(ring%7===0)continue
   const t=ring*step,n=floor(2*PI*t*(w+d)/2/1.06)
   for(let m=0;m<n;m++){
    const f=m/n*2*PI+ring*.37,x=a+w*t*cos(f),z=b+d*t*sin(f)
    if(x<x0||x>=x0+SIZE||z<z0||z>=z0+SIZE)continue
    if(m%Math.max(9,floor(n/9))===0)continue // a way up between the bushes
    // Where two hills meet the first has it.
    const mine=hills.find(([u,v,p,q])=>((x-u)/p)**2+((z-v)/q)**2<.87);if(!mine||mine[0]!==a||mine[1]!==b)continue
    const r=abs(sin(x*12.9+z*78.2)*43758.5)%1;spots.push([x,height(x,z)-.07,z,.86+.26*r,r*6.28,r])
   }
  }
 }
 const cell={x:(i+.5)*SIZE,z:(j+.5)*SIZE,y:0,meshes:null}
 if(!spots.length)return cell
 cell.y=spots[0][1]
 const at=new T.InstancedBufferAttribute(new Float32Array(spots.length*16),16),tint=new T.InstancedBufferAttribute(new Float32Array(spots.length*3),3)
 spots.forEach(([x,y,z,s,a,r],k)=>{tmp.position.set(x,y,z);tmp.scale.set(s,s*(.9+.2*r),s);tmp.rotation.y=a;tmp.updateMatrix();tmp.matrix.toArray(at.array,k*16);color.setRGB(.085+.05*r,.20+.10*r,.032+.018*r).toArray(tint.array,k*3)})
 cell.meshes=[near,far].map(g=>{const o=new T.InstancedMesh(g,mat,0);o.instanceMatrix=at;o.instanceColor=tint;o.count=spots.length;o.name='Tea';o.userData.preserve=true;o.receiveShadow=true;o.castShadow=g===near;o.computeBoundingSphere();scene.add(o);return o})
 return cell
}
const REACH=Math.max(...hills.map(([,,w,d])=>hypot(w,d)))
export function streamTea(cam,q){
 const {x,y,z}=cam.position,range=y>120?0:[70,105,140,180,230][q],close=[9,14,20,28,40][q]
 if(range&&hills.some(([a,b])=>hypot(a-x,b-z)<range+REACH)){
  let made=0;const next=[]
  for(let i=floor((x-range)/SIZE);i<=floor((x+range)/SIZE);i++)for(let j=floor((z-range)/SIZE);j<=floor((z+range)/SIZE);j++){
   const k=i*1000+j,d=hypot((i+.5)*SIZE-x,(j+.5)*SIZE-z);if(!squares.has(k)&&d<=range)next.push([d,k,i,j])
  }
  // The nearest first, a few at a time.
  next.sort((a,b)=>a[0]-b[0])
  for(const [d,k,i,j] of next){if(made>5&&d>40)break;const c=square(i,j);squares.set(k,c);if(c.meshes)made++}
 }
 for(const [k,c] of squares){
  const d=hypot(c.x-x,c.z-z,Math.max(0,y-c.y-6))
  if(d>range+45){c.meshes?.forEach(o=>{o.removeFromParent();o.dispose()});squares.delete(k);continue}
  if(c.meshes){c.meshes[0].visible=d<close+SIZE*.7;c.meshes[1].visible=!c.meshes[0].visible&&d<range}
 }
}
