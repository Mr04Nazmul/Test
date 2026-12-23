// Getting past fences and walls. Every pose is a recording of somebody doing
// it; the recordings are only fitted to the obstacle that is really there:
// limbs that bear weight stay on real points, the hips follow from the limbs
// that carry them, and with nothing to stand on the body falls at 9.8 m/s².
import * as T from 'three'
import {reach,pos,rot,setRot} from './reach.js'
import {openKnee} from './solid.js'
const V=T.Vector3,Q=T.Quaternion,Y=new V(0,1,0),{smoothstep:soft,clamp,lerp}=T.MathUtils
const G=9.8,ANKLE=.078,PALM=.035,STEP=1/60,FRAME=1/30

// Each plan lists stretches of recordings [clip, from, to, seconds], and the
// contacts [limb, from, to, side, height, ahead] on the clock those add up to.
function plan(o,rig,foot){
  const {kind,d,w,h,end:e,length:L,fast}=o,tall=rig.tall,mid=d+w/2,far=d+w
  const S=.095,quick=fast?.78:1,parts=[],touch=[],flights=[];let t=0
  const add=(clip,a,b,seconds)=>{const from=t;parts.push({clip,a,b,from,to:t+=seconds});return time=>from+(time-a)/(b-a)*seconds}
  const on=(limb,a,b,x,y,z)=>touch.push({limb,a,b,at:new V(x,y,z)})
  // Time in the air that carries the hips from a height over a peak to another.
  const air=(y0,top,y1)=>Math.sqrt(2*Math.max(.02,top-y0)/G)+Math.sqrt(2*Math.max(.02,top-y1)/G)
  const land=(a,b,z,y)=>{on('LeftFoot',a,b,S,y+ANKLE,z);on('RightFoot',a,b,-S,y+ANKLE,z-.03)}
  if(kind==='step'){
    const c=add('StepOver',0,1.9,1.35*quick)
    on('RightFoot',0,c(1.28),-.09,ANKLE,d-.24)
    on('LeftFoot',c(1),9,S,e+ANKLE,L-.09);on('RightFoot',c(1.8),9,-S,e+ANKLE,L+.02)
  }else if(kind==='hop'){
    const c=add('HopOver',.12,.55,.34),up=t,T1=air(tall*.98,h+.60,e+tall*.9)
    add('HopOver',.55,1.13,T1);const down=t;add('HopOver',1.13,1.65,.46)
    on('LeftFoot',0,up,foot.left.x,foot.left.y,foot.left.z);on('RightFoot',0,up,foot.right.x,foot.right.y,foot.right.z)
    land(down,9,L,e);flights.push([up,down])
  }else if(kind==='hurdle'){
    add('Hurdle',0,.27,.15);const up=t,T1=air(tall*1.04,h+.66,e+tall*.96)
    add('Hurdle',.27,.80,T1);const down=t;add('Hurdle',.80,.97,.16)
    on('RightFoot',0,up,-.08,ANKLE,Math.max(.12,foot.lead));land(down,9,L,e);flights.push([up,down])
  }else if(kind==='mount'&&h<.62){
    const c=add('StepUp',0,1.9,1.5*quick)
    on('RightFoot',0,c(.86),-.09,ANKLE,d-.22)
    on('LeftFoot',c(.74),9,S,h+ANKLE,L);on('RightFoot',c(1.3),9,-S,h+ANKLE,L-.02)
  }else{
    // Hands on top, up on the arms, a knee, then the feet.
    const thin=w<.5,grip=thin?mid:d+.13
    let hold=.3,off=.32
    if(h>1.28){const c=add('Scramble',.1,1.5,(.5+.42*h/1.8)*quick);hold=.32;off=.36}
    const u=add('ClimbUp',0,1.0,.56*quick),v=add('ClimbUp',1.0,2.9,.78*quick),x=add('ClimbUp',2.9,4.3,.64*quick)
    const step=thin?mid:Math.min(L,d+.32)
    on('LeftFoot',0,off,foot.left.x,foot.left.y,foot.left.z);on('RightFoot',0,off*.8,foot.right.x,foot.right.y,foot.right.z)
    const free=thin?x(4.25):x(3.3)
    on('LeftHand',hold,free,.21,h+PALM,grip);on('RightHand',hold+.05,free,-.21,h+PALM,grip)
    on('LeftFoot',x(3.05),0,S,h+ANKLE,step);on('RightFoot',x(4.15),0,-S,h+ANKLE,step)
    const [lf,rf]=touch.slice(-2)
    if(e<h-.1){
      const T1=air(h+tall*.80,h+tall*.80+.10,e+tall*.86)
      add('HopOver',.42,.55,.13);const up=t;add('HopOver',.62,1.13,T1);const down=t;add('HopOver',1.13,1.65,.46+.1*clamp(h-e-1,0,1))
      lf.b=rf.b=up;land(down,9,L,e);flights.push([up,down])
    }else{add('ClimbUp',4.3,5.6,.62*quick);lf.b=rf.b=9}
  }
  return {parts,touch,flights,total:t}
}

