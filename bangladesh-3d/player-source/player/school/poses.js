// Every pose and movement of the students, teachers and pullers, once for each
// kind of body: captured walking, and running, the rest set by hand.
// Kept twice: as joint rotations for those standing near, and as a picture of
// bone matrices, from which the graphics card poses whole crowds by itself.
import * as T from 'three'
import {crossed} from '../village/poses.js'
import {createRig} from '../body/captures.js'
import {signs} from './signs.js'
const V=T.Vector3,Q=T.Quaternion,{sin,cos,PI,max,min,hypot,sqrt}=Math
const SIDES=[['Left',1],['Right',-1]],X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1)
const turn=(axis,a)=>new Q().setFromAxisAngle(axis,a),v=(x,y,z)=>new V(x,y,z)
const tdir={Arm:[.99,-.14,0],ForeArm:[.99,-.14,0],UpLeg:[-.02,-1,0],Leg:[-.02,-1,0]}
const FLOW=['Hips','Spine','Spine1','Spine2','Neck','Head'],ABOVE={Spine:'Hips',Spine1:'Spine',Spine2:'Spine1',Neck:'Spine2',Head:'Neck',Shoulder:'Spine2',Arm:'Shoulder',ForeArm:'Arm',Hand:'ForeArm',UpLeg:'Hips',Leg:'UpLeg',Foot:'Leg',ToeBase:'Foot'}
export function library(source,pack,{adult=false,girl=false,cycle,extra,pick,measure,blows}){
 const model=new T.Group();model.add(source);let mesh;source.traverse(o=>{if(o.isSkinnedMesh)mesh??=o})
 const skeleton=mesh.skeleton,rig=createRig(model,pack),at={},{names,joints,bones}=rig
 for(const n of names)at[n]=bones[n].getWorldPosition(new V())
 const u=measure||(adult?1.9/1.5:girl?1.46/1.5:1),ankle=at.LeftFoot.y,seat=.45*u,parent=bones.Hips.parent,inverse=parent.matrixWorld.clone().invert()
 const up=n=>{const m=n.match(/^(Left|Right)(.*)$/);return m?(['Shoulder','UpLeg'].includes(m[2])?ABOVE[m[2]]:m[1]+ABOVE[m[2]]):ABOVE[n]}
 // The way a bone points and the way its back looks, both settled.
 const lie=(rest,k,d,b)=>{const m=(x,y)=>{const X=x.clone().normalize(),Z=X.clone().cross(y).normalize();return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Z.clone().cross(X),Z))};return m(d,b).multiply(m(v(rest[0]*k,rest[1],rest[2]),v(0,1,0)).invert())}
 const len=(a,b)=>at[a].distanceTo(at[b])
 // Fingers a little bent, never stretched out like a doll's.
 const fingers=[]
 skeleton.bones.forEach((b,i)=>{const m=b.name.match(/(Left|Right)Hand(Index|Middle|Ring|Pinky)([123])$/);if(!m)return
  const spin=new Q().setFromRotationMatrix(new T.Matrix4().extractRotation(skeleton.boneInverses[i].clone().invert())),axis=v(0,0,1).applyQuaternion(spin.invert()).normalize()
  b.quaternion.multiply(turn(axis,(m[1]==='Left'?-1:1)*[.22,.34,.26][m[3]-1]));fingers.push([b.name,b.quaternion.clone()])})
 // The wide kameez keeps hanging arms a little further out.
 const wide=girl?SIDES.map(([n,s])=>[names.indexOf(n+'Arm'),turn(v(0,0,1).transformDirection(skeleton.boneInverses[skeleton.bones.indexOf(bones[n+'Shoulder'])]),s*.21)]):[]
 // A pose by hand, in directions seen from the figure: x to its left, y up, z ahead.
 function pose(fill){
  const G={Hips:new Q()},hips=at.Hips.clone(),done={}
  const get=n=>{if(G[n])return G[n];const p=up(n);return G[n]=/Foot$/.test(n)?new Q():get(p).clone()}
  const place=n=>{if(n==='Hips')return hips.clone();const p=up(n);return place(p).add(at[n].clone().sub(at[p]).applyQuaternion(get(p)))}
  const point=(n,part,s,d)=>{const t=v(...tdir[part]);t.x*=s;G[n]=new Q().setFromUnitVectors(t.normalize(),d.clone().normalize())}
  const reach=(root,goal,a,b,pole)=>{const d=goal.clone().sub(root),l=max(Math.abs(a-b)+.001,min(d.length(),(a+b)*.9985)),n=d.clone().normalize(),w=(a*a-b*b+l*l)/2/l,h=sqrt(max(0,a*a-w*w)),p=pole.clone().addScaledVector(n,-pole.dot(n)).normalize(),k=n.clone().multiplyScalar(w).addScaledVector(p,h);return [k.clone(),n.clone().multiplyScalar(l).sub(k)]}
  const h={u,seat,hips:(x,y,z)=>hips.set(x,y,z),lift:y=>{hips.y+=y},
   body(bend=0,twist=0,lean=0){const q=k=>turn(Y,twist*k).multiply(turn(X,bend*k)).multiply(turn(Z,lean*k));G.Spine=q(.4);G.Spine1=q(.7);G.Spine2=q(1)},
   pelvis(bend=0,twist=0,roll=0){G.Hips=turn(Y,twist).multiply(turn(X,bend)).multiply(turn(Z,roll))},
   head(nod=0,twist=0,tilt=0){const q=k=>turn(Y,twist*k).multiply(turn(X,nod*k)).multiply(turn(Z,tilt*k));G.Neck=q(.5);G.Head=q(1)},
   arm(s,a,b,hand){const n=SIDES[s];point(n[0]+'Arm','Arm',n[1],v(a[0]*n[1],a[1],a[2]));point(n[0]+'ForeArm','ForeArm',n[1],v(b[0]*n[1],b[1],b[2]));if(hand)G[n[0]+'Hand']=turn(X,hand[0]).multiply(turn(Y,(hand[1]||0)*n[1])).multiply(turn(Z,(hand[2]||0)*n[1])).multiply(G[n[0]+'ForeArm'])},
   hold(s,p,pole=[.6,-1,-.5]){const [n,k]=SIDES[s],r=place(n+'Arm'),[a,b]=reach(r,v(...p),len(n+'Arm',n+'ForeArm'),len(n+'ForeArm',n+'Hand'),v(pole[0]*k,pole[1],pole[2]));point(n+'Arm','Arm',k,a);point(n+'ForeArm','ForeArm',k,b)},
   // A hand put down flat somewhere: where the wrist is, where the fingers
   // point and where the back of the hand looks; the forearm turns with it.
   lay(s,p,pole,fingers,back,twist=.55){const [n,k]=SIDES[s],F=v(fingers[0]*k,fingers[1],fingers[2]),B=v(back[0]*k,back[1],back[2]).normalize();h.hold(s,p,pole);const own=v(0,1,0).applyQuaternion(G[n+'ForeArm']),d=v(tdir.ForeArm[0]*k,tdir.ForeArm[1],0).applyQuaternion(G[n+'ForeArm']);G[n+'ForeArm']=lie(tdir.ForeArm,k,d,own.lerp(B,twist));G[n+'Hand']=lie(tdir.ForeArm,k,F,B)},
   leg(s,a,b,foot=0){const [n,k]=SIDES[s];point(n+'UpLeg','UpLeg',k,v(a[0]*k,a[1],a[2]));point(n+'Leg','Leg',k,v(b[0]*k,b[1],b[2]));G[n+'Foot']=turn(X,foot)},
   step(s,p,pole=[.1,.2,1],foot=0,out=0){const [n,k]=SIDES[s],[a,b]=reach(place(n+'UpLeg'),v(...p),len(n+'UpLeg',n+'Leg'),len(n+'Leg',n+'Foot'),v(pole[0]*k,pole[1],pole[2]));point(n+'UpLeg','UpLeg',k,a);point(n+'Leg','Leg',k,b);G[n+'Foot']=turn(Y,out*k).multiply(turn(X,foot))},
   place,set:(n,q)=>{G[n]=q},bend:(...a)=>['Spine','Spine1','Spine2','Neck','Head'].forEach((n,i)=>{G[n]=turn(X,a[i])}),thigh:len('LeftUpLeg','LeftLeg'),shin:len('LeftLeg','LeftFoot'),sole:at.LeftFoot.y}
  fill(h);const out=[];rig.arrange((j,q)=>q.copy(get(names[j])),out);return [out,hips]
 }
 const stand=h=>{for(const s of [0,1]){const a=at[SIDES[s][0]+'Foot'];h.step(s,[(.085*u)*SIDES[s][1],a.y,a.z],[.12,.1,1],0,.16)}}
 const hang=(h,s,sway=0)=>h.arm(s,[.13+(girl?.12:0),-1,-.06+sway],[.03+(girl?.1:0),-1,.2+sway])
 const hipY=at.Hips.y*.985,wave=(f,k=1,p=0)=>sin((f*k+p)*2*PI)
 const seated=h=>{h.hips(0,seat+.085*u,0);for(const s of [0,1])h.leg(s,[.13,-.16,1],[.02,-1,-.06])}
 const made={}
 const hand={
  idle:[12,4.6,(h,f)=>{h.hips(.012*wave(f),hipY,0);h.pelvis(0,0,.02*wave(f));h.body(.02+.012*wave(f,1,.2));h.head(.03,.12*wave(f,1,.4));stand(h);hang(h,0);hang(h,1)}],
  chat:[14,4.2,(h,f)=>{h.hips(.02*wave(f),hipY,0);h.pelvis(0,0,.03*wave(f));h.body(.03,.05*wave(f));h.head(.05+.07*max(0,wave(f,3)),.22*wave(f,1,.3),.05*wave(f,1,.1));stand(h);hang(h,0);h.arm(1,[.2,-1,.02],[-.7,-.3,.75])}],
  talk:[18,3.4,(h,f)=>{const a=.5+.5*wave(f,2),b=.5+.5*wave(f,3,.3);h.hips(.016*wave(f),hipY,0);h.body(.05,.09*wave(f));h.head(-.02+.05*wave(f,3),.16*wave(f,1,.2));stand(h);h.arm(0,[.25,-1,.18+.15*a],[-.15+.3*b,.15+.55*a,1]);h.arm(1,[.22,-1,.1+.12*b],[-.35+.35*a,-.1+.5*b,.9])}],
  watch:[10,4,(h,f)=>{h.hips(.02*wave(f),hipY,0);h.pelvis(0,0,.03*wave(f));h.body(.03);h.head(.05,.3*wave(f));stand(h);h.arm(0,[.18,-1,.22],[-.95,.1,.42]);h.arm(1,[.18,-1,.2],[-.95,.2,.5])}],
  cheer:[12,.95,(h,f)=>{const j=max(0,wave(f));h.hips(0,hipY+.1*j,0);h.body(-.06);h.head(-.12);if(j>.05)for(const s of [0,1])h.leg(s,[.06,-1,.12*j],[.02,-1,-.3*j],.5*j);else stand(h);for(const s of [0,1])h.arm(s,[.5,1,.1],[.15+.2*wave(f,1,s*.2),1,.1])}],
  kick:[12,.55,(h,f)=>{const k=f<.35?-.62*sin(f/.35*PI/2):-.62+1.45*sin(min(1,(f-.35)/.4)*PI/2);h.hips(0,hipY-.02*u,0);h.pelvis(-.05-.1*k);h.body(.12-.12*k,-.3*k);h.head(.25);h.step(0,[.06*u,at.LeftFoot.y,0],[.1,.1,1],0,.2);h.leg(1,[.05,-1,k],[0,-1,k-max(0,-k*1.6)-.05],k>0?-.2:.5);h.arm(0,[.75,-.75,.5*k],[.6,-.5,.6]);h.arm(1,[.6,-.8,-.5*k],[.3,-.8,.4])}],
  bow:[10,3.2,(h,f)=>{h.hips(0,hipY,0);h.body(.14+.01*wave(f));h.head(.52+.02*wave(f),.05*wave(f));stand(h);for(const s of [0,1])h.hold(s,[(s?-1:1)*.035*u,.62*u,.17*u],[1,-.4,-.4])}],
  lean:[8,5,(h,f)=>{h.hips(.02*wave(f),hipY-.02*u,-.05*u);h.body(.3+.01*wave(f));h.head(.05,.3*wave(f));stand(h);for(const s of [0,1])h.hold(s,[(s?-1:1)*.1*u,1.02*u,.36*u],[1,-.7,-.2])}],
  sit:[10,5,(h,f)=>{seated(h);h.body(.06+.01*wave(f));h.head(-.04,.14*wave(f));for(const s of [0,1])h.hold(s,[(s?-1:1)*(.07+.05*s)*u,.80*u,.36*u],[1,-.9,-.1])}],
  write:[14,2.2,(h,f)=>{seated(h);h.body(.3+.01*wave(f));h.head(.5,.04*wave(f));h.hold(0,[.15*u,.80*u,.34*u],[1,-.9,-.1]);h.hold(1,[-.05*u+.045*u*(2*f-1),.815*u,.38*u+.008*u*wave(f,5)],[1,-.9,-.1])}],
  'chat-sit':[14,3.4,(h,f)=>{const a=.5+.5*wave(f,2);seated(h);h.body(.03,.35);h.head(.02+.05*wave(f,3),.75);h.hold(0,[.12*u,.80*u,.34*u],[1,-.9,-.1]);h.arm(1,[.25,-1,.25],[-.3,.1+.5*a,.9])}],
  seat:[8,5,(h,f)=>{h.hips(0,seat+.085*u,0);for(const s of [0,1])h.leg(s,[.1,-.22,1],[.02,-1,.12],-.05);h.body(-.06);h.head(.02,.4*wave(f));for(const s of [0,1])h.hold(s,[(s?-1:1)*.13*u,(seat/u+.17)*u,.24*u],[1,-.5,-.4])}],
  ground:[12,4.4,(h,f)=>{const a=max(0,wave(f,2));crossed(h,u);h.body(.16,.06*wave(f));h.head(-.02+.06*wave(f,3),.25*wave(f,1,.2));h.hold(0,[.17*u,.27*u,.2*u],[1,-.4,-.3]);h.hold(1,[-.17*u,(.27+.22*a)*u,(.2+.1*a)*u],[1,-.5,-.3])}],
  // At the bars of an auto; calling one from the edge of the road; giving the fare.
  drive:[8,3,(h,f)=>{h.hips(0,seat+.085*u,0);for(const s of [0,1])h.leg(s,[.1,-.30,1],[.02,-1,.16],-.05);h.body(.05);h.head(-.02,.22*wave(f));for(const s of [0,1])h.hold(s,[(s?-1:1)*.29*u,(seat/u+.40)*u,.46*u],[1,-.6,-.4])}],
  hail:[12,1.1,(h,f)=>{h.hips(.012*wave(f),hipY,0);h.body(.02,-.1);h.head(-.06,.1);stand(h);hang(h,0);h.arm(1,[.30,.95,.42],[-.05+.28*wave(f),1,.30])}],
  pay:[10,2.4,(h,f)=>{h.hips(.01*wave(f),hipY,0);h.body(.07);h.head(.16+.03*wave(f));stand(h);h.hold(0,[.10*u,.98*u,.20*u],[1,-.7,-.3]);h.hold(1,[-.06*u,(1.12+.012*wave(f))*u,.50*u],[1,-.7,-.2])}],
  lie:[2,6,h=>{for(const s of [0,1]){h.leg(s,[.04,-1,0],[0,-1,0],.25);h.arm(s,[.3,-1,0],[.05,-1,.12])}}],
 }
 // Towards somebody: a salaam, showing something, laughing at him, being afraid
 // of him, pushing him away, and what two who quarrel do.
 Object.assign(hand,{
  salam:[10,1.8,(h,f)=>{h.hips(0,hipY,0);h.body(.10);h.head(.16+.03*wave(f));stand(h);hang(h,0);h.hold(1,[-.10*u,1.40*u,.13*u],[1,-.5,-.1])}],
  show:[12,2.6,(h,f)=>{h.hips(.012*wave(f),hipY,0);h.body(.05);h.head(.08+.05*wave(f,2),.06*wave(f));stand(h);for(const s of [0,1])h.hold(s,[(s?-1:1)*.09*u,(1.08+.025*wave(f,2))*u,.36*u],[1,-.8,-.3])}],
  laugh:[14,.9,(h,f)=>{const j=.5+.5*wave(f);h.hips(0,hipY-.02*u*j,-.02*u);h.body(.20+.10*j);h.head(-.12+.10*j,.06*wave(f));stand(h);h.hold(0,[.03*u,.92*u,.16*u],[1,-.5,-.2]);h.arm(1,[.28,-.55,.8],[.02,.12+.10*j,1])}],
  cower:[10,.9,(h,f)=>{const j=.008*wave(f,2);h.hips(j*u,hipY-.07*u,-.05*u);h.body(.22,.10);h.head(.30,.12);stand(h);for(const s of [0,1])h.hold(s,[(s?-1:1)*(.10+j)*u,(1.27+(s?.05:0))*u,.24*u],[1,-.9,.1])}],
  reel:[8,.8,(h,f)=>{h.hips(0,hipY-.05*u,-.08*u);h.body(-.16+.03*wave(f),.12);h.head(-.10);stand(h);h.arm(0,[.62,-.75,.35],[.35,-.2,.9]);h.arm(1,[.72,-.7,.2],[.3,-.1,.9])}],
  // Hit in the face: the head flies back, then both hands go to it.
  'f-face':[14,.62,(h,f)=>{const a=smooth(f/.16),b=smooth((f-.30)/.45),k=a*(1-.75*b);h.hips(0,hipY-(.03+.03*b)*u,(-.05*a+.02*b)*u);h.pelvis(-.05*k);h.body(-.20*k+.20*b,.34*k);h.head(-.55*k+.42*b,.55*k+.10*b,.12*k);for(const s of [0,1])h.step(s,[(s?-1:1)*.11*u,at.LeftFoot.y,(s?-.16*a:.06)*u],[.2,.2,1],0,.2);
   h.hold(0,[(.30-.24*b)*u,(1.00+.24*b)*u,(.12+.02*b)*u],[1,-.9,.1]);h.hold(1,[(-.32+.26*b)*u,(.98+.21*b)*u,(.10+.05*b)*u],[1,-.9,.1])},1],
  // Hit in the belly: he folds up over it, both arms before it.
  'f-belly':[14,.66,(h,f)=>{const a=smooth(f/.22),b=smooth((f-.55)/.45);h.hips(0,hipY-(.09*a)*u,-.17*u*a);h.pelvis(.30*a);h.body(.62*a-.10*b,.08*a);h.head(-.10*a+.25*b);for(const s of [0,1])h.step(s,[(s?-1:1)*.12*u,at.LeftFoot.y,(s?-.12:.05)*u*a],[.25,.3,1],0,.25);for(const s of [0,1])h.hold(s,[(s?-1:1)*(.24-.19*a)*u,(.86-.02*a)*u,(.12+.12*a)*u],[1,-.5,-.5])},1],
  // Still holding what hurts.
  'f-sore':[12,1.6,(h,f)=>{const w=wave(f);h.hips(.01*w,hipY-.05*u,-.08*u);h.pelvis(.14);h.body(.30+.03*w);h.head(-.05+.04*w,.1*w);stand(h);h.hold(0,[.03*u,.86*u,.18*u],[1,-.5,-.3]);h.hold(1,[-.04*u,1.36*u,.16*u],[1,-.8,.1])}],
  // The palms held out: let it be!
  'f-stop':[14,1.1,(h,f)=>{const w=wave(f);h.hips(0,hipY-.02*u,-.02*u);h.body(.06);h.head(.02,.10*w);stand(h);for(const s of [0,1])h.lay(s,[(s?-1:1)*(.17+.02*w)*u,(1.16+.03*wave(f,1,s*.4))*u,.40*u],[1,-1,-.2],[0,1,.12],[0,.1,-1])}],
  guard:[10,1.1,(h,f)=>{h.hips(.02*wave(f)*u,hipY-.045*u,0);h.pelvis(0,-.25);h.body(.12,.1);h.head(.08,.15);stand(h);h.hold(0,[.10*u,(1.22+.01*wave(f))*u,.33*u],[1,-1,-.1]);h.hold(1,[-.09*u,(1.18+.01*wave(f,1,.3))*u,.22*u],[1,-1,-.2])}],
  jab:[14,.7,(h,f)=>{const k=max(0,sin(min(1,max(0,(f-.14)/.5))*PI));h.hips(0,hipY-.045*u,.05*u*k);h.pelvis(0,-.25+.45*k);h.body(.12+.06*k,.1+.35*k);h.head(.06,-.1*k);stand(h);h.hold(0,[.11*u,1.2*u,(.30-.08*k)*u],[1,-1,-.1]);h.hold(1,[(-.09+.07*k)*u,(1.18+.13*k)*u,(.22+.36*k)*u],[1,-.7,-.2])}],
  push:[14,.7,(h,f)=>{const k=max(0,sin(min(1,max(0,(f-.12)/.55))*PI));h.hips(0,hipY-.05*u,.07*u*k);h.body(.08+.16*k);h.head(.02);stand(h);for(const s of [0,1])h.hold(s,[(s?-1:1)*.12*u,(1.14+.05*k)*u,(.20+.38*k)*u],[1,-.9,-.3])}],
 })
 // Something to eat in the left hand, and the right one goes to the mouth.
 hand.eat=[16,3.6,(h,f)=>{const a=max(0,wave(f,1,.1))**.7;h.hips(.015*wave(f),hipY,0);h.pelvis(0,0,.02*wave(f));h.body(.06);h.head(.10+.06*a,.14*wave(f,1,.4));stand(h);h.hold(0,[.10*u,1.0*u,.27*u],[1,-.8,-.4]);h.hold(1,[(-.10+.07*a)*u,(1.03+.30*a)*u,(.25-.07*a)*u],[1,-.7,-.3])}]
 if(adult)Object.assign(hand,{
  // The sellers at the gate: shaking the tin, dishing up, turning the press, holding the pole.
  mix:[12,.7,(h,f)=>{h.hips(.01*wave(f),hipY,0);h.body(.12+.02*wave(f,2));h.head(.24,.1*wave(f));stand(h);for(const s of [0,1])h.hold(s,[(s?-1:1)*.075*u+.05*u*wave(f),(1.0+(s?.07:-.02)+.03*wave(f,2))*u,.30*u],[1,-.7,-.3])}],
  serve:[18,4.2,(h,f)=>{const a=.5+.5*wave(f,2);h.hips(.015*wave(f),hipY,0);h.body(.2+.03*wave(f,2));h.head(.24-.2*max(0,wave(f,1,.6)),.2*wave(f));stand(h);h.hold(0,[.12*u,.97*u,.33*u],[1,-.7,-.3]);h.hold(1,[(-.20+.24*a)*u,(.93+.07*sin(a*PI))*u,(.40-.06*a)*u],[1,-.7,-.3])}],
  crank:[16,1.9,(h,f)=>{const c=.17*u;h.hips(.03*wave(f),hipY-.02*u,0);h.body(.14+.07*wave(f),.12*wave(f,1,.25));h.head(.12);stand(h);h.hold(1,[-.24*u,1.0*u+c*sin(2*PI*f),.34*u+c*.6*Math.cos(2*PI*f)],[1,-.6,-.4]);h.hold(0,[.2*u,.95*u,.34*u],[1,-.7,-.3])}],
  pole:[12,5,(h,f)=>{h.hips(.015*wave(f),hipY,0);h.pelvis(0,0,.03*wave(f));h.body(.02);h.head(0,.35*wave(f,1,.2));stand(h);hang(h,0);h.hold(1,[-.26*u,1.12*u,.22*u],[1,-.8,-.4])}],
  teach:[20,4.4,(h,f)=>{const a=.5+.5*wave(f),b=.5+.5*wave(f,3);h.hips(.02*wave(f),hipY,0);h.body(.03,-.25*a);h.head(.04,.3*wave(f,1,.3));stand(h);h.arm(1,[.45+.4*a,-1+.85*a,.25-.35*a],[.25+.4*a,.2+.35*a,.7-.6*a]);h.arm(0,[.2,-1,.12],[-.3+.2*b,.05+.25*b,1])}],
  scold:[14,1.5,(h,f)=>{const a=.5+.5*wave(f);h.hips(0,hipY,0);h.body(.1);h.head(.16,.05*wave(f));stand(h);h.arm(1,[.22,-.75,.6],[-.05,.75+.35*a,1-.4*a]);h.arm(0,[.75,-1,-.2],[-1,-.35,.35])}],
 })
 if(cycle||adult||girl)Object.assign(hand,signs({u,hipY,stand,hang,wave}))
 if(extra)Object.assign(hand,extra({u,seat,hipY,stand,hang,seated,wave,turn,X,Y,Z}))
  // The games of games.js. Those in LED are moved along by hand, from their first frame to the last.
 const down=(h,y=.25,z=-.12,b=.42)=>{h.hips(0,y*u,z*u);h.pelvis(.18);h.body(b);for(const s of [0,1])h.step(s,[(s?-1:1)*.12*u,ankle,.05*u],[.6,.5,1],0,.35)}
 const knees=(h,s,w=0)=>h.hold(s,[(s?-1:1)*(.15+w)*u,.44*u,.27*u],[1,-.3,-.6])
 const smooth=v=>{v=min(1,max(0,v));return v*v*(3-2*v)}
 if(!adult)Object.assign(hand,{
  squat:[10,4,(h,f)=>{down(h);h.head(-.22+.05*wave(f),.22*wave(f,1,.2));for(const s of [0,1])knees(h,s,.01*wave(f))}],
  flick:[14,1,(h,f)=>{const a=smooth(f/.3),k=smooth((f-.52)/.1);down(h,.21,-.05,.42+.62*a);h.head(-.3-.35*a);knees(h,0);h.hold(1,[-.07*u,(.42-.32*a)*u,(.27+.16*a+.07*k)*u],[1,.2,-.6])}],
  gather:[12,1.3,(h,f)=>{down(h,.21,-.05,1);h.head(-.6);knees(h,0);h.hold(1,[(-.03+.10*wave(f))*u,.10*u,(.44+.06*wave(f,1,.25))*u],[1,.2,-.6])}],
  lookdown:[10,4.6,(h,f)=>{h.hips(.012*wave(f),hipY-.03*u,-.04*u);h.body(.26+.01*wave(f));h.head(.34,.08*wave(f));stand(h);for(const s of [0,1])h.hold(s,[(s?-1:1)*.13*u,.62*u,.17*u],[1,-.3,-.7])}],
  lookup:[12,5,(h,f)=>{h.hips(.012*wave(f),hipY,0);h.body(-.09);h.head(-.42+.03*wave(f),.10*wave(f,1,.3));stand(h);if(girl)hang(h,1);else h.hold(1,[-.05*u,1.40*u,.17*u],[1,.1,-.1]);hang(h,0)}],
  clap:[12,.75,(h,f)=>{const a=.5+.5*wave(f);h.hips(.01*wave(f),hipY-.01*u*a,0);h.body(.05);h.head(.02,.06*wave(f));stand(h);for(const s of [0,1])h.hold(s,[(s?-1:1)*(.02+.12*a)*u,1.05*u,.29*u],[1,-.7,-.3])}],
  // The string round the top.
  wind:[14,.8,(h,f)=>{h.hips(0,hipY,0);h.body(.14);h.head(.42);stand(h);h.hold(1,[-.06*u,.92*u,.25*u],[1,-.7,-.3]);h.hold(0,[(.04+.05*wave(f))*u,(.93+.06*wave(f,1,.25))*u,.27*u],[1,-.7,-.3])}],
  toss:[14,1,(h,f)=>{const a=smooth(f/.4),b=smooth((f-.42)/.18),c=smooth((f-.62)/.38);h.hips(0,hipY-.05*u*b,.03*u*b);h.pelvis(0,-.3*a+.45*b-.15*c);h.body(.08+.30*b-.08*c,-.2*a+.3*b);h.head(.2);stand(h);h.arm(0,[.45,-.8,.3],[.2,-.5,.8]);h.hold(1,[(-.14-.12*a+.12*b)*u,(.95+.35*a-.62*b+.1*c)*u,(.22-.14*a+.42*b-.1*c)*u],[1,-.3,-.5])}],
  pick:[14,1,(h,f)=>{const k=smooth(f/.4)*(1-smooth((f-.6)/.4));h.hips(0,(hipY/u-(hipY/u-.34)*k)*u,-.14*k*u);h.body(.06+.72*k);h.head(.2-.35*k);for(const s of [0,1])h.step(s,[(s?-1:1)*.1*u,ankle,.02*u],[.4,.3,1],0,.25);hang(h,0,.1*k);h.hold(1,[(-.13+.10*k)*u,(.72-.62*k)*u,(.12+.32*k)*u],[1,-.1,-.6])}],
  // Two who sit foot to foot, their hands one above the other: higher from round to round.
  stack:[10,1,(h,f)=>{h.hips(0,.11*u,-.04*u);h.pelvis(-.05);h.body(.26);h.head(-.12-.1*f);for(const s of [0,1])h.step(s,[(s?-1:1)*.24*u,.10*u,.40*u],[1,.6,.1],-.5,.5);for(const s of [0,1])h.hold(s,[(s?-1:1)*.035*u,(.20+.30*f+(s?.05:0))*u,.50*u],[1,-.4,-.3])}],
  jump:[16,1,(h,f)=>{const a=sin(f*PI);h.hips(0,hipY-.03*u,0);h.pelvis(.12);h.body(.18*a);h.head(-.05);for(const s of [0,1]){const lead=s?1:-.3,z=(.30*lead*(1-f*.8)+.02)*u;h.step(s,[(s?-1:1)*.09*u,ankle+(.30*a+.05)*u,z],[.25,.2,1],.35*a,.1);h.arm(s,[.9,-.35+.75*a,.2],[.6,.1+.8*a,.35])}}],
  rest:[12,1.7,(h,f)=>{const a=.5+.5*wave(f);h.hips(0,hipY-.03*u,-.03*u);h.body(.24+.05*a);h.head(-.08+.05*a,.1*wave(f));stand(h);h.hold(0,[.12*u,.60*u,.16*u],[1,-.2,-.7]);h.hold(1,[-.22*u,.80*u,.22*u],[1,-.6,-.5])}],
  // In the sheath, knees up, a hand on either edge.
  slide:[12,.6,(h,f)=>{h.hips(.008*wave(f)*u,(.115+.008*wave(f,2))*u,-.12*u);h.pelvis(-.18);h.body(.20+.02*wave(f,2),.04*wave(f));h.head(-.06,.12*wave(f));for(const s of [0,1]){h.step(s,[(s?-1:1)*.08*u,.10*u,.26*u],[.2,1,.3],0,.05);h.hold(s,[(s?-1:1)*.22*u,.17*u,-.02*u],[1,.2,-.8])}}],
  fly:[16,2.4,(h,f)=>{const a=.5+.5*wave(f),b=1-a;h.hips(.012*wave(f),hipY-.01*u,0);h.pelvis(-.04);h.body(-.10);h.head(-.42,.06*wave(f));h.step(0,[.10*u,ankle,.10*u],[.12,.1,1],0,.2);h.step(1,[-.10*u,ankle,-.10*u],[.12,.1,1],0,.3);h.hold(1,[-.06*u,(1.22+.20*a)*u,(.33-.10*b)*u],[1,-.7,-.2]);h.hold(0,[.05*u,(1.02+.14*b)*u,(.28-.07*a)*u],[1,-.8,-.2])}],
  reel_:[12,1.1,(h,f)=>{h.hips(.01*wave(f),hipY,0);h.body(-.05);h.head(-.34);stand(h);h.hold(0,[.12*u,.98*u,.27*u],[1,-.7,-.3]);h.hold(1,[(-.12+.02*wave(f))*u,(.98+.04*wave(f,1,.25))*u,.27*u],[1,-.7,-.3])}],
  // Off the bank with the arms up, then under, then up again and swimming.
  dive:[14,1,(h,f)=>{const a=smooth(f/.3),b=smooth((f-.55)/.45);h.hips(0,hipY,0);h.pelvis(.12*a);h.body(.10*a);h.head(-.12);for(const s of [0,1]){h.step(s,[(s?-1:1)*.10*u,ankle+(.34*a-.22*b)*u,(.10*a+(s?-.06:.06))*u],[.35,.2,1],.4*b,.1);h.arm(s,[.55,.5+.6*a,.1],[.25,1,.1+.1*wave(f,2,s*.5)])}}],
  sink:[10,1.1,(h,f)=>{h.hips(0,hipY,0);h.body(.06);h.head(-.25);for(const s of [0,1]){h.leg(s,[.12,-1,.35*wave(f,1,s*.5)],[.03,-1,-.25],.6);h.arm(s,[.9,.55+.2*wave(f),.15],[.5,.9,.2])}}],
  swim:[20,1.35,(h,f)=>{h.hips(0,hipY,-.10*u);h.pelvis(.30);h.body(.06);h.head(-.32,.08*wave(f));for(const s of [0,1]){h.leg(s,[.16,-1,.42*wave(f,2,s*.5)],[.03,-1,-.45+.35*wave(f,2,s*.5)],.7);const a=f*2*PI,o=.5-.5*Math.cos(a);h.hold(s,[(s?-1:1)*(.10+.30*o)*u,(1.10-.05*sin(a))*u,(.40-.22*o)*u],[1,-.4,-.4])}}],
  launch:[14,1,(h,f)=>{const k=smooth((f-.25)/.3)*(1-smooth((f-.72)/.28));down(h,.21,-.05,.45+.60*k);h.head(-.12-.4*k);knees(h,0);h.hold(1,[(-.12+.06*k)*u,(.44-.36*k)*u,(.27+.27*k)*u],[1,.1,-.6])}],
  fold:[12,1,(h,f)=>{down(h);h.head(.25);h.hold(0,[(.05+.02*wave(f))*u,.52*u,.30*u],[1,-.4,-.4]);h.hold(1,[(-.05-.03*wave(f,1,.3))*u,(.53+.02*wave(f,2))*u,.31*u],[1,-.4,-.4])}],
  // A stone up into the tree.
  hurl:[16,1,(h,f)=>{const a=smooth(f/.5),b=smooth((f-.6)/.14),c=smooth((f-.78)/.22);h.hips(0,hipY-.02*u*a,(-.05*a+.09*b)*u);h.pelvis(-.10*a+.12*b,-.45*a+.75*b-.3*c);h.body(-.14*a+.28*b-.10*c,-.25*a+.45*b);h.head(-.36+.2*b);h.step(0,[.10*u,ankle,.12*a*u],[.12,.1,1],0,.15);h.step(1,[-.10*u,ankle,-.12*a*u],[.12,.1,1],0,.3);h.arm(0,[.55,.1*a-.5,.8],[.2,.35*a-.3,.9]);h.hold(1,[(-.20-.06*a+.12*b)*u,(.85+.45*a+.12*b-.6*c)*u,(.10-.20*a+.55*b-.25*c)*u],[1,.1,-.4])}],
  bite:[16,2.8,(h,f)=>{const a=max(0,wave(f,1,.1))**.6;h.hips(.015*wave(f),hipY,0);h.pelvis(0,0,.02*wave(f));h.body(.05);h.head(.08,.10*wave(f,1,.4));stand(h);hang(h,0);h.hold(1,[-.035*u,(1.12+.17*a)*u,(.29-.08*a)*u],[1,-.7,-.2])}],
  catch:[14,1,(h,f)=>{const k=sin(f*PI)**.7;h.hips(0,hipY+.02*u*k,0);h.body(-.08*k);h.head(-.3*k);stand(h);for(const s of [0,1])h.hold(s,[(s?-1:1)*(.16-.10*k)*u,(.75+.62*k)*u,(.18+.14*k)*u],[1,-.4,-.3])}],
  jar:[12,4,(h,f)=>{h.hips(.012*wave(f),hipY,0);h.body(.05);h.head(.12+.04*wave(f));stand(h);h.hold(0,[.05*u,1.12*u,.29*u],[1,-.7,-.3]);h.hold(1,[-.05*u,1.22*u,.28*u],[1,-.7,-.3])}],
  cheersit:[10,.7,(h,f)=>{h.hips(0,(.115+.02*max(0,wave(f)))*u,0);h.body(-.02);h.head(-.15);for(const s of [0,1]){h.step(s,[(s?-.1:.1)*u,.075*u,(.24+.09*s)*u],[1,.55,.25],.25,.9);h.arm(s,[.45,1,.15],[.12+.15*wave(f,1,s*.3),1,.1])}}],
  // The school clothes off over the head, and the old ones on.
  change:[16,3,(h,f)=>{const k=.5-.5*Math.cos(f*2*PI);h.hips(.01*wave(f),hipY,0);h.body(.10+.06*wave(f,2));h.head(.24*(1-k)-.06*k);stand(h);for(const s of [0,1])h.hold(s,[(s?-1:1)*(.07+.10*sin(f*2*PI)**2)*u,(.80+.62*k)*u,(.20-.03*k)*u],[1,.1+.4*k,.1])}],
  // With chalk on the slate that lies before him.
  slate:[16,2.4,(h,f)=>{seated(h);h.body(.32+.01*wave(f));h.head(.50,.05*wave(f));h.hold(0,[.16*u,.81*u,.33*u],[1,-.9,-.1]);h.hold(1,[(-.02+.075*(2*f-1))*u,(.83+.006*wave(f,4))*u,(.37+.012*wave(f,3))*u],[1,-.9,-.1])}],
 })
 const LED=['kick','flick','toss','pick','stack','jump','dive','launch','hurl','catch']
 // Arms of their own over captured legs: the stick to the hoop, the stalk behind the back, both hands at another's shoulders.
 const armed={hoop:['run',h=>{stand(h);h.hips(0,hipY,0);h.body(.05);h.hold(1,[-.24*u,.80*u,.34*u],[1,-.5,-.5]);h.arm(0,[.35,-.9,-.1],[.1,-.35,.9])}],
  // Grown men: a load on the head, the bars of a tiller.
  load:['walk',h=>{stand(h);h.hips(0,hipY,0);h.body(.02);h.hold(1,[-.17*u,1.60*u,.05*u],[1,.2,-.3])}],
  // An umbrella before the shoulder, the arm bent.
  shade:['walk',h=>{stand(h);h.hips(0,hipY,0);h.body(.02);h.hold(1,[-.13*u,1.19*u,.23*u],[.45,-1,-.25])}],
  steer:['walk',h=>{stand(h);h.hips(0,hipY,0);h.body(.10);for(const s of [0,1])h.hold(s,[(s?-1:1)*.50,1.115,.46],[1,-.7,-.5])}],
  pull:['walk',h=>{stand(h);h.hips(0,hipY,0);h.body(.05);for(const s of [0,1])h.hold(s,[(s?-1:1)*.10*u,.58*u,-.22*u],[1,-.1,.2])}],
  shove:['walk',h=>{stand(h);h.hips(0,hipY,0);h.body(.05);for(const s of [0,1])h.hold(s,[(s?-1:1)*.12*u,.86*u,.42*u],[1,-.5,-.3])}]}
 // Astride: `cycle` is the size of the machine in this figure's own measure.
 const c=cycle;hand.ride=[16,1,(h,f)=>{const a=f*2*PI,bob=.008*wave(f,2);h.hips(.01*wave(f),.915*c+.075*u+bob,-.19*c);h.pelvis(.14);h.body(adult?.2:.26);h.head(-.02)
  for(const s of [0,1]){const w=a+(s?PI:0),y=.313*c+.164*c*cos(w),z=-.045*c+.164*c*sin(w);h.step(s,[(s?-1:1)*.125*c,y+.085*u,z-.085*u],[.12,.35,1],.16+.14*sin(w))
   h.hold(s,[(s?-1:1)*.245*c,1.135*c+.02*u,.29*c-.045*u],[.8,-1,-.3])}}]
 const data=[],place=[],frames=[],list=[]
 function keep(q,hip){q.forEach((r,j)=>{joints[j].quaternion.copy(r)});bones.Hips.position.copy(hip).applyMatrix4(inverse);for(const [j,o] of keep.wide?wide:[])joints[j].quaternion.premultiply(o)
  model.updateMatrixWorld(true);data.push(...joints.flatMap(b=>b.quaternion.toArray()));place.push(...bones.Hips.position.toArray())
  const m=new T.Matrix4(),base=mesh.bindMatrix;const row=[];skeleton.bones.forEach((b,i)=>{const e=m.multiplyMatrices(b.matrixWorld,skeleton.boneInverses[i]).multiply(base).elements;row.push(e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14])});frames.push(row)}
 const clip=(name,n,dur,loop,more)=>{made[name]={at:frames.length,n,dur,loop,...more}}
 // Only some of them, for one figure.
 if(pick)for(const k in hand)if(!pick.includes(k))delete hand[k]
 // Captured ones. The hips ride as high as this figure's own legs hold them.
 if(!pick)for(const [name,take,n,loop] of [['walk','Stride',24,true],['run','Run',18,true]]){
  const q=pack.clips[take],s=[],low={y:0};for(let i=0;i<q.n;i++)low.y+=rig.sample(take,i/q.fps,[]).hips.y/q.n
  const rest=loop?rig.stand(take,ankle):at.Hips.y*.985
  clip(name,n,q.duration,loop,loop?{stride:q.stride*rig.leg}:{});keep.wide=true
  for(let i=0;i<n;i++){const f=loop?i/n:.12+.7*i/(n-1);const o=rig.sample(take,f*q.duration,s,!loop&&adult);keep(o,v(loop?o.hips.x:0,rest+(loop?o.hips.y-low.y:min(0,o.hips.y-low.y)),0))}
 }
 keep.wide=false
 // Blows as they were recorded, the other fist before the chin, the feet on the
 // ground whatever the length of the legs.
 if(blows){
  const lead={jab:'Left',cross:'Right',body:'Right',left:'Left',upper:'Right',swing:'Right'},side=/^(Left|Right)(Shoulder|Arm|ForeArm|Hand)$/
  const [fists]=pose(h=>{h.hips(0,hipY,0);h.body(.10);h.head(.05);stand(h);h.hold(0,[.075*u,1.235*u,.235*u],[.7,-1,-.1]);h.hold(1,[-.075*u,1.215*u,.165*u],[.7,-1,-.1])}),sole=min(at.LeftFoot.y,at.RightFoot.y),toe=min(at.LeftToeBase?.y??sole,at.RightToeBase?.y??sole)
  const low=()=>min(...['Left','Right'].flatMap(k=>[bones[k+'Foot'].getWorldPosition(new V()).y-sole,bones[k+'ToeBase']?bones[k+'ToeBase'].getWorldPosition(new V()).y-toe:9]))
  const set=(o,h)=>{const ghost=()=>{o.forEach((r,j)=>joints[j].quaternion.copy(r));bones.Hips.position.copy(h).applyMatrix4(inverse);model.updateMatrixWorld(true);return low()};h.y-=ghost();keep(o,h)}
  const arms=(o,but)=>{names.forEach((n,j)=>{const m=n.match(side);if(m&&m[1]!==but)o[j].copy(fists[j])});return o}
  {const q=pack.clips.Guard,n=12;clip('f-guard',n*2,q.duration*2,true);for(let i=0;i<n*2;i++){const u=i<n?i/n:2-i/n;const o=rig.sample('Guard',u*q.duration,[]);set(arms(o),v(0,o.hips.y,0))}}
  {const q=pack.clips.Stride,n=24;clip('f-step',n,q.duration,true,{stride:q.stride*rig.leg});for(let i=0;i<n;i++){const o=rig.sample('Stride',i/n*q.duration,[]);set(arms(o),v(o.hips.x,o.hips.y,0))}}
  for(const [name,m] of Object.entries(blows)){const n=max(10,Math.round((m.to-m.from)*26));clip('f-'+name,n,m.to-m.from,false);for(let i=0;i<n;i++){const o=rig.sample(m.clip,m.from+(m.to-m.from)*i/(n-1),[]);set(arms(o,lead[name]),v(o.hips.x*.6,o.hips.y,o.hips.z*.6))}}
 }
 for(const [name,[from,fill]] of Object.entries(armed)){
  if(pick||/^(load|steer|shade)$/.test(name)===!adult)continue
  const [over]=pose(fill),c=made[from],take=from==='run'?'Run':'Stride',q=pack.clips[take],low={y:0};for(let i=0;i<q.n;i++)low.y+=rig.sample(take,i/q.fps,[]).hips.y/q.n
  clip(name,c.n,c.dur,true,{stride:c.stride})
  for(let i=0;i<c.n;i++){const o=rig.sample(take,i/c.n*q.duration,[]);names.forEach((n,j)=>{if((name==='load'||name==='shade'?/Right(Shoulder|Arm|ForeArm|Hand)$/:/Shoulder$|Arm$|Hand$/).test(n))o[j].copy(over[j])});keep(o,v(o.hips.x,rig.stand(take,ankle)+o.hips.y-low.y,0))}
 }
 for(const [name,[n,dur,fill,once]] of Object.entries(hand)){const loop=!once&&!LED.includes(name)&&name!=='net-throw';clip(name,n,dur,loop);for(let i=0;i<n;i++)keep(...pose(h=>fill(h,once?i/(n-1):i/n)))}
 made.wait=made.seat
 if(pick)return {clips:made,data:new Float32Array(data),place:new Float32Array(place),joints:names,u}
 const width=skeleton.bones.length*3,pixels=new Float32Array(width*frames.length*4);frames.forEach((r,i)=>pixels.set(r,i*width*4))
 const map=new T.DataTexture(pixels,width,frames.length,T.RGBAFormat,T.FloatType);map.needsUpdate=true
 const index={};skeleton.bones.forEach((b,i)=>{index[b.name.replace(/^mixamorig[:_]?/,'')]=i})
 // The head, for those who turn it on the graphics card: which bones it has, and the joint
 // it turns about, where the skin has it at rest.
 const H=index.Head,own=new Set([H]);skeleton.bones.forEach((b,i)=>{if(own.has(skeleton.bones.indexOf(b.parent)))own.add(i)});let last=H;while(own.has(last+1))last++
 const neck=new V().applyMatrix4(new T.Matrix4().multiplyMatrices(skeleton.boneInverses[H],mesh.bindMatrix).invert())
 return {clips:made,map,pixels,width,data:new Float32Array(data),place:new Float32Array(place),joints:names,index,turn:{at:new T.Vector4(neck.x,neck.y,neck.z,H),to:new T.Vector2(last,index.Neck??-1)},fingers,seat,u,rest:at,frames:frames.length}
}
// Which two frames, and how far between them. `phase` counts whole rounds.
export function frame(clip,phase,out){
 const x=clip.loop?((phase%1)+1)%1*clip.n:min(.999,max(0,phase))*(clip.n-1),i=Math.floor(x)
 out.a=clip.at+i%clip.n;out.b=clip.at+(clip.loop?(i+1)%clip.n:min(clip.n-1,i+1));out.w=x-i;out.look=out.nod=0;return out
}
// Writes a pose into the joints of a figure standing near.
const p=new Q(),q=new Q()
export function strike(lib,joints,hips,f,old,k){
 const n=joints.length,d=lib.data,W=n*4
 for(let j=0;j<n;j++){
  p.fromArray(d,f.a*W+j*4).slerp(q.fromArray(d,f.b*W+j*4),f.w)
  if(old&&k<1)joints[j].quaternion.fromArray(d,old.a*W+j*4).slerp(q.fromArray(d,old.b*W+j*4),old.w).slerp(p,k);else joints[j].quaternion.copy(p)
 }
 const at=(g,i)=>lib.place[g.a*3+i]*(1-g.w)+lib.place[g.b*3+i]*g.w
 hips.position.set(at(f,0),at(f,1),at(f,2));if(old&&k<1){hips.position.x+=(at(old,0)-hips.position.x)*(1-k);hips.position.y+=(at(old,1)-hips.position.y)*(1-k);hips.position.z+=(at(old,2)-hips.position.z)*(1-k)}
}
