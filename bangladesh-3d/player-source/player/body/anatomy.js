// How arms and legs may turn about their own length. An elbow and a knee are
// hinges: the crease of the skin has to lie on the side the joint folds to, and
// the wrist does not twist, the forearm does. Solvers only care where a hand or
// foot ends up, so the turning is put right here. No joint moves from its place.
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
import {pos,rot,setRot,reach,folded} from './reach.js'
const {clamp,smoothstep}=M
// Which way the hinge runs in a T-pose, and how far each part may turn off it.
const LIMBS=[
  {parts:['LeftArm','LeftForeArm','LeftHand'],hinge:[0,-1,0],upper:.30,lower:1.25,end:.45,most:.90,flex:1.25},
  {parts:['RightArm','RightForeArm','RightHand'],hinge:[0,1,0],upper:.30,lower:1.25,end:.45,most:.90,flex:1.25},
  {parts:['LeftUpLeg','LeftLeg','LeftFoot'],hinge:[1,0,0],upper:.10,lower:.20,end:.62,most:.62},
  {parts:['RightUpLeg','RightLeg','RightFoot'],hinge:[1,0,0],upper:.10,lower:.20,end:.62,most:.62}
]
export function createAnatomy(rig){
  const {bones}=rig,last=LIMBS.map(()=>[0,0,0,0]),x=new V(),y=new V(),turn=new Q()
  // Signed turn about `axis` from the carried hinge to the wanted one. Close to
  // half a turn both ways are equally long: keep to the side it was on.
  function off(joint,hinge,axis,want,memo,k){
    const have=rig.live(joint,new V(...hinge)).projectOnPlane(axis)
    if(have.lengthSq()<1e-6)return 0
    have.normalize();x.copy(want).projectOnPlane(axis).normalize()
    let a=Math.atan2(y.copy(x).cross(have).dot(axis),x.dot(have))
    if(Math.abs(a)>2.2&&a*memo[k]<0&&Math.abs(memo[k])>1.2)a+=a<0?2*Math.PI:-2*Math.PI
    return memo[k]=clamp(a,-4,4)
  }
  function roll(bone,axis,angle,child){
    if(Math.abs(angle)<1e-4)return
    const held=child&&rot(child)
    setRot(bone,turn.setFromAxisAngle(axis,angle).multiply(rot(bone)));bone.updateWorldMatrix(false,true)
    if(child){setRot(child,held);child.updateWorldMatrix(false,true)}
  }
  // Eases into a limit instead of running against it.
  const soft=(v,most,give)=>{const a=Math.abs(v);return a<=most?v:Math.sign(v)*(most+give*(1-Math.exp((most-a)/give)))}
  // What neither the limb nor the joint can do is not done: the hand or foot
  // comes round with it. First the fold, then the twist, neither by a jerk.
  const eased=LIMBS.map(()=>[0,0]),ease=(i,k,to)=>eased[i][k]=clamp(to,eased[i][k]-.16,eased[i][k]+.16)
  function ends(l,i,weight){
    const n=l.parts[2],[,b,c]=l.parts.map(n=>bones[n]),f=pos(c).sub(pos(b)).normalize()
    // Toes down by some fifty degrees at most, up by less than forty.
    const foot=!l.flex,mid=foot?1.46:0
    const along=rig.live(n,foot?new V(0,0,1):new V(n[0]==='L'?1:-1,0,0)),bent=along.angleTo(f)
    const fold=ease(i,0,weight*(mid+soft(bent-mid,foot?.78:l.flex,.15)-bent))
    if(Math.abs(fold)>1e-4)roll(c,y.copy(f).cross(along).normalize(),fold)
    const v=off(n,l.hinge,f,rig.live(l.parts[1],new V(...l.hinge)),last[i],3)
    roll(c,f,ease(i,1,weight*(soft(v,l.most,.16)-v)))
  }
  // Calf against thigh, forearm against upper arm: there the fold ends, and it
  // is felt before. A foot goes out along the ground for it, a hand straight.
  function unfold(l){
    const [a,b,c]=l.parts.map(n=>bones[n]),A=pos(a),B=pos(b),C=pos(c),line=C.clone().sub(A)
    const d=line.length(),least=folded(A.distanceTo(B),B.distanceTo(C)),near=Math.max(0,.05-Math.abs(d-least))
    const far=Math.max(d,least)+5*near*near
    if(far-d<1e-4)return
    const level=Math.hypot(line.x,line.z)
    if(!l.flex&&level>.02&&Math.abs(line.y)<far)line.multiply(x.set(1,0,1)).multiplyScalar(Math.sqrt(far*far-(C.y-A.y)**2)/level).setY(C.y-A.y)
    else line.multiplyScalar(far/Math.max(d,1e-5))
    const held=rot(c)
    reach(a,b,c,line.add(A),B.sub(A));a.updateWorldMatrix(false,true)
    setRot(c,held);c.updateWorldMatrix(false,true)
  }
  return {
    // limits: off while the body is thrown about, whose joints have their own.
    update(weight=1,limits=true){
      if(weight<=0)return
      LIMBS.forEach(unfold)
      LIMBS.forEach((l,i)=>{
        const [an,bn,cn]=l.parts,[a,b,c]=l.parts.map(n=>bones[n]),A=pos(a),B=pos(b),C=pos(c)
        const u=B.sub(A).normalize(),f=C.sub(pos(b)).normalize(),n=u.clone().cross(f),bend=Math.asin(clamp(n.length(),0,1))
        // A straight limb has no plane of its own.
        const w=weight*smoothstep(u.dot(f)<0?2:bend,.22,.65)
        if(w<=0)return limits&&ends(l,i,weight)
        n.normalize()
        const excess=(v,most)=>Math.sign(v)*Math.max(0,Math.abs(v)-most)
        roll(a,u,-w*excess(off(an,l.hinge,u,n,last[i],0),l.upper),b)
        // The end keeps its place in the world; the middle part follows it as
        // far as it can turn, so that the joint at the end is not wrung.
        const e=off(cn,l.hinge,f,n,last[i],2),m=off(bn,l.hinge,f,n,last[i],1)
        const goal=clamp(clamp(m,e-l.end,e+l.end),-l.lower,l.lower)
        roll(b,f,w*(goal-m),c)
        if(limits)ends(l,i,weight);else eased[i].fill(0)
      })
    }
  }
}
