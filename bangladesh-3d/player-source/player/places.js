import layout from '../layout.json' with {type:'json'}
import parcels from '../parcels.json' with {type:'json'}
// Where each sound of a place comes from. Heard in full within `full` metres and
// not at all beyond `none`. `every`: a single sound, about that many seconds apart.
const {sin,cos,PI}=Math
const SHOPS='grocery tea vegetables fish fruit rice clothing tailor pharmacy barber restaurant sweets cycle recharge hardware stationery agriculture fuchka'.split(' ')
const LOUD={fish:.62,tailor:.55,hardware:.5,restaurant:.7,cycle:.65,recharge:.4,tea:.7}
export function places(stalls){
 const spots=[],add=(name,x,z,full,none,gain,more)=>spots.push({name,x,z,full,none,gain,...more})
 // A point of a building's own ground plan, out on the map.
 const out=(b,a,x,z)=>[b.x+x*cos(a)+z*sin(a),b.z-x*sin(a)+z*cos(a)]
 for(const b of stalls){
  const kind=SHOPS[b.i],{x,z}=b.g.position
  add(kind==='tea'?'tea':'s_'+kind,x,z,4,12,LOUD[kind]||.75,kind==='recharge'?{every:11}:{})
 }
 const homes=[]
 for(const b of layout.buildings){
  const a=b.rotation*PI/180
  if(b.type==='home'){homes.push(b);add('pump',...out(b,a,5.63,4.58),3,15,.52,{open:true})}
  if(b.type==='mosque')add('mosque',b.x,b.z,22,46,.65,{steady:true})
  if(b.type==='secondary'){add('secondary',b.x,b.z,34,72,.55,{steady:true});add('schoolbell',b.x,b.z,34,90,.45,{every:75})}
  if(b.type==='primary'){add('primary',b.x,b.z,28,64,.55,{steady:true,open:true})}
  if(b.type==='clinic')add('clinic',b.x,b.z,11,24,.6,{steady:true})
  if(b.type==='council')add('office',b.x,b.z,12,27,.55)
 }
 for(const b of parcels.sites){
  if(b.kind==='home'){
   homes.push(b)
   add('pump',...out(b,b.a,-5.67,4.3),3,15,.52,{open:true});add('kitchen',...out(b,b.a,0,-4.93),3.5,14,.7)
  }
  if(b.kind==='farm')add('pump',...out(b,b.a,5,15.6),3,15,.52,{open:true})
  if(b.kind==='masjid')add('mosque',b.x,b.z,11,28,.6,{steady:true})
  if(b.kind==='madrasa')add('madrasa',b.x,b.z,12,34,.55,{steady:true})
  if(b.kind==='hall')add('office',b.x,b.z,11,24,.5)
  if(b.kind==='stand'||b.kind==='bus')add('stand',b.x,b.z,7,26,.45,{open:true})
 }
 add('station',102,88,8,28,.45,{every:14,night:true})
 for(const {points:[a,b]} of layout.bridges)add('bridge',(a[0]+b[0])/2,(a[1]+b[1])/2,20,38,.5,{steady:true,night:true})
 for(const [x,z,w,h] of layout.ponds)add('pond',x,z,(w+h)/2+3,(w+h)/2+18,.6,{every:9,night:true})
 // Fields and orchards are wide: the point of them nearest to him, moved along.
 const wide=(name,[x0,z0,x1,z1],none,gain)=>{
  const q={name,full:1,none,gain,steady:true,night:true,box:[x0,z0,x1,z1],x:0,z:0};spots.push(q)
 }
 for(const b of layout.fields)wide('paddy',b,30,.5)
 for(const b of layout.orchards)wide('orchard',b,26,.6)
 return {homes,spots}
}