export function createScaling({rig,model,legs}){
  const {bones,joints,names}=rig,a=[],b=[],limbs={}
  for(const [i,s] of ['Left','Right'].entries()){
    limbs[s+'Foot']={root:legs[i].thigh,bend:legs[i].knee,tip:legs[i].foot,side:i?-1:1,foot:true}
    limbs[s+'Hand']={root:bones[s+'Arm'],bend:bones[s+'ForeArm'],tip:bones[s+'Hand'],side:i?-1:1}
  }
  const straight=legs.map(l=>l.foot.getWorldQuaternion(new Q()).premultiply(model.getWorldQuaternion(new Q()).invert()))
  let job=null,way,back,show,hips,film,paths,shown,before=0,mirror=false,extra=0,wide=0
  const other=n=>mirror?n.replace(/^(Left|Right)/,s=>s==='Left'?'Right':'Left'):n
  // The recorded pose at a moment, melting from one stretch into the next.
  function pose(t){
    const {parts}=show;let i=parts.findIndex(p=>t<p.to);if(i<0)i=parts.length-1
    const at=(p,out)=>rig.sample(p.clip,p.a+(p.b-p.a)*clamp((t-p.from)/(p.to-p.from),-.2,1.2),out,mirror)
    at(parts[i],a)
    const p=parts[i],q=parts[i-1],melt=.16
    if(q&&q.clip!==p.clip&&t<p.from+melt){at(q,b);const k=soft(t,p.from-melt,p.from+melt);a.forEach((r,j)=>r.copy(b[j].slerp(r,k)))}
    const n=parts[i+1]
    if(n&&n.clip!==p.clip&&t>n.from-melt){at(n,b);const k=soft(t,n.from-melt,n.from+melt);a.forEach((r,j)=>r.slerp(b[j],k))}
    joints.forEach((x,j)=>x.quaternion.copy(a[j]))
    model.updateMatrixWorld(true)
  }
  const local=p=>p.clone().sub(job.start).applyQuaternion(back)
  const world=p=>p.clone().applyQuaternion(way).add(job.start)
  const weight=(c,t,ramp)=>soft(t,c.a-ramp,c.a)*(1-soft(t,c.b,c.b+ramp))
  function hipsAt(t){
    const f=clamp(t/STEP,0,hips.length-1),i=Math.min(hips.length-2,Math.floor(f))
    return hips[i].clone().lerp(hips[i+1],f-i)
  }
  // Where the hips have to be for the limbs that carry the body to touch.
  function solve(first){
    const n=Math.ceil(show.total/STEP)+1,raw=[],firm=[]
    for(let i=0;i<n;i++){
      const t=i*STEP;pose(t)
      const hip=local(pos(bones.Hips)),sum=new V();let total=0
      for(const c of show.touch){
        const k=c.limb.endsWith('Hand')?.55:1,w=k*(soft(t,c.a-.05,c.a+.2)*(1-soft(t,c.b-.2,c.b+.05)))
        if(w<.001)continue
        sum.addScaledVector(c.at.clone().sub(local(pos(limbs[c.limb].tip))).add(hip),w);total+=w
      }
      raw.push(total>.001?sum.divideScalar(total):null);firm.push(total)
    }
    // In the air: straight ahead, up and down with gravity.
    for(const [from,to] of show.flights){
      const i=Math.max(0,Math.floor(from/STEP)-1),j=Math.min(n-1,Math.ceil(to/STEP)+2),p=raw[i],q=raw[j],T1=(j-i)*STEP
      for(let k=i+1;k<j;k++){
        const s=(k-i)*STEP,u=s/T1
        raw[k]=p.clone().lerp(q,u);raw[k].y=p.y+((q.y-p.y)/T1+G*T1/2)*s-G*s*s/2;firm[k]=1
      }
    }
    for(let i=0;i<n;i++)if(!raw[i]){let j=i;while(j<n&&!raw[j])j++;const p=raw[i-1]||raw[j],q=raw[j]||p;for(let k=i;k<j;k++){raw[k]=p.clone().lerp(q,soft(k,i-1,j))}}
    // On the ground the hips move smoothly; in the air they keep their fall.
    const flying=i=>show.flights.reduce((k,[f,g])=>Math.max(k,soft(i*STEP,f-.02,f+.12)*(1-soft(i*STEP,g-.12,g+.02))),0)
    hips=raw.map((p,i)=>{
      const m=new V();let s=0
      for(let k=-14;k<=14;k++){const x=raw[clamp(i+k,0,n-1)],w=Math.exp(-k*k/60);m.addScaledVector(x,w);s+=w}
      return m.divideScalar(s).lerp(p,flying(i))
    })
    // The knees take the fall: the further down, the deeper.
    for(const [,down] of show.flights){
      const deep=.02+.11*clamp(job.h-job.end,0,1.9)
      hips.forEach((p,i)=>{const s=i*STEP-down;if(s>-.02)p.y-=deep*soft(s,-.02,.14)*(1-soft(s,.16,.5))})
    }
    // Leave from where the body is.
    const gap=first.clone().sub(hips[0])
    hips.forEach((p,i)=>p.addScaledVector(gap,1-T.MathUtils.smootherstep(i*STEP,0,Math.min(.5,(show.flights[0]?.[0]??9)+.1))))
  }
  const clear=(p,m)=>p.z<job.d-m||p.z>job.d+job.w+m||p.y>job.h+m
  // How far a knee may have to go out to the side before he pushes himself up instead.
  const ROOM=.45
  function put(l,goal,k,keep=true){
    // Bend the way the recording bends.
    const r=pos(l.root),m=pos(l.bend),m0=m.clone(),q=pos(l.tip),line=q.clone().sub(r).normalize()
    const pole=m.sub(r).projectOnPlane(line)
    const habit=new V(l.side*(l.foot?.12:.55),l.foot?.2:-.35,l.foot?1:-.6).applyQuaternion(way).projectOnPlane(line).normalize()
    pole.addScaledVector(habit,Math.max(.02,.12-pole.length()))
    const turn=rot(l.tip)
    // A limb never locks out straight: near its full length it gives way softly.
    const long=pos(l.root).distanceTo(m0)+m0.distanceTo(q),full=goal.distanceTo(r),from=long*.93,give=long*.06
    if(full>from)goal=r.clone().addScaledVector(goal.clone().sub(r).normalize(),from+give*(1-Math.exp((from-full)/give)))
    reach(l.root,l.bend,l.tip,goal,pole,k)
    if(l.foot){l.root.updateMatrixWorld(true);wide=Math.max(wide,openKnee(rig,l.root,l.bend,l.tip,l.side))}
    if(keep)setRot(l.tip,turn)
    l.root.updateMatrixWorld(true)
  }
  function grip(name,t){
    let k=0;const goal=new V(),foot=limbs[name].foot
    for(const c of show.touch){
      if(c.limb!==name)continue
      const w=weight(c,t,foot?.2:.27)
      if(w>k){k=w;goal.copy(c.at)}
    }
    return [k,goal]
  }
  // Lift a passing foot clear of the top, no more than it needs.
  function pass(p,k,name){
    const early=job.kind==='mount'&&name==='LeftFoot'?.2:0
    const near=soft(p.z,job.d-.21-early,job.d-.11-early/2)*(1-soft(p.z,job.d+job.w+.08,job.d+job.w+.18))
    const hanging=p.z<job.d-.05&&job.kind==='climb'
    if(near>0&&!hanging)p.y=Math.max(p.y,lerp(p.y,job.h+ANKLE+.05*(1-k),near))
    if(hanging&&k<.5)p.z=Math.min(p.z,job.d-.13)
    // Up first, then forward.
    if(early)p.z=Math.min(p.z,lerp(job.d-.17,job.d+.6,soft(p.y,job.h-.04,job.h+.16)))
  }
  // The whole figure at one moment, limbs fitted to the obstacle.
  function figure(t){
      const tips={};wide=0
      model.rotation.y=job.angle
      pose(t)
      // Look at the wall, not at the sky.
      const f=rig.live('Head',new V(0,0,1)),high=Math.asin(clamp(f.y,-1,1))-.18
      if(high>0){bones.Neck.rotateX(high*.35);bones.Head.rotateX(high*.6)}
      model.position.add(world(hipsAt(t)).sub(pos(bones.Hips))).y+=extra
      model.updateMatrixWorld(true)
      for(const [name,l] of Object.entries(limbs)){
        const [k,goal]=grip(name,t),free=local(pos(l.tip))
        const p=free.clone().lerp(goal,k)
        // Arrive on a surface from above.
        if(k>0&&k<1&&(goal.y>.3||l.foot&&free.distanceTo(goal)>.08))p.y+=(goal.y>.3?.10:.05)*Math.sin(Math.PI*k)
        if(l.foot)pass(p,k,name)
        tips[name]=p.clone()
        if(p.distanceTo(free)>.002)put(l,world(p),1)
        if(l.foot){
          if(k>.01){const i=l.side>0?0:1,flat=way.clone().multiply(straight[i]);setRot(l.tip,rot(l.tip).slerp(flat,k))}
          // Knees stay outside the wall: open the leg, only as far as needed.
          const knee=()=>local(pos(l.bend))
          if(!clear(knee(),.05)&&knee().y<job.h){
            const from=pos(l.root),axis=pos(l.tip).sub(from).normalize(),q0=l.root.quaternion.clone(),spin=rot(l.root),end=rot(l.tip)
            const swing=v=>{l.root.quaternion.copy(q0);setRot(l.root,new Q().setFromAxisAngle(axis,v).multiply(spin));l.root.updateMatrixWorld(true);return clear(knee(),.05)}
            swing(0);const x0=knee().x;swing(.2);const way=(knee().x-x0)*l.side>0?1:-1
            let hi=0;while(hi<1.2&&!swing(hi*way))hi+=.1
            let lo=Math.max(0,hi-.1);for(let n=0;n<5;n++){const m=(lo+hi)/2;if(swing(m*way))hi=m;else lo=m}
            swing(hi*way)
            setRot(l.tip,end)
          }
        }else{
          const top=p.z>job.d&&p.z<job.d+job.w&&p.y<job.h+PALM
          if(k<=0&&top)put(l,world(p.setY(job.h+PALM)),1)
          // Palm down on the surface, fingers ahead.
          if(k>.01)setRot(l.tip,rot(l.tip).slerp(way.clone().multiply(new Q().setFromAxisAngle(Y,-l.side*1.2)).multiply(rig.rest[names.indexOf(l.side>0?'LeftHand':'RightHand')]),k*.85))
          // A wrist folds back about 70 degrees and no further.
          const fore=pos(l.tip).sub(pos(l.bend)).normalize(),n=l.side>0?'LeftHand':'RightHand',hand=rig.live(n,new V(l.side,0,0))
          const bent=fore.angleTo(hand),most=1.15
          if(bent>most)setRot(l.tip,new Q().slerp(new Q().setFromUnitVectors(hand,fore),1-most/bent).multiply(rot(l.tip)))
        }
        l.tip.updateMatrixWorld(true)
      }
      return tips
  }
  // Work the motion out once, then smooth it over time: no joint may jump.
  function record(){
    const raw=[],ends=[],n=Math.ceil(show.total/FRAME)+1,home=model.position.clone()
    // Kneeling on top: raise the hips by what the knees would sink in. And a foot
    // is drawn up under him only as far as he pushes himself up on his arms.
    for(let pass=job.w>.3?0:1;pass<2;pass++){
      const lift=[]
      for(let i=0;i<n;i++){
        if(i%2&&i<n-1){lift.push(0);continue}
        const at=()=>{model.position.copy(home);figure(i*FRAME);return wide}
        extra=0;at()
        const kneel=Math.max(0,...legs.map(l=>{const p=local(pos(l.knee));return job.w>.3&&p.z>job.d+.03&&p.z<job.d+job.w&&p.y<job.h+.09?Math.min(.16,job.h+.09-p.y):0}))
        // Near what the moment before needed, then up until there is room.
        if(pass&&wide>ROOM){extra=Math.max(0,(lift[i-2]||0)-.05);do{extra+=.03;at()}while(wide>ROOM&&extra<.27)}
        lift.push(Math.max(kneel,extra));extra=0
      }
      for(let i=1;i<n-1;i+=2)lift[i]=(lift[i-1]+lift[i+1])/2
      const most=lift.map((_,i)=>Math.max(...lift.slice(Math.max(0,i-2),i+3)))
      const even=most.map((_,i)=>{let m=0,w=0;for(let k=-4;k<=4;k++){const g=Math.exp(-k*k/6);m+=g*most[clamp(i+k,0,n-1)];w+=g}return m/w})
      hips.forEach((p,i)=>{const f=Math.min(n-1,i*STEP/FRAME),j=Math.floor(f);p.y+=lerp(even[j],even[Math.min(n-1,j+1)],f-j)})
    }
    for(let i=0;i<n;i++){model.position.copy(home);ends.push(figure(i*FRAME));raw.push(joints.map(j=>j.quaternion.clone()))}
    model.position.copy(home)
    const blur=[.06,.24,.4,.24,.06]
    let rows=raw
    for(let pass=0;pass<3;pass++)rows=rows.map((r,i)=>r.map((q,j)=>{
      const sum=[0,0,0,0]
      blur.forEach((w,k)=>{const p=rows[clamp(i+k-2,0,n-1)][j],s=p.dot(q)<0?-w:w;sum[0]+=p.x*s;sum[1]+=p.y*s;sum[2]+=p.z*s;sum[3]+=p.w*s})
      return new Q(...sum).normalize()
    }))
    film=rows
    paths=ends
    for(let pass=0;pass<2;pass++)paths=paths.map((e,i)=>Object.fromEntries(Object.keys(e).map(name=>{
      const p=new V();blur.forEach((w,k)=>p.addScaledVector(paths[clamp(i+k-2,0,n-1)][name],w));return [name,p]
    })))
  }
  return {
    get active(){return !!job},
    // Uses the feet where they are; the obstacle comes from inspectRail.
    begin(vault){
      shown=null;before=0;job=vault;way=new Q().setFromAxisAngle(Y,vault.angle);back=way.clone().invert()
      model.updateMatrixWorld(true)
      const L=local(pos(legs[0].foot)),R=local(pos(legs[1].foot)),first=local(pos(bones.Hips))
      const keep=joints.map(j=>j.quaternion.clone()),turn=model.rotation.y
      // The recordings push off with one particular foot; use the nearer one.
      mirror=vault.kind==='hurdle'?L.z>R.z:false
      const foot={left:L,right:R,lead:Math.max(L.z,R.z)}
      if(vault.kind!=='hurdle')for(const p of [L,R]){p.y=ANKLE;p.z=Math.min(p.z,vault.d-.2)}
      show=plan(vault,rig,foot)
      if(mirror)for(const c of show.touch){c.limb=other(c.limb);c.at.x*=-1}
      model.rotation.y=vault.angle
      solve(first)
        record()
      vault.span=show.total
      vault.path=t=>hipsAt(t)
      joints.forEach((j,i)=>j.quaternion.copy(keep[i]));model.rotation.y=turn;model.updateMatrixWorld(true)
    },
    update(){
      if(!job)return false
      const t=Math.min(job.time,show.total),f=clamp(t/FRAME,0,film.length-1),i=Math.min(film.length-2,Math.floor(f))
      model.rotation.y=job.angle
      joints.forEach((x,j)=>x.quaternion.copy(film[i][j]).slerp(film[i+1][j],f-i))
      model.updateMatrixWorld(true)
      model.position.add(world(hipsAt(t)).sub(pos(bones.Hips)))
      model.updateMatrixWorld(true)
      // What smoothing has loosened is set back on its point.
      for(const [name,l] of Object.entries(limbs)){
        const [k,goal]=grip(name,t),p=paths[i][name].clone().lerp(paths[i+1][name],f-i).lerp(goal,k*k*k)
        if(l.foot)pass(p,k,name)
        put(l,world(p),1)
        if(l.foot)setRot(l.tip,rot(l.tip).slerp(way.clone().multiply(straight[l.side>0?0:1]),k))
        l.tip.updateMatrixWorld(true)
      }
      // No joint turns faster than a quick person can turn it.
      const most=20/57.3*Math.max(1,(job.time-before)*60)
      if(shown)joints.forEach((x,j)=>{const to=x.quaternion.clone();x.quaternion.copy(shown[j]).rotateTowards(to,most)})
      shown=joints.map(x=>x.quaternion.clone());before=job.time
      model.updateMatrixWorld(true)
      return true
    },
    end(){job=null}
  }
}
