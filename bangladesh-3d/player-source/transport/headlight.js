// One beam for all vehicles, always in the scene, dark when nobody needs it.
// Every light added or taken away makes three.js build every shader of the
// village anew: that was the second-long stop when the police car set out.
import * as T from 'three'
export const beam=new T.SpotLight(0xffefcb,0,32,.46,.6)
beam.owner=null
const p=new T.Vector3(),q=new T.Vector3()
// The nearest car with its lights on has it, unless the player's own does.
export function carBeam(cars,eye){
 if(beam.owner&&!cars.includes(beam.owner))return
 let best=null,d=90
 for(const a of cars)if(a.head&&a.g.visible){const l=Math.hypot(a.g.position.x-eye.x,a.g.position.z-eye.z);if(l<d){d=l;best=a}}
 beam.owner=best;beam.intensity=best?64:0;if(!best)return
 best.g.updateMatrixWorld()
 beam.position.copy(p.set(0,1.02,2.42).applyMatrix4(best.g.matrixWorld));beam.target.position.copy(q.set(0,.25,11).applyMatrix4(best.g.matrixWorld));beam.target.updateMatrixWorld()
}
