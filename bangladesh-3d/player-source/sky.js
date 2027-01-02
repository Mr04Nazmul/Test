import {undevelop} from './film.js'
import { handOver } from "./lean.js";
import {hourOf,secondOf,FIRST,DAY} from './player/school/clock.js'
import { ponds, LIMIT } from "./land.js";
import { rain, rings, wader, waves, daySky } from "./real.js";
import * as T from "three";
import { pack, mistCode } from "./mist.js";
import { sun as sunAt } from "./sight.js";
import { withoutSpecks } from "./efficiency.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { homes, nightfall } from "./structures.js";
import { bank, scene, time, V, lamps, flotilla, mud } from "./world.js";
let sun = new T.DirectionalLight(),
  fill = new T.HemisphereLight();
scene.add(sun, fill, sun.target);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -49,
  right: 49,
  top: 49,
  bottom: -49,
  near: 0.1,
  far: 350,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.019;
sun.shadow.bias = -0.00016;
new RGBELoader().load("./dawn.hdr", (t) => {
  daySky(t);
  t.mapping = T.EquirectangularReflectionMapping;
  scene.environment = handOver(t);
});
const akash=new T.TextureLoader().load('./akash.webp');akash.colorSpace=T.SRGBColorSpace;akash.wrapS=T.RepeatWrapping
export const uniforms = {
  akash:{value:akash},
  clock: time,
  sunDir: { value: new V() },
  haze: { value: new T.Color() },
  zenith: { value: new T.Color() },
  lightCol: { value: new T.Color() },
  power: { value: 1 },
  wet: { value: 0 }, // one grey ceiling of cloud, as when it rains
  dull: { value: 0 }, // how far the mist takes the red out of the sky
};
const noise = `
uniform float clock,power,dull,wet;
uniform vec3 sunDir,haze,zenith,lightCol;
varying vec3 wp;
float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.51+n(p*2.13)*.26+n(p*4.37)*.13+n(p*8.75)*.065+n(p*17.7)*.035;}
`;
let sky = new T.Mesh(
  new T.SphereGeometry(9000, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:
      noise +
      `uniform sampler2D akash;
void main(){
vec3 d=normalize(wp);
float y=max(0.,d.y),r=length(d-sunDir);
float air=exp(-y*mix(3.6,2.2,dull));
float glow=exp(-r*4.);
vec3 c=mix(zenith,haze,air);
c+=(1.-wet)*power*mix(vec3(1.,.31,.085),lightCol*.55,dull)*(.56*glow+.0035/(r*r+.001));
if(y>.004){
 // Clouds from a photograph of a real sky (Poly Haven, CC0), lit by the hour.
 vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5+clock*.00035,.004+.992*asin(min(1.,y))/1.5707963);
 vec3 ph=textureGrad(akash,uv,vec2(.00025,0.),vec2(0.,.0008)).rgb;float top=max(ph.r,max(ph.g,ph.b)),white=min(1.,ph.r/max(.02,ph.b));
 float a=smoothstep(.50,.90,white)*mix(.95,.55,dull)*smoothstep(.0,.10,y),trans=1.-a;
 vec3 cloudLight=a*mix(zenith*.7+haze*.12,haze*.92+lightCol*power*(.42+.72*glow),smoothstep(.22,.95,top));
 c=c*trans+cloudLight+power*mix(vec3(.82,.16,.039),lightCol*.42,dull)*exp(-r*3.3)*exp(-y*2.5);
 // By day the photograph itself: its own blue, its own white.
 vec3 real=pow(ph,vec3(2.2));real=mix(real,vec3(dot(real,vec3(.25,.45,.30))),.22);real=real*(2.1+.9*real)+vec3(.020,.045,.075);c=mix(c,mix(real,haze*1.02,exp(-y*9.)*.75),smoothstep(.35,.62,sunDir.y)*smoothstep(.25,.34,power*.5)*(1.-dull)*(1.-wet));
 // Rain: low cloud from edge to edge, darker where it hangs thick, torn by the wind.
 if(wet>0.){vec2 q=d.xz/(y+.16)*1.1+clock*.012;float thick=fb(q+1.4*fb(q*.6+7.));vec3 lid=mix(haze*1.05,zenith*.80,smoothstep(.28,.72,thick));c=mix(c,mix(lid,haze,exp(-y*7.)),wet);}
 c+=(1.-wet)*power*lightCol*(.0025/(r*r+.0008))*(.23+.77*trans);
 c+=(1.-wet)*lightCol*power*(1.-smoothstep(.015,.017,r))*(5.+20.*trans);
}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }),
);
sky.frustumCulled = false;
// Far away the land always ends in trees (bon.webp, scan/bon.py): the line of the
// next village, blue in the haze (not from high up: there the land is seen to end before it). It stands behind everything that is built.
const bon=new T.TextureLoader().load('./bon.webp');bon.colorSpace=T.SRGBColorSpace;bon.wrapS=T.RepeatWrapping;bon.anisotropy=4
const dik=new T.Mesh(new T.CylinderGeometry(2600,2600,1,72,1,true).translate(0,.5,0),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,uniforms:{...uniforms,bon:{value:bon}},
 vertexShader:`varying vec2 at;varying float up;void main(){at=vec2(uv.x*7.,uv.y);float a=uv.x*6.2831853;up=smoothstep(9.,5.5,cameraPosition.y);
  vec3 p=vec3(position.x+cameraPosition.x,cameraPosition.y-22.+position.y*(150.+34.*sin(a*3.+1.)+22.*sin(a*8.)),position.z+cameraPosition.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform sampler2D bon;uniform vec3 haze,lightCol,sunDir;uniform float power,dull,wet;varying vec2 at;varying float up;
 void main(){vec4 t=texture2D(bon,at);float a=smoothstep(.25,.6,t.a)*up;if(a<.02)discard;
  vec3 c=t.rgb*(power*.75+lightCol*(1.-wet)*.55*smoothstep(-.05,.4,sunDir.y)*min(1.,power*1.4));c=mix(c,haze,clamp(.10+.95*dull+.25*wet,0.,.97)+.05*(1.-at.y)*(1.-dull));
  gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}))
dik.name='atmosphere';dik.frustumCulled=false;dik.renderOrder=-9;scene.add(dik)
sky.renderOrder = -10;
scene.add(sky);
// Retain only tiles touching water. The overlapping land hides the clip margin.
const SPAN=2*LIMIT+200,CELLS=SPAN/8,lakeMesh=new T.PlaneGeometry(SPAN,SPAN,CELLS,CELLS), wet=[], regions=[]
for(let j=0;j<CELLS;j++)for(let i=0;i<CELLS;i++){
 const x=4-SPAN/2+i*8,z=4-SPAN/2+j*8
 if(bank(x,z)>13)continue
 const a=(CELLS*j+i)*6
 wet.push(...lakeMesh.index.array.subarray(a,a+6))
 regions.push(new T.Sphere(new V(x,0,z),5.7))
}
{// Keep only the corners in use.
 const old=lakeMesh.attributes,map=new Map(),from=[]
 const idx=wet.map(i=>{if(!map.has(i)){map.set(i,from.length);from.push(i)}return map.get(i)})
 for(const k of Object.keys(old)){const a=old[k],n=a.itemSize,out=new Float32Array(from.length*n);from.forEach((i,j)=>{for(let c=0;c<n;c++)out[j*n+c]=a.array[i*n+c]});lakeMesh.setAttribute(k,new T.BufferAttribute(out,n))}
 lakeMesh.setIndex(idx)}
const visibleWater=new T.Frustum(),waterMatrix=new T.Matrix4()
let water = new Reflector(lakeMesh, {
  textureWidth: 640,
  textureHeight: 400,
  multisample: 0,
});
water.rotation.x = -Math.PI / 2;
// Drawn into an ordinary target every shader of the game would be made a second
// time, without the film's curve: a hundred of them, just when he comes to the pond.
// So the mirror is developed like the picture itself, and the water undoes that.
{const t=water.getRenderTarget();t.isXRRenderTarget=true;t.texture.colorSpace=T.SRGBColorSpace}
const exposure={value:1};
const wakes = Array.from({ length: 3 }, () => new T.Vector3());
const mist = { value: 0 };
Object.assign(water.material.uniforms, uniforms, {
  exposure,
  mist,
  mudBed: { value: mud.map },
  wakes: { value: wakes },
  waveMap: { value: waves() },
  rings,
  wader,
});
// Only where he stands in the water does it let his legs show through.
water.material.transparent = true;
water.material.depthWrite = true;
let grade=2,reflectionInterval=0,lastReflection=-2,shadowTurn=false
// On phones the shadows and the mirror of the water take turns, so that no
// frame has to draw the village three times.
let round=0
export function takeTurns(renderer,q,load=0){
  const map=renderer.shadowMap
  map.autoUpdate=q>1
  if(load){map.autoUpdate=false;round=(round+1)%(load>1?6:3);shadowTurn=!round||!sun.shadow.map}
  else shadowTurn=q<2&&(!shadowTurn||!sun.shadow.map)
  if(shadowTurn)map.needsUpdate=true
}
const reflect = water.onBeforeRender;
const underRoof = (p) => p.y < 7.6 && p.y > 2 && homes.some((h) => {
  const x = p.x - h.x, z = p.z - h.z;
  return Math.abs(x * Math.cos(h.a) - z * Math.sin(h.a)) < 3.4 && Math.abs(z * Math.cos(h.a) + x * Math.sin(h.a) + 2.7) < 2.7;
});
const ridingView=new URLSearchParams(location.search).has("transport")

water.onBeforeRender = function (...args) {
  const p = args[2].position;exposure.value=args[0].toneMappingExposure;
  if(!water.visible)return;
  if (
    p.y < 180 &&
    !underRoof(p) &&
    !(p.x < -21 && p.x > -27 && p.z < 92 && p.z > 86 && p.y < 5)
  )
    if(!(shadowTurn&&time.value-lastReflection<.3)&&time.value-lastReflection>=Math.max(reflectionInterval,ridingView?bank(p.x,p.z)>60?8:bank(p.x,p.z)>18?.5:0:0)){const see=()=>reflect.apply(this,args);if(grade<2)withoutSpecks(scene,see);else see();lastReflection=time.value}
};
water.material.vertexShader = `uniform mat4 textureMatrix; varying vec4 proj; varying vec3 wp;
void main(){wp=(modelMatrix*vec4(position,1.)).xyz;proj=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
water.material.fragmentShader =
  noise +
  `
uniform float exposure;${undevelop}
uniform sampler2D mudBed,waveMap;uniform vec4 rings[12],wader;uniform vec3 wakes[3];uniform sampler2D tDiffuse;varying vec4 proj;uniform float mist;
${mistCode}
void main(){
vec3 d=normalize(cameraPosition-wp);
float dist=length(wp-cameraPosition);
float detail=1.-smoothstep(35.,140.,dist);
vec2 flow=wp.xz+vec2(.08,-.32)*clock;
vec2 p=flow*vec2(1.65,3.7);
vec2 slope=(texture2D(waveMap,p*.055).xy-.5)*.72;
slope+=detail*.19*vec2(sin(flow.x*8.+flow.y*21.+clock),sin(flow.y*25.+flow.x*11.+clock*1.68));
slope+=.19*vec2(cos(flow.x*2.3+flow.y*4.),sin(flow.y*6.2-flow.x*3.2));
float wake=0.;
for(int i=0;i<3;i++){
 vec2 v=wp.xz-wakes[i].xy;
 vec2 a=vec2(sin(wakes[i].z),cos(wakes[i].z));
 float along=-dot(v,a);
 float across=abs(dot(v,vec2(a.y,-a.x)));
 float delta=across-.24*along-.77;
 wake+=exp(-delta*delta*2.)*smoothstep(0.,3.,along)*(1.-smoothstep(3.,15.,along))*sin(delta*14.-clock*3.);
}
float swell=sin(4.8*flow.y+1.6*flow.x+2.7*fb(flow*.67)+clock*.4);
slope=slope*.78+vec2(.16,.33)*swell+vec2(.04,.12)*sin(11.*flow.y+3.*sin(flow.x*.84)+clock*2.6);
slope+=wake*.22;
// Waves that travel: two trains crossing, steeper close by, and rings around
// whatever moves in the water.
float close=1.-smoothstep(5.,42.,dist);
vec2 roll=(texture2D(waveMap,wp.xz*.085+vec2(-.018,.034)*clock).xy-.5)*.9
 +(texture2D(waveMap,mat2(.8,.6,-.6,.8)*wp.xz*.27+vec2(.043,.058)*clock).xy-.5)*.75*close;
float lift=0.;
for(int i=0;i<12;i++){
 float age=clock-rings[i].z;
 if(age>3.4||age<0.)continue;
 vec2 v=wp.xz-rings[i].xy;float r=length(v),front=.14+age*.85;
 if(r>front+.7)continue;
 float k=rings[i].w*exp(-age*1.05)*smoothstep(0.,.1,age),q=(r-front)*4.2;
 float crest=exp(-q*q*.4);
 roll+=v/max(r,.05)*k*2.1*cos((r-front)*14.)*crest;
 lift+=k*crest*max(0.,sin((r-front)*14.));
}

float bend=266.+41.*sin((wp.z-244.)*.008)+22.*sin(wp.z*.016)+.19*max(0.,wp.z-180.);
float pond=0.;float margin=18.+3.*cos(.026*wp.z)+1.5*sin(wp.z*.064)-abs(wp.x-bend);
${ponds.map(([x,z,w,h])=>`{vec2 uv=(wp.xz-vec2(${x.toFixed(1)},${z.toFixed(1)}))/vec2(${w.toFixed(1)},${h.toFixed(1)});if(dot(uv,uv)<2.6){pond=1.;float a=atan(uv.y,uv.x);margin=max(margin,(1.+.067*sin(3.*a)+.042*sin(7.*a+(${x.toFixed(1)}))-length(uv))*${Math.min(w,h).toFixed(1)});}}`).join(' ')}
float calm=mix(1.,.42,pond);
vec3 normal=normalize(vec3((slope.x*.037+roll.x*.085)*calm,1.,(slope.y*.068+roll.y*.085)*calm));
float incidence=clamp(dot(d,normal),0.,1.);
float fres=.021+.979*pow(1.-incidence,5.);
vec2 coords=proj.xy/proj.w+slope*vec2(.003,.005)+roll*vec2(.010,.024)*(.4+.6*close);
vec3 ref=undevelop(texture2D(tDiffuse,clamp(coords,.001,.999)).rgb);
float depth=max(.005,.46*margin-.07*sin(wp.x*1.25-wp.z*.96));
vec3 ray=refract(-d,normal,.7504);
float path=min(6.,depth/max(.16,-ray.y));
vec3 bottom=texture2D(mudBed,(wp.xz+ray.xz*path)*.4).rgb*vec3(1.25,1.05,.85);
vec3 turbidity=exp(-vec3(2.1,1.75,2.6)*path);
vec3 body=mix(mix(vec3(.105,.088,.050),vec3(.040,.060,.012),pond),bottom,turbidity)*(power+.25);
vec3 c=mix(body,ref*vec3(.94,.96,.88),.05+.74*fres)+power*(.065*abs(wake)+.045*lift);
c=mix(c,vec3(.042,.104,.104)*power*(.87+.23*fb(wp.xz*.012)),smoothstep(120.,179.,cameraPosition.y));
float spec=max(dot(reflect(-d,normal),sunDir),0.);
c=mix(c,vec3(.072,.119,.032)*power,.43*(1.-smoothstep(.09,.58,depth))*smoothstep(.33,.71,fb(wp.xz*2.4)));
c+=lightCol*power*(pow(spec,2300.)*6.+pow(spec,120.)*.15);
c=mix(c,haze,1.-exp(-pow(min(dist,5000.)*min(.0026,.35/max(cameraPosition.y,1.)),2.)));
// The body stands behind the surface as seen from here, so look along the ray.
vec2 there=wp.xz-d.xz/max(.12,d.y)*min(depth,.55);
float body2=wader.w*(1.-smoothstep(.2,mix(1.,.72,step(wader.z,-.9)),min(length(wp.xz-wader.xy),length(there-wader.xy))));
float alpha=1.-body2*.66*(1.-smoothstep(.35,.9,fres));
if(!(alpha>=.3))alpha=1.;
if(!(c.r+c.g+c.b>=0.&&c.r+c.g+c.b<1e4))c=vec3(.06,.14,.15)*power;
gl_FragColor=vec4(c,alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
// As the fog of everything else, after the tones are set.
gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(haze,1.)).rgb,mistOver(cameraPosition.y,wp.y,dist,mist));
}`;
// Under it a plain sheet of water with a stock material. It is not to be seen
// while the surface above is drawn; should a phone ever fail at that, there is
// water in the pond all the same, and he swims in it and not over its bed.
const sheet = new T.Mesh(lakeMesh, new T.MeshBasicMaterial({ color: 0x2f6a70, transparent: true, opacity: .5, depthWrite: false }));
sheet.rotation.x = -Math.PI / 2;
sheet.position.y = -.035;
sheet.renderOrder = -1;
sheet.name = "surface";
sheet.userData.preserve = true;
water.name = "surface";
sky.name = "atmosphere";
scene.add(sheet);scene.add(water);
export const climates = {
  Sunset: [0.105, 0xffb978, 5.2, 0xe3ae83, 0x7484ad, 0.0040, 0.74, 0.2],
  Daylight: [0.78, 0xfff1d8, 4.7, 0xccd9de, 0x3d74b8, 0.0021, 0.36, 0.03],
  Sunrise: [0.11, 0xffd9a2, 2.6, 0xe2d3b2, 0xb3b6b0, 0.012, 0.43, 0.8],
  Fog: [0.28, 0xfff0dc, 1.2, 0xc4cdd3, 0xa3b1bc, 0.019, 0.5, 0.9],
  Rain: [0.4, 0xcfdfff, 0.55, 0x7f8c97, 0x48566b, 0.014, 0.29, 0.15],
  Night: [0.26, 0x9fc0ff, 0.34, 0x2b4270, 0x0a1430, 0.0085, 0.045, 0.35],
};
climates.Cloudy=[.43,0xe1e6e6,1.56,0xb4c0c4,0x8b98a4,.0105,.36,.25]
climates.Cycle=[...climates.Daylight]
export let weather = new URLSearchParams(location.search).has("play") && !location.search.includes('capture') ? "Cycle":"Daylight";
const stops=[[0,'Daylight'],[.24,'Daylight'],[.36,'Sunset'],[.48,'Night'],[.69,'Night'],[.8,'Sunrise'],[1,'Daylight']]
const nextTint=new T.Color()
// The hour of the village day: 0 noon, .5 to .7 night. It can be set by hand.
// It runs with the clock of the school (player/school/plan.js): a long day, so
// that there is time to walk there, to learn, to play and to get home again,
// and a short night. The game begins at first light.
let shift=new URLSearchParams(location.search).has('play')?FIRST:0
export const hour=()=>hourOf(time.value+shift)
export const second=()=>((time.value+shift)%DAY+DAY)%DAY
export const setSecond=d=>{shift=d-time.value}
export function setHour(t){shift=secondOf(t)-time.value;dawn.from=-1e9;if(weather!=='Cycle')climate('Cycle')}
export const isNight=()=>weather==='Night'||weather==='Cycle'&&climates.Cycle[6]<.18
// The opening flies through a sunrise. Released, it turns into the hour of the
// cycle over a minute and a half, slowly enough for the shadows.
export const dawn={hold:false,from:-1e9,release(){dawn.hold=false;dawn.from=time.value}}
const early=new T.Vector3(.48,climates.Sunrise[0],-.92).normalize()
function cycle(){
 const t=hour(), i=stops.findIndex(([f])=>f>t)
 const [a,from]=stops[i-1],[b,to]=stops[i],f=T.MathUtils.smoothstep(t,a,b)
 const A=climates[from],B=climates[to],v=climates.Cycle
 for(let j of [0,2,5,6,7])v[j]=T.MathUtils.lerp(A[j],B[j],f)
 for(let [col,j] of [[sun.color,1],[uniforms.haze.value,3],[uniforms.zenith.value,4]])col.set(A[j]).lerp(nextTint.set(B[j]),f)
 uniforms.sunDir.value.set(.84*Math.cos(t*Math.PI*2),v[0],-.53*Math.sin(t*Math.PI*2)+.18).normalize()
 const k=dawn.hold?1:1-T.MathUtils.smoothstep(time.value,dawn.from,dawn.from+90)
 if(k>0){
  const D=climates.Sunrise
  for(const j of [0,2,5,6,7])v[j]=T.MathUtils.lerp(v[j],D[j],k)
  for(const [col,j] of [[sun.color,1],[uniforms.haze.value,3],[uniforms.zenith.value,4]])col.lerp(nextTint.set(D[j]),k)
  uniforms.sunDir.value.lerp(early,k).normalize()
 }
 const g=shower.gloom;uniforms.wet.value=g
 if(g>0){
  // As bright as the hour lets it be: a grey noon, and at night black.
  const R=climates.Rain,bright=Math.max(.16,Math.min(1,v[6]/.36)),dark=shower.storm?1.02:1.3
  // No sun, but light from the whole of the sky.
  v[2]*=1-.86*g;v[6]*=1+((shower.storm?1.4:1.65)-1)*g;v[5]=T.MathUtils.lerp(v[5],Math.max(v[5],.0068+.0042*shower.k),g)
  sun.color.lerp(nextTint.set(R[1]),g)
  uniforms.haze.value.lerp(nextTint.set(R[3]).multiplyScalar(bright*dark*1.12),g);uniforms.zenith.value.lerp(nextTint.set(R[4]).multiplyScalar(bright*dark),g)
 }
 uniforms.lightCol.value.copy(sun.color)
 scene.fog.color.copy(uniforms.haze.value)
 uniforms.power.value=fill.intensity=v[6]*2
 scene.environmentIntensity=v[6]
 lamps(v[6]<.18);nightfall(v[6]<.18)
}
export function climate(name) {
  weather = name;
  lamps(name === "Night");nightfall(name === "Night");
  let [h, c, l, f, z, d, b] = climates[name];
  sun.color.set(c);
  sun.intensity = l;
  fill.color.set(0xc1d8ff);
  fill.groundColor.set(0xbda98a);
  fill.intensity = b * 2;
  scene.environmentIntensity = b;
  uniforms.sunDir.value
    .set(
      name === "Daylight" ? 0.88 : 0.48,
      h,
      name === "Daylight" ? 0.18 : -0.92,
    )
    .normalize();
  uniforms.wet.value = name === "Rain" ? 1 : 0;
  uniforms.haze.value.set(f);
  uniforms.zenith.value.set(z);
  uniforms.lightCol.value.set(c);
  uniforms.power.value = b * 2;
  scene.fog = new T.FogExp2(name === "Sunset" ? 0xcfaa8c : f, d);
}
climate(weather);
// A shower in the middle of an ordinary day: it draws over, the wind gets up, it
// rains for some minutes, and it clears again, by day and by night. `gloom` is how
// far the sky is closed, `k` how hard it rains. In a storm it thunders and nobody
// stays out in the fields. Pictures and checks have their weather as they ask for it.
export const shower={gloom:0,k:0,storm:false,t:-1,long:0,wait:260+Math.random()*420,held:/capture/.test(location.search),
 begin(long=150+Math.random()*130,storm=Math.random()<.3){shower.t=0;shower.long=long;shower.storm=storm},
 end(){if(shower.t>=0)shower.t=Math.max(shower.t,GATHER+shower.long)}}
const GATHER=42,CLEAR=55
export const raining=()=>weather==='Rain'||weather==='Cycle'&&shower.k>.18
export const gloomy=()=>weather==='Rain'?1:weather==='Cycle'?shower.gloom:0
export const stormy=()=>weather==='Cycle'&&shower.storm&&shower.k>.18
export function skies(dt){
 const o=shower;if(weather!=='Cycle'||!(dt>0))return
 if(o.t<0){if(o.held||dawn.hold)return;if((o.wait-=dt)<0)o.begin();return}
 o.t+=dt;const a=T.MathUtils.smoothstep(o.t,0,GATHER),out=o.t-GATHER-o.long,b=1-T.MathUtils.smoothstep(out,0,CLEAR)
 o.gloom=a*b;o.k=T.MathUtils.smoothstep(o.t,GATHER-9,GATHER+14)*(1-T.MathUtils.smoothstep(out,-16,10))*(o.storm?1:.62+.18*Math.sin(o.t*.05))
 if(out>CLEAR){o.t=-1;o.gloom=o.k=0;o.storm=false;o.wait=900+Math.random()*1100}
}
const toSun = new V(), across = new V(), along = new V(), nudge = new V();
export function sunlight(cam, q) {
  if(weather==="Cycle")cycle()
  water.material.uniforms.mudBed.value = mud.map;
  cam.layers.enable(1);
  {const to=weather==="Rain"?1:weather==="Cycle"?Math.min(1,shower.k*1.3):0;rain.value+=(to-rain.value)*(to>rain.value?.006:.0012);if(rain.value<.002&&!to)rain.value=0}
  let v = cam.position,
    high = v.y > 180;
  flotilla.forEach(({ group }, i) =>
    Number.isFinite(group.position.x + group.position.z + group.rotation.y) && wakes[i].set(group.position.x, group.position.z, group.rotation.y),
  );
  cam.updateMatrixWorld()
  visibleWater.setFromProjectionMatrix(waterMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  grade=q
  reflectionInterval=[.14,.1,0,0,0][q]
  const reach=Math.max([176,270,355,440,520][q],v.y*4)
  const shore=v.y<40?bank(v.x,v.z):99
  water.visible=shore<9||regions.some(t=>v.distanceToSquared(t.center)<reach*reach&&visibleWater.intersectsSphere(t))
  sheet.visible=water.visible&&shore<30;if(sheet.visible)sheet.material.color.setRGB(.045,.13,.14).multiplyScalar(Math.min(1.6,uniforms.power.value))
  let rt = water.getRenderTarget(),
    w = [128, 256, 480, 1024, 1536][q];
  if (rt.width !== w) rt.setSize(w, Math.floor(w * 0.625));
  sun.intensity =
    climates[weather][2] * (1 + 0.035 * Math.sin(time.value * 0.13));
  const lying = climates[weather][7] * (1 - T.MathUtils.smoothstep(v.y, 30, 150));
  mist.value = Math.round(lying * 64) / 64;
  uniforms.dull.value = Math.min(1, climates[weather][7] * 1.25);
  scene.fog.density = pack(Math.min(climates[weather][5], 0.36 / Math.max(1, v.y)), lying);
  sun.target.position
    .copy(v)
    .addScaledVector(cam.getWorldDirection(new V()), 28);
  sun.target.position.y = 0;
  sun.position
    .copy(sun.target.position)
    .addScaledVector(uniforms.sunDir.value, 148);
  sunAt.value.copy(uniforms.sunDir.value);
  sun.position.y += 23 + Math.min(110, v.y * 0.4);
  // The picture of the shadows moves on by whole points only: their edges do not
  // crawl while he walks.
  {
    const step = 98 / [512, 1024, 1536, 3072, 4096][q];
    toSun.copy(sun.position).sub(sun.target.position).normalize();
    across.set(0, 1, 0).cross(toSun).normalize(); along.copy(toSun).cross(across);
    const u = sun.target.position.dot(across), w = sun.target.position.dot(along);
    nudge.copy(across).multiplyScalar(Math.round(u / step) * step - u).addScaledVector(along, Math.round(w / step) * step - w);
    sun.target.position.add(nudge); sun.position.add(nudge);
  }
  sun.castShadow = !high && q > 0;
  let size = [512, 1024, 1536, 3072, 4096][q];
  // As far off the wall as one point of that picture is wide. Any nearer, and low sun
  // draws the points themselves on walls and roofs, like the scales of a fish.
  sun.shadow.normalBias = 98 / size;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
}
