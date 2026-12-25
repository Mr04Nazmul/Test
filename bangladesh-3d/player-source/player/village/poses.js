// What the people of the village do besides walking and talking: their prayer,
// the washing before it, fishing with the rod and with the cast net, bathing.
// Set by hand like the others in school/poses.js, in measures of the figure.
const {sin,cos,PI,max,min}=Math
export const folkPoses=({u,hipY,stand,hang,wave,turn,X,Y})=>{
 const S=s=>s?-1:1,part=(f,a,b)=>{const x=min(1,max(0,(f-a)/(b-a)));return x*x*(3-2*x)}
 // Everything on the prayer mat is one chain of movements: the feet stay where
 // they stood, the knees come down before them, the forehead before the knees.
 const mix=(a,b,k)=>a+(b-a)*k,mixed=(a,b,k)=>a.map((x,i)=>Array.isArray(x)?mixed(x,b[i],k):mix(x,b[i],k)),ease=k=>k*k*(3-2*k)
 const FOLD=[[[.050,.905,.150],[.75,-.8,-.55],[-1,-.12,.16],[.12,.25,1]],[[.028,.935,.182],[.75,-.8,-.55],[-1,-.22,.10],[.10,.30,1]]]
 const SIDE=[[.185,.735,.035],[.5,-.3,-1],[.02,-1,.10],[1,.05,.05]],KNEES=[[.105,.480,-.040],[1,.1,-.2],[.08,-.93,.36],[.12,.36,.93]]
 const EARS=[[.190,1.27,.03],[1,-1,-.1],[.02,1,.05],[.05,0,-1]],LAP=k=>[[.098,.205,k],[1,-.1,-.6],[-.08,-.12,1],[.05,1,.12]]
 const both=(h,a,b=a)=>{for(const s of [0,1]){const [p,q,f,n]=s?b:a;h.lay(s,[S(s)*p[0]*u,p[1]*u,p[2]*u],q,f,n)}}
 // `lean`: 0 upright on the knees, 1.13 sitting on the heels.
 const knees=(h,lean)=>{const K=h.shin*.97;h.hips(0,.07*u+h.thigh*cos(lean),K-h.thigh*sin(lean));for(const s of [0,1])h.step(s,[S(s)*.075*u,.085*u,.012*u],[.10,-.35,1],1.05);return K}
 const reach=.555                                                  // the palms on the floor
 const FLOOR=[[.150,.045,reach],[1,.5,-.5],[-.10,-.03,1],[0,1,.03]]
 const nod=(h,k,b=0)=>{h.pelvis(mix(.02,1.50,k));h.bend(mix(.06,1.93,k)+b,mix(.09,2.17,k)+b,mix(.12,2.34,k)+b,mix(.26,2.20,k),mix(.40,1.95,k))}
 const LAPS=LAP(.195)
 // From sitting (0) to the forehead on the floor (1).
 const down=(h,k,b=0)=>{knees(h,mix(1.13,.02,ease(min(1,k*1.15))));nod(h,ease(k),b);both(h,mixed(LAPS,FLOOR,ease(min(1,k*1.5))))}
 // From standing (0) to upright on the knees (1).
 const kneel=(h,k,from)=>{const K=h.shin*.97,e=ease(k),y=.07*u+h.thigh;h.hips(0,mix(hipY,y,e),mix(0,K,e**1.4)-.16*u*sin(PI*k)*(1-k*.5));h.pelvis(.42*sin(PI*min(1,k*.9+.02)));const t=.62*sin(PI*min(1,k*.85+.03));h.bend(.05+t*.8,.07+t,.09+t*1.1,.2+t*.8,.3+t*.6)
  for(const s of [0,1])h.step(s,[S(s)*mix(.085,.075,e)*u,mix(h.sole,.085*u,e),.012*u*e],[mix(.12,.10,e),mix(.1,-.35,e),1],1.05*ease(min(1,k*1.25)),.16*(1-e))
  const over=[[.105,mix(.62,.40,e),mix(.20,.34,e)],[.9,-.1,-.5],[-.05,-.55,.8],[.05,.8,.5]],w=ease(min(1,k*2.6)),q=ease(max(0,min(1,k*2-1)));both(h,mixed(mixed(from[0],over,w),over,q),mixed(mixed(from[1],over,w),over,q))}
 // The upright kneeling body on its way to the floor (or up from it).
 const sink=(h,k,b=0)=>{const e=ease(k);knees(h,mix(0,.02,e)+.42*sin(PI*k)*(1-k*.6));nod(h,mix(.12,1,e),b);both(h,mixed([[.105,.40,.34],[.9,-.1,-.5],[-.05,-.55,.8],[.05,.8,.5]],FLOOR,ease(min(1,k*1.35))))}
 const bow=(h,k,from,b=0)=>{const e=ease(k);h.hips(0,hipY-.012*u*e,-.135*u*e);h.pelvis(1.05*e);h.bend(mix(.03,1.30,e)+b,mix(.04,1.42,e)+b,mix(.05,1.50,e)+b,mix(.20,1.50,e),mix(.36,1.44,e));stand(h);both(h,mixed(from[0],KNEES,min(1,e*1.1)),mixed(from[1],KNEES,min(1,e*1.1)))}
 const heels=h=>{knees(h,1.13);h.pelvis(.02)}
 const squat=(h,bend=.5)=>{h.hips(0,.225*u,-.13*u);h.pelvis(.35);for(const s of [0,1])h.step(s,[S(s)*.115*u,h.sole,(.05-.05*s)*u],[.42,1,.9],0,.35);h.body(bend)}
 const fold=h=>{h.hold(0,[-.015*u,.865*u,.150*u],[1,-.35,-.3]);h.hold(1,[-.005*u,.895*u,.172*u],[1,-.35,-.3])}
 return {
  // Standing in prayer, the right hand over the left, the eyes on the ground.
  qiyam:[8,5.2,(h,f)=>{h.hips(.004*wave(f),hipY,0);h.bend(.03+.006*wave(f),.04+.006*wave(f),.05+.008*wave(f),.20,.36);stand(h);both(h,...FOLD)}],
  itidal:[2,3,h=>{h.hips(0,hipY,0);h.bend(.01,.01,.02,.10,.20);stand(h);both(h,SIDE)}],
  takbir:[16,2.2,(h,f)=>{const a=ease(min(1,f/.34)),b=ease(min(1,max(0,(f-.56)/.40)));h.hips(0,hipY,0);h.bend(0,0,.01,mix(.08,.20,b),mix(.12,.36,b));stand(h);both(h,mixed(mixed(SIDE,EARS,a),FOLD[0],b),mixed(mixed(SIDE,EARS,a),FOLD[1],b))},1],
  'to-ruku':[10,1.1,(h,f)=>bow(h,f,FOLD),1],
  ruku:[6,4,(h,f)=>bow(h,1,FOLD,.010*wave(f))],
  rise:[10,1.1,(h,f)=>bow(h,1-f,[SIDE,SIDE]),1],
  // To the floor: the knees first, then the hands, then the forehead.
  'to-sujud':[20,1.7,(h,f)=>f<.55?kneel(h,f/.55,[SIDE,SIDE]):sink(h,(f-.55)/.45),1],
  sujud:[6,4,(h,f)=>down(h,1,.008*wave(f))],
  'to-jalsa':[10,1,(h,f)=>down(h,1-f),1],
  'from-jalsa':[10,.9,(h,f)=>down(h,f),1],
  // And up again, the other way round.
  up:[20,1.7,(h,f)=>f>.45?kneel(h,1-(f-.45)/.55,FOLD):sink(h,1-f/.45),1],
  'up-jalsa':[18,1.6,(h,f)=>{if(f<.4){const k=ease(f/.4);knees(h,1.13*(1-k));nod(h,.12*k);both(h,mixed(LAPS,[[.105,.40,.34],[.9,-.1,-.5],[-.05,-.55,.8],[.05,.8,.5]],k))}else kneel(h,1-(f-.4)/.6,FOLD)},1],
  jalsa:[8,5,(h,f)=>down(h,0,.006*wave(f))],
  // The greeting that ends it, over the right shoulder and over the left.
  tasleem:[20,7,(h,f)=>{const t=-part(f,.04,.16)*(1-part(f,.36,.52))+part(f,.44,.60)*(1-part(f,.84,.98));knees(h,1.13);h.body(.06,.08*t);h.head(.14,1.02*t);both(h,LAPS)}],
  'dua-sit':[10,5,(h,f)=>{heels(h);h.body(.10+.012*wave(f));h.head(.30);both(h,[[.062,.66,.40],[1,-.8,-.2],[-.12,.55,.8],[.15,-.8,.55]])}],
  // Listening on the floor: legs crossed, arms round a knee, leaning forward.
  mat:[10,6,(h,f)=>{h.hips(0,.11*u,0);h.body(.16+.012*wave(f));h.head(-.08+.03*wave(f,1,.3),.10*wave(f));for(const s of [0,1])h.step(s,[S(s)*.10*u,.075*u,(.24+.09*s)*u],[1,.55,.25],.25,.9);both(h,[[.150,.245,.235],[1,-.3,-.6],[-.35,-.25,1],[.1,1,.2]])}],
  'mat-knee':[10,7,(h,f)=>{h.hips(0,.11*u,0);h.body(.20+.012*wave(f),-.06);h.head(-.12+.02*wave(f,1,.3),.12*wave(f));h.step(0,[.12*u,.075*u,.23*u],[1,.45,.3],.25,.9);h.step(1,[-.10*u,h.sole,.27*u],[-.12,1,.35],0,.1);h.lay(0,[-.02*u,.36*u,.37*u],[1,-.5,-.3],[-1,-.1,.25],[.1,.2,1]);h.lay(1,[-.135*u,.38*u,.33*u],[1,-.3,-.4],[-.8,-.2,.6],[.3,.3,1])}],
  'mat-lap':[10,8,(h,f)=>{h.hips(0,.11*u,0);h.body(.30+.012*wave(f),.05);h.head(-.22+.02*wave(f,1,.3),.08*wave(f));for(const s of [0,1])h.step(s,[S(s)*.10*u,.075*u,(.33-.09*s)*u],[1,.55,.25],.25,.9);both(h,[[.055,.165,.225],[1,-.3,-.4],[-.9,-.1,.4],[.1,.9,.5]],[[.045,.195,.250],[1,-.3,-.4],[-.9,-.1,.4],[.1,.9,.5]])}],
  // Reading the Quran aloud, sitting on a step or on the floor, swaying a little.
  tilawat:[24,5.4,(h,f)=>{const w=wave(f),Z=-.70;h.hips(0,.535,Z);h.pelvis(.04+.012*w);h.bend(.09+.03*w,.15+.045*w,.19+.055*w,.36+.05*w,.50+.05*w);for(const s of [0,1])h.step(s,[S(s)*(.10+.015*s)*u,h.sole,-.10+.05*s],[.22,.6,1],0,.18)
   both(h,[[.105,.735,Z/u+.285+.012*w].map((v,i)=>i===1?v/u:v),[.9,-.8,-.4],[-.42,.22,.88],[.30,-.92,.20]])}],
  'tilawat-mat':[24,5.4,(h,f)=>{const w=wave(f);h.hips(0,.11*u,0);h.bend(.16+.03*w,.22+.045*w,.27+.055*w,.40+.04*w,.50+.04*w);for(const s of [0,1])h.step(s,[S(s)*.10*u,.075*u,(.24+.09*s)*u],[1,.55,.25],.25,.9);both(h,[[.105,.285,.350],[.9,-.5,-.5],[-.35,.1,.95],[.2,1,.1]])}],
  azan:[8,5,(h,f)=>{h.hips(0,hipY,0);h.body(-.04+.02*wave(f));h.head(-.14+.03*wave(f,1,.2));stand(h);for(const s of [0,1])h.hold(s,[S(s)*.115*u,1.335*u,.035*u],[1,-.35,-.05])}],
  // At the pulpit: one hand on the staff, the other goes with the words.
  khutba:[18,6,(h,f)=>{const a=.5+.5*wave(f,2);h.hips(.008*wave(f),hipY,0);h.body(.03,.05*wave(f));h.head(.02+.04*wave(f,3),.45*wave(f,1,.2));stand(h);h.hold(1,[-.235*u,.98*u,.20*u],[1,-.8,-.4]);h.arm(0,[.22,-1,.16+.12*a],[-.10+.22*a,.05+.55*a,1])}],
  // The washing before prayer: hands, face, arms.
  wudu:[18,4.8,(h,f)=>{const face=part(f,.34,.46)*(1-part(f,.60,.72)),r=.035*wave(f,4);squat(h,.62-.12*face);h.head(.45-.10*face);h.hold(0,[(.05-.01*face)*u,(.34+.42*face)*u+r*u*face,(.30-.02*face)*u],[1,-.4,-.3]);h.hold(1,[(-.045+.01*face)*u,(.36+.40*face)*u-r*u,(.31-.03*face)*u+r*u*(1-face)],[1,-.4,-.3])}],
  // Squatting on the bank with the rod in both hands.
  angle:[12,6,(h,f)=>{const j=max(0,wave(f,1,.1))**8;squat(h,.34);h.head(.18,.12*wave(f));h.hold(1,[-.035*u,(.46+.07*j)*u,.27*u],[1,-.5,-.4]);h.hold(0,[.055*u,(.38+.05*j)*u,.20*u],[1,-.4,-.4])}],
  // The cast net: gathered over arm and shoulder, thrown with a turn of the
  // whole body, and drawn in again hand over hand.
  'net-hold':[10,3.4,(h,f)=>{h.hips(.012*wave(f),hipY-.01*u,0);h.pelvis(0,-.35);h.body(.10,-.42);h.head(.16,.05);stand(h);h.hold(0,[.12*u,1.02*u,.26*u],[1,-.7,-.3]);h.hold(1,[-.24*u,.92*u,.20*u],[1,-.7,-.4])}],
  'net-throw':[20,1.7,(h,f)=>{const a=part(f,0,.30),b=part(f,.34,.60),t=-.42-.55*a+1.75*b;h.hips(0,hipY-(.03+.05*a*(1-b))*u,.05*b*u);h.pelvis(0,t*.55);h.body(.12+.20*b,t);h.head(.08,.12);stand(h)
   h.hold(0,[(.12-.14*a+.42*b)*u,(1.02-.04*a+.10*b)*u,(.26-.10*a+.22*b)*u],[1,-.7,-.3]);h.hold(1,[(-.24-.12*a+.38*b)*u,(.92-.04*a+.18*b)*u,(.20-.18*a+.42*b)*u],[1,-.7,-.4])}],
  'net-pull':[16,1.8,(h,f)=>{const a=.5+.5*wave(f),c=1-a;h.hips(0,hipY-.05*u,-.06*u);h.body(.42+.05*wave(f));h.head(.34);stand(h);h.hold(0,[.04*u,(.72+.10*a)*u,(.42-.22*a)*u],[1,-.7,-.3]);h.hold(1,[-.04*u,(.72+.10*c)*u,(.42-.22*c)*u],[1,-.7,-.3])}],
  // In the water to the waist: pouring it over the head, and washing the hair.
  pour:[20,4.6,(h,f)=>{const a=part(f,.10,.34)*(1-part(f,.62,.88)),b=part(f,.32,.42)*(1-part(f,.60,.70));h.hips(.01*wave(f),hipY-.02*u,0);h.body(.16-.02*a+.10*(1-a));h.head(.34*b+.12);stand(h);h.hold(0,[.10*u,(.80+.30*b)*u,.24*u],[1,-.7,-.3]);h.hold(1,[(-.16+.12*a)*u,(.70+.86*a)*u,(.32-.20*a)*u],[1,-.5,-.1])}],
  scrub:[14,1.5,(h,f)=>{const r=.03*wave(f,2);h.hips(.01*wave(f),hipY-.02*u,0);h.body(.12+.02*wave(f));h.head(.30,.08*wave(f));stand(h);for(const s of [0,1])h.hold(s,[S(s)*(.08*u+r*S(s)*u),(1.44+.02*S(s)*wave(f,2))*u,(.06+.03*wave(f,2,.25*s))*u],[1,-.2,.15])}],
 }
}
