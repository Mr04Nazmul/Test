// CMU motion capture shared by the player and the villagers.
// bake-captures.mjs writes the clips as rotations away from the T-pose in model
// space, so a rig only has to describe its own T-pose to play any of them.
import * as T from 'three'
import {solePoint,flattenToes} from './sole.js'
import url from './captures.bin?url'
const V=T.Vector3,Q=T.Quaternion,X=new V(1,0,0)
let pack
export async function loadCaptures(){
  if(pack)return pack
  const buffer=await (await fetch(url)).arrayBuffer()
  const size=new DataView(buffer).getUint32(0,true)
  const head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
  return pack=unpack(head,new Int16Array(buffer.slice(4+size)))
}
export function unpack(head,data){
  const width=4+4*head.joints.length
  for(const clip of Object.values(head.clips)){
    clip.duration=(clip.n-1)/head.fps
    clip.width=width;clip.data=data;clip.fps=head.fps
  }
  return head
}

// Reflect a rotation in the sagittal plane.
const flip=q=>q.set(q.x,-q.y,-q.z,q.w)
const other=n=>n.startsWith('Left')?'Right'+n.slice(4):n.startsWith('Right')?'Left'+n.slice(5):n
const tpose={Arm:[.99,-.14,0],ForeArm:[.99,-.14,0],UpLeg:[-.02,-1,0],Leg:[-.02,-1,0]}
const next={Arm:'ForeArm',ForeArm:'Hand',UpLeg:'Leg',Leg:'Foot'}
export const UPPER=/^(Spine|Neck|Head|.*(Shoulder|Arm|Hand)$)/

// The performer walked with the pelvis tipped forwards. On these figures that
// pushes the belly out, so the trunk is set upright again (radians, nose down).
// Their run and sprint were leaning into a short dash; steady running is upright.
const trim={Walk:{Hips:-.075,Spine:-.018},Stride:{Spine:-.03,Spine1:-.03,Spine2:-.02},
  Run:{Hips:-.04,Spine:-.07,Spine1:-.07,Spine2:-.06,Neck:-.02},
  Sprint:{Hips:.01,Spine:.01,Spine1:.01,Neck:-.05,Head:-.06},
  Limp:{Hips:.05,Spine:.08,Spine1:.08,Spine2:.08,Neck:.07,Head:.08}}

