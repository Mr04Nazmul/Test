// The trees and the wayside green of a Bangladeshi village: weeping devdaru and
// willow, date palms (khejur), spreading koroi, krishnachura in flower, mango and
// trees that stand bare in the cold months. The leaves are photographs of real
// ones (gachpala.py), the bark is scanned; only how they grow is worked out here.
import * as T from 'three'
import {airUniforms,airCode,airTree as swaying,airStalk,airFrond} from './wind.js'
import {clearView,liftCode} from './sight.js'
import kath from './kath.js'
import {onMat,matsSoFar} from './stalls.js'
import {bent,middle,press,presses,trodden,aside,wader} from './real.js'
// These grow to their own height: no crown is raised on a stretched trunk.
const airTree=k=>swaying(k).replace(liftCode,'')
const {sin,cos,PI,min,max,abs,hypot,sqrt,floor}=Math,V=T.Vector3
const chance=seed=>()=>((seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296
// Where things lie in gachpala.webp, in pixels of 2048 x 1024: x, y, width, height.
export const TILE={bansh:[512,0,512,512],kolaA:[512,512,256,512],kolaB:[768,512,256,512],twigs:[0,0,256,1024],frond:[256,0,256,1024],leaf:[512,0,512,512],bloom:[512,512,512,512],grass:[1024,0,512,512],bera:[1536,0,512,512],kochu:[1024,512,512,512],ful:[1536,512,512,512]}
const at=([x,y,w,h,H=1024],u,v)=>[(x+1.5+u*(w-3))/2048,1-(y+1.5+v*(h-3))/H] // v from above down
const load=(id,color=true)=>{const t=new T.TextureLoader().load('./'+id);if(color)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const here=typeof document!=='undefined'
export const sheet=here?load('gachpala.webp'):null
// dal.webp: sprays cut out of scanned trees; dur.webp: those trees whole, from eight sides.
const dal=here?load('dal.webp'):null,dur=here?load('dur.webp'):null
for(const t of [sheet,dal,dur])if(t)t.wrapS=t.wrapT=T.ClampToEdgeWrapping
export const spray=(row,i)=>[i*512,row*512,512,512,2560]
// Small pictures of leaves lose their edges; what is left is taken for more.
const edge=`#include <map_fragment>
 {vec2 px=fwidth(vMapUv)*vec2(2048.,1024.);diffuseColor.a*=1.+.28*max(0.,log2(max(px.x,px.y)));}`
// A spray is flat. Seen from the side it would be a smear, so it is left out then.
const sidelong=`
 {vec3 face=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));diffuseColor.a*=smoothstep(.10,.34,abs(dot(face,normalize(vViewPosition))));}`
// Between the leaflets of the feathery sprays (the first and the last row) one sees
// through: where the picture is dark there is nothing.
const lace=`
 if(vMapUv.y>.8||vMapUv.y<.2)diffuseColor.a*=smoothstep(.075,.135,sampledDiffuseColor.g+.45*sampledDiffuseColor.r);`
// Light also comes through leaves.
const through=`#include <lights_fragment_end>
 #if NUM_DIR_LIGHTS>0
 {float s=pow(max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction)),3.);
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,1.05,.55)*directionalLights[0].color*(.045+.12*s);}
 #endif`
// Each plant dwindles to nothing at a distance of its own: none is there one
// moment and gone the next. `reach`: a uniform, metres; from `sure` of it on they thin out.
export const dwindle=(sure=.5)=>`{float own=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);transformed*=1.-smoothstep(.84,1.,distance(cameraPosition.xz,instanceMatrix[3].xz)/(reach*(${sure.toFixed(2)}+${(1-sure).toFixed(2)}*own)));}`
const green=(wind,tree,map=sheet,reach=null,sure=.5,how=tree?'leaf':'low')=>{
 const m=new T.MeshLambertMaterial({map,alphaTest:.45,side:T.DoubleSide,vertexColors:true})
 m.onBeforeCompile=s=>{airUniforms(s);if(!tree){s.uniforms.pressed=press;s.uniforms.bent=bent;s.uniforms.middle=middle;s.uniforms.wader=wader}if(reach)s.uniforms.reach=reach;s.vertexShader=(tree?'':presses)+(reach?'uniform float reach;\n':'')+airCode+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(reach?dwindle(sure):'')+wind)
  if(tree)s.vertexShader=s.vertexShader.replace('#include <color_vertex>','vColor=color;\n#ifdef USE_INSTANCING_COLOR\nvColor*=vec3(instanceColor.r*.42+.34,instanceColor.g*.24+.46,.66);\n#endif')
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',(map===dal?edge.replace('1024.','2560.'):edge)+(tree?sidelong+(map===dal?lace:''):'')).replace('#include <lights_fragment_end>',through+(tree?'\nreflectedLight.directDiffuse*=.80;reflectedLight.indirectDiffuse*=1.45;':''))
   // Both sides of a leaf are lit as the crown is, not as the card.
   .replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
  clearView(s,how)}
 m.customProgramCacheKey=()=>'pata'+how+wind.length+!!tree+(map===dal)+(reach?sure:'');m.userData.preserve=true;return m
}
const plainWind=airStalk(.17,1.4)+trodden+aside
const AG={bichuti:[0,0,512,512],fuljhar:[512,0,512,512],kochu:[1024,0,512,512],kochuTola:[1536,0,512,512],ghash:[0,512,512,512],tola:[512,512,512,512],pata:[1024,512,512,512],patla:[1536,512,512,512]}
export const agacha=here?green(plainWind,false,load('agacha.webp')):null
export const NEAR={value:18},maath=here?green(plainWind,false,agacha.map,NEAR):null
// Seen from afar: a wide clump for many tufts. Near by it gives way to them.
export const AFAR={value:110},afarM=here?green(`{float d_=distance(cameraPosition.xz,instanceMatrix[3].xz);transformed*=smoothstep(6.,15.,d_);}`+plainWind,false,agacha.map,AFAR,.72):null
const SHORT={value:24},MID={value:40},LONG={value:56},vergeM=here?green(plainWind,false,agacha.map,SHORT):null,jhopM=here?green(plainWind,false,dal,MID,.8,'leaf'):null,bonM=here?green(plainWind,false,dal,LONG,.97,'leaf'):null,herbM=here?green(plainWind,false,sheet,MID,.7):null
export const leaves=here?green(airTree(.05),true):null,herb=here?green(plainWind):null,dalpata=here?green(airTree(.05),true,dal):null,lota=here?green(plainWind,false,dal):null
// Bamboo fences: the same sheet, but they stand still.
export const bera=here?new T.MeshLambertMaterial({map:sheet,alphaTest:.5,side:T.DoubleSide}):null
if(bera)bera.userData.preserve=true
const wood=(map,nor,key)=>{
 const m=new T.MeshStandardMaterial({color:key==='a'?0x8d837b:0xb3a596,map:load(map),normalMap:nor?load(nor,false):null,roughness:.93,vertexColors:true})
 m.onBeforeCompile=s=>{airUniforms(s);s.vertexShader='varying vec2 lime;\n'+airCode+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+airTree(0))
  .replace('#include <color_vertex>','vColor=color;lime=vec2(0.);\n#ifdef USE_INSTANCING_COLOR\nif(instanceColor.r>1.5)lime.x=1.;\n#endif')
  .replace('#include <project_vertex>','#ifdef USE_INSTANCING\nlime.y=(instanceMatrix*vec4(transformed,1.)).y-instanceMatrix[3].y;\n#endif\n#include <project_vertex>')
  // By the roads the foot of the trunk is painted, white and a red band above it.
  s.fragmentShader='varying vec2 lime;\n'+s.fragmentShader.replace('#include <color_fragment>',`float grime=dot(diffuseColor.rgb,vec3(.3,.59,.11));
   #include <color_fragment>
   if(lime.x>.5){float up=lime.y+.22*(grime-.2);vec3 coat=mix(vec3(.60,.585,.55),vec3(.36,.045,.04),smoothstep(1.08,1.11,up))*(.55+1.5*grime);
    diffuseColor.rgb=mix(diffuseColor.rgb,coat,(1.-smoothstep(1.40,1.43,up))*smoothstep(.0,.35,up+.8*grime)*.94);}`)
  clearView(s)}
 m.customProgramCacheKey=()=>'chhal'+key;m.userData.preserve=true;return m
}
export const bark=here?wood('chhal.jpg','chhal_nor.jpg','a'):null,scales=here?wood('khejur.jpg',null,'b'):null
const shade=(map,wind,leafy)=>{const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:map?.45:0,side:T.DoubleSide});m.onBeforeCompile=s=>{airUniforms(s);s.vertexShader=airCode+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+wind)};m.customProgramCacheKey=()=>'patashade'+leafy;return m}
export const vine=here?new T.MeshLambertMaterial({map:dal,alphaTest:.45,side:T.DoubleSide,vertexColors:true}):null
if(vine)vine.userData.preserve=true
export const leafShade=here?shade(sheet,airTree(.05),1):null,dalShade=here?shade(dal,airTree(.05),2):null,woodShade=here?shade(null,airTree(0),0):null

