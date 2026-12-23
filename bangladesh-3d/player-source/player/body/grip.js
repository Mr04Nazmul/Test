// Hands that close around things: where the palm goes, which way the fingers
// run, and how far they wrap.
import {Vector3 as V,Quaternion as Q,Matrix4,MathUtils as M} from 'three'
import {createClasp,solids} from './clasp.js'
import {pos,rot,setRot,reach} from './reach.js'
const digits=['Index','Middle','Ring','Pinky']
// A grip is {point, fingers, palm, w, curl}: the middle of the held bar, the
// direction of the knuckles away from the wrist, and the way the palm faces.
// With `solid` the fingers close on the thing itself (clasp.js): {is, sizes...,
// axis}, or `turn` for one that has more than one direction. `along` is how far
// beyond the knuckles the middle of it lies, `aside` how far towards the thumb and
// `lift` how far off the palm if it does not rest there, in metres; `thumb` is what
// the thumb does: round, side or pinch.
export const grip=(point,fingers,palm,w=1,curl=1,solid=null)=>({point,fingers,palm,w,curl,solid})

// How a hand lies on something long: the palm that way, the thing running from the
// little finger to the thumb, turned by `tilt` towards the fingertips. `toward` is
// roughly where the fingers go; without it the axis points to the thumb.
export function lay(side,axis,palm,{tilt=0,toward=null}={}){
  const s=side==='Left'?1:-1,a=axis.clone().normalize(),p=palm.clone().projectOnPlane(a).normalize()
  const fingers=()=>a.clone().multiplyScalar(Math.sin(tilt)).addScaledVector(p.clone().cross(a),-s*Math.cos(tilt))
  let f=fingers();if(toward&&f.dot(toward)<0){a.negate();f=fingers()}
  return {fingers:f,palm:p,axis:a}
}
export const RUBBER=.0175 // The grips of the cycles.
// A swept-back handlebar. The hand lies on top of the rubber from outside with
// the bar running obliquely across the palm, the way a relaxed rider holds it.
export function barGrip(side,point,bar,out,up,w=1,{r=RUBBER,tilt=.62}={}){
  const {fingers,palm,axis}=lay(side,bar,up.clone().multiplyScalar(-.90).addScaledVector(out,-.42),{tilt})
  return grip(point,fingers,palm,w,1,{is:'rod',r,axis})
}

