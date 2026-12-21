// One clock per actor. Pause during the outgoing blend, reset once moving.
export function quietIdle(random=Math.random){
  let time=0,first=true,next=0,angle=0
  const pose={look:0,shift:0}
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(10+x*(6*x-15))}
  return (dt,standing,weight)=>{
    if(!standing){
      if(weight<.01){time=0;first=true;pose.look=pose.shift=0}
      return pose
    }
    if(first||time>next+2.2){
      next=time+(first?4+random()*2:15+random()*16)
      angle=(random()<.5?-1:1)*(.085+.055*random())
      first=false
    }
    time+=dt
    const u=time-next
    pose.look=angle*(smooth(u/.72)-smooth((u-1.22)/.93))
    pose.shift=.39*smooth(time/3)*Math.sin(.39*time+.58*Math.sin(.21*time))
    return pose
  }
}
