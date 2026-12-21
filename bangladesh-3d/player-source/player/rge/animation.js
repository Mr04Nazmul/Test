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
    // Measured support intervals in the Blue clips, mirrored half a cycle apart.
    support(side){
      if(!character.grounded||character.speed<.09)return 0
      const u=(phase+side*.5)%1
      const run=actions[2].weight
      const start=.30+.015*run,end=.78-.24*run
      return MathUtils.smoothstep(u,start,start+.045)*(1-MathUtils.smoothstep(u,end-.075,end))
    },
    get weights(){return actions.map(a=>a.weight)},
    fixedUpdate(dt,minSpeed=0){
      const s=Math.max(minSpeed,character.speed)
      const next=!character.grounded?'Jump':s>2?'Run':s>.12?'Walk':'Idle'
      if(next==='Jump'&&state!==next)jump.reset().play()
      state=next
      const moving=MathUtils.smoothstep(s,.035,.91),run=MathUtils.smoothstep(s,1.38,3.55)
      const target=state==='Jump'?[0,0,0,1]:[1-moving,moving-run,run,0]
      actions.forEach((a,i)=>a.setEffectiveWeight(MathUtils.damp(a.weight,target[i],18,dt)))
      // Advance by horizontal travel. Blending with idle shortens the stride.
      const stride=1.19*actions[1].weight+2.26*actions[2].weight
      if(character.grounded&&s>.035){
        phase=(phase+dt*Math.min(1.85,s/Math.max(.68,stride)))%1
      }
      for(const action of actions.slice(1,3)){
        action.paused=true
        action.time=phase*action.getClip().duration
      }
      mixer.update(dt)
    },
    dispose(){mixer.stopAllAction();mixer.uncacheRoot(model)}
  }
}
