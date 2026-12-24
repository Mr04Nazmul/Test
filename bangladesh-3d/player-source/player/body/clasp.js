// Fingers that close on the thing itself. Each one folds joint by joint until its
// own skin lies on the surface, the way a hand does: what touches first stops
// first, the rest of the finger goes on round. The thumb looks for the place
// across from them.
import {Vector3 as V,Quaternion as Q,Matrix4 as M4} from 'three'
const digits=['Index','Middle','Ring','Pinky'],rad=Math.PI/180
const clamp=(x,a,b)=>x<a?a:x>b?b:x

// What can be held. Each gives the distance to its surface, negative inside, for a
// point in its own frame (metres, y along it).
export const solids={
  // A bar, round or squared off, as long as `h` to either side.
  rod:({r,h=9})=>(x,y,z)=>{const a=Math.hypot(x,z)-r,b=Math.abs(y)-h;return a>0&&b>0?Math.hypot(a,b):Math.max(a,b)},
  // A glass: r0 at the foot, r1 at the brim.
  cup:({r0,r1,h})=>{const s=(r1-r0)/(2*h),c=1/Math.hypot(1,s);return (x,y,z)=>{const a=(Math.hypot(x,z)-(r0+r1)/2-s*y)*c,b=Math.abs(y)-h;return a>0&&b>0?Math.hypot(a,b):Math.max(a,b)}},
  ball:({r})=>(x,y,z)=>Math.hypot(x,y,z)-r,
  // Half sizes; `e` rounds the edges.
  box:({x:a,y:b,z:c,e=0})=>(x,y,z)=>{const p=Math.abs(x)-a+e,q=Math.abs(y)-b+e,r=Math.abs(z)-c+e
    return Math.hypot(Math.max(p,0),Math.max(q,0),Math.max(r,0))+Math.min(0,Math.max(p,q,r))-e},
  // The rim of a wheel, from a point on it: y runs along it, x away from the hub.
  ring:({R,r})=>(x,y,z)=>Math.hypot(Math.hypot(x+R,y)-R,z)-r,
  // The top of something wide: y away from it.
  flat:()=>(x,y,z)=>y
}

// The skin of the fingers as points on each bone, taken from the figure in its
// first pose. Only the side that can touch: palm, flanks and tips.
const cache=new WeakMap()
function skinOf(bones,side){
  let mesh=null,root=bones[side+'Hand'];while(root.parent)root=root.parent
  // A head that is a mesh of its own has no hands.
  root.traverse(o=>{if(o.isSkinnedMesh&&!o.geometry.attributes._hair&&o.skeleton.bones.includes(bones[side+'Hand'])&&(!mesh||o.geometry.attributes.position.count>mesh.geometry.attributes.position.count))mesh=o})
  if(!mesh)return null
  let kept=cache.get(mesh.geometry);if(!kept)cache.set(mesh.geometry,kept={})
  if(kept[side])return kept[side]
  const {position:P,skinIndex:I,skinWeight:W}=mesh.geometry.attributes,{bones:B,boneInverses}=mesh.skeleton
  const wanted=new Map();B.forEach((b,i)=>{const m=b.name.match(new RegExp(side+'Hand(?:(Index|Middle|Ring|Pinky|Thumb)([123]))?$'));if(m)wanted.set(i,m[1]?m[1]+m[2]:'palm')})
  const out={},seen=new Set(),v=new V()
  for(let i=0;i<P.count;i++){
    let k=0;for(let c=1;c<4;c++)if(W.getComponent(i,c)>W.getComponent(i,k))k=c
    const name=wanted.get(I.getComponent(i,k));if(!name||W.getComponent(i,k)<(name.startsWith('Thumb')?.3:.45))continue
    v.fromBufferAttribute(P,i);const key=`${Math.round(v.x*2e3)},${Math.round(v.y*2e3)},${Math.round(v.z*2e3)}`
    if(seen.has(key))continue;seen.add(key)
    v.applyMatrix4(mesh.bindMatrix);const own=v.clone().applyMatrix4(boneInverses[I.getComponent(i,k)])
    // At the root of the thumb the skin goes with several bones at once.
    if(name.startsWith('Thumb')){
      const parts=[];let sum=0
      for(let c=0;c<4;c++){const w=W.getComponent(i,c),at=wanted.get(I.getComponent(i,c));if(w>.02&&at&&(at==='palm'||at.startsWith('Thumb'))){parts.push([at==='palm'?-1:+at[5]-1,w,v.clone().applyMatrix4(boneInverses[I.getComponent(i,c)])]);sum+=w}}
      if(parts.length>1){for(const x of parts)x[1]/=sum;own.parts=parts}
    }
    ;(out[name]??=[]).push(own)
  }
  return kept[side]=out
}

