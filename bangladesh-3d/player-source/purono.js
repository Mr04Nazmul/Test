// Walls that have stood through many monsoons: paint that has faded and come off,
// brick behind it, streaks from the eaves, green at the foot; and rust on tin.
// What comes off and where is taken from a scan of such a wall (Poly Haven, CC0).
import * as T from 'three'
let scan=null
export const khosha=()=>{if(!scan){scan=new T.TextureLoader().load('./khosha.jpg');scan.wrapS=scan.wrapT=T.RepeatWrapping;scan.colorSpace=T.SRGBColorSpace;scan.anisotropy=4}return scan}
const PLASTER=`
 {vec2 at=N3.x>N3.z?stand.zy:stand.xy;if(N3.y>.7)at=stand.xz;at+=vec2(age*7.3,age*3.1);
 vec3 k=texture2D(khosha,at/2.7).rgb,far=texture2D(khosha,at*.083+.2).rgb;
 float up=stand.y,lum=dot(k,vec3(.33)),red=smoothstep(.035,.10,k.r-k.b*1.12);
 float open=smoothstep(.30,.12,far.g+.10*min(up,3.)-.13*age)*red;               // plaster gone, brick shows
 float bald=smoothstep(.13,.30,abs(lum-.27)+.12*(1.-far.r)+.10*age-.03*min(up,2.)); // paint gone, plaster shows
 vec3 bare=diffuseColor.rgb*vec3(.86,.84,.80),coat=diffuseColor.rgb*paintC*(.80+.75*lum);
 vec3 c=mix(coat,bare*(.65+1.2*lum),bald*.75);c=mix(c,k*vec3(1.35,1.15,1.05),open);
 float run=texture2D(khosha,vec2(at.x*.93,at.y*.035)).g,streak=smoothstep(.24,.10,run)*smoothstep(.9,2.8,up)*(.35+.65*far.b/.3*.5);
 c*=1.-.30*clamp(streak,0.,1.);
 float damp=1.-smoothstep(.12,.42+1.5*far.r+.5*k.g,up);c=mix(c,c*vec3(.50,.53,.38),damp*.9);
 c=mix(c,vec3(.10,.115,.05)*(.6+1.4*lum),(1.-smoothstep(.0,.34+.6*k.r,up))*.55);
  // A flat roof: raw cement, black where the rain has stood.
 if(N3.y>.8&&stand.y>2.95){vec3 r1=texture2D(khosha,stand.xz*.17+age).rgb,r2=texture2D(khosha,stand.xz*.63).rgb;
  c=vec3(.225,.21,.18)*(.45+1.1*r1.g+.9*r2.r);c=mix(c,vec3(.055,.058,.045),.75*smoothstep(.22,.40,r1.r+.35*r2.g-.05));}
 diffuseColor.rgb=c;}`
const BRICK=`
 {vec2 at=N3.x>N3.z?stand.zy:stand.xy;vec3 far=texture2D(khosha,at*.11+age).rgb;float damp=1.-smoothstep(.1,.5+1.6*far.r,stand.y);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.58,.42),damp)*(.70+1.1*far.g);}`
const TIN=`
 {vec2 at=N3.x>N3.z?stand.zy:stand.xy;if(N3.y>.45)at=stand.xz;at+=age*9.;
 float a=texture2D(khosha,vec2(at.x*.47,at.y*.06)).g,b=texture2D(khosha,at*.21+.4).r,c=texture2D(khosha,at*.9).g;
 float rust=smoothstep(.30,.10,a*.6+b*.5-.16*age+.10*c),g=dot(diffuseColor.rgb,vec3(.33));
 diffuseColor.rgb=mix(diffuseColor.rgb*(.78+.6*b),vec3(.34,.165,.085)*(.35+1.5*g)*(.6+1.6*c),rust*.85);}`
