import {AnimationMixer,LoopOnce,MathUtils} from 'three'
export function createAnimation(model,clips,character){
  const mixer=new AnimationMixer(model)
  // Sprint, Limp and Tired exist when the body captures are loaded.
  const names=['Idle','Walk','Run','Jump',...['Sprint','Limp','Tired','Back','SideLeft','SideRight','Low','LowStand'].filter(n=>clips.some(c=>c.name===n))]
  const full=names.length>4
  const actions=names.map(name=>{
    const clip=clips.find(c=>c.name===name)
    if(!clip)throw Error('Missing '+name)
    return mixer.clipAction(clip).play().setEffectiveWeight(name==='Idle'?1:0)
  })
  const jump=actions[3]
  jump.setLoop(LoopOnce,1)
  jump.clampWhenFinished=true
  let state='Idle',phase=0,stepping=false
  // Metres per cycle.
  const strides=actions.map((a,i)=>a.getClip().stride||[0,1.19,2.26][i]||0)
  return {
    get state(){return state},
    // Measured support intervals of each gait, mirrored half a cycle apart.
    // The sore right leg of the limp carries weight for less of the cycle.
    support(side){
      if(!character.grounded||character.speed<.09&&!stepping)return 0
      const u=(phase+side*.5)%1
      let start=0,end=0,sum=0
      const add=(i,a,b)=>{const w=actions[i]?.weight||0;start+=a*w;end+=b*w;sum+=w}
      add(1,...(full?[.27,.90]:[.30,.78]));add(2,...(full?[.335,.62]:[.315,.54]));add(4,.335,.60);add(5,side?.33:.24,side?.83:.86);add(6,.27,.80);add(7,.32,.86);add(8,.05,.585);add(9,.05,.585);add(10,.19,.77)
      if(sum<.01){start=.30;end=.78}else{start/=sum;end/=sum}
      return MathUtils.smoothstep(u,start,start+.045)*(1-MathUtils.smoothstep(u,end-.075,end))
    },
    get phase(){return phase},
    set phase(p){phase=p},
    get moving(){return Math.min(1,actions.reduce((n,a,i)=>i===0||i===3||i===11?n:n+a.weight,0))},
    rest(){actions.forEach((a,i)=>a.setEffectiveWeight(i?0:1));state='Idle'},
    get weights(){return actions.map(a=>a.weight)},
    fixedUpdate(dt,minSpeed=0,{limp=0,weary:tired=0,hurry=1,way=null,low=0}={}){
      const s=Math.max(minSpeed,character.speed)
      stepping=minSpeed>character.speed
      const back=way&&full?way.back:0,left=way&&full?way.left:0,right=way&&full?way.right:0,ahead=1-back-left-right
      const next=!character.grounded?'Jump':s>2?'Run':s>.12?'Walk':'Idle'
      if(next==='Jump'&&state!==next)jump.reset().play()
      state=next
      // People slow down with shorter as well as fewer steps.
      const slow=MathUtils.smoothstep(s,.03,.22)*Math.min(1,Math.sqrt(s/1.18))
      const moving=full&&ahead>.5?slow:MathUtils.smoothstep(s,.035,.91-.42*(left+right)),run=MathUtils.smoothstep(s,1.38,full?3.1:3.55)
      const sprint=full?MathUtils.smoothstep(s,3.8,5.1):0
      const sore=full?limp*(1-.75*run):0,weary=full?tired*(1-run)*(1-sore):0
      const jog=run*(1-sprint)*(1-sore),walk=Math.max(0,moving-run)
      const target=state==='Jump'?[0,0,0,1]:[1-moving,walk*(1-sore)*(1-weary),jog,0]
      target.push(...state==='Jump'?[0,0,0,0,0,0,0,0]:[sprint*(1-sore),moving*sore,walk*weary,moving*back,moving*left,moving*right,0,0])
      if(ahead<1&&state!=='Jump')for(const i of [1,2,4,5,6])target[i]*=ahead
      if(low>0&&actions[11]&&state!=='Jump'){
        for(let i=0;i<10;i++)target[i]*=1-low
        target[10]=low*moving*ahead;target[11]=low*(1-moving*ahead)
      }
      actions.forEach((a,i)=>a.setEffectiveWeight(MathUtils.damp(a.weight,target[i],i===3||state==='Jump'?18:12,dt)))
      // Once at rest, the next step begins with the weight on one leg and the
      // other just leaving the ground, never halfway through a stride.
      if(full&&s<=.035&&actions[0].weight+(actions[11]?.weight||0)>.96)phase=phase>=.25&&phase<.75?.5:0
      // Advance by horizontal travel. Blending with idle shortens the stride.
      const stride=actions.reduce((n,a,i)=>n+strides[i]*a.weight,0)
      if(character.grounded&&s>.035){
        phase=(phase+dt*Math.min(2.15,hurry*s/Math.max(full?.38:.68,stride)))%1
      }
      actions.forEach((action,i)=>{
        if(i===0||i===3||i===11)return
        action.paused=true
        action.time=phase*action.getClip().duration
      })
      mixer.update(dt)
    },
    dispose(){mixer.stopAllAction();mixer.uncacheRoot(model)}
  }
}