// hand: what createHand measured. Everything here is in the frame of the hand.
export function createClasp(bones,side,{hand,palm,thumb,rest}){
  const skin=skinOf(bones,side);if(!skin?.Index3||!skin.palm)return null
  const chain=d=>rest.filter(r=>r[1]===d).map(([bone,,,q,hinge])=>({bone,q,hinge,at:bone.position.clone()}))
  const fingers=Object.fromEntries([...digits,'Thumb'].map(d=>{
    const c=chain(d)
    return [d,{c,skin:c.map((_,i)=>thin(skin[d+(i+1)]||[],d==='Thumb'&&i<2?[26,44][i]:22))}]
  }))
  // A few points well spread over the part do as well as all of them.
  function thin(points,n){
    if(points.length<=n)return points
    const out=[points[0]],far=points.map(p=>p.distanceTo(points[0]))
    while(out.length<n){let k=0;far.forEach((d,i)=>{if(d>far[k])k=i});out.push(points[k]);points.forEach((p,i)=>far[i]=Math.min(far[i],p.distanceTo(points[k])))}
    return out
  }
  const flat=thin(skin.palm.filter(p=>p.dot(palm)>.004),40)
  // The hollow of the hand, for fingertips that come all the way round.
  const hollow=(p,f)=>p.y<f.c[0].at.y-.004&&p.y>.02?p.dot(palm)-.013:9
  const m=[new M4(),new M4(),new M4()],q=new Q(),one=new V(1,1,1),t=new V(),p=new V()
  // The palm and the roots of the open fingers: what comes to rest first.
  let roots
  // Angles at the joints of a finger: bend, bend, bend and how far it is spread.
  function put(f,a,spread=0){
    f.c.forEach((j,i)=>{
      q.copy(j.q).multiply(turn.setFromAxisAngle(j.hinge,a[i]))
      if(!i&&spread)q.premultiply(turn.setFromAxisAngle(palm,spread))
      m[i].compose(t.copy(j.at),q,one);if(i)m[i].premultiply(m[i-1])
    })
  }
  const turn=new Q()
  const touch=(f,i,sdf,self=true)=>{let d=9;for(const v of f.skin[i]){p.copy(v).applyMatrix4(m[i]);d=Math.min(d,sdf(p));if(self&&i)d=Math.min(d,hollow(p,f))}return d}
  roots=[...flat,...digits.flatMap(d=>{const f=fingers[d];put(f,[-.12,.04,.03]);return f.skin[0].map(v=>v.clone().applyMatrix4(m[0])).filter(v=>v.dot(palm)>.004)})]
  // How far each joint of a finger may go, and how they go together.
  const limit=[88*rad,104*rad,72*rad],paces=[[.74,1,.66],[.45,1,.66],[1.1,1,.5]]
  // The flesh at the root of a finger gives way a few millimetres.
  const soft=.0032
  function fold(name,sdf,{open=-.12,slack=.0012,spread=0,ease=1,self=true}={},pace=paces[0]){
    const f=fingers[name],a=[open,.04,.03],stop=[false,false,false]
    const inside=i=>{put(f,a,spread);let d=9;for(let k=i;k<3;k++)d=Math.min(d,touch(f,k,sdf,self)+(k?0:soft));return d}
    let n=0
    for(let step=4*rad;step>.4*rad;step/=2){
      stop.fill(false)
      while(stop.includes(false)&&n++<140){
        let moved=false
        for(let i=0;i<3;i++){
          if(stop[i])continue
          const was=a[i],most=limit[i]*(i?1:ease)
          a[i]=Math.min(most,was+step*pace[i])
          if(a[i]===was){stop[i]=true;continue}
          // A joint stops when anything beyond it would go into the thing.
          if(inside(i)<-slack){a[i]=was;stop[i]=true}else moved=true
        }
        if(!moved)break
      }
    }
    return a
  }
  // The thumb: how far it stands across the palm and out from it, and its two bends.
  const T=fingers.Thumb
  const swing=new Q(),lift=new Q(),y=new V(0,1,0)
  function putThumb([across,out,b,c]){
    T.c.forEach((j,i)=>{
      if(i===0){
        q.copy(j.q)
        swing.setFromAxisAngle(palm,-across*sign);lift.setFromAxisAngle(y,out*sign)
        q.premultiply(swing).premultiply(lift)
      }else q.copy(j.q).multiply(turn.setFromAxisAngle(j.hinge,i===1?b:c))
      m[i].compose(t.copy(j.at),q,one);if(i)m[i].premultiply(m[i-1])
    })
  }
  const sign=side==='Left'?1:-1,thumbward=thumb.clone()
  const bit=new V(),sum=new V()
  const onThumb=(v,i)=>{
    if(!v.parts)return p.copy(v).applyMatrix4(m[i])
    sum.set(0,0,0);for(const [j,w,at] of v.parts){bit.copy(at);if(j>=0)bit.applyMatrix4(m[j]);sum.addScaledVector(bit,w)}
    return p.copy(sum)
  }
  // Middle of the pad of the last joint, and the way it looks.
  const tip=T.skin[2].reduce((b,v)=>v.y>b.y?v:b)
  const pad=(()=>{const inn=new V().crossVectors(T.c[2].hinge,y).normalize(),near=T.skin[2].filter(v=>v.y>tip.y*.45&&v.y<tip.y*.9)
    const s=near.reduce((b,v)=>v.dot(inn)>b.dot(inn)?v:b,near[0]||tip);return {at:s.clone(),face:inn}})()
  const low=[-.6,-.55,-.08,-.12],high=[1.05,1.5,.95,1.0]
  // `want.from` is the side it comes from: its pad goes to the first surface met there.
  function thumbTo(sdf,like,want,others){
    const line=new V(),off=new V()
    const fleshy=v=>{let d=9;for(const [a,b,r] of others){line.subVectors(b,a);const u=clamp(off.subVectors(v,a).dot(line)/line.lengthSq(),0,1);d=Math.min(d,off.addScaledVector(line,-u).length()-r)}return d}
    const both=v=>Math.min(sdf(v),fleshy(v))
    let goal=want.at
    if(want.from){goal=want.from.clone();const d=want.to.clone().sub(goal).normalize();for(let i=0;i<60;i++){const s=both(goal);if(s<.0005)break;goal.addScaledVector(d,s)}}
    const at=new V(),face=new V()
    const price=a=>{
      putThumb(a)
      let c=0
      for(let i=0;i<3;i++)for(const v of T.skin[i]){
        onThumb(v,i);const s=i?both(p):sdf(p)
        if(s<-.0008)c+=(s*1e3+.8)**2*(i?1:.6)
        // Never between the palm and what it holds.
        if(i){const deep=.017-p.dot(palm),z=p.dot(thumbward);if(deep>0&&z<.026&&p.y>.03)c+=(Math.min(deep,(.026-z),.02)*1e3)**2*.5}
      }
      at.copy(pad.at).applyMatrix4(m[2]);const d=both(at)*1e3
      c+=Math.min(d*d,100+Math.abs(d))*.5
      if(goal){const w=at.distanceTo(goal)*1e3;c+=w*w*(want.hard??.03)}
      // The pad looks at what it presses on.
      face.copy(pad.face).transformDirection(m[2])
      const e=.004,g=t.set(both(p.set(at.x+e,at.y,at.z))-both(p.set(at.x-e,at.y,at.z)),both(p.set(at.x,at.y+e,at.z))-both(p.set(at.x,at.y-e,at.z)),both(p.set(at.x,at.y,at.z+e))-both(p.set(at.x,at.y,at.z-e))).normalize()
      c+=(1+face.dot(g))**2*6
      for(let i=0;i<4;i++)c+=((a[i]-like[i])/(i<2?.5:.45))**2*(want.calm??1)
      return c
    }
    // Look round roughly first: a thumb that starts inside the thing would stay there.
    const starts=[like]
    for(const x of [-.4,0,.45,.8])for(const o of [-.2,.3,.8,1.25])for(const b of [.12,.55])starts.push([x,o,b,b])
    let best=like,cost=1e9
    for(const [,start] of starts.map(a=>[price(a),a]).sort((a,b)=>a[0]-b[0]).slice(0,3)){
      let a=start.slice(),now=price(a)
      for(let step=.28;step>.008;step*=.55)for(let round=0;round<4;round++){
        let better=false
        for(let i=0;i<4;i++)for(const s of [step,-step]){
          const was=a[i];a[i]=clamp(was+s,low[i],high[i]);const c=price(a)
          if(c<now-1e-4){now=c;better=true}else a[i]=was
        }
        if(!better)break
      }
      if(now<cost){cost=now;best=a}
    }
    return best
  }
  // The bent fingers as rounded bars, so that the thumb lies on them and not in them.
  function flesh(pose){
    const out=[]
    for(const d of ['Index','Middle','Ring']){
      const f=fingers[d];put(f,pose[d].a,pose[d].spread)
      const at=f.c.map((_,i)=>new V().setFromMatrixPosition(m[i]));at.push(f.skin[2].reduce((b,v)=>v.y>b.y?v:b).clone().multiplyScalar(.75).applyMatrix4(m[2]))
      for(let i=0;i<3;i++)out.push([at[i],at[i+1],i?.0078:.0085])
    }
    return out
  }
  return {
    fingers,skin,flat,put,putThumb,m,pad,fold,thumbTo,flesh,sign,
    // How far from the middle of the thing the palm has to be, `y` up the hand,
    // so that it just rests on it. sdf0: the thing with its middle at the origin.
    rest(make){
      const near=roots,deep=d=>{const sdf=make(d);let s=9;for(const v of near)s=Math.min(s,sdf(v));return s<-.0015}
      let hi=.32;while(hi>-.02&&!deep(hi-.003))hi-=.003
      let lo=hi-.003
      for(let n=0;n<8;n++){const d=(lo+hi)/2;if(deep(d))lo=d;else hi=d}
      return hi
    },
    // The closest of a few ways to bend: knuckle first, or the middle joint first.
    snug(d,sdf,spec){
      let best=null,least=1e9
      for(const pace of paces){
        const a=fold(d,sdf,spec,pace),f=fingers[d];put(f,a)
        const n=[0,1,2].reduce((n,i)=>n+Math.min(.02,Math.max(0,touch(f,i,sdf,false)))*1e3,0)+(pace===paces[0]?0:1.5)
        if(n<least){least=n;best=a}
      }
      return best
    },
    apart:(d,{a,spread},sdf)=>{const f=fingers[d];put(f,a,spread);let n=9;f.skin.forEach((l,i)=>{for(const v of l)n=Math.min(n,sdf(p.copy(v).applyMatrix4(m[i])))});return n},
    // What the parts of the fingers leave free, in millimetres.
    // The least room any finger has to what is behind the thing.
    thumbRoom:(pose,behind)=>{putThumb(pose.Thumb);return Math.min(...T.skin.map((l,i)=>l.reduce((k,v)=>Math.min(k,behind(onThumb(v,i))),9)))},
    room:(pose,behind)=>digits.reduce((n,d)=>{const f=fingers[d];put(f,pose[d].a,pose[d].spread);return Math.min(n,...f.skin.map((l,i)=>l.reduce((k,v)=>Math.min(k,behind(p.copy(v).applyMatrix4(m[i]))),9)))},9),
    loose:(pose,sdf)=>digits.reduce((n,d)=>{const f=fingers[d];put(f,pose[d].a,pose[d].spread);return n+f.skin.reduce((n,l,i)=>n+Math.min(15,Math.max(0,1e3*l.reduce((k,v)=>Math.min(k,sdf(p.copy(v).applyMatrix4(m[i]))),9))),0)},0),
    // Bones as solved.
    apply(pose,w=1){
      for(const d of digits){const f=fingers[d];f.c.forEach((j,i)=>{
        q.copy(j.q).multiply(turn.setFromAxisAngle(j.hinge,pose[d].a[i]))
        if(!i&&pose[d].spread)q.premultiply(turn.setFromAxisAngle(palm,pose[d].spread))
        j.bone.quaternion.slerp(q,w)})}
      T.c.forEach((j,i)=>{
        q.copy(j.q)
        if(!i){swing.setFromAxisAngle(palm,-pose.Thumb[0]*sign);lift.setFromAxisAngle(y,pose.Thumb[1]*sign);q.premultiply(swing).premultiply(lift)}
        else q.multiply(turn.setFromAxisAngle(j.hinge,pose.Thumb[i+1]))
        j.bone.quaternion.slerp(q,w)
      })
    }
  }
}