// How often a new hold had to be worked out, for the checks.
export const worked={holds:0,time:0,list:[],lay}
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
  // Closing on a solid. Worked out once for each way of lying in the hand.
  let clasp
  const solved=[],Y=new V(0,1,0)
  const frame=new Q(),lying=new Q(),d0=new V()
  const sized=o=>Object.entries(o).filter(([n,x])=>typeof x==='number')
  // `spec`: a solid with `frame`, how it is turned in the space of the hand.
  function held(spec,k){
    clasp??=createClasp(bones,side,{hand,palm,thumb,rest})
    if(!clasp)return null
    const {is,thumb:how,frame}=spec,key=is+(how||'')+sized(spec)+k.toFixed(2)
    const known=solved.find(s=>s.key===key&&s.frame.angleTo(frame)<.03&&(!spec.wall||s.wall.distanceTo(spec.wall)<.04))
    if(known)return known
    const began=performance.now()
    const shape=solids[is](Object.fromEntries(sized(spec).map(([n,x])=>[n,x/k])))
    const R=new Matrix4().makeRotationFromQuaternion(frame.clone().invert()).elements
    const knuckle=at('Middle1').y,centre=new V()
    const sdf=v=>{const x=v.x-centre.x,y=v.y-centre.y,z=v.z-centre.z;return shape(R[0]*x+R[4]*y+R[8]*z,R[1]*x+R[5]*y+R[9]*z,R[2]*x+R[6]*y+R[10]*z)}
    // What the thing is fixed to, on its far side: how much room there is behind it.
    const wall=spec.wall?.clone(),behind=wall&&(v=>spec.gap/k-(v.x-centre.x)*wall.x-(v.y-centre.y)*wall.y-(v.z-centre.z)*wall.z)
    const lie=(along,way='fold')=>{
      const to=d=>centre.copy(Y).multiplyScalar(knuckle+along/k).addScaledVector(thumb,(spec.aside??-.004)/k).addScaledVector(palm,d)
      to(spec.lift!==undefined?spec.lift/k:clasp.rest(d=>(to(d),sdf)))
      const pose={}
      for(const [d,n] of [['Index',1],['Middle',.15],['Ring',-.6],['Pinky',-1.2]])pose[d]={a:clasp[way](d,sdf,spec),spread:(spec.spread||0)*n}
      // A finger that finds nothing goes with its neighbour.
      for(const [d,n] of [['Middle','Index'],['Ring','Middle'],['Pinky','Ring'],['Index','Middle']])if(clasp.apart(d,pose[d],sdf)>.006/k)pose[d].a=pose[n].a.map((x,i)=>Math.min(pose[d].a[i],x*1.12+.05))
      return pose
    }
    // Round bars settle where the fingers get round them best.
    const tries=spec.along!==undefined?[spec.along]:/rod|ring|cup/.test(is)?[-.013,-.006,.001].map(x=>x+Math.min(.018,Math.max(0,((spec.r1??spec.r)-.02)*.9))):[-.012]
    let along=tries[0],pose
    if(tries.length>1){
      pose=lie(along);let least=clasp.loose(pose,sdf)
      for(const x of tries.slice(1)){const p=lie(x),n=clasp.loose(p,sdf);if(n<least-1){least=n;along=x}}
    }
    pose=lie(along,'snug')
    // The thumb is the longer sum. It waits for one of the next frames, while the
    // hand is still open, so that taking hold of a thing never holds up the game.
    pose.Thumb=[.1,1,.35,.35]
    const s={key,wall,frame:frame.clone(),centre:centre.clone().multiplyScalar(k),pose,sdf,open:opened(pose),wait:side==='Left'?1:2,
      settle(){const began=performance.now();s.settle=null;pose.Thumb=thumbFor(spec,behind?v=>Math.min(sdf(v),behind(v)):sdf,pose,centre,k);s.open=opened(pose);worked.time+=worked.thumb=performance.now()-began},
      room:()=>{s.settle?.();return behind?Math.min(clasp.room(pose,behind),clasp.thumbRoom(pose,behind))*k:null}}
    solved.push(s);if(solved.length>40)solved.shift()
    const took=performance.now()-began;worked.holds++;worked.time+=took;worked.list.push(side[0]+' '+key+' '+took.toFixed(0));if(worked.list.length>40)worked.list.shift()
    return s
  }
  function clasped(g,q){
    const {axis,turn}=g.solid
    if(g.solid.frame)frame.copy(g.solid.frame)
    else if(turn)frame.copy(q).invert().multiply(turn)
    else{ // Of a round thing only the direction counts: no spin about it.
      const a=d0.copy(axis).normalize().applyQuaternion(lying.copy(q).invert());if(a.dot(thumb)<0)a.negate()
      frame.setFromUnitVectors(Y,a)
    }
    const wall=g.solid.wall&&g.solid.wall.clone().applyQuaternion(lying.copy(q).invert())
    return held({...g.solid,frame,wall},hand.getWorldScale(scale).x)
  }
  function thumbFor(spec,sdf,pose,centre,k){
    const how=spec.thumb||'round',others=clasp.flesh(pose),to=centre.clone().addScaledVector(thumb,(spec.tip??.008)/k)
    // Along the side of it, not bent.
    if(how==='side')return clasp.thumbTo(sdf,spec.like||[.1,.45,.12,.12],{},others)
    // From below, where there is no room to go round.
    if(how==='under'){to.copy(centre).addScaledVector(thumb,(spec.tip??.03)/k);return clasp.thumbTo(sdf,[.1,.6,.3,.3],{to,from:to.clone().addScaledVector(Y,-.09)},others)}
    // Tip to tip with the first fingers.
    if(how==='pinch')return clasp.thumbTo(sdf,[.1,1,.25,.25],{to,from:to.clone().addScaledVector(palm,.03).addScaledVector(Y,-.09)},others)
    // Round it, to where the fingers come from the other side.
    return clasp.thumbTo(sdf,[.1,1,.35,.35],{to,from:to.clone().addScaledVector(palm,.12).addScaledVector(Y,-.07)},others)
  }
  // Just before it takes hold the hand is open a little wider than the thing.
  const opened=pose=>({...Object.fromEntries(digits.map(d=>[d,{a:pose[d].a.map((x,i)=>Math.max(.02,x*(i?.42:.5)-(i?0:.08))),spread:pose[d].spread*1.3}])),Thumb:[pose.Thumb[0]*.35,pose.Thumb[1]*.9,pose.Thumb[2]*.4,pose.Thumb[3]*.4]})
  const closing=(s,w)=>{
    if(s.settle&&(w>.7||s.wait--<=0))s.settle()
    if(w<.7)return clasp.apply(s.open,M.smoothstep(w,0,.6))
    const u=M.smoothstep(w,.7,1),o=s.open,c=s.pose
    if(u>=1)return clasp.apply(c)
    clasp.apply({...Object.fromEntries(digits.map(d=>[d,{a:o[d].a.map((x,i)=>M.lerp(x,c[d].a[i],u)),spread:M.lerp(o[d].spread,c[d].spread,u)}])),Thumb:o.Thumb.map((x,i)=>M.lerp(x,c.Thumb[i],u))})
  }
  return {
    clasped,
    // Fingers round the thing: w runs from nothing over open to closed.
    take(g,w=1){
      const s=g.solid&&clasped(g,this.turn(g))
      if(s)closing(s,w);else this.close(g.curl??1,w)
    },
    // Take up something that then goes with the hand. `spec` is a solid with `tilt`
    // and `roll`, how it lies in the palm; `at` is where on the thing the hand is.
    // Returns how the thing is turned and where it is, in the world.
    carry(spec,w=1){
      const t=spec.tilt||0,s=side==='Left'?1:-1
      const axis=thumb.clone().multiplyScalar(Math.cos(t)*(spec.flip?-1:1)).addScaledVector(Y,Math.sin(t))
      const z=palm.clone().projectOnPlane(axis).normalize(),x=axis.clone().cross(z)
      const f=new Q().setFromRotationMatrix(new Matrix4().makeBasis(x,axis,z))
      // A plate stands on the open hand.
      if(spec.on)f.setFromUnitVectors(Y,palm)
      if(spec.roll)f.multiply(new Q().setFromAxisAngle(Y,spec.roll*s))
      const got=held({...spec,frame:f},hand.getWorldScale(scale).x)
      if(!got)return null
      closing(got,w);hand.updateWorldMatrix(true,true)
      const q=hand.getWorldQuaternion(new Q())
      return {q:q.clone().multiply(f),p:got.centre.clone().applyQuaternion(q).add(hand.getWorldPosition(new V()))}
    },
    // Where the thing is that this hand has: the middle of it and how it is turned.
    seat(g){
      const s=clasped(g,this.turn(g));if(!s)return null
      hand.updateWorldMatrix(true,false)
      const q=hand.getWorldQuaternion(new Q())
      return {p:s.centre.clone().applyQuaternion(q).add(hand.getWorldPosition(new V())),q:q.clone().multiply(s.frame)}
    },
    // An empty fist: the fingers rolled into the palm, the thumb over the first two.
    clench(w=1){
      clasp??=createClasp(bones,side,{hand,palm,thumb,rest})
      if(clasp){
        fist??=(()=>{const none=()=>9,pose={};for(const d of digits)pose[d]={a:clasp.fold(d,none),spread:0}
          const over=clasp.flesh(pose),to=[over[1],over[4],over[4]].reduce((v,[a,b])=>v.add(a).add(b),new V()).divideScalar(6)
          pose.Thumb=clasp.thumbTo(none,[.6,1,.4,.6],{to,from:to.clone().addScaledVector(palm,.08).addScaledVector(Y,-.02),calm:.4,hard:.06},over);return pose})()
        return clasp.apply(fist,w)
      }
      if(!fist)clench();rest.forEach((r,i)=>r[0].quaternion.slerp(fist[i],w))
    },
    hand,sign:s,hold,palm,thumb,worked,
    turn:g=>basis(g.fingers,g.palm).multiply(own),
    wrist(g,q){
      const s=g.solid&&clasped(g,q)
      if(s)return g.point.clone().sub(s.centre.clone().applyQuaternion(q))
      hand.getWorldScale(scale)
      return g.point.clone().sub(hold.clone().multiply(scale).applyQuaternion(q))
    },
    // Each finger bent by its own amount, as in `close`; `apart` spreads them.
    shape(k,w=1,apart={}){
      for(const [bone,d,i,q,hinge] of rest){
        const full=d==='Thumb'?[.34,.52,.70][i-1]:[1.02,1.36,.80][i-1],bent=q.clone()
        if(i===1&&apart[d])bent.multiply(new Q().setFromAxisAngle(palm.clone().applyQuaternion(q.clone().invert()),apart[d]))
        bone.quaternion.slerp(bent.multiply(new Q().setFromAxisAngle(hinge,full*(k[d]??0))),w)
      }
      hand.updateMatrixWorld(true)
    },
    // Where something lies between the first two fingers, by their middle joints.
    between(){
      const at=(d,i)=>bones[side+'Hand'+d+i].getWorldPosition(new V())
      return at('Index',2).add(at('Index',3)).add(at('Middle',2)).add(at('Middle',3)).multiplyScalar(.25)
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

// The body follows through on its own a little after the pose is set. A hand that
// has hold of something stays on it all the same. `firm` keeps how long it has.
export function keepHold(bones,hands,grips,firm,dt){
  for(const side of ['Left','Right']){
    const g=grips[side]??grips[side[0]],has=g?.solid&&(g.w??1)>.97
    firm[side]=Math.max(0,Math.min(1,(firm[side]||0)+dt*(has?6:-9)))
    if(!g?.solid||!firm[side])continue
    const h=hands[side],arm=bones[side+'Arm'],fore=bones[side+'ForeArm'],w=M.smoothstep(firm[side],0,1),q=h.turn(g),was=rot(h.hand)
    reach(arm,fore,h.hand,h.wrist(g,q),pos(fore).sub(pos(arm)),w)
    arm.updateMatrixWorld(true);setRot(h.hand,was.slerp(q,w));h.hand.updateMatrixWorld(true)
  }
}

// Lay a thing in the hand that closes on it. `item` is a child of the gameplay
// hand; `item.userData.held` says what it is there where the hand takes it:
// a solid (see grip) and `at`, that place on the thing.
const m=new Matrix4(),one=new V(1,1,1)
export function seatTool(item,hand,w=1){
  const spec=item.userData.held||={is:'ball',r:.04}
  const got=hand.carry(spec,w);if(!got)return null
  const at=new V(...(spec.at||[0,0,0])),p=got.p.clone().sub(at.applyQuaternion(got.q))
  item.parent.updateWorldMatrix(true,false)
  m.compose(p,got.q,one).premultiply(item.parent.matrixWorld.clone().invert()).decompose(item.position,item.quaternion,item.scale)
  item.updateWorldMatrix(false,true)
  return {p:got.p,q:got.q,spec}
}
