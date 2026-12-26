// The stalls before the school gate: jhalmuri, fuchka, ice cream, achar, a hut
// with copybooks, sugar cane juice, peanuts, candy floss and a tea stall.
// Who stands there and what it costs: player/school/sellers.js.
import * as T from 'three'
import {SELLERS} from './player/school/sellers.js'
import {at} from './player/school/plan.js'
import {plank,sheet,lime,iron,glass,jar,cap,bottle,food,packets,rev,round} from './market.js'
const {PI,sin,cos}=Math
const pic=new T.TextureLoader().load('./market/shops.jpg');pic.colorSpace=T.SRGBColorSpace;pic.anisotropy=4
const painted=new T.MeshStandardMaterial({map:pic,roughness:.72,side:T.DoubleSide})
const boards=Array.from({length:8},(_,i)=>{const g=new T.PlaneGeometry(1,.25),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(u.getX(k)*.985+.0075+i%2)/2,(u.getY(k)*.96+.02+3-(i>>1))/4);return g})
const cloth=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.95}),paint=new T.MeshStandardMaterial({roughness:.6,metalness:.12}),stuff=new T.MeshStandardMaterial({roughness:.9})
// Puffed rice, peanuts, chillies: a heap whose surface is made of many pieces.
const heapMap=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#8d8478';x.fillRect(0,0,128,128);let n=5;const r=()=>(n=n*16807%2147483647)/2147483647
 for(let i=0;i<900;i++){const l=150+r()*105|0;x.fillStyle=`rgb(${l},${l},${l})`;const X=r()*128,Z=r()*128,a=r()*6.3;for(const dx of [0,128,-128])for(const dy of [0,128,-128]){x.beginPath();x.ellipse(X+dx,Z+dy,4.6,2.3,a,0,6.3);x.fill()}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;return t})()
