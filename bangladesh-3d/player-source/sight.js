// Leaves never hang between the camera and him.
//
// The trees of the whole country stand on taller stems, so that their crowns
// begin above the eyes and one looks through beneath them. Where a branch still
// comes before the lens, the piece of it that would hide him is not drawn.
import { Vector4 } from 'three'
export const CLEAR = 4.5 // metres from the ground to the lowest boughs
// The models have theirs at some two metres of their nine and a half. Bushes,
// planted at less than half the size, stay as they are.
const LOW = 2, soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const lift = (scale) => Math.max(0, CLEAR - LOW * scale) * soft(.42, .5, scale)
export const liftCode = `{float S=length(instanceMatrix[1].xyz),L=max(0.,${CLEAR.toFixed(2)}-${LOW.toFixed(2)}*S)*smoothstep(.42,.5,S);transformed.y+=L/S*clamp(position.y/1.5,0.,1.);}\n`
// x: how far before the camera he is, 0 when one looks through his own eyes; y: how wide the view to him is kept.
export const sight = { value: new Vector4(0, 1.5, 0, 0) }
const code = `#include <clipping_planes_fragment>
{float far=vViewPosition.z,off=length(vViewPosition.xy),grainy=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
 float gone=1.-smoothstep(.7,1.5,far);
 if(sight.x>0.)gone=max(gone,max(1.-smoothstep(1.4,2.4,far),(1.-smoothstep(sight.x-.7,sight.x+.1,far))*(1.-smoothstep(sight.y*.75,sight.y*1.35,off))));
 if(gone>grainy)discard;}`
export function clearView(s) {
  s.uniforms.sight = sight
  s.fragmentShader = 'uniform vec4 sight;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', code)
}
