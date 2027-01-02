// What hands say while people talk, listen or wait. Set by hand like the others in
// poses.js, in measures of the figure; npc/brain/express.js decides who makes which.
const {max}=Math
export const signs=({u,hipY,stand,hang,wave})=>{
 const at=(h,f,bend=.03,sway=.012)=>{h.hips(sway*wave(f),hipY,0);h.pelvis(0,0,sway*wave(f));h.body(bend,.03*wave(f));stand(h)},H=(h,s,x,y,z,p)=>h.hold(s,[(s?-1:1)*x*u,y*u,z*u],p)
 return {
  explain:[12,2.6,(h,f)=>{at(h,f,.05);h.head(.02+.05*wave(f,2),.10*wave(f));H(h,0,.20+.03*wave(f,2),.96+.05*wave(f,2),.29,[1,-.9,-.3]);H(h,1,.20-.03*wave(f,2,.3),.97+.06*wave(f,2,.35),.30,[1,-.9,-.3])}],
  // Over there.
  point:[10,1.9,(h,f)=>{at(h,f,.04);h.body(.04,-.16);h.head(.0,-.22+.12*wave(f));hang(h,0);H(h,1,.34,1.19+.025*wave(f,2),.44,[.8,-1,-.4])}],
  refuse:[10,1.1,(h,f)=>{at(h,f,-.02);h.head(.03,.20*wave(f));hang(h,0);H(h,1,.15+.07*wave(f),1.16,.33,[.8,-1,-.2])}],
  // Yes, yes: the head nods and goes from side to side.
  agree:[12,1.9,(h,f)=>{at(h,f,.04);h.head(.07+.09*max(0,wave(f,2)),.03*wave(f),.13*wave(f,2,.15));hang(h,0);hang(h,1)}],
  ponder:[10,4,(h,f)=>{at(h,f,.05);h.head(.13,.10*wave(f),.05);H(h,0,-.10,.95,.20,[1,-.5,-.2]);H(h,1,.035,1.20,.145,[.5,-1,.1])}],
  plead:[10,1.8,(h,f)=>{at(h,f,.13,.005);h.head(.14+.05*wave(f),0);for(const s of [0,1])H(h,s,.022,1.08+.025*wave(f),.24,[1,-.5,-.1])}],
  hips:[10,4.4,(h,f)=>{at(h,f,-.01,.016);h.head(.02,.14*wave(f));for(const s of [0,1])H(h,s,.165,.86,.03,[1,.05,-.8])}],
  // The hand beside the mouth, bent towards the other.
  whisper:[10,2.4,(h,f)=>{at(h,f,.17);h.head(.06+.03*wave(f,2),.14,.06);hang(h,0);H(h,1,.085,1.24,.215,[1,-.8,-.1])}],
  count:[10,1.4,(h,f)=>{at(h,f,.06);h.head(.30,.03*wave(f));H(h,0,.05,1.0,.27,[1,-.8,-.2]);H(h,1,.02+.025*wave(f,2),1.04+.012*wave(f,2,.25),.285,[1,-.8,-.2])}],
  heart:[10,2.8,(h,f)=>{at(h,f,.06);h.head(.10+.04*wave(f),.05*wave(f),.08);hang(h,0);H(h,1,-.03,1.09+.008*wave(f,2),.155,[1,-.7,.05])}],
  // Sweat from the brow.
  brow:[10,1.5,(h,f)=>{at(h,f,.02);h.head(.02,.05*wave(f));hang(h,0);H(h,1,.055+.065*wave(f),1.40,.135,[1,-.35,.2])}],
  comfort:[10,2.2,(h,f)=>{at(h,f,.06);h.head(.07+.03*wave(f,2),0,.07);hang(h,0);H(h,1,.10,1.17+.02*max(0,wave(f,2)),.45,[.7,-1,-.3])}],
  // Bent down to a child, a hand on its head.
  soothe:[10,2.4,(h,f)=>{at(h,f,.34);h.head(.16+.03*wave(f,2),0,.05);H(h,0,.07,.80,.36,[.9,-1,-.2]);H(h,1,.05,1.0+.016*wave(f,2),.44,[.7,-1,-.3])}],
  worry:[10,3,(h,f)=>{at(h,f,.05);h.head(.14,.12*wave(f),-.10);hang(h,0);H(h,1,.095,1.31,.085,[1,-.5,.15])}],
 }
}
