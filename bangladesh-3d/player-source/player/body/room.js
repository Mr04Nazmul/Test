// Walls are hard. The hull that keeps the body out of a wall is as wide as the
// trunk; arms, knees, toes and the forehead reach beyond it and would go into the
// bricks. Whatever has no room is brought in: the arm folds in front of the chest,
// the knee stays lower and the head goes back.
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
import {R} from '../rge/physics.js'
import {pos,rot,setRot,reach,folded} from './reach.js'
import {createAnatomy} from './anatomy.js'
const UP=new V(0,1,0),LOW=.42 // What is lower than this is stepped on, not run into.

export function createRoom({rig,bones,model,group,actor,world}){
  const flat={x:0,y:0,z:0,w:1},balls=new Map(),ball=r=>balls.get(r)??balls.set(r,new R.Ball(r)).get(r)
  const near=new R.Cylinder(.62,.95)
  // The ground is for the feet, and other people are met elsewhere.
  let pass=null
  const solid=c=>{
    if(pass?.(c))return false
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
  const sides=['Left','Right'],arms=sides.map(()=>({fold:0,calm:9,E:new V(),W:new V(),q:new Q(),seen:false})),legs=sides.map(()=>new V()),steps=sides.map(()=>new V()),head=new V(),sway=new V()
  let busy=0,low=LOW,around=false
  // A limb gives way as fast as it comes: `quick` is how far it moved this instant.
  const toward=(have,want,dt,quick=0)=>{
    const more=want.lengthSq()>have.lengthSq()
    have.lerp(want,1-Math.exp(-(more?52:9)*dt))
    if(more&&quick){const l=have.distanceTo(want);if(l>1e-6)have.lerp(want,Math.min(1,quick/l))}
    if(have.lengthSq()<1e-8&&want.lengthSq()===0)have.set(0,0,0)
  }
  const moved=(was,p)=>{const d=was.distanceTo(p);was.copy(p);return d<.4?1.2*d:0}
  // Both arms folded, elbows by the ribs and the hands before the chest. Kept as
  // turns of the joints, for how the bones lie about their own length.
  const tucked=(()=>{
    const all=Object.values(bones),was=all.map(b=>b.quaternion.clone()),own=createAnatomy(rig),parts=sides.map(s=>['Arm','ForeArm','Hand'].map(n=>bones[s+n]))
    const chest=v=>rig.live('Spine2',new V(...v)).normalize()
    model.updateMatrixWorld(true)
    parts.forEach(([a,b,c],i)=>{
      const k=i?-1:1,S=pos(a),l=S.distanceTo(pos(b)),m=pos(b).distanceTo(pos(c)),down=chest([.16*k,-1,-.02])
      reach(a,b,c,S.addScaledVector(down,l).addScaledVector(chest([-.24*k,.72,.5]),m),down);a.updateMatrixWorld(true)
    })
    for(let n=0;n<40;n++){own.update();model.updateMatrixWorld(true)}
    const turns=parts.map(l=>l.map(b=>b.quaternion.clone()))
    all.forEach((b,i)=>b.quaternion.copy(was[i]));model.updateMatrixWorld(true)
    return turns
  })()
  // The same for where he stands now: however the chest is turned, elbow and hand
  // stay as close to the middle of him as the trunk does, and need no more room.
  function tuck(i,base,S,e,w){
    const [ta,tb,tc]=tucked[i],k=i?-1:1,c=axis(S.y),front=new V(0,0,1).applyQuaternion(model.quaternion).setY(0).normalize()
    const out=S.clone().sub(c).setY(0),l=e.length(),m=w.length()
    const u=new V().addScaledVector(out,-.12).addScaledVector(front,-.02).setY(-l).normalize(),E=S.clone().addScaledVector(u,l)
    const f=c.clone().addScaledVector(out,.55).addScaledVector(front,.155).sub(E).setY(0).clampLength(m*.56,m*.8)
    f.y=Math.sqrt(m*m-f.lengthSq());f.normalize()
    const to=(q,from,want)=>q.premultiply(new Q().setFromUnitVectors(from.normalize(),want))
    const A=base.clone().multiply(ta);to(A,e.clone().applyQuaternion(A),u)
    // The upper arm lies so that the elbow folds the way it is made to.
    const n=u.clone().cross(w.clone().applyQuaternion(A.clone().multiply(tb))).normalize(),want=u.clone().cross(f).normalize()
    A.premultiply(new Q().setFromAxisAngle(u,M.clamp(Math.atan2(n.clone().cross(want).dot(u),n.dot(want)),-1,1)))
    const B=A.clone().multiply(tb);to(B,w.clone().applyQuaternion(B),f)
    const C=B.clone().multiply(tc);to(C,UP.clone().applyQuaternion(C),f.clone().addScaledVector(UP,.5).normalize())
    return [base.clone().invert().multiply(A),A.clone().invert().multiply(B),B.clone().invert().multiply(C)]
  }
  // A hand's breadth it gives way as it is; for more the arm folds, as far as it
  // takes. It is the last word on where the arms are.
  const FREE=.004
  // First the upper arm comes to his side, then the elbow folds: folded behind
  // him the hand would go up his back.
  const part=(n,f)=>n?M.smoothstep(f,.16,1):M.smoothstep(f,0,.66)
  const going=new V(),stood=new V(),soon=new V()
  function arm(i,dt,open){
    const s=sides[i],l=['Arm','ForeArm','Hand'].map(n=>bones[s+n]),[a,b,c]=l,mem=arms[i]
    if(!open&&!mem.fold&&mem.calm>.25){mem.seen=false;return 0}
    const own=l.map(b=>b.quaternion.clone()),q=own.map(x=>x.clone()),base=rot(l[0].parent),S=pos(l[0])
    const scale=l[0].getWorldScale(new V()).x,e=l[1].position.clone().multiplyScalar(scale),w=l[2].position.clone().multiplyScalar(scale)
    const Q1=new Q(),Q2=new Q(),Q3=new Q(),E=new V(),W=new V(),ahead=new V(),p=new V(),out=new V()
    let to=null
    let by=null
    const deep=r=>{if(by)p.add(by);return fit(p,r,out).distanceTo(p)}
    // How far the arm goes into something, folded that much; or will go, `by` further on.
    const worst=(f,on=null)=>{
      by=on
      if(f)to??=tuck(i,base,S,e,w)
      own.forEach((x,n)=>f?q[n].slerpQuaternions(x,to[n],part(n,f)):q[n].copy(x))
      Q1.copy(base).multiply(q[0]);E.copy(e).applyQuaternion(Q1).add(S)
      Q2.copy(Q1).multiply(q[1]);W.copy(w).applyQuaternion(Q2).add(E)
      Q3.copy(Q2).multiply(q[2]);ahead.copy(UP).applyQuaternion(Q3)
      p.copy(W).addScaledVector(ahead,.075);let d=deep(.045)
      p.copy(W).addScaledVector(ahead,.165);d=Math.max(d,deep(.018))
      p.copy(E);d=Math.max(d,deep(.05))
      p.copy(E).lerp(W,.5);return Math.max(d,deep(.042))
    }
    // He sees the wall coming and has his arms in before he is there.
    const on=open&&going.lengthSq()>.25?soon.copy(going).multiplyScalar(.12):null
    const now=open?worst(0):0,then=on?worst(0,on):now;let need=0
    if(Math.max(now,then)>FREE){
      const at=now>FREE?null:on;let least=(at?then:now)+.03*mem.fold
      for(let n=1;n<=6;n++){
        const x=n/6,cost=worst(x,at)+.06*x+.03*Math.abs(x-mem.fold)
        if(cost<least-.002){least=cost;need=x}
      }
    }
    mem.fold=need>mem.fold?Math.min(need,mem.fold+(now>FREE?18:9)*dt):Math.max(need,mem.fold-(1.2+3*mem.fold)*dt)
    if(mem.fold<1e-3)mem.fold=0
    if(mem.fold){
      to??=tuck(i,base,S,e,w)
      l.forEach((x,n)=>x.quaternion.slerpQuaternions(own[n],to[n],part(n,mem.fold)));a.updateMatrixWorld(true)
    }
    const clear=!open||(mem.fold?worst(mem.fold):now)<=FREE
    mem.calm=mem.fold||!clear?0:mem.calm+dt
    // What is left of it: hand and elbow go to this side of the wall.
    const back=(n,most=9)=>{
      if(open)for(;n>0;n--){
        const S=pos(a),E=pos(b),W=pos(c),held=rot(c),by=new V(),bow=new V()
        ahead.copy(UP).applyQuaternion(held)
        p.copy(W).addScaledVector(ahead,.075);by.copy(fit(p,.045,out)).sub(p)
        p.copy(W).addScaledVector(ahead,.165).add(by);by.add(fit(p,.018,out).sub(p))
        p.copy(E);bow.copy(fit(p,.05,out)).sub(p)
        p.copy(E).lerp(W,.5).addScaledVector(by,.5);const mid=fit(p,.042,out).sub(p);by.add(mid);bow.add(mid)
        if(by.length()+bow.length()<.003)break
        // Where there is no room at all he is squeezed, not twisted.
        by.clampLength(0,Math.min(most,.12));bow.clampLength(0,Math.min(most,.05))
        reach(a,b,c,W.add(by),E.addScaledVector(bow,1.2).sub(S));a.updateMatrixWorld(true)
        setRot(c,held);c.updateMatrixWorld(true)
      }
    }
    if(!clear)back(3)
    // On its way there it is seen to move: seen from him it goes no faster than an arm does.
    const about=rot(model),off=about.clone().invert(),O=pos(model),E1=pos(b),W1=pos(c),q1=rot(c)
    const El=E1.clone().sub(O).applyQuaternion(off),Wl=W1.clone().sub(O).applyQuaternion(off),ql=off.multiply(q1)
    if(mem.seen&&mem.calm<.25){
      const most=(3.6+Math.min(4.4,going.length()*1.1))*dt,far=Math.max(Wl.distanceTo(mem.W),El.distanceTo(mem.E)*1.3)
      if(far>most){
        const k=most/far
        Wl.lerpVectors(mem.W,Wl,k);El.lerpVectors(mem.E,El,k);ql.copy(mem.q.clone().slerp(ql,k))
        const put=()=>{
          reach(a,b,c,Wl.clone().applyQuaternion(about).add(O),El.clone().applyQuaternion(about).add(O).sub(pos(a)));a.updateMatrixWorld(true)
          setRot(c,about.clone().multiply(ql));c.updateMatrixWorld(true)
        }
        put();back(1,.4*most)
        off.copy(about).invert();El.copy(pos(b)).sub(O).applyQuaternion(off);Wl.copy(pos(c)).sub(O).applyQuaternion(off)
      }
    }
    mem.E.copy(El);mem.W.copy(Wl);mem.q.copy(ql);mem.seen=true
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
    toward(mem,want,dt,moved(steps[i],F))
    if(mem.lengthSq()<1e-7)return 0
    reach(a,b,c,F.add(mem),K.sub(A).addScaledVector(knee,.08))
    a.updateMatrixWorld(true);setRot(c,q);c.updateMatrixWorld(true)
    return 1
  }
  // The edge of a step: the foot sees it a moment ahead and goes over it, not
  // through its corner.
  const over=sides.map(()=>({up:0,F:new V(),seen:false})),HIGH=.16
  function step(i,dt,open){
    const mem=over[i];if(!open&&!mem.up){mem.seen=false;return}
    const s=sides[i],[a,b,c]=['UpLeg','Leg','Foot'].map(n=>bones[s+n]),F=pos(c),toe=bones[s+'ToeBase']?pos(bones[s+'ToeBase']):F.clone()
    let want=0
    if(open){
      const by=mem.seen?F.clone().sub(mem.F).divideScalar(dt).clampLength(0,6).multiplyScalar(.05):new V()
      by.y=Math.max(by.y,0)
      const front=toe.clone().sub(F).setY(0).normalize().multiplyScalar(.05);toe.y-=.02
      for(const p of [toe,toe.clone().add(front),toe.clone().add(front).add(by),F.clone().setY(F.y-.055),F.clone().setY(F.y-.055).add(by)]){
        const hit=world.castRay(new R.Ray({x:p.x,y:p.y+HIGH,z:p.z},{x:0,y:-1,z:0}),HIGH,true,...none,undefined,actor.body,solid)
        if(hit&&hit.timeOfImpact>.001)want=Math.max(want,HIGH-hit.timeOfImpact+.004)
      }
    }
    mem.F.copy(F);mem.seen=true
    mem.up+=(want-mem.up)*(1-Math.exp(-(want>mem.up?45:9)*dt))
    if(mem.up<2e-3){if(!want)mem.up=0;return}
    const q=rot(c),bow=pos(b).sub(pos(a)).addScaledVector(cap(s),.08)
    F.y+=mem.up;reach(a,b,c,F,bow);a.updateMatrixWorld(true);setRot(c,q);c.updateMatrixWorld(true)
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
    // How far each arm is folded for want of room, 0 to 1, for the checks.
    get arms(){return arms.map(a=>a.fold)},
    // Whom he is hitting is no wall for his fist.
    set pass(f){pass=f},
    forget(){around=false;for(const o of over){o.up=0;o.seen=false}for(const a of arms){a.fold=0;a.calm=9;a.seen=false}for(const l of legs)l.set(0,0,0);head.set(0,0,0);sway.set(0,0,0);busy=0},
    // Which parts look after themselves here: `arms`, `legs` and `head`.
    update(dt,{legs:feet=true,head:face=true,rising=0}={}){
      if(!(dt>0))return
      lying=rising>0
      const c=rising?pos(bones.Hips):actor.body.translation()
      // Lying there he has his own ways; this is for someone upright.
      const close=(!rising||rising>.8&&c.y>group.position.y-.14)&&!!world.intersectionWithShape({x:c.x,y:c.y+.2,z:c.z},flat,near,...none,undefined,actor.body,solid)
      around=close
      if(!close&&!busy)return
      const floor=group.position.y-.85
      // Who stands still steps on nothing: a bench is in the way of his shins too.
      low=actor.speed<.4&&actor.grounded?.24:LOW
      // The way up is planned beforehand: he does not give way as a whole there.
      busy=trunk(dt,close&&feet&&!rising)+brow(dt,close&&face)
      for(const i of [0,1])busy+=leg(i,dt,close&&feet,floor)
    },
    // After everything else, as nothing may put the arms back into the wall.
    fold(dt,hands=true,feet=true){
      if(!(dt>0))return
      for(const i of [0,1])step(i,dt,around&&feet)
      axis(0,soon);going.lerp(soon.clone().sub(stood).divideScalar(dt).clampLength(0,7),1-Math.exp(-20*dt));stood.copy(soon)
      for(const i of [0,1])arm(i,dt,around&&hands)
    }
  }
}
