// What the people of the village do besides walking and talking: their prayer,
// the washing before it, fishing with the rod and with the cast net, bathing.
// Set by hand like the others in school/poses.js, in measures of the figure.
const {sin,cos,PI,max,min}=Math
export const folkPoses=({u,hipY,stand,hang,wave,turn,X,Y})=>{
 const S=s=>s?-1:1,part=(f,a,b)=>{const x=min(1,max(0,(f-a)/(b-a)));return x*x*(3-2*x)}
 // Down on the knees: `back` is how far the thighs lean, 0 upright, 1 flat.
 const kneel=(h,lean,z)=>{const c=cos(lean),n=sin(lean),y=.05*u+h.thigh*c;h.hips(0,y,z);for(const s of [0,1])h.leg(s,[.10,-c,n],[-.03,-.03,-1],1.25);return y}
 const heels=h=>{h.hips(0,.05*u+.185*u,-.17*u);for(const s of [0,1])h.leg(s,[.13,-.44,1],[-.05,-.03,-1],1.25)}
 const squat=(h,bend=.5)=>{h.hips(0,.225*u,-.13*u);h.pelvis(.35);for(const s of [0,1])h.step(s,[S(s)*.115*u,h.sole,(.05-.05*s)*u],[.42,1,.9],0,.35);h.body(bend)}
 const fold=h=>{h.hold(0,[-.015*u,.865*u,.150*u],[1,-.35,-.3]);h.hold(1,[-.005*u,.895*u,.172*u],[1,-.35,-.3])}
 return {
  // Standing in prayer, the right hand over the left, the eyes on the ground.
  qiyam:[8,5.2,(h,f)=>{h.hips(.004*wave(f),hipY,0);h.body(.03+.006*wave(f));h.head(.36);stand(h);fold(h)}],
  takbir:[6,2.4,(h,f)=>{h.hips(0,hipY,0);h.body(-.01);h.head(.12);stand(h);for(const s of [0,1])h.hold(s,[S(s)*.155*u,1.285*u,.075*u],[1,-.9,-.25])}],
  ruku:[6,4,(h,f)=>{const b=.012*wave(f);h.hips(0,hipY-.015*u,-.15*u);h.pelvis(1.12);h.bend(1.38+b,1.50+b,1.55+b,1.52,1.42);stand(h);for(const s of [0,1])h.hold(s,[S(s)*.105*u,.475*u,.055*u],[1,.2,-.2])}],
  sujud:[6,4,(h,f)=>{const b=.012*wave(f),y=kneel(h,.10,-.14*u);h.pelvis(1.45);h.bend(1.86+b,2.10+b,2.30+b,2.05,1.72);for(const s of [0,1])h.hold(s,[S(s)*.185*u,.045*u,.285*u],[1,.55,-.5])}],
  jalsa:[8,5,(h,f)=>{heels(h);h.body(.05+.008*wave(f));h.head(.36);for(const s of [0,1])h.hold(s,[S(s)*.095*u,.285*u,.115*u],[1,-.2,-.5])}],
  // The greeting that ends it, over the right shoulder and over the left.
  tasleem:[16,7,(h,f)=>{const t=-part(f,.04,.16)*(1-part(f,.36,.52))+part(f,.44,.60)*(1-part(f,.84,.98));heels(h);h.body(.05,.10*t);h.head(.16,1.02*t);for(const s of [0,1])h.hold(s,[S(s)*.095*u,.285*u,.115*u],[1,-.2,-.5])}],
  'dua-sit':[10,5,(h,f)=>{heels(h);h.body(.10+.012*wave(f));h.head(.30);for(const s of [0,1])h.hold(s,[S(s)*.052*u,.60*u,.115*u],[1,-1,-.1])}],
  // Listening on the mat, legs crossed.
  mat:[10,6,(h,f)=>{h.hips(0,.11*u,0);h.body(.12+.012*wave(f));h.head(.02+.03*wave(f,1,.3),.10*wave(f));for(const s of [0,1]){h.step(s,[S(s)*.10*u,.075*u,(.24+.09*s)*u],[1,.55,.25],.25,.9);h.hold(s,[S(s)*.075*u,.215*u,.235*u],[1,-.4,-.3])}}],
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
