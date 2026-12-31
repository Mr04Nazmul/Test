import {roadSections} from "./delta.js"
import * as T from 'three'
import layout from './layout.json'
import {roads,bridges,outer} from './land.js'
import {lane} from './lane.js'
import {rain,grain} from './real.js'
import {mireCode} from './mire.js'
export function addNetwork(scene,{grid,put,box,rod,plain,wall,soil,flush}){
 const gravel=soil.clone();gravel.side=T.DoubleSide;gravel.color.set(0xd4bd95)
 gravel.userData.preserve=true
 gravel.onBeforeCompile=s=>{
  s.vertexShader='attribute float verge;varying float lateral;varying vec2 pathXZ;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlateral=verge;pathXZ=position.xz;')
  s.uniforms.wetness=rain
  s.uniforms.grainMap={value:grain.value}
  s.fragmentShader='uniform float wetness;uniform sampler2D grainMap;varying float lateral;varying vec2 pathXZ;\n'+mireCode+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  vec3 stone=texture2D(map,pathXZ*.84).rgb;
  float roughEdge=sin(pathXZ.x*6.+sin(pathXZ.y*3.))+sin(pathXZ.y*4.+pathXZ.x);
  float edge=abs(lateral)+.045*roughEdge+.22*(stone.g-.35);
  edge=clamp(edge,0.,1.);
  float tread=abs(abs(lateral+.014*roughEdge+.043*sin(dot(pathXZ,vec2(.28,.19))))-.44);
  float wet=(1.-smoothstep(.022,.165,tread))*(.42+.25*sin(dot(pathXZ,vec2(.42,.79))));
  diffuseColor.rgb*=mix(vec3(1.),stone*2.8,.42)*(1.-.24*wet);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.124,.052),.65*(1.-smoothstep(.05,.37,abs(lateral)))*smoothstep(.15,.48,stone.g));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),.45);
  diffuseColor.rgb*=vec3(1.05,.99,.74);
  float silt=texture2D(map,pathXZ*.16+stone.rg*.13).r;
  // It runs out into the ground beside it, grain by grain and nowhere in a line.
  if(smoothstep(.70,.99,abs(lateral)+.16*(silt-.3)+.12*(stone.g-.35)+.035*roughEdge)>fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;
  diffuseColor.rgb*=mix(.81,1.17,smoothstep(.08,.55,silt));
  float pool=(1.-smoothstep(.01,.14,tread))*smoothstep(.63,.81,wet+.23*silt+.09*roughEdge);
  pool*=.25+.75*wetness;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.065,.038),pool*.54);
  diffuseColor.rgb*=1.-.3*wetness;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.139,.175,.039),.69*smoothstep(.68,1.,edge));
  // Kada: whole stretches of the lane are churned to mud, water stands in the ruts.
  vec2 lie=mudLie(pathXZ,grainMap);float rut=1.-smoothstep(.03,.17,tread);
  float mud=clamp(mireAt(pathXZ)*1.3+.35*wetness*lie.y,0.,1.)*(1.-smoothstep(.78,1.,edge+.4*(lie.x-.5)));
  float water=smoothstep(.35,.8,mud)*max(lie.y,rut*(1.-smoothstep(.36,.47,lie.x)));
  // The dry parts are pale and dusty.
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.315,.250,.150)*(.55+.9*lie.x),.5*(1.-mud)*(1.-smoothstep(.7,1.,edge)));
  // Two ruts, pressed dark and smooth by rickshaws and carts; grass holds on between them and creeps in from the sides.
  float worn=texture2D(grainMap,pathXZ*.052+.4).g;
  diffuseColor.rgb*=1.-.36*rut*(.45+.8*worn);
  float tuft=smoothstep(.50,.62,.55*lie.x+.45*worn+.10*(1.-smoothstep(.0,.2,abs(lateral)))-.55*smoothstep(.12,.3,abs(lateral))*(1.-smoothstep(.62,.86,edge)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.120,.150,.048)*(.4+1.3*lie.x),tuft*.72*(1.-mud));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.118,.077,.043)*(.22+1.5*lie.x),mud*.93);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.074,.043),water*.85);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  normal=normalize(mix(mix(normal,mudTilt(pathXZ,grainMap,.16),mud),mat3(viewMatrix)[1],water*.97));`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=mix(mix(mix(roughnessFactor,.34,pool),.5,mud),.08,water);`).replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectSpecular*=mix(mix(1.,.62,mud),.33,water);')
 }
 
 // Every road here is an earthen village road, the wide ones too.
 const mats={earth:gravel,asphalt:gravel,brick:gravel}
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
 for(let [i,r] of roads.entries())if(i>=layout.roads.length)lane(scene,r,mats[r.material],i);else if(!roadSections(scene,r,mats[r.material]))path(r.points,r.width,r.material,r.id,2.081+r.width*.008+i*.0002)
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
     box(wall,0xe7dfcd,x,2.66,Z,.23,1.18,.26)
     if(k%4===0)box(wall,0x908979,x,-1.7,Z*.999,.68,6.84,.68)
     if(k)for(let y of [2.58,3.12])box(plain,k%2?0x99402a:0xf5e5d1,x-len/count*.5,y,Z,len/count,.135,.153)
    }
   }
 }
 flush()
}
