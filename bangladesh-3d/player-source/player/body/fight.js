// Striking and being struck, for the player and the villagers alike. The
// strikes are recordings; only the last stretch of the hand or the foot is
// guided to where the other body really is.
import {MathUtils as M,Vector3 as V,Quaternion as Q} from 'three'
import {reach,pos,rot,setRot} from './reach.js'
const {smoothstep:ss,clamp,damp,lerp}=M

// from/to: seconds of the recording. at: contact, seconds after the start.
// range: distance between the two bodies. stun: how close it brings the end.
export const moves={
  jab:{clip:'Jab',from:.12,to:.62,at:.23,limb:'LeftHand',aim:'face',range:.80,stun:15,push:.6,side:-1,head:8,trunk:3},
  cross:{clip:'Cross',from:0,to:.70,at:.23,limb:'RightHand',aim:'face',range:.80,stun:20,push:.9,side:1,head:12,trunk:5},
  body:{clip:'Body',from:.02,to:.72,at:.27,limb:'RightHand',aim:'belly',range:.78,stun:22,push:.5,side:1,head:2,trunk:7},
  hook:{clip:'Hook',from:.02,to:.72,at:.28,limb:'RightHand',aim:'jaw',range:.76,stun:30,push:1.1,side:1,head:15,trunk:7},
  kick:{clip:'Kick',from:.1,to:1.5,at:.58,limb:'RightFoot',aim:'belly',range:.98,stun:36,push:1.8,side:0,head:2,trunk:9},
  left:{clip:'Left',from:.03,to:.62,at:.23,limb:'LeftHand',aim:'jaw',range:.76,stun:26,push:1,side:-1,head:14,trunk:7},
  upper:{clip:'Upper',from:0,to:.68,at:.29,limb:'RightHand',aim:'chin',range:.74,stun:34,push:1.2,side:.2,head:17,trunk:8,heavy:true},
  // The arm drawn far back: slow, seen from afar, and it fells a man.
  swing:{clip:'Swing',from:.04,to:.82,at:.36,limb:'RightHand',aim:'jaw',range:.80,stun:44,push:1.7,side:1,head:18,trunk:10,heavy:true,fells:true},
  front:{clip:'Front',from:.16,to:1.02,at:.40,limb:'RightFoot',aim:'belly',range:1.02,stun:38,push:2.5,side:0,head:2,trunk:11,heavy:true},
  round:{clip:'Round',from:.10,to:1.10,at:.41,limb:'RightFoot',aim:'ribs',range:.98,stun:48,push:1.9,side:1,head:9,trunk:13,heavy:true,fells:true},
  // At someone who is already on the ground.
  pound:{clip:'Body',from:.02,to:.78,at:.27,limb:'RightHand',aim:'chest',range:.52,stun:0,push:0,side:1,head:0,trunk:0,low:.34,bow:.62},
  stomp:{clip:'Kick',from:.1,to:1.5,at:.62,limb:'RightFoot',aim:'chest',range:.42,stun:0,push:0,side:0,head:0,trunk:0,low:.03,bow:.12},
  shove:{clip:null,from:0,to:.8,at:.21,limb:null,aim:'chest',range:.86,stun:30,push:2.3,side:0,head:4,trunk:6}
}
export const chain=['jab','cross','body','left','upper','swing']
export const kicks=['kick','front','round']
export const damage=m=>.55*m.stun

const points={chin:['Head',0,.0,.085],ribs:['Spine1',.10,.02,.09],face:['Head',0,.07,.10],jaw:['Head',.06,.03,.07],belly:['Spine',0,.05,.12],chest:['Spine2',0,.02,.12]}
// A point on the front of the body, whatever it is doing at the moment.
export function mark(rig,name){
  const [bone,x,y,z]=points[name]
  return rig.live(bone,new V(x,y,z)).add(pos(rig.bones[bone]))
}

