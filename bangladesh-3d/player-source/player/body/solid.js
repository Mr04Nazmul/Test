// His own body is as solid as a wall is: no thigh goes up through the belly and
// no elbow, forearm or hand through the ribs, whatever pushed it there.
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
import {pos,rot,setRot} from './reach.js'

// Drawn up as far as this a thigh meets the belly (the cosine to the spine). From
// there the knee can only go out to the side, round the line from hip to ankle;
// the foot stays. Tells how far it had to, and more if even that is not enough.
// `most`: how far it may.
const CLOSE=.74
export function openKnee(rig,hip,knee,ankle,side,most=1.7){
  const up=rig.live('Hips',new V(0,1,0)).normalize(),from=pos(hip),thigh=pos(knee).sub(from).normalize()
  if(thigh.dot(up)<=CLOSE)return 0
  const out=rig.live('Hips',new V(side,0,0)).normalize(),axis=pos(ankle).sub(from).normalize(),d=new V(),at=v=>d.copy(thigh).applyAxisAngle(axis,v)
  const way=at(.2).dot(out)>at(-.2).dot(out)?1:-1
  let hi=0,best=0,least=9
  while(hi<most){const c=at(hi*way).dot(up);if(c<least-1e-4){least=c;best=hi}if(c<=CLOSE)break;hi+=.1}
  if(least<=CLOSE){let lo=Math.max(0,hi-.1);for(let n=0;n<5;n++){const m=(lo+hi)/2;if(at(m*way).dot(up)<=CLOSE)hi=m;else lo=m}best=hi}
  setRot(hip,new Q().setFromAxisAngle(axis,best*way).multiply(rot(hip)));hip.updateMatrixWorld(true)
  return best+Math.max(0,least-CLOSE)*2
}

