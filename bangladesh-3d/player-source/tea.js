// The tea gardens on the hills of the north: flat clipped hedges in rows round the
// slope, with a grassy footpath between every few rows. Set up square by square
// round him; the bushes right beside him have every leaf.
import {airUniforms,airCode,airStalk} from './wind.js'
import {hills} from './nature.js'
import {open,ROW,LANE} from './teapath.js'
import * as T from 'three'
const {sin,cos,PI,floor,hypot,abs,sqrt,sign,min,max}=Math,SIZE=20,GAP=1.08,squares=new Map(),tmp=new T.Object3D(),color=new T.Color()
const up=new T.Vector3(0,1,0),lean=new T.Vector3(),turn=new T.Quaternion()
// Where the bushes with all their leaves stand now: x, z, how far they reach.
const focus={value:new T.Vector3(0,0,0)}
let scene,height,near,far,mat,hero
// The outline from above, between an ellipse and a box, so that neighbours in a
// row close up to one hedge.
const outline=a=>{const c=cos(a),s=sin(a),k=(abs(c)**3.2+abs(s)**3.2)**(-1/3.2);return [.68*k*c,.53*k*s]}
const PROFILE=[[.42,.02],[.74,.17],[.95,.42],[1,.62],[.95,.74],[.8,.80],[0,.83]]
// Shoots and leaves standing out of a flat cushion, or only the cushion.
function bush(leaves,rings,turns,fine){
 const pos=[],nor=[],rgb=[],idx=[]
 const shape=rings>4?PROFILE:[PROFILE[0],PROFILE[2],PROFILE[4],PROFILE[6]]
 const swell=a=>1+.05*sin(a*3+1)+.035*sin(a*5+4)
 shape.forEach(([r,y],j)=>{for(let i=0;i<=turns;i++){
  const a=i/turns*2*PI,[ox,oz]=outline(a),k=r*swell(a)*(fine?.93:1);pos.push(ox*k,y*(fine?.95:1)+(r?.0:.012),oz*k)
  const flat=y>.77?3:y>.7?1:.25,l=hypot(ox,flat*.55,oz);nor.push(ox/l,flat*.55/l,oz/l)
  const v=(.16+.92*(y/.83)**1.5)*(fine?.72:1);rgb.push(v*.94,v,v*.8)
  if(i&&j){const n=turns+1,q=j*n+i;idx.push(q-n-1,q-1,q,q-n-1,q,q-n)}}})
 // Bare brown stems show under the leaves.
 if(fine)for(let i=0;i<7;i++){
  const a=i*2.4,n=pos.length/3,x=.12*cos(a),z=.1*sin(a),u=.32*cos(a),v=.27*sin(a),w=.012
  for(const [X,Y,Z] of [[x-w,-.05,z],[x+w,-.05,z],[u-w,.42,v],[u+w,.42,v]]){pos.push(X,Y,Z);nor.push(cos(a),.3,sin(a));rgb.push(1.05,.42,.7)}
  idx.push(n,n+1,n+2,n+1,n+3,n+2)
 }
 const leaf=(x,y,z,nx,ny,nz,dir,rise,l,w,shade,young)=>{
  // Two halves folded along the midrib.
  const n=pos.length/3,ux=cos(dir),uz=sin(dir),f=cos(rise),g=sin(rise),dx=ux*f,dy=g,dz=uz*f,sx=-uz*w,sz=ux*w
  pos.push(x,y,z, x+dx*l*.46+sx,y+dy*l*.46+w*.6,z+dz*l*.46+sz, x+dx*l*.46-sx,y+dy*l*.46+w*.6,z+dz*l*.46-sz, x+dx*l,y+dy*l-.1*l,z+dz*l)
  for(let i=0;i<4;i++){nor.push(nx,ny,nz);const t=shade*[.74,1.03,.93,1.12][i];rgb.push(t*(young?1.55:.98),t*(young?1.22:1),t*(young?.85:.9))}
  idx.push(n,n+1,n+3,n,n+3,n+2)
 }
 const rnd=i=>{const v=sin(i*127.1+leaves)*43758.5453;return v-floor(v)}
 for(let i=0;i<leaves;i++){
  const top=rnd(i)<(fine?.63:.72),a=i*2.39996+rnd(i+9)
  if(top){
   const [ox,oz]=outline(a),r=sqrt(rnd(i+31))*.97,x=ox*r,z=oz*r,y=.80-.09*r**5+.03*rnd(i+77),young=rnd(i+5)<.34,l=(fine?.092:.15)*(.75+.5*rnd(i+3))
   leaf(x,y-.02,z,ox*r*.5,1,oz*r*.5,a+2.4*(rnd(i+13)-.5),young?.75+.6*rnd(i+8):.1+.5*rnd(i+8),young?l*.95:l,l*(young?.2:.27),young?1.35:.86+.25*rnd(i+21),young)
  }else{
   const [ox,oz]=outline(a),h=rnd(i+41)**.8,y=.2+.56*h,k=.8+.2*min(1,h*2.2),l=(fine?.12:.16)*(.75+.5*rnd(i+3)),m=hypot(ox,oz)
   leaf(ox*k,y,oz*k,ox/m,.45,oz/m,a+1.5*(rnd(i+13)-.5),.35-.9*rnd(i+8),l,l*.27,(.42+.55*h)*(.85+.3*rnd(i+21)),false)
  }
 }
 const g=new T.BufferGeometry();for(const [k,v] of [['position',pos],['normal',nor],['color',rgb]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.normalizeNormals();return g
}
// `hides`: nothing is drawn where the bushes with leaves are standing.
function cloth(hides){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{airUniforms(s);s.uniforms.focus=focus
  s.vertexShader='varying vec3 bush;uniform vec3 focus;\n'+airCode+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbush=position+instanceMatrix[3].xyz*vec3(1.7,0.,1.3);\n'+airStalk(.10,1.6)+(hides?'if(distance(instanceMatrix[3].xz,focus.xy)<focus.z)transformed=vec3(0.);':''))
  // Leaves are lit like the bush they are on, whichever side of them is seen.
  s.fragmentShader='varying vec3 bush;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))
   .replace('#include <color_fragment>',`#include <color_fragment>
   ${`{vec3 q=bush*19.;float a=sin(q.x+1.7*sin(q.z*.8+q.y))*sin(q.y*1.25+1.3*sin(q.x*.7))*sin(q.z*1.1+1.5*sin(q.y*.9+q.x*.5));vec3 w=bush*43.;float b=sin(w.x+sin(w.y*1.3))*sin(w.z+sin(w.x*.8))*sin(w.y+w.z*.4);
    float away=length(vViewPosition),k=1.-smoothstep(28.,75.,away);diffuseColor.rgb*=1.+k*(.6*max(a,-.6)+.5*max(b,-.7));}`}`)
 }
 m.customProgramCacheKey=()=>'tea'+hides
 return m
}
export function teaGarden(s,h){
 scene=s;height=h;mat=cloth(true);near=bush(74,7,12);far=bush(0,4,8)
 const g=bush(640,7,12,true);hero=new T.InstancedMesh(g,cloth(false),700);hero.count=0;hero.name='Tea';hero.userData.preserve=true;hero.frustumCulled=false;hero.receiveShadow=hero.castShadow=true
 hero.instanceColor=new T.InstancedBufferAttribute(new Float32Array(2100),3);hero.instanceMatrix.setUsage(T.DynamicDrawUsage);hero.visible=false;hero.at=new T.Vector3(1e9,0,0);scene.add(hero)
}
function square(i,j){
 const spots=[],x0=i*SIZE,z0=j*SIZE
 for(const [a,b,w,d] of hills){
  if(b>-650)continue
  // Rows are rings round the top of the hill, the same distance apart everywhere.
  const k=min(w,d),step=ROW/k,gx=max(x0-a,0,a-x0-SIZE)/w,gz=max(z0-b,0,b-z0-SIZE)/d;if(hypot(gx,gz)>1)continue
  for(let ring=3;ring*step<.93;ring++){
   if(ring%LANE===0)continue
   const t=ring*step,n=floor(2*PI*t*sqrt((w*w+d*d)/2)/GAP)
   for(let m=0;m<n;m++){
    const f=m/n*2*PI+ring*.37,x=a+w*t*cos(f),z=b+d*t*sin(f)
    if(x<x0||x>=x0+SIZE||z<z0||z>=z0+SIZE)continue
    // Straight ways up, the same through every row.
    if(abs(sin(2*(f-.7)))*t*k*.5<.72||open(x,z))continue
    // Where two hills meet the first has it.
    const mine=hills.find(([u,v,p,q])=>((x-u)/p)**2+((z-v)/q)**2<.87);if(!mine||mine[0]!==a||mine[1]!==b)continue
    const r=abs(sin(x*12.9+z*78.2)*43758.5)%1;spots.push([x,height(x,z)-.05,z,r,Math.atan2(-d*cos(f),-w*sin(f))+(r>.5?PI:0),hypot(w*sin(f),d*cos(f))/sqrt((w*w+d*d)/2)])
   }
  }
 }
 const cell={x:(i+.5)*SIZE,z:(j+.5)*SIZE,y:0,meshes:null}
 if(!spots.length)return cell
 cell.y=spots[0][1];cell.n=spots.length
 const at=new T.InstancedBufferAttribute(new Float32Array(spots.length*16),16),tint=new T.InstancedBufferAttribute(new Float32Array(spots.length*3),3)
 spots.forEach(([x,y,z,r,a,wide],k)=>{
  // The table is clipped along the slope, the stems stand upright.
  lean.set(height(x-.7,z)-height(x+.7,z),1.4,height(x,z-.7)-height(x,z+.7)).normalize().lerp(up,.25).normalize()
  tmp.position.set(x,y,z);tmp.scale.set(max(.86,min(1.25,wide))*(.98+.1*r),.88+.16*(r*7%1),.96+.12*(r*3%1));tmp.quaternion.setFromUnitVectors(up,lean).multiply(turn.setFromAxisAngle(up,a));tmp.updateMatrix();tmp.matrix.toArray(at.array,k*16)
  // Blocks that were plucked are darker, those with a new flush light and yellowish.
  const fresh=.5+.5*sin(x*.061+1.6*sin(z*.043))*cos(z*.057+.8),v=.9+.2*(r*11%1)
  color.setRGB((.060+.075*fresh)*v,(.150+.105*fresh)*v,(.020+.012*fresh)*v).toArray(tint.array,k*3)})
 cell.at=at;cell.tint=tint
 cell.meshes=[near,far].map(g=>{const o=new T.InstancedMesh(g,mat,0);o.instanceMatrix=at;o.instanceColor=tint;o.count=spots.length;o.name='Tea';o.userData.preserve=true;o.receiveShadow=true;o.castShadow=g===near;o.computeBoundingSphere();scene.add(o);return o})
 return cell
}
const REACH=max(...hills.map(([,,w,d])=>hypot(w,d)))
// Those nearest to him, taken out of their squares.
function dress(x,z,r){
 let n=0;const M=hero.instanceMatrix.array,C=hero.instanceColor.array
 for(const c of squares.values())if(c.meshes&&hypot(max(abs(c.x-x)-SIZE/2,0),max(abs(c.z-z)-SIZE/2,0))<r)for(let k=0;k<c.n&&n<700;k++){
  const o=k*16,A=c.at.array;if(hypot(Math.fround(A[o+12])-x,A[o+14]-z)>=r)continue
  for(let e=0;e<16;e++)M[n*16+e]=A[o+e]
  for(let e=0;e<3;e++)C[n*3+e]=c.tint.array[k*3+e];n++
 }
 hero.count=n;hero.visible=n>0;hero.instanceMatrix.needsUpdate=hero.instanceColor.needsUpdate=true;focus.value.set(x,z,n<700?r:0);if(n>=700)hero.visible=false
}
export function streamTea(cam,q){
 const {x,y,z}=cam.position,range=y>120?0:[80,115,150,190,240][q],close=[10,15,21,29,42][q]
 let made=0
 if(range&&hills.some(([a,b])=>b<-650&&hypot(a-x,b-z)<range+REACH)){
  const next=[]
  for(let i=floor((x-range)/SIZE);i<=floor((x+range)/SIZE);i++)for(let j=floor((z-range)/SIZE);j<=floor((z+range)/SIZE);j++){
   const k=i*1000+j,d=hypot((i+.5)*SIZE-x,(j+.5)*SIZE-z);if(!squares.has(k)&&d<=range)next.push([d,k,i,j])
  }
  // The nearest first, a few at a time.
  next.sort((a,b)=>a[0]-b[0])
  for(const [d,k,i,j] of next){if(made>5&&d>40)break;const c=square(i,j);squares.set(k,c);if(c.meshes)made++}
 }
 for(const [k,c] of squares){
  const d=hypot(c.x-x,c.z-z,max(0,y-c.y-6))
  if(d>range+45){c.meshes?.forEach(o=>{o.removeFromParent();o.dispose()});squares.delete(k);continue}
  if(c.meshes){c.meshes[0].visible=d<close+SIZE*.7;c.meshes[1].visible=!c.meshes[0].visible&&d<range}
 }
 const r=[4.5,6.5,8.5,10.5,13][q],here=y>120?0:r
 if(made||hero.r!==here||hypot(hero.at.x-x,hero.at.z-z)>.7){hero.at.set(x,0,z);hero.r=here;if(squares.size||hero.count)dress(x,z,here)}
}
