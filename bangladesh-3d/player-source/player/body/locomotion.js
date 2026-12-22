// Walking and running by motion matching. The takes of one recorded man stay
// whole, with his own starts, stops and turns. Several times a second the game
// looks for the moment in them whose feet are where ours are now and whose next
// second goes where the player wants to go, and carries on from there.
import * as T from 'three'
import url from './locomotion.bin?url'
const V=T.Vector3,Q=T.Quaternion,{clamp,damp}=T.MathUtils
let pack
export async function loadLocomotion(){
  if(pack)return pack
  const buffer=await (await fetch(url)).arrayBuffer(),size=new DataView(buffer).getUint32(0,true)
  const head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
  head.data=new Int16Array(buffer.slice(4+size));head.width=7+4*head.joints.length
  return pack=index(head)
}
const AHEAD=[8,16,28] // frames: about a quarter, half and nearly a whole second
const SIZE=26
// How much of the swagger each part takes on.
const STYLE={arms:.35,trunk:.95,head:.35,open:.11,roll:.25}
// Weights of the parts of a match, over their own spread in the recordings.
const parts=[[0,6,1],[6,12,.8],[12,14,1.5],[14,20,1.3],[20,26,1.5]]

function index(pack){
  const {data,width,joints,takes,fps}=pack,at=n=>7+4*joints.indexOf(n)
  const total=takes.reduce((n,t)=>n+t.n,0),features=pack.features=new Float32Array(total*SIZE)
  const frames=pack.frames=[],q=new Q(),v=new V()
  takes.forEach((take,k)=>{
    take.first=frames.length
    const row=i=>take.at+clamp(i,0,take.n-1)*width
    // Where the root is, carrying on as it was beyond the end of the take.
    const root=i=>{
      const e=take.n-1,p=row(i),r=[data[p+4]/1024,data[p+5]/1024,data[p+6]/4096]
      if(i>e){const o=row(e-4),m=(i-e)/4;r[0]+=(r[0]-data[o+4]/1024)*m;r[1]+=(r[1]-data[o+5]/1024)*m}
      return r
    }
    const foot=(i,s)=>{
      const p=row(i),o=new V(data[p]/8192,data[p+1]/8192,data[p+2]/8192)
      for(const [n,x,y] of [['Hips',s==='Left'?.1:-.1,-.03],[s+'UpLeg',0,-.48],[s+'Leg',0,-.49]]){const a=p+at(n);o.add(v.set(x,y,0).applyQuaternion(q.set(data[a],data[a+1],data[a+2],data[a+3]).normalize()))}
      return o
    }
    const feet=['Left','Right'].map(s=>Array.from({length:take.n},(_,i)=>foot(i,s)))
    // Where in a stride each moment is: 0 as the left foot passes under the
    // hips on the ground, a half as the right one does.
    const marks=[]
    for(let i=1;i<take.n;i++)feet.forEach((l,k)=>{
      const z=n=>l[n].z-data[row(n)+2]/8192
      if(z(i-1)>0&&z(i)<=0&&data[row(i)+3]>>k&1&&(!marks.length||marks.at(-1).k!==k))marks.push({i:i-1+z(i-1)/(z(i-1)-z(i)),k})
    })
    marks.forEach((m,n)=>{m.u=n?marks[n-1].u+.5:m.k*.5})
    const beat=i=>{
      if(marks.length<2)return i/fps
      let n=marks.findIndex(m=>m.i>i);n=n<0?marks.length-1:Math.max(1,n)
      const a=marks[n-1],b=marks[n];return a.u+(i-a.i)/(b.i-a.i)*(b.u-a.u)
    }
    for(let i=0;i<take.n;i++){
      const f=frames.length*SIZE,[x,z,a]=root(i),c=Math.cos(a),s=Math.sin(a)
      const local=(X,Z)=>[X*c-Z*s,X*s+Z*c]
      const w0=root(Math.max(0,i-1)),w1=root(i+1),dt=(i?2:1)/fps
      const vel=local((w1[0]-w0[0])/dt,(w1[1]-w0[1])/dt)
      feet.forEach((l,k)=>{
        features.set([l[i].x,l[i].y,l[i].z],f+3*k)
        const a=l[Math.max(0,i-1)],b=l[Math.min(take.n-1,i+1)],n=(Math.min(take.n-1,i+1)-Math.max(0,i-1))/fps
        // Speed over the ground: a planted foot has none.
        features.set([(b.x-a.x)/n+vel[0],(b.y-a.y)/n,(b.z-a.z)/n+vel[1]],f+6+3*k)
      })
      features.set(vel,f+12)
      AHEAD.forEach((n,k)=>{
        const r=root(i+n);features.set(local(r[0]-x,r[1]-z),f+14+2*k)
        features.set([Math.sin(r[2]-a),Math.cos(r[2]-a)],f+20+2*k)
      })
      frames.push({take:k,i,beat:beat(i),speed:Math.hypot(...vel),free:i<take.n-9})
    }
  })
  const mean=pack.mean=new Float32Array(SIZE),scale=pack.scale=new Float32Array(SIZE)
  for(const [from,to,weight] of parts){
    let spread=0
    for(let d=from;d<to;d++){
      for(let i=0;i<total;i++)mean[d]+=features[i*SIZE+d]/total
      for(let i=0;i<total;i++)spread+=(features[i*SIZE+d]-mean[d])**2/total/(to-from)
    }
    for(let d=from;d<to;d++)scale[d]=weight/Math.sqrt(spread*(to-from))
  }
  for(let i=0;i<total;i++)for(let d=0;d<SIZE;d++)features[i*SIZE+d]=(features[i*SIZE+d]-mean[d])*scale[d]
  return pack
}
// A mirrored moment: left and right change places.
const swap=[3,4,5,0,1,2,9,10,11,6,7,8,12,13,14,15,16,17,18,19,20,21,22,23,24,25]
const sign=[-1,1,1,-1,1,1,-1,1,1,-1,1,1,-1,1,-1,1,-1,1,-1,1,-1,1,-1,1,-1,1]