export function createFighter(rig,model,hands){
  const {bones,joints}=rig,out=[],calm=[],goal=[],held=[],from=[]
  const pins={Left:null,Right:null}
  const free={Left:0,Right:0},turned=v=>v.applyQuaternion(model.quaternion)
  // Fists before the chin, the leading one further out, elbows down over the
  // ribs. The recorded hands were open and wide: nobody boxes like that here.
  function fists(dt,limb,shield){
    // The fist on the side of the shoulder that is ahead goes further out.
    const lead=Math.tanh(pos(bones.LeftArm).sub(pos(bones.RightArm)).dot(turned(new V(0,0,1)))/.10)
    for(const [s,n] of [['Left',1],['Right',-1]]){
      free[s]=damp(free[s],limb===s+'Hand'?1:0,limb===s+'Hand'?26:9,dt)
      const arm=bones[s+'Arm'],fore=bones[s+'ForeArm'],hand=bones[s+'Hand'],k=w*(1-free[s])
      if(k>.01){
        const chin=pos(bones.Head).lerp(pos(bones.Neck),.35)
        const sway=.008*Math.sin(clock*4.6+n),at=turned(new V(n*(.085-.022*shield),-.02+sway+.085*shield,.245+n*lead*.07*(1-shield)-.085*shield)).add(chin)
        reach(arm,fore,hand,at,turned(new V(n*.42,-1,-.12)),k)
        fore.updateMatrixWorld(true)
      }
      // Straight wrists. The palm looks inwards and turns down as the arm shoots out.
      const along=pos(hand).sub(pos(fore)).normalize(),out=ss(pos(hand).distanceTo(pos(arm))/(pos(arm).distanceTo(pos(fore))+pos(fore).distanceTo(pos(hand))),.72,.97)
      const palm=turned(new V(-n*(1-out),-out,-.35*(1-out)))
      hand.quaternion.slerp(rot(fore).invert().multiply(hands[s].turn({fingers:along,palm})),w)
      hands[s].clench(ss(w,0,.7))
      hand.updateMatrixWorld(true)
    }
  }
  const side=new V()
  let w=0,last=null,mix=1,clock=Math.random()*3,hips=null,was=null,strikeWeight=0,short=0,pent=0,shield=0,slip=0,lunge=0,low0=0,bow=0
  // strike: {move,time,target()} or null. guard 0..1. ground: height underfoot.
  function update(dt,strike,guard,ground,moving=0,cover=0,sway=null){
    shield=damp(shield,cover,cover>shield?22:9,dt);slip=damp(slip,sway?1:0,sway?20:8,dt);if(sway)side.set(sway.x,0,sway.z)
    const move=strike&&!strike.go&&moves[strike.move],clip=move?.clip
    const want=clip?1:guard
    w=want>w?Math.min(want,w+dt*(clip?11:6)):Math.max(want,w-dt*3.4)
    // Weight goes into the blow: a long step, bent knees, the trunk behind it.
    const foot=move?.limb?.endsWith('Foot'),going=clip&&strike.time<move.at+.16
    const lunged=lunge
    lunge=damp(lunge,going?(foot||move.low?.15:1):.3*guard,going?13:5.5,dt)
    low0=damp(low0,clip&&move.low||0,clip?9:5,dt);bow=damp(bow,going?(move.bow??.14):0,going?11:5,dt)
    strikeWeight=damp(strikeWeight,clip?1:0,clip?20:8,dt)
    if(w<=0){last=null;pins.Left=pins.Right=null;was=null;return false}
    clock+=dt
    const key=clip?strike:'guard'
    if(key!==last){
      if(held.length){held.forEach((q,i)=>(from[i]??=new Q()).copy(q));was=hips?.clone()||null;mix=0}
      last=key
    }
    mix=Math.min(1,mix+dt/(clip?.085:.22))
    const length=rig.clips.Guard.duration,u=clock/length%2
    rig.sample(clip||'Guard',clip?Math.min(move.to,move.from+strike.time):length*(u>1?2-u:u),out)
    const k=ss(mix,0,1)
    out.forEach((q,i)=>{(goal[i]??=new Q()).copy(q);if(mix<1&&from[i])goal[i].copy(from[i]).slerp(q,k);(held[i]??=new Q()).copy(goal[i])})
    // A wall right before him: he keeps the blow short and his body out of the wall.
    pent=damp(pent,strike&&!strike.low?1-(strike.room??1):pent*.9,strike?.time<.1?30:6,dt)
    const h=out.hips.clone()
    // No room to swing the leg: a short, low kick instead of a high one.
    short=damp(short,foot&&!strike.low?1-(strike.room??1):0,foot&&strike.time<.1?40:6,dt)
    if(short>.01){
      rig.sample('Guard',length*(u>1?2-u:u),calm)
      joints.forEach((b,i)=>{if(!rig.upper[i])goal[i].slerp(calm[i],.72*short)})
      h.lerp(calm.hips,.72*short)
    }
    if(mix<1&&was)h.lerp(was,1-k)
    hips=h.clone()
    const contact=out.contact
    // Walking keeps its own legs; only the arms and the chest stay on guard.
    joints.forEach((b,i)=>{const legs=!rig.upper[i];b.quaternion.slerp(goal[i],w*(legs?1-moving:1))})
    model.updateMatrixWorld(true)
    const low=w*(1-moving),hip=pos(bones.Hips)
    model.position.y+=(ground+h.y-.055*lunge-low0-.05*shield-.07*slip-hip.y)*low
    model.position.add(new V(h.x,0,h.z).applyQuaternion(model.quaternion).multiplyScalar(low*.6))
    model.position.add(new V(0,0,.07*lunge*low).applyQuaternion(model.quaternion))
    if(pent>.01)model.position.add(new V(0,0,-.24*pent*w).applyQuaternion(model.quaternion))
    // Behind both forearms he makes himself small; out of the way of a blow he
    // leans with the step.
    if(shield>.01){bones.Spine.rotateX(.16*shield*w);bones.Spine2.rotateX(.13*shield*w);bones.Head.rotateX(.16*shield*w)}
    if(slip>.01){const l=side.clone().applyQuaternion(model.quaternion.clone().invert());bones.Spine.rotateX(.34*l.z*slip);bones.Spine.rotateZ(-.42*l.x*slip);bones.Head.rotateZ(.2*l.x*slip)}
    bones.Spine.rotateX(bow*low*.45);bones.Spine1.rotateX(bow*low*.35);bones.Spine2.rotateX(bow*low*.2)
    model.updateMatrixWorld(true)
    const stride=Math.min(.05,Math.abs(lunge-lunged)/dt*.012)
    // Whichever foot is ahead steps further, the other stays behind.
    const ahead=new V(0,0,1).applyQuaternion(model.quaternion)
    const lead=Math.tanh(pos(bones.LeftFoot).sub(pos(bones.RightFoot)).dot(ahead)/.08)
    // Feet that carry weight stay where they are; no foot goes underground.
    for(const [i,s] of ['Left','Right'].entries()){
      const sole=bones[s+'Foot'],p=pos(sole),q=rot(sole)
      const down=contact>>i&1&&low>.85
      if(!down)pins[s]=null
      else if(!pins[s]||pins[s].distanceTo(p)>.34)pins[s]=p.clone()
      const to=p.clone()
      if(pins[s]){to.x=pins[s].x;to.z=pins[s].z}
      // The front foot reaches out, the back one drives.
      if(!(foot&&s==='Right'))to.add(new V(s==='Left'?.03:-.03,(s==='Left')===lead>0?stride:0,(s==='Left'?1:-1)*lead*((s==='Left')===lead>0?.20:.13)).applyQuaternion(model.quaternion).multiply(new V(lunge,1,lunge)).multiplyScalar(low))
      const toe=pos(bones[s+'ToeBase'])
      const sunk=Math.max(0,ground+.075-p.y,ground+.022-toe.y)
      to.y+=sunk*low
      if(to.distanceTo(p)<.002)continue
      reach(bones[s+'UpLeg'],bones[s+'Leg'],sole,to,pos(bones[s+'Leg']).sub(pos(bones[s+'UpLeg'])).add(new V(0,0,.12).applyQuaternion(model.quaternion)))
      setRot(sole,q);sole.updateMatrixWorld(true)
    }
    // The eyes stay on the other person however far the trunk leans.
    for(const [bone,share] of [['Neck',.45],['Head',.95]]){
      const gaze=rig.live('Head',new V(0,0,1)).normalize()
      const turn=new Q().setFromUnitVectors(gaze,new V(0,strike?.low?-.95:-.05,1).normalize().applyQuaternion(model.quaternion))
      const angle=2*Math.acos(Math.min(1,Math.abs(turn.w))),most=bone==='Neck'?.4:.65
      turn.slerp(new Q(),1-share*w*Math.min(1,most/Math.max(angle*share,.001)))
      setRot(bones[bone],turn.multiply(rot(bones[bone])));bones[bone].updateMatrixWorld(true)
    }
    if(hands)fists(dt,move?.limb,shield)
    // Guide the blow home.
    if(move?.limb&&strike.target){
      const t=strike.time,g=ss(t,move.at-.10,move.at)*(1-ss(t,move.at+.03,move.at+.19))
      if(g>.01){
        const s=move.limb.startsWith('Left')?'Left':'Right'
        const [a,b,c]=foot?['UpLeg','Leg','Foot']:['Arm','ForeArm','Hand'],tip=bones[s+c],p=pos(tip),at=strike.target()
        if(at){
          // The knuckles or the sole arrive, not the wrist or the ankle.
          const back=pos(bones[s+a]).sub(at).setY(0).normalize().multiplyScalar(foot?.10:.09)
          const d=at.clone().add(back).sub(p).clampLength(0,foot?move.heavy?.6:.95:move.low?.7:.42).multiplyScalar(g),q=rot(tip)
          reach(bones[s+a],bones[s+b],tip,p.clone().add(d),pos(bones[s+b]).sub(pos(bones[s+a])))
          setRot(tip,q);tip.updateMatrixWorld(true)
        }
      }
    }
    return true
  }
  return {update,reset(){w=0;last=null;held.length=0},get weight(){return w}}
}

