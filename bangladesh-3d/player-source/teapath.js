// Where one walks in the tea garden: from its gate on the road up to the round
// house on the hill. Only numbers, for the plants, the trees and the ground.
import lookout from './lookout.json' with {type:'json'}
const {hypot,min,max}=Math
export const TOP=[-50,-770],GATE=[33.2,-753.4]
export const walk=[[37.6,-753.6],[33.2,-753.4],[27,-755.5],[19,-760.5],[8,-762],[-3,-757.5],[-14,-757],[-25,-763],[-34,-772.5],[-41,-774],[-47.4,-770.9]]
// The lookout on the high hill of the outer ring, and the way up to it.
export const PEAK=lookout.top,climb=lookout.walk
const near=(walk,x,z)=>{
 let best=99
 for(let i=1;i<walk.length;i++){const [a,b]=walk[i-1],u=walk[i][0]-a,v=walk[i][1]-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));best=min(best,hypot(x-a-t*u,z-b-t*v))}
 return best
}
export function offWalk(x,z){
 if(x>-56&&x<42&&z>-782&&z<-745)return near(walk,x,z)
 return x>940&&x<1095&&z>-1312&&z<-1058?near(climb,x,z):99
}
// Room for the gate, the shed where the leaf is weighed, and the round house.
export const SHED=[25.2,-746.6]
export const open=(x,z)=>offWalk(x,z)<1.5||hypot(x-TOP[0],z-TOP[1])<5.6||hypot(x-SHED[0],z-SHED[1])<5.5
// A tree must not stand in the way or in the view.
export const felled=t=>offWalk(t.x,t.z)<2.4||hypot(t.x-TOP[0],t.z-TOP[1])<11||hypot(t.x-PEAK[0],t.z-PEAK[1])<14||hypot(t.x-SHED[0],t.z-SHED[1])<6.5
export const ROW=1.32,LANE=7
