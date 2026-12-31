// Out of the way: the nearest place beside the road where one can stand, on the
// same level, with nothing between, and nobody there already.
const {hypot,sin,cos,atan2,PI}=Math
export function asides(ph){
 const clear=(x,z)=>{if(ph.onRoad(x,z))return false;for(let i=0;i<4;i++)if(ph.onRoad(x+.7*sin(i*PI/2),z+.7*cos(i*PI/2)))return false;return true}
 // `taken(x,z)`: somebody else stands there. `from`: where he was, when he looks for a place about something else.
 return (p,{taken=()=>false,most=8,from=p}={})=>{
  if(!ph.ways||!ph.onRoad?.(p.x,p.z))return null
  const a0=atan2(from.x-p.x,from.z-p.z)||0
  for(let r=.8;r<=most;r+=.6)for(let i=0;i<14;i++){
   const a=a0+(i%2?1:-1)*Math.ceil(i/2)*PI/7,x=p.x+sin(a)*r,z=p.z+cos(a)*r
   if(!clear(x,z)||taken(x,z)||!ph.ways.free(x,z,p.y)||ph.danger?.over(x,p.y,z,.45))continue
   const y=ph.ways.line(from.x,from.z,from.y??p.y,x,z);if(y===null||Math.abs(y-p.y)>.6)continue
   return {x,z,y}
  }
  return null
 }
}
