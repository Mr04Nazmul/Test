// The things they use: rods, cast nets, mugs, curtains, loudspeakers.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const tint=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,k=new T.Color(c),a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const at=(g,x,y,z)=>g.translate(x,y,z),cyl=(a,b,h,n=8,open=false)=>new T.CylinderGeometry(a,b,h,n,1,open)
const join=l=>{const g=mergeGeometries(l);g.computeVertexNormals();return g}
const {PI}=Math,soft=l=>mergeGeometries(l)
// Cloth that hangs in folds between two poles, along x.
function drape(w,h,folds,c){const g=new T.PlaneGeometry(w,h,28,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/w,v=.5-p.getY(i)/h;p.setZ(i,Math.sin(u*Math.PI*2*folds)*(.018+.03*v));p.setY(i,p.getY(i)-(1-v)*.05*Math.cos(u*Math.PI*2)*-.6)}return tint(g,c)}
// The net itself, cord by cord: `n` ribs and `m` rings on a cone, wrinkled when it hangs.
function web(n,m,r,h,wide,folds=0){
 const P=[],at=(i,j)=>{const a=i/n*Math.PI*2,k=j/m,q=r*k*(1+folds*Math.cos(a*5));return [q*Math.cos(a),-h*k*k,q*Math.sin(a)]},cord=(p,q)=>{const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d)||1,o=folds?[-d[2]/l*wide,0,d[0]/l*wide]:[-d[2]/l*wide,0,d[0]/l*wide],u=Math.hypot(...o)<wide*.4?[wide,0,0]:o,A=p.map((v,i)=>v-u[i]),B=p.map((v,i)=>v+u[i]),C=q.map((v,i)=>v-u[i]),D=q.map((v,i)=>v+u[i]);P.push(...A,...B,...C,...B,...D,...C)}
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){cord(at(i,j),at(i+(j%2?1:0),j+1));cord(at(i,j+1),at(i+1,j+1))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));return tint(g,'#eef3ea')
}
export function props(draw){
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide})
 const O={}
 const W=1.7,H=1.95,pole=(x,z)=>at(tint(cyl(.028,.034,2.25,7),'#b79a5b'),x,1.12,z),bar=(x,z,y,l,turn)=>{const g=cyl(.018,.02,l,6).rotateZ(Math.PI/2);if(turn)g.rotateY(Math.PI/2);return at(tint(g,'#a98d52'),x,y,z)}
 // White cloth, coloured for each house; the opening is closed by a second one.
 O.frame=draw.things(join([...[-1,1].flatMap(a=>[-1,1].map(b=>pole(a*W/2,b*W/2))),bar(0,-W/2,2.05,W),bar(0,W/2,2.05,W),bar(-W/2,0,2.05,W,true),bar(W/2,0,2.05,W,true),at(tint(new T.BoxGeometry(W-.1,.07,W-.1),'#a9a69b'),0,.035,0)]),solid,14)
 const wall=(x,z,turn)=>{const g=drape(W,H,5,'#ffffff');if(turn)g.rotateY(Math.PI/2);return at(g,x,H/2+.09,z)}
 O.cloth=draw.things(join([wall(0,-W/2),wall(-W/2,0,true),wall(W/2,0,true),at(drape(W*.62,H,4,'#f2efe6'),-W*.19,H/2+.09,W/2+.02),at(drape(W*.62,H,4,'#f7f4ec'),W*.19,H/2+.09,W/2-.03)]),solid,14)
 O.rod=draw.things(at(tint(cyl(.006,.017,3.1,6),'#a87a3c'),0,1.15,0),solid,16)
 O.oar=draw.things(join([at(tint(cyl(.017,.021,2.7,7),'#8d6538'),0,1.2,0),at(tint(new T.BoxGeometry(.14,.62,.022),'#7a5229'),0,2.75,0)]),solid,4)
 O.line=draw.things(at(tint(cyl(.003,.003,1,4),'#dfe5dd'),0,.5,0),solid,20,false)
 O.float=draw.things(join([at(tint(new T.SphereGeometry(.035,8,6),'#e2402a'),0,.02,0),at(tint(cyl(.006,.006,.12,5),'#f5f1e4'),0,.08,0)]),solid,16,false)
 O.bunch=draw.things(web(16,9,.17,.95,.006,.22).translate(0,.45,0),solid,10);O.disc=draw.things(web(30,8,1,.34,.0075),solid,10,false)
 O.mug=draw.things(at(tint(cyl(.06,.05,.12,10,true),'#c9403a'),0,0,0),solid,16)
 O.pot=draw.things(join([at(tint(new T.SphereGeometry(.10,12,8),'#b9bcc0'),0,.10,0),at(tint(cyl(.045,.055,.09,10,true),'#c8cbce'),0,.215,0),tint(cyl(.012,.02,.16,6).rotateX(.9).translate(0,.15,.12),'#b9bcc0')]),solid,10)
 O.horn=draw.things(join([at(tint(new T.CylinderGeometry(.055,.24,.34,14,1,true).rotateX(-Math.PI/2),'#c9ced2'),0,0,.20),at(tint(cyl(.07,.07,.16,10).rotateX(Math.PI/2),'#5d6468'),0,0,-.04),at(tint(new T.BoxGeometry(.03,.3,.03),'#4a4f52'),0,-.16,0)]),solid,48)
 O.mic=draw.things(join([at(tint(cyl(.012,.012,1.42,6),'#30343a'),0,.71,0),at(tint(cyl(.11,.13,.03,12),'#30343a'),0,.015,0),at(tint(new T.SphereGeometry(.035,8,6),'#1b1d20'),0,1.45,.02)]),solid,4)
 O.broom=draw.things(join([...Array(11)].map((_,i)=>{const a=i/11*6.28;return tint(cyl(.003,.0045,.62,4),i%3?'#8a7443':'#6f5a30').translate(0,.31,0).rotateX(Math.cos(a)*.10).rotateZ(Math.sin(a)*.10)}).concat([at(tint(cyl(.022,.020,.12,8),'#7a2f26'),0,.06,0)])),solid,16)
 O.hoe=draw.things(join([at(tint(cyl(.015,.017,1.12,7),'#8d6a3d'),0,.56,0),tint(new T.BoxGeometry(.155,.010,.19).rotateX(.30),'#4b4d4f').translate(0,1.08,.10)]),solid,14)
 // For the fields: a sickle, a seed bag, a hat of bamboo leaves, a sheaf.
 {const c=new T.CatmullRomCurve3([[0,0,0],[.03,.05,0],[.10,.10,0],[.18,.09,0],[.235,.03,0]].map(p=>new T.Vector3(...p)));O.sickle=draw.things(join([at(tint(cyl(.013,.015,.14,7),'#7d5630'),0,-.06,0),tint(new T.TubeGeometry(c,14,.009,5).scale(1,1,.45),'#7c8084')]),solid,14)}
 O.seed=draw.things(soft([tint(new T.SphereGeometry(.13,12,9).scale(1,1.05,.72),'#b99a63'),tint(new T.CylinderGeometry(.085,.10,.07,12,1,true),'#a5864f').translate(0,.13,0),tint(new T.CylinderGeometry(.082,.082,.01,12),'#d9b96a').translate(0,.12,0)]),solid,8)
 {const cone=new T.ConeGeometry(.30,.17,20,3,true),p=cone.attributes.position;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getZ(i));p.setY(i,p.getY(i)+.03*Math.sin(r/.30*PI))}
  O.hat=draw.things(soft([tint(cone,'#c8a765'),tint(new T.TorusGeometry(.298,.008,5,24).rotateX(PI/2).translate(0,-.085,0),'#8f6c38'),...[.10,.20].map((r,i)=>tint(new T.TorusGeometry(r,.004,4,20).rotateX(PI/2).translate(0,[.058,.012][i],0),'#a4803f'))]),solid,14)}
 {const rnd=i=>{const v=Math.sin(i*127.1)*43758.5;return v-Math.floor(v)},parts=[];for(let i=0;i<64;i++){const a=rnd(i)*2*PI,r=.12*Math.sqrt(rnd(i+90)),l=1.0+.25*rnd(i+200),g=new T.ConeGeometry(.013,l,3,1).rotateZ(PI/2+(rnd(i+7)-.5)*.16).rotateY((rnd(i+31)-.5)*.16).translate((rnd(i+3)-.5)*.12,r*Math.cos(a)+.115,r*Math.sin(a));parts.push(tint(g,['#b79a46','#a3913c','#c8ad5c','#8d8a37'][i%4]))}
  parts.push(tint(new T.CylinderGeometry(.125,.125,.95,10).rotateZ(PI/2).translate(0,.115,0),'#a08a40'),tint(new T.TorusGeometry(.13,.014,5,16).rotateY(PI/2).translate(0,.115,0),'#7a5a2c'));O.sheaf=draw.things(soft(parts),solid,14)}
 // The clay stove with a pot on it; a tray of dishes; a bed of vegetables.
 O.stove=draw.things(soft([tint(new T.CylinderGeometry(.23,.29,.24,24,1,true),'#8b6a4c').translate(0,.12,0),tint(new T.TorusGeometry(.20,.035,8,24).rotateX(Math.PI/2),'#7a5a3f').translate(0,.24,0),tint(new T.BoxGeometry(.17,.13,.05),'#1a1210').translate(0,.075,.265),tint(new T.CylinderGeometry(.012,.02,.42,5).rotateX(1.45),'#5d4128').translate(.03,.05,.44),tint(new T.CylinderGeometry(.014,.02,.38,5).rotateX(1.48).rotateY(.2),'#6b4b2e').translate(-.04,.05,.42),tint(new T.SphereGeometry(.185,22,14).scale(1,.72,1),'#4c4a48').translate(0,.36,0),tint(new T.TorusGeometry(.125,.016,8,24).rotateX(Math.PI/2),'#8d8f90').translate(0,.475,0),tint(new T.CylinderGeometry(.12,.12,.01,16),'#efe6cf').translate(0,.468,0)]),solid,14)
 O.fire=draw.things(at(new T.SphereGeometry(.07,8,6).scale(1,.8,.5),0,.075,.262),new T.MeshBasicMaterial({color:'#ff8a2a'}),14,false)
 O.dishes=draw.things(soft([tint(new T.CylinderGeometry(.24,.19,.13,24,1,true),'#9fa3a6').translate(0,.075,0),tint(new T.CylinderGeometry(.222,.222,.008,24),'#5f7f86').translate(0,.095,0),...[0,1,2].map(i=>tint(new T.CylinderGeometry(.115,.075,.02,14),'#d5d8da').translate(.36,.045+i*.018,.04)),tint(new T.CylinderGeometry(.06,.05,.09,12,1,true),'#c8cbce').translate(-.34,.075,.05)]),solid,14)
 // Soil heaped in three ridges, and on them leafy greens.
 {const soil=new T.PlaneGeometry(2.6,3.6,30,26).rotateX(-PI/2),P=soil.attributes.position,C=new Float32Array(P.count*3),dark=new T.Color('#4a382a'),dry=new T.Color('#7d6448'),k=new T.Color(),rnd=(x,z)=>{const v=Math.sin(x*127.1+z*311.7)*43758.5;return v-Math.floor(v)}
  for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),edge=Math.min(1,(1.3-Math.abs(x))/.16,(1.8-Math.abs(z))/.2),h=Math.max(0,Math.cos((x/.8)*2*PI))*.085+.02+rnd(x,z)*.030;P.setXYZ(i,x+(rnd(z,x)-.5)*.05,edge*h-.035*(1-edge),z+(rnd(x+3,z)-.5)*.06);k.copy(dark).lerp(dry,Math.min(1,h*6+rnd(z,x)*.35)).toArray(C,i*3)}
  soil.setAttribute('color',new T.BufferAttribute(C,3));soil.computeVertexNormals();const parts=[soil.toNonIndexed()]
  const leaf=(len,w,rise,turn,x,z,c)=>{const g=new T.PlaneGeometry(w,len,2,4).translate(0,len/2,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=p.getY(i)/len,u=p.getX(i)/w*2;p.setXYZ(i,p.getX(i)*Math.sin(PI*Math.min(1,.12+v*.86)),Math.sin(v*1.9)*len*rise,v*len*.75+0*u);p.setY(i,p.getY(i)+Math.abs(u)*w*.18)}g.rotateY(turn).translate(x,.09,z);g.computeVertexNormals();return tint(g,c)}
  for(const x of [-.8,0,.8])for(let i=0;i<9;i++){const z=-1.45+i*.36+rnd(i,x)*.08,s=.75+.5*rnd(x,i);for(let j=0;j<6;j++)parts.push(leaf(.21*s*(j%2?.8:1),.085*s,j%2?.95:.6,j*1.05+i,x+(rnd(i,j)-.5)*.03,z,['#47732a','#5b8a35','#3b6426','#6d9440'][(i+j)%4]))}
  O.bed=draw.things(soft(parts),solid,10)}
 O.ladle=draw.things(tint(cyl(.007,.009,.46,6),'#8a6a42').translate(0,-.12,0),solid,14,false)
 // At home: a plate of rice, a quilt over the knees, a basket half made, a
 // copybook, a mat to sleep on.
 O.plate=draw.things(soft([tint(cyl(.135,.095,.022,20),'#c9ced2').translate(0,.012,0),tint(new T.SphereGeometry(.082,14,7,0,PI*2,0,PI/2).scale(1,.45,1),'#f6f2e6').translate(-.02,.022,0),tint(new T.SphereGeometry(.034,10,6).scale(1,.5,1),'#b5651f').translate(.065,.032,.02),tint(cyl(.036,.028,.10,12),'#a9c4cf').translate(.20,.05,.03)]),solid,12)
 {const g=new T.PlaneGeometry(.96,.60,28,18).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,Math.max(-.045+.008*Math.sin(x*19+z*11),.066+.030*Math.cos(x*3.1)*Math.cos(z*3.6)+.011*Math.sin(x*22+2.2*Math.sin(z*9))+.008*Math.sin(z*26+x*7)-1.5*Math.max(0,Math.abs(x)-.33)**1.2-.9*Math.max(0,z-.06)**1.15))}g.computeVertexNormals();O.quilt=draw.things(tint(g,'#ffffff'),solid,12)}
 O.basket=draw.things(soft([tint(cyl(.17,.12,.17,18,true),'#b8924f').translate(0,.09,0),tint(cyl(.12,.12,.012,18),'#8f6c38').translate(0,.01,0),...[0,1,2].map(i=>tint(new T.TorusGeometry(.133+.018*i,.006,5,20).rotateX(PI/2),'#8a6630').translate(0,.035+.05*i,0)),...[...Array(9)].map((_,i)=>{const a=i*.698;return tint(cyl(.004,.004,.12,4),'#cfae6b').translate(.17*Math.cos(a),.21,.17*Math.sin(a))})]),solid,24)
 O.book=draw.things(join([-1,1].flatMap(s=>[tint(new T.BoxGeometry(.13,.008,.19),'#f4f0e0').rotateZ(s*.18).translate(s*.064,.014,0),tint(new T.BoxGeometry(.136,.005,.198),'#a23b32').rotateZ(s*.18).translate(s*.066,.007,0)])),solid,8,false)
 O.mat=draw.things(at(tint(new T.BoxGeometry(.80,.014,1.85),'#c9a35a'),0,.007,0),solid,10,false)
 // The mat of plaited reed they sit on out of doors and in the room.
 {const c=(x,z,w,d,k)=>tint(new T.BoxGeometry(w,.012,d),k).translate(x,.006,z),l=[];for(let i=0;i<9;i++)l.push(c(-.52+i*.13,0,.13,1.12,i%2?'#c39a55':'#d4b06a'));for(const z of [-.545,.545])l.push(tint(new T.BoxGeometry(1.17,.016,.055),'#8c3f2f').translate(0,.007,z));O.pati=draw.things(join(l),solid,24,false)}
 // Open shelves for sandals, for the mosques that have none.
 O.rack=draw.things(join([...[-1,1].flatMap(a=>[-1,1].map(b=>at(tint(new T.BoxGeometry(.05,1.02,.05),'#6d4a2b'),a*.93,.51,b*.15))),...[0,1,2].flatMap(j=>[-1,0,1].map(k=>at(tint(new T.BoxGeometry(1.86,.026,.098),['#8a6239','#7f5932','#94693e'][(j+k+3)%3]),0,.117+.29*j,k*.108))),at(tint(new T.BoxGeometry(1.94,.03,.37),'#7a5430'),0,1.03,0)]),solid,8)
 // A bag from the shop, by its handles; a glass of tea.
 O.bag=draw.things(soft([tint(new T.BoxGeometry(.25,.27,.11),'#ffffff').translate(0,-.30,0),tint(new T.BoxGeometry(.19,.06,.07),'#e8e2cf').translate(0,-.15,0),...[-1,1].map(s=>tint(new T.TorusGeometry(.065,.007,5,12,PI),'#d9d2bd').scale(1,1.7,1).translate(0,-.125,s*.03))]),solid,40)
 O.glass=draw.things(soft([tint(cyl(.029,.023,.075,10),'#8a4a1e').translate(0,.04,0),tint(cyl(.031,.030,.018,10,true),'#e9f0f0').translate(0,.083,0)]),solid,24,false)
 O.staff=draw.things(at(tint(cyl(.013,.016,1.15,6),'#6b4726'),0,.575,0),solid,2)
 // The Quran, lying open, and the folding stand for it.
 const leaf=s=>join([tint(new T.BoxGeometry(.150,.014,.215),'#f6efda').rotateZ(s*.16).translate(s*.075,.022,0),tint(new T.BoxGeometry(.158,.007,.228),'#1d5a3c').rotateZ(s*.16).translate(s*.078,.011,0),...[...Array(9).keys()].map(i=>tint(new T.BoxGeometry(.112,.001,.006),'#4a4438').rotateZ(s*.16).translate(s*.075,.0298,-.08+i*.02)),...[-1,1].map(k=>tint(new T.BoxGeometry(.126,.001,.003),'#b28a3c').rotateZ(s*.16).translate(s*.075,.0298,k*.096))])
 O.mushaf=draw.things(join([leaf(-1),leaf(1)]),solid,4)
 O.rehal=draw.things(join([-1,1].map(s=>tint(new T.BoxGeometry(.018,.36,.21),'#6a4022').rotateZ(s*.72).translate(0,.135,s*.004))),solid,4)
 O.sandals=draw.things(join([-1,1].map(s=>join([tint(new T.CylinderGeometry(.5,.5,.025,14).scale(.095,1,.26),'#4a3222').translate(s*.065,.013,0),tint(new T.TorusGeometry(.036,.008,5,8,Math.PI),'#2a1c14').translate(s*.065,.02,.035)]))),solid,80,false)
 // Against the rain: a black umbrella with eight ribs, or the leaf of a kochu plant.
 // The hand holds both where the origin is.
 {const R=.52,H=.64,n=8,P=[],C=[],tone=new T.Color('#17191d'),edge=new T.Color('#2a2e35'),at3=(i,v)=>{const a=i/(n*4)*2*PI,rib=Math.abs(Math.cos(a*n/2)),r=R*v*(1-.045*(1-rib)*v);return [r*Math.cos(a),H+.17*(1-v*v)+.018*(1-rib)*v,r*Math.sin(a)]}
  for(let i=0;i<n*4;i++)for(let j=0;j<4;j++){const a=at3(i,j/4),b=at3(i+1,j/4),c=at3(i,(j+1)/4),d=at3(i+1,(j+1)/4);P.push(...a,...c,...b,...b,...c,...d);const k=i%4<1?edge:tone;for(let q=0;q<6;q++)C.push(k.r,k.g,k.b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals()
  O.umbrella=draw.things(soft([g,tint(cyl(.006,.006,H+.22,6),'#8b9096').translate(0,H/2+.06,0),tint(cyl(.013,.012,.13,8),'#4a2c18').translate(0,-.01,0)]),solid,40)}
 // Its blade is a heart that hangs down all round, the ribs lighter and sunk in, the
 // rim in soft waves; the stalk comes up to it near the notch.
 {const N=56,M=14,P=[],C=[],I=[],dark=new T.Color('#1f3b18'),mid=new T.Color('#34542a'),vein=new T.Color('#8fa56a'),k=new T.Color()
  for(let j=0;j<=M;j++)for(let i=0;i<N;i++){
   const a=i/N*2*PI,t=j/M,c=Math.cos(a),n=Math.sin(a),notch=Math.exp(-Math.pow((a>PI?2*PI-a:a)/.30,2)),tip=Math.pow(Math.max(0,-c),9)
   const R=.235*(1+.10*Math.max(0,c))*(1-.50*notch)+.10*tip+.05*Math.max(0,-c),r=R*t
   // Ribs run from the stalk outwards; between them the blade stands up a little.
   const w=Math.abs(((a/(2*PI)*11+.5)%1)-.5)*2,rib=Math.exp(-Math.pow(w/(.10+.05/(t+.15)),2))*(1-.35*t)
   P.push(r*n,.055*(1-t*t)-.075*t*t*t+.016*(1-rib)*t+.008*t*t*Math.sin(a*7+1.3)-.05*tip*t*t,-r*c+.02)
   k.copy(dark).lerp(mid,.35+.4*Math.sin(a*3+t*5)*.5+.25*t).lerp(vein,.75*rib);C.push(k.r,k.g,k.b)}
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N;I.push(a,c,b,b,c,d)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);g.computeVertexNormals()
  O.leaf=draw.things(soft([g.toNonIndexed()]),solid,40);O.stalk=draw.things(soft([tint(cyl(.0045,.0075,1,7),'#6c8a45').translate(0,.5,0)]),solid,40)}
 return O
}
