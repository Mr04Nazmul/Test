// Draws many figures at once: one draw for each kind of mesh, all of them posed
// on the graphics card from the pictures made in poses.js.
import * as T from 'three'
import {DROP,INSIDE} from '../lips.js'
import {CUT,GARB} from './clothes.js'
const HEAD=`attribute vec4 skinIndex,skinWeight,beat;uniform highp sampler2D bones;
mat4 poseAt(float f){int y=int(f+.5);vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);for(int i=0;i<4;i++){float w=skinWeight[i];if(w>0.){int x=int(skinIndex[i]+.5)*3;a+=w*texelFetch(bones,ivec2(x,y),0);b+=w*texelFetch(bones,ivec2(x+1,y),0);c+=w*texelFetch(bones,ivec2(x+2,y),0);}}return transpose(mat4(a,b,c,vec4(0.,0.,0.,1.)));}
`
const pose=(s,depth)=>{s.vertexShader=HEAD+s.vertexShader.replace(depth?'~':'#include <beginnormal_vertex>','mat4 stance=poseAt(beat.x)*(1.-beat.z)+poseAt(beat.y)*beat.z;vec3 objectNormal=mat3(stance)*vec3(normal);').replace('#include <begin_vertex>',(depth?'mat4 stance=poseAt(beat.x)*(1.-beat.z)+poseAt(beat.y)*beat.z;':'')+'vec3 transformed=(stance*vec4(position,1.)).xyz;')}
const PAINT={
 // Skin is multiplied and black hair lightened, as on the figures standing near.
 skin:GARB+'{vec3 k=pow(max(diffuseColor.rgb,vec3(.0001)),vec3(.4545));float top=max(k.r,max(k.g,k.b)),sat=(k.r-k.b)/top,skin=smoothstep(LOW,HIGH,sat)*smoothstep(.13,.24,k.r)*(1.-garb),dark=(1.-smoothstep(.16,.26,top))*(1.-skin);diffuseColor.rgb*=mix(vec3(1.),vOne,skin);diffuseColor.rgb+=vTwo*dark;}',
 dye:'diffuseColor.rgb=vOne*clamp(dot(diffuseColor.rgb,vec3(.3,.6,.1))/vTwo.x,.25,1.9);',
 // The teachers' clothes: the same cut in other shades.
 cloth:'{vec3 k=pow(max(diffuseColor.rgb,vec3(.0001)),vec3(.4545));float sat=(k.r-k.b)/max(k.r,.01),skin=smoothstep(.22,.36,sat)*smoothstep(.13,.24,k.r)*step(k.r,.86);diffuseColor.rgb*=mix(vOne,vec3(1.),skin);}',
}
const NONE=[0,0,0,0]
export function crowd(scene,shadows){
 const group=new T.Group();group.name='School crowd';scene.add(group);const all=[]
 function batch(geometry,map,lib,limit,paint,{shadow=true,low='.22',high='.36',rough=.85,drop,wear=false}={}){
  const talks=!!(drop&&geometry.attributes.lip)
  const g=new T.BufferGeometry();for(const [k,a] of Object.entries(geometry.attributes))if(/position|normal|^uv$|skin|^lip$/.test(k))g.setAttribute(k,a);g.setIndex(geometry.index)
  const beat=new T.InstancedBufferAttribute(new Float32Array(limit*4),4),one=new T.InstancedBufferAttribute(new Float32Array(limit*3),3),two=new T.InstancedBufferAttribute(new Float32Array(limit*3),3)
  const wearA=wear&&new T.InstancedBufferAttribute(new Float32Array(limit*4),4),wearB=wear&&new T.InstancedBufferAttribute(new Float32Array(limit*4),4)
  if(wear){for(const a of [wearA,wearB])a.setUsage(T.DynamicDrawUsage);g.setAttribute('wearOne',wearA);g.setAttribute('wearTwo',wearB)}
  for(const a of [beat,one,two])a.setUsage(T.DynamicDrawUsage);g.setAttribute('beat',beat);g.setAttribute('one',one);g.setAttribute('two',two)
  const m=new T.MeshStandardMaterial({map,roughness:rough,metalness:0,side:paint==="skin"?T.FrontSide:T.DoubleSide});m.userData.preserve=true
  m.onBeforeCompile=s=>{s.uniforms.bones={value:lib.map};pose(s);s.vertexShader='attribute vec3 one,two;varying vec3 vOne,vTwo;\n'+s.vertexShader.replace('vec3 transformed=','vOne=one;vTwo=two;vec3 transformed=')
   s.fragmentShader='varying vec3 vOne,vTwo;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+PAINT[paint].replace('LOW',low).replace('HIGH',high))
   if(wear){s.vertexShader='attribute vec4 wearOne,wearTwo;varying vec4 wearA,wearB;varying vec3 wearP;\n'+CUT+s.vertexShader.replace('(stance*vec4(position,1.))','(stance*vec4(cut(position,wearTwo.w),1.))').replace('vOne=one;','vOne=one;wearA=wearOne;wearB=wearTwo;wearP=position;');s.fragmentShader='#define WEAR\nvarying vec4 wearA,wearB;varying vec3 wearP;\n'+s.fragmentShader}
   if(talks){s.uniforms.lipDown={value:drop};s.vertexShader='attribute vec3 lip;varying vec4 vLip;uniform vec3 lipDown;\n'+s.vertexShader.replace('(stance*vec4(position,1.))','(stance*vec4(position-lipDown*beat.w*'+DROP+',1.))').replace('vOne=one;','vOne=one;vLip=vec4(lip,beat.w);');s.fragmentShader='varying vec4 vLip;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+INSIDE)}}
  m.customProgramCacheKey=()=>'school-'+paint+low+talks+wear
  const o=new T.InstancedMesh(g,m,limit);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.count=0;o.visible=false;o.frustumCulled=false;o.userData.preserve=true;o.receiveShadow=true;o.castShadow=shadow&&shadows
  if(o.castShadow){const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});d.onBeforeCompile=s=>{s.uniforms.bones={value:lib.map};pose(s,true)};d.customProgramCacheKey=()=>'school-depth';o.customDepthMaterial=d}
  group.add(o);const b={o,beat,one,two,wearA,wearB,limit,n:0,tris:g.index.count/3
   ,put(matrix,f,a,c,home){if(b.n>=limit)return;const i=b.n++;if(wear){wearA.array.set(home?home.one:NONE,i*4);wearB.array.set(home?home.two:NONE,i*4)}matrix.toArray(o.instanceMatrix.array,i*16);beat.array[i*4]=f.a;beat.array[i*4+1]=f.b;beat.array[i*4+2]=f.w;beat.array[i*4+3]=f.lip||0;a.toArray(one.array,i*3);c.toArray(two.array,i*3)}}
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
  end(){for(const b of all){b.o.count=b.n;b.o.visible=b.n>0;if(!b.n)continue;fresh(b.o.instanceMatrix,b.n);if(b.beat){fresh(b.beat,b.n);fresh(b.one,b.n);fresh(b.two,b.n);if(b.wearA){fresh(b.wearA,b.n);fresh(b.wearB,b.n)}}if(b.o.instanceColor)fresh(b.o.instanceColor,b.n)}}}
}
