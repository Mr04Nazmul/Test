import {createRig} from '../body/captures.js'
import {capturedGait} from './capture.js'
import {standingPose} from './stance.js'
import * as T from 'three'
// Prepare once per loaded asset before cloning the actor instances.
export function prepareHumanoid(model,animations,captures){
  for(const clip of animations){
    const hips=clip.tracks.find(t=>t.name.endsWith('Hips.position'))
    if(hips)for(let i=0;i<hips.values.length;i+=3){
      hips.values[i]=0; hips.values[i+2]=0
    }
  }
  // Both figures stand on the same bones in the same T-pose.
  let blue=false
  model.traverse(m=>{if(m.isSkinnedMesh&&([33490,148092].includes(m.geometry.attributes.position.count)||m.geometry.attributes._hair))blue=true})
  const stance=blue?standingPose(model):()=>undefined
  for(const clip of animations){
    for(const track of clip.tracks){
      if(!/Hand(Thumb|Index|Middle|Ring|Pinky)\d\.quaternion$/.test(track.name))continue
      const q=stance(track)
      if(q)for(let i=0;i<track.values.length;i+=4)track.values.set(q,i)
    }
  }
  function pose(name,source,time,duration){
    return new T.AnimationClip(name,duration,source.tracks.map(track=>{
      const v=(name==='Idle' && stance(track)) || Array.from(track.createInterpolant().evaluate(time))
      if(name==='Idle'&&!blue){
        const other=track.createInterpolant().evaluate((time+source.duration/2)%source.duration)
        if(v.length===4)new T.Quaternion().fromArray(v).slerp(new T.Quaternion().fromArray(other),.5).toArray(v)
        else for(let i=0;i<v.length;i++)v[i]=(v[i]+other[i])/2
      }
      const mid=v.slice()
      if(name==='Idle'&&track.name.endsWith('Hips.position'))mid[1]+=.002
      return new track.constructor(track.name,[0,duration/2,duration],[...v,...mid,...v])
    }))
  }
  const find=name=>animations.find(c=>c.name===name)
  if(!find('Walk')||!find('Run'))throw Error('Expected Walk and Run clips')
  if(!find('Idle'))animations.push(pose('Idle',find('Walk'),.22,3))
  if(!find('Jump'))animations.push(pose('Jump',find('Run'),.18,.85))
  const sample=new T.AnimationMixer(model)
  sample.clipAction(find('Idle')).play();sample.update(0)
  const box=new T.Box3().setFromObject(model,true)
  model.scale.setScalar(1.7/(box.max.y-box.min.y))
  sample.stopAllAction();sample.uncacheRoot(model)

  model.position.y=-.85-box.min.y*model.scale.y
  capturedGait(animations)
  if(captures){
    const rig=createRig(model,captures)
    const track=find('Walk').tracks.find(t=>t.name.endsWith('Hips.position')).values
    let height=0
    for(let i=1;i<track.length;i+=3)height+=track[i]*3/track.length
    const hands=find('Idle').tracks.filter(t=>/Hand(Thumb|Index|Middle|Ring|Pinky).*\.quaternion$/.test(t.name))
    // Runners carry the fingers rolled into the palm. The joints hinge on their x axis.
    const curl=(most,thumb)=>hands.map(t=>{
      const [,digit]=t.name.match(/Hand(Thumb|Index|Middle|Ring|Pinky)/)
      const q=new T.Quaternion(),turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),digit==='Thumb'?thumb:most)
      const c=t.clone(),v=c.values=c.values.slice()
      for(let i=0;i<v.length;i+=4)q.fromArray(v,i).multiply(turn).toArray(v,i)
      return c
    })
    const rolled=curl(.36,.12),curled=curl(.24,.06)
    // Hips ride at their recorded height over the ground, so the supporting
    // knee straightens as it does in the recording.
    model.updateMatrixWorld(true)
    for(const name of ['Walk','Run','Sprint']){
      // He walks like a man of the village street, not like a model.
      const take=name==='Walk'?'Stride':name,c=captures.clips[take]
      const foot=rig.bones.LeftFoot.getWorldPosition(new T.Vector3()).y+.85
      const level=rig.bones.Hips.parent.worldToLocal(new T.Vector3(0,-.85+rig.stand(take,foot)+({Walk:.030,Run:.024,Sprint:.012}[name]),0)).y
      const clip=rig.clip(take,level,0,{as:name})
      clip.stride=c.stride*rig.leg
      clip.tracks.push(...name==='Walk'?curled:rolled)
      if(find(name))animations[animations.indexOf(find(name))]=clip
      else animations.push(clip)
    }
    // Going backwards or sideways while facing ahead. A step to the right is the
    // recorded step to the left in a mirror, half a cycle later.
    for(const [name,as,mirror] of [['Back','Back',false],['Side','SideLeft',false],['Side','SideRight',true]]){
      const foot=rig.bones.LeftFoot.getWorldPosition(new T.Vector3()).y+.85
      const level=rig.bones.Hips.parent.worldToLocal(new T.Vector3(0,-.85+rig.stand(name,foot)+.012,0)).y
      const clip=rig.clip(name,level,.1,{as,mirror,shift:mirror?.5:0})
      clip.stride=captures.clips[name].stride*rig.leg
      clip.tracks.push(...hands)
      animations.push(clip)
    }
    // Down on bent knees, still and walking.
    for(const name of ['Low','LowStand']){
      const foot=rig.bones.LeftFoot.getWorldPosition(new T.Vector3()).y+.85
      const level=rig.bones.Hips.parent.worldToLocal(new T.Vector3(0,-.85+rig.stand(name,foot)+.012,0)).y
      const clip=rig.clip(name,level)
      clip.stride=(captures.clips[name].stride||0)*rig.leg
      clip.tracks.push(...curled)
      animations.push(clip)
    }
    for(const [name,drop,calm] of [['Limp',-.02,.5],['Tired',-.012,0]]){
      const clip=rig.clip(name,height+drop,calm)
      // Sore legs, but the arms hang and swing like any man's, only less.
      const easy=rig.clip('Stride',height,.45),swings=/(Shoulder|Arm|Hand)\.quaternion$/
      for(const t of clip.tracks){
        if(!swings.test(t.name))continue
        const o=easy.tracks.find(x=>x.name===t.name).createInterpolant(),q=new T.Quaternion()
        t.times.forEach((x,i)=>q.fromArray(t.values,4*i).slerp(new T.Quaternion().fromArray(o.evaluate(x/clip.duration*easy.duration)),.92).toArray(t.values,4*i))
      }
      clip.stride=captures.clips[name].stride*rig.leg
      clip.tracks.push(...hands)
      animations.push(clip)
    }
  }

}
