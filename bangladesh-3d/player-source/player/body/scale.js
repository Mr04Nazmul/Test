// Getting over fences and up on walls: the hips follow a path over the
// obstacle, hands and feet hold real points of it, and the limbs are solved
// between the two.
import * as T from 'three'
import {reach,pos,setRot} from './reach.js'
const V=T.Vector3,Q=T.Quaternion,X=new V(1,0,0),Y=new V(0,1,0),{smootherstep:ease,clamp}=T.MathUtils

// Smooth, never overshooting curve through [time, ...values] keys.
export function track(keys){
  const n=keys.length,dims=keys[0].length-1
  const slope=keys.map(()=>Array(dims).fill(0))
  for(let k=0;k<dims;k++)for(let i=1;i<n-1;i++){
    const a=(keys[i][k+1]-keys[i-1][k+1])/(keys[i][0]-keys[i-1][0]),b=(keys[i+1][k+1]-keys[i][k+1])/(keys[i+1][0]-keys[i][0])
    if(a*b>0)slope[i][k]=2*a*b/(a+b)
  }
  return t=>{
    if(t<=keys[0][0])return keys[0].slice(1)
    if(t>=keys[n-1][0])return keys[n-1].slice(1)
    let i=0;while(t>keys[i+1][0])i++
    const h=keys[i+1][0]-keys[i][0],u=(t-keys[i][0])/h,u2=u*u,u3=u2*u
    return slope[i].map((m,k)=>(2*u3-3*u2+1)*keys[i][k+1]+(u3-2*u2+u)*h*m+(3*u2-2*u3)*keys[i+1][k+1]+(u3-u2)*h*slope[i+1][k])
  }
}
// Keys are [time, ahead, height, side]; side is positive to the left.
function plan({kind,d,w,h,length:L,end:e,fast},H,l,r){
  const m=d+w/2,b=d+w,S=.10
  const stay=(f,t)=>[[0,f[0],f[1],f[2]],[t,f[0],f[1],f[2]]]
  if(kind==='step')return {
    hips:[[0,0,H,0],[.22,d-.20,H-.03,-.02],[.45,m-.02,H+.05+.12*h,0],[.72,b+.20,Math.max(e+H-.08,.5*H),.02],[1,L,e+H,0]],
    right:[...stay(r,.06),[.24,d-.16,h*.8+.10,-.13],[.36,m,h+.13,-.12],[.47,b+.16,h*.6+.04,-.10],[.57,b+.28,e,-S],[1,b+.28,e,-S]],
    left:[...stay(l,.44),[.60,d-.14,h*.9+.10,.13],[.72,m,h+.14,.12],[.84,b+.22,h*.5+.05,.10],[.95,L+.03,e,S],[1,L+.03,e,S]],
    pitch:[[0,0],[.3,.14],[.6,.16],[1,0]],hands:null}
  if(kind==='scale')return {
    // Too high to swing over: jump to the top, pull up, sit astride, hang down.
    hips:[[0,0,H,0],[.09,d-.34,H-.20,0],[.19,d-.29,H+.14,0],[.36,d-.24,h-.18,0],[.47,d-.16,h+.16,.02],[.58,m-.02,h+.24,.05],[.70,m+.08,h+.20,.03],[.81,b+.24,Math.max(h-.28,e+H*.8),.02],[.91,L-.04,e+H-.20,0],[1,L,e+H,0]],
    right:[...stay(r,.12),[.25,d-.10,h*.34,-.14],[.36,d-.09,h*.52,-.16],[.48,d-.12,h*.92,-.32],[.56,m,h+.13,-.40],[.65,b+.14,h*.66,-.28],[.78,b+.13,h*.40+e*.6,-.14],[.88,L-.04,e,-S],[1,L-.04,e,-S]],
    left:[...stay(l,.13),[.30,d-.09,h*.42,.13],[.44,d-.09,h*.60,.13],[.60,d-.10,h*.80,.22],[.68,d-.02,h+.12,.38],[.735,b+.06,h+.10,.36],[.82,b+.15,h*.5+e*.5,.18],[.90,L+.03,e,S],[1,L+.03,e,S]],
    pitch:[[0,0],[.09,.25],[.19,.05],[.36,.20],[.50,.72],[.62,.74],[.74,.52],[.90,.34],[1,0]],
    hands:{left:[m,h,.27,.08,.17,.66,.76],right:[m,h,-.23,.08,.17,.46,.54]}}
  if(kind==='over'){
    const tall=false,top=Math.max(h+(fast?.34:.23),H-.03),k=tall?.16:0
    return {
      hips:[[0,0,H,0],[.13,d-.36,H-.20,0],...(tall?[[.24,d-.30,H+.16,0],[.40,d-.22,h-.12,0]]:[]),[.36+k,d-.14,top-.03,.03],[.52+k*.8,m,top+.02,.04],[.74+k*.4,b+.22,Math.min(top-.05,e+H+.10),.03],[.90,L-.05,e+H-.17,0],[1,L,e+H,0]],
      right:[...stay(r,fast?.05:.17),...(tall?[[.32,d-.10,h*.42,-.14]]:[]),[.36+k,d-.20,h*.72,-.34],[.46+k,m-.02,h+.12,-.42],[.58+k*.7,b+.16,h*.62+e*.38,-.32],[.76+k*.4,b+.30,e,-.13],[1,b+.30,e,-S]],
      left:[...stay(l,fast?.17:.22),...(tall?[[.38,d-.10,h*.52,.14]]:[]),[.48+k,d-.22,h*.58,.16],[.60+k*.8,d-.12,h+.10,.36],[.69+k*.7,m+.02,h+.13,.40],[.80+k*.4,b+.20,h*.5+e*.5,.24],[.94,L+.03,e,S],[1,L+.03,e,S]],
      pitch:[[0,0],[.13,.32],[.36+k,.86],[.54+k*.8,.78],[.78,.34],[.90,.30],[1,0]],
      hands:{left:[m,h,.27,.08,.14+k*.2,.66+k*.6,.78+k*.4],right:[m,h,-.21,.08,.14+k*.2,.40+k,.50+k]}}
  }
  if(kind==='mount')return {
    hips:[[0,0,H,0],[.22,d-.26,H-.08,-.02],[.46,d-.02,H+.06+.25*h,-.03],[.74,d+.20,e+H-.10,0],[1,L,e+H,0]],
    right:[...stay(r,.06),[.22,d-.18,h*.8+.12,-.12],[.32,d+.02,h+.10,-.11],[.42,d+.17,h,-S],[1,d+.17,h,-S]],
    left:[...stay(l,.46),[.62,d-.16,h*.8+.10,.12],[.76,d+.06,h+.12,.11],[.90,L+.03,h,S],[1,L+.03,h,S]],
    pitch:[[0,0],[.25,.24],[.46,.42],[.74,.18],[1,0]],hands:null}
  const tall=kind==='haul',k=tall?.14:0
  return {
    hips:[[0,0,H,0],[.13,d-.36,H-.22,0],...(tall?[[.24,d-.32,H+.16,0]]:[]),[.36+k,d-.20,h+.16,.02],[.54+k*.8,d-.06,h+.44,.03],[.78+k*.3,d+.16,h+H-.24,.01],[1,L,h+H,0]],
    right:[...stay(r,.17),...(tall?[[.30,d-.09,h*.38,-.13]]:[]),[.36+k,d-.12,h*.62,-.18],[.47+k,d-.06,h+.11,-.22],[.56+k*.8,d+.15,h,-.13],[1,d+.15,h,-S]],
    left:[...stay(l,.20),...(tall?[[.38,d-.09,h*.48,.13]]:[]),[.46+k,d-.12,h*.5,.13],[.66+k*.6,d-.15,h*.92,.14],[.78+k*.4,d+.02,h+.11,.12],[.90,L+.02,h,S],[1,L+.02,h,S]],
    pitch:[[0,0],[.13,.30],[.36+k,.72],[.56+k*.8,.92],[.78+k*.3,.55],[1,0]],
    hands:{left:[d+.10,h,.25,.08,.14+k*.3,.62+k*.6,.76+k*.4],right:[d+.10,h,-.25,.08,.14+k*.3,.58+k*.6,.72+k*.4]}}
}

