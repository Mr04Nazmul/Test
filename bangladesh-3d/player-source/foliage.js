// The crowns of the trees. Every kind has leaves of its own, put together from
// photographs of living leaves (leaves.webp): mango, jackfruit, banyan and neem from top to
// bottom, on the left one sprig, on the right a whole bough of them. The same
// boughs are there from afar and from below; coming nearer only adds more, so
// that a tree does not change its leaves as one walks up to it.
import * as T from 'three'
import {airUniforms,airCode,airTree} from './wind.js'
import {clearView} from './sight.js'
const {sin,cos,sqrt,min,max,PI}=Math,V=T.Vector3
const ROW={Mango:0,Jackfruit:1,Banyan:2,Bush:0,Neem:3}
// How high the crowns of the models are: the planting is scaled by it.
export const HEIGHT={Mango0:9.31,Mango1:9.28,Jackfruit0:9.75,Jackfruit1:9.62,Banyan0:9.63,Banyan1:9.01,Neem0:9.61,Neem1:9.67,Bush0:8.78,Bush1:10.13}
const HOW={Mango:{up:.18,droop:.42,turn:.75},Jackfruit:{up:.35,droop:.2,turn:.7},Banyan:{up:.3,droop:.25,turn:.75},Neem:{up:.12,droop:.55,turn:.8},Bush:{up:.3,droop:.3,turn:.75}}
export function crown(id,source,level){
 const kind=id.slice(0,-1),row=ROW[kind],how=HOW[kind],P=source.attributes.position,n=P.count/12,twigs=[],mid=new V()
 let seed=[...id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)>>>0||1;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},R=(a,b)=>a+(b-a)*r()
 for(let i=0;i<n;i++){const p=new V();for(let k=0;k<12;k++)p.x+=P.getX(i*12+k)/12,p.y+=P.getY(i*12+k)/12,p.z+=P.getZ(i*12+k)/12;mid.add(p);twigs.push(p)}
 mid.divideScalar(n);const far=new V();for(const p of twigs){far.x+=(p.x-mid.x)**2/n;far.y+=(p.y-mid.y)**2/n;far.z+=(p.z-mid.z)**2/n}
 far.set(sqrt(far.x),sqrt(far.y),sqrt(far.z)).multiplyScalar(1.75)
 // In the same order each time, whatever the level.
 for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[twigs[i],twigs[j]]=[twigs[j],twigs[i]]}
 const pos=[],nor=[],uv=[],col=[],index=[]
 const card=(c,size,big)=>{
  const at=c.clone(),rel=at.clone().sub(mid).divide(far),depth=min(1.15,rel.length()),out=rel.clone().normalize()
  // It grows outward and up, then hangs over; its face looks to the sky.
  const grow=new V(out.x*how.turn+R(-.5,.5),out.y*.55+how.up+R(-.3,.3),out.z*how.turn+R(-.5,.5)).normalize(),face=new V(out.x*.5+R(-.55,.55),.75+R(-.3,.3),out.z*.5+R(-.55,.55)),side=new V().crossVectors(grow,face).normalize();face.crossVectors(side,grow).normalize()
  const flip=r()<.5?1:0,shade=T.MathUtils.lerp(.42,1.12,T.MathUtils.smoothstep(depth,.3,1.02))*(.86+.14*T.MathUtils.clamp(out.y+.4,0,1))*R(.78,1.2),young=big?R(0,.35):r()<.16?R(.4,1):R(0,.3),o=pos.length/3
  const u0=(big?.5:0)+.004,u1=u0+.492
  for(let j=0;j<3;j++){const t=j/2,l=(t-(big?.5:.12))*size,sag=-how.droop*size*(big?(t-.5)**2*1.1:t*t*.62)
   for(const q of [0,1]){const w=(q-.5)*size
    const x=at.x+grow.x*l+side.x*w,y=at.y+grow.y*l+side.y*w+sag-.10*size*(q-.5)**2,z=at.z+grow.z*l+side.z*w
    pos.push(x,y,z);const s=new V(x,y,z).sub(mid).divide(far).normalize();s.y+=.32;s.addScaledVector(face,.42).normalize();nor.push(s.x,s.y,s.z)
    uv.push(q^flip?u1:u0,(row+.996-.992*t)/4);col.push(shade*(1+.24*young),shade*(1+.13*young),shade*(1-.18*young))}}
  index.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4,o+3,o+5,o+4)
 }
 const near=(p,a)=>new V(p.x+R(-a,a),p.y+R(-a,a)*.8,p.z+R(-a,a))
 const some=(a,b,f)=>{for(let i=a;i<b;i++){const p=twigs[i%n];if(p.y>2.5)f(p)}} // no stray sprigs down the stem
 seed=seed%2147483646+1
 if(level===3)some(0,52,p=>card(near(p,.35),R(2.5,3.1),true))
 else if(level===2)some(0,150,p=>card(near(p,.45),R(1.45,1.95),true))
 else{some(0,230,p=>card(near(p,.55),R(1.15,1.6),true));if(!level)some(0,1300,p=>card(near(p,.8),R(.5,.75),false))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(index);g.computeBoundingBox();return g
}
// Alpha drawn from far away is averaged to nothing: give it back its strength.
const EDGE='{vec2 px=vMapUv*vec2(1024.,2048.);float far=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));diffuseColor.a*=1.+.2*far;}\n'
export function leafage(map,sway){
 const m=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.42,side:T.DoubleSide})
 m.onBeforeCompile=s=>{airUniforms(s)
  // The blue of the instance's colour says how much of the tree is there.
  s.vertexShader='varying float coverage;\n'+airCode+s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\ncoverage=instanceColor.b;vColor*=vec3(1.18,.98,1.);vColor.b=color.b*.86;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+airTree(sway))
  s.fragmentShader='varying float coverage;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',EDGE+`#include <alphatest_fragment>
if(coverage<1.&&coverage<fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;`)
   // Lit as a round crown, not as so many flat cards.
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
   .replace('#include <opaque_fragment>',`outgoingLight+=reflectedLight.indirectDiffuse*.75;
#if NUM_DIR_LIGHTS > 0
{float facing=dot(normal,directionalLights[0].direction),through=max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction));
outgoingLight+=diffuseColor.rgb*directionalLights[0].color*(.055+.10*max(0.,.6-abs(facing))+.30*pow(through,3.)*vec3(1.15,1.1,.45));}
#endif
#include <opaque_fragment>`);clearView(s,'leaf')}
 m.customProgramCacheKey=()=>'leafage'+sway
 return m
}
export function leafShadow(map){
 const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.42,side:T.DoubleSide})
 m.onBeforeCompile=s=>{airUniforms(s);s.vertexShader=airCode+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+airTree(0));s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',EDGE+'#include <alphatest_fragment>')};m.customProgramCacheKey=()=>'leafshadow'
 return m
}
