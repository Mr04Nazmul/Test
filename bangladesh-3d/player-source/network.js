import {roadSections} from "./delta.js"
import * as T from 'three'
import layout from './layout.json'
import {rain,grain} from './real.js'
const load=(file,color=false)=>{
 let t=new T.TextureLoader().load('./market/'+file+'.jpg')
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 if(color)t.colorSpace=T.SRGBColorSpace
 return t
}
const asphalt=new T.MeshStandardMaterial({color:0xb9b5ab,map:load('asphaltdiff',true),normalMap:load('asphaltnor_gl'),roughnessMap:load('asphaltrough'),side:T.DoubleSide})
const brick=new T.MeshStandardMaterial({map:load('brickc',true),normalMap:load('brickn'),side:T.DoubleSide})
export function addNetwork(scene,{grid,put,box,rod,plain,wall,soil,flush}){
 const gravel=soil.clone();gravel.side=T.DoubleSide;gravel.color.set(0xd4bd95)
 gravel.userData.preserve=true
 gravel.onBeforeCompile=s=>{
  s.vertexShader='attribute float verge;varying float lateral;varying vec2 pathXZ;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlateral=verge;pathXZ=position.xz;')
  s.uniforms.wetness=rain
  s.fragmentShader='uniform float wetness;varying float lateral;varying vec2 pathXZ;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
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
  diffuseColor.rgb*=mix(.81,1.17,smoothstep(.08,.55,silt));
  float pool=(1.-smoothstep(.01,.14,tread))*smoothstep(.63,.81,wet+.23*silt+.09*roughEdge);
  pool*=.25+.75*wetness;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.065,.038),pool*.54);
  diffuseColor.rgb*=1.-.3*wetness;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.139,.175,.039),.69*smoothstep(.68,1.,edge));`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=mix(roughnessFactor,.34,pool);`)
 }
 
 for(const surface of [asphalt,brick]){
  surface.onBeforeCompile=s=>{
   s.vertexShader='attribute float verge; varying float edgePos; varying vec2 meters;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nedgePos=verge; meters=position.xz;')
   s.uniforms.wetness=rain;s.uniforms.grainMap=grain
   s.fragmentShader='uniform float wetness;uniform sampler2D grainMap; varying float edgePos; varying vec2 meters;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 fleck=texture2D(grainMap,meters*.61).rgb;float grit=fleck.r;
    // Large irregular patches, middle ones and specks.
    float broad=texture2D(grainMap,meters*.017+.37).g,mid=texture2D(grainMap,meters.yx*.083).g;
    float wear=clamp((mid-.3)*1.2+(broad-.35)*1.2,0.,1.);
    float rough=.10*sin(meters.x*1.9+2.*sin(meters.y*.8))+.07*sin(meters.y*3.3-meters.x*2.1)+.34*(mid-.45)+.13*(grit-.5);
    float lip=abs(edgePos)+rough;
    // The edge has crumbled into the verge; what is left of the lip is soil.
    if(lip>1.02)discard;
    float shade=dot(diffuseColor.rgb,vec3(.299,.587,.114));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(shade)*vec3(1.03,1.,.94),.8);
    diffuseColor.rgb*=mix(.80,1.22,wear);
    // Dust and earth carried in by wheels: thick at the sides, thin between the tracks.
    float track=1.-smoothstep(.06,.2,abs(abs(edgePos)-.42));
    float dust=smoothstep(.45,1.,abs(edgePos)+.5*(broad-.4)+.18*(grit-.4))*.85+.2*(1.-track)*wear;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.235,.155)*(.72+.6*grit),clamp(dust,0.,.9));
    float hollow=smoothstep(.56,.72,.5*broad+.5*mid+.10*sin(meters.x*.7+meters.y*.37));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.135,.095)*(.6+.8*grit),hollow*.6);
    float damp=wetness*smoothstep(.35,.62,.6*broad+.4*mid+.2*hollow);
    diffuseColor.rgb*=1.-.3*wetness-.25*damp;`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(max(roughnessFactor,.82),.13,damp);`)
  }
 }
 const mats={earth:gravel,asphalt,brick}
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
   if(material==='earth')g.setAttribute('verge',new T.Float32BufferAttribute(Array.from({length:g.attributes.position.count},(_,k)=>(k%5)/2-1),1))
   v+=len
   let mesh=new T.Mesh(g,mats[material]);mesh.name='road';mesh.userData.siteID=id;mesh.receiveShadow=true;scene.add(mesh)
   if(i>1)put(kerb,mats[material],0xffffff,x,height-.076,z,width/2,1,width/2)
  }
 }
 for(let [i,r] of layout.roads.entries())if(!roadSections(scene,r,mats[r.material]))path(r.points,r.width,r.material,r.id,2.081+r.width*.008+i*.0002)
 // Merge non-interactive path surfacing by spatial cell at export time.
 for(let b of layout.buildings)path(b.access,b.type==='home'?1.75:2.5,'earth',b.id,2.072)
 for(let b of layout.bridges){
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
