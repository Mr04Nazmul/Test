// How the whole game looks: exposed and coloured like a photograph of a
// village on a hazy day, not like paint out of the tube. And brick, plaster and
// planks keep their real size on every wall, however long or thin it is.
import * as T from 'three'
const C=T.ShaderChunk
C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping( vec3 color ) {
 vec3 c=color*toneMappingExposure*.92;
 // Leaves and grass are far less green than one remembers them.
 float green=max(0.,c.g-max(c.r,c.b));c+=green*vec3(.17,-.24,.05);
 float strong=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)),grey=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(grey),c,1.-.20*smoothstep(.02,.45,strong));
 // The curve of film: soft in the lights, open in the shadows.
 c=c*vec3(1.025,1.01,.94);c=(c*(2.35*c+.05))/(c*(2.25*c+.62)+.135);
 c=pow(max(c,0.),vec3(1.13))*1.07; // deep shade, bright lights
 return clamp(c+vec3(.0028,.0026,.0022),0.,1.);
}`)
if(!C.tonemapping_pars_fragment.includes('open in the shadows'))console.error('film: tone curve not set')
C.uv_pars_vertex+='\n#if defined(METRES) && defined(USE_INSTANCING)\nattribute float cube;\n#endif\n'
C.uv_vertex=`#if defined(METRES) && defined(USE_INSTANCING)
vec2 uvM=uv;
if(cube>.5){
 vec3 S=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),P=position*S,N=abs(normal);
 vec3 O=instanceMatrix[3].xyz*.37;
 uvM=N.x>.5?vec2(P.z+O.z,P.y+O.y):N.y>.5?(S.x>S.z?vec2(P.x+O.x,P.z+O.z):vec2(P.z+O.z,P.x+O.x)):vec2(P.x+O.x,P.y+O.y);
 if(N.y<.5&&S.y>2.5*max(S.x,S.z)&&METRES<0.)uvM=uvM.yx;
 uvM/=abs(METRES);
}
#define uv uvM
#endif
`+C.uv_vertex+`
#if defined(METRES) && defined(USE_INSTANCING)
#undef uv
#endif
`
// Boxes that are measured. The negative ones have a grain, which runs lengthwise.
export const measured=g=>{g.setAttribute('cube',new T.BufferAttribute(new Uint8Array(g.attributes.position.count).fill(1),1));return g}
export const SIZE={brick:'1.25',deyal:'2.6',earth:'2.4',plank:'-1.6',moss:'2.4',sheet:'2.'}
// From the finished picture back to the light (the curve above, solved for c).
export const undevelop=`vec3 undevelop(vec3 s){
 vec3 y=mix(s/12.92,pow((s+.055)/1.055,vec3(2.4)),step(.04045,s));
 y=min(pow(max((y-vec3(.0028,.0026,.0022))/1.07,0.),vec3(1./1.13)),vec3(.985));
 vec3 a=2.35-2.25*y,b=.05-.62*y;
 return min((sqrt(b*b+.54*a*y)-b)/(2.*a),vec3(6.))/(vec3(1.025,1.01,.94)*.92*exposure);
}`
