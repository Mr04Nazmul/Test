// Limbs have mass. Whatever decides the pose, a joint cannot take on another
// speed at once and a hand cannot be somewhere else in the next moment. When the
// wanted pose jumps, the body leaves at the speed it has and catches up like a
// weight on a damped spring. Slowing down is free: a foot stops on the ground.
import {Vector3 as V,Quaternion as Q} from 'three'
import {pos,rot,setRot,reach} from './reach.js'
const RAD=Math.PI/180
// Most change of speed: degrees (or metres) per 1/60 s, gained in 1/60 s.
const quickest=n=>/Hand/.test(n)?8:/Arm/.test(n)?6.5:/Leg|Foot|Toe/.test(n)?6.5:/Neck|Head|Shoulder/.test(n)?3:2.6
function toVec(q,v){
  const k=q.w<0?-1:1,s=Math.sqrt(q.x*q.x+q.y*q.y+q.z*q.z)
  return v.set(q.x,q.y,q.z).multiplyScalar(k*(s<1e-6?2:2*Math.atan2(s,k*q.w)/s))
}
function toQuat(v,q){
  const a=v.length(),s=a<1e-6?.5:Math.sin(a/2)/a
  return q.set(v.x*s,v.y*s,v.z*s,Math.cos(a/2))
}
function channel(turns,most,stiff){
  const x=new V(),v=new V(),speed=new V(),step=new V(),d=new V(),near=new V(),was=new V(),moved=new V(),q=new Q()
  const shown=turns?new Q():new V(),want=turns?new Q():new V(),goal=turns?new Q():new V()
  let live=false
  const between=(a,b,out)=>turns?toVec(q.copy(a).invert().multiply(b),out):out.copy(b).sub(a)
  const add=(a,by,out)=>turns?out.copy(a).multiply(toQuat(by,q)):out.copy(a).add(by)
  return {
    shown,
    get busy(){return live&&(x.lengthSq()>1e-9||v.lengthSq()>1e-7)},
    forget(){live=false},
    // Take the pose as it is, at rest.
    hold(p){shown.copy(p);want.copy(p);x.set(0,0,0);v.set(0,0,0);speed.set(0,0,0);was.set(0,0,0);live=true},
    update(p,dt,quick=1){
      if(!live){this.hold(p);return p}
      const k=Math.exp(-stiff*dt);d.copy(x).multiplyScalar(stiff).add(v).multiplyScalar(dt)
      x.add(d).multiplyScalar(k);v.addScaledVector(d,-stiff).multiplyScalar(k)
      if(x.lengthSq()<1e-9&&v.lengthSq()<1e-7){x.set(0,0,0);v.set(0,0,0);goal.copy(p)}else add(p,x,goal)
      between(shown,goal,step)
      // Anything between standing still and the present speed costs nothing.
      const s=speed.lengthSq(),along=s>1e-12?Math.max(0,Math.min(1,step.dot(speed)*dt/(s*dt*dt))):0
      near.copy(speed).multiplyScalar(along*dt);d.copy(step).sub(near)
      const over=d.length(),lim=most*quick*3600*dt*dt
      between(want,p,moved)
      if(over>lim){
        step.copy(near).addScaledVector(d,lim/over);add(shown,step,goal)
        between(p,goal,x)
        // Speed against the wanted pose, as far as that has a steady one.
        v.copy(step);if(d.copy(moved).sub(was).length()<lim)v.sub(moved)
        v.divideScalar(dt).clampLength(0,stiff*x.length());if(v.dot(x)>0)v.set(0,0,0)
      }
      was.copy(moved);want.copy(p);speed.copy(step).divideScalar(dt);shown.copy(goal)
      return shown
    }
  }
}
export function createInertia(names){
  const turning=names.filter(n=>!/^Hips$|Foot$/.test(n)).map(n=>[n,channel(true,quickest(n)*RAD,/Leg/.test(n)?17:15)])
  const hips=channel(false,.022,14),tip=channel(true,2.6*RAD,14)
  const feet=['Left','Right'].map(s=>({s,at:channel(false,.045,16),turn:channel(true,9*RAD,16),loose:channel(true,6.5*RAD,15)}))
  const all=[...turning.map(([,c])=>c),hips,tip,...feet.flatMap(f=>[f.at,f.turn,f.loose])]
  let count=0
  return {
    get busy(){return count},
    forget(){all.forEach(c=>c.forget())},
    // The pose came from elsewhere, such as a body lying on the ground.
    hold(bones){
      for(const [n,c] of turning)c.hold(bones[n].quaternion)
      hips.hold(pos(bones.Hips));tip.hold(rot(bones.Hips))
      for(const f of feet){f.at.hold(pos(bones[f.s+'Foot']));f.turn.hold(rot(bones[f.s+'Foot']));f.loose.hold(bones[f.s+'Foot'].quaternion)}
    },
    // move(world vector) shifts the whole figure. quick: a blow is thrown faster.
    // planted: the feet keep to their own path instead of following the hips.
    update(dt,bones,model,move,quick=1,planted=true){
      if(!(dt>0))return
      model.updateMatrixWorld(true)
      const at=pos(bones.Hips),ends=feet.map(f=>[pos(bones[f.s+'Foot']),rot(bones[f.s+'Foot'])]),turned=rot(bones.Hips)
      const to=tip.update(turned,dt)
      setRot(bones.Hips,to)
      for(const [n,c] of turning)bones[n].quaternion.copy(c.update(bones[n].quaternion,dt,/Arm|Hand|Shoulder|Spine/.test(n)?quick:1))
      hips.update(at,dt)
      if(planted)feet.forEach((f,i)=>{f.at.update(ends[i][0],dt);f.turn.update(ends[i][1],dt)})
      else for(const f of feet){const q=bones[f.s+'Foot'].quaternion;q.copy(f.loose.update(q,dt))}
      count=all.reduce((n,c)=>n+c.busy,0)
      if(!count&&planted)return
      model.updateMatrixWorld(true)
      if(hips.busy){move(hips.shown.clone().sub(pos(bones.Hips)));model.updateMatrixWorld(true)}
      if(!planted){for(const f of feet){f.at.hold(pos(bones[f.s+'Foot']));f.turn.hold(rot(bones[f.s+'Foot']))}return}
      for(const f of feet)f.loose.forget()
      const legs=hips.busy||tip.busy||turning.some(([n,c])=>/Leg$/.test(n)&&c.busy)
      feet.forEach(f=>{
        const foot=bones[f.s+'Foot']
        if(legs||f.at.busy){
          const thigh=bones[f.s+'UpLeg'],knee=bones[f.s+'Leg']
          reach(thigh,knee,foot,f.at.shown,pos(knee).sub(pos(thigh)))
        }
        if(legs||f.at.busy||f.turn.busy){setRot(foot,f.turn.shown);foot.updateMatrixWorld(true)}
      })
    }
  }
}
