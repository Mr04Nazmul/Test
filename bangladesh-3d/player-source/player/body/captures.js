// CMU motion capture shared by the player and the villagers.
// bake-captures.mjs writes the clips as rotations away from the T-pose in model
// space, so a rig only has to describe its own T-pose to play any of them.
import * as T from 'three'
import url from './captures.bin?url'
const V=T.Vector3,Q=T.Quaternion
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
      world[j].copy(a).multiply(rest[j])
    })
    names.forEach((n,j)=>{
      const parent=parents[j]<0?base:a.copy(world[parents[j]]).invert()
      ;(out[j]??=new Q()).copy(parent).multiply(world[j])
    })
    const mix=k=>T.MathUtils.lerp(d[p+k],d[q+k],u)/8192*leg
    out.hips=(out.hips||new V()).set(mix(0)*(mirror?-1:1),mix(1),mix(2))
    out.contact=d[(u<.5?p:q)+3]
    return out
  }
  const bind=names.map(n=>bones[n].quaternion.clone())
  return {
    names,bones,rest,leg,bind,clips:pack.clips,sample,joints:names.map(n=>bones[n]),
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
    // Standard clip for the mixer, in the rig's own local units.
    clip(name,hipHeight,calmArms=0){
      const c=pack.clips[name],times=[],rows=names.map(()=>[]),move=[]
      let low=0
      for(let i=0;i<c.n;i++){
        const s=sample(name,i/c.fps,[])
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
      return new T.AnimationClip(name,c.duration,[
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