export function createScaling({rig,model,group,legs}){
  const {bones,joints,rest,names}=rig,base=[],hand=s=>rest[names.indexOf(s+'Hand')]
  let job=null,paths=null,hold=null
  const flat=legs.map(l=>l.foot.getWorldQuaternion(new Q()).premultiply(model.getWorldQuaternion(new Q()).invert()))
  return {
    get active(){return !!job},
    // Uses the feet where they are; the obstacle comes from inspectRail.
    begin(vault){
      job=vault
      model.updateMatrixWorld(true)
      const way=new Q().setFromAxisAngle(Y,vault.angle),back=way.clone().invert()
      const ankle=.075
      const own=legs.map(l=>{const p=pos(l.foot).sub(vault.start).applyQuaternion(back);return [p.z,p.y-ankle,p.x]})
      const hip=pos(bones.Hips).sub(vault.start).applyQuaternion(back)
      const [l,r]=own,p=plan(vault,rig.tall*.985,l,r)
      p.hips[0]=[0,hip.z,hip.y,hip.x]
      paths={hips:track(p.hips),left:track(p.left),right:track(p.right),pitch:track(p.pitch),hands:p.hands}
      hold={way,back,ankle}
      rig.sample('Bench',6.8,base)
    },
    update(){
      if(!job)return false
      const u=clamp(job.time/job.span,0,1),{way,back,ankle}=hold
      const at=([z,y,x])=>new V(x,y,z).applyQuaternion(way).add(job.start)
      const dir=(x,y,z)=>new V(x,y,z).applyQuaternion(way)
      model.rotation.y=job.angle
      joints.forEach((b,i)=>b.quaternion.copy(base[i]))
      const [pitch]=paths.pitch(u)
      bones.Hips.rotateX(pitch*.42);bones.Spine.rotateX(pitch*.24);bones.Spine1.rotateX(pitch*.20);bones.Spine2.rotateX(pitch*.14)
      bones.Neck.rotateX(-pitch*.25);bones.Head.rotateX(-pitch*.38)
      model.updateMatrixWorld(true)
      model.position.add(at(paths.hips(u)).sub(pos(bones.Hips)))
      model.updateMatrixWorld(true)
      for(const [i,side,s] of [[0,'Left',1],[1,'Right',-1]]){
        const leg=legs[i],path=paths[i?'right':'left'],a=path(u),b=path(Math.min(1,u+.02))
        const rise=(b[1]-a[1]),free=ease(Math.hypot(b[0]-a[0],rise,b[2]-a[2]),.004,.03)
        const goal=at(a);goal.y+=ankle+.035*free
        const thigh=pos(leg.thigh),wide=clamp((a[2]*s-.12)*3,0,1)
        // Keep the shin off the obstacle: first by turning the knee outwards,
        // then by lifting the foot. Both only as far as is needed.
        const {d,w,h}=job,bend=(open,lift)=>{
          reach(leg.thigh,leg.knee,leg.foot,goal.clone().setY(goal.y+lift),dir(s*(.12+.9*wide+3*open),.25*(1-open),1-.9*open))
          leg.thigh.updateMatrixWorld(true)
          const k=pos(leg.knee).sub(job.start).applyQuaternion(back)
          return k.z<d-.055||k.z>d+w+.055||k.y>h+.05
        }
        const least=test=>{let lo=0,hi=1;for(let n=0;n<7;n++){const mid=(lo+hi)/2;if(test(mid))hi=mid;else lo=mid}return hi}
        if(!bend(0,0)){
          if(bend(1,0))bend(least(v=>bend(v,0)),0)
          else if(bend(0,.3))bend(0,.3*least(v=>bend(0,.3*v)))
          else bend(1,.3*least(v=>bend(1,.3*v)))
        }
        // Toes hang while the foot is in the air and turn out as the leg goes wide.
        setRot(leg.foot,new Q().setFromAxisAngle(dir(1,0,0),free*(rise>0?.55:.28)).multiply(new Q().setFromAxisAngle(Y,s*.5*wide)).multiply(way).multiply(flat[i]))
        leg.foot.updateMatrixWorld(true)
      }
      for(const [side,s] of [['left',1],['right',-1]]){
        const S=s>0?'Left':'Right',arm=bones[S+'Arm'],fore=bones[S+'ForeArm'],h=bones[S+'Hand'],grip=paths.hands?.[side]
        if(grip){
          const [x,y,z,from,on,off,gone]=grip,w=ease(u,from-.08,on)*(1-ease(u,off,gone))
          if(w>.001){
            const goal=at([x-.05,y+.045,z])
            // Come down on the top from above instead of through the edge.
            goal.y+=.16*(1-w)
            reach(arm,fore,h,goal,dir(s*.9,.15,-.75),w)
            const lay=new Q().multiply(way).multiply(new Q().setFromAxisAngle(Y,-s*1.25)).multiply(hand(S))
            const now=h.getWorldQuaternion(new Q());setRot(h,now.slerp(lay,w));h.updateMatrixWorld(true)
          }
          const out=ease(u,off,gone)*(1-ease(u,.9,1))
          if(out>.001)reach(arm,fore,h,pos(arm).add(dir(s*.34,-.30,.20)),dir(s*.4,-.6,-.8),out*.7)
        }else{
          // Arms open for balance, against the leg that lifts.
          const o=Math.sin(Math.PI*u),swing=.16*Math.sin(2*Math.PI*u)*-s
          reach(arm,fore,h,pos(arm).add(dir(s*.24,-.42,.12+swing)),dir(s*.4,-.5,-.9),o*.8)
        }
      }
      return true
    },
    end(){job=null}
  }
}