// ---- how they grow ----------------------------------------------------------
function mesh(){
 const p=[],n=[],u=[],c=[],ix=[]
 const add=(P,N,U,k,g=k,b=k)=>{p.push(P.x,P.y,P.z);n.push(N.x,N.y,N.z);u.push(U[0],U[1]);c.push(k,g,b);return p.length/3-1}
 return {p,add,tri(a,b,d){ix.push(a,b,d)},quad(a,b,d,e){ix.push(a,b,d,a,d,e)},
  // A limb along points, each [x, y, z, radius]. The foot spreads into roots. Its
  // faces look outwards: the other way round one saw through to its far inside.
  limb(pts,sides,roots=0,tone=1){
   const P=pts.map(q=>new V(q[0],q[1],q[2]));let dir=new V(),x=new V(1,0,0),z=new V(),long=0,last=null
   pts.forEach((q,i)=>{
    dir.copy(P[min(i+1,P.length-1)]).sub(P[max(0,i-1)]).normalize();if(abs(dir.dot(x))>.95)x.set(0,0,1);z.crossVectors(x,dir).normalize();x.crossVectors(dir,z).normalize()
    if(i)long+=P[i].distanceTo(P[i-1]);const row=[],turns=max(1,Math.round(pts[0][3]*5))
    for(let j=0;j<=sides;j++){const a=j/sides*2*PI,f=roots&&i<3?1+roots*[1,.42,.1][i]*(.55+.6*max(0,sin(a*4+1.1))):1,N=x.clone().multiplyScalar(cos(a)).addScaledVector(z,sin(a));row.push(add(P[i].clone().addScaledVector(N,q[3]*f),N,[j/sides*turns,long/1.5],tone*(i?1:.72)))}
    if(last)for(let j=0;j<sides;j++)this.quad(last[j],row[j],row[j+1],last[j+1]);last=row})
  },
  // Cards of leaves, lit as part of the round crown about `heart`.
  card(o,right,up,w,h,t,heart,R,tone=1,rgb=[1,1,1]){
   const ids=[];for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){const P=o.clone().addScaledVector(right,(i-.5)*w).addScaledVector(up,(j-.5)*h),N=P.clone().sub(heart),deep=min(1,N.length()/R);N.normalize();N.y+=.35;N.normalize();const k=tone*(.60+.46*deep*deep)*(.86+.14*N.y);ids.push(add(P,N,at(t,i,1-j),k*rgb[0],k*rgb[1],k*rgb[2]))}
   this.quad(...ids)
  },
  // A strip of a picture along points; `side` is across, given per point.
  strip(pts,side,w,t,normal,tone,fold=0,rgb=[1,1,1]){
   let last=null;const n=pts.length-1;pts.forEach((P,i)=>{const S=side(i),N=normal(P,i),k=tone(i/n),v=i/n,row=[-1,0,1].filter(e=>fold||e).map(e=>add(P.clone().addScaledVector(S,e*w*.5).add(new V(0,-abs(e)*fold*w*.5,0)),N,at(t,.5+e*.5,t===TILE.frond?1-v:v),k*rgb[0],k*rgb[1],k*rgb[2]));if(last)for(let j=1;j<row.length;j++)this.quad(last[j-1],last[j],row[j],row[j-1]);last=row})
  },
  done(){const g=new T.BufferGeometry();for(const [k,a,s] of [['position',p,3],['normal',n,3],['uv',u,2],['color',c,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,s));g.setIndex(ix);g.computeBoundingSphere();return g}
 }
}
// Boughs that fork and fork again; returns where the twigs end.
function fork(m,r,from,dir,len,rad,depth,o,ends){
 const n=o.far?2:3,pts=[[from.x,from.y,from.z,rad]];let p=from.clone(),d=dir.clone()
 for(let i=1;i<=n;i++){d.x+=(r()-.5)*o.bend;d.z+=(r()-.5)*o.bend;d.y+=(r()-.5)*o.bend*.6+o.rise;d.normalize();p=p.clone().addScaledVector(d,len/n);pts.push([p.x,p.y,p.z,rad*(1-.36*i/n)]);if(depth<=o.leafy)ends.push([p.clone(),d.clone(),depth])}
 m.limb(pts,max(3,(o.far?3:depth>2?8:depth>1?5:3)))
 if(depth<=0)return
 const k=o.split+(r()<.35?1:0),a0=r()*2*PI
 for(let i=0;i<k;i++){const a=a0+i/k*2*PI+(r()-.5)*.8,s=o.open*(.75+.5*r()),q=new V(cos(a),0,sin(a)),e=d.clone().multiplyScalar(cos(s)).addScaledVector(q,sin(s)).normalize();if(o.flat)e.y=e.y*(1-o.flat)+.12;e.normalize();fork(m,r,p,e,len*(.62+.22*r()),rad*.6,depth-1,o,ends)}
}
const crownOf=ends=>{const b=new T.Box3();for(const [p] of ends)b.expandByPoint(p);const c=b.getCenter(new V());c.y=b.min.y+(b.max.y-b.min.y)*.3;return [c,max(...b.getSize(new V()).toArray())*.56]}
function broad(seed,o){ // koroi, krishnachura, mango and the bare ones
 const r=chance(seed),w=mesh(),l=mesh(),ends=[],H=o.trunk,lean=[(r()-.5)*.5,(r()-.5)*.5],R=o.girth
 w.limb([[0,-.35,0,R*1.12],[.02,.25,0,R*1.02],[lean[0]*.3,H*.35,lean[1]*.3,R*.86],[lean[0]*.7,H*.7,lean[1]*.7,R*.8],[lean[0],H,lean[1],R*.78]],o.far?6:11,.75)
 const top=new V(lean[0],H-.05,lean[1]),k=o.boughs;for(let i=0;i<k;i++){const a=i/k*2*PI+r(),s=o.start*(.7+.6*r());fork(w,r,top,new V(sin(s)*cos(a),cos(s),sin(s)*sin(a)),o.len*(.85+.3*r()),R*.56,o.depth,o,ends)}
 if(o.cards){const [heart,Q]=crownOf(ends),n=floor(o.cards*(o.far?.34:1)),size=o.size*(o.far?1.62:1)
  for(let i=0;i<n;i++){const [p,d]=ends[floor(i*ends.length/n)%ends.length],q=p.clone().add(new V(r()-.5,r()*.7-.25,r()-.5).multiplyScalar(size*.75)),N=q.clone().sub(heart).normalize().add(new V(r()-.5,r()*.9,r()-.5)).normalize(),x=new V(r()-.5,r()-.5,r()-.5).cross(N).normalize(),y=new V().crossVectors(N,x),s=size*(.75+.5*r()),g=r();l.card(q,x,y,s,s,o.tile,heart,Q,.86+.28*r(),o.tone?o.tone(g):[1,1,1])}}
 return [w,l]
}
function weeping(seed,far){
 const r=chance(seed),w=mesh(),l=mesh(),ends=[]
 // It forks low, into boughs that go up and out; from all along them hangs the green.
 w.limb([[0,-.35,0,.40],[.03,.3,0,.35],[.1,1.1,.04,.31],[.06,2.1,.1,.30]],far?6:11,.7)
 for(let i=0;i<4;i++){const a=i/4*2*PI+r()*.9,s=.36+.32*r();fork(w,r,new V(.06,2,.1),new V(sin(s)*cos(a),cos(s),sin(s)*sin(a)),3.5+.8*r(),.2,far?1:2,{far,bend:.5,rise:.03,leafy:2,split:2,open:.6},ends)}
 const heart=new V(0,5,0),n=far?52:190
 for(let i=0;i<n;i++){
  const [p]=ends[floor(r()*ends.length)],y0=p.y+(r()-.35)*1.1,a=Math.atan2(p.z,p.x)+(r()-.5)*2,out=.35+1.5*r()*r()+.3*r(),reach=r()<.3?1:.45+.5*r(),L=min(y0-1.75-1.2*r(),(1.8+4.6*r())*reach+1),s=6,pts=[],turn=a+PI/2+(r()-.5)*2,S=new V(cos(turn),0,sin(turn)),wide=(far?1.35:.72)*(.7+.6*r()),q=new V(p.x+(r()-.5)*.8,y0,p.z+(r()-.5)*.8),sway=(r()-.5)*.5
  for(let j=0;j<=s;j++){const t=j/s,g=1-(1-t)**2.4;pts.push(new V(q.x+cos(a)*out*g+sway*t*t*sin(a),q.y+.5*sin(min(1,t*2.4)*PI)*(1-t)-L*t**1.2,q.z+sin(a)*out*g-sway*t*t*cos(a)))}
  const deep=min(1,hypot(q.x+cos(a)*out,q.z+sin(a)*out)/3.2),k=(.45+.45*deep)*(.8+.35*r());l.strip(pts,j=>S.clone().multiplyScalar(min(1,.12+j*.42)),wide,TILE.twigs,P=>new V(P.x,(P.y-heart.y)*.35+1.2,P.z).normalize(),t=>k*(.62+.45*sin(PI*min(1,.12+t))),0,[.78,.98,.86])
 }
 return [w,l]
}
function khejur(seed,far){
 const r=chance(seed),w=mesh(),l=mesh(),H=6.6,b=(r()-.5)*1.7,c=(r()-.5)*1.1,axis=t=>new V(b*t*t+.22*sin(t*5),H*t,c*t*t),pts=[]
 for(let i=0;i<=(far?4:9);i++){const t=i/(far?4:9),p=axis(t);pts.push([p.x,p.y-(i?0:.3),p.z,.25-.05*t+.05*max(0,t-.86)*7+.07*max(0,.1-t)*10])}
 w.limb(pts,far?6:10,.12,.9)
 // The stumps of the old fronds, cut back year by year, wind round the trunk.
 // Each is a blunt scale grown to the trunk all round, as on an old date palm: seen
 // from near or from above there is never a loose piece in the air.
 // Worn and weathered, no two alike: low, wider than high, ragged at the lip.
 if(!far)for(let i=0;i<230;i++){
  const t=.02+.96*(i+r()*.8)/230,a=i*2.39996+(r()-.5)*.22,p=axis(t),R=.25-.05*t+.05*max(0,t-.86)*7+.07*max(0,.1-t)*10,out=.020+.024*r()+.10*max(0,t-.74),N=new V(cos(a),0,sin(a)),S=new V(-sin(a),0,cos(a)),h=.105+.03*r()+.06*max(0,t-.6),wide=.088+.03*r(),k=.74+.34*r(),tilt=(r()-.5)*.05,z=r()*.5
  const on=(u,v,o)=>{const e=a+u/R;return p.clone().add(new V(cos(e)*(R+o),v,sin(e)*(R+o)))},q=[on(tilt*.5,-h*.5,-.004),on(wide,tilt,-.005),on(-tilt,h*.95,-.010),on(-wide,-tilt,-.005),on(-.35*wide,h*(.20+.2*r()),out),on(.4*wide,h*(.20+.2*r()),out*(.75+.25*r()))]
  const face=(f,y,tone)=>{const n=N.clone().addScaledVector(S,y[0]).add(new V(0,y[1],0)).normalize(),g=f.map(j=>w.add(q[j],n,[z+[0,.10,0,-.10,-.04,.04][j],z+[-.06,0,.1,0,.04,.04][j]],k*tone*(j>3?1.08:.86)));for(let m=2;m<g.length;m++)w.tri(g[0],g[m-1],g[m])}
  face([0,4,5],[0,-.2],.86);face([0,5,1],[.25,-.15],.84);face([0,3,4],[-.25,-.15],.84);face([1,5,2],[.22,.45],1.04);face([5,4,2],[0,.5],1.08);face([4,3,2],[-.22,.45],1.04)
 }
 const top=axis(1),n=far?20:46
 for(let i=0;i<n;i++){
  const u=i/n,a=i*2.39996+r()*.3,old=u>.86,el=old?-.75-.4*r():1.42-1.75*u+(r()-.5)*.2,L=(old?1.7:2.7+.5*r())*(u<.1?.8:1),bend=old?.7:.55+1.15*u+.25*r(),s=far?4:7,P=[];let g=el,q=top.clone().add(new V(.1*cos(a),.08,.1*sin(a)));P.push(q)
  for(let j=0;j<s;j++){g-=bend/s*(.4+1.2*j/s);q=q.clone().add(new V(cos(a)*cos(g),sin(g),sin(a)*cos(g)).multiplyScalar(L/s));P.push(q)}
  const roll=(r()-.5)*.9,S=new V(-sin(a)*cos(roll),sin(roll),cos(a)*cos(roll)),k=(old?.7:.8+.32*r());l.strip(P,()=>S,far?1.25:.98,TILE.frond,(p,j)=>new V(cos(a)*(.35+.1*j),1.1-.12*j,sin(a)*(.35+.1*j)).normalize(),t=>k*(.6+.45*t),old?.75:.34,old?[1.15,.80,.50]:[.70,.66,.80])
 }
 return [w,l]
}
// A clump of bamboo: many poles out of one foot, bent over by their own leaves.
function bash(seed,far){
 const r=chance(seed),w=mesh(),l=mesh(),n=far?11:30,heart=new V(0,4.5,0)
 for(let i=0;i<n;i++){
  const a=i*2.39996+r()*.5,o=.12+.95*Math.sqrt((i+.5)/n),H=6.2+3*r(),out=.5+2.3*r()*o,s=far?4:8,P=[]
  for(let j=0;j<=s;j++){const t=j/s,g=t*t;P.push([cos(a)*(o+out*g),-.25+H*(t-.16*g*t),sin(a)*(o+out*g),(far?.075:.05)*(1-.72*t)])}
  w.limb(P,far?3:5,0,.75+.5*r())
  for(let k=0;k<(far?3:9);k++){const t=.34+.66*(k+r())/(far?3:9),j=min(s-1,floor(t*s)),f=t*s-j,q=new V(P[j][0]+(P[j+1][0]-P[j][0])*f,P[j][1]+(P[j+1][1]-P[j][1])*f,P[j][2]+(P[j+1][2]-P[j][2])*f),b=a+(r()-.5)*4,L=(far?2.1:1.35)*(.7+.6*r()),S=new V(-sin(b),.3*(r()-.5),cos(b)),pts=[]
   for(let m=0;m<4;m++){const e=m/3;pts.push(new V(q.x+cos(b)*L*.8*e,q.y+.25*e-L*.75*e*e,q.z+sin(b)*L*.8*e))}
   const g=.62+.4*r();l.strip(pts,()=>S,far?1.9:1.25,TILE.bansh,p=>new V(p.x,(p.y-heart.y)*.4+1.2,p.z).normalize(),e=>g*(.75+.35*e),0,[1.05+.25*r(),1.05,.85])}
 }
 return [w,l]
}
// Green poles: the colour goes on after the bark is made.
// ---- trees from scans ---------------------------------------------------------
const bytes=t=>{const s=atob(t),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);return a.buffer}
// [name in kath.js, row in dal.webp, half the width of a spray, size against the plan, tone]
const SCANS={Koroi:['koroi',0,1.25,1.32,[.62,.70,.60]],Aam:['aam',1,.55,1.08,[.74,.80,.70]],Jhau:['mehgoni',2,.42,1.2,[.80,.86,.74]],Krishnachura:['koroi',4,1.25,1.25,[.62,.80,.80]]}
// From the trunk of the scan a bough grows to every spray, each from the nearest
// wood that is already there, so that nothing hangs in the air.
function boughs(w,P,I,q,find,trunk,C,H,low){
 const nodes=[],seen=new Set();for(const i of I)if(find(i)===trunk&&!seen.has(i)){seen.add(i);const y=P[i*3+1]*q;if(y>H*.2)nodes.push([P[i*3]*q,y,P[i*3+2]*q,0])}
 if(!nodes.length)return
 const far=([x,y,z],c)=>hypot(x-c.x,y-c.y,z-c.z),start=nodes.slice(),left=C.map(c=>[start.reduce((m,n)=>min(m,far(n,c)),1e9),c]).sort((a,b)=>a[0]-b[0]),links=[]
 for(const [,c] of left){let best=null,d=1e9;for(const n of nodes){const e=far(n,c)+(n[1]>c.y?.6*(n[1]-c.y):0);if(e<d){d=e;best=n}}const end=[c.x,c.y,c.z,0,best];links.push([best,end]);nodes.push(end)}
 for(const [,end] of links)for(let n=end;n;n=n[4])n[3]++
 const thick=n=>H*min(.0085,.0016*Math.sqrt(n[3]||1))
 for(const [a,b] of links){const L=hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);if(low&&b[3]<2||L<H*.01)continue;const R=thick(b),R0=a[4]?min(thick(a),R*1.5):R*1.5,sag=L*.10,mid=[(a[0]+b[0])/2+sag*.5,(a[1]+b[1])/2+sag,(a[2]+b[2])/2-sag*.5,(R+R0)/2];w.limb([[a[0],a[1],a[2],R0],mid,[b[0],b[1],b[2],R*.8]],low?3:5,0,.95)}
}
// Shreds of bark at the torn ends of a scanned bough: what hangs on by one edge only comes off.
function peel(P,I){
 const same=new Map(),id=Array.from({length:P.length/3},(_,i)=>{const k=P[i*3]+'/'+P[i*3+1]+'/'+P[i*3+2];if(!same.has(k))same.set(k,i);return same.get(k)}),edge=(a,b)=>a<b?a*65536+b:b*65536+a
 let left=Array.from(I)
 for(let pass=0;pass<8;pass++){
  const many=new Map(),tri=i=>{const [a,b,c]=[id[left[i]],id[left[i+1]],id[left[i+2]]];return [edge(a,b),edge(b,c),edge(c,a)]}
  for(let i=0;i<left.length;i+=3)for(const e of tri(i))many.set(e,(many.get(e)||0)+1)
  const next=[];for(let i=0;i<left.length;i+=3)if(tri(i).filter(e=>many.get(e)<2).length<2)next.push(left[i],left[i+1],left[i+2])
  if(next.length===left.length)break
  left=next
 }
 return left
}
function scanned(id,low){
 const [name,row,half,,rgb]=SCANS[id],K=kath[name],q=K.S/32767,r=chance(id.length*77+low),scale=8.5/K.size[1]/1.5,w=mesh(),l=mesh()
 const P=new Int16Array(bytes(K.wood[low][0])),N=new Int8Array(bytes(K.wood[low][1])),I=low?new Uint16Array(bytes(K.wood[low][2])):peel(P,new Uint16Array(bytes(K.wood[low][2]))),made=new Map()
 // Splinters left over when the boughs were made light hang in the air: away with them.
 const up=[],find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},same=new Map();for(let i=0;i<P.length/3;i++){const k=P[i*3]+'/'+P[i*3+1]+'/'+P[i*3+2];up[i]=same.has(k)?same.get(k):(same.set(k,i),i)}for(let i=0;i<I.length;i+=3){const a=find(I[i]);up[find(I[i+1])]=a;up[find(I[i+2])]=find(a)}
 const many=new Map();for(let i=0;i<I.length;i+=3){const a=find(I[i]);many.set(a,(many.get(a)||0)+1)}
 const trunk=[...many].sort((a,b)=>b[1]-a[1])[0][0]
 for(let i=0;i<I.length;i+=3){if(find(I[i])!==trunk)continue // the bark is laid on from the side each face looks to
  let a=[0,0,0];for(let k=0;k<3;k++)for(let e=0;e<3;e++)a[e]+=N[I[i+k]*3+e];a=a.map(abs);const ax=a[0]>a[2]?(a[1]>a[0]*1.6?1:0):a[1]>a[2]*1.6?1:2,ids=[]
  for(let k=0;k<3;k++){const v=I[i+k],key=v*3+ax;if(!made.has(key)){const p=new V(P[v*3]*q,P[v*3+1]*q,P[v*3+2]*q),U=[[p.z,p.y],[p.x,p.z],[p.x,p.y]][ax].map(t=>t*scale);made.set(key,w.add(p,new V(N[v*3],N[v*3+1],N[v*3+2]).normalize(),U,.62+.38*min(1,p.y/K.size[1]*5)))}ids.push(made.get(key))}
  w.tri(...ids)
 }
 const A=new Int16Array(bytes(K.at)),C=[];for(let i=0;i<A.length;i+=3)C.push(new V(A[i]*q,A[i+1]*q,A[i+2]*q))
 // No bough hangs into the road or before one's eyes.
 const foot=K.size[1]*(name==='aam'?.36:name==='koroi'?.27:.3);for(let i=C.length;i--;)if(C[i].y<foot)C.splice(i,1)
 boughs(w,P,I,q,find,trunk,C,K.size[1],low)
 // Where one great limb came out of the scan broken in two it is mended.
 if(name==='koroi'){w.limb([[-1.25,3.95,-.18,.34],[-1.7,4.45,-.02,.35],[-2.12,4.9,.12,.34],[-2.5,5.35,.18,.31],[-2.9,5.85,.2,.26]],low?5:9,0,.95);w.limb([[.15,4.6,-.45,.24],[-.35,5.0,-1.4,.20],[-.95,5.36,-2.6,.17],[-1.45,5.49,-3.6,.15],[-1.5,5.5,-4.1,.13]],low?5:8,0,.95);w.limb([[-2.3,5.12,.3,.24],[-2.85,5.72,.26,.22],[-3.3,6.3,.12,.18],[-3.62,6.85,.08,.16],[-3.95,7.4,0,.12]],low?5:8,0,.95)}
 const b=new T.Box3().setFromPoints(C),heart=b.getCenter(new V()),R=max(...b.getSize(new V()).toArray())*.52;heart.y=b.min.y+(b.max.y-b.min.y)*.3
 const feathery=name==='koroi',step=low&&!feathery?1.5:1,size=half*2*(low&&!feathery?1.42:1.12)
 // Close by, the feathery ones are of many small sprays, not of a few great mats.
 if(feathery)for(let i=0,n=C.length;i<n;i++){const c=C[i],far=1.25*(.5+.5*r()),a=r()*6.28;C.push(new V(c.x+cos(a)*far,c.y+(r()-.35)*.8,c.z+sin(a)*far));if(!low)C.push(new V(c.x-sin(a)*far*.8,c.y+(r()-.35)*.8,c.z+cos(a)*far*.8))}
 const fine=feathery?low?.84:.66:1
 for(let f=0;f<C.length;f+=step){const c=C[floor(f)],out=new V(c.x-heart.x,0,c.z-heart.z).normalize(),F=new V(out.x*.8+(r()-.5)*1.7,.5+r()*.7,out.z*.8+(r()-.5)*1.7).normalize(),up=new V((r()-.5)*.5,1,(r()-.5)*.5),x=new V().crossVectors(up,F).normalize(),y=new V().crossVectors(F,x),s=size*fine*(.8+.4*r()),k=.86+.3*r()
  c.y=max(c.y,foot+abs(y.y)*s*.5) // nor does a spray
  l.card(c,r()<.5?x:x.negate(),y,s,s,spray(row,floor(r()*4)),heart,R,k,rgb)}
 return [w,l]
}
// Far off a tree is its own photograph, from the side one looks at it.
const picture=here?new T.MeshLambertMaterial({map:dur,alphaTest:.42,side:T.DoubleSide}):null
if(picture){picture.userData.preserve=true;picture.customProgramCacheKey=()=>'dur';picture.onBeforeCompile=s=>{
 s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`vec3 X=normalize(instanceMatrix[0].xyz),Z=normalize(instanceMatrix[2].xyz),to=cameraPosition-instanceMatrix[3].xyz;
  vec2 l=normalize(vec2(dot(to,X),dot(to,Z))+1e-5);float side=mod(floor(atan(l.x,l.y)/.7853982+.5),8.),tip=.75*atan(max(0.,to.y-8.),length(to.xz));
  vec3 transformed=vec3(l.y,0.,-l.x)*position.x+(vec3(0.,cos(tip),0.)-vec3(l.x,0.,l.y)*sin(tip))*position.y;
  vMapUv=vec2((side+.01+uv.x*.98)/8.,uv.y);
  vNormal=normalize((viewMatrix*vec4(normalize(to)*.35+vec3(0.,.9,0.)+(X*l.y-Z*l.x)*(uv.x-.5)*1.2,0.)).xyz);`)
  .replace('#include <color_vertex>','vColor=vec3(1.);\n#ifdef USE_INSTANCING_COLOR\nvColor=vec3(mod(instanceColor.r,2.)*.40+.32,instanceColor.g*.22+.42,.62);\n#endif')
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',edge.replace('1024.','1280.')).replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
 clearView(s)}}
