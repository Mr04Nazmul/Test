// Draws many figures at once: one draw for each kind of mesh, all of them posed
// on the graphics card from the pictures made in poses.js.
import * as T from 'three'
import {FACE,JAW,WETS,FLAT,faceUniforms,plate,hold,free} from '../face/shader.js'
import {CUT,GARB} from './clothes.js'
const HEAD=`attribute vec4 skinIndex,skinWeight,beat;uniform highp sampler2D bones;
mat4 poseAt(float f){int y=int(f+.5);vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);for(int i=0;i<4;i++){float w=skinWeight[i];if(w>0.){int x=int(skinIndex[i]+.5)*3;a+=w*texelFetch(bones,ivec2(x,y),0);b+=w*texelFetch(bones,ivec2(x+1,y),0);c+=w*texelFetch(bones,ivec2(x+2,y),0);}}return transpose(mat4(a,b,c,vec4(0.,0.,0.,1.)));}
`
// The head turns on its own, by two numbers that ride in the last row of his matrix, which
// is nothing but zeros: aside and down. (There is no room for another kind of numbers.)
const TURN=`uniform vec4 turnAt;uniform vec2 turnTo;
mat4 headOf(float f){ivec2 p=ivec2(int(turnAt.w+.5)*3,int(f+.5));return transpose(mat4(texelFetch(bones,p,0),texelFetch(bones,p+ivec2(1,0),0),texelFetch(bones,p+ivec2(2,0),0),vec4(0.,0.,0.,1.)));}
mat4 poseAtHead(vec4 b){return headOf(b.x)*(1.-b.z)+headOf(b.y)*b.z;}
mat3 turnOf(vec2 l){if(l.x==0.&&l.y==0.)return mat3(1.);float k=0.;for(int i=0;i<4;i++){float b=skinIndex[i];k+=skinWeight[i]*(b>turnAt.w-.5&&b<turnTo.x+.5?1.:abs(b-turnTo.y)<.5?.35:0.);}
 l*=k;float s=sin(l.x),c=cos(l.x),u=sin(l.y),v=cos(l.y);return mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,v,u,0.,-u,v);}
#define PLACED mat4(vec4(instanceMatrix[0].xyz,0.),vec4(instanceMatrix[1].xyz,0.),vec4(instanceMatrix[2].xyz,0.),vec4(instanceMatrix[3].xyz,1.))
`
const LOOK='mat3 turned=turnOf(vec2(instanceMatrix[0].w,instanceMatrix[1].w));',placed=n=>T.ShaderChunk[n].replaceAll('instanceMatrix','PLACED')
const pose=(s,depth,lib)=>{s.uniforms.turnAt={value:lib.turn.at};s.uniforms.turnTo={value:lib.turn.to};for(const n of ['project_vertex','worldpos_vertex'])s.vertexShader=s.vertexShader.replace('#include <'+n+'>',placed(n));s.vertexShader=HEAD+TURN+s.vertexShader.replace(depth?'~':'#include <beginnormal_vertex>','mat4 stance=poseAt(beat.x)*(1.-beat.z)+poseAt(beat.y)*beat.z;'+LOOK+'vec3 objectNormal=turned*mat3(stance)*vec3(normal);').replace('#include <begin_vertex>',(depth?'mat4 stance=poseAt(beat.x)*(1.-beat.z)+poseAt(beat.y)*beat.z;'+LOOK:'')+'vec3 transformed=(stance*vec4(position,1.)).xyz;{vec3 joint=(poseAtHead(beat)*vec4(turnAt.xyz,1.)).xyz;transformed=joint+turned*(transformed-joint);}')}
const PAINT={
 // Skin is multiplied and black hair lightened, as on the figures standing near.
 skin:GARB+'{vec3 k=pow(max(diffuseColor.rgb,vec3(.0001)),vec3(.4545));float top=max(k.r,max(k.g,k.b)),sat=(k.r-k.b)/top,skin=smoothstep(LOW,HIGH,sat)*smoothstep(.13,.24,k.r)*(1.-garb),dark=(1.-smoothstep(.16,.26,top))*(1.-skin);diffuseColor.rgb*=mix(vec3(1.),vOne,skin);diffuseColor.rgb+=vTwo*dark;}',
 dye:'diffuseColor.rgb=vOne*clamp(dot(diffuseColor.rgb,vec3(.3,.6,.1))/vTwo.x,.25,1.9);',
 // Clothes in any shade, and hands and feet to go with the face.
 outfit:'{vec3 k=pow(max(diffuseColor.rgb,vec3(.0001)),vec3(.4545));float sat=(k.r-k.b)/max(k.r,.01),skin=smoothstep(.22,.36,sat)*smoothstep(.10,.20,k.r)*step(k.r,.86);diffuseColor.rgb*=mix(vOne,vTwo,skin);}',
 plain:'diffuseColor.rgb=vOne;',
 knit:'diffuseColor.rgb*=vOne;',
 // The teachers' clothes: the same cut in other shades.
 cloth:'{vec3 k=pow(max(diffuseColor.rgb,vec3(.0001)),vec3(.4545));float sat=(k.r-k.b)/max(k.r,.01),skin=smoothstep(.22,.36,sat)*smoothstep(.13,.24,k.r)*step(k.r,.86);diffuseColor.rgb*=mix(vOne,vec3(1.),skin);}',
}
 // The new figures: another shade for the clothes, never for head, hair and hat,
 // which lie in the right part of the picture.
