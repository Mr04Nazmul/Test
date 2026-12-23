// Walls are hard. The hull that keeps the body out of a wall is as wide as the
// trunk; arms, knees, toes and the forehead reach beyond it and would go into the
// bricks. Whatever has no room is brought in: the hand comes before the body, the
// elbow finds another way round, the knee stays lower and the head goes back.
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
import {R} from '../rge/physics.js'
import {pos,rot,setRot,reach,folded} from './reach.js'
const UP=new V(0,1,0),LOW=.42 // What is lower than this is stepped on, not run into.

export function createRoom({rig,bones,model,group,actor,world}){
  const flat={x:0,y:0,z:0,w:1},balls=new Map(),ball=r=>balls.get(r)??balls.set(r,new R.Ball(r)).get(r)
  const near=new R.Cylinder(.62,.95)
  // The ground is for the feet, and other people are met elsewhere.
  const solid=c=>{
    if(c.isSensor()||c.shape.type===R.ShapeType.TriMesh||c.shape.type===R.ShapeType.HeightField)return false
    const g=c.collisionGroups()>>>16
    return g!==0&&g!==2&&g!==4
  }
  const none=[undefined,undefined]
  // rising: how far he is with getting up, 0 when he is not. The hull already stands where he will be; he is still beside it.
  let lying=false
  const axis=(y,out=new V())=>{if(lying)return pos(bones.Hips).setY(y);const c=actor.body.translation();return out.set(c.x,y,c.z)}
  // Where a ball round `p` has to go to be on this side of things, seen from the
  // middle of the body. It slides along what it meets.
  function fit(p,r,out=new V()){
    out.copy(p)
    const from=axis(p.y)
    for(let k=0;k<3;k++){
      const way=out.clone().sub(from),l=way.length()
      if(l<1e-3)break
      const hit=world.castShape(from,flat,way.divideScalar(l),ball(r),0,l,true,...none,undefined,actor.body,solid)
      if(!hit)break
      const stop=from.clone().addScaledVector(way,Math.max(0,hit.time_of_impact-.002))
      const near=hit.collider.projectPoint(stop,false)
      const n=stop.clone().sub(near.point);if(near.isInside)n.negate()
      n.y=0
      if(n.lengthSq()<1e-8)n.copy(way).negate()
      n.normalize()
      const deep=stop.clone().sub(out).dot(n)
      if(deep<=0){out.copy(stop);break}
      out.addScaledVector(n,deep+.001)
      from.copy(stop)
    }
    return out
  }
  // Tall enough to be a wall for a leg.
  function tall(p,floor){
    if(p.y>floor+low+.1&&low<LOW)return false // It stands on top.
    const from=axis(floor+low),way=p.clone().setY(from.y).sub(from),l=way.length()
    if(l<1e-3)return false
    return !!world.castRay(new R.Ray(from,way.divideScalar(l)),l+.14,true,...none,undefined,actor.body,solid)
  }
  // Where the shin has to go beside the seat of a bench or the edge of a counter,
  // told as a step of the foot.
  function shin(K,F,floor,out){
    out.set(0,0,0)
    if(low===LOW)return out
    for(const y of [.27,.40]){
      const h=floor+y,span=K.y-F.y
      if(h>K.y-.05||h<F.y+.05||span<.1)continue
      const t=(K.y-h)/span,p=K.clone().lerp(F,t)
      const by=fit(p,.06).sub(p).divideScalar(Math.max(t,.4))
      if(by.lengthSq()>out.lengthSq())out.copy(by)
    }
    return out.clampLength(0,.45)
  }
  // Where the knee points: a leg that is nearly straight must not fold backwards.
  const cap=s=>rig.live(s+'UpLeg',new V(0,0,1)).normalize()
  const sides=['Left','Right'],arms=sides.map(()=>({hand:new V(),turn:0})),legs=sides.map(()=>new V()),head=new V(),sway=new V()
  let busy=0,low=LOW
  const toward=(have,want,dt)=>{have.lerp(want,1-Math.exp(-(want.lengthSq()>have.lengthSq()?52:9)*dt));if(have.lengthSq()<1e-8&&want.lengthSq()===0)have.set(0,0,0)}
  const zero=new V()
  function arm(i,dt,open){
    const s=sides[i],[a,b,c]=['Arm','ForeArm','Hand'].map(n=>bones[s+n]),mem=arms[i]
    const S=pos(a),E=pos(b),W=pos(c),ahead=UP.clone().applyQuaternion(rot(c)),want=new V()
    if(open){
      const palm=W.clone().addScaledVector(ahead,.075),tip=W.clone().addScaledVector(ahead,.165)
      want.copy(fit(palm,.045)).sub(palm)
      tip.add(want);want.add(fit(tip,.018).sub(tip))
    }
    toward(mem.hand,want,dt)
    let turn=0
    const goal=W.clone().add(mem.hand),line=goal.clone().sub(S).normalize(),bow=E.clone().sub(S).projectOnPlane(line)
    if(open){
      // The elbow on its circle round the line from shoulder to hand: the
      // nearest place with room, and outwards rather than into the ribs.
      const l=S.distanceTo(E),m=E.distanceTo(W),d=M.clamp(goal.distanceTo(S),folded(l,m),(l+m)*.995),u=(l*l+d*d-m*m)/(2*d),h=Math.sqrt(Math.max(0,l*l-u*u))
      if(h>.03){
        const mid=S.clone().addScaledVector(line,u),dir=bow.clone().normalize(),e=new V(),free=new V()
        let best=9
        for(const k of [0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4,1.8,-1.8]){
          e.copy(dir).applyAxisAngle(line,k).multiplyScalar(h).add(mid)
          const bad=fit(e,.05,free).distanceTo(e)*9+Math.abs(k)*.12+Math.max(0,e.y-S.y)*2
          if(bad<best){best=bad;turn=k}
          if(!k&&bad<.02)break
        }
      }
    }
    const step=dt*(Math.abs(turn)>Math.abs(mem.turn)?7:3.5)
    mem.turn+=M.clamp(turn-mem.turn,-step,step)
    if(mem.hand.lengthSq()<1e-7&&Math.abs(mem.turn)<1e-3)return 0
    const q=rot(c)
    reach(a,b,c,goal,bow.applyAxisAngle(line,mem.turn))
    a.updateMatrixWorld(true);setRot(c,q);c.updateMatrixWorld(true)
    return 1
  }
  function leg(i,dt,open,floor){
    const s=sides[i],[a,b,c]=['UpLeg','Leg','Foot'].map(n=>bones[s+n]),mem=legs[i]
    const A=pos(a),K=pos(b),F=pos(c),want=new V(),q=rot(c),front=new V(0,0,1).applyQuaternion(model.quaternion),knee=cap(s)
    if(open){
      const toe=(bones[s+'ToeBase']?pos(bones[s+'ToeBase']):F.clone()).addScaledVector(front,.055)
      const aside=new V(),walls=[tall(K,floor),tall(toe,floor),tall(F,floor),shin(K,F,floor,aside).lengthSq()>1e-6]
      if(walls[0]||walls[1]||walls[2]||walls[3]){
        const l=A.distanceTo(K),m=K.distanceTo(F),k=new V(),f=new V()
        // The foot comes back until there is room for the toes and for the knee
        // that such a step has.
        for(let n=0;n<4;n++){
          f.copy(F).add(want)
          const line=f.clone().sub(A),d=M.clamp(line.length(),folded(l,m),(l+m)*.998);line.normalize()
          const u=(l*l+d*d-m*m)/(2*d)
          k.copy(K).sub(A).addScaledVector(knee,.08).projectOnPlane(line).normalize().multiplyScalar(Math.sqrt(Math.max(0,l*l-u*u))).addScaledVector(line,u).add(A)
          const by=new V()
          if(walls[0])by.copy(fit(k,.08)).sub(k)
          if(walls[1]){const t=toe.clone().add(want).add(by);by.add(fit(t,.04).sub(t))}
          if(walls[2]){const t=f.add(by);by.add(fit(t,.085).sub(t))}
          if(walls[3])by.add(shin(k.add(by),f.copy(F).add(want).add(by),floor,aside))
          want.add(by)
          if(by.length()<.004)break
        }
      }
    }
    toward(mem,want,dt)
    if(mem.lengthSq()<1e-7)return 0
    reach(a,b,c,F.add(mem),K.sub(A).addScaledVector(knee,.08))
    a.updateMatrixWorld(true);setRot(c,q);c.updateMatrixWorld(true)
    return 1
  }
  function brow(dt,open){
    const h=bones.Head,p=pos(h).add(new V(0,.09,.05).applyQuaternion(rot(h))),want=new V()
    if(open)want.copy(fit(p,.105)).sub(p).setY(0)
    toward(head,want,dt)
    const l=head.length()
    if(l<1e-3)return 0
    const about=UP.clone().cross(head).normalize(),a=Math.min(.55,l/.5)
    for(const [n,k] of [['Spine',.35],['Spine1',.3],['Spine2',.2],['Neck',.15]]){
      const b=bones[n];if(!b)continue
      setRot(b,new Q().setFromAxisAngle(about,a*k).multiply(rot(b)));b.updateMatrixWorld(true)
    }
    return 1
  }
  // The trunk is turned and tilted within the hull, and its corners come out: a
  // shoulder thrown forward, a hip. Then all of him gives way, but for the feet.
  function trunk(dt,open){
    const want=new V()
    if(open)for(let n=0;n<2;n++)for(const [name,r] of [['LeftArm',.075],['RightArm',.075],['LeftUpLeg',.09],['RightUpLeg',.09]]){
      const p=pos(bones[name]).add(want);want.add(fit(p,r).sub(p))
    }
    want.clampLength(0,.16)
    // Standing with a foot against the wall he has the weight over his feet, not
    // in front of them.
    const calm=1-M.smoothstep(actor.speed,.2,.8),back=legs[0].lengthSq()>legs[1].lengthSq()?legs[0]:legs[1]
    if(open&&calm>0){want.addScaledVector(back,.62*calm);want.y=0}
    toward(sway,want.clampLength(0,.3),dt)
    if(sway.lengthSq()<1e-7)return 0
    const feet=sides.map(s=>{const l=[bones[s+'UpLeg'],bones[s+'Leg'],bones[s+'Foot']];return [l,pos(l[2]),rot(l[2]),pos(l[1]).sub(pos(l[0])).addScaledVector(cap(s),.08)]})
    model.position.add(sway);model.updateMatrixWorld(true)
    for(const [l,p,q,bow] of feet){reach(...l,p,bow);l[0].updateMatrixWorld(true);setRot(l[2],q);l[2].updateMatrixWorld(true)}
    return 1
  }
  return {
    get busy(){return busy},
    forget(){for(const a of arms){a.hand.set(0,0,0);a.turn=0}for(const l of legs)l.set(0,0,0);head.set(0,0,0);sway.set(0,0,0);busy=0},
    // Which parts look after themselves here: `arms`, `legs` and `head`.
    update(dt,{arms:hands=true,legs:feet=true,head:face=true,rising=0}={}){
      if(!(dt>0))return
      lying=rising>0
      const c=rising?pos(bones.Hips):actor.body.translation()
      // Lying there he has his own ways; this is for someone upright.
      const close=(!rising||rising>.8&&c.y>group.position.y-.14)&&!!world.intersectionWithShape({x:c.x,y:c.y+.2,z:c.z},flat,near,...none,undefined,actor.body,solid)
      if(!close&&!busy)return
      const floor=group.position.y-.85
      // Who stands still steps on nothing: a bench is in the way of his shins too.
      low=actor.speed<.4&&actor.grounded?.24:LOW
      // The way up is planned beforehand: he does not give way as a whole there.
      busy=trunk(dt,close&&feet&&!rising)+brow(dt,close&&face)
      for(const i of [0,1])busy+=arm(i,dt,close&&hands)
      for(const i of [0,1])busy+=leg(i,dt,close&&feet,floor)
    }
  }
}
