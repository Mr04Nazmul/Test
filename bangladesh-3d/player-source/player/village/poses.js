// What the people of the village do besides walking and talking: their prayer,
// the washing before it, fishing with the rod and with the cast net, bathing.
// Set by hand like the others in school/poses.js, in measures of the figure.
const {sin,cos,PI,max,min}=Math
// Legs crossed on the ground: each foot under the other shin, the knees wide
// apart and low. (`crossed(h, u)`; what the body does is set after it.)
export const crossed=(h,u,k=0)=>{h.hips(0,.095*u,-.02*u);for(const s of [0,1])h.step(s,[(s?.075:-.055)*u,(.040+.012*s)*u,(.205+.055*(1-s)+k)*u],[1,.16,.42],.75,-1.15)}
// The work round the house and in the garden, for the women and the men.
export const chores=({u,hipY,stand,wave})=>{
 const mix=(a,b,k)=>a+(b-a)*k,S=s=>s?-1:1,part=(f,a,b)=>{const x=min(1,max(0,(f-a)/(b-a)));return x*x*(3-2*x)}
 const low=(h,bend)=>{h.hips(0,.235*u,-.12*u);h.pelvis(.32);for(const s of [0,1])h.step(s,[S(s)*.12*u,h.sole,(.05-.05*s)*u],[.40,1,.9],0,.32);h.body(bend)}
 const floor=(h,bend)=>{crossed(h,u);h.body(bend)}
 return {
  // Bent over the short broom of coconut ribs, one hand on the back.
  sweep:[18,1.5,(h,f)=>{const w=wave(f),l=.5+.5*wave(f,2,.25);h.hips(.012*w,hipY-.03*u,-.10*u);h.pelvis(.62,.05*w);h.bend(.80,.92,1.0,.92,.80);stand(h);h.hold(1,[(-.05+.17*w)*u,(.47+.03*l)*u,.40*u],[1,-.4,-.6]);h.hold(0,[.10*u,.93*u,-.14*u],[1,.3,-.9])}],
  // On a bench 45 cm high, the hands on the thighs; the second one tells something.
  bench:[14,5.2,(h,f)=>{const w=wave(f);h.hips(0,.445+.080*u,.02*u);h.body(.16+.01*w,.04*w);h.head(.02,.24*wave(f,1,.2));for(const s of [0,1])h.step(s,[S(s)*.125*u,h.sole,(.36+.04*s)*u],[.12,.6,1],0,.22);for(const s of [0,1])h.hold(s,[S(s)*.125*u,.445+.145*u,.27*u],[1,-.3,-.7])}],
  'bench-talk':[18,3.8,(h,f)=>{const a=.5+.5*wave(f,2),w=wave(f);h.hips(0,.445+.080*u,.02*u);h.body(.20,.10*w);h.head(-.02+.05*wave(f,3),.30*wave(f,1,.2));for(const s of [0,1])h.step(s,[S(s)*.125*u,h.sole,(.40-.05*s)*u],[.12,.6,1],0,.22);h.hold(0,[.125*u,.445+.145*u,.27*u],[1,-.3,-.7]);h.hold(1,[(-.16+.05*w)*u,.445+(.23+.15*a)*u,(.31+.05*a)*u],[1,-.7,-.4])}],
  // Before the fire: stirring with one hand, the other on the knee.
  cook:[18,2.6,(h,f)=>{const a=wave(f),b=wave(f,1,.25);low(h,.60+.02*b);h.head(.18,.05*a);h.hold(1,[(-.01+.035*a)*u,.52*u,(.43+.03*b)*u],[1,-.4,-.3]);h.hold(0,[.17*u,.50*u,.17*u],[1,-.2,-.3])}],
  dishes:[16,1.2,(h,f)=>{const a=wave(f),b=wave(f,1,.25);low(h,.60+.02*a);h.head(.34);h.hold(1,[(-.02+.05*a)*u,(.24+.01*b)*u,(.40+.04*b)*u],[1,-.4,-.3]);h.hold(0,[.10*u,.21*u,.40*u],[1,-.4,-.3])}],
  // At her work and somebody comes: the hands rest on the knees, she looks up at
  // him and says something, straight ahead or to either side.
  ...Object.fromEntries([['attend',0],['attend-l',.8],['attend-r',-.8]].map(([n,side])=>[n,[16,3.4,(h,f)=>{const a=.5+.5*wave(f,2),w=wave(f);low(h,.42+.02*w);h.head(-.30+.05*wave(f,3),side+.06*w);h.hold(0,[.17*u,.50*u,.17*u],[1,-.2,-.3]);h.hold(1,[(-.17+.05*a)*u,(.50+.12*a)*u,(.20+.10*a)*u],[1,-.5,-.3])}]])),
  // The hoe goes up slowly and comes down fast.
  hoe:[24,1.9,(h,f)=>{const a=f<.55?part(f,0,.50):1-part(f,.55,.72),d=part(f,.60,.74)*(1-part(f,.84,1));h.hips(0,hipY-(.03+.03*(1-a))*u,(-.07*(1-a)+.01*a)*u);h.pelvis(mix(.42,.04,a));h.bend(mix(.62,.02,a),mix(.74,.0,a),mix(.82,-.02,a),mix(.70,.02,a),mix(.62,.10,a));for(const s of [0,1])h.step(s,[S(s)*.105*u,h.sole,(s?-.10:.10)*u],[.14,.15,1],0,.2)
   h.hold(1,[-.04*u,mix(.62,1.18,a)*u,mix(.36,.24,a)*u],[1,-.5,-.4]);h.hold(0,[.05*u,mix(.50,1.30,a)*u,mix(.56,.36,a)*u-.02*d*u],[1,-.5,-.3])}],
  // On the floor at home, the legs crossed: eating with the right hand, sewing a
  // quilt or weaving a basket, folding the washing, reading in a copybook.
  meal:[20,3.4,(h,f)=>{const a=part(f,.18,.42)*(1-part(f,.60,.84)),w=wave(f,4)*(1-a);floor(h,.26-.08*a);h.head(.26-.16*a,.03*wave(f));h.hold(1,[(-.03+.02*w)*u,mix(.13,.60,a)*u,mix(.40,.17,a)*u],[1,-.4,-.3]);h.hold(0,[.17*u,.25*u,.22*u],[1,-.3,-.5])}],
  quilt:[20,2.6,(h,f)=>{const a=part(f,.10,.45)*(1-part(f,.60,.92));floor(h,.30+.01*wave(f));h.head(.40,.05*wave(f));h.hold(1,[(-.06-.09*a)*u,(.25+.08*a)*u,(.29+.01*a)*u],[1,-.5,-.3]);h.hold(0,[.08*u,.23*u,.31*u],[1,-.5,-.3])}],
  basket:[18,1.7,(h,f)=>{const a=wave(f),b=wave(f,1,.25);floor(h,.34+.02*b);h.head(.36,.06*a);h.hold(1,[(-.09+.04*a)*u,(.27+.035*b)*u,(.36+.02*a)*u],[1,-.5,-.3]);h.hold(0,[(.10+.03*b)*u,(.26-.03*a)*u,.36*u],[1,-.5,-.3])}],
  linen:[20,3.6,(h,f)=>{const a=part(f,.05,.35)*(1-part(f,.55,.85));floor(h,.30-.06*a);h.head(.32-.05*a);for(const s of [0,1])h.hold(s,[S(s)*(.10+.13*a)*u,(.235+.045*a)*u,(.30-.03*a)*u],[1,-.4,-.3])}],
  book:[12,5,(h,f)=>{floor(h,.28+.012*wave(f));h.head(.40+.02*wave(f,2),.07*wave(f));for(const s of [0,1])h.lay(s,[S(s)*.150*u,.225*u,.215*u],[1,-.5,-.5],[-.42,.10,.90],[.30,-.92,.15])}],
  // Somebody stands in the room: the work rests in the lap, she looks up at him,
  // straight ahead or to either side; or shrinks back when he comes too close.
  ...Object.fromEntries([['seen',0],['seen-l',.85],['seen-r',-.85]].map(([n,side])=>[n,[16,3.2,(h,f)=>{const a=.5+.5*wave(f,2),w=wave(f);floor(h,.14+.02*w);h.head(-.34+.05*wave(f,3),side+.05*w);h.hold(0,[.12*u,.22*u,.27*u],[1,-.4,-.3]);h.hold(1,[(-.15+.04*a)*u,(.24+.16*a)*u,(.27+.08*a)*u],[1,-.5,-.3])}]])),
  shrink:[14,1.3,(h,f)=>{const w=wave(f,2);floor(h,-.12+.02*w);h.head(-.12,.38+.04*w);h.hold(0,[.10*u,(.62+.02*w)*u,.26*u],[1,-.6,-.2]);h.hold(1,[-.09*u,(.57-.02*w)*u,.29*u],[1,-.6,-.2])}],
  // A handful out of the bag at his side, flung wide over the furrows.
  sow:[24,2.6,(h,f)=>{const a=part(f,.05,.28)*(1-part(f,.40,.58)),b=part(f,.40,.58)*(1-part(f,.74,.98));h.hips((.02*b-.01*a)*u,hipY-.02*u,(.05*b)*u);h.pelvis(.05,-.12*a+.20*b);h.body(.10+.05*b,-.22*a+.42*b);h.head(.10,.15*b);for(const s of [0,1])h.step(s,[S(s)*.10*u,h.sole,(s?-.12:.12)*u],[.14,.15,1],0,.15);
   h.hold(0,[.17*u,.86*u,.16*u],[1,-.4,-.4]);h.hold(1,[(-.26+.36*a-.22*b)*u,(.82+.08*a+.22*b)*u,(.12+.04*a+.38*b)*u],[1,-.6,-.3])}],
  // Low over the stalks: the left hand takes hold of them, the right one cuts.
  cut:[18,1.7,(h,f)=>{const a=wave(f),b=part(f,.25,.45)*(1-part(f,.55,.9));low(h,.62+.05*b);h.head(.30,.06*a);h.hold(0,[(.09-.02*b)*u,(.30+.03*b)*u,(.45-.03*b)*u],[1,-.3,-.3]);h.hold(1,[(-.16+.20*b)*u,(.22+.02*a)*u,(.33+.13*b)*u],[1,-.3,-.3])}],
  // Setting a sheaf down on the heap and pressing it firm.
  stack:[16,1.5,(h,f)=>{const a=.5+.5*wave(f);h.hips(0,hipY-.03*u,-.04*u);h.pelvis(.20);h.body(.24+.16*a);h.head(.16);stand(h);for(const s of [0,1])h.hold(s,[S(s)*.16*u,(.98-.10*a)*u,.42*u],[1,-.7,-.3])}],
  // Standing with a load on his head, one hand up to it; and at the bars of the tiller.
  shaded:[12,4.4,(h,f)=>{h.hips(.010*wave(f),hipY,0);h.body(.02+.01*wave(f,1,.2));h.head(.02,.16*wave(f,1,.3));stand(h);h.hold(1,[-.13*u,(1.19+.004*wave(f,2))*u,.23*u],[.45,-1,-.25]);h.arm(0,[.13,-1,-.05],[.05,-1,.2])}],
  loaded:[12,4,(h,f)=>{h.hips(.008*wave(f),hipY,0);h.body(.02);h.head(0);stand(h);h.hold(1,[-.17*u,1.60*u,.05*u],[1,.2,-.3]);h.arm(0,[.2,-1,.05],[.06,-1,.18])}],
  steady:[10,1.4,(h,f)=>{h.hips(.006*wave(f,2),hipY-.01*u,0);h.pelvis(.06);h.body(.10+.005*wave(f,3));h.head(.10,.12*wave(f));stand(h);for(const s of [0,1])h.hold(s,[S(s)*.50,1.115+.004*wave(f,4),.46],[1,-.7,-.5])}],
  weed:[18,2.8,(h,f)=>{const a=part(f,.10,.30)*(1-part(f,.55,.80)),w=wave(f,3)*a;low(h,.55+.14*a);h.head(.34,.10*wave(f));h.hold(1,[(-.07+.02*w)*u,mix(.34,.10,a)*u,mix(.30,.46,a)*u],[1,-.3,-.3]);h.hold(0,[.12*u,mix(.36,.16,a)*u,mix(.26,.40,a)*u],[1,-.3,-.3])}],
 }
}
const folk=({u,hipY,stand,hang,wave,turn,X,Y})=>{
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
  'dua-sit':[10,5,(h,f)=>{heels(h);h.body(.10+.012*wave(f));h.head(.30);both(h,[[.058,.525,.285],[1,-1.1,-.35],[-.12,.62,.75],[.12,-.72,.62]])}],
  // Listening on the floor: legs crossed, arms round a knee, leaning forward.
  mat:[10,6,(h,f)=>{crossed(h,u);h.body(.16+.012*wave(f));h.head(-.08+.03*wave(f,1,.3),.10*wave(f));both(h,[[.150,.245,.235],[1,-.3,-.6],[-.35,-.25,1],[.1,1,.2]])}],
  'mat-knee':[10,7,(h,f)=>{h.hips(0,.11*u,0);h.body(.20+.012*wave(f),-.06);h.head(-.12+.02*wave(f,1,.3),.12*wave(f));h.step(0,[.12*u,.075*u,.23*u],[1,.45,.3],.25,.9);h.step(1,[-.10*u,h.sole,.27*u],[-.12,1,.35],0,.1);h.lay(0,[-.02*u,.36*u,.37*u],[1,-.5,-.3],[-1,-.1,.25],[.1,.2,1]);h.lay(1,[-.135*u,.38*u,.33*u],[1,-.3,-.4],[-.8,-.2,.6],[.3,.3,1])}],
  'mat-lap':[10,8,(h,f)=>{crossed(h,u);h.body(.30+.012*wave(f),.05);h.head(-.22+.02*wave(f,1,.3),.08*wave(f));both(h,[[.055,.165,.225],[1,-.3,-.4],[-.9,-.1,.4],[.1,.9,.5]],[[.045,.195,.250],[1,-.3,-.4],[-.9,-.1,.4],[.1,.9,.5]])}],
  // Reading the Quran aloud, sitting on a step or on the floor, swaying a little.
  tilawat:[24,5.4,(h,f)=>{const w=wave(f),Z=-.70;h.hips(0,.535,Z);h.pelvis(.04+.012*w);h.bend(.09+.03*w,.15+.045*w,.19+.055*w,.36+.05*w,.50+.05*w);for(const s of [0,1])h.step(s,[S(s)*(.10+.015*s)*u,h.sole,-.10+.05*s],[.22,.6,1],0,.18)
   both(h,[[.105,.735,Z/u+.285+.012*w].map((v,i)=>i===1?v/u:v),[.9,-.8,-.4],[-.42,.22,.88],[.30,-.92,.20]])}],
  'tilawat-mat':[24,5.4,(h,f)=>{const w=wave(f);crossed(h,u);h.bend(.16+.03*w,.22+.045*w,.27+.055*w,.40+.04*w,.50+.04*w);both(h,[[.105,.285,.350],[.9,-.5,-.5],[-.35,.1,.95],[.2,1,.1]])}],
  azan:[8,5,(h,f)=>{h.hips(0,hipY,0);h.body(-.04+.02*wave(f));h.head(-.14+.03*wave(f,1,.2));stand(h);for(const s of [0,1])h.hold(s,[S(s)*.115*u,1.335*u,.035*u],[1,-.35,-.05])}],
  // At the pulpit: one hand on the staff, the other goes with the words.
  khutba:[18,6,(h,f)=>{const a=.5+.5*wave(f,2);h.hips(.008*wave(f),hipY,0);h.body(.03,.05*wave(f));h.head(.02+.04*wave(f,3),.45*wave(f,1,.2));stand(h);h.hold(1,[-.235*u,.98*u,.20*u],[1,-.8,-.4]);h.arm(0,[.22,-1,.16+.12*a],[-.10+.22*a,.05+.55*a,1])}],
  // The sandals in the left hand, put on the shelf or taken from it.
  shelf:[14,1.5,(h,f)=>{const k=part(f,.05,.45)*(1-part(f,.60,.98));h.hips(0,hipY-.015*u*k,-.04*u*k);h.pelvis(.16*k);h.body(.06+.26*k);h.head(.20*k);stand(h);h.arm(1,[.10,-1,.03],[.06,-1,.16]);h.hold(0,[mix(.215,.10,k)*u,mix(.70,.72,k)*u,mix(.06,.47,k)*u],[1,-.7,-.5])},1],
  // The washing before prayer: hands, face, arms.
  wudu:[18,4.8,(h,f)=>{const face=part(f,.34,.46)*(1-part(f,.60,.72)),r=.035*wave(f,4);squat(h,.62-.12*face);h.head(.45-.10*face);h.hold(0,[(.05-.01*face)*u,(.34+.42*face)*u+r*u*face,(.30-.02*face)*u],[1,-.4,-.3]);h.hold(1,[(-.045+.01*face)*u,(.36+.40*face)*u-r*u,(.31-.03*face)*u+r*u*(1-face)],[1,-.4,-.3])}],
  // Squatting on the bank with the rod in both hands.
  angle:[12,6,(h,f)=>{const j=max(0,wave(f,1,.1))**8;squat(h,.34);h.head(.18,.12*wave(f));h.hold(1,[-.035*u,(.46+.07*j)*u,.27*u],[1,-.5,-.4]);h.hold(0,[.055*u,(.38+.05*j)*u,.20*u],[1,-.4,-.4])}],
  // The cast net: gathered over arm and shoulder, thrown with a turn of the
  // whole body, and drawn in again hand over hand.
  'net-hold':[10,3.4,(h,f)=>{h.hips(.012*wave(f),hipY-.01*u,0);h.pelvis(0,-.35);h.body(.10,-.42);h.head(.16,.05);stand(h);h.hold(0,[.12*u,1.02*u,.26*u],[1,-.7,-.3]);h.hold(1,[-.24*u,.92*u,.20*u],[1,-.7,-.4])}],
  'net-throw':[20,1.7,(h,f)=>{const a=part(f,0,.30),b=part(f,.34,.60),t=-.42-.55*a+1.75*b;h.hips(0,hipY-(.03+.05*a*(1-b))*u,.05*b*u);h.pelvis(0,t*.55);h.body(.12+.20*b,t);h.head(.08,.12);stand(h)
   h.hold(0,[(.12-.14*a+.42*b)*u,(1.02-.04*a+.10*b)*u,(.26-.10*a+.22*b)*u],[1,-.7,-.3]);h.hold(1,[(-.24-.12*a+.38*b)*u,(.92-.04*a+.18*b)*u,(.20-.18*a+.42*b)*u],[1,-.7,-.4])}],
  // Standing at the stern, the long oar in both hands, the weight going with it.
  row:[20,2.7,(h,f)=>{const w=wave(f),b=wave(f,1,.25);h.hips(.01*w,hipY-(.04+.015*w)*u,.035*w*u);h.pelvis(.06+.05*w,-.10);h.bend(.10+.07*w,.13+.09*w,.15+.10*w,.08,.04);h.head(-.10,.05*b);stand(h);h.hold(0,[.04*u,(1.10+.05*b)*u,(.31+.13*w)*u],[1,-.7,-.3]);h.hold(1,[-.29*u,(.90+.03*b)*u,(.25+.06*w)*u],[1,-.7,-.4])}],
  'net-pull':[16,1.8,(h,f)=>{const a=.5+.5*wave(f),c=1-a;h.hips(0,hipY-.05*u,-.06*u);h.body(.42+.05*wave(f));h.head(.34);stand(h);h.hold(0,[.04*u,(.72+.10*a)*u,(.42-.22*a)*u],[1,-.7,-.3]);h.hold(1,[-.04*u,(.72+.10*c)*u,(.42-.22*c)*u],[1,-.7,-.3])}],
  // In the water to the waist: pouring it over the head, and washing the hair.
  pour:[20,4.6,(h,f)=>{const a=part(f,.10,.34)*(1-part(f,.62,.88)),b=part(f,.32,.42)*(1-part(f,.60,.70));h.hips(.01*wave(f),hipY-.02*u,0);h.body(.16-.02*a+.10*(1-a));h.head(.34*b+.12);stand(h);h.hold(0,[.10*u,(.80+.30*b)*u,.24*u],[1,-.7,-.3]);h.hold(1,[(-.16+.12*a)*u,(.70+.86*a)*u,(.32-.20*a)*u],[1,-.5,-.1])}],
  scrub:[14,1.5,(h,f)=>{const r=.03*wave(f,2);h.hips(.01*wave(f),hipY-.02*u,0);h.body(.12+.02*wave(f));h.head(.30,.08*wave(f));stand(h);for(const s of [0,1])h.hold(s,[S(s)*(.08*u+r*S(s)*u),(1.44+.02*S(s)*wave(f,2))*u,(.06+.03*wave(f,2,.25*s))*u],[1,-.2,.15])}],
 }
}
// The same with the eyes on somebody who stands before or beside him: the work
// stays in the hands.
export const folkPoses=o=>{
 const all=folk(o);for(const n of ['angle','net-hold','net-pull','row'])for(const [k,side] of [['look',0],['look-l',.95],['look-r',-.95]]){const [N,d,f]=all[n];all[n+'-'+k]=[N,d,(h,t)=>{f(h,t);h.head(-.16+.05*o.wave(t,3),side+.05*o.wave(t))}]}
 return all
}
