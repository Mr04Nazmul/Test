// Finds where the motorcycles and autos stand, in the running game, and writes
// spots.json. node find-spots.mjs <url of the game>
// A place counts only if both wheels are on level ground, nothing touches the
// machine, no part of it is on a road, he can get on, and it can be ridden out
// to the road in a plain line.
import fs from 'node:fs'
import {chromium} from 'playwright'
import {sites,roads,outer,line} from '../../land.js'
import layout from '../../layout.json' with {type:'json'}
const far=new Set(outer.sites),near=(x,z)=>roads.filter(r=>line(r).some(([a,b])=>Math.hypot(a-x,b-z)<45)).map(r=>({width:r.width,points:line(r)}))
const H=Math.PI/2,want=[]
const add=(id,place,x,z,yaw,reach=1.5,out=null)=>want.push({id,place,tries:[[x,z,yaw]],reach,out})
// The queue of autos across from the rickshaws, nose to tail, and two at the corner of the bazaar.
for(let i=0;i<3;i++)add('cng','cng-stand',-76.4-4.9*i,95.75,H,.6)
add('cng','bazaar',-33.6,104.2,-H,1);add('cng','bazaar',-28.6,104.2,-H,1)
// Motorcycles side by side between the shops of the main road, noses out.
const row=(place,x,z,out,ids)=>ids.forEach((id,i)=>add(id,place,x+(i-(ids.length-1)/2)*1.6,z,(out>0?0:Math.PI)+.28,1.1))
row('shop-01',-8.9,94.9,1,['sport','commuter','naked']);row('shop-11',1.2,105.1,-1,['commuter','naked'])
row('shop-04',21.4,94.9,1,['naked','commuter']);row('shop-14',45.5,105.1,-1,['sport','commuter']);row('shop-07',51.7,94.9,1,['commuter','naked'])
row('shop-31',-58,105.1,-1,['commuter','sport']);row('madrasa-36',-152,95.6,1,['commuter','commuter'])
// In the lanes of the market one at a shop front here and there, along the wall.
const lane=new Set(['shop-5','shop-21','shop-11','shop-13','shop-24','shop-27','shop-1','shop-4','shop-9','shop-25']),kinds=['commuter','naked','commuter','sport']
let n=0
const frame=b=>{const [[gx,gz],[rx,rz]]=b.access,l=Math.hypot(rx-gx,rz-gz),i=[(rx-gx)/l,(rz-gz)/l];return {gx,gz,rx,rz,l,i,s:[i[1],-i[0]],a:Math.atan2(i[0],i[1])}}
// `out` metres from the gate towards the road, `side` along it.
const from=(b,out,side,turn)=>{const f=frame(b);return [f.gx+f.i[0]*out+f.s[0]*side,f.gz+f.i[1]*out+f.s[1]*side,f.a+turn]}
let home=0,shop=0
for(const b of [...layout.buildings,...sites]){
 if(!b.access)continue
 const kind=b.kind||b.type,put=(id,tries,reach=.9)=>want.push({id,place:b.id,tries:tries.map(t=>from(b,...t)),reach,out:[b.access[0],b.access[1]]})
 // The villages further out: an auto or two at each stand, a motorcycle at some shops.
 if(far.has(b)&&kind==='stand')for(const k of [9.5,14.4])put('cng',[[.9,k,H],[.9,-k,H]],1.5)
 else if(far.has(b)&&kind==='shop'){if(shop++%6===2)put(kinds[(shop/6|0)%4],[[.6,2.7,H],[.6,-2.7,H],[-.6,2.9,0],[-.6,-2.9,0]],.6)}
 else if(lane.has(b.id))put(kinds[n++%4],[[.55,2.7,H],[.55,-2.7,H]],.45)
 else if(['mosque','masjid','council','clinic','hall','secondary','primary'].includes(kind)){
  const t=(k)=>[[-2.4,k,0],[-2.4,-k,0],[1,k+1,.2],[1,-k-1,.2]]
  put('commuter',t(3.2));put(kind==='council'||kind==='secondary'?'naked':'commuter',t(4.9))
  if(kind==='clinic')put('cng',[[1.6,4.5,H],[1.6,-4.5,H],[.6,5.5,H],[.6,-5.5,H]])
 }else if(kind==='bus'){put('cng',[[1.2,5,H],[1.2,-5,H]]);put('cng',[[1.2,10,H],[1.2,-10,H]])}
 else if(kind==='home'&&home++%6===1){
  // In the yard, inside the gate; failing that beside the gate.
  const t=[];for(const o of [-2,-3,-4,-5])for(const k of [1.7,-1.7,2.6,-2.6,3.6,-3.6])t.push([o,k,-Math.sign(k)*.35])
  t.push([.9,3,H],[.9,-3,H]);put(kinds[(home/6|0)%4],t,.5)
 }
}
const url=process.argv[2]||'http://127.0.0.1:3000/',browser=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:320,height:200}})
page.on('pageerror',e=>console.log(e.message))
await page.goto(url+'?play&motion&drive&transport=roadster&villageSave=1&eco&capture&logic');await page.waitForFunction('window.test?.game',null,{timeout:90000})
const found=await page.evaluate(async({want})=>{let roads=[]
 const {game}=test,{s,ph,c}=game,V=s.p.constructor,T=ph.transport,Q=T.model.quaternion.constructor,R=ph.R,up=new V(0,1,0)
 const go=n=>{for(let i=0;i<n;i++){c.input.x=c.input.y=0;game.update(1/60,true)}}
 const keep=T.list.filter(o=>o.first&&!/commuter|naked|sport|cng/.test(o.id)).map(o=>({x:o.p.x,z:o.p.z,yaw:Math.PI/2,w:.75,f:1.1,b:1.9}))
 for(const u of T.all){u.slot=null;u.cart.body.setTranslation({x:0,y:-100,z:0},false);u.cart.body.setEnabled(false);u.model.visible=false}T.list.length=0
 const size=id=>id==='cng'?{w:.7,f:1.42,b:1.44,side:.98,at:.36}:{w:.4,f:1.02,b:1.05,side:.6,at:-.12}
 const roadGap=(x,z)=>{let g=99;for(const r of roads)for(let i=1;i<r.points.length;i++){const [ax,az]=r.points[i-1],[bx,bz]=r.points[i],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));g=Math.min(g,Math.hypot(x-ax-dx*t,z-az-dz*t)-r.width/2)}return g}
 const taken=[...keep],result=[],missed={}
 const pt=(x,z,yaw,k,d)=>[x+Math.sin(yaw)*d+Math.cos(yaw)*k,z+Math.cos(yaw)*d-Math.sin(yaw)*k]
 const meet=(p,q)=>{for(const [a,b] of [[p,q],[q,p]])for(let k=-1;k<=1;k+=.5)for(let i=0;i<=6;i++){const [x,z]=pt(a.x,a.z,a.yaw,k*(a.w+.12),-a.b-.15+(a.f+a.b+.3)*i/6),dx=x-b.x,dz=z-b.z,l=dx*Math.cos(b.yaw)-dz*Math.sin(b.yaw),d=dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw);if(Math.abs(l)<b.w+.12&&d>-b.b-.15&&d<b.f+.15)return true}return false}
 function check(id,x,z,yaw,out){
  const m=size(id),me={x,z,yaw,...m}
  if(taken.some(t=>meet(me,t)))return 'other'
  for(const k of [-1,1])for(const d of [m.f,0,-m.b])if(roadGap(...pt(x,z,yaw,k*m.w,d))<.05)return 'road'
  const f=(k,d)=>{const [a,b]=pt(x,z,yaw,k,d);return ph.footing(new V(a,2.15,b))}
  const g=[f(0,0),f(0,m.f-.3),f(0,-m.b+.3),f(-m.w-.45,0),f(-m.side-.02,m.at),f(m.w+.1,-m.b+.4),f(-m.w-.1,-m.b+.4)]
  if(id==='cng')g.push(f(m.side,m.at))
  // Where parking.js will look before it puts one there, and a hand's breadth round it.
  else for(const [k,d] of [[0,.66],[0,-.66],[-.82,0],[0,0],[.5,-.66],[-.5,-.66]])for(const [u,v] of [[0,0],[.06,0],[-.06,0],[0,.06],[0,-.06]])g.push(f(k+u,d+v))
  if(g.some(q=>!q))return 'floor'
  const y=g.map(q=>q.y);if(Math.max(...y)-Math.min(...y)>.11||Math.min(...y)<1.84||Math.max(...y)>2.38)return 'slope'
  const q=new Q().setFromAxisAngle(up,yaw),[bx,bz]=pt(x,z,yaw,0,(m.f-m.b)/2)
  if(ph.world.intersectionWithShape(new V(bx,y[0]+.95,bz),q,new R.Cuboid(m.w+.1,.72,(m.f+m.b)/2+.12)))return 'touch'
  // Out to the road: forward a little, then to the nearest way out.
  const path=[pt(x,z,yaw,0,.6),pt(x,z,yaw,0,2.2)]
  if(out&&roadGap(x,z)>1.6)path.push(out[0],out[1])
  for(let i=1;i<path.length;i++){const [ax,az]=path[i-1],[cx,cz]=path[i],l=Math.hypot(cx-ax,cz-az),yw=Math.atan2(cx-ax,cz-az);for(let d=0;d<=l;d+=.3){const px=ax+(cx-ax)*d/l,pz=az+(cz-az)*d/l;if(ph.world.intersectionWithShape(new V(px,y[0]+.95,pz),new Q().setFromAxisAngle(up,yw),new R.Cuboid(m.w,.6,.5)))return 'way'}}
  return y[0]
 }
 for(const w of want){
  const [x0,z0]=w.tries[0];s.p.set(x0+5,2.6,z0+5);ph.place();go(30)
  roads=w.roads;let hit=null;const why={}
  const shifts=[];for(let a=-w.reach;a<=w.reach+.01;a+=.3)for(let b=-w.reach;b<=w.reach+.01;b+=.3)shifts.push([a,b]);shifts.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))
  for(const [x,z,yaw] of w.tries){for(const [a,b] of shifts){const r=check(w.id,x+a,z+b,yaw,w.out);if(typeof r==='number'){hit={x:x+a,z:z+b,yaw,y:r};break}why[r]=(why[r]||0)+1}if(hit)break}
  if(!hit){missed[w.place+' '+w.id]=why;continue}
  taken.push({...hit,...size(w.id)});result.push([w.id,w.place,+hit.x.toFixed(2),+hit.z.toFixed(2),+hit.yaw.toFixed(3)])
 }
 return {result,missed}
},{want:want.map(w=>({...w,roads:near(w.tries[0][0],w.tries[0][1])}))})
await browser.close()
fs.writeFileSync(new URL('spots.json',import.meta.url),'[\n'+found.result.map(r=>' '+JSON.stringify(r)).join(',\n')+'\n]\n')
console.log(found.result.length,'of',want.length,'placed');console.log(JSON.stringify(found.missed))