function upright(id){const [name,row]=SCANS[id]||['jhop',3],h=kath[name].half,g=new T.BufferGeometry(),v=y=>1-(row+1-y)/5
 g.setAttribute('position',new T.Float32BufferAttribute([-h,0,0,h,0,0,h,2*h,0,-h,2*h,0],3));g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,v(.004),1,v(.004),1,v(.996),0,v(.996)],2));g.setIndex([0,1,2,0,2,3]);g.computeBoundingSphere();return g}

export const KINDS={
 Jhau:{bark:'bark',make:(s,far)=>weeping(s,far)},
 Khejur:{bark:'scales',make:(s,far)=>khejur(s,far)},
 Koroi:{bark:'bark',make:(s,far)=>broad(s,{far,trunk:1.9,girth:.32,boughs:3,start:.55,len:2.9,depth:far?2:3,bend:.6,rise:.03,leafy:1,split:2,open:.62,flat:.30,cards:430,size:1.35,tile:TILE.leaf,tone:g=>[.72+.22*g,.86+.14*g,.62]})},
 Aam:{bark:'bark',make:(s,far)=>broad(s,{far,trunk:2.1,girth:.36,boughs:5,start:.72,len:2.1,depth:far?1:2,bend:.5,rise:.06,leafy:2,split:3,open:.7,flat:0,cards:470,size:1.35,tile:TILE.leaf,tone:g=>[.55+.2*g,.72+.16*g,.5]})},
 Krishnachura:{bark:'bark',make:(s,far)=>broad(s,{far,trunk:1.8,girth:.26,boughs:3,start:.62,len:2.8,depth:far?2:3,bend:.7,rise:.01,leafy:1,split:2,open:.66,flat:.42,cards:210,size:1.1,tile:TILE.bloom,tone:g=>[1.0+.2*g,.70+.12*g,.42]})},
 Bash:{bark:'bark',make:(s,far)=>bash(s,far)},
 Shukna:{bark:'bark',make:(s,far)=>broad(s,{far,trunk:2.0,girth:.23,boughs:3,start:.5,len:2.5,depth:far?2:4,bend:.75,rise:.05,leafy:0,split:2,open:.6,flat:0,cards:0})},
}
const LOW=20 // metres from which the simple shape does
export function plantFlora(scene,stock,groups){
 const kinds=new Map();for(const t of stock)if(t.look){const k=t.look+(SCANS[t.look]?0:floor(abs(t.rotation)*17)&1);if(!kinds.has(k))kinds.set(k,[]);kinds.get(k).push(t)}
 for(const [id,trees] of kinds){
  const type=id.slice(0,-1),kind=KINDS[type],scan=SCANS[type],seed=id.charCodeAt(1)*131+id.charCodeAt(id.length-1)*977,shapes=[0,1].map(far=>(scan?scanned(type,far):kind.make(seed,!!far)).map(m=>m.p.length?m.done():null))
  if(id.startsWith('Bash'))for(const [g] of shapes){const c=g.attributes.color;for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*.95,c.getY(i)*1.35,c.getZ(i)*.55);g.attributes.uv.array.forEach((v,i,a)=>a[i]=v*.2)}
  const g=shapes[0].find((s,i)=>i===1&&s)||shapes[0][0];g.computeBoundingBox();const metrics={height:scan?kath[scan[0]].size[1]/scan[3]:g.boundingBox.max.y,min:[0,0,0]},far=scan&&upright(type)
  for(let level=0;level<4;level++)for(const part of [0,1]){
   if(far&&level>1&&!part)continue
   const flat=far&&level>1,geom=flat?far:shapes[scan?level:level>1?1:0][part];if(!geom)continue
   const batch=new T.InstancedMesh(geom,flat?picture:part?scan?dalpata:leaves:kind.bark==='scales'?scales:bark,trees.length)
   batch.name='stand/Gach '+id+(part?'Leaf':'Wood');batch.count=0;batch.frustumCulled=false;batch.castShadow=level<3&&!flat;batch.receiveShadow=!flat;batch.customDepthMaterial=part?scan?dalShade:leafShade:woodShade
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(batch);groups.push({trees,parts:[{batch,source:new T.Matrix4()}],level,metrics,native:true})
  }
 }
}

