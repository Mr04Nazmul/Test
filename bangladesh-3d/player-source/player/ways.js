// The way for anybody to anywhere, on foot or in a car, over open ground, round
// walls and hedges, through gates and up stairs. It reads the list of solid
// boxes the whole village is made of, not the physics, which only has what is
// close to the player. What it has found out about a spot it keeps.
const {abs,floor,hypot,min,max,round,ceil}=Math
const CELL=.5,FOOT=.27,CAR=1.12,TILE=8,HEAD=1.55,STEP=.47
export function ways(boxes,ground){
 // ---- what stands where ------------------------------------------------------
 const tiles=new Map(),key=(i,j)=>(i+4096)*8192+j+4096
 // Its three axes; the one that points up most is its height.
 const shape=({pos:c,size:s,q})=>{
  const {x,y,z,w}=q,ax=[[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)],[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]],h=[s.x/2,s.y/2,s.z/2]
  let k=1;for(const i of [0,2])if(abs(ax[i][1])>abs(ax[k][1])+.01)k=i
  const n=ax[k][1]<0?ax[k].map(v=>-v):ax[k],[a,b]=[0,1,2].filter(i=>i!==k)
  const wide=i=>h[0]*abs(ax[0][i])+h[1]*abs(ax[1][i])+h[2]*abs(ax[2][i]),X=wide(0),Z=wide(2),box={c,n,hn:h[k],flat:n[1]>.72,X,Z}
  if(n[1]>.72){const f=i=>{const l=hypot(ax[i][0],ax[i][2])||1;return [ax[i][0]/l,ax[i][2]/l,h[i]*l]};box.u=f(a);box.v=f(b)}else{box.u=[1,0,X];box.v=[0,1,Z];box.hy=wide(1)}
  return box
 }
 // Only noted down where it stands: most of the land nobody ever asks about,
 // and worked out for all of it the shapes took a great deal of memory.
 const place=boxes=>{for(const b of boxes){
  const {c,X,Z}=shape(b)
  if(!(X<200&&Z<200))continue
  for(let i=floor((c.x-X-CAR)/TILE);i<=floor((c.x+X+CAR)/TILE);i++)for(let j=floor((c.z-Z-CAR)/TILE);j<=floor((c.z+Z+CAR)/TILE);j++){const t=key(i,j);(tiles.get(t)||tiles.set(t,[]).get(t)).push(b)}
 }}
 const standsAt=t=>{const l=tiles.get(t);if(l)for(let i=l.length;i--&&l[i].pos;)l[i]=shape(l[i]);return l}
 place(boxes)
 // The floors to stand on at a point: [height, free on foot, free for a car], lowest first.
 const spots=new Map(),none=[]
 function spot(i,j){
  const id=key(i,j);let out=spots.get(id);if(out)return out
  const x=i*CELL,z=j*CELL,g=ground(x,z),near=standsAt(key(floor(x/TILE),floor(z/TILE)))
  if(!near){out=g>.9?[[g,true,true]]:none;spots.set(id,out);return out}
  const at=[],tops=g>.9?[g]:[]
  for(const b of near){
   const dx=x-b.c.x,dz=z-b.c.z,u=max(0,abs(dx*b.u[0]+dz*b.u[1])-b.u[2]),v=max(0,abs(dx*b.v[0]+dz*b.v[1])-b.v[2]),d=hypot(u,v);if(d>CAR)continue
   let low,high;if(b.flat){const y=b.c.y-(b.n[0]*dx+b.n[2]*dz)/b.n[1],t=b.hn/b.n[1];low=y-t;high=y+t}else{low=b.c.y-b.hy;high=b.c.y+b.hy}
   at.push([d,low,high]);if(d<.02&&b.flat&&high>g+.04)tops.push(high)
  }
  tops.sort((a,b)=>a-b);out=[]
  for(const y of tops){
   if(out.length&&y-out.at(-1)[0]<.06)continue
   // Inside something that is itself stepped on, as the floor under a stair.
   if(at.some(([d,low,high])=>d<.02&&low<y+.03&&high>y+.045&&high<y+STEP))continue
   let foot=true,car=y<g+.3
   for(const [d,low,high] of at){if(high<y+(d<FOOT?.30:.34)||low>y+HEAD+.45)continue
    if(d<FOOT&&low<y+HEAD&&high>y+STEP)foot=false
    if(low<y+2.1)car=false}
   if(foot||car)out.push([y,foot,car])
  }
  if(!out.length)out=none;if(spots.size>400000)spots.clear();spots.set(id,out);return out
 }
 // Which of the floors there one gets to from height y.
 function level(i,j,y,reach=STEP){const l=spot(i,j);let best=-1,d=reach;for(let k=0;k<l.length;k++){const e=abs(l[k][0]-y);if(l[k][1]&&e<d){d=e;best=k}}return best}
 // What stands about for a while, a car above all: [x, z, sin, cos, half width, half length].
 let standing=[]
 const held=(x,z,m=.3)=>standing.some(([X,Z,s,c,w,l])=>{const dx=x-X,dz=z-Z;return abs(dx*c-dz*s)<w+m&&abs(dx*s+dz*c)<l+m})
 // How far inside one of them, less than nothing outside. Too close to it one may only go
 // along it or away.
 const depth=(x,z)=>{let most=-9;for(const [X,Z,s,c,w,l] of standing){const dx=x-X,dz=z-Z;most=max(most,min(w-abs(dx*c-dz*s),l-abs(dx*s+dz*c)))}return most}
 const nearer=(x,z,X,Z,m)=>{const a=depth(X,Z);if(a<=-m)return false;const b=depth(x,z);return a>b+.02&&!(b>-m&&a<-.22)}
 // Free all along a straight line on foot, or for a car; the height at its end or null.
 // `exact`: measured to what stands there itself, not only from one mark of the map to the next.
 function line(x,z,y,X,Z,car=false,exact=false){
  const n=ceil(hypot(X-x,Z-z)/.3)
  if(!car&&standing.length&&!held(x,z,.05))for(let k=1;k<=n;k++)if(held(x+(X-x)*k/n,z+(Z-z)*k/n,exact?.32:.24))return null
  for(let k=0;k<=n;k++){const i=round((x+(X-x)*k/(n||1))/CELL),j=round((z+(Z-z)*k/(n||1))/CELL),l=spot(i,j),m=car?l.findIndex(f=>f[2]&&abs(f[0]-y)<.6):level(i,j,y);if(m<0)return null;y=l[m][0];if(exact&&k>1&&k<n&&snug(x+(X-x)*k/n,z+(Z-z)*k/n,y))return null}
  return y
 }
 // Something right at his elbow there?
 function snug(x,z,y,m=.25){
  for(const b of standsAt(key(floor(x/TILE),floor(z/TILE)))||[]){const dx=x-b.c.x,dz=z-b.c.z,u=max(0,abs(dx*b.u[0]+dz*b.u[1])-b.u[2]),v=max(0,abs(dx*b.v[0]+dz*b.v[1])-b.v[2]);if(u*u+v*v>m*m)continue
   let low,high;if(b.flat){const h=b.c.y-(b.n[0]*dx+b.n[2]*dz)/b.n[1],t=b.hn/b.n[1];low=h-t;high=h+t}else{low=b.c.y-b.hy;high=b.c.y+b.hy}
   if(low<y+HEAD&&high>y+STEP)return true}
  return false
 }
 // Shut in there between walls and `cars`, with no way out on foot?
 function pocket(x,z,y,cars=[],enough=90){
  const keep=standing;standing=cars
  try{const I=round(x/CELL),J=round(z/CELL);let l=level(I,J,y,.8);if(l<0)return true
   const list=[[I,J,spot(I,J)[l][0]]],seen=new Set([key(I,J)])
   for(let n=0;n<list.length;n++){if(list.length>enough)return false;const [i,j,h]=list[n];for(let d=0;d<4;d++){const [a,b]=DIR[d],k=key(i+a,j+b);if(seen.has(k))continue;const m=level(i+a,j+b,h);if(m<0||nearer(i*CELL,j*CELL,(i+a)*CELL,(j+b)*CELL,.2))continue;seen.add(k);list.push([i+a,j+b,spot(i+a,j+b)[m][0]])}}
   return true}finally{standing=keep}
 }
 // A fence or a thin wall between two points close together?
 function split(x,z,y,X,Z){
  for(const t of new Set([key(floor(x/TILE),floor(z/TILE)),key(floor(X/TILE),floor(Z/TILE))]))for(const b of standsAt(t)||[]){
   const low=b.flat?b.c.y-b.hn:b.c.y-b.hy,high=b.flat?b.c.y+b.hn:b.c.y+b.hy;if(low>y+HEAD||high<y+STEP)continue
   let t0=0,t1=1;for(const [a,c,h] of [b.u,b.v]){const p=(x-b.c.x)*a+(z-b.c.z)*c,d=(X-x)*a+(Z-z)*c;if(abs(d)<1e-6){if(abs(p)>h){t0=2;break}continue}const m=(-h-p)/d,n=(h-p)/d;t0=max(t0,min(m,n));t1=min(t1,max(m,n))}
   if(t0<=t1&&t0>.001)return true
  }
  return false
 }
 // ---- the search -------------------------------------------------------------
 const tight=(i,j,y)=>level(i+1,j,y)<0||level(i-1,j,y)<0||level(i,j+1,y)<0||level(i,j-1,y)<0
 const LEVELS=8,DIR=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.415],[1,-1,1.415],[-1,1,1.415],[-1,-1,1.415]]
 // Runs a little at a time: `yield`s after some hundred steps. `from` {x,y,z}.
 // `hard`: not content with the other side of a fence, close as that may be.
 // On foot to `to` {x,y,z}. Without `to`: from there to where a car can stand,
 // and on as a car until `road(x,z)`. Gives {points, change} or null; `change` is the first
 // point where a car can be. `most` limits how far afield it looks.
 function*search(from,to,{most=60,road=null,near=.45,hard=false,gap=hard?.5:.3,squeeze=true}={}){
  let barred=false // By a car, that is, not by a wall.
  const R=ceil(most/CELL),W=2*R+1,I=round(from.x/CELL)-R,J=round(from.z/CELL)-R,cost=new Map(),prev=new Map(),heapK=[],heapF=[]
  const push=(k,f)=>{let i=heapK.length;heapK.push(k);heapF.push(f);while(i){const p=i-1>>1;if(heapF[p]<=f)break;heapK[i]=heapK[p];heapF[i]=heapF[p];i=p}heapK[i]=k;heapF[i]=f}
  const pop=()=>{const k=heapK[0],K=heapK.pop(),F=heapF.pop(),n=heapK.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&heapF[c+1]<heapF[c])c++;if(heapF[c]>=F)break;heapK[i]=heapK[c];heapF[i]=heapF[c];i=c}heapK[i]=K;heapF[i]=F}return k}
  const id=(i,j,l,m)=>((j*W+i)*LEVELS+min(l,LEVELS-1))*2+m
  // He may stand a little inside what is not free: begin from what is free about him.
  for(let r=0;r<=(to?2:5)&&(!to||!cost.size);r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(max(abs(a),abs(b))!==r)continue;const l=level(I+R+a,J+R+b,from.y,to?r?.8:.6:1.35);if(l>=0&&!(to&&split(from.x,from.z,from.y,(I+R+a)*CELL,(J+R+b)*CELL))){const k=id(R+a,R+b,l,0);cost.set(k,hypot(a,b));push(k,hypot(a,b))}}
  const guess=(i,j)=>to?1.15*hypot((I+i)*CELL-to.x,(J+j)*CELL-to.z)/CELL:0,done=new Set();let n=0,end=-1,best=-1,bestD=Infinity,since=0
  while(heapK.length){
   const k=pop();if(done.has(k))continue;done.add(k);if(++n%24===0)yield
   const m=k&1,q=k>>1,l=q%LEVELS,c=(q-l)/LEVELS,i=c%W,j=(c-i)/W,x=(I+i)*CELL,z=(J+j)*CELL,here=spot(I+i,J+j)[l],g=cost.get(k)
   if(!here)continue
   if(to){const d=hypot(x-to.x,z-to.z)+2*max(0,abs(here[0]-to.y)-.6);if(d<bestD){bestD=d;best=k;since=done.size}const up=abs(here[0]-to.y);if(d<near+CELL*.5||up<1.35&&hypot(x-to.x,z-to.z)<.95){end=k;break}}
   // As good as there: he is up on something, and this is right beside it.
   if(done.size>(to?60000:160000)||to&&!hard&&bestD<3.2&&done.size-since>1500)break
   else if(m&&road(x,z)){end=k;break}
   if(!to&&!m&&here[2]){const o=k+1;if(!(cost.get(o)<=g)){cost.set(o,g);prev.set(o,k);push(o,g)}}
   for(const [a,b,w] of DIR){
    const u=i+a,v=j+b;if(u<0||v<0||u>=W||v>=W)continue
    const f=spot(I+u,J+v);let o=-1
    if(m)o=f.findIndex(e=>e[2]&&abs(e[0]-here[0])<.45);else o=level(I+u,J+v,here[0])
    if(o<0)continue
    if(to&&standing.length&&hypot(x-to.x,z-to.z)>1.2&&nearer(x,z,x+a*CELL,z+b*CELL,gap)){barred=true;continue}
    // Not across the corner of a wall.
    if(w>1&&(m?!(spot(I+i,J+v).some(e=>e[2])&&spot(I+u,J+j).some(e=>e[2])):level(I+i,J+v,here[0])<0||level(I+u,J+j,here[0])<0))continue
    const h=id(u,v,o,m),e=g+w*(!to&&!m?2.5:1)*(hard&&tight(I+u,J+v,here[0])?2:1);if(e<(cost.get(h)??Infinity)-1e-6){cost.set(h,e);prev.set(h,k);push(h,e+guess(u,v))}
   }
  }
  // Only close past a car then, rather than not at all.
  if(to&&end<0&&bestD>=(hard?.95:3.2)&&barred&&squeeze)return yield*search(from,to,{most,near,hard,gap:.1,squeeze:false})
  const whole=end>=0||!!to&&bestD<3.2;if(end<0&&to)end=best;if(end<0)return null
  const all=[];for(let k=end;k!==undefined;k=prev.get(k)){const q=k>>1,l=q%LEVELS,c=(q-l)/LEVELS,i=c%W,j=(c-i)/W,f=spot(I+i,J+j)[l];all.unshift({x:(I+i)*CELL,y:f[0],z:(J+j)*CELL,car:!!(k&1)})}
  yield
  // Straightened: from each corner to the farthest one that is free to see.
  const points=[];let at={x:from.x,y:all[0].y,z:from.z,car:false},change=null
  if(!all.length)return null
  for(let i=0;i<all.length;){
   let k=i;if(!all[i].car||change)for(let s=min(all.length-1,i+40);s>i;s-=max(1,s-i>>3))if(all[s].car===all[i].car&&abs((line(at.x,at.z,at.y,all[s].x,all[s].z,all[s].car)??-99)-all[s].y)<.3){k=s;break}
   at=all[k];if(at.car&&!change)change=at;points.push(at);i=k+1;yield
  }
  return {points,change,whole,looked:n}
 }
 // ---- a car on its wheels ----------------------------------------------------
 // Not a point that can go anywhere, but as long and as wide as it is. `more`:
 // what is not on the map, each [x, z, sin, cos, half width, half length].
 const BODY={w:1,nose:2.62,tail:-3.14}
 const AXES=[-2.3,-1.2,-.1,1,1.9]
 // Two boxes on the ground, each by its middle, its two directions and its reach.
 const apart=(dx,dz,ax,az,a,b)=>abs(dx*ax+dz*az)>a+b
 function room(x,z,yaw,more=null){
  const s=Math.sin(yaw),c=Math.cos(yaw),mid=(BODY.nose+BODY.tail)/2,L=(BODY.nose-BODY.tail)/2,W=BODY.w,X=x+s*mid,Z=z+c*mid,g=ground(x,z)
  if(!(g>.9)||abs(ground(x+s*1.9,z+c*1.9)-g)>.75||abs(ground(x-s*2.4,z-c*2.4)-g)>.75)return false
  const hits=(bx,bz,ux,uz,hu,vx,vz,hv)=>{const dx=bx-X,dz=bz-Z
   return !(apart(dx,dz,s,c,L,hu*abs(ux*s+uz*c)+hv*abs(vx*s+vz*c))||apart(dx,dz,c,-s,W,hu*abs(ux*c-uz*s)+hv*abs(vx*c-vz*s))||
    apart(dx,dz,ux,uz,hu,L*abs(s*ux+c*uz)+W*abs(c*ux-s*uz))||apart(dx,dz,vx,vz,hv,L*abs(s*vx+c*vz)+W*abs(c*vx-s*vz)))}
  let was=null
  for(const a of AXES){
   const near=standsAt(key(floor((x+s*a)/TILE),floor((z+c*a)/TILE)));if(!near||near===was)continue;was=near
   for(const b of near){
    const dx=b.c.x-X,dz=b.c.z-Z,r=b.u[2]+b.v[2]+L+W;if(dx*dx+dz*dz>r*r)continue
    let low,high;if(b.flat){const t=b.hn/b.n[1],u=max(-b.u[2],min(b.u[2],-dx*b.u[0]-dz*b.u[1])),v=max(-b.v[2],min(b.v[2],-dx*b.v[0]-dz*b.v[1])),y=b.c.y-(b.n[0]*(b.u[0]*u+b.v[0]*v)+b.n[2]*(b.u[1]*u+b.v[1]*v))/b.n[1];low=y-t;high=y+t}else{low=b.c.y-b.hy;high=b.c.y+b.hy}
    if(high<g+.34||low>g+2.15)continue
    if(hits(b.c.x,b.c.z,b.u[0],b.u[1],b.u[2],b.v[0],b.v[1],b.v[2]))return false
   }
  }
  if(more)for(const [ox,oz,os,oc,w,l] of more)if(hits(ox,oz,os,oc,l,oc,-os,w))return false
  return true
 }
 // How it gets from where it stands to a place `goal` agrees to, forwards and
 // back as often as it must, through nothing. Gives [x, z, yaw, forwards or not,
 // lock] every fifteen centimetres, or null. `goal` may be a generator.
 const TURN=1/4.55,PART=.15
 function*steer(from,goal,{more=null,guess=null,most=34,limit=9000}={}){
  const heapK=[],heapF=[],push=(k,f)=>{let i=heapK.length;heapK.push(k);heapF.push(f);while(i){const p=i-1>>1;if(heapF[p]<=f)break;heapK[i]=heapK[p];heapF[i]=heapF[p];i=p}heapK[i]=k;heapF[i]=f}
  const pop=()=>{const k=heapK[0],K=heapK.pop(),F=heapF.pop(),n=heapK.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&heapF[c+1]<heapF[c])c++;if(heapF[c]>=F)break;heapK[i]=heapK[c];heapF[i]=heapF[c];i=c}heapK[i]=K;heapF[i]=F}return k}
  const name=(x,z,yaw)=>round(x/.6)+','+round(z/.6)+','+((round(yaw/(Math.PI/18))%36+36)%36),known=new Set(),nodes=[{x:from.x,z:from.z,yaw:from.yaw,g:0,d:0,k:0,up:-1}]
  push(0,0);let looked=0
  while(heapK.length&&looked<limit){
   const at=pop(),n=nodes[at],id=name(n.x,n.z,n.yaw);if(known.has(id))continue;known.add(id);if(++looked%12===0)yield
   const ok=goal(n.x,n.z,n.yaw,n.g);if(ok===true||ok&&ok.next&&(yield*ok)){
    const out=[];for(let i=at;nodes[i].up>=0;i=nodes[i].up){const b=nodes[i],a=nodes[b.up];let x=a.x,z=a.z,yaw=a.yaw;const list=[];for(let j=0;j<6;j++){yaw+=PART*b.d*b.k;x+=Math.sin(yaw)*PART*b.d;z+=Math.cos(yaw)*PART*b.d;list.push([x,z,yaw,b.d,b.k])}out.unshift(...list)}
    return out}
   for(const d of [1,-1])for(const k of [0,TURN,-TURN,TURN/2,-TURN/2]){
    let {x,z,yaw}=n,free=true
    for(let j=0;j<6&&free;j++){yaw+=PART*d*k;x+=Math.sin(yaw)*PART*d;z+=Math.cos(yaw)*PART*d;if(j===2||j===5)free=room(x,z,yaw,more)
     // It may stand a little too close to something at first: then it may leave it.
     if(!free&&n.g<1.7&&!room(from.x,from.z,from.yaw,more))free=true}
    if(!free||hypot(x-from.x,z-from.z)>most||known.has(name(x,z,yaw)))continue
    const g=n.g+PART*6*(d<0?1.2:1)+(n.d&&n.d!==d?2.4:0)+.5*abs(k-n.k)/TURN
    nodes.push({x,z,yaw,g,d,k,up:at});push(nodes.length-1,g+(guess?guess(x,z,yaw):0))
   }
  }
  return null
 }
 // Whether one gets on foot from one point to another past `cars`: {l: how far, points}, or null.
 function*walkable(from,to,cars,most=34){
  const it=search(from,to,{most,hard:true,squeeze:false});let r
  for(;;){const keep=standing;standing=cars;try{r=it.next()}finally{standing=keep}if(r.done)break;yield}
  const w=r.value;if(!w?.whole)return null;const end=w.points.at(-1);if(hypot(end.x-to.x,end.z-to.z)>.75)return null
  let l=0,p=from;for(const q of w.points){l+=hypot(q.x-p.x,q.z-p.z);p=q}return {l,points:w.points}
 }
 const run=it=>{const j={run:it,done:false,way:null,dead:false};jobs.push(j);return j}
 // ---- several at once, a little time for each step of the game ----------------
 const jobs=[];let turn=0
 function ask(from,to,o){const j={run:search({...from},to&&{...to},o),done:false,way:null,dead:false};jobs.push(j);return j}
 function tick(ms=2){
  const t=performance.now()
  while(jobs.length&&performance.now()-t<ms){const j=jobs[0];if(j.dead){jobs.shift();continue}const r=j.run.next();if(r.done){j.done=true;j.way=r.value;jobs.shift()}else if(jobs.length>1&&++turn%12===0)jobs.push(jobs.shift())}
 }
 // Houses out in the country are put up when he comes near.
 const add=list=>{if(list.length){place(list);spots.clear()}}
 return {add,pocket,room,steer,walkable,run,free:(x,z,y)=>level(round(x/CELL),round(z/CELL),y)>=0,spot,level,line,search,ask,tick,held,set standing(l){standing=l},get waiting(){return jobs.length}}
}
