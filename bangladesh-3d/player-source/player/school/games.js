// The games of a village childhood: the top, the hoop, a ride on an areca sheath,
// marbles, iching-biching, the kite, the pond, green mangoes, paper boats,
// fireflies and the one television of the neighbourhood.
// Where everybody and everything is follows from the second alone: nothing is
// remembered from frame to frame, so a game can be looked at from any moment,
// and be checked without drawing it (check-games.mjs). Metres of the world.
const {sin,cos,PI,min,max,abs,floor,round,hypot,atan2,exp,sqrt}=Math
export const KINDS={
 lattu:{name:'লাট্টু',min:2,max:4},marble:{name:'মার্বেল',min:2,max:5},iching:{name:'ইচিং বিচিং',min:3,max:5},
 hoop:{name:'চাকা চালানো',min:2,max:4,wide:6},khol:{name:'সুপারির খোলের গাড়ি',min:2,max:3,wide:5.4},
 kite:{name:'ঘুড়ি',min:2,max:4},swim:{name:'পুকুরে ডুব',min:2,max:4},boats:{name:'কাগজের নৌকা',min:2,max:4},
 mango:{name:'আম পাড়া',min:2,max:4},fire:{name:'জোনাকি ধরা',min:2,max:5},tv:{name:'টিভি দেখা',min:2,max:8},
}
// What a playground of each sort is good for, by day; and in the evening.
export const FIT={swim:['swim'],boats:['boats'],mango:['mango'],wide:['hoop','khol'],sky:['kite'],open:['marble','iching','lattu']}
const hash=(a,b=0)=>{const x=sin(a*127.1+b*311.7)*43758.5453;return x-floor(x)}
const clamp=(v,a,b)=>min(b,max(a,v)),ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)},mix=(a,b,f)=>a+(b-a)*f
const FLOAT=1.10 // how deep a swimmer hangs in the water, in his own measure
// ---- where each of them stands before it begins ------------------------------
// set: {kind,n,at:[x,z],r,a,seed,edge,from,to}. `a` is the direction of the game.
const spot=(s,u,v)=>[s.at[0]+u*cos(s.a)+v*sin(s.a),s.at[1]-u*sin(s.a)+v*cos(s.a)]
const facing=(p,q)=>atan2(q[0]-p[0],q[1]-p[1])
const ring=(s,R)=>Array.from({length:s.n},(_,i)=>{const w=s.a+i/s.n*2*PI,p=[s.at[0]+R*sin(w),s.at[1]+R*cos(w)];return [...p,w+PI]})
// The bank: `s` metres from the row on dry ground towards the water, `l` along it.
function shore(set){const [x,z]=set.at,[u,v]=set.edge,L=hypot(u-x,v-z),dx=(u-x)/L,dz=(v-z)/L;return {L,yaw:atan2(dx,dz),p:(s,l)=>[x+dx*s+dz*l,z+dz*s-dx*l]}}
// A round course; `far` metres along it from the first one's place.
function course(set){
 if(set.track)return set.track
 const rx=set.rx??max(3.2,set.r-.8),rz=set.rz??rx,N=72,P=[],S=[0];for(let i=0;i<=N;i++){const w=i/N*2*PI;P.push(spot(set,rx*sin(w),rz*cos(w)))}
 for(let i=1;i<=N;i++)S.push(S[i-1]+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]))
 const L=S[N],at=(d,o)=>{d=((d%L)+L)%L;let a=0,b=N;while(b-a>1){const m=a+b>>1;S[m]<=d?a=m:b=m}const f=(d-S[a])/(S[b]-S[a]);o[0]=P[a][0]+(P[b][0]-P[a][0])*f;o[1]=P[a][1]+(P[b][1]-P[a][1])*f;return o}
 return set.track={L,at,yaw(d){const p=at(d-.3,[]),q=at(d+.3,[]);return facing(p,q)}}
}
const GAP={hoop:2.1,khol:[0,-1.95,-2.75]}
const onCourse=(set,d)=>{const c=course(set);return [...c.at(d,[]),c.yaw(d)]}
export function slots(set){
 const {n}=set
 switch(set.kind){
  case 'lattu':return ring(set,n>3?1.15:1)
  case 'marble':return ring(set,n>3?1.05:.9)
  case 'iching':return Array.from({length:n},(_,i)=>i<2?[...spot(set,i?-.66:.66,0),set.a+(i?PI/2:-PI/2)]:[...spot(set,(i-2)*.62-.31*(n-3),-2.35-.35*(i%2)),set.a])
  case 'hoop':return Array.from({length:n},(_,i)=>onCourse(set,-i*GAP.hoop))
  case 'khol':return Array.from({length:n},(_,i)=>onCourse(set,GAP.khol[i]))
  case 'kite':return Array.from({length:n},(_,i)=>[...spot(set,[0,.7,-1.2,1.7][i],[0,-.35,-.9,-1.2][i]),set.a+[0,.05,.2,-.25][i]])
  case 'swim':case 'boats':{const b=shore(set),w=set.kind==='swim'?1:.85;return Array.from({length:n},(_,i)=>{const l=(i-(n-1)/2)*w,s=set.kind==='swim'?0:b.L-.42;return [...b.p(s,l),b.yaw]})}
  // On the side of the road, for the trunk is in the middle.
  case 'mango':return Array.from({length:n},(_,i)=>{const w=set.a+(i-(n-1)/2)*.62,p=[set.at[0]+2.45*sin(w),set.at[1]+2.45*cos(w)];return [...p,w+PI]})
  case 'fire':return ring(set,1.5).map((p,i)=>[p[0],p[1],p[2]+PI*(i%2)])
  case 'tv':return Array.from({length:n},(_,i)=>{const row=i>3?1:0,m=row?n-4:min(4,n),p=spot(set,((row?i-4:i)-(m-1)/2)*.68,-.55-.8*row);return [...p,set.a]})
 }
}
// A whole number of rounds fits between beginning and end.
const LONG={lattu:15,marble:8.5,iching:9.5,hoop:36,khol:38,swim:26,boats:17,mango:14,fire:20,tv:22}
export function round_(set,t){
 const D=max(1,set.to-set.from),L=set.kind==='kite'?D:D/max(1,round(D/LONG[set.kind])),T=clamp(t-set.from,0,D-1e-4),c=floor(T/L)
 return {c,f:T/L,L,t:T-c*L,on:t>=set.from&&t<set.to}
}
// ---- the figures ---------------------------------------------------------------
// ground(x,z): height of the ground there. Fills o: x z yaw speed clip, and where
// needed phase (of a movement that is led by hand), h above the ground, or y itself.
const RUN=.72 // share of a round on the course that is run; the rest is getting breath
function lap(set,q){ // metres along the course in this round
 const c=course(set),v=set.kind==='hoop'?2.9:1.95,go=q.L*RUN,n=max(1,round(go*v/c.L)),f=clamp(q.t/go,0,1),r=.07
 const g=f<r?f*f/2/r:f>1-r?1-r-(1-f)*(1-f)/2/r:f-r/2;return {d:n*c.L*g/(1-r),v:f<=0||f>=1?0:n*c.L/go/(1-r)*min(1,f/r,(1-f)/r),rest:q.t>go?(q.t-go)/(q.L-go):0}
}
const place=[0,0]
export function pose(set,i,t,ground,o,size=1){
 const home=set.spots[i],q=round_(set,t),{n}=set;o.x=home[0];o.z=home[1];o.yaw=home[2];o.speed=0;o.clip='idle';o.phase=undefined;o.h=0;o.y=undefined;o.lie=0
 // Before all of them have come: a word with each other. In place already where one sits.
 if(!q.on){o.clip=set.kind==='tv'||set.kind==='iching'&&i<2?'ground':set.kind==='boats'||set.kind==='marble'?'squat':(i+set.seed)%2?'talk':'chat';return o}
 switch(set.kind){
  case 'lattu':{ // each has his own top, one after the other
   const u=(q.f+i/n)%1*q.L,L=q.L,lean=ease((u-1.7)/.35)*(1-ease((u-2.5)/.5))+ease((u-L+3.1)/.5)*(1-ease((u-L+1.2)/.5));o.x+=.38*lean*sin(o.yaw);o.z+=.38*lean*cos(o.yaw)
   if(u<1.75)o.clip='wind';else if(u<2.5){o.clip='toss';o.phase=clamp((u-1.75)/.7,0,1)}else if(u>L-2.7&&u<L-1.1){o.clip='pick';o.phase=(u-L+2.7)/1.6}else if(u>L-1.1)o.clip='wind';else o.clip=u<3.4&&i%2?'cheer':u>9.5?'squat':'lookdown'
   break}
  case 'marble':{const shoots=q.c%n===i,won=q.t>2.6&&q.t<4.4&&hash(q.c,set.seed)>.35;if(shoots&&q.t<3){o.clip='flick';o.phase=clamp(q.t/2.6,0,1)}else if(won&&shoots)o.clip='cheer';else if(q.t>q.L-1.6&&(q.c+1)%n===i)o.clip='gather';else o.clip='squat';break}
  case 'iching':{
   const level=q.c%4/3
   if(i<2){o.clip='stack';o.phase=mix(q.c%4?((q.c%4)-1)/3:1,level,ease(q.t/.8));break}
   const m=n-2,j=i-2;if(q.c%m!==j){o.clip=q.t>3.1&&q.t<5?'cheer':j%2?'clap':'chat';break}
   // Up to the two, over their hands, and round them back to her place.
   const run=[home[0],home[1]],a=spot(set,0,-.78),b=spot(set,0,.78),e=spot(set,0,1.9),side=j%2?1:-1,back=[e,spot(set,side*1.35,1.5),spot(set,side*1.72,0),spot(set,side*1.45,-1.6),run],u=q.t-1
   const l0=hypot(a[0]-run[0],a[1]-run[1]),t0=l0/2.3,air=.62
   if(u<0){o.clip=q.t<.5?'idle':'clap';o.yaw=facing(run,a)}
   else if(u<t0){const f=u/t0;o.x=mix(run[0],a[0],f);o.z=mix(run[1],a[1],f);o.yaw=facing(run,a);o.speed=2.3;o.clip='run'}
   else if(u<t0+air){const f=(u-t0)/air;o.x=mix(a[0],b[0],f);o.z=mix(a[1],b[1],f);o.yaw=facing(a,b);o.speed=2.3;o.clip='jump';o.phase=f;o.h=4*f*(1-f)*(.42+.2*level)}
   else{let w=u-t0-air;const f=w/.62;if(f<1){o.x=mix(b[0],e[0],f);o.z=mix(b[1],e[1],f);o.yaw=facing(b,e);o.speed=1.8;o.clip='run'}
    else{w-=.62;let len=0;for(let k=1;k<back.length;k++)len+=hypot(back[k][0]-back[k-1][0],back[k][1]-back[k-1][1]);const v=max(1.5,len/(q.L-1-t0-air-.62-.6));let d=w*v;o.x=run[0];o.z=run[1]
     for(let k=1;k<back.length;k++){const l=hypot(back[k][0]-back[k-1][0],back[k][1]-back[k-1][1]);if(d<l){const g=d/l;o.x=mix(back[k-1][0],back[k][0],g);o.z=mix(back[k-1][1],back[k][1],g);o.yaw=facing(back[k-1],back[k]);o.speed=v;o.clip=v>2?'run':'walk';break}d-=l}}}
   break}
  case 'hoop':{const c=course(set),l=lap(set,q),d=l.d-i*GAP.hoop;c.at(d,place);o.x=place[0];o.z=place[1];o.yaw=c.yaw(d);o.speed=l.v;o.clip=l.v>.35?'hoop':l.rest>.3&&l.rest<.8&&i%2?'talk':'rest';break}
  case 'khol':{
   const c=course(set),l=lap(set,q),role=(i+q.c)%n,next=(i+q.c+1)%n,swap=q.t>q.L-3.4?ease((q.t-q.L+3.4)/2.9):0,last=q.c+1>=round((set.to-set.from)/q.L)
   const d=l.d+(last?GAP.khol[role]:mix(GAP.khol[role],GAP.khol[next],swap));c.at(d,place)
   // To change places they walk round each other, not through.
   const out=last||role===next?0:sin(swap*PI)*(next>role?.55:-.55),yaw=c.yaw(d);o.x=place[0]+out*cos(yaw);o.z=place[1]-out*sin(yaw);o.yaw=yaw;o.speed=l.v
   if(swap>.02&&swap<.98&&!last){o.clip='walk';o.speed=.95;if(next>role)o.yaw=yaw+PI*min(1,sin(swap*PI)*1.6)}
   else if(role===1){if(q.t>.5&&l.rest<.25){o.clip='slide';o.h=.045}else o.clip='idle'}
   else o.clip=l.v>.3?role?'shove':'pull':role?'cheer':'rest'
   break}
  case 'kite':{const T=t-set.from,E=set.to-t,lead=i===0;if(lead){const b=.55*sin(T*.31)*ease(T/4)*ease(E/4);o.x-=b*sin(o.yaw);o.z-=b*cos(o.yaw);o.clip='fly'}else if(i===1)o.clip='reel_';else o.clip=(floor(T/6)+i)%3===0?'cheer':'lookup';break}
  case 'swim':{
   const b=shore(set),l=(i-(n-1)/2),lat=l*1,u=q.t-i*1.5,s0=b.L-.75,t1=s0/3.1,air=.92,t2=t1+air,dip=1.5,t3=t2+dip,end=q.L-(n-1)*1.5-.4,deep=-FLOAT*size,back=b.L+1.1
   if(u<=0||u>=end){o.clip=i%2?'clap':'idle';break}
   const at=(s,k)=>{const p=b.p(s,k);o.x=p[0];o.z=p[1]},up=(s0+0)
   if(u<t1){at(u*3.1,lat);o.speed=3.1;o.clip='run'}
   else if(u<t2){const w=u-t1,y0=max(-.2,ground(...b.p(up,lat))),y1=-.62*size,vy=(y1-y0+4.9*air*air)/air;at(s0+w*3.6,lat);o.y=y0+vy*w-4.9*w*w;o.clip='dive';o.phase=w/air;o.speed=3.6}
   else{
    const land=s0+air*3.6,w=u-t2,rest=end-t3,out=back/1.05,free=max(1,rest-out)
    if(w<dip){const f=w/dip;at(land+.9*ease(f),lat);o.y=mix(-.62*size,deep,ease(f*1.6))-.62*size*sin(min(1,f*1.12)*PI);o.clip=f<.55?'sink':'swim';o.speed=.6}
    else if(w-dip<free){ // a round in the deep, and back to where he can stand
     const f=(w-dip)/free,a=land+.9,g=ease(f),side=(l<0?-1:1)*1.1*sin(f*PI);at(mix(a,back,g)+1.7*sin(f*PI)*(1-f*.4),lat+side*.55);const h=.02,g2=ease(f+h),s2=(l<0?-1:1)*1.1*sin((f+h)*PI)
     const p=b.p(mix(a,back,g2)+1.7*sin((f+h)*PI)*(1-(f+h)*.4),lat+s2*.55);o.yaw=facing([o.x,o.z],p);o.speed=hypot(p[0]-o.x,p[1]-o.z)/(h*free);o.y=deep+.035*sin(t*2.6+i);o.clip='swim'
    }else{const s=back-(w-dip-free)*1.05;at(max(0,s),lat);const f=min(1,(w-dip-free)/.5);o.yaw=b.yaw+PI;o.speed=1.05;const g=ground(o.x,o.z);o.y=max(g,deep);o.clip=g>deep+.25?'walk':'swim';if(f<1&&g<=deep)o.clip='swim'}
   }
   break}
  case 'boats':{const mine=q.c%n===i;if(mine&&q.t<3.4){o.clip='launch';o.phase=clamp(q.t/3.2,0,1)}else if(q.t>4.5&&q.t<6.2&&mine)o.clip='squat';else o.clip=(q.c%n+1)%n===i&&q.t>q.L-6?'fold':'squat';break}
  case 'mango':{
   const thrower=q.c%n===i,taker=(q.c+1)%n===i&&n>1,m=fallen(set,q.c),hit=2.05,land=hit+m.fall
   if(thrower){if(q.t<1.9){o.clip='hurl';o.phase=clamp(q.t/1.75,0,1)}else o.clip=q.t>land&&q.t<land+1.6?'cheer':'lookup';break}
   if(taker){ // runs for it, picks it up, and eats it at his place
    const w=q.t-land-.7,p=[m.x,m.z],dx=p[0]-home[0],dz=p[1]-home[1],l=max(.01,hypot(dx,dz)-.34),yaw=atan2(dx,dz),go=l/2.2,ux=sin(yaw),uz=cos(yaw),b=w-go-1.3
    if(w<0)o.clip='lookup';else if(w<go){o.x+=ux*l*w/go;o.z+=uz*l*w/go;o.yaw=yaw;o.speed=2.2;o.clip='run'}
    else if(b<0){o.x+=ux*l;o.z+=uz*l;o.yaw=yaw;o.clip='pick';o.phase=(w-go)/1.3}
    else if(b<l/1.3){const f=1-b/(l/1.3);o.x+=ux*l*f;o.z+=uz*l*f;o.yaw=yaw+PI;o.speed=1.3;o.clip='walk'}else o.clip='bite'
    break}
   o.clip=q.t>land&&q.t<land+1.2?'cheer':(i+q.c)%3?'lookup':'bite';break}
  case 'fire':{const w=q.f*2*PI*(i%2?1:-1),R=1.5,a=set.a+i/n*2*PI+w*.5+.35*sin(q.f*4*PI);const k=ease(q.t/2)*ease((q.L-q.t)/2),b=set.a+i/n*2*PI+(a-set.a-i/n*2*PI-w*.5)*k
   const r=R+.35*sin(q.f*2*PI+i)*k;o.x=set.at[0]+r*sin(b);o.z=set.at[1]+r*cos(b);const h=.05,wob=(f)=>{const kk=ease(f*q.L/2)*ease((1-f)*q.L/2),bb=set.a+i/n*2*PI+.35*sin(f*4*PI)*kk,rr=R+.35*sin(f*2*PI+i)*kk;return [set.at[0]+rr*sin(bb),set.at[1]+rr*cos(bb)]}
   const p=wob(min(1,q.f+h/q.L)),v=hypot(p[0]-o.x,p[1]-o.z)/h;o.speed=v;const reach=(q.t+i*3.1)%7;if(reach<1.7){o.clip='catch';o.phase=reach/1.7}else o.clip=v>.14?'walk':i%2?'jar':'lookup'
   break}
  case 'tv':{const goal=q.t>12&&q.t<14.6;o.clip=goal?(i%3?'cheersit':'cheer'):'ground';break}
 }
 return o
}
// Where the mango of this round comes from and where it ends.
function fallen(set,c){const w=set.a+(hash(c,set.seed)-.5)*1.5,r=1.25+.55*hash(c,set.seed+4),h=min(3.9,(set.tall||8)*.42);return {x:set.at[0]+r*sin(w),z:set.at[1]+r*cos(w),h,fall:sqrt(h/4.9)}}
const COLOURS=['#c8262c','#1f7a4d','#2457a8','#e3a01c','#7b3aa0','#e2e0d4']
// ---- the things --------------------------------------------------------------
// put(kind,x,y,z,{yaw,pitch,roll,s,sx,sy,sz,c}). `hand(i,side)` is the place of a hand.
export function things(set,t,ground,put,hand,size=()=>1,where=()=>null){
 const q=round_(set,t),{n}=set,g=(x,z)=>ground(x,z),o={}
 switch(set.kind){
  case 'lattu':for(let i=0;i<n;i++){
   const u=q.on?(q.f+i/n)%1*q.L:0,L=q.L,home=set.spots[i],w=home[2]+PI,cx=set.at[0]+.36*sin(w),cz=set.at[1]+.36*cos(w),col=COLOURS[(i+set.seed)%5]
   if(u<2.12||u>L-1.75){const p=hand(i,1);if(p)put('top',p.x,p.y-.05,p.z,{roll:PI*.55,yaw:home[2],c:col});continue}
   const w0=u-2.12,x=cx+.10*sin(w0*1.3+i),z=cz+.10*cos(w0*1.1),y=g(x,z)
   if(w0<.32){const p=[home[0]+.62*sin(home[2]),home[1]+.62*cos(home[2])],f=w0/.32;put('top',mix(p[0],x,f),y+mix(.75,0,f*f),mix(p[1],z,f),{roll:(1-f)*1.4,yaw:u*60,c:col});continue}
   // It stands still, begins to sway, falls over and rolls to a stop.
   const life=L-1.75-2.44,a=(w0-.32)/life,sway=.045+max(0,a-.6)*max(0,a-.6)*4.4,down=clamp((a-.88)/.05,0,1),tilt=mix(min(.62,sway),1.18,ease(down)),turn=down<1?w0*(5.2+7*max(0,a-.5)):((.93*life+.32)*(5.2+7*.43))+3*(1-exp(-(a-.93)*life*1.6))
   put('top',x,y+.012*down,z,{lean:tilt,way:turn,yaw:down<1?-u*48:-turn*2.4,c:col});if(w0<.9)for(let k=0;k<5;k++)put('dust',x+(w0+.1)*.35*sin(k*1.26),y+.03+.10*w0,z+(w0+.1)*.35*cos(k*1.26),{s:(.05+.10*w0)*(1-w0/.95)})}
   break
  case 'marble':{ // seven in the ring; the shot scatters some of them
   const c=q.c,sh=c%n,home=set.spots[sh],w=home[2]+PI,t0=1.5,v=q.on?q.t-t0:-1,all=8,gather=q.on?ease((q.t-q.L+1.4)/1.2):0
   for(let k=0;k<all;k++){const a=k*.9+set.seed,r=k?.05+.028*(k%3):0,x0=set.at[0]+r*sin(a*2.1),z0=set.at[1]+r*cos(a*2.1);let x=x0,z=z0;const h=hash(k+1,c+set.seed);if(v>.3){const e=(1-exp(-(v-.3)*2.6))*(.12+.55*h*h),b=w+PI+(hash(k+9,c)-.5)*2.6;x+=e*sin(b)*(1-gather);z+=e*cos(b)*(1-gather)}put('marble',x,g(x,z)+.018,z,{c:COLOURS[k%6],yaw:v*4*h})}
   const p0=[set.at[0]+.52*sin(w),set.at[1]+.52*cos(w)],p1=[set.at[0]+.03*sin(w),set.at[1]+.03*cos(w)];if(v<0||gather>.5){const p=v<0&&hand(sh,1);if(p)put('marble',p.x,p.y-.02,p.z,{c:'#dfeef2',s:1.15})}else{const f=min(1,v/.3),side=(1-exp(-max(0,v-.3)*3))*.22;put('marble',mix(p0[0],p1[0],f)+side*cos(w),g(...p1)+.02+.03*sin(f*PI),mix(p0[1],p1[1],f)-side*sin(w),{c:'#dfeef2',s:1.15})}
   put('ring',set.at[0],g(...set.at)+.012,set.at[1],{s:.3});break}
  case 'hoop':{const l=lap(set,q),c=course(set);for(let i=0;i<n;i++){pose(set,i,t,ground,o,size(i));let run=q.on&&l.v>.35
   // One who was held up drives his hoop where he is, not where he ought to be; and no hoop runs without a child.
   const w=where(i);if(w===false)continue;if(w&&hypot(w.x-o.x,w.z-o.z)>.7){o.x=w.x;o.z=w.z;o.yaw=w.yaw;run=w.v>.35}
   const yaw=o.yaw,r=.30,x=o.x+(run?.62:.34)*sin(yaw)-.27*cos(yaw),z=o.z+(run?.62:.34)*cos(yaw)+.27*sin(yaw),y=g(x,z)
   put('hoop',x,y+r,z,{yaw,pitch:(q.on?q.c*c.L*0+l.d:0)/r,roll:run?.05*sin(t*3+i):.10,c:i%3?'#ffffff':'#c9a27a'})
   const p=hand(i,1);if(p){const tx=x-.24*sin(yaw),ty=y+r+.10,tz=z-.24*cos(yaw);put('stick',p.x,p.y,p.z,{to:[tx,ty,tz]})}
   if(run)for(let k=0;k<2;k++){const a=(t*2.2+k*.5+i*.3)%1;put('dust',x-(.2+a*.9)*sin(yaw),y+.04+a*.16,z-(.2+a*.9)*cos(yaw),{s:.05+.13*a*(1-a)*4*.5})}}
   break}
  case 'khol':{const c=course(set),l=lap(set,q),d=q.on?l.d:0,p=c.at(d+GAP.khol[1],[]),front=c.at(d-.22,[]),yaw=facing(p,front),y=g(...p);const up=.2+(l.v>.3&&q.on?.20:0)
   put('khol',p[0],y+.02,p[1],{yaw,pitch:-.035});const tip=[p[0]+1.52*sin(yaw),y+up+.42,p[1]+1.52*cos(yaw)];put('stalk',p[0]+.5*sin(yaw),y+.09,p[1]+.5*cos(yaw),{to:tip})
   if(q.on&&l.v>.3)for(let k=0;k<5;k++){const a=(t*1.6+k*.2)%1,s=(k%2?1:-1)*(.12+.3*a);put('dust',p[0]-(.5+a*1.3)*sin(yaw)+s*cos(yaw),y+.05+a*.3,p[1]-(.5+a*1.3)*cos(yaw)-s*sin(yaw),{s:.08+.22*a*(1-a)*2})}
   break}
  case 'kite':{const k=kite(set,t,g);if(k){const p=hand(0,1)||{x:set.at[0],y:g(...set.at)+1.2,z:set.at[1]};put('kite',k.x,k.y,k.z,{face:[p.x,p.y,p.z],spin:k.spin,s:1.0,c:COLOURS[set.seed%5]})
    // The line hangs through a little; the tail streams downwind.
    let a=[p.x,p.y,p.z];const N=8;for(let j=1;j<=N;j++){const f=j/N,b=[mix(p.x,k.x,f),mix(p.y,k.y,f)-sin(f*PI)*.05*k.len,mix(p.z,k.z,f)];put('line',a[0],a[1],a[2],{to:b});a=b}
    let x=k.x,y=k.y-.42,z=k.z;for(let j=0;j<9;j++){const w=sin(t*5-j*.8)*.16;put('ribbon',x,y,z,{yaw:set.a+w*2,pitch:.9+.3*sin(t*4-j*.7),s:1-j*.05,c:j%2?'#e8c62a':'#1f7a4d'});x+=.13*sin(set.a)+w*.3*cos(set.a);y-=.15;z+=.13*cos(set.a)-w*.3*sin(set.a)}
   }const s=n>1&&hand(1,0);if(s)put('spool',s.x,s.y,s.z,{yaw:set.a,roll:PI/2,pitch:0});break}
  case 'swim':if(q.on){const b=shore(set);for(let i=0;i<n;i++){const u=q.t-i*1.5,t2=(b.L-.75)/3.1+.92,w=u-t2,p=b.p(b.L-.75+.92*3.6,(i-(n-1)/2));if(w>0&&w<1.2){for(let k=0;k<16;k++){const a=k*2.4,v=1+1.2*hash(k,i),up=2.2+2.3*hash(k,i+7),y=up*w-4.9*w*w;if(y>-.05)put('drop',p[0]+v*w*sin(a),.05+y,p[1]+v*w*cos(a),{s:.7+hash(k,3)})}}
     if(w>0&&w<2.6)for(const d of [0,.35]){const e=w-d;if(e>0)put('ripple',p[0],.055,p[1],{s:.35+e*1.15,fade:1-w/2.6})}
     pose(set,i,t,ground,o,size(i));if(o.clip==='swim'&&w>1.2){const f=(t*.7+i*.4)%1;put('ripple',o.x,.055,o.z,{s:.2+f*.75,fade:.55*(1-f)})}
     if(w>.2&&w<1.5)for(let k=0;k<6;k++)put('drop',p[0]+.5*(hash(k,i)-.5),-.1-(1-(w*1.3+k*.17)%1)*.9,p[1]+.5*(hash(k,i+3)-.5),{s:.8})}}break
  case 'boats':{const b=shore(set);for(let k=0;k<4;k++){const c=q.c-k;if(c<0||!q.on)continue;const i=c%n,age=q.t+k*q.L-1.9;if(age<0){const p=hand(i,1);if(p)put('boat',p.x,p.y+.02,p.z,{yaw:b.yaw,c:c%4===3?'#f3d9df':'#ffffff'});continue}
    // A breath of air takes it out; after a minute it is soaked and goes down.
    const l=(i-(n-1)/2)*.85+.35*sin(age*.11+c)+age*.018*(c%2?1:-1),s=b.L+.34+3.2*(1-exp(-age*.035)),p=b.p(s,l),sink=max(0,age-3*q.L+4)/5;if(sink<1)put('boat',p[0],.05-.09*sink+.006*sin(t*2.1+c),p[1],{yaw:b.yaw+.9*sin(age*.16+c*2),roll:.07*sin(t*1.7+c)+sink*.5,pitch:.05*sin(t*2.3+c),c:c%4===3?'#f3d9df':'#ffffff'})
    const f=(t*.45+k*.3)%1;if(sink<.5)put('ripple',p[0],.052,p[1],{s:.08+.3*f,fade:.3*(1-f)})}
   const j=(q.c+1)%n;if(q.on&&q.t>q.L-6){const p=hand(j,1);if(p)put('boat',p.x,p.y+.02,p.z,{yaw:b.yaw+1})}break}
  case 'mango':{
   const y0=g(...set.at);for(let k=0;k<9;k++){const w=set.a+k*.71+set.seed,r=1.25+.3*(k%4),h=min(3.9,(set.tall||8)*.42)+.5*hash(k,set.seed)-.12;put('mango',set.at[0]+r*sin(w),y0+h,set.at[1]+r*cos(w),{roll:.07*sin(t*1.3+k),c:k%4?'#ffffff':'#fff0b8'})}
   if(!q.on)break;const m=fallen(set,q.c),hit=2.05,land=hit+m.fall,home=set.spots[q.c%n],y=g(m.x,m.z)
   if(q.t<1.24){const p=hand(q.c%n,1);if(p)put('stone',p.x,p.y,p.z,{})}else if(q.t<hit){const f=(q.t-1.24)/(hit-1.24);put('stone',mix(home[0],m.x,f),mix(g(home[0],home[1])+1.45,y+m.h,f)+sin(f*PI)*.5,mix(home[1],m.z,f),{})}
   else if(q.t<land+.9){const w=q.t-hit;put('stone',m.x-w*1.6*sin(home[2]+PI),max(y+.02,y+m.h-4.9*w*w),m.z-w*1.6*cos(home[2]+PI),{})}
   const taker=(q.c+1)%n;pose(set,taker,t,ground,o,size(taker));const d=q.t-land;let has=o.clip==='pick'&&o.phase>.5||o.clip==='walk'&&d>1||o.clip==='bite'
   if(q.t<hit)put('mango',m.x,y+m.h,m.z,{});else if(has&&d>0&&n>1){const p=hand(taker,1);if(p)put('mango',p.x,p.y-.01,p.z,{roll:1.2,s:.9})}
   else{const w=q.t-hit;let h=m.h-4.9*w*w;if(d>0){const b=d<.42?1.55*d-4.9*d*d*.75:0;h=max(0,b)}put('mango',m.x,y+.045+h,m.z,{roll:d>0?1.45:0,yaw:min(d,1)*2})}
   for(let i=0;i<n;i++)if(i!==taker){pose(set,i,t,ground,o,size(i));if(o.clip==='bite'){const p=hand(i,1);if(p)put('mango',p.x,p.y-.01,p.z,{roll:1.2,s:.9})}}
   break}
  case 'fire':{for(let k=0;k<46;k++){const a=hash(k,1)*2*PI,r=.6+6.4*hash(k,2),w=t*(.10+.12*hash(k,5)),x=set.at[0]+r*sin(a+w*.6)+.8*sin(w*3+k),z=set.at[1]+r*cos(a+w*.6)+.8*cos(w*2.3+k*2),y=g(x,z)+.45+1.7*hash(k,3)+.35*sin(w*5+k);const b=max(0,sin(t*(.9+.8*hash(k,6))+k*2.4));put('glow',x,max(.3,y),z,{s:.05+.10*b*b,c:'#d9ff5a'})}
   for(let i=0;i<n;i++)if(i%2){const p=hand(i,0);if(p){put('jar',p.x,p.y+.02,p.z,{});for(let k=0;k<5;k++){const b=max(0,sin(t*(1.1+.3*k)+k*2+i));put('glow',p.x+.025*sin(t*1.3+k*1.3),p.y+.05+.03*sin(t*1.7+k*2),p.z+.025*cos(t*1.1+k),{s:.03+.05*b,c:'#d9ff5a'})}}}
   break}
  case 'tv':{const [x,z,y,yaw]=set.tv,[u,v,h]=set.lamp;put('tv',x,y,z,{yaw});put('lamp',u,h,v,{yaw});put('glow',u,h+.15,v,{s:.36+.02*sin(t*9),c:'#ff9a3c'});put('glow',x+.4*sin(yaw),y+.86,z+.4*cos(yaw),{s:1.5+.1*sin(t*7)*sin(t*3.1),c:'#141d2b'});break}
 }
}
function kite(set,t,g){
 const T=t-set.from,E=set.to-t;if(T<1||E<1)return null
 const up=min(ease((T-1)/14),ease((E-1)/9)),len=mix(2.6,30+6*hash(set.seed),up),e=mix(.25,.86,up)+.07*sin(T*.37)*up,a=set.a+(.26*sin(T*.43)+.10*sin(T*1.1))*up
 return {x:set.at[0]+len*cos(e)*sin(a),y:g(...set.at)+1.1+len*sin(e),z:set.at[1]+len*cos(e)*cos(a),len,spin:.35*sin(T*.9)+.2*sin(T*2.1)}
}