const pieces=new T.MeshStandardMaterial({map:heapMap,bumpMap:heapMap,bumpScale:2.2,roughness:.95})
const mound=rev([[1,0],[.93,.16],[.74,.42],[.46,.68],[.2,.82],[0,.86]],18);{const p=mound.attributes.position,u=mound.attributes.uv;for(let i=0;i<p.count;i++){const k=1+.05*sin(p.getX(i)*9+p.getZ(i)*7);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k);u.setXY(i,p.getX(i)*1.6,p.getZ(i)*1.6)}mound.computeVertexNormals()}
// A pan, a tin and a bowl, seen from inside as well.
const pan=rev([[0,.02],[.86,.02],[1,.16],[1.02,.2],[1.05,.2],[1.03,.14],[.88,0],[0,0]],22),bowl=rev([[0,.05],[.5,.08],[.86,.4],[1,.78],[1.04,.78],[.9,.34],[.55,0],[0,0]],16)
const metal=new T.MeshStandardMaterial({metalness:.75,roughness:.36,side:T.DoubleSide}),plastic=new T.MeshStandardMaterial({roughness:.45,side:T.DoubleSide})
const tube=new T.CylinderGeometry(1,1,1.0001,14),twist=new T.ConeGeometry(1,1,9),ringG=new T.TorusGeometry(1,.045,7,30)
// Eight panels of an old umbrella in two colours, sagging between the ribs.
const shade=[0,1].map(o=>{const p=[],ix=[];for(let k=o;k<8;k+=2){const b=p.length/3;for(let i=0;i<=5;i++)for(let j=0;j<=4;j++){const a=(k+j/4)*PI/4,r=i/5,s=sin(j/4*PI);p.push(r*sin(a)*(1-.05*s*r),.42*(1-r**1.7)-.05*s*r,r*cos(a)*(1-.05*s*r));if(i<5&&j<4){const q=b+i*5+j;ix.push(q,q+5,q+1,q+1,q+5,q+6)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();return g})
// Tarpaulin on four poles, hanging a little.
const tarp=(()=>{const g=new T.PlaneGeometry(1,1,10,8).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,-.16*cos(x*PI)*cos(z*PI)+.02*sin(x*21+z*8))}g.computeVertexNormals();return g})()
export function vendors({put,box,parent,flush,height},{rail,prop}){
 let seed=77;const r=(a=0,b=1)=>a+(b-a)*((seed=seed*16807%2147483647)/2147483647)
 const cyl=(m,c,x,y,z,w,h,d=w,...q)=>put(tube,m,c,x,y,z,w,h,d,...q),ball=(c,x,y,z,k,m=stuff,ky=k)=>put(round,m,c,x,y,z,k,ky,k)
 const pole=(a,b,w=.04,c=0x9a7a4c,m=plank)=>rail(a,b,w,c,m),sign=(i,x,y,z,w,tilt=0)=>{put(boards[i],painted,0xffffff,x,y,z,w,w,1,tilt);box(plank,0x9b8262,x,y,z-.03,w+.05,w*.25+.05,.035,tilt)}
 const heap=(c,x,y,z,w,h)=>put(mound,pieces,c,x,y,z,w,h,w,0,r(0,6))
 const umbrella=(x,z,R,a,b,h=2.35)=>{pole([x,0,z],[x,h+.3,z],.045,0x6b5a45,iron);const t=r(-.06,.06);put(shade[0],cloth,a,x,h,z,R,R,R,t,.3,t);put(shade[1],cloth,b,x,h,z,R,R,R,t,.3,t)}
 const wheel=(x,y,z,R,c)=>{put(ringG,stuff,0x1b1917,x,y,z,R,R,R*1.3,0,PI/2);put(ringG,metal,c,x,y,z,R*.93,R*.93,R*.7,0,PI/2);for(let k=0;k<6;k++)box(metal,0xaaa59a,x,y,z,.012,R*1.9,.012,k*PI/6);cyl(metal,0x8c877c,x,y,z,.035,.14,.035,0,0,PI/2)}
 const stool=(x,z,c)=>{for(let k=0;k<4;k++){const a=k*PI/2+.7;pole([x+.17*sin(a),0,z+.17*cos(a)],[x+.12*sin(a),.42,z+.12*cos(a)],.04,c,plastic)}cyl(plastic,c,x,.43,z,.16,.03)}
 const jars=(n,x0,x1,y,z,colours,k=1.15)=>{for(let i=0;i<n;i++){const x=x0+(x1-x0)*(n>1?i/(n-1):.5),c=new T.Color(colours[i%colours.length]).multiplyScalar(.6);put(jar,glass,0xdfeee6,x,y,z,k,k,k);heap(c,x,y+.012,z,.088*k,.20*k);put(food,stuff,c,x,y+.01,z,.92*k,.98*k,.92*k);put(cap,plastic,[0xb8262b,0x2757a8,0xd9a21e][i%3],x,y+.255*k,z,1.05*k,1.1*k,1.05*k)}}
 const chips=(x0,x1,y,z,n)=>{pole([x0,y,z],[x1,y,z],.018,0x3a3026,iron);for(let i=0;i<n;i++){const x=x0+(x1-x0)*(i+.5)/n;for(let j=0;j<2;j++)put(pack,packets[(i*3+j)%8],0xffffff,x,y-.17-.26*j,z+r(-.02,.02),.17,.24,.17,0,r(-.3,.3),r(-.08,.08))}}
 const cup=(x,y,z,c=0x9c5b2c)=>{put(tube,glass,0xe8f4f0,x,y+.045,z,.03,.09,.03);cyl(stuff,c,x,y+.035,z,.025,.06)}
 const paper=(x,y,z,k=1)=>put(twist,stuff,[0xe9e2cd,0xd8cfb8,0xf0ead8][r(0,3)|0],x,y,z,.045*k,.15*k,.045*k,PI,0,r(-.3,.3))
 const draw={
  jhal(){ // the round tin on its cane stand, with everything around the puffed rice
   for(let k=0;k<8;k++){const a=k*PI/4;pole([.36*sin(a),0,.72+.36*cos(a)],[.24*sin(a+.9),.44,.72+.24*cos(a+.9)],.028,0xb58d52);pole([.24*sin(a+.9),.44,.72+.24*cos(a+.9)],[.38*sin(a+1.8),.84,.72+.38*cos(a+1.8)],.028,0xb58d52)}
   for(const [y,R] of [[.03,.36],[.44,.25],[.84,.38]])put(ringG,plank,0xb58d52,0,y,.72,R,R,R,PI/2);put(pan,metal,0xc4beb0,0,.85,.72,.58,.7,.58);heap(0xf6ecd2,0,.87,.72,.36,.40)
   for(const [i,c] of [0x4f8a2a,0xb9762e,0xc83a22,0xe7d9b0,0x7c5a2a,0xd8b23a,0x9fb84a,0x8c3b1a].entries()){const a=i*PI/4+.2,x=.45*sin(a),z=.72+.45*cos(a);cyl(metal,0xb8b1a2,x,.92,z,.082,.11);heap(c,x,.965,z,.074,.05)}
   put(bottle,glass,0xd9c06a,-.62,.0,.55,1,1,1);cyl(stuff,0xd8a52a,-.62,.1,.55,.045,.18);box(plank,0x9c7c52,.72,.19,.62,.34,.38,.3);for(let i=0;i<7;i++)paper(.62+i%4*.07,.46,.55+(i>>2)*.1);for(let i=0;i<5;i++)ball(0xb0506a,.62+r(0,.2),.42,.72+r(-.05,.05),.034)
   umbrella(-.42,.25,1.15,0xa8412f,0xcfae62);sign(1,0,.42,1.16,1.12,-.06)
  },
  fuchka(){ // a four wheeled cart with its glass case
   box(plank,0xb0573f,0,.62,.95,2.3,.5,.72);box(plank,0xc9b48c,0,.89,.95,2.42,.05,.84);for(const x of [-.85,.85])for(const z of [.58,1.33])wheel(x,.3,z,.3,0xb53a2a)
   for(const x of [-1.14,1.14])for(const z of [.6,1.3])pole([x,.9,z],[x,2.15,z],.045,0x2f6f58,paint)
   put(tarp,cloth,0xb8862f,0,2.24,1.0,2.75,1,1.6);box(paint,0x9c3527,0,2.1,1.36,2.36,.09,.03);sign(2,0,.60,1.345,1.9)
   for(const [x,z,w,d] of [[-.55,1.27,1.05,.012],[-1.07,1.0,.012,.55],[-.03,1.0,.012,.55]])box(glass,0xe4f2ee,x,1.17,z,w,.5,d);for(const x of [-1.07,-.03])pole([x,.92,1.27],[x,1.43,1.27],.022,0x8a7a5c,iron);pole([-1.07,1.43,1.27],[-.03,1.43,1.27],.022,0x8a7a5c,iron)
   for(let k=0;k<74;k++){const l=k<34?0:k<58?1:2,w=.46-.09*l;ball([0xd29a4a,0xc98a38,0xdba95a][k%3],-.55+r(-w,w),.955+l*.065,1.0+r(-.21+.04*l,.21-.04*l),.042,stuff,.036)}
   put(pan,metal,0xb9b3a5,.38,.915,.92,.27,.7,.27);heap(0xb78a45,.38,.93,.92,.24,.13);for(let k=0;k<9;k++)ball([0x4f8a2a,0xc83a22,0xe8e0c4][k%3],.38+r(-.16,.16),1.02,.92+r(-.16,.16),.014)
   put(bowl,metal,0xa9a395,.88,.915,.85,.17,.26,.17);cyl(stuff,0x6b3d1b,.88,1.05,.85,.14,.02);for(let k=0;k<9;k++)put(pan,plastic,0xe9e4d6,.86,.92+.02*k,1.14,.115,.12,.115);for(let k=0;k<4;k++)ball(0xe9ddc4,.60+k*.07,.95,1.2,.032)
   stool(-1.75,1.6,0xb5302a);stool(-1.8,2.2,0x2a62a8);stool(1.95,1.5,0xb5302a);stool(2.0,2.15,0x2c7a4a);prop('bucket',1.45,0,.75,.36)
  },
  ice(){ // the painted box on wheels
   box(paint,0x3c93bd,0,.74,.76,1.16,.62,.62);box(paint,0xe6e2d6,0,1.07,.76,1.2,.06,.66);box(paint,0xb23a35,0,.45,.76,1.18,.06,.64);for(const x of [-.63,.63])wheel(x,.32,.86,.32,0xb23a35);pole([0,0,.5],[0,.44,.55],.05,0x4a4238,iron)
   for(const x of [-.5,.5])pole([x,.98,.45],[x,1.02,.08],.035,0x6a6256,iron);pole([-.52,1.02,.08],[.52,1.02,.08],.035,0x6a6256,iron);for(const x of [-.28,.28])cyl(paint,0xc9c4b4,x,1.13,.76,.13,.07)
   sign(3,0,.76,1.085,1.1);for(let k=0;k<6;k++){const x=-.3+k*.12;box(stuff,[0xd8506a,0xe59a2c,0xf0e6c8][k%3],x,1.21,1.0,.045,.13,.02);box(plank,0xd9b884,x,1.12,1.0,.014,.07,.008)}
   umbrella(.45,.28,1.05,0x2f6ea5,0xe0dccd)
  },
  achar(){
   box(plank,0xa98a5e,0,.80,.85,2.1,.05,.8);for(const x of [-.98,.98])for(const z of [.5,1.2])pole([x,0,z],[x,.8,z],.06);box(cloth,0x9b2c46,0,.60,1.255,2.1,.42,.012);box(plank,0xa98a5e,0,.98,1.02,2.0,.03,.24);for(const x of [-.95,0,.95])box(plank,0x9a7a50,x,.90,1.02,.03,.16,.22)
   const c=[0x7a2a12,0x9c5a1a,0x5c6b1e,0x3f2010,0xb06a22,0x8c1f1a,0x6b7a2a];jars(8,-.9,.9,1.0,1.03,c,1.05);jars(5,-.9,.05,.83,.7,c.slice(2),.95)
   put(pan,metal,0xbdb6a8,.55,.83,.68,.28,.7,.28);for(let k=0;k<15;k++){const a=r(0,6.3),d=r(0,.17);ball(k%3?0x9fae48:0xb8b45a,.55+d*sin(a),.89+r(0,.05),.68+d*cos(a),.042)}
   for(let k=0;k<6;k++){const x=.30+k*.1;pole([x,.86,.95],[x,1.06,.93],.008,0xd6ba88);ball(0xd9d08a,x,1.09,.93,.036)}
   umbrella(-.75,.3,1.25,0x3b7a4b,0xd6cfa8);sign(5,0,.42,1.275,1.5)
  },
  books(){ // a tin hut on low posts
   for(const [x,z] of [[-1.35,-.75],[1.35,-.75],[-1.35,1.05],[1.35,1.05]])pole([x,0,z],[x,z>0?2.5:2.2,z],.09,0x7d6548);box(plank,0xa08660,0,.2,.15,2.8,.07,1.9)
   box(sheet,0x9fa6a2,0,1.2,-.8,2.8,2,.03);for(const x of [-1.4,1.4])box(sheet,0x9fa6a2,x,1.25,.15,.03,2.1,1.85);box(sheet,0xa8a298,0,2.42,.3,3.3,.035,2.75,.13);sign(0,0,2.62,1.5,2.7,-.05)
   box(plank,0xb09468,0,.86,1.05,2.7,.05,.5);box(plank,0x8a6a45,0,.54,1.26,2.7,.6,.03);const ink=[0x2a5a9c,0xb23a35,0x3f7d4a,0xd9a53a,0xe5dcc6,0x7a3b78]
   for(let l=0;l<3;l++){box(plank,0xa08660,0,.95+l*.42,-.62,2.6,.03,.3);for(let k=0;k<26;k++)box(stuff,ink[(k*5+l*2)%6],-1.2+k*.095,1.09+l*.42,-.62,r(.03,.07),r(.2,.27),.18,0,0,r(-.05,.05))}
   for(let k=0;k<7;k++)for(let j=0;j<6;j++)box(stuff,j%2?0xefe9da:ink[k%6],-1.12+k*.24,.895+j*.022,1.06,.19,.02,.26,0,r(-.08,.08));cyl(plastic,0x2a5a9c,.62,.95,1.05,.045,.13);for(let k=0;k<8;k++)pole([.62+r(-.03,.03),.92,1.05+r(-.03,.03)],[.62+r(-.06,.06),1.09,1.05+r(-.06,.06)],.009,ink[k%4],plastic)
   jars(3,.80,1.2,.885,1.06,[0xd8506a,0xe59a2c,0xd9d08a],.9);chips(-1.25,1.25,1.96,1.12,9);ball(0xc8c1ad,-1.55,.12,1.3,.11);ball(0xb5452c,-1.42,.10,1.5,.10)
   for(let k=0;k<3;k++){box(cloth,ink[k],-1.47,1.62-k*.44,.55,.13,.36,.28);box(cloth,0x2a2624,-1.55,1.60-k*.44,.55,.02,.2,.2)}
  },
  cane(){ // the iron press with its great wheel, and the canes
   box(paint,0x3f7050,0,.42,.78,1.25,.06,.7);for(const x of [-.55,.55])for(const z of [.5,1.06])pole([x,0,z],[x,.42,z],.06,0x3f7050,iron);for(const x of [-.36,.16])box(paint,0x3f7050,x,.78,.78,.07,.68,.44)
   for(const [y,z] of [[.72,.70],[.72,.88],[.93,.79]])cyl(metal,0xb9b4a6,-.1,y,z,.085,.5,.085,0,0,PI/2);put(ringG,metal,0x8f2f25,-.52,.98,.62,.40,.40,.55,0,PI/2);for(let k=0;k<3;k++)box(metal,0x8f2f25,-.52,.98,.62,.03,.78,.035,k*PI/3);pole([-.52,1.32,.62],[-.70,1.32,.62],.03,0xa58a5c)
   box(metal,0xb9b4a6,-.1,.56,.95,.42,.02,.4,.2);put(bowl,metal,0xb9b4a6,-.1,.45,1.16,.14,.24,.14);cyl(stuff,0xb7b04a,-.1,.6,1.16,.12,.02);for(let k=0;k<5;k++){const x=.30+k%3*.1,z=.75+(k>>1)*.12;put(tube,glass,0xeef6ee,x,.52,z,.036,.13,.036);if(k<3)cyl(stuff,0xb9b557,x,.505,z,.031,.09)}
   for(let k=0;k<17;k++){const a=r(-.10,.10);pole([1.15+r(-.16,.16),0,.35+r(-.13,.13)],[1.15+a,2.1+r(-.25,.2),.1+a],.042,[0x7d7a36,0x6a4a3a,0x8c8740][k%3],stuff)}
   heap(0xc9bf94,.95,.0,1.05,.32,.24);prop('bucket',-1.0,0,1.0,.36);umbrella(.52,.2,1.3,0x4a7a45,0xcbbd72);sign(4,.02,.22,1.14,1.05)
  },
  badam(){ // on a mat on the ground
   box(cloth,0x8d7650,0,.012,.42,1.5,.014,1.3);put(bowl,plank,0xb58d52,.0,.02,.72,.36,.28,.36);heap(0xc79a5c,0,.17,.72,.31,.22);put(bowl,plank,0xb58d52,-.55,.02,.55,.2,.22,.2);heap(0x8a6a3c,-.55,.12,.55,.17,.12)
   pole([.5,.02,.6],[.5,.36,.6],.018,0x5a5148,iron);pole([.33,.35,.6],[.67,.36,.6],.014,0x5a5148,iron);for(const x of [.33,.67]){put(pan,metal,0xb9b3a5,x,.12,.6,.09,.2,.09);for(const d of [-.06,.06])pole([x,.35,.6],[x+d,.14,.6],.005,0x5a5148,iron)}for(let k=0;k<8;k++)paper(.38+k%4*.09,.09,.92+(k>>2)*.1)
  },
  mithai(){ // pink bags on a tall pole
   pole([-.37,0,.30],[-.37,2.85,.30],.05,0xb58d52);for(let l=0;l<5;l++)for(let k=0;k<6;k++){const a=k*PI/3+l*.5,R=.20+.03*(l%2),y=1.84+l*.19;ball([0xe08aa8,0xe9a3bb,0xd97a9b][(k+l)%3],-.37+R*sin(a),y,.30+R*cos(a),.092,stuff,.115);ball(0xf2e6e6,-.37+R*sin(a),y,.30+R*cos(a),.10,glass,.125)}sign(7,-.37,2.98,.33,.8)
  },
  tea(){ // a tong of bamboo with benches
   for(const [x,z] of [[-1.5,-.8],[1.5,-.8],[-1.5,1.25],[1.5,1.25]])pole([x,0,z],[x,z>0?2.3:2.05,z],.085,0xa88a56);box(plank,0x8d734e,0,1.0,-.85,3.0,2,.05);for(const x of [-1.52,1.52])box(plank,0x8d734e,x,1.0,-.1,.05,2,1.45);box(sheet,0xa39a8c,0,2.25,.35,3.6,.035,3.0,.11);sign(6,0,2.47,1.7,2.6,-.05)
   box(lime,0xa98f6c,-.85,.4,.75,.8,.8,.6);box(plank,0xa08660,.5,.84,.75,1.85,.05,.55);box(plank,0x7c6040,.5,.42,1.0,1.85,.8,.04);cyl(stuff,0x1c1613,-.85,.81,.75,.17,.03);put(bowl,metal,0x8c8577,-.85,.83,.75,.17,.24,.17);cyl(metal,0x8c8577,-.85,1.0,.75,.13,.06);pole([-.71,.92,.75],[-.58,1.02,.75],.03,0x8c8577,metal)
   for(let k=0;k<7;k++)cup(-.30+k%4*.09,.865,.62+(k>>2)*.1,k%3?0x9c5b2c:0xe8e2d2);jars(5,.25,1.25,.865,.85,[0xc08a4a,0xd9b070,0xa86a34,0xe3c98e,0x8a5a2a],1.0);chips(.3,1.4,1.85,1.2,5);for(let k=0;k<9;k++)put(bean,stuff,0xd6b33a,-1.2+.05*sin(k*2.4),1.6-.035*k,1.2+.05*cos(k*2.4),.02,.085,.02,.5*cos(k*2.4),0,.5*sin(k*2.4))
   for(const [x,z] of [[-1.05,2.75],[1.05,2.8]]){box(plank,0x9a7a50,x,.42,z,1.4,.05,.3);for(const s of [-.58,.58])for(const d of [-.1,.1])pole([x+s,0,z+d],[x+s,.41,z+d],.05)}
  }
 }
 for(const v of SELLERS){const [x,z]=at(v.x,v.z);parent.makeTranslation(x,height(x,z)+.005,z);draw[v.id]()}
 parent.identity();flush()
}
const pack=new T.PlaneGeometry(1,1,3,3);{const p=pack.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.22*cos(p.getX(i)*PI)*cos(p.getY(i)*PI))}pack.computeVertexNormals()
const bean=new T.SphereGeometry(1,7,6)
