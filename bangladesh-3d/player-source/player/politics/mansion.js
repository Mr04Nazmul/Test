// The house of the chairman, on a piece of land of its own north of the bazaar,
// at the lane (site 'manor' in parcels.json). All of it is one building of
// his own: below the office and what a man of his kind needs besides, above behind
// a balcony the bedrooms. Before it a court, a garden and a path to the gate, a
// drive with a roof for the car, and a wall round it all.
import * as T from 'three'
import {site,picture,letters,font} from './build.js'
import plots from '../../parcels.json' with {type:'json'}
export const HOME='manor'
const plot=plots.sites.find(b=>b.id===HOME),{sin,cos,PI}=Math
export const PLACE=[...plot.home,plot.a,2]
const F=.32,CREAM=0xf0e2c2,WHITE=0xf7f2e6,GREEN=0x1e5b43,GOLD=0xc79a3c,TEAK=0x6b3a1c,DARK=0x3a2216,STONE=0xcfc6b6,TILE=0xe9e1d2,MAROON=0x6d1626
// What is where, in metres from the middle of the house, +z to the road.
export const SPOTS={
 gate:[0,8.75],gateIn:[0,6.7],gateOut:[0,10.6],gatekeeper:[2.75,7.55,PI],guard1:[-2.6,9.6,0],guard2:[2.6,9.6,0],
 garage:[-9.75,-3.4],carGate:[-9.75,8.75],pickup:[-.6,11.7],
 garden:[[4.0,6.2,PI/2],[6.6,6.2,-PI/2],[5.3,4.9,0]],court:[-3,-9.6],meeting:[2.4,-10.3],dais:[2.4,-8.75,PI],
 porch:[-3.2,-13.7,0],waitDoor:[-5.6,-14.6],waiting:[-5.6,-16.4],officeDoor:[-4.7,-18.5],office:[-4.0,-19.9],visitor:[-4.9,-19.75,PI],pa:[-2.85,-21.1,-.9],desk:[-4.9,-21.35,0],
 livingDoor:[-.3,-14.6],living:[-.3,-16.3],diningDoor:[.4,-18.5],dining:[.4,-20.3],kitchenDoor:[5.1,-14.6],kitchen:[5.1,-16.2],servantDoor:[5.1,-18.5],servant:[5.0,-20.2],
 driverDoor:[-9.5,-14.6],driver:[-9.5,-16.2],bath:[-9.6,-20.4],stair:[3.35,-13.9,PI],
}
export const SEATS={ // [x, height of the hips, z, facing]
 desk:[-4.9,F+.55,-21.55,0],visitor1:[-5.45,F+.52,-19.35,PI],visitor2:[-4.35,F+.52,-19.35,PI],
 wait1:[-7.25,F+.50,-15.6,PI/2],wait2:[-7.25,F+.50,-16.4,PI/2],wait3:[-7.25,F+.50,-17.2,PI/2],
 sofa1:[-2.55,F+.52,-16.0,PI/2],sofa2:[-2.55,F+.52,-16.9,PI/2],sofa3:[2.0,F+.52,-16.4,-PI/2],
 dine1:[-.45,F+.55,-19.72,PI],dine2:[1.25,F+.55,-19.72,PI],dine3:[-.45,F+.55,-21.28,0],dine4:[1.25,F+.55,-21.28,0],
 driver:[-10.35,F+.5,-16.3,PI/2],gatekeeper:[3.55,.52,7.45,PI],garden1:[3.75,.52,6.2,PI/2],garden2:[6.85,.52,6.2,-PI/2],garden3:[5.3,.52,4.65,0],
}
export function chairs(){const l=[];for(let r=0;r<3;r++)for(let i=0;i<5;i++)l.push([.2+i*1.1,.50,-10.5-r*.92,0]);return l}