const TINT='{vec3 k=pow(max(diffuseColor.rgb,vec3(.0001)),vec3(.4545));float sat=(k.r-k.b)/max(k.r,.01),skin=smoothstep(.22,.36,sat)*smoothstep(.13,.24,k.r)*step(k.r,.86);diffuseColor.rgb*=mix(vOne,vec3(1.),max(skin,step(.6,vMapUv.x)));}'
PAINT.guise=TINT
// To be made out from afar. The picture is taken a little sharper than its size on
// the screen asks for; from some fifteen metres on the colours are kept up, the rim
// goes darker, so that he stands out from sand and leaves, and haze takes less of him.
const CLEAR={
 '#include <map_fragment>':T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','texture2D( map, vMapUv, -.75 )'),
 '#include <opaque_fragment>':'{float away=smoothstep(12.,42.,vViewPosition.z),rim=1.-abs(dot(normal,normalize(vViewPosition)));rim*=rim;float grey=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight=max(mix(vec3(grey),outgoingLight,1.+.30*away),0.)*(1.-.42*away*rim);}\n#include <opaque_fragment>',
 '#include <fog_fragment>':'vec3 unhazed=gl_FragColor.rgb;\n#include <fog_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,unhazed,.38);',
}
const NONE=[0,0,0,0],{min,max}=Math
export function crowd(scene,shadows){
 const group=new T.Group();group.name='School crowd';scene.add(group);const all=[]
 function batch(geometry,map,lib,limit,paint,{shadow=true,low='.22',high='.36',rough=.85,drop,face,bare,own,wear=false}={}){
  const talks=!!(drop&&face&&geometry.attributes.lip),picture=talks&&plate(face)
  const g=new T.BufferGeometry();for(const [k,a] of Object.entries(geometry.attributes))if(/position|normal|^uv$|skin|^lip$/.test(k))g.setAttribute(k,a);g.setIndex(geometry.index)
  const beat=new T.InstancedBufferAttribute(new Float32Array(limit*4),4),one=new T.InstancedBufferAttribute(new Float32Array(limit*3),3),two=new T.InstancedBufferAttribute(new Float32Array(limit*3),3)
  const wearA=wear&&new T.InstancedBufferAttribute(new Float32Array(limit*4),4),wearB=wear&&new T.InstancedBufferAttribute(new Float32Array(limit*4),4)
  // The pulls on each face, see face/feel.js.
  const pullA=talks&&new T.InstancedBufferAttribute(new Float32Array(limit*4),4),pullB=talks&&new T.InstancedBufferAttribute(new Float32Array(limit*4),4)
  if(talks){for(const a of [pullA,pullB])a.setUsage(T.DynamicDrawUsage);g.setAttribute('pullA',pullA);g.setAttribute('pullB',pullB)}
  if(wear){for(const a of [wearA,wearB])a.setUsage(T.DynamicDrawUsage);g.setAttribute('wearOne',wearA);g.setAttribute('wearTwo',wearB)}
  for(const a of [beat,one,two])a.setUsage(T.DynamicDrawUsage);g.setAttribute('beat',beat);g.setAttribute('one',one);g.setAttribute('two',two)
  const m=new T.MeshStandardMaterial({map,roughness:rough,metalness:0,side:paint==="skin"?T.FrontSide:T.DoubleSide});m.userData.preserve=true
  m.onBeforeCompile=s=>{s.uniforms.bones={value:lib.map};pose(s,false,lib);s.vertexShader='attribute vec3 one,two;varying vec3 vOne,vTwo;\n'+s.vertexShader.replace('vec3 transformed=','vOne=one;vTwo=two;vec3 transformed=')
   s.fragmentShader='varying vec3 vOne,vTwo;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+PAINT[paint].replace('LOW',low).replace('HIGH',high))
   if(wear){s.vertexShader='attribute vec4 wearOne,wearTwo;varying vec4 wearA,wearB;varying vec3 wearP;\n'+CUT+s.vertexShader.replace('(stance*vec4(position,1.))','(stance*vec4(cut(position,wearTwo.w),1.))').replace('vOne=one;','vOne=one;wearA=wearOne;wearB=wearTwo;wearP=position;');s.fragmentShader='#define WEAR\nvarying vec4 wearA,wearB;varying vec3 wearP;\n'+s.fragmentShader}
   if(talks){faceUniforms(s,face,picture);s.uniforms.lipDown={value:drop}
    s.vertexShader='attribute vec4 lip,pullA,pullB;varying vec3 vLip;varying vec4 vPullA,vPullB;varying vec2 vGaze;uniform vec3 lipDown;\n'+JAW+s.vertexShader.replace('mat4 stance=','float jawD=jawAt(fromLips(lip.xy),fm[6].z,pullB.y)*step(.001,lip.z);mat4 stance=').replace('(stance*vec4(position,1.))','(stance*vec4(position-lipDown*jawD,1.))').replace('vOne=one;','vOne=one;vLip=vec3(lip.x,lip.y-jawD,lip.z);vPullA=pullA;vPullB=pullB;vGaze=vec2(floor(beat.w)/100.-1.,fract(beat.w)*2.-1.);')
    s.fragmentShader='varying vec3 vLip;varying vec4 vPullA,vPullB;varying vec2 vGaze;\n'+FACE+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=faceOver(diffuseColor.rgb,vLip.xy,vLip.z,vPullA,vPullB,vGaze);').replace('#include <roughnessmap_fragment>',WETS).replace('#include <normal_fragment_maps>',FLAT)}}
  // Sandals are left at the door: `bare` are the bones of the feet.
  if(bare){const was=m.onBeforeCompile;m.onBeforeCompile=s=>{was(s);s.vertexShader='varying float vBare;\n'+s.vertexShader.replace('vOne=one;','vOne=one;vBare=0.;for(int i=0;i<4;i++){float b=skinIndex[i];if('+bare.map(i=>'abs(b-'+i+'.)<.5').join('||')+')vBare+=skinWeight[i];}vBare*=beat.w;');s.fragmentShader='varying float vBare;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(vBare>.5)diffuseColor.rgb=vec3(.135,.070,.042)*min(vTwo,vec3(1.7))*(.75+.6*clamp(dot(texture2D(map,vMapUv).rgb,vec3(.33))*3.,0.,1.));')}}
  // What only the villagers have: the lungi below the hem in a colour of its own,
  // and a beard that stands off the chin a little.
  let four=null;if(own){four=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);four.setUsage(T.DynamicDrawUsage);g.setAttribute('four',four);// There is room for sixteen kinds of numbers and no more: the beard rides along with the face.
   const rides=own==='beard'&&talks;if(rides){const l=geometry.attributes.lip.clone(),c=geometry.attributes.chin;for(let i=0;i<c.count;i++)l.setW(i,c.getX(i));g.setAttribute('lip',l)}else if(own==='beard')g.setAttribute('chin',geometry.attributes.chin);const was=m.onBeforeCompile
   m.onBeforeCompile=s=>{was(s);s.vertexShader='attribute vec4 four;varying vec4 vFour;varying float vOwn;varying vec3 vRest;\n'+(rides?'#define chin lip.w\n':own==='beard'?'attribute float chin;\n':'')+s.vertexShader.replace('vOne=one;','vOne=one;vFour=four;vRest=position;vOwn='+(own==='beard'?'chin':'position.y')+';')
    if(own==='beard')s.vertexShader=s.vertexShader.replace(/\(stance\*vec4\(position/,'(stance*vec4(position+(normal*.012+vec3(0.,-.030,.006)*chin)*chin*four.w')
    s.fragmentShader='varying vec4 vFour;varying float vOwn;varying vec3 vRest;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+(own==='beard'
     ?'{float hair=fract(sin(dot(floor(vRest.xy*vec2(520.,110.)),vec2(12.99,78.23)))*43758.5),e=smoothstep(.16,.50,vOwn+(hair-.5)*.16)*step(.01,vFour.w);diffuseColor.rgb=mix(diffuseColor.rgb,vFour.rgb*(.75+.5*hair),e*.95);}'
     :'{vec3 k=pow(max(texture2D(map,vMapUv).rgb,vec3(.0001)),vec3(.4545));float sat=(k.r-k.b)/max(k.r,.01),skin=smoothstep(.22,.36,sat),cream=smoothstep(.72,.82,k.r)*step(k.b,k.r-.03),hem=.24*step(1.5,vFour.w),over=hem>0.?smoothstep(.46,.56,vOwn):0.,low=(1.-smoothstep(.56+hem,.62+hem,vOwn))*(1.-skin*(1.-over))*(1.-cream*smoothstep(.46,.50,vOwn)*(1.-over))*smoothstep(.07,.10,vOwn);vec2 sq=smoothstep(.36,.44,abs(fract(vRest.xy*vec2(11.,9.))-.5));float t=mix(smoothstep(.25,.80,k.g),.62*max(sq.x,sq.y),over);vec3 c=vFour.r>.5?vFour.rgb*.86:mix(vFour.rgb,vec3(.80,.78,.72),t*.8);diffuseColor.rgb=mix(diffuseColor.rgb,c,low);}'))}}
  {const was=m.onBeforeCompile;m.onBeforeCompile=s=>{was(s);for(const [a,b] of Object.entries(CLEAR))s.fragmentShader=s.fragmentShader.replace(a,()=>b)}}
  m.customProgramCacheKey=()=>'school-'+paint+low+(talks?'face':'')+!!bare+(own||'')+wear
  const o=new T.InstancedMesh(g,m,limit);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.count=0;o.visible=false;o.frustumCulled=false;o.userData.preserve=true;o.receiveShadow=true;o.castShadow=shadow&&shadows
  if(o.castShadow){const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});d.onBeforeCompile=s=>{s.uniforms.bones={value:lib.map};pose(s,true,lib)};d.customProgramCacheKey=()=>'school-depth';o.customDepthMaterial=d}
  group.add(o);const b={o,beat,one,two,four,wearA,wearB,pullA,pullB,picture,limit,n:0,tris:g.index.count/3
   ,put(matrix,f,a,c,d){if(b.n>=limit)return;const i=b.n++;if(wear){wearA.array.set(d?d.one:NONE,i*4);wearB.array.set(d?d.two:NONE,i*4)}matrix.toArray(o.instanceMatrix.array,i*16);if(f.look||f.nod){o.instanceMatrix.array[i*16+3]=f.look||0;o.instanceMatrix.array[i*16+7]=f.nod||0}beat.array[i*4]=f.a;beat.array[i*4+1]=f.b;beat.array[i*4+2]=f.w;beat.array[i*4+3]=talks?100:f.lip||0;
    if(talks){const e=f.face;if(e){b.faced=true;e.A.toArray(pullA.array,i*4);e.B.toArray(pullB.array,i*4);beat.array[i*4+3]=Math.round((e.C.x+1)*100)+min(.99,max(0,(e.C.y+1)/2))}else{pullA.array.fill(0,i*4,i*4+4);pullB.array.fill(0,i*4,i*4+4);beat.array[i*4+3]=100.5}}
    a.toArray(one.array,i*3);c.toArray(two.array,i*3);if(four&&d)d.toArray(four.array,i*4)}}
  all.push(b);return b
 }
 // Things without bones: cycles, books, wheels.
 function things(geometry,material,limit,shadow=true){
  const o=new T.InstancedMesh(geometry,material,limit);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.count=0;o.visible=false;o.frustumCulled=false;o.userData.preserve=true;o.receiveShadow=true;o.castShadow=shadow&&shadows;material.userData.preserve=true;group.add(o)
  let tint=null;const b={o,limit,n:0,tris:(geometry.index?.count??geometry.attributes.position.count)/3,put(matrix,color){if(b.n>=limit)return;matrix.toArray(o.instanceMatrix.array,b.n*16);if(color){if(!tint){tint=o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(limit*3).fill(1),3);tint.setUsage(T.DynamicDrawUsage)}color.toArray(tint.array,b.n*3)}b.n++}}
  all.push(b);return b
 }
 const fresh=(a,n)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
 return {group,batch,things,all,begin(){for(const b of all)b.n=0},
  end(){for(const b of all){
   // The picture of a face is there only while somebody with it is near.
   if(b.picture){if(b.faced&&!b.held){b.held=true;hold(b.picture)}else if(b.held&&!b.faced&&(b.idle=(b.idle||0)+1)>900){b.held=false;free(b.picture)}if(b.faced)b.idle=0;b.faced=false}
   b.o.count=b.n;b.o.visible=b.n>0;if(!b.n)continue;fresh(b.o.instanceMatrix,b.n);if(b.beat){fresh(b.beat,b.n);fresh(b.one,b.n);fresh(b.two,b.n);if(b.four)fresh(b.four,b.n);if(b.pullA){fresh(b.pullA,b.n);fresh(b.pullB,b.n)}if(b.wearA){fresh(b.wearA,b.n);fresh(b.wearB,b.n)}}if(b.o.instanceColor)fresh(b.o.instanceColor,b.n)}}}
}