const CODE={plaster:PLASTER,limewash:PLASTER,brick:BRICK,tin:TIN,clay:BRICK}
/** Make a material of the houses old. Every house has its own age and paint. */
export function purono(m,kind){
 const code=CODE[kind],map=khosha()
 m.onBeforeCompile=s=>{
  s.uniforms.khosha={value:map}
  const head='varying vec3 stand,N3,paintC;varying float age;\n'
  s.vertexShader=head+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 stand=position;N3=abs(normal);
 #ifdef USE_INSTANCING
 float who=fract(sin(dot(floor(instanceMatrix[3].xz*2.+.5),vec2(12.9898,78.233)))*43758.5453);
 #else
 float who=.4;
 #endif
 age=fract(who*7.31);float n=floor(who*8.);
 paintC=${kind==='limewash'?'vec3(1.);':`n<1.?vec3(1.):n<2.?vec3(.52,.86,.84):n<3.?vec3(1.05,.86,.55):n<4.?vec3(.62,.80,1.0):n<5.?vec3(1.05,.70,.64):n<6.?vec3(.74,.92,.62):n<7.?vec3(1.02,.96,.84):vec3(.86,.85,.82);`}`)
  s.fragmentShader=head+'uniform sampler2D khosha;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>'+code)
 }
 m.customProgramCacheKey=()=>'purono'+kind;return m
}

const WORLD=`#include <begin_vertex>
 #ifdef USE_INSTANCING
 stand=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 #else
 stand=(modelMatrix*vec4(position,1.)).xyz;
 #endif`
const inWorld=(m,key,code)=>{m.onBeforeCompile=s=>{s.uniforms.khosha={value:khosha()};s.vertexShader='varying vec3 stand;\n'+s.vertexShader.replace('#include <begin_vertex>',WORLD);s.fragmentShader='varying vec3 stand;uniform sampler2D khosha;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>'+code)};m.customProgramCacheKey=()=>key;m.userData.preserve=true;return m}
/** Oil paint on a dome or a band: sun-bleached above, streaked with black below. */
export const rong=()=>inWorld(new T.MeshStandardMaterial({roughness:.72,side:T.DoubleSide}),'rong',`
 {vec2 on=vec2((stand.x+stand.z)*.7,stand.y);vec3 k=texture2D(khosha,on*.31).rgb,f=texture2D(khosha,stand.xz*.09).rgb;float run=texture2D(khosha,vec2(on.x*.43,on.y*.03)).g,lum=dot(k,vec3(.33));
 vec3 c=diffuseColor.rgb*(.62+1.25*lum)+vec3(.035,.045,.040)*(f.r*2.);c=mix(c,vec3(.36,.36,.32)*(.5+1.2*lum),smoothstep(.20,.34,abs(lum-.27))*.7);
 diffuseColor.rgb=c*(1.-.5*smoothstep(.27,.13,run));}`)
/** A public building's wall: oil paint, a darker band at the foot, streaks below the
 *  eaves, mud splashed up by the rain. `dado`: colour of the band, `base`: the floor
 *  (null: each wall's own foot). */
export const rangin=(dado,base=2.32,high=.95,storey=3.6)=>{const m=new T.MeshStandardMaterial({roughness:.82,side:T.DoubleSide}),band=new T.Color(dado)
 m.onBeforeCompile=s=>{const own=base===null;s.uniforms.khosha={value:khosha()};s.uniforms.band={value:band};s.uniforms.sizes={value:new T.Vector3(base,high,storey)}
  s.vertexShader='varying vec3 stand,N3;varying float foot;\n'+s.vertexShader.replace('#include <begin_vertex>',WORLD+`
 foot=${own?'(modelMatrix*instanceMatrix*vec4(0.,-.5,0.,1.)).y':'0.'};
 #ifdef USE_INSTANCING
 N3=abs(normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal));
 #else
 N3=abs(normalize(mat3(modelMatrix)*normal));
 #endif`)
  s.fragmentShader='varying vec3 stand,N3;varying float foot;uniform sampler2D khosha;uniform vec3 band,sizes;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec2 at=N3.y>.7?stand.xz:N3.x>N3.z?stand.zy:stand.xy;vec3 k=texture2D(khosha,at/2.3).rgb,f=texture2D(khosha,at*.071+.3).rgb;float lum=dot(k,vec3(.33)),h=stand.y-sizes.x-foot,up=h;
 if(h>sizes.z)h-=sizes.z;float wall=1.-smoothstep(.6,.8,N3.y);
 vec3 c=mix(diffuseColor.rgb,band,wall*step(h,sizes.y)*step(-.05,h));c*=1.-.5*wall*(1.-smoothstep(.008,.02,abs(h-sizes.y)));
 c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.20)*.86;c*=.74+.80*lum+.55*(f.g-.25);                                                   // patchy, painted over many times
 float bald=smoothstep(.17,.27,abs(lum-.27)+.10*f.r-.05*min(up,1.6));c=mix(c,vec3(.42,.39,.33)*(.55+1.4*lum),bald*.55*wall);  // chips, plaster behind
 float run=texture2D(khosha,vec2(at.x*.83,at.y*.03)).g,fall=smoothstep(1.4,3.5,mod(up,sizes.z));c*=1.-.24*wall*smoothstep(.34,.08,run+.25*(k.g-.25))*fall;
 c=mix(c,vec3(.15,.12,.075)*(.6+1.5*lum),wall*(1.-smoothstep(.02,.20+.7*k.r,up))*.72);   // splashed mud
 diffuseColor.rgb=N3.y>.7?c*mix(vec3(1.),vec3(.62,.63,.55),.7):c;}`)}
 m.customProgramCacheKey=()=>'rangin'+(base===null);m.userData.preserve=true;return m}
/** A path of bricks laid flat in sand (soling): worn, dusty, no two alike. */
export const soling=()=>{const m=inWorld(new T.MeshStandardMaterial({roughness:.95}),'soling',`
 {vec2 q=stand.xz/vec2(.128,.255);q.y+=.5*mod(floor(q.x),2.);vec2 id=floor(q),e=abs(fract(q)-.5);float one=fract(sin(dot(id,vec2(12.99,78.23)))*43758.5);
 vec3 k=texture2D(khosha,stand.xz*.55+one).rgb,f=texture2D(khosha,stand.xz*.10).rgb;float lum=dot(k,vec3(.33)),w=fwidth(q.x);
 float gap=max(smoothstep(.40-.05*k.r,.49,e.x),smoothstep(.45-.03*k.r,.49,e.y))*(1.-smoothstep(.25,.7,w))+.35*smoothstep(.25,.7,w);
 if(abs(edgeOf)>.452+.16*(k.r-.30)+.10*(f.r-.30)+.022*sin(stand.z*3.1+stand.x*2.3))discard;  // the edge has crumbled
 vec3 c=mix(vec3(.135,.052,.034),vec3(.21,.105,.068),one)*(.40+1.9*lum),dust=vec3(.21,.165,.115)*(.55+1.3*lum);
 // Silt has washed over it from both sides, bricks are gone, moss sits in the joints.
 float lost=step(.955,fract(one*7.31+.13*floor(f.g*9.))),side=smoothstep(.37,.53,abs(edgeOf)+.30*(k.r-.28)+.36*(f.r-.32)+.05*sin(stand.x*2.1+stand.z*1.7));
 c=mix(c,vec3(.085,.105,.04)*(.6+1.6*lum),gap*.5*smoothstep(.2,.34,f.b+.1*k.g));
 c=mix(c,dust,clamp(gap*.60+.55*smoothstep(.42,.80,f.r+.45*k.r)+.9*lost+side,0.,.95));diffuseColor.rgb=c;}`),lay=m.onBeforeCompile
 m.onBeforeCompile=s=>{lay(s);s.vertexShader='varying float edgeOf;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nedgeOf=0.;\n#ifdef USE_INSTANCING\nedgeOf=position.x;\n#endif');s.fragmentShader='varying float edgeOf;\n'+s.fragmentShader};return m}