// Head and trunk on springs: a blow throws them, the muscles bring them back.
// `big`: how much of it shows. The people he hits double up, both hands on the
// spot, for a good second and a half; seen from a phone it has to be plain.
export function createFlinch(rig,model,big=1){
  const {bones}=rig
  const x={hp:0,hy:0,hr:0,tp:0,ty:0,tr:0,sag:0},v={hp:0,hy:0,hr:0,tp:0,ty:0,tr:0,sag:0}
  let hold=0,span=.95,where='face',live=false,hunch=0,worn=0,pain=0
  return {
    // force: direction in the world.
    hit(force,move){
      const f=force.clone().setY(0).normalize().applyQuaternion(model.quaternion.clone().invert())
      const facing=f.z<0?1:-1
      if(move.aim==='belly'){
        // Folds round the blow, chin down.
        v.tp+=move.trunk*facing;v.hp+=6;v.sag+=1.5
      }else{
        v.hp+=f.z*move.head*(move.aim==='jaw'?.45:move.aim==='chin'?1.25:1);v.tp+=f.z*move.trunk*.7
        v.hy-=move.side*facing*move.head*(move.aim==='jaw'?1.1:.55);v.ty-=move.side*facing*move.trunk*.7
        v.hr-=f.x*move.head*.6+move.side*facing*(move.aim==='jaw'?4:0);v.tr-=f.x*move.trunk*.6
        v.sag+=.5
      }
      if(big>1&&!move.soft){for(const k in v)v[k]*=big;v.sag+=.6;pain=1}
      // Caught on the arms: a jerk, and the fists stay where they are.
      if(move.soft){live=true;return}
      hold=span=(move.aim==='belly'?1.5:.95)*(big>1?1.65:1);where=move.aim==='belly'?'belly':move.aim==='chest'?'':'face';live=true
    },
    // 0..1: how badly beaten. They fold over and their hands sink.
    wear(k){worn=k;if(k>.02)live=true},
    get busy(){return hold>0},
    update(dt,hands=true){
      if(!live)return
      let most=0
      for(const k in x){
        const head=k[0]==='h',stiff=head?150:k==='sag'?70:85
        v[k]+=dt*(-stiff*x[k]-(head?13:k==='sag'?12:11)*v[k]);x[k]+=v[k]*dt
        most=Math.max(most,Math.abs(x[k]),Math.abs(v[k])*.05)
      }
      // First thrown back, then bent over it.
      pain=hold>.25&&big>1?1:0;const bent=Math.max(worn,pain*(span-hold>.16?where==='belly'?1.25:.95:0))
      hunch=damp(hunch,bent,bent>hunch?7:2.2,dt)
      bones.Spine.rotateX(.26*hunch);bones.Spine1.rotateX(.20*hunch);bones.Spine2.rotateX(.10*hunch);bones.Head.rotateX((pain?.22:-.12)*hunch)
      const lim=(a,m)=>m*Math.tanh(a/m)
      bones.Spine.rotateX(lim(x.tp,.55)*.4);bones.Spine1.rotateX(lim(x.tp,.55)*.35);bones.Spine2.rotateX(lim(x.tp,.55)*.25)
      bones.Spine.rotateY(lim(x.ty,.5)*.5);bones.Spine2.rotateY(lim(x.ty,.5)*.5);bones.Spine1.rotateZ(lim(x.tr,.35))
      bones.Neck.rotateX(lim(x.hp,.75)*.45);bones.Head.rotateX(lim(x.hp,.75)*.55)
      bones.Neck.rotateY(lim(x.hy,.9)*.45);bones.Head.rotateY(lim(x.hy,.9)*.55)
      bones.Head.rotateZ(lim(x.hr,.5))
      model.updateMatrixWorld(true)
      // The knees give a little while the feet stay down.
      const sag=clamp(x.sag+.05*hunch,0,.22)
      if(sag>.003){
        const ends=['Left','Right'].map(s=>[s,pos(bones[s+'Foot']),rot(bones[s+'Foot'])])
        model.position.y-=sag;model.updateMatrixWorld(true)
        for(const [s,p,q] of ends){
          reach(bones[s+'UpLeg'],bones[s+'Leg'],bones[s+'Foot'],p,new V(0,0,1).applyQuaternion(model.quaternion))
          setRot(bones[s+'Foot'],q);bones[s+'Foot'].updateMatrixWorld(true)
        }
      }
      hold-=dt
      if(hands&&hold>0&&where){
        const k=ss(hold,0,.35)*(1-ss(hold,span-.2,span))
        const sides=where==='belly'||big>1?[['Left',1],['Right',-1]]:[['Left',1]]
        for(const [s,n] of sides){
          const at=where==='belly'?rig.live('Spine',new V(n*.055,.03+n*.03,.15)).add(pos(bones.Spine)):rig.live('Head',new V(n*.065,.02,.105)).add(pos(bones.Head))
          reach(bones[s+'Arm'],bones[s+'ForeArm'],bones[s+'Hand'],at,new V(n,-.9,-.2).applyQuaternion(model.quaternion),k)
        }
      }
      if(hold<=0&&most<.004&&hunch<.01&&!worn)live=false
    }
  }
}
