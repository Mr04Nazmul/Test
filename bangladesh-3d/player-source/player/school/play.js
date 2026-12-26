// What cannot be planned: a football match and a game of catch at tiffin.
// Local school metres (x, z), y above the ground. Fixed steps, no drawing.
import {GOAL,PITCH,SCHOOL,kickoff,at} from './plan.js'
const {hypot,min,max,sign,sqrt,abs,atan2,sin,cos,PI}=Math
const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const local=p=>[p[0]-SCHOOL.x,p[1]-SCHOOL.z]
export const BALL=.11
// Runs a player towards a point with the acceleration of a child.
function run(p,x,z,top,dt){
 const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz),v=d<.12?0:min(top,.4+d*2.2),k=d>1e-6?v/d:0
 const ax=dx*k-p.vx,az=dz*k-p.vz,a=hypot(ax,az),f=a?min(1,7*dt/a):0
 p.vx+=ax*f;p.vz+=az*f;p.x+=p.vx*dt;p.z+=p.vz*dt
 const s=hypot(p.vx,p.vz);if(s>.35)p.yaw=turn(p.yaw,atan2(p.vx,p.vz),9*dt)
 p.speed=s;p.run+=s*dt;return d
}
const turn=(a,b,m)=>{const d=atan2(sin(b-a),cos(b-a));return a+max(-m,min(m,d))}
function apart(list,r,dt){for(let i=0;i<list.length;i++)for(let j=0;j<i;j++){const a=list[i],b=list[j],x=a.x-b.x,z=a.z-b.z,d=hypot(x,z);if(d<r&&d>1e-4){const k=(r-d)*.5*min(1,12*dt)/d;a.x+=x*k;a.z+=z*k;b.x-=x*k;b.z-=z*k}}}

