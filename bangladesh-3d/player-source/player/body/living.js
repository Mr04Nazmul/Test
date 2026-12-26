// Breath, tiredness and unprompted everyday gestures for one person.
import {MathUtils as M,Vector3 as V} from 'three'
import {reach,pos,rot} from './reach.js'
import {createHand} from './grip.js'
import {gesturePose} from '../rge/gestures.js'
const {smootherstep:ease,damp,clamp}=M
const bell=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))

// Poses that need the hand to arrive somewhere on this body. t in seconds.
const placed={
  // Back of the right wrist across the brow, then a flick.
  wipe:{length:2.7,pose(k,t){
    const w=bell(t,0,.75,1.75,2.6)*k.weight,x=M.lerp(-.115,.075,ease(t,.75,1.55))
    k.bones.Head.rotateX(.10*w)
    k.hand('Right',k.head(x,.135,.125),[-1,-.55,.25],bell(t,0,.75,1.75,2.6))
  }},
  hips:{length:7.5,pose(k,t){
    const w=bell(t,0,1,6.4,7.4)
    for(const [side,s] of k.sides)k.hand(side,k.hip(s*.185,.085,.015),[s,.05,-.75],w)
    k.bones.Spine1.rotateX(-.05*w)
  }},
  // Brush dust from the thighs after a fall.
  dust:{length:3.4,pose(k,t){
    const w=bell(t,0,.6,2.7,3.35)
    k.bones.Spine.rotateX(.30*w);k.bones.Head.rotateX(.24*w)
    for(const [side,s] of k.sides){
      const u=(t*1.45+(s>0?0:.5))%1,down=ease(u,0,.55)*(1-ease(u,.62,1))
      k.hand(side,k.hip(s*(.135+.05*(1-down)),-.02-.26*down,.115+.05*(1-down)),[s,-.1,-.8],w)
    }
  }},
  // Bent over what hurts: one hand on the thigh, the other in the back, then
  // to the head.
  sore:{length:5.6,pose(k,t){
    const w=bell(t,0,.7,4.8,5.5),h=ease(t,2.5,3.2)*(1-ease(t,4.5,5.2)),b=ease(t,0,.7)*(1-ease(t,2.3,3.1))
    k.bones.Spine.rotateX((.16+.22*b)*w);k.bones.Head.rotateX((.16+.05*Math.sin(t*3))*w);k.bones.Head.rotateZ(.10*Math.sin(t*2.1)*h)
    k.hand('Left',k.hip(.15,-.24+.03*Math.sin(t*4),.13),[1,-.1,-.8],w)
    if(b>0)k.hand('Right',k.hip(-.12,.10,-.13),[-1,-.1,-.7],b)
    if(h>0)k.hand('Right',k.head(-.12,.09,.05),[-1,-.4,.1],h)
  }},
  // The open hand beside the head, rocking from the elbow.
  Wave:{length:2.6,pose(k,t){
    const w=bell(t,0,.5,2.0,2.55),a=.30*Math.sin((t-.4)*8.6)*bell(t,.3,.6,1.8,2.2)
    k.bones.Head.rotateY(-.06*w)
    k.hand('Right',k.head(-.315-.20*a,.035-.05*Math.abs(a),.17),[-.55,-1,-.12],w)
    k.face('Right',[-1.05*a-.08,1,.02],[.12,.04,1],w,.10)
  }},
  look:{length:4.6,pose(k,t){
    const y=.62*(bell(t,0,.7,1.5,2.2)-bell(t,2.1,2.9,3.7,4.5))*k.flip*k.weight
    k.bones.Spine2.rotateY(.22*y);k.bones.Neck.rotateY(.3*y);k.bones.Head.rotateY(.62*y)
  }}
}
export function createLiving(rig,model,random=Math.random,calm=false){
  const {bones}=rig,sides=[['Left',1],['Right',-1]]
  const near=gesturePose(bones,model)
  let level=0,effort=0,cycle=0,bent=0,clock=0,next=3+random()*2,active=null,last='',time=0,out=[]
  const local=(base,x,y,z)=>new V(x,y,z).applyQuaternion(model.quaternion).add(pos(base))
  const kit={bones,sides,flip:1,head:(...a)=>local(bones.Head,...a),hip:(...a)=>local(bones.Hips,...a),
    hand(side,goal,pole,w){
      reach(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],goal,new V(...pole).applyQuaternion(model.quaternion),w*kit.weight)
    }}
  const palms={}
  kit.face=(side,fingers,palm,w,shut)=>{
    const h=palms[side]??=createHand(bones,side),d=a=>new V(...a).applyQuaternion(model.quaternion).normalize()
    w*=kit.weight;if(w<.001)return
    h.hand.parent.updateMatrixWorld(true)
    h.hand.quaternion.slerp(rot(h.hand.parent).invert().multiply(h.turn({fingers:d(fingers),palm:d(palm)})),w)
    h.close(shut,w)
  }
  const length=n=>placed[n]?.length??(rig.clips[n]?rig.clips[n].duration:3.35)
  function begin(name){active=name;time=0;last=name;kit.flip=random()<.5?1:-1}
  // What this person would plausibly do now, weighted by condition.
  function choose(c){
    const options={hair:1,shirt:1,look:1.5,hips:.7,
      Yawn:.15+2.2*c.sleepy,Stretch:.35+1.1*c.sleepy,sore:9*(c.limp||0),wipe:.25+3.2*effort}
    // Villagers at ease seldom stretch with both arms in the air.
    if(calm)Object.assign(options,{Stretch:.05,Yawn:.12,look:2.6,hips:.35,wipe:.35+3.2*effort})
    delete options[last]
    let r=random()*Object.values(options).reduce((a,b)=>a+b,0)
    for(const [name,w] of Object.entries(options))if((r-=w)<=0)return name
    return 'look'
  }
  function captured(name,t,w){
    rig.sample(name,t,out)
    rig.joints.forEach((b,i)=>{if(rig.upper[i])b.quaternion.slerp(out[i],w*(/Arm|Hand|Shoulder/.test(rig.names[i])?1:.5))})
  }
  return {
    get effort(){return effort},get bent(){return bent},get active(){return active},
    play(name){if(!placed[name]&&!rig.clips[name]&&!['hair','shirt'].includes(name))return false;begin(name);return true},
    stop(){active=null},
    // Before foot placement. Returns how far the pelvis has to sink.
    before(dt,c){
      const work=clamp((c.speed-1.5)/3.6,0,1)
      effort=damp(effort,Math.max(work,c.winded?1:0),work>effort||c.winded?.28:.075,dt)
      cycle+=dt*M.lerp(1.5,5.4,effort)
      const air=Math.sin(cycle+.22*Math.sin(cycle*.31)),depth=M.lerp(.010,.043,effort)
      bones.Spine1.rotateX(-depth*air)
      bones.Spine2.rotateX(-depth*.8*air)
      bones.Neck.rotateX(depth*1.1*air)
      for(const [side,s] of sides)bones[side+'Shoulder'].rotateZ(s*depth*.9*air)
      // Slumped chest when tired, whatever the legs are doing.
      const slump=.12*c.tired
      bones.Spine1.rotateX(slump*.5);bones.Spine2.rotateX(slump*.5);bones.Neck.rotateX(slump*.4)
      // Some takes watched the floor; he looks where he is going.
      const eyes=rig.live('Head',new V(0,0,1)).y
      level=damp(level,c.speed>.25&&!c.winded?clamp(-eyes-.16,0,.6)*.85:0,6,dt)
      if(level>.002){bones.Neck.rotateX(-level*.4);bones.Head.rotateX(-level*.6)}
      bent=damp(bent,c.winded&&c.still?1:0,c.winded&&c.still?3.2:2.4,dt)
      if(bent<.002)bent=0
      if(bent){
        bones.Spine.rotateX(.62*bent);bones.Spine1.rotateX(.36*bent);bones.Spine2.rotateX(.20*bent)
        bones.Head.rotateX(-.42*bent)
      }
      return .135*bent
    },
    // After foot placement, while the hands are free.
    after(dt,c,weight){
      if(bent>.01){
        active=null;kit.weight=1
        for(const [side,s] of sides){
          const knee=pos(bones[side+'Leg']).add(new V(s*.02,.075,.045).applyQuaternion(model.quaternion))
          kit.hand(side,knee,[s*.8,.2,-.6],ease(bent,.1,.95))
        }
        return
      }
      const waving=active==='Wave'
      if(!c.still&&!waving){
        if(weight<.02){active=null;clock=0;next=2.5+random()*3}
      }else if(!active){
        clock+=dt
        if(clock>next){begin(choose(c));clock=0;next=5+random()*9}
      }
      if(!active)return
      time+=dt
      const end=length(active)
      if(time>=end){active=null;return}
      kit.weight=waving?1:weight
      if(placed[active])placed[active].pose(kit,time)
      else if(active==='hair'||active==='shirt')near(time,active==='hair',weight)
      else captured(active,time,kit.weight*bell(time,0,.45,end-.55,end))
    }
  }
}
