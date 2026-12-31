// Morning mist (কুয়াশা): it lies on the land and the water and thins out upwards,
// so that crowns and roofs stand out above it. Every stock material has it, as it
// is written into the fog of three.js itself. The one number of that fog carries
// both: the haze as before (below 1), and in whole steps how thick the mist is.
import * as T from 'three'
export const STEPS=64
export const pack=(haze,mist)=>haze+Math.round(Math.max(0,Math.min(1,mist))*STEPS)
const LOW='1.6',DEEP='1.7',THICK='.08'
// Mean density between the eye and the point, as far as height goes.
export const mistCode=`
float mistOver(float eye,float at,float far,float much){
 float a=max(0.,eye-${LOW})/${DEEP},b=max(0.,at-${LOW})/${DEEP},d=b-a;
 float mean=abs(d)<.002?exp(-a):(exp(-a)-exp(-b))/d;
 return 1.-exp(-far*mean*much*${THICK});
}`
const C=T.ShaderChunk
if(!C.fog_pars_vertex.includes('vMistAt')){
 C.fog_pars_vertex=C.fog_pars_vertex.replace('varying float vFogDepth;','varying float vFogDepth;\nvarying float vMistAt;')
 C.fog_vertex=C.fog_vertex.replace('vFogDepth = - mvPosition.z;','vFogDepth = - mvPosition.z;\nvMistAt = dot( viewMatrix[ 1 ].xyz, mvPosition.xyz - viewMatrix[ 3 ].xyz );')
 C.fog_pars_fragment=C.fog_pars_fragment.replace('varying float vFogDepth;','varying float vFogDepth;\nvarying float vMistAt;')+mistCode
 C.fog_fragment=`#ifdef USE_FOG
 #ifdef FOG_EXP2
  float mistStep = floor( fogDensity ), hazeOnly = fogDensity - mistStep;
  float fogFactor = 1.0 - exp( - hazeOnly * hazeOnly * vFogDepth * vFogDepth );
  if ( mistStep > 0. ) fogFactor = 1. - ( 1. - fogFactor ) * ( 1. - mistOver( cameraPosition.y, vMistAt, vFogDepth, mistStep / ${STEPS}. ) );
 #else
  float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
 #endif
 gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`
}