export function football(seed=1){
 const r=random(seed),men=Array.from({length:12},(_,n)=>{const k=kickoff(n),[x,z]=local(k);return {n,team:n%2?1:-1,keeper:n<2,home:[x,z],x,z,vx:0,vz:0,yaw:k[3],speed:0,run:n,kick:0,joy:0,pace:3.3+r()*.7,rest:0}})
 const ball={x:0,y:BALL,z:GOAL.z,vx:0,vy:0,vz:0,wx:0,wz:0},game={men,ball,score:[0,0],goal:0,time:0,over:false,events:[],last:null}
 // A post is a round thing the ball bounces off.
 const posts=[-1,1].flatMap(s=>[-1,1].map(j=>[s*GOAL.x,GOAL.z+j*GOAL.wide]))
 function roll(dt,human){
  const b=ball;b.vy-=9.81*dt
  const v=hypot(b.vx,b.vy,b.vz),drag=1-.012*v*dt;b.vx*=drag;b.vy*=drag;b.vz*=drag
  const before=b.x;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt
  if(b.y<BALL){b.y=BALL;if(b.vy<-.7){b.vy*=-.58;b.vx*=.86;b.vz*=.86}else b.vy=0}
  if(b.y<BALL+.01){const s=hypot(b.vx,b.vz),k=s?max(0,s-1.25*dt)/s:0;b.vx*=k;b.vz*=k}
  for(const [x,z] of posts){const dx=b.x-x,dz=b.z-z,d=hypot(dx,dz);if(d<BALL+.05&&b.y<GOAL.high&&d>1e-5){const nx=dx/d,nz=dz/d,vn=b.vx*nx+b.vz*nz;b.x=x+nx*(BALL+.05);b.z=z+nz*(BALL+.05);if(vn<0){b.vx-=1.6*vn*nx;b.vz-=1.6*vn*nz;game.events.push('post')}}}
  for(const s of [-1,1]){ // the bar
   const dx=b.x-s*GOAL.x,dy=b.y-GOAL.high,d=hypot(dx,dy);if(abs(b.z-GOAL.z)<GOAL.wide&&d<BALL+.05&&d>1e-5){const nx=dx/d,ny=dy/d,vn=b.vx*nx+b.vy*ny;b.x=s*GOAL.x+nx*(BALL+.05);b.y=GOAL.high+ny*(BALL+.05);if(vn<0){b.vx-=1.6*vn*nx;b.vy-=1.6*vn*ny}}
   if(!game.goal&&(before-s*GOAL.x)*s<=0&&(b.x-s*GOAL.x)*s>0&&abs(b.z-GOAL.z)<GOAL.wide-.05&&b.y<GOAL.high){
    game.goal=4.2;game.score[s>0?0:1]++;game.events.push('goal');for(const m of men)if(m.team===-s)m.joy=2.6+r()
   }
  }
  // The walls of the school grounds, and the building.
  const X=SCHOOL.half-.2-BALL,Z0=7.2,Z1=SCHOOL.gate-.2-BALL
  if(abs(b.x)>X){b.x=sign(b.x)*X;b.vx*=-.55}if(b.z<Z0){b.z=Z0;b.vz=abs(b.vz)*.5}if(b.z>Z1){b.z=Z1;b.vz=-abs(b.vz)*.5}
  // Whoever is standing in its way.
  for(const m of men){const dx=b.x-m.x,dz=b.z-m.z,d=hypot(dx,dz);if(d<.27&&b.y<1.3&&d>1e-5&&!m.kick){const nx=dx/d,nz=dz/d,vn=(b.vx-m.vx)*nx+(b.vz-m.vz)*nz;b.x=m.x+nx*.27;b.z=m.z+nz*.27;if(vn<0){b.vx-=1.35*vn*nx;b.vz-=1.35*vn*nz}}}
  if(human&&b.y<1){const dx=b.x-human.x,dz=b.z-human.z,d=hypot(dx,dz);if(d<.42&&d>1e-5&&abs(human.y||0)<1){
   const v=hypot(human.vx,human.vz),nx=dx/d,nz=dz/d;b.x=human.x+nx*.42;b.z=human.z+nz*.42
   if((b.vx-human.vx)*nx+(b.vz-human.vz)*nz<0){const p=1.2+v*1.7;b.vx=nx*p*.5+(v>.3?human.vx/v:nx)*p*.6;b.vz=nz*p*.5+(v>.3?human.vz/v:nz)*p*.6;b.vy=v>2.5?1.1+r()*1.4:0;game.events.push('kick');game.last=null}}}
 }
 function shoot(m,x,z,power,lift){
  const b=ball,dx=x-b.x,dz=z-b.z,d=hypot(dx,dz)||1;m.kick=.55;m.rest=.45;b.vx=dx/d*power;b.vz=dz/d*power;b.vy=lift;game.last=m;game.events.push(power>6?'shot':'kick')
 }
 game.step=(dt,human)=>{
  game.time+=dt;game.events.length=0;const b=ball
  if(game.goal>0){game.goal-=dt;if(game.goal<2.2&&game.goal+dt>=2.2){Object.assign(b,{x:0,y:BALL,z:GOAL.z,vx:0,vy:0,vz:0})}if(game.goal<=0){game.goal=0;game.last=null}}
  roll(dt,human)
  const calm=game.over||game.goal>0
  // The one in each side who gets there first goes for the ball.
  const ahead=.35,bx=b.x+b.vx*ahead,bz=b.z+b.vz*ahead,chaser={}
  if(!calm)for(const t of [-1,1])chaser[t]=men.filter(m=>m.team===t&&(!m.keeper||abs(b.x-m.home[0])<3.2)).sort((p,q)=>hypot(p.x-bx,p.z-bz)-hypot(q.x-bx,q.z-bz))[0]
  for(const m of men){
   m.kick=max(0,m.kick-dt);m.rest=max(0,m.rest-dt);m.joy=max(0,m.joy-dt)
   const goal=-m.team*GOAL.x // where this side wants it
   if(calm){if(m.joy>0&&!game.over){m.vx*=.9;m.vz*=.9;m.speed=0;continue}run(m,...m.home,game.over?2.2:2.4,dt);if(m.speed<.2)m.yaw=turn(m.yaw,m.team<0?PI/2:-PI/2,4*dt);continue}
   if(m===chaser[m.team]){
    // Come at the ball from behind, seen from the other goal.
    const gx=goal-b.x,gz=GOAL.z-b.z,l=hypot(gx,gz)||1,d=hypot(b.x-m.x,b.z-m.z),off=min(.3,d*.4)
    run(m,bx-gx/l*off,bz-gz/l*off,m.pace,dt)
    if(d<.52&&b.y<.7&&!m.rest){
     const out=abs(b.x)>PITCH.x+.2||b.z<PITCH.z0||b.z>PITCH.z1,wide=(r()-.5)*2
     if(out){shoot(m,b.x*.3,GOAL.z+wide*3,6,1.2)}
     else if(l<8.5)shoot(m,goal,GOAL.z+wide*3.1,8+r()*3.2,.6+r()*2.4)
     else{
      const mate=men.filter(q=>q!==m&&q.team===m.team&&!q.keeper&&(q.x-m.x)*sign(goal)>1.5&&hypot(q.x-m.x,q.z-m.z)<9).sort(()=>r()-.5)[0],press=men.some(q=>q.team!==m.team&&hypot(q.x-m.x,q.z-m.z)<1.6)
      if(mate&&(press||r()<.25)){const q=hypot(mate.x-b.x,mate.z-b.z);shoot(m,mate.x+mate.vx*.5,mate.z+mate.vz*.5,min(8.5,3+q*.62),q>6?1.4:.2)}
      else{const g=.35*wide;shoot(m,b.x+gx/l-gz/l*g,b.z+gz/l+gx/l*g,3.1+r()*.9,0);m.kick=.25;m.rest=.22} // a touch ahead of him
     }
    }
   }else if(m.keeper){run(m,m.team*(GOAL.x-.7),GOAL.z+max(-2.4,min(2.4,(b.z-GOAL.z)*.55+b.vz*.12)),2.6,dt);if(m.speed<.4)m.yaw=turn(m.yaw,atan2(b.x-m.x,b.z-m.z),6*dt)}
   else{
    // The others move with the play and keep their places apart.
    const x=max(-12.5,min(12.5,m.home[0]*.55+b.x*.62-m.team*1.5)),z=max(PITCH.z0+1,min(PITCH.z1-1,m.home[1]+(b.z-GOAL.z)*.45))
    run(m,x+sin(game.time*.7+m.n)*.8,z+cos(game.time*.6+m.n*2)*.8,m.pace*.74,dt);if(m.speed<.4)m.yaw=turn(m.yaw,atan2(b.x-m.x,b.z-m.z),5*dt)
   }
  }
  apart(men,.55,dt);if(human)for(const m of men){const x=m.x-human.x,z=m.z-human.z,d=hypot(x,z);if(d<.6&&d>1e-4){m.x+=x/d*(.6-d);m.z+=z/d*(.6-d)}}
 }
 return game
}

