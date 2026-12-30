// What the police carry: a rifle slung over the back of him who stands guard,
// a pistol in the hand of the one who runs after somebody; otherwise it
// is in the holster on his belt. They are for show; nobody is shot at.
import * as T from 'three'
import {loadModel} from '../transport/models.js'
const V=T.Vector3
const SIZE={rifle:.435,pistol:.105}
export function arms(scene){
 const sets=new Map(),asked=new Set(),loose={rifle:[],pistol:[]},a=new V(),b=new V(),x=new V(),y=new V(),z=new V(),m=new T.Matrix4()
 const has=(kind)=>loose[kind].pop()||(asked.has(kind)?null:(asked.add(kind),loadModel(kind).then(g=>{g.visible=false;g.scale.setScalar(SIZE[kind]);scene.add(g);loose[kind].push(g);asked.delete(kind)}).catch(e=>console.warn('No '+kind,e)),null))
 const give=(set)=>{set.g.visible=false;loose[set.kind].push(set.g)}
 // `men`: [who, what he carries]. Each frame, after they have been posed.
 function paint(men,me){
  for(const [who,set] of sets)if(!who.model||!men.some(([w,k])=>w===who&&k===set.kind)){give(set);sets.delete(who)}
  for(const [who,kind] of men){
   const B=who.rig?.bones;if(!who.model||!B?.RightHand||!B.Spine2&&!B.Spine1)continue
   let set=sets.get(who);if(!set){const g=has(kind);if(!g)continue;sets.set(who,set={g,kind})}
   const g=set.g;g.visible=who.model.visible&&!who.fall&&!who.aboard&&who.model.position.distanceToSquared(me)<45*45;if(!g.visible)continue
   who.model.updateWorldMatrix(true,true)
   // To his left, up along the trunk, and out in front of him.
   const left=x.subVectors(B.LeftArm.getWorldPosition(a),B.RightArm.getWorldPosition(b)).normalize().clone(),mid=a.add(b).multiplyScalar(.5).clone()
   const up=y.subVectors(mid,B.Hips.getWorldPosition(b)).normalize().clone(),front=z.crossVectors(left,up).normalize().clone();up.crossVectors(front,left)
   if(kind==='rifle'){
    // Slung with the muzzle down, the butt behind the left shoulder.
    x.copy(up).multiplyScalar(.80).addScaledVector(left,.55).normalize();z.copy(front).negate();y.crossVectors(z,x).normalize()
    g.position.copy(mid).addScaledVector(up,-.20).addScaledVector(front,-.185)
   }else if(who.task?.k==='chase'&&!who.strike&&!who.grips){
    B.RightHand.getWorldPosition(b);x.subVectors(b,B.RightForeArm.getWorldPosition(a)).normalize();a.copy(up).addScaledVector(front,-.2);z.crossVectors(x,a).normalize();y.crossVectors(z,x)
    g.position.copy(b).addScaledVector(x,.115).addScaledVector(y,.03)
   }else{g.visible=false;continue}                        // in the holster on his belt
   // The muzzle of the model looks along -x.
   if(kind==='pistol'){x.negate();z.negate()}
   m.makeBasis(x,y,z);g.quaternion.setFromRotationMatrix(m)
  }
 }
 return {paint,sets}
}