// ---- grass by the roads ---------------------------------------------------------
const lot=(x,z,k=0)=>{const v=sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-floor(v)}
const cross=(n,w,h,t,lean=0)=>{const m=mesh();for(let i=0;i<n;i++){const a=i/n*PI+.3,S=new V(cos(a),0,sin(a)),F=new V(-sin(a),0,cos(a)).multiplyScalar(lean*(i%2?1:-1)),ids=[];for(const [e,j] of [[-1,0],[1,0],[1,1],[-1,1]]){const k=j?1.05:.42;ids.push(m.add(S.clone().multiplyScalar(e*w*.5).addScaledVector(F,j).add(new V(0,j*h-.03,0)),new V(e*S.x*.15,1,e*S.z*.15).normalize(),at(t,.5+e*.5,1-j),k))}m.quad(...ids)}return m.done()}
// Short grass of yards and open ground (nature.js sows it).
// Little pieces strewn over a patch, so that no tuft is a star from above.
// Loose blades stand out of it and beyond its edge, each bowed its own way: no
// carpet with a rim, but grass that thins out into bare earth.
const patch=(n,R,w,h,seed=5,loose=14)=>{const r=chance(seed),m=mesh(),card=(c,S,F,y0,y1,t,N,k0,k1,f,foot=1)=>{const ids=[];for(const [q,j] of [[-1,0],[1,0],[1,1],[-1,1]]){const g=j?1:foot;ids.push(m.add(c.clone().addScaledVector(S,q*g).addScaledVector(F,j).add(new V(0,j?y1:y0,0)),N,at(t,.5+(q<0?f-.5:.5-f)*g,1-j*.97),j?k1:k0))}m.quad(...ids)}
 // A tuft grows out of a narrow foot; a wide one would end in a straight cut on the earth.
 for(let i=0;i<n;i++){const b=i*2.4+.5,d=R*Math.sqrt((i+.5)/n)*.9,k=.65+.7*r(),a=r()*6.28,t=.85+.3*r();card(new V(cos(b)*d,0,sin(b)*d),new V(cos(a),0,sin(a)).multiplyScalar(w*k*.5),new V(-sin(a),0,cos(a)).multiplyScalar(h*(r()-.5)*.3),-.02,h*k,AG.ghash,new V(0,1,0),.55*t,1.1*t,r()<.5?1:0,.34)}
 for(let i=0;i<loose;i++){const b=i*2.39996,d=R*(.25+1.15*Math.sqrt((i+.5)/loose)),a=b+1.3*(r()-.5),l=h*(.42+.62*r()),o=l*(.25+.6*r()),e=.0032+.0026*r(),k=.8+.4*r(),X=cos(b)*d,Z=sin(b)*d,u=.42+.12*r(),v=.80+.08*r()
  const p=(t,q)=>m.add(new V(X+cos(a)*o*t*t-sin(a)*e*q*(1-t*.8),l*(t-.22*t*t)-.01,Z+sin(a)*o*t*t+cos(a)*e*q*(1-t*.8)),new V(cos(a)*.3,1,sin(a)*.3).normalize(),at(AG.ghash,u+q*.004,v-.03*t),(.55+.6*t)*k),row=[0,.55,1].map(t=>[p(t,-1),p(t,1)])
  m.quad(row[0][0],row[0][1],row[1][1],row[1][0]);m.quad(row[1][0],row[1][1],row[2][1],row[2][0])}
 // From above one looks down on the blades, not on the edges of cards.
 for(let i=0;i<1;i++){const a=r()*6.28,b=i*3.14+r(),q=R*(.68+.2*i),S=new V(cos(a),0,sin(a)).multiplyScalar(q),F=new V(-sin(a),0,cos(a)).multiplyScalar(q*2),c=new V(cos(b)*R*.35,0,sin(b)*R*.35).addScaledVector(F,-.5);card(c,S,F,h*(.10+.12*i),h*(.16+.05*i),AG.tola,new V(0,1,0),.92,.92,0)}return m.done()}
