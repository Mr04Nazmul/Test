// Where things are for those of this story: the rooms of the house, the offices
// of both sides, the ground for the great meeting, homes.
import parcels from '../../parcels.json'
import layout from '../../layout.json'
const {sin,cos,PI}=Math
export const RIVAL_HOME='home-147',CAMP=[74,91,PI],KCAMP=[-37,109,0],GROUND=[73,131,PI],UNION=[-55,-333.6],POLLS=[366,62]
export const HOMES=[...parcels.sites.filter(s=>s.kind==='home').map(s=>({id:s.id,x:s.x,z:s.z,a:s.a,door:s.access[0]})),...layout.buildings.filter(b=>b.type==='home').map(b=>({id:b.id,x:b.x,z:b.z,a:b.rotation*PI/180,door:b.access[0]}))].filter(h=>h.id!=='home-176'&&h.door)
export function places(manor,ground){
 const W=(x,z,yaw)=>({x,z,y:ground(x,z),yaw}),off=([X,Z,A],x,z,yaw=0)=>W(X+x*cos(A)+z*sin(A),Z-x*sin(A)+z*cos(A),yaw+A)
 const rival=HOMES.find(h=>h.id===RIVAL_HOME),R=[rival.x,rival.z,rival.a],near=[...HOMES].filter(h=>h.id!==RIVAL_HOME).sort((a,b)=>Math.hypot(a.x-40,a.z-120)-Math.hypot(b.x-40,b.z-120))
 const door=h=>W(h.door[0],h.door[1],h.a+PI)
 // Where one waits before he sits down on each of the seats.
 const APPROACH={desk:[-3.7,-21.4],dine1:[.4,-18.9],dine2:[.4,-18.9],dine3:[.4,-22.0],dine4:[.4,-22.0],sofa1:[-1.6,-16.0],sofa2:[-1.6,-16.9],sofa3:[1.1,-16.4],wait1:[-6.4,-15.6],wait2:[-6.4,-16.4],wait3:[-6.4,-17.2],visitor1:[-5.5,-18.95],visitor2:[-4.3,-18.95],driver:[-9.5,-16.3],garden1:[4.5,6.2],garden2:[6.1,6.2],garden3:[5.3,5.5],gatekeeper:[2.75,7.3]}
 const camp=(C,i)=>off(C,[.2,-1.4,1.4,-2.2,2.3,-3.4,3.4,0][i%8],[-1.0,-1.5,-1.6,-2.4,-2.5,-1.2,-1.3,.9][i%8],PI)
 const o={}
 // Each has a place of his own there: the one his name gives, or the next free one.
 const held=new Map(),slot=(what,who,n,want)=>{let l=held.get(what);if(!l)held.set(what,l=new Map());if(!who)return want%n;for(const [k,id] of l)if(id===who.id)return k;for(let i=0;i<n;i++){const k=(want+i)%n;if(!l.has(k)){l.set(k,who.id);return k}}return want%n}
 // Gives {x,y,z,yaw,seat?}. `who` for those places where each has his own.
 return Object.assign(o,{W,off,rival,near,door,camp,slot,CAMP,KCAMP,GROUND,UNION,POLLS,HOMES,at(name,who){
  if(Array.isArray(name))return {x:name[0],z:name[1],y:name[2]??ground(name[0],name[1]),yaw:name[3]}
  const n=who?[...who.id].reduce((a,c)=>a+c.charCodeAt(0),0):0
  let k;if((k=/^chair(\d+)$/.exec(name))){const i=+k[1]-1,r=i/5|0,c=i%5;const l=[.2+c*1.1,-10.5-r*.92],p=manor.at([l[0],l[1]+.5,0]);p.seat=manor.seat([l[0],.50,l[1],0]);return p}
  if(APPROACH[name]){const [x,z]=APPROACH[name],p=manor.at([x,z,0]);p.seat=manor.seat(name);return p}
  if(name==='garden')return manor.at([[4,6.2,PI/2],[6.6,6.2,-PI/2],[5.3,4.9,0]][n%3])
  if(name==='bath'&&who?.id==='motaleb')return manor.at([-9.6,-20.4,PI])
  if(name==='bed'||name==='bath'||name==='bedroom')return Object.assign(manor.at('stair'),{inside:true})
  if(name==='servant'||name==='sleep')return Object.assign(manor.at('servant'),{sleep:true})
  if(name==='meeting')return manor.at([4.6,-8.9,PI+.5])
  if(name==='union')return W(-55,-333.6,0)
  if(name==='market')return W(20+slot('market',who,24,n),102.2,PI)
  if(name==='teastall')return (k=>W(-14+(k>>1)*1.1,96.2+k%2*.9,k%2?PI:0))(slot('tea',who,10,n))
  if(name==='camp')return camp(CAMP,who?.id==='motaleb'?0:1+slot('camp',who,7,n))
  if(name==='kcamp')return camp(KCAMP,who?.id==='karim'?0:1+slot('kcamp',who,7,n))
  if(name==='khome')return Object.assign(door(rival),{inside:true})
  if(name==='kyard')return off(R,2.5,9.5,PI)
  if((k=/^whome(\d+)$/.exec(name)))return Object.assign(door(near[+k[1]]),{inside:true})
  if((k=/^rhome(\d+)$/.exec(name)))return Object.assign(door(near[6+ +k[1]]),{inside:true})
  if(name==='station')return Object.assign(W(102+(who?.id==='police2'?1.2:who?.id==='police3'?-1.2:0),97.5,0),{inside:true})
  if((k=/^ohome(\d+)$/.exec(name)))return Object.assign(door(near[14+ +k[1]]),{inside:true})
  if(name==='pahome'||name==='anis')return Object.assign(door(near[5]),{inside:true})
  try{return manor.at(name)}catch{console.error('no such place',name,who?.id);return manor.at('porch')}
 }})
}
