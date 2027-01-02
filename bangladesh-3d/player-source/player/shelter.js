// Where it is dry: under eaves, on verandas, before the shops, at the tea stall. It
// is looked for round him a little at a time and remembered, for roofs do not move.
// Not in the middle of somebody's room: a place from which one sees the open sky.
const {hypot,sin,cos,round,atan2,PI,abs}=Math
const STEP=1.25,RINGS=[];for(let i=-15;i<=15;i++)for(let j=-15;j<=15;j++){const d=hypot(i,j)*STEP;if(d<18.5)RINGS.push([i,j,d])}RINGS.sort((a,b)=>a[2]-b[2])
export function shelters(ph,s){
 const known=new Map(),taken=new Set(),out={taken,rays:0};let left=0
 const covered=(x,y,z)=>{left--;out.rays++;return ph.dry(x,y,z)}
 // Yaw in which he looks out from there, or null where it is wet or nobody can stand.
 function place(i,j,y){
  const k=i+':'+j+':'+round(y/1.2);let v=known.get(k);if(v!==undefined)return v
  const x=i*STEP,z=j*STEP;v=null
  if(ph.ways.free(x,z,y)&&!ph.onRoad(x,z)&&covered(x,y,z))for(let a=0;a<8&&!v;a++){const X=x+2.3*sin(a*PI/4),Z=z+2.3*cos(a*PI/4);if(ph.ways.line(x,z,y,X,Z)!==null&&!covered(X,y,Z))v={x,z,y,yaw:a*PI/4}}
  // Not under a beam or at the very edge, where one shoulder gets wet.
  if(v&&![[.5,.5],[-.5,.5],[.5,-.5],[-.5,-.5]].every(([u,w])=>covered(x+u,y,z+w)))v=null
  if(known.size>40000)known.clear();known.set(k,v);return v
 }
 // `seek` is kept by him who looks: undefined while it is not decided, null if there
 // is nothing. `far`: he finds his way round corners, else only what lies open to him.
 out.find=(seek,x,z,y,{most=17,far=false}={})=>{
  if(seek.at===undefined){seek.at=0;seek.i=round(x/STEP);seek.j=round(z/STEP)}
  while(seek.at<RINGS.length&&RINGS[seek.at][2]<=most){
   if(left<=0)return undefined
   const r=RINGS[seek.at++],q=place(seek.i+r[0],seek.j+r[1],y);if(!q)continue
   let full=false;for(const t of taken)if(hypot(t.x-q.x,t.z-q.z)<.7){full=true;break}
   if(full||!ph.ways.free(q.x,q.z,q.y)||ph.danger?.over(q.x,y,q.z,.4)||!far&&ph.ways.line(x,z,y,q.x,q.z)===null)continue
   return q
  }
  return null
 }
 out.take=q=>{const t={x:q.x,z:q.z,yaw:q.yaw};taken.add(t);return t}
 out.leave=t=>{taken.delete(t)}
 // Has he a roof over his head where he stands?
 const over=new Map()
 out.over=(x,y,z)=>{const k=round(x*1.6)+':'+round(z*1.6)+':'+round(y/1.2);let v=over.get(k);if(v===undefined){if(left<=-12)return null;v=covered(x,y,z);if(over.size>20000)over.clear();over.set(k,v)}return v}
 // Houses out in the country are only put up when he comes near: what was open land
 // from afar is looked at anew.
 let px=NaN,pz=NaN
 out.tick=()=>{left=22;if(!(hypot(s.p.x-px,s.p.z-pz)<14)){px=s.p.x;pz=s.p.z;for(const [k,v] of known)if(!v)known.delete(k);for(const [k,v] of over)if(!v)over.delete(k)}}
 return out
}
