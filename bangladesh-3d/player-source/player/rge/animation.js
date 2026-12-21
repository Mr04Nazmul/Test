import {AnimationMixer,LoopOnce,MathUtils} from 'three'
export function createAnimation(model,clips,character){
  const mixer=new AnimationMixer(model)
  const names=['Idle','Walk','Run','Jump']
  const actions=names.map(name=>{
    const clip=clips.find(c=>c.name===name)
    if(!clip)throw Error('Missing '+name)
    return mixer.clipAction(clip).play().setEffectiveWeight(name==='Idle'?1:0)
  })
  const jump=actions[3]
  jump.setLoop(LoopOnce,1)
  jump.clampWhenFinished=true
  let state='Idle',phase=0
  return {
    get state(){return state},
    get weights(){return actions.map(a=>a.weight)},
    fixedUpdate(dt,minSpeed=0){
      const s=Math.max(minSpeed,character.speed)
      const next=!character.grounded?'Jump':s>2?'Run':s>.12?'Walk':'Idle'
      if(next==='Jump'&&state!==next)jump.reset().play()
      state=next
      const moving=MathUtils.smoothstep(s,.03,1.3),run=MathUtils.smoothstep(s,1.3,3.8)
      const target=state==='Jump'?[0,0,0,1]:[1-moving,moving-run,run,0]
      phase=(phase+dt*((1-run)*Math.min(1,s/1.3)/actions[1].getClip().duration+run/actions[2].getClip().duration))%1
      actions.forEach((a,i)=>{
        if(i===1||i===2){a.paused=true;a.time=phase*a.getClip().duration}
        a.setEffectiveWeight(MathUtils.damp(a.weight,target[i],18,dt))
      })
      mixer.update(dt)
    },
    dispose(){mixer.stopAllAction();mixer.uncacheRoot(model)}
  }
}
