// The things they use: rods, cast nets, mugs, curtains, loudspeakers.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const tint=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,k=new T.Color(c),a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const at=(g,x,y,z)=>g.translate(x,y,z),cyl=(a,b,h,n=8,open=false)=>new T.CylinderGeometry(a,b,h,n,1,open)
const join=l=>{const g=mergeGeometries(l);g.computeVertexNormals();return g}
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
 O.rod=draw.things(at(tint(cyl(.006,.017,3.1,6),'#a87a3c'),0,1.15,0),solid,10)
 O.line=draw.things(at(tint(cyl(.003,.003,1,4),'#dfe5dd'),0,.5,0),solid,10,false)
 O.float=draw.things(join([at(tint(new T.SphereGeometry(.035,8,6),'#e2402a'),0,.02,0),at(tint(cyl(.006,.006,.12,5),'#f5f1e4'),0,.08,0)]),solid,10,false)
 O.bunch=draw.things(web(16,9,.17,.95,.006,.22).translate(0,.45,0),solid,6);O.disc=draw.things(web(30,8,1,.34,.0075),solid,6,false)
 O.mug=draw.things(at(tint(cyl(.06,.05,.12,10,true),'#c9403a'),0,0,0),solid,16)
 O.pot=draw.things(join([at(tint(new T.SphereGeometry(.10,12,8),'#b9bcc0'),0,.10,0),at(tint(cyl(.045,.055,.09,10,true),'#c8cbce'),0,.215,0),tint(cyl(.012,.02,.16,6).rotateX(.9).translate(0,.15,.12),'#b9bcc0')]),solid,10)
 O.horn=draw.things(join([at(tint(new T.CylinderGeometry(.055,.24,.34,14,1,true).rotateX(-Math.PI/2),'#c9ced2'),0,0,.20),at(tint(cyl(.07,.07,.16,10).rotateX(Math.PI/2),'#5d6468'),0,0,-.04),at(tint(new T.BoxGeometry(.03,.3,.03),'#4a4f52'),0,-.16,0)]),solid,48)
 O.mic=draw.things(join([at(tint(cyl(.012,.012,1.42,6),'#30343a'),0,.71,0),at(tint(cyl(.11,.13,.03,12),'#30343a'),0,.015,0),at(tint(new T.SphereGeometry(.035,8,6),'#1b1d20'),0,1.45,.02)]),solid,4)
 O.staff=draw.things(at(tint(cyl(.013,.016,1.15,6),'#6b4726'),0,.575,0),solid,2)
 // The Quran, lying open, and the folding stand for it.
 const leaf=s=>join([tint(new T.BoxGeometry(.150,.014,.215),'#f6efda').rotateZ(s*.16).translate(s*.075,.022,0),tint(new T.BoxGeometry(.158,.007,.228),'#1d5a3c').rotateZ(s*.16).translate(s*.078,.011,0),...[...Array(9).keys()].map(i=>tint(new T.BoxGeometry(.112,.001,.006),'#4a4438').rotateZ(s*.16).translate(s*.075,.0298,-.08+i*.02)),...[-1,1].map(k=>tint(new T.BoxGeometry(.126,.001,.003),'#b28a3c').rotateZ(s*.16).translate(s*.075,.0298,k*.096))])
 O.mushaf=draw.things(join([leaf(-1),leaf(1)]),solid,4)
 O.rehal=draw.things(join([-1,1].map(s=>tint(new T.BoxGeometry(.018,.36,.21),'#6a4022').rotateZ(s*.72).translate(0,.135,s*.004))),solid,4)
 O.sandals=draw.things(join([-1,1].map(s=>join([tint(new T.CylinderGeometry(.5,.5,.025,14).scale(.095,1,.26),'#4a3222').translate(s*.065,.013,0),tint(new T.TorusGeometry(.036,.008,5,8,Math.PI),'#2a1c14').translate(s*.065,.02,.035)]))),solid,80,false)
 return O
}