export function createLocomotion(rig,pack,legs,floor){
  const {data,width,takes,frames,features,mean,scale,fps}=pack
  const joints=rig.joints,n=joints.length,hips=rig.bones.Hips
  const raw=joints.map(()=>new Q()),pose=joints.map(()=>new Q()),offset=joints.map(()=>new Q())
  const a=new Q(),b=new Q(),place=new V(),shift=new V(),spot=new V(),one=new Q(),spare=new V()
  const seen=new Float32Array(frames.length).fill(-99)
  const toes=[0,0]
  let time=0,sunk=0,sink=0,now=0,mirror=false,clock=0,fade=1,weight=0,rate=1,last=null,jumps=0
  const query=new Float32Array(SIZE),flipped=new Float32Array(SIZE),plain=new Float32Array(SIZE)
  // Hip height over the floor that puts this figure's own soles on it.
  const unit=hips.parent.getWorldScale(new V()).y,ground=hips.parent.worldToLocal(new V(0,floor,0)).y
  let lift=null
  lift=takes.map(t=>rig.height(t,(i,out)=>read(t.first+i,false,out),pack,legs))
  function read(frame,mirrored,out){
    const f=frames[Math.min(frames.length-1,Math.floor(frame))],t=takes[f.take],i=Math.min(t.n-1,frame-t.first),j=Math.min(t.n-1,Math.floor(i)+1),u=i-Math.floor(i)
    const p=t.at+Math.floor(i)*width,o=t.at+j*width
    rig.arrange((m,q)=>{
      const k=7+4*m
      q.set(data[p+k],data[p+k+1],data[p+k+2],data[p+k+3]).normalize()
      return q.slerp(b.set(data[o+k],data[o+k+1],data[o+k+2],data[o+k+3]).normalize(),u)
    },out,mirrored,lift&&swagger>.001?manner:null)
    const mix=k=>T.MathUtils.lerp(data[p+k],data[o+k],u)/8192
    spot.set(mix(0)*(mirrored?-1:1)*rig.leg,mix(1)*rig.leg+(lift?.[f.take]?T.MathUtils.lerp(lift[f.take][Math.floor(i)],lift[f.take][j],u):0),mix(2)*rig.leg)
    return out
  }
  // The upper body walks with a manner of its own, step after step in time
  // with the legs.
  const own=joints.map((_,j)=>{const n=pack.joints[j];return /Arm|Hand/.test(n)?STYLE.arms:/Spine|Shoulder/.test(n)?STYLE.trunk:/Neck|Head/.test(n)?STYLE.head:0})
  const ahead=new V(0,0,1),sideways=new V(1,0,0)
  const limb=joints.map((_,j)=>{
    const [,side,part]=pack.joints[j].match(/^(Left|Right)(Arm|ForeArm|Hand)$/)||[];if(!part)return null
    const s=side==='Left'?1:-1;return {side:s,part,out:new V(s,0,0),hand:pack.joints.indexOf(side+'Hand'),hang:null}
  })
  let swagger=0,beat=0
  function manner(j,q){
    const w=own[j]*swagger;if(!w)return
    const m=pack.manner,total=m.steps*m.beats,x=((beat*m.beats)%total+total)%total,i=Math.floor(x),u=x-i
    const p=m.at+(i*n+j)*4,o=m.at+((i+1)%total*n+j)*4
    a.set(data[p],data[p+1],data[p+2],data[p+3]).normalize()
    q.slerp(a.slerp(b.set(data[o],data[o+1],data[o+2],data[o+3]).normalize(),u),w)
    const l=limb[j];if(!l)return
    // Arms a little away from the ribs, as broad men carry them, and the hands
    // on the line of the forearm instead of hanging from the wrist.
    if(l.part!=='Hand'||!l.hang)q.premultiply(a.setFromAxisAngle(ahead,l.side*STYLE.open*swagger))
    if(l.part==='ForeArm'){
      spare.copy(l.out).applyQuaternion(q)
      l.hang=limb[l.hand].hang=(l.hang||new Q()).setFromUnitVectors(l.out,spare).multiply(a.setFromAxisAngle(sideways,STYLE.roll))
      q.slerp(l.hang,.4*swagger)
    }else if(l.part==='Hand')q.slerp(l.hang,.85*swagger)
  }
  function step(dt,pace){
    const f=Math.floor(now),t=frames[f],e=frames[Math.min(frames.length-1,f+1)]
    const u=t.beat+(e.take===t.take?(e.beat-t.beat)*(now-f):0)+(mirror?.5:0),gap=u-beat
    // Same moment of the stride, whichever step of the manner is on.
    beat+=gap-Math.round(gap)
    swagger=damp(swagger,T.MathUtils.smoothstep(pace,.35,1)*(1-T.MathUtils.smoothstep(pace,1.7,2.9)),6,dt)
  }
  function search(bias){
    for(let d=0;d<SIZE;d++)plain[d]=(query[d]-mean[d])*scale[d]
    for(let d=0;d<SIZE;d++)flipped[d]=(query[swap[d]]*sign[d]-mean[d])*scale[d]
    let best=Infinity,at=-1,turned=false
    const cost=(i,q,top)=>{let c=0;const f=i*SIZE;for(let d=0;d<SIZE&&c<top;d++){const e=features[f+d]-q[d];c+=e*e}return c}
    // Staying in the same take is worth something: people do not flicker.
    const here=Math.round(now)
    if(last!=null&&frames[here]?.free){best=cost(here,mirror?flipped:plain,Infinity)*bias;at=here;turned=mirror}
    for(let i=0;i<frames.length;i++){
      if(!frames[i].free)continue
      // Nobody takes the same step twice: a step just used costs more.
      const k=1+1.6*Math.exp(-(time-seen[i])/2.5)
      let c=k*cost(i,plain,best/k);if(c<best){best=c;at=i;turned=false}
      c=k*cost(i,flipped,best/k);if(c<best){best=c;at=i;turned=true}
    }
    return {at,turned,best}
  }
  return {
    get weight(){return weight},get frame(){return {take:takes[frames[Math.floor(now)].take],i:Math.floor(now)-takes[frames[Math.floor(now)].take].first,mirror,rate,jumps}},
    get swagger(){return swagger*weight},
    get speed(){return frames[Math.floor(now)].speed*rig.leg*rate},
    // Weight on a foot. It comes and goes over a frame or two of the recording.
    support(i){
      const f=Math.floor(now),t=takes[frames[f].take],bit=mirror?1-i:i
      let sum=0
      for(let k=-1;k<3;k++){const j=clamp(f-t.first+k,0,t.n-1);sum+=(data[t.at+j*width+3]>>bit&1)*(k<0?1-(now-f):k>1?now-f:1)}
      return T.MathUtils.smoothstep(sum/3,.34,.99)
    },
    stop(){weight=0;last=null},
    // velocity and wish are world vectors in m/s, yaw the way the body faces.
    update(dt,on,velocity,wish,yaw){
      if(!on&&weight<=0){last=null;sunk=sink=0;return 0}
      const leg=rig.leg,c=Math.cos(yaw),s=Math.sin(yaw),local=(x,z)=>[(x*c-z*s)/leg,(x*s+z*c)/leg]
      const v=local(velocity.x,velocity.z),g=local(wish.x,wish.z)
      clock-=dt;time+=dt
      const ended=last!=null&&!frames[Math.min(frames.length-1,Math.floor(now)+2)].free
      const turn=last&&wish.lengthSq()>.04&&last.lengthSq()>.04?last.angleTo(wish):last&&Math.abs(last.length()-wish.length())>.6?1:0
      if(last==null||clock<=0||ended||turn>.5){
        // What the feet do now, and where they should be going.
        const f=Math.round(now)*SIZE
        if(last!=null)for(let d=0;d<12;d++){const k=mirror?swap[d]:d;query[d]=(features[f+k]/scale[k]+mean[k])*(mirror?sign[d]:1)}
        else query.set([.1,.05,0,-.1,.05,0,0,0,0,0,0,0]) // standing
        query[12]=v[0];query[13]=v[1]
        const slow=.22+.05*Math.hypot(...v)
        AHEAD.forEach((k,i)=>{
          const t=k/fps,e=Math.exp(-t/slow)
          query[14+2*i]=g[0]*t+(v[0]-g[0])*slow*(1-e);query[15+2*i]=g[1]*t+(v[1]-g[1])*slow*(1-e)
          const x=g[0]+(v[0]-g[0])*e,z=g[1]+(v[1]-g[1])*e,m=Math.hypot(x,z),far=Math.min(1,m/.5)
          query[20+2*i]=m>.01?x/m*far:0;query[21+2*i]=m>.01?1+(z/m-1)*far:1
        })
        const {at,turned}=search(ended?2:turn>.5?.95:.5)
        if(at>=0&&(turned!==mirror||Math.abs(at-now)>3||last==null)){
          now=at;mirror=turned;jumps++
          if(last!=null){
            // Ease from the pose on screen into the new take.
            step(0,velocity.length())
            read(now,mirror,raw)
            for(let i=0;i<n;i++)offset[i].copy(pose[i]).multiply(a.copy(raw[i]).invert())
            shift.copy(place).sub(spot);fade=0
          }else fade=1
        }
        clock=.12
      }
      last=(last||new V()).copy(wish)
      // The recorded pace gives way a little to the pace of the player.
      const own=frames[Math.floor(now)].speed*leg,pace=velocity.length()
      rate=damp(rate,own>.35?clamp(pace/own,.82,1.27):1,10,dt)
      const t=takes[frames[Math.floor(now)].take]
      now=Math.min(t.first+t.n-1.001,now+dt*fps*rate)
      seen[Math.floor(now)]=time
      step(dt,pace)
      read(now,mirror,raw)
      fade=Math.min(1,fade+dt/.24)
      const k=1-T.MathUtils.smootherstep(fade,0,1)
      for(let i=0;i<n;i++)pose[i].copy(raw[i]).premultiply(a.copy(one).slerp(offset[i],k))
      place.copy(spot).addScaledVector(shift,k)
      weight=on?Math.min(1,weight+dt/.18):Math.max(0,weight-dt/.26)
      const w=T.MathUtils.smoothstep(weight,0,1)
      joints.forEach((b,i)=>b.quaternion.slerp(pose[i],w))
      hips.position.lerp(shiftTo(place),w)
      // Between two recordings the legs are a mixture of both. Keep the weight
      // on the ground: the hips settle until the carrying foot stands.
      const load=Math.max(this.support(0),this.support(1))
      let gap=0
      if(load>.01){
        hips.updateWorldMatrix(true,true)
        const y=hips.parent.getWorldPosition(spare).y+ground*unit
        // Shared between the feet as the weight passes over.
        let all=0
        legs.forEach((l,i)=>{const k=this.support(i)**2;all+=k;if(k)gap+=k*Math.min(...l.markers.map(m=>spare.copy(m).applyMatrix4(l.foot.matrixWorld).y-y))})
        gap=clamp(gap/all,-.05,.08)*load
      }
      // It settles like a mass on a spring, never with a knock.
      const quick=this.speed,w0=quick>2.6?22+22*T.MathUtils.smoothstep(quick,3.8,4.8):13
      sink+=dt*(w0*w0*(gap-sunk)-2*w0*sink);sunk+=dt*sink
      hips.position.y-=sunk*w/unit
      // His shoes were shorter: lift the toes of the foot that swings through.
      hips.updateWorldMatrix(true,true)
      const y=hips.parent.getWorldPosition(spare).y+ground*unit
      legs.forEach((l,i)=>{
        const free=(1-this.support(i))*w
        const e=l.foot.matrixWorld.elements,px=e[12],pz=e[14]
        let angle=0
        for(const m of l.markers){
          spare.copy(m).applyMatrix4(l.foot.matrixWorld)
          const x=(spare.x-px)*Math.sin(yaw)+(spare.z-pz)*Math.cos(yaw),deep=y+.012-spare.y
          if(x>.06&&deep>0)angle=Math.max(angle,Math.atan2(deep,x))
        }
        toes[i]=damp(toes[i],Math.min(.42,angle)*free,14,dt)
        if(toes[i]<.002)return
        // Toes up is a turn about the body's own left-to-right axis.
        a.setFromAxisAngle(spare.set(Math.cos(yaw),0,-Math.sin(yaw)),-toes[i])
        l.foot.parent.getWorldQuaternion(b)
        l.foot.quaternion.premultiply(b.clone().invert().multiply(a).multiply(b))
      })
      return w
    }
  }
  function shiftTo(p){
    // Metres over the ground under the figure, in the hips' own parent space.
    return new V(p.x/unit,ground+p.y/unit,p.z/unit)
  }
}
