import {MathUtils} from 'three'
const {smoothstep,clamp,lerp}=MathUtils
// Two footfalls per deep tread. Contact positions stay fixed in world space.
export function stairPose(stairs,p,settle=0){
  const {front,depth,rise,count}=stairs
  const stride=depth/2
  const progress=(p.z-front)/stride
  const phase=lerp(progress,Math.round(progress),settle)
  const k=Math.floor(phase),u=phase-k
  const height=i=>rise*clamp(Math.floor(i/2)+1,0,count)
  const stance=height(k),behind=height(k-1),ahead=height(k+1)
  const lift=smoothstep(u,0,.53)
  const travel=smoothstep(u,.06,.98)
  const swingY=lerp(behind,ahead,lift)+.073*Math.sin(Math.PI*u)**2
  const pelvis=lerp(behind,stance,smoothstep(u,0,1))-.042+.023*Math.sin(Math.PI*u)**2
  return {pelvis,phase,feet:[0,1].map(i=>{
    const support=(k&1)===i
    return {z:front+stride*(k+.34+(support?0:2*travel-1)),y:support?stance:swingY}
  })}
}
