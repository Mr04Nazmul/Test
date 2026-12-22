// Hands that close around things: where the palm goes, which way the fingers
// run, and how far they wrap.
import {Vector3 as V,Quaternion as Q,Matrix4,MathUtils as M} from 'three'
const digits=['Index','Middle','Ring','Pinky']
// A grip is {point, fingers, palm, w, curl}: the middle of the held bar, the
// direction of the knuckles away from the wrist, and the way the palm faces.
export const grip=(point,fingers,palm,w=1,curl=1)=>({point,fingers,palm,w,curl})

// A swept-back handlebar. The hand lies on top of the rubber from outside with
// the bar running obliquely across the palm, the way a relaxed rider holds it.
export function barGrip(point,bar,out,up,w=1){
  return grip(point,
    bar.clone().multiplyScalar(.74).addScaledVector(out,.44).addScaledVector(up,-.40),
    up.clone().multiplyScalar(-.90).addScaledVector(out,-.42),w)
}

// Measure a hand once, in its bind pose.
export function createHand(bones,side){
  const s=side==='Left'?1:-1,hand=bones[side+'Hand']
  const at=n=>bones[side+'Hand'+n].position
  const y=new V(0,1,0),thumb=at('Index1').clone().sub(at('Pinky1')).setY(0).normalize()
  const palm=y.clone().cross(thumb).multiplyScalar(s).normalize()
  const basis=(fingers,face)=>{ // world or local frame from two directions
    const f=fingers.clone().normalize(),p=face.clone().projectOnPlane(f).normalize()
    return new Q().setFromRotationMatrix(new Matrix4().makeBasis(p,f,p.clone().cross(f)))
  }
  const own=basis(y,palm).invert()
  // Middle of the closed fist.
  const reach=(at('Index1').y+at('Pinky1').y)/2
  const hold=y.clone().multiplyScalar(reach*.86).addScaledVector(palm,reach*.27)
  const rest=[]
  for(const d of [...digits,'Thumb'])for(let i=1;i<=3;i++){
    const bone=bones[side+'Hand'+d+i];if(bone)rest.push([bone,d,i,bone.quaternion.clone()])
  }
  const scale=new V()
  return {
    hand,sign:s,hold,palm,thumb,
    turn:g=>basis(g.fingers,g.palm).multiply(own),
    wrist(g,q){
      hand.getWorldScale(scale)
      return g.point.clone().sub(hold.clone().multiply(scale).applyQuaternion(q))
    },
    // 0 is an open hand, 1 a fist round a handlebar.
    close(k,w=1){
      for(const [bone,d,i,q] of rest){
        const full=d==='Thumb'?[.30,.55,.62][i-1]:[1.02,1.36,.80][i-1]+(d==='Index'?-.10:d==='Pinky'?.08:0)
        const bent=q.clone().multiply(new Q().setFromAxisAngle(new V(0,0,1),-s*full*k))
        // The thumb comes across to meet the fingers.
        if(d==='Thumb'&&i===1)bent.premultiply(new Q().setFromAxisAngle(y,-s*.42*k))
        bone.quaternion.slerp(bent,w)
      }
    }
  }
}

// Lay a tool in the closed hand. `item` is a child of the gameplay hand.
const a=new V(),b=new V(),c=new V()
export function seatTool(item,hand,span){
  const q=hand.hand.getWorldQuaternion(new Q())
  const held=(item.userData.seat??=item.position.clone())
  item.parent.updateWorldMatrix(true,false)
  const natural=a.set(0,1,0).applyQuaternion(item.parent.getWorldQuaternion(new Q())).clone()
  // Long shafts lie across the fist and lean towards the fingertips.
  const axis=hand.thumb.clone().applyQuaternion(q)
  const lean=b.set(0,1,0).applyQuaternion(q)
  if(axis.dot(natural)<-.15&&!span)axis.negate()
  axis.multiplyScalar(span?.84:1).addScaledVector(lean,span?.54:0).normalize()
  const front=hand.palm.clone().applyQuaternion(q).projectOnPlane(axis).normalize()
  const world=new Q().setFromRotationMatrix(new Matrix4().makeBasis(axis.clone().cross(front),axis,front))
  const point=hand.hand.localToWorld(c.copy(hand.hold)).clone()
  item.quaternion.copy(item.parent.getWorldQuaternion(new Q()).invert().multiply(world))
  item.position.copy(item.parent.worldToLocal(point))
  return held
}