export function mansion(scene){
 font();const solids=scene.userData.extensionSolids??=[],b=site(PLACE,solids),{box,wall,tube}=b
 // ---- the wall round it all, and the two gates ----------------------------------------
 const H=2.15,wh={h:H,w:.17,color:CREAM}
 const run=(x0,z0,x1,z1)=>{wall('wall',x0,z0,x1,z1,wh);const l=Math.hypot(x1-x0,z1-z0),yaw=Math.atan2(-(z1-z0),x1-x0);box('wall',(x0+x1)/2,H,(z0+z1)/2,l+.1,.09,.29,GREEN,{yaw,solid:false});box('wall',(x0+x1)/2,0,(z0+z1)/2,l,.34,.21,0x8d6b52,{yaw,solid:false});const n=Math.max(1,Math.round(l/3.1));for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;box('wall',x,0,z,.27,H+.12,.27,WHITE,{yaw,solid:false});box('wall',x,H+.12,z,.35,.07,.35,GREEN,{yaw,solid:false})}}
 run(-11.62,-22.75,-11.62,8.75);run(8.12,-22.75,8.12,8.75);run(-11.62,-22.75,8.12,-22.75);run(-8.0,8.75,-2.25,8.75);run(2.25,8.75,8.12,8.75)
 // The drive lies between the old fence and the new wall; a short piece keeps it apart from the garden.
 for(const s of [-1,1]){const x=s*2.12;box('wall',x,0,8.75,.52,3.25,.52,WHITE);box('wall',x,.1,8.75,.6,.5,.6,MAROON,{solid:false});box('wall',x,2.45,8.75,.62,.1,.62,GOLD,{solid:false});box('wall',x,3.25,8.75,.66,.12,.66,GREEN,{solid:false});tube('glow',x,3.37,8.75,.13,.22,0xffffff,{r2:.11,n:14})}
 box('wall',0,3.32,8.75,4.9,.95,.30,WHITE,{solid:false});box('wall',0,4.27,8.75,5.2,.10,.50,GREEN,{solid:false});box('wall',0,3.24,8.75,5.0,.08,.42,GOLD,{solid:false})
 for(const x of [-11.62,-8.0])box('wall',x,0,8.75,.36,2.7,.36,WHITE)
 box('wall',-9.81,2.7,8.75,3.98,.16,.42,GREEN,{solid:false})
 // ---- the drive and the roof for the car ------------------------------------------------
 box('tile',-9.8,.0,-1.5,3.3,.035,20.2,0xb9b2a6,{solid:false});for(const z of [-6.2,-3.2,-.2])for(const x of [-11.35,-8.2])tube('metal',x,0,z,.05,2.45,0x55636b,{solid:true})
 box('metal',-9.78,2.45,-3.2,3.6,.07,6.9,0x2e7a63,{solid:false,roll:.045});for(const z of [-6.2,-3.2,-.2])box('metal',-9.78,2.36,z,3.4,.08,.07,0x55636b,{solid:false})
 // Out to the lane.
 box('tile',-9.8,0,9.75,3.3,.03,2.1,0xb9b2a6,{solid:false});box('tile',0,0,9.75,3.4,.03,2.1,0xc9a58a,{solid:false})
 // ---- path, garden, seats ----------------------------------------------------------------------
 box('tile',0,0,.1,2.2,.045,16.9,0xc9a58a,{solid:false})
 for(const s of [-1,1])box('wall',s*1.2,0,-1.6,.55,.17,8.6,0x9c5a42,{type:'concrete'}),box('plain',s*1.2,.10,-1.6,.43,.09,8.48,0x4b3423,{solid:false})
 for(const [x,z,w,d] of [[4.9,8.15,4.6,.55],[-5.1,8.15,4.6,.55],[7.65,5.6,.55,4.4]]){box('wall',x,0,z,w,.17,d,0x9c5a42,{type:'concrete'});box('plain',x,.10,z,w-.12,.09,d-.12,0x4b3423,{solid:false})}
 box('wood',5.3,.36,6.2,1.0,.045,.62,TEAK,{round:.02,solid:false});for(const [x,z] of [[4.9,5.98],[5.7,5.98],[4.9,6.42],[5.7,6.42]])box('wood',x,0,z,.05,.36,.05,TEAK,{solid:false});b.solid(5.3,0,6.2,1,.4,.62)
 const cane=(x,z,yaw,c=0xb98b52,seatY=.40)=>{const k=(dx,dz)=>[x+dx*cos(yaw)+dz*sin(yaw),z-dx*sin(yaw)+dz*cos(yaw)],p=(dx,y,dz,w,h,d,col,o={})=>{const [u,v]=k(dx,dz);box(o.kind||'wood',u,y,v,w,h,d,col,{yaw,round:.03,solid:false,...o})}
  p(0,seatY-.06,0,.56,.07,.54,c);p(0,seatY,.01,.48,.07,.46,0xd8cdb2,{kind:'cloth'});p(0,seatY+.02,-.27,.56,.50,.06,c,{tilt:-.16});for(const s of [-1,1]){p(s*.27,seatY+.17,0,.06,.05,.52,c);p(s*.25,0,.22,.05,seatY+.19,.05,c);p(s*.25,0,-.22,.05,seatY,.05,c)}const [u,v]=k(0,0);solids.push({pos:b.world(u,v,.22),size:new T.Vector3(.5,.44,.46),q:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw+PLACE[2]),type:'wood'})}
 cane(3.75,6.2,PI/2);cane(6.85,6.2,-PI/2);cane(5.3,4.65,0);cane(3.55,7.45,PI,0x6f4a2a)
 // ---- the wing: floor, walls, roof ------------------------------------------------------------------
 const X0=-11.3,X1=7.5,Z0=-22.4,Z1=-14.6,PORCH=-13.0
 box('tile',(X0+X1)/2,0,(Z0+PORCH)/2,X1-X0,F,PORCH-Z0,TILE);box('tile',(X0+X1)/2,0,PORCH+.17,X1-X0-1,.16,.34,STONE)
 const w={y:F,h:2.95,color:CREAM},inn={...w,w:.12,color:0xeae6da},door=(c,k=.95)=>[c-k/2,c+k/2,0,2.1],win=(c,k=1.2)=>[c-k/2,c+k/2,.95,2.1]
 // Front, seen from the court, then the back, the ends and what parts the rooms.
 wall('wall',X0,Z1,X1,Z1,{...w,open:[door(1.8),door(5.7),win(7.2,.8),door(11.0,1.3),win(9.4,1.1),win(12.8,1.1),door(16.4),win(17.9,.9)]})
 wall('wall',X0,Z0,X1,Z0,{...w,open:[[1.4,2.0,1.6,2.1],win(4.9,1.0),win(8.1,1.0),win(11.3,1.4),win(16.3)]})
 wall('wall',X0,Z0,X0,Z1,{...w,open:[win(6)]});wall('wall',X1,Z0,X1,Z1,{...w,open:[win(2),win(5.8)]})
 const Zm=-18.5
 wall('wall',X0,Zm,X1,Zm,{...inn,open:[door(1.8,.85),door(6.6),door(11.7,1.2),door(16.4)]})
 wall('wall',-7.8,Z0,-7.8,Z1,inn);wall('wall',-3.2,Zm,-3.2,Z1,inn);wall('wall',-1.7,Z0,-1.7,Zm,inn);wall('wall',2.7,Z0,2.7,Z1,{...inn,open:[[1.2,2.1,0,2.1]]})
 box('wall',(X0+X1)/2,F+2.95,(Z0+PORCH)/2-.1,X1-X0+.7,.16,PORCH-Z0+.7,WHITE);box('wall',(X0+X1)/2,F+3.11,PORCH+.22,X1-X0+.7,.42,.12,CREAM,{solid:false});box('wall',(X0+X1)/2,F+3.11,Z0-.42,X1-X0+.7,.42,.12,CREAM,{solid:false});for(const x of [X0-.32,X1+.32])box('wall',x,F+3.11,(Z0+PORCH)/2,.12,.42,PORCH-Z0+.7,CREAM,{solid:false})
 box('wall',(X0+X1)/2,F+3.53,PORCH+.22,X1-X0+.8,.07,.2,GREEN,{solid:false})
 for(let i=0;i<7;i++){const x=X0+.25+i*(X1-X0-.5)/6;tube('wall',x,F,PORCH-.2,.13,2.95,WHITE,{n:16,solid:true});box('wall',x,F,PORCH-.2,.36,.14,.36,STONE,{solid:false});box('wall',x,F+2.8,PORCH-.2,.36,.15,.36,STONE,{solid:false})}
 // ---- upstairs, set back behind a balcony -------------------------------------------------------------
 const U=F+3.11,ux0=-9.3,ux1=5.5,uz1=-16.6,uz0=Z0+.1,um=(ux0+ux1)/2,uw=ux1-ux0
 box('tile',um,U,(uz1+PORCH)/2+.1,X1-X0,.05,PORCH-uz1,TILE,{solid:false})
 const up={y:U,h:2.85,color:CREAM},ups=[[1.9,1.3],[4.3,0],[7.4,1.6],[10.5,0],[12.9,1.3]]
 wall('wall',ux0,uz1,ux1,uz1,{...up,open:ups.map(([c,k])=>k?[c-k/2,c+k/2,.85,2.1]:[c-.5,c+.5,0,2.15])})
 wall('wall',ux0,uz0,ux1,uz0,{...up,open:[3,7.4,11.8].map(c=>[c-.6,c+.6,.95,2.1])});wall('wall',ux0,uz0,ux0,uz1,{...up,open:[[2.1,3.3,.95,2.1]]});wall('wall',ux1,uz0,ux1,uz1,{...up,open:[[2.1,3.3,.95,2.1]]})
 const pier=(x,z)=>{tube('wall',x,U,z,.12,2.85,WHITE,{n:16});box('wall',x,U,z,.34,.14,.34,STONE,{solid:false});box('wall',x,U+2.7,z,.34,.15,.34,STONE,{solid:false})}
 for(let i=0;i<6;i++)pier(ux0+.15+i*(uw-.3)/5,uz1+2.05)
 const rz=(uz0+uz1+2.3)/2,rd=uz1+2.3-uz0+.5
 box('wall',um,U+2.85,rz,uw+.8,.16,rd,WHITE,{solid:false});box('wall',um,U+3.01,uz1+2.45,uw+.8,.5,.12,CREAM,{solid:false});box('wall',um,U+3.01,uz0-.2,uw+.8,.5,.12,CREAM,{solid:false});for(const x of [ux0-.34,ux1+.34])box('wall',x,U+3.01,rz,.12,.5,rd,CREAM,{solid:false})
 box('wall',um,U+3.51,uz1+2.45,uw+.95,.08,.24,GREEN,{solid:false});box('wall',um,U+3.51,uz0-.2,uw+.95,.08,.24,GREEN,{solid:false});for(const x of [ux0-.34,ux1+.34])box('wall',x,U+3.51,rz,.24,.08,rd,GREEN,{solid:false});box('wall',um,U+2.74,uz1+2.45,uw+.8,.1,.16,GOLD,{solid:false})
 // The rail of the balcony stands on the edge of the roof below.
 {const z=PORCH+.22,n=68,y=U+.49;box('wall',(X0+X1)/2,y+.52,z,X1-X0+.7,.08,.18,WHITE,{solid:false});for(let i=0;i<=n;i++){const x=X0-.25+i*(X1-X0+.5)/n;i%17===0?box('wall',x,y,z,.24,.66,.24,WHITE,{solid:false}):tube('wall',x,y,z,.045,.52,STONE,{n:8})}}
 // Windows and doors of the upper floor: green shutters thrown open, white frames, dark rooms behind.
 const light_=(x,z,k,side,y0,h)=>{const y=U+y0,o={solid:false},B=(kind,t,q,off,w_,h_,d_,c)=>side?box(kind,x+off*side,q,z+t,d_,h_,w_,c,o):box(kind,x+t,q,z+off*(z>uz1-.5?1:-1),w_,h_,d_,c,o)
  B('glass',0,y,0,k,h,.012,0xbfd6d8);B('plain',0,y,-.10,k,h,.02,0x2a3136);for(const s of [-1,1]){B('wood',s*k/2,y,.07,.07,h,.08,WHITE);B('wood',s*(k/2+.30),y,.12,.52,h,.045,GREEN);for(let i=0;i<7;i++)B('wood',s*(k/2+.30),y+.09+i*(h-.2)/7,.15,.42,.05,.02,0x2f7a58)}
  for(const q of [y,y+h-.06])B('wood',0,q,.07,k,.06,.08,WHITE);B('wood',0,y,.05,.05,h,.05,WHITE);for(let i=1;i<6;i++)B('metal',-k/2+k*i/6,y,.03,.018,h,.018,0x2a2a2a);B('wall',0,y+h+.06,.10,k+.3,.09,.24,GOLD);B('wall',0,y-.1,.10,k+.2,.08,.22,STONE)}
 for(const [c,k] of ups)if(k)light_(ux0+c,uz1,k,0,.85,1.25);else{const x=ux0+c;box('wood',x,U,uz1,.98,2.13,.05,TEAK);for(const s of [-1,1])for(const [y,h] of [[.18,.62],[.98,.95]])box('wood',x+s*.23,U+y,uz1+.02,.34,h,.06,0x7d4826,{solid:false,round:.01});box('wall',x,U+2.2,uz1+.1,1.3,.1,.26,GOLD,{solid:false});tube('metal',x+.08,U+1.02,uz1+.07,.02,.06,GOLD,{n:10})}
 for(const c of [3,7.4,11.8])light_(ux0+c,uz0,1.2,0,.95,1.15);light_(ux0,uz0+2.7,1.2,-1,.95,1.15);light_(ux1,uz0+2.7,1.2,1,.95,1.15)
 // The way up is behind this door; it is only for the family.
 box('wood',3.35,F,Z1+.10,.98,2.1,.06,TEAK,{solid:false});for(const [y,h] of [[.18,.62],[.98,.9]])box('wood',3.35,F+y,Z1+.13,.70,h,.05,0x7d4826,{round:.01,solid:false});for(const s of [-1,1])box('wood',3.35+s*.53,F,Z1+.11,.08,2.16,.10,GREEN,{solid:false});box('wood',3.35,F+2.1,Z1+.11,1.14,.08,.10,GREEN,{solid:false});tube('metal',3.72,F+1.0,Z1+.17,.022,.06,GOLD,{n:12})
 // Windows: frame, bars and glass.
 const pane=(x,z,width,along)=>{const y=F+.95,h=1.15;for(const t of [-1,1])along?box('wood',x,y,z+t*width/2,.10,h,.06,TEAK,{solid:false}):box('wood',x+t*width/2,y,z,.06,h,.10,TEAK,{solid:false});for(const q of [y,y+h-.06])along?box('wood',x,q,z,.10,.06,width,TEAK,{solid:false}):box('wood',x,q,z,width,.06,.10,TEAK,{solid:false});for(let i=1;i<5;i++){const u=-width/2+width*i/5;tube('metal',x+(along?0:u),y,z+(along?u:0),.009,h,0x2a2a2a,{n:6})}along?box('glass',x,y,z,.012,h,width,0xbfd6d8,{solid:false}):box('glass',x,y,z,width,h,.012,0xbfd6d8,{solid:false});b.solid(x,y,z,along?.1:width,h,along?width:.1)}
 for(const [c,k] of [[7.2,.8],[9.4,1.1],[12.8,1.1],[17.9,.9]])pane(X0+c,Z1,k);for(const [c,k] of [[4.9,1],[8.1,1],[11.3,1.4],[16.3,1.2]])pane(X0+c,Z0,k);pane(X0,Z0+6,1.2,true);pane(X1,Z0+2,1.2,true);pane(X1,Z0+5.8,1.2,true)
 // ---- what stands in the rooms -----------------------------------------------------------------------
 const Q=(x,z,yaw)=>(dx,dz)=>[x+dx*cos(yaw)+dz*sin(yaw),z-dx*sin(yaw)+dz*cos(yaw)]
 const sofa=(x,z,yaw,l,c)=>{const k=Q(x,z,yaw),p=(dx,y,dz,w,h,d,col,o={})=>{const [u,v]=k(dx,dz);box('cloth',u,F+y,v,w,h,d,col,{yaw,round:.07,solid:false,...o})};p(0,.10,0,l,.30,.78,c);p(0,.32,-.32,l,.55,.22,c,{tilt:-.1});for(const s of [-1,1])p(s*(l/2-.08),.12,.02,.19,.50,.78,c);const n=Math.round((l-.36)/.62);for(let i=0;i<n;i++)p((i-(n-1)/2)*(l-.36)/n,.38,.05,(l-.40)/n,.13,.58,c);p(-l/2+.33,.47,-.12,.36,.34,.13,GOLD,{tilt:-.3});p(0,0,0,l-.2,.11,.6,DARK,{kind:'wood'});solids.push({pos:b.world(...k(0,-.05),F+.24),size:new T.Vector3(l,.48,.72),q:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw+PLACE[2]),type:'wood'})}
 const table=(x,z,w_,d,h=.74,c=TEAK,solid=true)=>{box('wood',x,F+h-.045,z,w_,.045,d,c,{round:.015,solid:false});for(const i of [-1,1])for(const j of [-1,1])box('wood',x+i*(w_/2-.06),F,z+j*(d/2-.06),.06,h-.045,.06,c,{solid:false});if(solid)b.solid(x,F,z,w_,h,d,'wood')}
 const chair=(x,z,yaw,c=TEAK,pad=MAROON,y=F)=>{const k=Q(x,z,yaw),p=(kind,dx,q,dz,w,h,d,col,o={})=>{const [u,v]=k(dx,dz);box(kind,u,y+q,v,w,h,d,col,{yaw,solid:false,...o})};p('wood',0,.40,0,.44,.045,.42,c,{round:.015});p('cloth',0,.44,0,.40,.045,.38,pad,{round:.02});for(const i of [-1,1]){p('wood',i*.19,0,.18,.045,.42,.045,c);p('wood',i*.19,0,-.19,.045,.95,.045,c)}for(const q of [.60,.74,.87])p('wood',0,q,-.19,.36,.055,.025,c)}
 // The office: a great desk, his chair, a flag stand, files, the picture on the wall.
 box('wood',-4.9,F,-20.75,1.9,.70,.10,DARK,{solid:false});for(const x of [-5.72,-4.08])box('wood',x,F,-20.95,.26,.70,.52,DARK,{solid:false});box('wood',-4.9,F+.70,-20.92,2.05,.055,.82,TEAK,{round:.02,solid:false});b.solid(-4.9,F,-20.92,2.05,.75,.70,'wood');box('cloth',-4.9,F+.757,-20.9,1.0,.006,.5,GREEN,{solid:false})
 box('cloth',-4.9,F+.40,-21.60,.62,.12,.56,0x241712,{round:.05,solid:false});box('cloth',-4.9,F+.46,-21.90,.64,.88,.14,0x241712,{round:.06,solid:false,tilt:-.10});for(const s of [-1,1])box('cloth',-4.9+s*.33,F+.62,-21.6,.09,.07,.46,0x241712,{round:.03,solid:false});tube('metal',-4.9,F+.06,-21.6,.035,.36,0x999999);for(let i=0;i<5;i++)box('metal',-4.9+.15*sin(i*1.257),F+.04,-21.6+.15*cos(i*1.257),.05,.035,.32,0x888888,{yaw:i*1.257,solid:false})
 chair(-5.45,-19.35,PI);chair(-4.35,-19.35,PI);box('wood',-7.45,F,-20.6,.42,1.95,1.5,TEAK);for(let i=0;i<4;i++)for(let j=0;j<9;j++)box('cloth',-7.22,F+.12+i*.46,-21.2+j*.15,.05,.33,.10,[0x7d1f27,0x1f4a6b,0x2d6a43,0xb58a3b][(i*3+j)%4],{solid:false})
 for(let i=0;i<3;i++)box('plain',-5.55,F+.76+i*.035,-20.95,.24,.035,.32,[0xd9c37c,0xa94f3a,0xe6ddc8][i],{yaw:.1*i,solid:false});box('metal',-4.28,F+.757,-20.95,.20,.03,.12,GOLD,{solid:false});tube('metal',-4.28,F+.78,-20.95,.006,.16,GOLD,{n:6,tilt:.3});box('shine',-4.9,F+.76,-20.62,.55,.09,.03,DARK,{tilt:-.35,solid:false})
 box('wood',-2.05,F,-21.7,.5,.78,.9,TEAK);box('metal',-2.1,F+.78,-21.7,.42,.42,.36,0x39444b,{solid:false,round:.02})
 // Waiting room.
 for(const z of [-15.6,-16.4,-17.2])chair(-7.25,z,PI/2);table(-4.0,-17.7,1.1,.5,.62);box('plain',-4.1,F+.625,-17.7,.42,.012,.3,0xf2f2ee,{yaw:.2,solid:false});chair(-3.65,-15.5,-PI/2)
 // The living room: the good sofas, a carpet, a television, a glass table.
 box('cloth',-.35,F,-16.6,3.0,.018,2.2,0x7a1f2b,{solid:false});box('cloth',-.35,F+.002,-16.6,2.7,.018,1.9,0xb58a4a,{solid:false});box('cloth',-.35,F+.004,-16.6,2.3,.018,1.5,0x6b1a26,{solid:false})
 sofa(-2.72,-16.45,PI/2,2.1,0x6b2430);sofa(2.17,-16.45,-PI/2,1.0,0x6b2430);sofa(-.35,-17.95,0,1.9,0x6b2430);box('glass',-.35,F+.42,-16.5,1.1,.02,.6,0xbfe0dc,{solid:false});for(const s of [-1,1])box('metal',-.35+s*.42,F,-16.5,.05,.42,.45,GOLD,{solid:false});b.solid(-.35,F,-16.5,1.1,.43,.6)
 box('wood',1.85,F,-15.0,1.3,.5,.42,DARK);box('plain',1.85,F+.62,-14.86,1.12,.66,.05,0x0b0d10,{round:.01,solid:false});box('shine',1.85,F+.65,-14.892,1.06,.60,.01,0x14202a,{solid:false})
 // Dining and kitchen.
 table(.4,-20.5,2.3,1.0);box('cloth',.4,F+.741,-20.5,2.36,.008,1.06,0xf4eee0,{solid:false});for(const x of [-.45,1.25]){chair(x,-19.72,PI);chair(x,-21.28,0)}for(const [x,z] of [[-.45,-20.2],[1.25,-20.2],[-.45,-20.8],[1.25,-20.8]])tube('shine',x,F+.75,z,.12,.014,0xf7f7f2,{r2:.13,n:20});tube('metal',.4,F+.75,-20.5,.15,.09,0xcfd4d6,{r2:.17,n:18})
 box('wall',6.9,F,-17.0,.62,.82,2.7,0xb8b0a2);box('shine',6.88,F+.82,-17.0,.70,.05,2.8,0x2d3134,{solid:false});box('metal',6.9,F+.87,-16.6,.42,.08,.62,0x9aa3a7,{solid:false});for(const z of [-16.75,-16.45])tube('metal',6.9,F+.95,z,.11,.13,0xb9bec0,{n:16});box('metal',6.86,F+.86,-17.8,.42,.02,.5,0xc8ced1,{solid:false});box('shine',3.2,F,-15.4,.62,1.62,.62,0xdfe5e8,{round:.03});box('wood',3.0,F+1.4,-17.2,.34,.65,1.6,TEAK,{solid:false})
 // Beds of those who serve, and the driver's.
 const bed=(x,z,l,wd,c)=>{box('wood',x,F,z,wd,.34,l,TEAK);box('cloth',x,F+.34,z,wd-.04,.13,l-.05,0xf0ebdf,{round:.04,solid:false});box('cloth',x,F+.42,z+.2,wd-.02,.07,l-.7,c,{round:.03,solid:false});box('cloth',x,F+.46,z-l/2+.28,wd-.3,.11,.34,0xffffff,{round:.05,solid:false});box('wood',x,F,z-l/2,wd+.04,.85,.06,TEAK,{solid:false})}
 bed(3.4,-21.1,1.95,.92,0x356b7a);bed(6.8,-21.1,1.95,.92,0x8a4a5e);box('metal',5.1,F,-22.05,.8,1.55,.4,0x5f7a72);bed(-8.55,-17.35,1.95,.9,0x4a6b3a);box('wood',-10.4,F,-16.3,.45,.42,1.5,TEAK);table(-10.3,-17.9,.7,.5,.6)
 // Bathroom.
 box('tile',-9.5,F,-20.4,3.3,.012,3.7,0x9fc4c8,{solid:false});box('shine',-8.4,F+.58,-21.9,.52,.17,.42,0xfafafa,{round:.06,solid:false});tube('shine',-8.4,F,-21.95,.08,.6,0xf4f4f4);box('metal',-8.4,F+1.2,-22.28,.5,.7,.02,0xb7c7cc,{solid:false});box('shine',-10.5,F,-21.7,.42,.40,.60,0xfafafa,{round:.09});box('shine',-10.5,F+.40,-22.1,.42,.42,.2,0xfafafa,{round:.04});tube('plain',-10.85,F,-19.2,.19,.36,0x2b62a8,{r2:.22,n:18})
 // Curtains, pictures, fans.
 for(const [x,wd,c] of [[-1.9,1.1,MAROON],[1.5,1.1,MAROON],[-4.1,.8,0x2f5d50]])for(const s of [-1,1])for(let i=0;i<3;i++)box('cloth',x+s*(wd/2+.02-i*.07),F+.55,Z1-.13-(i%2)*.03,.08,1.75,.05,c,{solid:false,round:.02})
 const fans=[];for(const [x,z] of [[-.3,-16.5],[-4.8,-20.4],[-5.5,-16.5],[.4,-20.5]]){tube('metal',x,F+2.62,z,.012,.33,0x7a7a7a);fans.push([x,F+2.58,z])}
 // ---- where the politics are made: a roof over a floor in the court -----------------------------------------
 const mx=2.4,mz=-10.55;box('tile',mx,0,mz,7.4,.06,4.4,0xc8b79c,{solid:false});for(const x of [-1.2,2.4,6.0])for(const z of [-8.45,-12.65])tube('metal',x,0,z,.05,2.72,0x4c5a60,{solid:true});box('metal',mx,2.72,mz,7.8,.05,4.9,0xb5422f,{solid:false,tilt:.05});for(const x of [-1.2,2.4,6.0])box('metal',x,2.66,mz,.06,.07,4.6,0x4c5a60,{solid:false})
 for(const [x,,z,yaw] of chairs()){const k=Q(x,z,yaw),p=(dx,y,dz,w,h,d,o={})=>{const [u,v]=k(dx,dz);box('plain',u,y,v,w,h,d,0xb8232f,{yaw,solid:false,round:.02,...o})};p(0,.40,0,.44,.03,.42);p(0,.44,-.21,.44,.42,.03,{tilt:-.14});for(const i of [-1,1]){p(i*.19,0,.18,.035,.42,.035);p(i*.19,0,-.19,.035,.42,.035);p(i*.215,.60,-.02,.035,.03,.40)}}
 table(2.4,-8.75+.0,1.5,.5,.42,DARK,false)
 const g=b.done('Chairman\u2019s house');scene.add(g)
 // ---- nameplate, notice, portrait ----------------------------------------------------------------------------
 const flat=(w,h,tex,x,y,z,yaw=0,more={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex,roughness:.6,...more}));m.position.set(x,y,z);m.rotation.y=yaw;m.userData.preserve=true;m.receiveShadow=true;g.add(m);return m}
 const redo=[],sign=(w,h,k,f)=>{const t=picture(Math.round(w*k),Math.round(h*k),f);redo.push(()=>{const c=t.image;f(c.getContext('2d'),c.width,c.height);t.needsUpdate=true});return t}
 const out={g,solids,site:b,out:null,winner:null,fans}
 const plate=sign(4.7,.86,220,(g,w,h)=>{const n=g.createLinearGradient(0,0,0,h);n.addColorStop(0,'#14523c');n.addColorStop(1,'#0b3426');g.fillStyle=n;g.fillRect(0,0,w,h);g.strokeStyle='#d8b256';g.lineWidth=h*.035;g.strokeRect(h*.05,h*.05,w-h*.1,h*.9);letters(g,'মোতালেব হোসেন',w/2,h*.30,h*.36,'#f6dc92',w*.9);letters(g,out.former?'সাবেক চেয়ারম্যান':'চেয়ারম্যান',w/2,h*.60,h*.22,'#ffffff',w*.8);letters(g,'রূপনগর ইউনিয়ন পরিষদ',w/2,h*.82,h*.20,'#f3ead0',w*.9)})
 flat(4.7,.86,plate,0,3.79,8.91)
 flat(1.35,.5,sign(1.35,.5,240,(g,w,h)=>{g.fillStyle='#7a1523';g.fillRect(0,0,w,h);letters(g,'চেয়ারম্যানের কার্যালয়',w/2,h*.36,h*.32,'#ffe9b0',w*.92);letters(g,'অনুমতি নিয়ে প্রবেশ করুন',w/2,h*.74,h*.2,'#fff',w*.9)}),-4.1,F+2.42,Z1+.10)
 out.portrait=(picture)=>{const m=flat(.72,.92,picture,-4.9,F+1.95,Z0+.10);return m};out.redraw=()=>redo.forEach(f=>f());font().then(out.redraw)
 // ---- fans that turn, gates and doors that swing ------------------------------------------------------------------
 const blade=site([0,0,0,0],[]);for(let i=0;i<3;i++)blade.box('plain',.36*cos(i*2.094),0,-.36*sin(i*2.094),.52,.012,.13,0xefe9da,{yaw:i*2.094,solid:false});blade.tube('plain',0,-.05,0,.09,.09,0xe8dfc9,{n:16})
 out.spin=fans.map(([x,y,z])=>{const f=blade.done('Fan',{shadow:false});f.position.set(x,y,z);g.add(f);return f})
 const leaf=(w,h,make)=>{const p=site([0,0,0,0],[]);make(p,w,h);return p.done('Leaf')}
 const iron=(p,w,h)=>{const c=0x1f4536;for(const y of [.04,h*.42,h-.08])p.box('metal',w/2,y,0,w,.06,.05,c,{solid:false});for(const x of [.03,w-.03])p.box('metal',x,.02,0,.06,h,.06,c,{solid:false});const n=Math.round(w/.135);for(let i=1;i<n;i++)p.tube('metal',w*i/n,.05,0,.012,h-.02+.09*sin(PI*i/n),c,{n:7});p.box('metal',w/2,.08,0,w-.08,h*.40,.02,0x2b6b50,{solid:false});p.tube('metal',w*.5,h*.60,0,.17,.03,0xd2a544,{n:24,tilt:PI/2})}
 const timber=(p,w,h)=>{p.box('wood',w/2,.01,0,w,h,.04,TEAK,{solid:false});for(const [y,q] of [[.18,.62],[.98,.86]])p.box('wood',w/2,y,0,w-.24,q,.055,0x7d4826,{round:.01,solid:false});for(const s of [-1,1])p.tube('metal',w-.09,1.0,s*.045,.022,.05,GOLD,{n:12,tilt:PI/2})}
 out.doors=[]
 const hang=(id,x,z,y,yaw,w,h,make,open,o={})=>{const m=leaf(w,h,make);m.position.set(x,y,z);m.rotation.y=yaw;g.add(m);const d={id,m,shut:yaw,open:yaw+open,k:0,goal:0,w,h,x:x+cos(yaw)*w/2,z:z-sin(yaw)*w/2,px:x,pz:z,y,...o};out.doors.push(d);return d}
 for(const [id,x,z] of [['driver',-9.5,Z1],['wait',-5.6,Z1],['kitchen',5.1,Z1],['bath',-9.5,Zm],['office',-4.7,Zm],['servant',5.1,Zm]])hang(id,x-(id==='bath'?.42:.47),z,F,0,id==='bath'?.84:.94,2.08,timber,1.5)
 hang('living',-.95,Z1,F,0,.65,2.08,timber,1.45);hang('living',.35,Z1,F,PI,.65,2.08,timber,-1.45)
 hang('gate',-1.84,8.75,.03,0,1.83,2.35,iron,1.5,{gate:'front'});hang('gate',1.84,8.75,.03,PI,1.83,2.35,iron,-1.5,{gate:'front'})
 hang('carGate',-11.42,8.75,.03,0,1.61,2.05,iron,1.55,{gate:'car'});hang('carGate',-8.2,8.75,.03,PI,1.61,2.05,iron,-1.55,{gate:'car'})
 // Plants: roses and marigolds in the beds, a few pots.
 const leafy=site([0,0,0,0],[]);const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})(),bloom=[0xd6293f,0xf0a51e,0xf3d64a,0xe86aa0]
 const plant=(x,z,y,k=1)=>{for(let i=0;i<11;i++){const a=rnd()*6.28,t=.35+rnd()*.7,q=new T.PlaneGeometry(.085*k,.25*k);q.translate(0,.125*k,0);q.rotateX(t);q.rotateY(a);q.translate(x+.05*sin(a),y+.05+rnd()*.12*k,z+.05*cos(a));leafy.geometry('leaf',q,[0x35702c,0x478a35,0x2b5d2a][i%3])}for(let i=0;i<4;i++){const q=new T.IcosahedronGeometry(.036*k,1);q.scale(1,.7,1);q.translate(x+(rnd()-.5)*.24*k,y+(.26+rnd()*.16)*k,z+(rnd()-.5)*.24*k);leafy.geometry('leaf',q,bloom[Math.floor(rnd()*4)])}}
 for(let i=0;i<13;i++){plant(2.8+i*.35,8.15+(rnd()-.5)*.2,.18);plant(-7.2+i*.35,8.15+(rnd()-.5)*.2,.18);plant(7.65+(rnd()-.5)*.2,3.6+i*.33,.18)}
 for(let i=0;i<24;i++)for(const s of [-1,1])plant(s*1.2+(rnd()-.5)*.14,-5.7+i*.355,.18,.9)
 const green=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide});for(const l of Object.values(leafy.parts)){let mesh=null;const n=l.reduce((a,q)=>a+q.attributes.position.count,0),pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let o=0;for(const q of l){pos.set(q.attributes.position.array,o);nor.set(q.attributes.normal.array,o);col.set(q.attributes.color.array,o);o+=q.attributes.position.array.length}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));geo.setAttribute('color',new T.BufferAttribute(col,3));mesh=new T.Mesh(geo,green);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.preserve=true;g.add(mesh)}
 // Where nothing may grow: floors, drive, court.
 out.bare=[];for(let x=-11;x<8;x+=1.1)for(let z=-22;z<-8;z+=1.1){const p=b.world(x,z);out.bare.push([p.x,p.z,1.0])}for(let z=-8;z<9;z+=1.1)for(const x of [-10.8,-9.8,-8.8]){const p=b.world(x,z);out.bare.push([p.x,p.z,.9])}for(let z=-8;z<11;z+=1)for(const x of [-.9,.9]){const p=b.world(x,z);out.bare.push([p.x,p.z,.8])}for(let x=3.4;x<7.4;x+=1)for(const z of [4.8,5.8,6.8]){const p=b.world(x,z);out.bare.push([p.x,p.z,.9])}
 out.at=(name)=>{const [x,z,yaw]=Array.isArray(name)?name:SPOTS[name],p=b.world(x,z,z<-13?F:.02);return {x:p.x,y:p.y,z:p.z,yaw:(yaw??0)+PLACE[2]}}
 out.seat=n=>{const [x,y,z,yaw]=Array.isArray(n)?n:SEATS[n],p=b.world(x,z,y);return {x:p.x,y:p.y,z:p.z,yaw:yaw+PLACE[2],floor:2+(z<-13?F:.02)}}
 out.lights=[[-.3,-16.5],[-4.9,-20.4],[-5.5,-16.5],[.4,-20.5],[5.1,-16.5],[2.4,-10.6],[-3.2,-13.7],[0,8.2]].map(([x,z])=>b.world(x,z,z===-10.6?2.5:z>0?3.5:F+2.7))
 return out
}
// The moving parts, once there is a world to stand in their way.
export function doorway(M,ph,s){
 const {world,R}=ph,q=new T.Quaternion(),Y=new T.Vector3(0,1,0),d_=[]
 for(const d of M.doors){const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-60,0)),c=world.createCollider(R.ColliderDesc.cuboid(d.w/2,d.h/2,.03),body);body.userData={fixture:true};d_.push({d,body,c})}
 const near=[]
 const put=({d,body})=>{const a=d.shut+(d.open-d.shut)*d.k,x=d.px+cos(a)*d.w/2,z=d.pz-sin(a)*d.w/2,p=M.site.world(x,z,d.y+d.h/2);d.m.rotation.y=a;body.setTranslation(p,true);body.setRotation(q.setFromAxisAngle(Y,a+PLACE[2]),true)}
 for(const e of d_)put(e)
 M.want={front:false,car:false};M.allow=()=>true
 let lamp=0
 return (dt,people,dark)=>{
  const [x,z]=M.site.local(s.p.x,s.p.z),far=Math.hypot(x,z+6)>46
  for(const f of M.spin)f.rotation.y+=dt*7
  if(lamp!==dark){lamp=dark;M.g.traverse(o=>{if(o.name.endsWith('/glow'))o.material.emissiveIntensity=dark?2.6:0})}
  near.length=0;for(const m of people)if(!m.gone&&m.range<60){const [a,b]=M.site.local(m.x,m.z);if(Math.abs(a+2)<11&&b<12&&b>-24)near.push([a,b,m])}
  for(const e of d_){const {d}=e
   let open=d.gate==='car'?M.want.car:false
   if(d.gate!=='car')for(const [a,b,m] of near)if(Math.hypot(a-d.x,b-d.z)<(d.gate?2.3:1.25)&&(!d.gate||m.roles.has('house')||m.guest||m.allowed))open=true
   if(d.gate==='front'&&M.want.front)open=true
   if(!far&&Math.hypot(x-d.x,z-d.z)<(d.gate?2.6:1.35)&&d.gate!=='car'&&(d.gate?z<8.7||M.allow():true))open=true
   // Not on anybody's toes.
   d.goal=open?1:0;if(d.k!==d.goal){const was=d.k;d.k=T.MathUtils.clamp(d.k+Math.sign(d.goal-d.k)*dt*(d.gate?.9:2.2),0,1);e.c.setEnabled(false);put(e);if(was===0||was===1)M.sound?.(d,d.goal)}
   else if(!e.c.isEnabled()){const a=d.shut+(d.open-d.shut)*d.k;const mx=d.px+cos(a)*d.w/2,mz=d.pz-sin(a)*d.w/2;if(Math.hypot(x-mx,z-mz)>d.w/2+.35)e.c.setEnabled(true)}
  }
 }
}