export const clump=here?patch(3,.85,.95,.30,11,0):null
export const turf=here?patch(7,.40,.38,.24):null
// Weeds: three cards from the side and, for the broad-leaved ones, one from above.
const weed=(side,w,h,top)=>{const m=mesh();for(let i=0;i<3;i++){const a=i*1.047+.3,S=new V(cos(a),0,sin(a)).multiplyScalar(w/2),F=new V(-sin(a),0,cos(a)).multiplyScalar(.12*h*(i-1)),ids=[];for(const [q,j] of [[-1,0],[1,0],[1,1],[-1,1]])ids.push(m.add(S.clone().multiplyScalar(q).addScaledVector(F,j).add(new V(0,j*h-.03,0)),new V(0,1,0),at(side,i%2?.5+q*.5:.5-q*.5,1-j*.98),j?1.1:.5));m.quad(...ids)}
 if(top){const ids=[];for(const [x,z] of [[-1,1],[1,1],[1,-1],[-1,-1]])ids.push(m.add(new V(x*w*.55,h*(.40+.05*x*z),z*w*.55),new V(x*.3,1,z*.3).normalize(),at(top,.5+x*.5,.5+z*.5),1));m.quad(...ids)}return m.done()}
export const kochugach=here?weed(AG.kochu,1.15,1.05,AG.kochuTola):null,bichuti=here?weed(AG.bichuti,1,1):null,fuljhar=here?weed(AG.fuljhar,1,1):null
// Fallen leaves, lying a little uneven.
export const jhorapata=here?[AG.pata,AG.patla].map((t,k)=>{const m=mesh(),g=[];for(let j=0;j<4;j++)for(let i=0;i<4;i++)g.push(m.add(new V((i/3-.5)*.85,.014+.014*((i*7+j*5+k)%3),(j/3-.5)*.85),new V(0,1,0),at(t,i/3,j/3),1));for(let j=0;j<3;j++)for(let i=0;i<3;i++)m.quad(g[j*4+i+4],g[j*4+i+5],g[j*4+i+1],g[j*4+i]);return m.done()}):[]
// A banana leaf, held at its foot (z from 0 to 1): it rises, bows over, and its halves hang.
const kola=(tile,bow)=>{const m=mesh(),n=7;let last=null;for(let i=0;i<=n;i++){const t=i/n,y=.62*t-bow*t*t,row=[-1,-.5,0,.5,1].map(e=>m.add(new V(e*.25,y-.10*e*e*sin(PI*min(1,t*1.1)),t),new V(e*.35,1,.2-t*.3).normalize(),at(tile,.5+e*.48,t),.80+.22*t-.08*(1-abs(e))));if(last)for(let k=1;k<5;k++)m.quad(last[k-1],last[k],row[k],row[k-1]);last=row}return m.done()}
// A coconut frond from the photograph of one, arched, its two sides hanging.
export const narikel=here?(()=>{const m=mesh(),n=7;let last=null;for(let i=0;i<=n;i++){const t=i/n,y=.50*t-.92*t*t,row=[-1,0,1].map(e=>m.add(new V(e*.33,y-abs(e)*.17*sin(PI*min(1,t+.12)),t+.02),new V(e*.3,1,.25*t).normalize(),at(TILE.frond,.5+e*.5,1-t),(e?.92:.78)+.12*t));if(last)for(let k=1;k<3;k++)m.quad(last[k-1],last[k],row[k],row[k-1]);last=row}return m.done()})():null
// A twig of bamboo from its photograph, hanging outward from the pole (z from 0 to 1).
export const banshpata=here?(()=>{const m=mesh(),n=3;for(const turn of [0,1]){let last=null;for(let i=0;i<=n;i++){const t=i/n,row=[-1,1].map(e=>m.add(turn?new V(0,-.42*t*t+e*.34,t):new V(e*.42,.10*t-.55*t*t,t),new V(turn?.4:e*.3,1,.2).normalize(),at(TILE.bansh,.5+e*.5,t),.75+.3*t));if(last)m.quad(last[0],last[1],row[1],row[0]);last=row}}return m.done()})():null
export const kolapata=here?[kola(TILE.kolaA,1.0),kola(TILE.kolaB,1.45)]:[]
export const kolarong=here?new T.MeshLambertMaterial({map:sheet,alphaTest:.45,side:T.DoubleSide,vertexColors:true}):null
if(kolarong){kolarong.userData.preserve=true;kolarong.onBeforeCompile=s=>{airUniforms(s);s.vertexShader=airCode+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+airFrond(.35,.03).replaceAll('uv.y','position.z'));s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',edge).replace('#include <lights_fragment_end>',through.replace('.045','.09'));clearView(s,'leaf')};kolarong.customProgramCacheKey=()=>'kola'}
// A whole plant: [leaf, tint, pitch, turn, length, width] about the top of its stem.
export const kolagach=j=>Array.from({length:11},(_,k)=>{const old=k>8,l=(old?1.25:1.75)+.35*sin(k*3.1+j);return [kolapata[old||k%3===2?1:0],old?0xb89a62:[0x7fae45,0x93bd50,0x6d9c3e][k%3],old?.75+.2*sin(k+j):-1.22+k*.115+.12*sin(k*5+j),k*2.4+j,l,(old?.7:1.15)+.15*sin(k*7+j)]})
// Undergrowth: a heap of leaves as high as a man, dark inside.
function jhop(n,R,H,size){const r=chance(77+n),m=mesh(),heart=new V(0,H*.2,0),far=max(R,H);for(let i=0;i<n;i++){const a=i*2.39996,d=Math.sqrt((i+.4)/n),s=size*(.75+.5*r()),up=new V(cos(a)*d*.45+(r()-.5)*.3,1,sin(a)*d*.45+(r()-.5)*.3).normalize(),F=new V(cos(a+(r()-.5)*2),0,sin(a+(r()-.5)*2)),x=new V().crossVectors(up,F).normalize(),k=i%3?0:max(0,H-s)*(1-d*d)*(.4+.6*r())
 m.card(new V(cos(a)*d*R,k,sin(a)*d*R).addScaledVector(up,s*.46),x,up,s,s,i%5===4?spray(2,1):spray(3,[1,2,3,2][i%4]),heart,far,.78+.35*r(),[.46,.50,.44])}return m.done()}
// Water hyacinth (কচুরিপানা): rosettes of round leaves lying close on the water.
function pana(){const r=chance(19),m=mesh();for(let i=0;i<15;i++){const a=i*2.39996,d=.08+.5*Math.sqrt(i/15),t=.5+.5*r(),x=new V(-sin(a),0,cos(a)),y=new V(cos(a)*t,.55,sin(a)*t).normalize();m.card(new V(cos(a)*d,.10+.10*r(),sin(a)*d),x,y,.34,.34,TILE.kochu,new V(0,-.6,0),1,.8+.4*r(),[.58,.70,.50])}
 for(let i=0;i<2;i++){const a=i*2+.6;m.card(new V(.2*cos(a),.33,.2*sin(a)),new V(cos(a),0,sin(a)),new V(0,1,0),.16,.24,TILE.ful,new V(0,0,0),.5,1.1,[1.05,.75,1.6])}return m.done()}
// Kans grass (কাশফুল): long bent blades and pale plumes, on the banks of rivers.
function kash(){const r=chance(41),m=mesh();for(let i=0;i<11;i++){const a=i*2.39996,h=.9+.8*r(),b=.35+.5*r(),S=new V(-sin(a),0,cos(a)),P=[];for(let j=0;j<4;j++){const t=j/3;P.push(new V(cos(a)*(.1+b*t*t),h*t*(1-.18*t),sin(a)*(.1+b*t*t)))}m.strip(P,()=>S,.34,TILE.grass,()=>new V(0,1,0),t=>.4+.6*t,0,[.95,.9,.55])}
 for(let i=0;i<8;i++){const a=i*2.39996+.7,h=1.7+.7*r(),b=.25+.35*r(),S=new V(-sin(a),0,cos(a)),at=t=>new V(cos(a)*(.05+b*t*t),h*t-.08*t*t,sin(a)*(.05+b*t*t));m.strip([at(0),at(.4),at(.75)],()=>S,.035,[1100,300,60,200],()=>new V(0,1,0),t=>.7+.3*t,0,[1.1,1.05,.7]);m.strip([at(.7),at(.8),at(.9),at(1).add(new V(cos(a)*.1,-.03,sin(a)*.1))],()=>S,.10,TILE.frond,()=>new V(0,1,0),()=>1.3,0,[2.0,1.42,2.6])}return m.done()}
const SQ=20,REACH=[24,32,42,52,62],FAR=[64,92,112,138,164],squares=new Map(),beds={};let ask=null,wasAt=new V(1e9,0,0),wasQ=-1
let thick=()=>true
// The scrub round every pond. Near by it is bushes, from across the water their photograph.
const belt=[];let dense=null
function scrub(scene,ponds,ground){
 // On the slope itself reeds and creepers, seen from across the water only: near by riparian.js has its own.
 for(const [cx,cz,w,h] of ponds)for(const off of [.9,2.2])for(let a=off;a<off+6.28;a+=1.5/max(w,h)){
  if(sin(a*5+cx)+.7*sin(a*11+off)<-.9)continue
  const r=1+.067*sin(3*a)+.042*sin(7*a+cx)+(off+lot(a,cx,46))/min(w,h),x=cx+w*cos(a)*r,z=cz+h*sin(a)*r,y=ground(x,z);if(y===null)continue
  const k=.22+.26*lot(x,z,47);spot.position.set(x,y-.12,z);spot.rotation.set(0,lot(x,z,48)*6.3,0);spot.scale.set(k*1.2,k*.9,k*1.2);spot.updateMatrix();belt.push([x,z,null,null,spot.matrix.clone(),new T.Color(.1+.6*lot(x,z,49),.35+.5*lot(x,z,50),1)])
 }
 for(const [cx,cz,w,h] of ponds)for(const [off,step] of [[3.6,2.3],[7.5,2.9],[12.5,3.6]])for(let a=off;a<off+6.28;a+=step/max(w,h)){
  if(sin(a*5+cx)+.7*sin(a*11+off)<-.62)continue // here one comes down to the water
  const r=1+.067*sin(3*a)+.042*sin(7*a+cx)+(off+2*lot(a,cx,41))/min(w,h),x=cx+w*cos(a)*r,z=cz+h*sin(a)*r,k=(off<5?.5:.75)*(.75+.6*lot(x,z,42)),q=2.1*k
  const y=ask(x,z);if(y===null||[[q,0],[-q,0],[0,q],[0,-q],[q*.7,q*.7],[-q*.7,q*.7],[q*.7,-q*.7],[-q*.7,-q*.7]].some(([b,c])=>ask(x+b,z+c)===null))continue
  const g=lot(x,z,43);spot.position.set(x,y-.08,z);spot.rotation.set(0,lot(x,z,44)*6.3,0);spot.scale.set(k*1.2,k*(.9+.3*g),k*1.2);spot.updateMatrix();const m=spot.matrix.clone()
  spot.scale.set(k*.95,k*(1.0+.3*g),k*.95);spot.updateMatrix();belt.push([x,z,m,new T.Color(.8+.3*g,.85+.2*g,.75),spot.matrix.clone(),new T.Color(.15+.7*g,.25+.6*lot(x,z,45),1)])
 }
 dense=new T.InstancedMesh(upright('Jhop'),picture,max(1,belt.length));dense.name='Verge par';dense.count=0;dense.frustumCulled=false;dense.setColorAt(0,new T.Color(1,1,1));dense.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(dense)
}
export function verges(scene,roads,line,test,shore=[],open=()=>false,ponds=[],ground=()=>null){
 ask=test;thick=(x,z)=>!open(x,z)
 for(const p of shore){const k=floor(p[0]/SQ)*4096+floor(p[2]/SQ);(squares.get(k)||squares.set(k,{x:(floor(p[0]/SQ)+.5)*SQ,z:(floor(p[2]/SQ)+.5)*SQ,at:[]}).get(k)).shore??=[];squares.get(k).shore.push(p)}
 for(const r of roads){if(r.width<2.3)continue;const p=line(r);let left=.4;for(let i=1;i<p.length;i++){const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,L=hypot(dx,dz);let d=left;for(;d<L;d+=.58){const X=x+dx*d/L,Z=z+dz*d/L,k=floor(X/SQ)*4096+floor(Z/SQ);(squares.get(k)||squares.set(k,{x:(floor(X/SQ)+.5)*SQ,z:(floor(Z/SQ)+.5)*SQ,at:[]}).get(k)).at.push(X,Z,dx/L,dz/L,r.width)}left=d-L}}
 for(const [k,g,n] of [['grass',patch(7,.46,.46,.48,9,12),8600],['kochu',kochugach,260],['ful',fuljhar,260],['jhop',jhop(14,.75,1.1,1.1),620],['bon',jhop(44,2.3,2.9,1.9),760],['pana',pana(),1500],['kash',kash(),520]]){const o=new T.InstancedMesh(g,k==='jhop'?jhopM:k==='bon'?bonM:k==='pana'||k==='kash'?herbM:vergeM,n);o.name='Verge '+k;o.count=0;o.frustumCulled=false;o.receiveShadow=true;o.setColorAt(0,new T.Color(1,1,1));o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o);beds[k]=o}
 scrub(scene,ponds,ground)
}
// What grows by the roads round `p`, as far as `F`, for the grass seen from afar
// (nature.js). Some squares at a time; says whether all is found out.
export function vergeSquares(p,F,some=3){
 const out=[];let all=true;if(!ask)return {out,all:false}
 for(let i=floor((p.x-F)/SQ);i<=floor((p.x+F)/SQ);i++)for(let j=floor((p.z-F)/SQ);j<=floor((p.z+F)/SQ);j++){const s=squares.get(i*4096+j);if(!s||hypot(s.x-p.x,s.z-p.z)>F+14)continue;if(!s.sown){if(some--<=0){all=false;continue}s.sown=sow(s)}out.push(s)}
 return {out,all}
}
const spot=new T.Object3D(),tone=new T.Color();let wasMats=0
function sow(s){ // what grows in one square is found out once, when he comes near
 const out={grass:[],kochu:[],ful:[],jhop:[],kash:[],bon:[],pana:[]},a=s.at
 for(let i=0;i<a.length;i+=5)for(const e of [-1,1])for(let row=0;row<6;row++){
  const [X,Z,u,w,W]=[a[i],a[i+1],a[i+2],a[i+3],a[i+4]],k=lot(X*3+row,Z*3+e),o=e*(W/2+.12+row*.62+.5*k),x=X+w*o+u*(lot(X,Z,row)-.5)*.8,z=Z-u*o+w*(lot(X,Z,row)-.5)*.8
  if(lot(x,z,5)<[.40,.46,.55,.66,.78,.90][row]+.42*sin(x*.31+1.3*sin(z*.17))*sin(z*.27+x*.05))continue  // in clumps, with bare soil between
  const y=ask(x,z);if(y===null)continue
  const c=lot(x,z,7),kind=row&&c<.02?'kochu':row&&c<.045?'ful':'grass',h=kind==='grass'?[.4,.66,.9,1,.85,.7][row]*(.58+.52*lot(x,z,8)):.55+.4*lot(x,z,8)
  spot.position.set(x,y,z);spot.rotation.set(0,lot(x,z,9)*6.3,0);spot.scale.set(kind==='grass'?.8+.5*lot(x,z,3):h,h,kind==='grass'?.8+.5*lot(x,z,3):h);spot.updateMatrix()
  const g=lot(x*.13,z*.13)*0+.5+.5*sin(x*.19+2*sin(z*.11));tone.setRGB(.86+.30*g+.28*c,.95+.18*g+.14*c,.66+.16*c);out[kind].push([x,z,spot.matrix.clone(),tone.clone()])
 }
 for(const [x,y,z,wet] of s.shore||[]){const k=.75+.6*lot(x,z,31);spot.position.set(x,y-.06,z);spot.rotation.set(0,lot(x,z,32)*6.3,0);spot.scale.set(k,k,k);spot.updateMatrix();const g=lot(x,z,33);tone.setRGB(.8+.25*g,.8+.2*g,.72+.2*g);out[wet?'pana':'kash'].push([x,z,spot.matrix.clone(),tone.clone()])}
 for(let band=0;band<3;band++)for(let i=0;i<a.length;i+=[15,25,35][band])for(const e of [-1,1]){
  const [X,Z,u,w,W]=[a[i],a[i+1],a[i+2],a[i+3],a[i+4]],o=e*(W/2+[3.9,7.6,13][band]+[1.9,3.4,6][band]*lot(X,Z,21+band)),x=X+w*o,z=Z-u*o,big=[1,.72,1][band]*(.7+.6*lot(x,z,23))
  if(sin(x*.071+1.7*sin(z*.043))+.6*sin(z*.13+x*.05)<[.35,-.25,-.6][band]||lot(x,z,22)<.22)continue
  const q=[1.3,3.2,3.2][band]*big;if(!thick(x,z)||[[0,0],[q,0],[-q,0],[0,q],[0,-q],[q*.7,q*.7],[-q*.7,q*.7],[q*.7,-q*.7],[-q*.7,-q*.7]].some(([b,c])=>ask(x+b,z+c)===null))continue
  const k=big,g=lot(x,z,24);spot.position.set(x,ask(x,z)-.05,z);spot.rotation.set(0,lot(x,z,25)*6.3,0);spot.scale.set(k*1.15,k*(.9+.25*g),k*1.15);spot.updateMatrix();tone.setRGB(.8+.3*g,.85+.2*g,.75);out[band?'bon':'jhop'].push([x,z,spot.matrix.clone(),tone.clone()])
 }
 return out
}
export function streamVerges(cam,q){
 if(!ask)return
 const p=cam.position,R=REACH[q];if(p.y>60){for(const o of [...Object.values(beds),dense])o.visible=false;wasQ=-1;return}
 if(q===wasQ&&p.distanceToSquared(wasAt)<9&&wasMats===matsSoFar())return
 wasQ=q;wasMats=matsSoFar();wasAt.copy(p);SHORT.value=REACH[q];MID.value=FAR[q]*.7;LONG.value=FAR[q];const n={grass:0,kochu:0,ful:0,jhop:0,kash:0,bon:0,pana:0};let left=6
 const F=FAR[q],i0=floor((p.x-F)/SQ),i1=floor((p.x+F)/SQ),j0=floor((p.z-F)/SQ),j1=floor((p.z+F)/SQ),near=[]
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const s=squares.get(i*4096+j);if(s)near.push([hypot(s.x-p.x,s.z-p.z),s])}
 near.sort((a,b)=>a[0]-b[0])
 for(const [d,s] of near){if(!s.sown){if(left--<=0){wasQ=-1;continue}s.sown=sow(s)}
  for(const k in n){const R=k==='bon'?FAR[q]:k==='jhop'||k==='kash'||k==='pana'?FAR[q]*.7:REACH[q];if(d>R+15)continue;for(const [x,z,m,c] of s.sown[k]){const f=hypot(x-p.x,z-p.z);if(f>R+3||n[k]>=beds[k].instanceMatrix.count)continue;if(onMat(x,z,k==='bon'?3.4:k==='jhop'?1.9:1.3))continue;const o=beds[k];m.toArray(o.instanceMatrix.array,n[k]*16);c.toArray(o.instanceColor.array,n[k]*3);n[k]++}}}
 {let far=0;const o=beds.bon,R=FAR[q]*.8;for(const [x,z,m,c,M,C] of belt){const f=hypot(x-p.x,z-p.z);if(f>330||!m&&f<44)continue
  if(m&&f<R&&n.bon<o.instanceMatrix.count){m.toArray(o.instanceMatrix.array,n.bon*16);c.toArray(o.instanceColor.array,n.bon*3);n.bon++}
  else{M.toArray(dense.instanceMatrix.array,far*16);C.toArray(dense.instanceColor.array,far*3);far++}}
  dense.count=far;dense.visible=far>0;for(const a of [dense.instanceMatrix,dense.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,far*a.itemSize);a.needsUpdate=true}}
 for(const k in n){const o=beds[k];o.count=n[k];o.visible=n[k]>0;for(const a of [o.instanceMatrix,o.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,n[k]*a.itemSize);a.needsUpdate=true}}
}