// Call while the model is still in its bind pose.
export function createRig(model,pack){
  const bones={}
  model.updateMatrixWorld(true)
  model.traverse(b=>{if(b.isBone)bones[b.name.replace(/^mixamorig[:_]?/,'')]=b})
  const inverse=model.getWorldQuaternion(new Q()).invert()
  const spin=b=>inverse.clone().multiply(b.getWorldQuaternion(new Q()))
  const at=b=>b.getWorldPosition(new V())
  const names=pack.joints,index=Object.fromEntries(names.map((n,i)=>[n,i]))
  const missing=names.filter(n=>!bones[n])
  if(missing.length)throw Error('Rig lacks '+missing)
  const rest=names.map(n=>{
    const q=spin(bones[n])
    const [,side,part]=n.match(/^(Left|Right)(.*)$/)||[]
    if(!tpose[part])return q
    // Arms and legs differ by a few degrees between bind poses.
    const want=new V(...tpose[part]);if(side==='Right')want.x*=-1
    const have=at(bones[side+next[part]]).sub(at(bones[n])).applyQuaternion(inverse).normalize()
    return new Q().setFromUnitVectors(have,want.normalize()).multiply(q)
  })
  const parents=names.map(n=>{
    let p=bones[n].parent
    while(p&&p!==model&&!names.some(k=>bones[k]===p))p=p.parent
    return p&&p!==model?names.findIndex(k=>bones[k]===p):-1
  })
  // Fixed rotation between the model and the hip joint's own parent.
  const base=spin(bones.Hips.parent).invert()
  const leg=at(bones.Hips).y-(at(bones.LeftFoot).y+at(bones.RightFoot).y)/2
  // Standing hip height over the sole. The captured performer stands 1.065 of
  // their own leg lengths tall there, whatever this figure's proportions are.
  const tall=(at(bones.Hips).y-(at(bones.LeftToeBase).y+at(bones.RightToeBase).y)/2+.03)/1.065
  const world=names.map(()=>new Q()),a=new Q(),b=new Q()
  // Fills out with local rotations. Returns hips in metres over the floor.
  function sample(name,time,out,mirror=false){
    const c=pack.clips[name]
    const f=c.loop?((time/c.duration%1)+1)%1*(c.n-1):T.MathUtils.clamp(time*c.fps,0,c.n-1)
    const i=Math.min(c.n-2,Math.floor(f)),u=f-i
    const p=c.at+i*c.width,q=p+c.width,d=c.data
    names.forEach((n,j)=>{
      const k=4+4*(mirror?index[other(n)]:j)
      a.set(d[p+k],d[p+k+1],d[p+k+2],d[p+k+3]).normalize()
      b.set(d[q+k],d[q+k+1],d[q+k+2],d[q+k+3]).normalize()
      a.slerp(b,u)
      if(mirror)flip(a)
      const tip=trim[name]?.[n]
      if(tip)a.premultiply(b.setFromAxisAngle(X,tip))
      world[j].copy(a).multiply(rest[j])
    })
    names.forEach((n,j)=>{
      const parent=parents[j]<0?base:a.copy(world[parents[j]]).invert()
      ;(out[j]??=new Q()).copy(parent).multiply(world[j])
    })
    const mix=k=>T.MathUtils.lerp(d[p+k],d[q+k],u)/8192*leg
    out.hips=(out.hips||new V()).set(mix(0)*(mirror?-1:1),mix(1)*tall/leg,mix(2))
    out.contact=d[(u<.5?p:q)+3]
    return out
  }
  const bind=names.map(n=>bones[n].quaternion.clone())
  // Any pose given as rotations away from the T-pose in model space.
  function arrange(get,out,mirror=false){
    names.forEach((n,j)=>{
      get(mirror?index[other(n)]:j,world[j])
      if(mirror)flip(world[j])
      world[j].multiply(rest[j])
    })
    names.forEach((n,j)=>{
      const parent=parents[j]<0?base:a.copy(world[parents[j]]).invert()
      ;(out[j]??=new Q()).copy(parent).multiply(world[j])
    })
    return out
  }
  return {
    arrange,
    // How much higher than the performer's this figure's hips ride on every
    // frame of a take. While a foot carries weight, the hips are exactly as
    // high as the recorded leg holds them; in the air they follow his arc.
    height(take,read,pack,legs){
      const keep=names.map(n=>bones[n].quaternion.clone()),need=[],on=[]
      for(let i=0;i<take.n;i++){
        const p=take.at+i*pack.width,c=pack.data[p+3]
        read(i,[]).forEach((q,j)=>bones[names[j]].quaternion.copy(q));model.updateMatrixWorld(true)
        const hip=at(bones.Hips).y,down=legs.map((l,k)=>{flattenToes(l,c>>k&1);return Math.max(...l.markers.map(m=>hip-solePoint(l,m,new V()).y))})
        const own=pack.data[p+1]/8192*leg
        on.push(c>0);need.push([(c?Math.max(...down.filter((_,k)=>c>>k&1)):Math.max(...down))-own,Math.max(...down)-own])
      }
      names.forEach((m,j)=>bones[m].quaternion.copy(keep[j]));model.updateMatrixWorld(true)
      // Between two contacts the difference runs straight from one to the other.
      const known=need.map((_,i)=>i).filter(i=>on[i])
      if(!known.length)return need.map(()=>0)
      const line=need.map((v,i)=>{
        if(on[i])return v[0]
        const a=known.findLast(k=>k<i),b=known.find(k=>k>i)
        const y=a==null?need[b][0]:b==null?need[a][0]:need[a][0]+(need[b][0]-need[a][0])*(i-a)/(b-a)
        return Math.max(y,v[1])
      })
      // Bodies do not drop from one leg onto the other; the knees take it up.
      // A runner's hips fly the arc that was recorded, equally high over both legs.
      const wide=take.run?6:1.9,span=Math.ceil(wide*2.6)
      return line.map((_,i)=>{
        let sum=0,all=0
        for(let k=-span;k<=span;k++){const w=Math.exp(-k*k/2/wide/wide);sum+=w*line[Math.max(0,Math.min(take.n-1,i+k))];all+=w}
        return sum/all
      })
    },
    names,bones,rest,leg,tall,bind,clips:pack.clips,sample,joints:names.map(n=>bones[n]),
    upper:names.map(n=>UPPER.test(n)),
    // The direction of a joint's local "up" (or any T-pose axis) in the model.
    axis(name,time,v,joint='Hips'){
      sample(name,time,this.scratch??=[])
      return v.applyQuaternion(world[index[joint]].clone().multiply(rest[index[joint]].clone().invert()))
    },
    // World direction of a T-pose axis carried by the live joint.
    live(joint,v){
      const j=index[joint]
      return v.applyQuaternion(bones[joint].getWorldQuaternion(new Q()).multiply(rest[j].clone().invert()))
    },
    // Forward speed of the hips, for root motion.
    speed(name,time){
      const c=pack.clips[name],i=T.MathUtils.clamp(Math.floor(time*c.fps),2,c.n-4)
      const z=k=>c.data[c.at+k*c.width+2]
      return Math.max(0,(z(i+3)-z(i-2))/5*c.fps/8192*leg)
    },
    // Hip height over the floor at which this rig's own feet meet the ground
    // in a gait, whatever the proportions of its thigh, shin and pelvis.
    stand(name,ankle){
      const c=pack.clips[name],keep=names.map(n=>bones[n].quaternion.clone())
      const pads=['Left','Right'].map(s=>{
        const foot=bones[s+'Foot'],toe=bones[s+'ToeBase'],p=at(foot),t=at(toe),y=p.y-ankle
        return [foot.worldToLocal(new V(p.x,y,p.z).lerp(new V(t.x,y,t.z),-.25)),foot.worldToLocal(new V(t.x,y,t.z))].map(v=>[foot,v])
      })
      let sum=0,n=0
      for(let i=0;i<c.n-1;i++){
        const s=sample(name,i/c.fps,[])
        s.forEach((q,j)=>bones[names[j]].quaternion.copy(q))
        model.updateMatrixWorld(true)
        const hip=at(bones.Hips).y
        pads.forEach((pad,k)=>{
          if(!(s.contact>>k&1))return
          const low=Math.min(...pad.map(([foot,v])=>foot.localToWorld(v.clone()).y))
          sum+=hip-low-s.hips.y;n++
        })
      }
      names.forEach((m,j)=>bones[m].quaternion.copy(keep[j]));model.updateMatrixWorld(true)
      let mean=0
      for(let i=0;i<c.n;i++)mean+=sample(name,i/c.fps,[]).hips.y/c.n
      return mean+sum/Math.max(1,n)
    },
    // Standard clip for the mixer, in the rig's own local units.
    clip(name,hipHeight,calmArms=0,{as=name,mirror=false,shift=0}={}){
      const c=pack.clips[name],times=[],rows=names.map(()=>[]),move=[]
      let low=0
      for(let i=0;i<c.n;i++){
        const s=sample(name,i/c.fps+shift*c.duration,[],mirror)
        times.push(i/c.fps)
        s.forEach((q,j)=>rows[j].push(...q.toArray()))
        low+=s.hips.y/c.n
        move.push([s.hips.x,s.hips.y])
      }
      // Pull an exaggerated arm swing towards its own average.
      if(calmArms)names.forEach((n,j)=>{
        if(!/Arm|Hand|Shoulder/.test(n))return
        const mean=new Q().fromArray(rows[j]),q=new Q()
        for(let i=1;i<c.n;i++)mean.slerp(q.fromArray(rows[j],i*4),1/(i+1))
        for(let i=0;i<c.n;i++)q.fromArray(rows[j],i*4).slerp(mean,calmArms).toArray(rows[j],i*4)
      })
      const unit=bones.Hips.parent.getWorldScale(new V()).y
      return new T.AnimationClip(as,c.duration,[
        new T.VectorKeyframeTrack(bones.Hips.name+'.position',times,
          move.flatMap(([x,y])=>[x/unit,hipHeight+(y-low)/unit,0])),
        ...rows.map((r,j)=>new T.QuaternionKeyframeTrack(names[j]&&bones[names[j]].name+'.quaternion',times,r))
      ])
    }
  }
}

// Blend out of whatever pose the joints hold now, so that a change of
// controller never snaps the skeleton.
export function poseBlend(joints){
  let from=null,time=0,span=1
  return {
    start(seconds){from=joints.map(b=>b.quaternion.clone());time=0;span=seconds},
    apply(dt){
      if(!from)return
      time+=dt
      const w=1-T.MathUtils.smootherstep(time,0,span)
      if(w<=0){from=null;return}
      joints.forEach((b,i)=>b.quaternion.slerp(from[i],w))
    }
  }
}
