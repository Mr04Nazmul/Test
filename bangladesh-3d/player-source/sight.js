// Leaves never hang between the camera and him.
//
// The trees of the whole country stand on taller stems, so that their crowns
// begin above the eyes and one looks through beneath them. Where a branch still
// comes before the lens, the piece of it that would hide him is not drawn.
import { Vector4, Vector3, Quaternion, Matrix4, Frustum, PerspectiveCamera } from 'three'
export const CLEAR = 7.2 // metres from the ground to the lowest boughs
// The models have theirs at some two metres of their nine and a half. Bushes,
// planted at less than half the size, stay as they are.
const LOW = 2, soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const lift = (scale) => Math.max(0, CLEAR - LOW * scale) * soft(.42, .5, scale)
export const liftCode = `{float S=length(instanceMatrix[1].xyz),L=max(0.,${CLEAR.toFixed(2)}-${LOW.toFixed(2)}*S)*smoothstep(.42,.5,S);transformed.y+=L/S*clamp(position.y/1.5,0.,1.);}\n`
// x: how far before the camera he is, 0 when one looks through his own eyes; y: how wide the view to him is kept.
export const sight = { value: new Vector4(0, 1.5, 0, 0) }
// `how`: 'leaf' - leaf by leaf, each there or not, never dots one looks through;
// 'low' - grass and herbs, which never hide him: only what touches the lens;
// 'grain' - trunks and the like, in fine dots.
const grain = 'float grainy=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));'
const code = {
  low: `{if(vViewPosition.z<.34)discard;}`,
  leaf: `{float far=vViewPosition.z,off=length(vViewPosition.xy);
 float gone=1.-smoothstep(.45,.9,far);
 if(sight.x>0.)gone=max(gone,max(1.-smoothstep(.8,1.5,far),(1.-smoothstep(sight.x-.9,sight.x-.2,far))*(1.-smoothstep(sight.y*.4,sight.y*.75,off))));
 if(gone>oneLeaf*.98+.01)discard;}`,
  grain: `{float far=vViewPosition.z,off=length(vViewPosition.xy);${grain}
 float gone=1.-smoothstep(.5,.62,far);
 // Gone altogether or there altogether, with only a thin rim of dots between.
 if(sight.x>0.)gone=max(gone,max(1.-smoothstep(1.25,1.45,far),(1.-smoothstep(sight.x-.45,sight.x-.25,far))*(1.-smoothstep(sight.y*.66,sight.y*.76,off))));
 if(gone>grainy)discard;}`,
}
export function clearView(s, how = 'grain') {
  s.uniforms.sight = sight
  s.fragmentShader = 'uniform vec4 sight;\n' + (how === 'leaf' ? 'varying float oneLeaf;\n' : '') + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + code[how])
  // Leaves are cards of four corners: all four get the same number.
  if (how === 'leaf') s.vertexShader = 'varying float oneLeaf;\n' + s.vertexShader.replace('#include <begin_vertex>', 'oneLeaf=fract(sin(float(gl_VertexID/4)*12.9898)*4375.85);\n#include <begin_vertex>')
}

// What is in view is worked out when the view has changed, not sixty times a
// second: with room at the sides for what comes in before the next time. `ask`
// is true when it is time again; once in a while it is, whatever happens.
export function glance(every = 14) {
  const at = new Vector3(1e9, 0, 0), way = new Quaternion(), lens = new PerspectiveCamera(), m = new Matrix4(), frustum = new Frustum()
  let left = 0, fov = 0, q = -1
  return { frustum, soon() { left = 0 }, ask(cam, grade) {
    if (left-- > 0 && grade === q && Math.abs(cam.fov - fov) < 1.5 && cam.position.distanceToSquared(at) < .3 && cam.quaternion.angleTo(way) < .045) return false
    left = every; fov = cam.fov; q = grade; at.copy(cam.position); way.copy(cam.quaternion)
    cam.updateMatrixWorld()
    lens.fov = Math.min(150, cam.fov + 10); lens.aspect = cam.aspect; lens.near = .01; lens.far = cam.far; lens.updateProjectionMatrix()
    frustum.setFromProjectionMatrix(m.multiplyMatrices(lens.projectionMatrix, cam.matrixWorldInverse))
    return true
  } }
}
// Where the sun stands (sky.js), for the shadows of what is not in view itself.
export const sun = { value: new Vector3(.4, .8, .4) }
// Beyond this the haze has taken nine tenths of everything (sky.js).
export const HAZE = [185, 222, 335, 380, 420]
