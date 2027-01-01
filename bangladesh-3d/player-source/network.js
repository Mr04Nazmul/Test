import {roadSections} from "./delta.js"
import * as T from 'three'
import layout from './layout.json'
import {roads,bridges,outer} from './land.js'
import {lane} from './lane.js'
import {rain,grain} from './real.js'
import {mireCode} from './mire.js'
import {agacha} from './flora.js'
const ag=typeof document==='undefined'?null:agacha.map
export function addNetwork(scene,{grid,put,box,rod,plain,wall,soil,flush}){
 const gravel=soil.clone();gravel.side=T.DoubleSide;gravel.color.set(0xd4bd95)
 gravel.userData.preserve=true
 gravel.onBeforeCompile=s=>{
  s.vertexShader='attribute float verge;varying float lateral;varying vec2 pathXZ;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlateral=verge;pathXZ=position.xz;')
  s.uniforms.wetness=rain
  s.uniforms.agMap={value:ag}
  s.uniforms.grainMap={value:grain.value}
  s.fragmentShader=`uniform sampler2D agMap;
vec4 shed(vec2 p,float one){vec2 q=p/.8,i=floor(q),f=q-i;float h=fract(sin(dot(i,vec2(12.99,78.23))+one)*43758.5);if(h<.66)return vec4(0.);f=h<.77?f.yx:h<.88?1.-f:f;vec2 g=vec2(one>1.?.75:.5,0.);return textureGrad(agMap,g+vec2(f.x*.25,f.y*.5),dFdx(q)*vec2(.25,.5),dFdy(q)*vec2(.25,.5));}
`+'uniform float wetness;uniform sampler2D grainMap;varying float lateral;varying vec2 pathXZ;\n'+mireCode+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  vec3 stone=texture2D(map,pathXZ*.84).rgb;
  float roughEdge=sin(pathXZ.x*6.+sin(pathXZ.y*3.))+sin(pathXZ.y*4.+pathXZ.x);
  float edge=abs(lateral)+.045*roughEdge+.22*(stone.g-.35);
  edge=clamp(edge,0.,1.);
  // No road ends in a line: its rim breaks up into the earth beside it.
  if(abs(lateral)+.42*(texture2D(grainMap,pathXZ*.19).r-.5)+.22*(texture2D(grainMap,pathXZ*.93).g-.5)>.84)discard;
  float tread=abs(abs(lateral+.014*roughEdge+.043*sin(dot(pathXZ,vec2(.28,.19))))-.44);
  float wet=(1.-smoothstep(.022,.165,tread))*(.42+.25*sin(dot(pathXZ,vec2(.42,.79))));
  diffuseColor.rgb*=mix(vec3(1.),stone*2.8,.42)*(1.-.24*wet);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.124,.052),.65*(1.-smoothstep(.05,.37,abs(lateral)))*smoothstep(.15,.48,stone.g));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),.45);
  diffuseColor.rgb*=vec3(1.05,.99,.74);
  float silt=texture2D(map,pathXZ*.16+stone.rg*.13).r;
  diffuseColor.rgb*=mix(.81,1.17,smoothstep(.08,.55,silt));
  float pool=(1.-smoothstep(.01,.14,tread))*smoothstep(.63,.81,wet+.23*silt+.09*roughEdge);
  pool*=.25+.75*wetness;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.065,.038),pool*.54);
  diffuseColor.rgb*=1.-.3*wetness;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.155,.075),.55*smoothstep(.68,1.,edge));
  // Kada: whole stretches of the lane are churned to mud, water stands in the ruts.
  vec2 lie=mudLie(pathXZ,grainMap);float rut=1.-smoothstep(.03,.17,tread);
  float mud=clamp(mireAt(pathXZ)*1.3+.35*wetness*lie.y,0.,1.)*(1.-smoothstep(.78,1.,edge+.4*(lie.x-.5)));
  float water=smoothstep(.35,.8,mud)*max(lie.y,rut*(1.-smoothstep(.36,.47,lie.x)));
  // The dry parts are pale and dusty.
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.225,.172,.104)*(.55+.9*lie.x),.62*(1.-mud)*(1.-smoothstep(.7,1.,edge)));
  diffuseColor.rgb*=.50+1.5*texture2D(map,pathXZ*.43).g;
  // Two ruts, pressed dark and smooth by rickshaws and carts; grass holds on between them and creeps in from the sides.
  float worn=texture2D(grainMap,pathXZ*.052+.4).g;
  diffuseColor.rgb*=1.-.36*rut*(.45+.8*worn);
  float tuft=smoothstep(.50,.62,.55*lie.x+.45*worn+.10*(1.-smoothstep(.0,.2,abs(lateral)))-.55*smoothstep(.12,.3,abs(lateral))*(1.-smoothstep(.62,.86,edge)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.108,.052)*(.4+1.3*lie.x),max(.75*tuft,.8*smoothstep(.34,.58,.5*lie.x+.5*worn)*(1.-smoothstep(.08,.24,abs(lateral))))*.66*(1.-mud));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.118,.077,.043)*(.22+1.5*lie.x),mud*.93);
  {vec4 A=shed(pathXZ,1.),B=shed(mat2(.8,.6,-.6,.8)*pathXZ+7.3,2.);float side=.25+.75*smoothstep(.25,.85,abs(lateral));diffuseColor.rgb=mix(diffuseColor.rgb,A.rgb*.9,step(.5,A.a)*step(.45,side));diffuseColor.rgb=mix(diffuseColor.rgb,B.rgb,step(.5,B.a));}
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.074,.043),water*.85);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  normal=normalize(mix(mix(normal,mudTilt(pathXZ,grainMap,.085),mud),mat3(viewMatrix)[1],water*.97));`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=mix(mix(mix(roughnessFactor,.34,pool),.5,mud),.08,water);`).replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectSpecular*=mix(mix(1.,.62,mud),.33,water);')
 }
 
 // The wide roads are tarred (পিচ ঢালা): worn asphalt, a broken line in the
 // middle, a thin one along each side, and earth blown over the edges.
 const pich=(id,color)=>{const t=new T.TextureLoader().load('./'+id);if(color)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
 const tar=new T.MeshStandardMaterial({map:pich('pich.jpg',true),normalMap:pich('pich_nor.jpg'),normalScale:new T.Vector2(.55,.55),roughness:.86,side:T.DoubleSide})
 tar.userData.preserve=true
 tar.onBeforeCompile=s=>{
  s.uniforms.wetness=rain;s.uniforms.grainMap={value:grain.value}
  s.vertexShader='attribute float verge;varying float lateral;varying float along;varying vec2 pathXZ;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=position.xz*.31;vNormalMapUv=position.xz*.31;').replace('#include <begin_vertex>','#include <begin_vertex>\nlateral=verge;along=uv.y*3.;pathXZ=position.xz;')
  s.fragmentShader='uniform float wetness;uniform sampler2D grainMap;varying float lateral;varying float along;varying vec2 pathXZ;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  float g1=texture2D(grainMap,pathXZ*.047).g,g2=texture2D(grainMap,pathXZ*.41).r,g3=texture2D(grainMap,pathXZ*2.3).b;
  float side=abs(lateral),grey=dot(diffuseColor.rgb,vec3(.3,.59,.11));
  diffuseColor.rgb=mix(vec3(grey),diffuseColor.rgb,.35)*vec3(1.04,1.,.93)*(.66+.55*g1);
  diffuseColor.rgb*=1.+.16*(1.-smoothstep(.05,.2,abs(side-.42)))*(g1-.2);
  float w=fwidth(lateral)*.7,l=fwidth(along)*.7,wear=smoothstep(.28,.5,.55*g3+.45*g2+.12);
  float dash=(1.-smoothstep(.017-w*.5,.017+w,side))*smoothstep(-l,l,1.45-abs(mod(along,7.5)-3.75))*min(1.,.03/(.017+w));
  float rim=(1.-smoothstep(.013-w*.5,.013+w,abs(side-.80)))*min(1.,.026/(.013+w));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.62,.585),max(dash,rim*.7)*wear*.55);
  // Earth from the shoulder, ragged where the tar has broken away.
  float torn=side+.11*(g2-.45)+.05*(g3-.45);
  if(side+.20*(g1-.5)+.14*(g2-.5)+.05*(g3-.5)>.965)discard;
  float dust=smoothstep(.80,.96,side+.25*(g2-.45))*.7+.30*smoothstep(.45,.75,g2*.6+g1*.6)*smoothstep(.2,.9,side);
  vec3 earth=vec3(.150,.112,.066)*(.55+.95*g3);
  earth=mix(earth,vec3(.075,.105,.030)*(.5+g3),smoothstep(.42,.6,g2+.25*(side-.9)));
  diffuseColor.rgb=mix(diffuseColor.rgb,earth,dust);
  float off=smoothstep(.895,.915,torn);
  diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*smoothstep(.87,.895,torn)),earth,off);
  float damp=wetness*smoothstep(.3,.6,g1+.3*g2)*(1.-off);
  diffuseColor.rgb*=1.-.42*wetness;`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.99,off),.16,damp);')
 }
 const mats={earth:gravel,asphalt:tar,brick:gravel}
 const surface=r=>r.width>=4.4?tar:mats.earth
 const kerb=new T.CylinderGeometry(1,1,.12,24)
 const path=(pts,width,material,id,height)=>{
  let v=0
  for(let i=1;i<pts.length;i++){
   let [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z,len=Math.hypot(dx,dz)
   if(len<.001)continue
   const g=grid(4,Math.ceil(len/2),(u,t)=>{
    let d=width*(u-.5)
    return [x+dx*t+d*dz/len,height-.021*Math.abs(2*u-1),z+dz*t-d*dx/len,u*width/3,(v+t*len)/3,1]
   })
   g.setAttribute('verge',new T.Float32BufferAttribute(Array.from({length:g.attributes.position.count},(_,k)=>(k%5)/2-1),1))
   v+=len
   let mesh=new T.Mesh(g,mats[material]);mesh.name='road';mesh.userData.siteID=id;mesh.receiveShadow=true;scene.add(mesh)
   if(i>1)put(kerb,mats[material],0xffffff,x,height-.076,z,width/2,1,width/2)
  }
 }
 for(let [i,r] of roads.entries())if(i>=layout.roads.length)lane(scene,r,surface(r),i);else if(!roadSections(scene,r,surface(r)))path(r.points,r.width,surface(r)===tar?'asphalt':'earth',r.id,2.081+r.width*.008+i*.0002)
 // Merge non-interactive path surfacing by spatial cell at export time.
 for(let b of layout.buildings)path(b.access,b.type==='home'?1.75:2.5,'earth',b.id,2.072)
 for(let b of bridges){
   let [[a,z],[end]]=b.points,w=b.width,len=end-a
   box(wall,0xcac1a5,(a+end)/2,1.84,z,len,.54,w+.68)
   const count=Math.ceil(len/2.6)
   for(let s of [-1,1]){
    let Z=z+s*w*.5
    for(let k=0;k<=count;k++){
     let x=a+len*k/count
     box(wall,0xb5b0a2,x,2.66,Z,.23,1.18,.26)
     if(k%4===0)box(wall,0x908979,x,-1.7,Z*.999,.68,6.84,.68)
     if(k)for(let y of [2.58,3.12])box(plain,0xa9a596,x-len/count*.5,y,Z,len/count,.135,.153)
    }
   }
 }
 flush()
}
