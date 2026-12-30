// What a face shows, and when. A feeling is a set of twelve pulls on the face;
// the face goes over from one to the next by itself, blinks, lets its eyes
// wander or keeps them on somebody, and never holds quite still.
import * as T from 'three'
const {sin,max,min,abs,exp,random}=Math,clamp=(x,a,b)=>min(b,max(a,x))
//          lids  lower inner outer corners jaw teeth tears
export const FEELINGS={
 calm:     [0,    0,    0,    0,    0,    0,   0,   0],
 kind:     [.04,  .28,  .10,  .16,  .48,  0,   0,   0],
 happy:    [.08,  .48,  .12,  .30,  .92,  .04, .62, 0],
 laugh:    [.42,  .85,  .18,  .42,  1,    .50, .95, 0],
 sad:      [.22,  .08,  .95,  -.20, -.70, 0,   0,   .12],
 cry:      [.52,  .62,  1,    -.25, -1,   .30, .55, 1],
 angry:    [.06,  .42,  -1,   -.15, -.55, .02, .22, 0],
 rage:     [-.10, .50,  -1,   .12,  -.50, .52, .95, 0],
 afraid:   [-.72, 0,    1,    .60,  -.55, .32, .42, 0],
 scream:   [-.70, .05,  .95,  .85,  -.15, .92, .55, 0],
 surprised:[-.85, 0,    .90,  1,    0,    .62, 0,   0],
 pain:     [.80,  .92,  -.75, -.30, -.55, .26, .95, .05],
 tired:    [.42,  .05,  .25,  -.25, -.22, .03, 0,   0],
 sleep:    [1,    .06,  .05,  0,    .04,  .05, 0,   0],
 doubt:    [.16,  .32,  -.45, .35,  -.20, 0,   0,   0],
 strain:   [.34,  .62,  -.60, -.10, -.30, .06, .70, 0],
 yawn:     [.86,  .55,  .45,  .35,  -.10, 1,   .20, .05],
 devout:   [.62,  0,    .18,  0,    .04,  0,   0,   0],
 shy:      [.38,  .22,  .35,  .10,  .30,  0,   0,   0],
}
// How fast a face goes there, in shares per second: a fright is at once, sorrow comes slowly.
const HASTE={surprised:16,scream:16,pain:18,afraid:11,rage:11,angry:6,laugh:9,happy:6,sleep:2.4,sad:2.2,cry:2.6,tired:1.6,devout:2.5,calm:3.4}
const GIVES=[0,1,2,3,4,5,6,7]
const q=new T.Quaternion(),v=new T.Vector3(),w=new T.Vector3()
export function createFeeling({A,B,C,head=null,seed=random(),drop=()=>{}}){
 const now=new Float32Array(8);let steer=null,clock=seed*20,next=1+seed*3,blink=-1,twice=false,name='calm',power=1,speed=3.4,flash=null,dart=0,gx=0,gy=0,tx=0,ty=0,aim=null,forward=null
 // The way the nose points, from the pose of the head at rest.
 let lifted=0
 function eyes(dt){
  if(steer!==null){tx=steer;ty=lifted;if((dart-=dt)<0){dart=.7+random()*2;gx+=.12*(random()-.5)}}
  else if(aim&&head){
   head.getWorldQuaternion(q).invert();head.getWorldPosition(w);v.copy(aim).sub(w).normalize().applyQuaternion(q)
   if(forward)v.applyQuaternion(forward)
   if(v.z>.35){tx=clamp(v.x/v.z*1.7,-1,1);ty=clamp((v.y/v.z-.04)*1.5,-.8,.8)}else tx=ty=0
   if((dart-=dt)<0)dart=.6+random()*1.8
   tx+=.10*sin(clock*2.1)*(dart<.3?1:0)
  }else if((dart-=dt)<0){dart=.7+random()*2.6;const far=random()<.45?0:1;tx=(random()*2-1)*.62*far;ty=(random()*1.2-.7)*.45*far}
  // Eyes jump, they do not glide.
  const k=1-exp(-dt*34);gx+=(tx-gx)*k;gy+=(ty-gy)*k
 }
 const face={
  value:0,drop,chew:0,pulls:{A,B,C},
  // Eyes to one side by hand, for figures without a head to ask; null lets them wander.
  toward(x,y=0){steer=x;lifted=y;return face},
  get feeling(){return flash?.name||name},
  // What he feels for as long as nothing else is said.
  feel(n,k=1){if(!FEELINGS[n])n='calm';name=n;power=k;return face},
  // Something that comes over him for a moment.
  flash(n,time=1.2,k=1){if(FEELINGS[n])flash={name:n,k,until:clock+time};return face},
  look(at){aim=at?(aim||new T.Vector3()).copy(at):null;return face},
  // Turn of the head bone against the upright figure, measured once.
  upright(f){forward=f;return face},
  tick(dt){
   if(!(dt>0))return;dt=min(dt,.1);clock+=dt
   if(flash&&clock>flash.until)flash=null
   const n=flash?.name||name,k=flash?flash.k:power,to=FEELINGS[n],s=1-exp(-dt*(speed+=((HASTE[n]||4)-speed)*min(1,dt*20)))
   for(const i of GIVES)now[i]+=(to[i]*k-now[i])*s
   // Tears dry slowly.
   if(to[7]*k<now[7])now[7]=min(1,now[7]+(to[7]*k-now[7])*(-s+min(s,dt*.35)))
   const drift=.05*sin(clock*.83+seed*9)+.03*sin(clock*2.17)
   let jaw=now[5],teeth=now[6],lid=now[0],low=now[1],inner=now[2]+drift*.6,outer=now[3]+drift*.5,corner=now[4]+drift*.35
   // Laughter and sobs come in beats.
   if(n==='laugh'){const b=.5+.5*sin(clock*17);jaw*=.62+.5*b;low*=.9+.1*b}
   else if(n==='cry'){const b=max(0,sin(clock*5.2))*max(0,sin(clock*1.3+1));jaw+=.22*b;corner-=.1*b;lid+=.25*b+.10*sin(clock*23)*b}
   else if(n==='afraid'){jaw+=.05*sin(clock*27);corner+=.05*sin(clock*31)}
   else if(n==='rage'){jaw*=.8+.2*sin(clock*9)}
   // Words, on top of whatever he feels: open and rounded, now and then the teeth.
   const talk=clamp(face.value,0,1);if(talk>.01){jaw=max(jaw*.45,0)+talk*.62;teeth=max(teeth*.7,.30*talk);corner+=.12*sin(clock*6.1)*talk;inner+=.22*max(0,sin(clock*2.3))*talk;outer+=.22*max(0,sin(clock*2.3))*talk}
   if(face.chew>.01){const c=max(0,sin(clock*8.5));jaw=max(jaw,.17*c*face.chew);corner+=.16*sin(clock*4.25)*face.chew;teeth*=.3}
   // A blink now and then; under tears more often, wide open hardly ever.
   if((next-=dt)<0&&blink<0){blink=0;twice=random()<.14;next=(1.7+random()*3.6)*(now[7]>.4?.45:lid<-.2?1.8:1)}
   let shut=0;if(blink>=0){blink+=dt/.17;shut=blink<.38?blink/.38:max(0,1-(blink-.38)/.62);if(blink>=1){blink=-1;if(twice)next=.06}}
   eyes(dt);const asleep=n==='sleep'
   A.set(asleep?lid:lid+(1-lid)*shut,low+.10*shut,inner,outer);B.set(corner,jaw,teeth,now[7])
   // The upper lid goes along with a look up or down.
   if(!asleep&&lid<.5)A.x+=-gy*.16*(1-shut);C.set(gx,gy)
  }
 }
 return face
}
