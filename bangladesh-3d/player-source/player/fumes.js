// Smoke and steam: soft puffs that rise, spread, drift and thin out. One draw.
import {wind} from '../wind.js'
import * as T from 'three'
import {dark} from '../structures.js'
const V=T.Vector3,N=150
export function fumes(scene,tint){
 const at=new Float32Array(N*3),look=new Float32Array(N*3),bits=Array.from({length:N},()=>({age:9,life:1,p:new V(),v:new V(),size:0,grow:0,alpha:0,turn:0}))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(at,3).setUsage(T.DynamicDrawUsage));g.setAttribute('look',new T.BufferAttribute(look,3).setUsage(T.DynamicDrawUsage))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{high:{value:400},tone:{value:new T.Color(1,1,1)}},
  vertexShader:`attribute vec3 look;varying vec2 k;uniform float high;void main(){k=look.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(180.,look.x*high*projectionMatrix[1][1]*.5/max(.05,-p.z));}`,
  fragmentShader:`varying vec2 k;uniform vec3 tone;
float n(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;float w=n(c*5.+k.y)*.6+n(c*11.-k.y)*.4;float a=smoothstep(1.,.1,r+.55*(w-.35))*k.x;if(a<.004)discard;gl_FragColor=vec4(tone,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})
 const o=new T.Points(g,m);o.name='Smoke';o.frustumCulled=false;o.renderOrder=6;o.visible=false;o.userData.preserve=true
 const port=new T.Vector4();o.onBeforeRender=r=>{r.getCurrentViewport(port);m.uniforms.high.value=port.w}
 scene.add(o);let next=0,time=0
 return {
  points:o,
  emit(p,v,{size=.02,grow=.12,life=2.4,alpha=.35}={}){
   const b=bits[next];next=(next+1)%N;b.p.copy(p);b.v.copy(v);Object.assign(b,{age:0,size,grow,life,alpha,turn:Math.random()*40})
  },
  update(dt){
   time+=dt;let n=0
   if(tint)m.uniforms.tone.value.setRGB(...tint).multiplyScalar(dark()?.25:1);else m.uniforms.tone.value.setScalar(dark()?.20:.86)
   for(const b of bits){
    if(b.age>=b.life)continue
    b.age+=dt;const k=b.age/b.life
    if(k>=1)continue
    // The first push dies in the air; warmth lifts it and the breeze takes it.
    b.v.multiplyScalar(Math.exp(-2.3*dt));b.p.addScaledVector(b.v,dt)
    b.p.y+=(.16+.05*Math.sin(b.turn))*dt;b.p.x+=(1.6*wind.x+.05*Math.sin(time*.9+b.p.y*5+b.turn))*dt*Math.min(1,k*3);b.p.z+=(1.6*wind.z*Math.min(1,k*3)+.05*Math.cos(time*1.1+b.p.y*6+b.turn))*dt
    b.p.toArray(at,n*3);look[n*3]=b.size+b.grow*Math.pow(k,.7);look[n*3+1]=b.alpha*Math.min(1,k*9)*(1-k)**1.5;look[n*3+2]=b.turn;n++
   }
   g.setDrawRange(0,n);o.visible=n>0
   if(n){g.attributes.position.needsUpdate=true;g.attributes.look.needsUpdate=true}
  }
 }
}