// Catch: one is "it" until he touches another.
export const RING={x:24,z:29,rx:7.2,rz:6.2}
export function chase(count,seed=2){
 const r=random(seed),kids=Array.from({length:count},(_,n)=>{const a=n*.63;return {n,home:[RING.x+2.6*sin(a),RING.z+2.6*cos(a)],x:RING.x+2.6*sin(a),z:RING.z+2.6*cos(a),vx:0,vz:0,yaw:a+PI,speed:0,run:n,pace:2.9+r()*.7,joy:0}})
 const game={kids,it:0,over:false,time:0,free:2.5,events:[]}
 game.step=(dt,human)=>{
  game.time+=dt;game.free=max(0,game.free-dt);game.events.length=0;const it=kids[game.it];if(!it)return
  for(const k of kids){
   k.joy=max(0,k.joy-dt)
   if(game.over||game.time<1){run(k,...k.home,1.7,dt);if(k.speed<.2)k.yaw=turn(k.yaw,k.n*.63+PI,4*dt);continue}
   if(k===it){
    if(game.free>1.2){k.vx*=.85;k.vz*=.85;k.speed=hypot(k.vx,k.vz);continue}
    const prey=kids.filter(q=>q!==k).sort((a,b)=>hypot(a.x-k.x,a.z-k.z)-hypot(b.x-k.x,b.z-k.z))[0];if(!prey)continue
    const d=run(k,prey.x+prey.vx*.3,prey.z+prey.vz*.3,k.pace*1.12,dt)
    if(hypot(prey.x-k.x,prey.z-k.z)<.7&&!game.free){game.it=prey.n;game.free=2.4;prey.joy=.9;game.events.push('caught')}
   }else{
    // Away from him, round the ring, and never into the fence.
    let x=k.x-it.x,z=k.z-it.z;const d=hypot(x,z)||1,near=d<5
    const u=(k.x-RING.x)/RING.rx,v=(k.z-RING.z)/RING.rz,e=hypot(u,v)
    x=x/d*(near?1:.1)-u*max(0,e-.45)*2.6+(-v)*.55;z=z/d*(near?1:.1)-v*max(0,e-.45)*2.6+u*.55
    const l=hypot(x,z)||1;run(k,k.x+x/l*3,k.z+z/l*3,near?k.pace:1.3,dt)
   }
  }
  apart(kids,.5,dt);if(human)for(const m of kids){const x=m.x-human.x,z=m.z-human.z,d=hypot(x,z);if(d<.6&&d>1e-4){m.x+=x/d*(.6-d);m.z+=z/d*(.6-d)}}
 }
 return game
}