// The trunk across, measured on his skin and shirt, with half an arm around it:
// so far to the side and to the front or back an arm bone stays from the spine.
const WIDE=.172,DEEP=.135,FLESH=.016
const NONE=[0,0]
const edge=a=>1/Math.hypot(Math.cos(a)/WIDE,Math.sin(a)/DEEP)
// Whether the straight way from one side of him to another goes through him.
const through=([x,z],[u,w])=>{
  const a=x/WIDE,b=z/DEEP,c=u/WIDE-a,d=w/DEEP-b,k=M.clamp(-(a*c+b*d)/(c*c+d*d+1e-9),0,1)
  return Math.hypot(a+k*c,b+k*d)<.8
}
export function createSolid(rig){
  const {bones}=rig,sides=['Left','Right'],front=[1,1],seen=[null,null],spine=['Hips','Spine','Spine1','Spine2'],ahead=[.015,.015,.017,.03]
  const X=new V(),Z=new V(),turn=new Q()
  // Where a point lies in the cut through the trunk at its height; null above and below.
  function cut(p,line){
    let i=0;while(i<line.length-2&&p.clone().sub(line[i+1]).dot(Y)>0)i++
    const a=line[i],b=line[i+1],l=b.clone().sub(a),k=p.clone().sub(a).dot(l)/l.lengthSq()
    if(i===0&&k<-.9||k>1.9)return null
    const c=a.clone().addScaledVector(l,k),d=p.clone().sub(c)
    return [d.dot(X),d.dot(Z)]
  }
  const Y=new V()
  function aim(b,child,to){
    const p=pos(b);turn.setFromUnitVectors(pos(child).sub(p).normalize(),to.clone().sub(p).normalize())
    setRot(b,turn.multiply(rot(b)));b.updateMatrixWorld(true)
  }
  // How a point of the arm gets out of the trunk: the elbow to its own side; the
  // hand the shorter way, to that side or to the front, or to the back if it was there.
  function out(i,p,k,line){
    const q=cut(p,line);if(!q)return null
    const [x,z]=q,u=x/WIDE,w=z/DEEP
    if(u*u+w*w>=1)return null
    const dx=(i?-1:1)*WIDE*Math.sqrt(Math.max(0,1-w*w))-x,dz=front[i]*DEEP*Math.sqrt(Math.max(0,1-u*u))-z
    if(k<.3)return X.clone().multiplyScalar(dx)
    const a=1/(Math.abs(dx)**3+1e-9),b=1/(Math.abs(dz)**3+1e-9)
    return X.clone().multiplyScalar(dx*a/(a+b)).addScaledVector(Z,dz*b/(a+b))
  }
  return {
    forget(){seen.fill(null)},
    update(dt=1/60,folds=NONE){
      let moved=0
      for(const [i,s] of sides.entries())moved=Math.max(moved,openKnee(rig,bones[s+'UpLeg'],bones[s+'Leg'],bones[s+'Foot'],i?-1:1))
      Y.copy(rig.live('Spine1',new V(0,1,0))).normalize();X.copy(rig.live('Spine1',new V(1,0,0))).normalize();Z.copy(rig.live('Spine1',new V(0,0,1))).normalize()
      const line=spine.map((n,j)=>pos(bones[n]).addScaledVector(Z,ahead[j]))
      for(const [i,s] of sides.entries()){
        const [a,b,c]=['Arm','ForeArm','Hand'].map(n=>bones[s+n]),A=pos(a),E=pos(b),W=pos(c)
        // From before him to behind him a hand goes round his side, not through him.
        const side=i?-1:1,at=cut(W,line),was=seen[i];let rounds=false
        // Folded before a wall it stays between him and the wall, however little room there is.
        if(at&&folds[i]>.5&&at[1]<DEEP){
          const z=DEEP*Math.sqrt(Math.max(0,1-(at[0]/WIDE)**2))
          if(at[1]<z){W.addScaledVector(Z,z-at[1]);at[1]=z;rounds=true}
        }
        if(at&&was&&through(was,at)){
          const a0=Math.atan2(was[1],was[0]*side),a1=Math.atan2(at[1],at[0]*side),far=Math.abs(a1-a0),step=60*dt*.34
          const u=Math.min(1,step/Math.max(far,1e-3)),a=a0+(a1-a0)*u,r=Math.max(edge(a)+.01,M.lerp(Math.hypot(...was),Math.hypot(...at),u))
          W.addScaledVector(X,Math.cos(a)*r*side-at[0]).addScaledVector(Z,Math.sin(a)*r-at[1]);rounds=true
        }
        // On which side of him the arm belongs changes only once it is clearly there.
        if(!at||!was)front[i]=at&&at[1]<0?-1:1
        else if(was[1]*at[1]>0&&Math.min(Math.abs(was[1]),Math.abs(at[1]))>.06)front[i]=Math.sign(at[1])
        const upper=E.distanceTo(A),fore=W.distanceTo(E);let worst=rounds?.02:0
        for(let n=0;n<4;n++){
          let most=0
          if(rounds&&!n){E.sub(A).setLength(upper).add(A);W.sub(E).setLength(fore).add(E)}
          for(const k of [0,.5,.8,1,1.3]){
            const p=E.clone().lerp(W,k),o=out(i,p,k,line);if(!o)continue
            const l=o.length()-FLESH;if(l<=1e-4)continue
            most=Math.max(most,l);o.setLength(l)
            // The part of the push each end has to take for this point to get out.
            const e=Math.max(0,1-k),w=Math.min(1,k),sum=e*e+w*w
            E.addScaledVector(o,e/sum);W.addScaledVector(o,w/sum)
          }
          if(most<=1e-4)break
          worst=Math.max(worst,most)
          E.sub(A).setLength(upper).add(A);W.sub(E).setLength(fore).add(E)
        }
        if(worst){
          const held=rot(c)
          aim(a,b,E);aim(b,c,W);setRot(c,held.slerp(rot(c),.5));c.updateMatrixWorld(true)
          moved=Math.max(moved,worst)
        }
        seen[i]=cut(pos(c),line)
      }
      return moved
    }
  }
}
