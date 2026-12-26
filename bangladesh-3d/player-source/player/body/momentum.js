// Ground movement of a 68 kg person. The feet can only push as hard as the
// surface grips, starting is quicker than speeding up at a run, and a fast
// runner has to follow a curve or brake before turning back.
import {MathUtils as M} from 'three'
const g=9.81
// Friction between a sandal and each surface, dry and wet.
const grip={road:[.85,.5],asphalt:[.85,.52],concrete:[.85,.5],brick:[.8,.46],wood:[.7,.36],grass:[.66,.4],earth:[.68,.34],soil:[.68,.34],mud:[.42,.24],
  sand:[.55,.55],tin:[.6,.3]}
export function friction(type,wet){
  const [dry,soaked]=grip[type]||grip.soil
  return M.lerp(dry,soaked,M.clamp(wet,0,1))
}
export const PACE={slow:.63,walk:1.4,jog:2.5,run:3.7,sprint:5.3}

export function createMomentum(){
  let x=0,z=0,held=0
  const state={mu:.8,demand:0,brake:0,lateral:0}
  return {
    state,
    get x(){return x},get z(){return z},
    get speed(){return Math.hypot(x,z)},
    set(nx,nz){x=nx;z=nz},
    // Collision response: keep only the part of the velocity that got through.
    absorb(px,pz){
      const v=Math.hypot(x,z)
      if(v<.05)return 0
      const kept=M.clamp((px*x+pz*z)/(v*v),0,1)
      // Keep pushing for a moment: stepping up a kerb or stair needs the speed
      // that a wall would take away.
      held=kept<.97?held+1:0
      if(held>9&&v>PACE.walk+.05){x=M.lerp(x,px,.5);z=M.lerp(z,pz,.5)}
      return v*(1-kept)
    },
    step(dt,wx,wz,grounded,limitSpeed){
      const speed=Math.hypot(x,z),want=Math.min(limitSpeed,Math.hypot(wx,wz))
      state.brake=state.lateral=state.demand=0
      if(!grounded){
        // A little steering in the air, no thrust.
        if(want>.1){
          const k=want/Math.hypot(wx,wz),ex=wx*k-x,ez=wz*k-z,e=Math.hypot(ex,ez)||1
          const f=Math.min(1,dt*1.6/e);x+=ex*f;z+=ez*f
        }
        return
      }
      const hold=state.mu*g
      if(want<.02){
        if(speed<1e-4){x=z=0;return}
        // Short steps at a walk, hard heel braking from a sprint.
        const ask=M.lerp(4.6,6.6,M.smoothstep(speed,1.5,5))
        const a=Math.min(ask,hold*.86)
        // Easing off is careful. Only soft wet ground slides away under it.
        state.demand=.55*ask/hold;state.brake=a
        const k=Math.max(0,speed-a*dt)/speed;x*=k;z*=k
        return
      }
      const dx=wx/Math.hypot(wx,wz),dz=wz/Math.hypot(wx,wz)
      if(speed<.35){
        // Standing start: push off directly towards the goal.
        const a=Math.min(6.2,hold*.8)*dt,ex=dx*want-x,ez=dz*want-z,e=Math.hypot(ex,ez)
        const f=e>a?a/e:1;x+=ex*f;z+=ez*f
        return
      }
      const fx=x/speed,fz=z/speed,cos=fx*dx+fz*dz,sin=fz*dx-fx*dz
      const angle=Math.atan2(sin,cos)
      const back=Math.abs(angle)>2&&speed>1.1
      // Curve towards the goal with the sideways grip that is available.
      const ask=M.lerp(9,7.4,M.smoothstep(speed,1.3,5))
      const side=Math.min(ask,hold*.82)
      const turn=back?0:M.clamp(angle*9,-side/speed,side/speed)
      state.lateral=turn*speed
      // Ease off through a bend that is tighter than this speed allows.
      const bend=M.clamp(1.12-Math.abs(angle)/2.1,.3,1)
      const goal=back?0:Math.max(Math.min(want,1),want*bend)
      let next=speed
      if(goal<speed){
        const a=Math.min(back?6.8:M.lerp(4.2,5.2,M.smoothstep(speed,1.5,5)),hold*.84)
        next=Math.max(goal,speed-a*dt);if(speed-goal>.6)state.brake=a
        if(back)state.demand=6.8/hold
      }else{
        // Leg thrust fades as the stride rate approaches its limit.
        const a=Math.min(Math.max(1.15,6.2*(1-speed/6.3)),hold*.8)
        next=Math.min(goal,speed+a*dt)
      }
      if(Math.abs(turn)>=side/speed-1e-6)state.demand=Math.max(state.demand,ask/hold)
      const s=Math.sin(turn*dt),c=Math.cos(turn*dt)
      x=(fx*c+fz*s)*next;z=(fz*c-fx*s)*next
    }
  }
}
