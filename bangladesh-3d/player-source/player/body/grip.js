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
    const bone=bones[side+'Hand'+d+i];if(!bone)continue
    // A finger folds towards the palm, the thumb across it, whichever way the
    // bone itself was drawn.
    const way=palm.clone();if(d==='Thumb')way.multiplyScalar(.62).addScaledVector(thumb,-.78)
    for(let b=bone,chain=[];;b=b.parent){if(b===hand){chain.reverse().forEach(q=>way.applyQuaternion(q.clone().invert()));break}chain.push(b.quaternion)}
    const end=bones[side+'Hand'+d+(i+1)]||bone.children.find(c=>c.isBone),along=end?end.position.clone().normalize():y.clone()
    rest.push([bone,d,i,bone.quaternion.clone(),along.cross(way).normalize()])
  }
  const scale=new V()
  // An empty fist, tighter than one round a bar: fingertips against the palm,
  // the thumb laid over the outside of the first two fingers.
  let fist=null
  function clench(){
    const was=rest.map(r=>r[0].quaternion.clone()),bone=(d,i)=>bones[side+'Hand'+d+i]
    const place=b=>hand.worldToLocal(b.getWorldPosition(new V()))
    for(const d of [...digits,'Thumb']){
      const own=rest.filter(r=>r[1]===d),end=own.at(-1)?.[0].children.find(c=>c.isBone)||own.at(-1)?.[0]
      // Each finger folds until its tip lies on the palm.
      for(let more=0;more<1;more+=.05){
        for(const [b,,i,q,hinge] of own)b.quaternion.copy(q).multiply(new Q().setFromAxisAngle(hinge,d==='Thumb'?0:[1.14,1.18+more*.9,.62+more*.3][i-1]))
        hand.updateWorldMatrix(true,true)
        if(d==='Thumb'||!end||place(end).dot(palm)<reach*.27&&place(end).y<place(own[0][0]).y)break
      }
    }
    const tip=bone('Thumb',3)?.children.find(c=>c.isBone)||bone('Thumb',3)
    const mid=[place(bone('Index',2)),place(bone('Index',3)),place(bone('Middle',2)),place(bone('Middle',3))].reduce((n,p)=>n.add(p),new V()).multiplyScalar(.25)
    const over=mid.addScaledVector(palm,reach*.20)
    if(tip)for(let k=0;k<24;k++)for(const i of [3,2,1]){
      const b=bone('Thumb',i),r=rest.find(r=>r[0]===b),at=place(b),turn=new Q().setFromUnitVectors(place(tip).sub(at).normalize(),over.clone().sub(at).normalize())
      // Hand space to the joint's own, within what a thumb can do.
      const up=b.parent.getWorldQuaternion(new Q()).premultiply(hand.getWorldQuaternion(new Q()).invert())
      b.quaternion.premultiply(up.clone().invert().multiply(turn).multiply(up))
      const far=b.quaternion.angleTo(r[3]),most=[1.0,.75,1.15][i-1];if(far>most)b.quaternion.copy(r[3].clone().slerp(b.quaternion,most/far))
      b.updateWorldMatrix(false,true)
    }
    fist=rest.map(r=>r[0].quaternion.clone())
    rest.forEach((r,i)=>r[0].quaternion.copy(was[i]));hand.updateWorldMatrix(false,true)
  }
  return {
    clench(w=1){if(!fist)clench();rest.forEach((r,i)=>r[0].quaternion.slerp(fist[i],w))},
    hand,sign:s,hold,palm,thumb,
    turn:g=>basis(g.fingers,g.palm).multiply(own),
    wrist(g,q){
      hand.getWorldScale(scale)
      return g.point.clone().sub(hold.clone().multiply(scale).applyQuaternion(q))
    },
    // 0 is an open hand, 1 a fist round a handlebar.
    close(k,w=1){
      for(const [bone,d,i,q,hinge] of rest){
        const full=d==='Thumb'?[.34,.52,.70][i-1]:[1.02,1.36,.80][i-1]+(d==='Index'?-.10:d==='Pinky'?.08:0)
        const bent=q.clone().multiply(new Q().setFromAxisAngle(hinge,full*k))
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
