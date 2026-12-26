// One wind for the whole village. It comes in spells: often there is none at
// all, then a light air, now and then a stiff blow, each from a side of its
// own. Trees, grass, washing, smoke, hair and the school flags all follow it.
import * as T from 'three'
import {liftCode} from './sight.js'
const {sin,cos,PI,min,max,random,hypot}=Math
export const FULL=10 // metres a second when `strength` is 1
const air={value:new T.Vector4()},airTime={value:0}
// x, z: where it blows to, as long as it is strong (0 none, 1 a stiff blow).
export const wind={x:0,z:0,strength:0,angle:random()*PI*2,held:false,spell:'calm'}
const SPELLS=[['calm',.52,0,.03,25,55],['light',.27,.16,.34,25,55],['fresh',.15,.42,.66,18,45],['stiff',.06,.75,1,8,18]]
let left=8,goal=.02,aim=wind.angle,time=0,force=0
const between=(a,b)=>a+(b-a)*random()
function next(rain){
 let k=random();const from=wind.spell;let s=SPELLS.find(q=>(k-=q[1])<0)||SPELLS[1]
 if(from==='calm'&&s[0]==='calm')s=SPELLS[1]
 wind.spell=s[0];goal=between(s[2],s[3]);left=between(s[4],s[5]);if(rain)goal=min(1,goal*.8+.25)
 // After a lull it may come from anywhere, otherwise it veers.
 aim=from==='calm'?random()*PI*2:aim+between(-1.5,1.5)
}
export function blow(dt,rain=false){
 time+=dt;airTime.value=time
 if(!wind.held){
  left-=dt;if(left<0)next(rain)
  force+=(goal-force)*(1-Math.exp(-dt/3.5))
  const off=Math.atan2(sin(aim-wind.angle),cos(aim-wind.angle));wind.angle+=T.MathUtils.clamp(off,-1,1)*min(1,dt*(force<.06?1.2:.16))
 }
 const a=wind.angle+.16*sin(time*.23)+.09*sin(time*.61+2),k=force*(1+.16*sin(time*.47)+.1*sin(time*1.13+1))
 wind.strength=k;wind.x=k*cos(a);wind.z=k*sin(a)
 const v=air.value;v.x=wind.x;v.y=wind.z;v.z+=wind.x*FULL*dt;v.w+=wind.z*FULL*dt
}
// To look at one certain wind: angle, strength; without them it is free again.
export function hold(angle,strength){wind.held=angle!=null;if(wind.held){wind.angle=angle;force=strength}}
// Gusts travel over the land with the wind.
export function puff(x,z){const p=x-air.value.z,q=z-air.value.w;return 1+.34*sin(p*.21+1.7*sin(q*.13))+.24*sin(q*.37+p*.11+sin(p*.29))}
export const airUniforms=s=>{s.uniforms.air=air;s.uniforms.airTime=airTime}
export const airCode=`
uniform vec4 air;uniform float airTime;
float airPuff(vec2 at){vec2 q=at-air.zw;return 1.+.34*sin(q.x*.21+1.7*sin(q.y*.13))+.24*sin(q.y*.37+q.x*.11+sin(q.x*.29));}
// How far something gives way at \`at\`: \`lean\` metres in a full wind, swinging
// about that, and \`shake\` metres of trembling. In still air it hardly breathes.
vec3 airPush(vec2 at,float lean,float shake,float beat){
 vec2 g=air.xy*airPuff(at);float s=length(g),p=dot(at,vec2(.63,.37));
 vec2 w=g*lean*(.74+.26*sin(airTime*beat+p)+.1*sin(airTime*beat*2.3+p*2.7))+vec2(-g.y,g.x)*lean*.16*sin(airTime*beat*.8+p*1.9);
 w+=.018*lean*vec2(sin(airTime*.8+p),cos(airTime*.67+p));
 float t=shake*min(1.,s*1.6+.03);
 return vec3(w.x+t*sin(airTime*7.1+at.x*5.+at.y*3.),-.28*length(w)+t*.6*sin(airTime*8.3+at.x*4.-at.y*6.),w.y+t*cos(airTime*6.3-at.x*3.+at.y*5.));
}
// A way in the world, as seen by the plant standing turned and scaled in it.
vec3 airIn(vec3 w){mat3 m=mat3(instanceMatrix);return (w*m)/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));}
`
// Stalks growing from the ground; the higher up, the further over.
export const airStalk=(lean,soft)=>`{float H=max(0.,(instanceMatrix*vec4(transformed,1.)).y-instanceMatrix[3].y);transformed+=airIn(airPush(instanceMatrix[3].xz,${lean.toFixed(3)}*H*min(1.,H*${soft.toFixed(3)}),.02*H,2.2));}`
// Fronds held at one end; uv.y runs along them.
export const airFrond=(lean,shake)=>`transformed+=airIn(airPush(instanceMatrix[3].xz+position.xz*.3,${lean.toFixed(3)}*uv.y*uv.y,${shake.toFixed(3)}*uv.y,2.4));`
// Whole trees: trunk and leaves sway as one, the leaves tremble besides.
export const airTree=(leaves=0)=>`{vec3 W=(instanceMatrix*vec4(position,1.)).xyz;float H=max(0.,W.y-instanceMatrix[3].y)/12.;vec3 w=airPush(instanceMatrix[3].xz,.62*H*sqrt(H),0.,1.15);${leaves?`w+=airPush(W.xz*.6+W.y,.17,${leaves.toFixed(3)},3.1);`:''}transformed+=airIn(w);}`+liftCode
