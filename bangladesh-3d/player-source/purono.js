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
 float run=texture2D(khosha,vec2(at.x*.43,at.y*.021)).g,streak=smoothstep(.27,.12,run)*smoothstep(.6,2.7,up);
 c*=1.-.42*streak;
 float damp=1.-smoothstep(.12,.42+1.5*far.r+.5*k.g,up);c=mix(c,c*vec3(.50,.53,.38),damp*.9);
 c=mix(c,vec3(.10,.115,.05)*(.6+1.4*lum),(1.-smoothstep(.0,.34+.6*k.r,up))*.55);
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
