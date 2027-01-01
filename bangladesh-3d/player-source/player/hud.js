import {second,asset} from '../cast.js'
import {roads,line,sites,ponds,fields,outer,LIMIT} from '../land.js'
import {review} from './capture'
import {createElement,Heart,Zap,Coins,Sprout,Settings,Backpack,BookOpen,Map as Atlas,Users,Store,ChevronsUp,ArrowUpFromDot,PersonStanding,ArrowDownToLine,ArrowLeftRight,Undo2,Armchair,Hand,MessagesSquare,Eye,Camera,ChevronLeft,ChevronRight,ChevronUp,Target,Pickaxe,Wheat,GlassWater,CupSoda,Fish,Smartphone,Apple,Utensils,Brush,ShoppingBag,Plus,Minus,X,Footprints,Bike} from 'lucide'
import {setHour} from '../sky'
import {river} from '../world.js'
import layout from '../layout.json'
import {label,items} from './controller'
import './hud.css'
import {buttons,key,say,thumb} from './touch'
import {driveBar} from './drivebar.js'
const icons={hoe:Pickaxe,seed:Sprout,can:CupSoda,rice:Utensils,water:GlassWater,fish:Fish,rod:Fish,book:BookOpen,phone:Smartphone,fruit:Apple,tea:CupSoda,crop:Wheat,broom:Brush}
const icon=(i,size=26)=>createElement(i,{width:size,height:size,'stroke-width':2}).outerHTML
const actions={ground:'মাটিতে বসুন',bed:'বিছানায় বসুন',chair:'টুলে বসুন',bench:'বেঞ্চে বসুন',stand:'উঠুন',lie:'শুয়ে ঘুমান',wake:'জাগুন',wash:'হাত ধোয়া',pickup:'বাক্স তুলুন',drop:'বাক্স নামান',hoe:'মাটি খুঁড়ুন',sow:'বীজ বুনুন',waterCrop:'পানি দিন',harvest:'ফসল তুলুন',sell:'ফসল বিক্রি +৳৬০',buy:'চাল, পানি ও বীজ ৳২৫',fish:'মাছ ধরুন',rice:'ভাত খান',fruit:'ফল খান',tea:'চা পান',water:'পানি পান',sweep:'ঝাড়ু দিন',phone:'ফোন',read:'বই পড়ুন',wave:'সালাম',nod:'হ্যাঁ',shake:'না',laugh:'হাসি',happy:'খুশি',sad:'মন খারাপ',angry:'রাগ',fear:'ভয়',surprise:'অবাক',tired:'ক্লান্ত',pain:'ব্যথা',cry:'কান্না',yawn:'হাই',talk:'অডিও পরীক্ষা',cancel:'বাতিল',door:'দরজা'}
const {min,max,cos,sin,PI}=Math
const Fist=['svg',Bike[1],[['path',{d:'M6 11V7.5a1.6 1.6 0 0 1 3.2 0V6.3a1.6 1.6 0 0 1 3.2 0v.5a1.6 1.6 0 0 1 3.2 0v1a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1.2A6.4 6.4 0 0 1 5 13.6V12a1.6 1.6 0 0 1 1.6-1.6H11a1.5 1.5 0 0 1 0 3H9'}],['path',{d:'M9.2 7.5v2.9M12.4 7v3.6M15.6 7.5v3.5'}]]]
// The way into a car: its door, with the window and the handle.
const CarDoor=['svg',Bike[1],[['path',{d:'M4 21V11.5L11 3h9v18Z'}],['path',{d:'M7.6 11.5 12.2 6H17v5.5Z'}],['path',{d:'M14 15h3'}]]]
const btn=(k,i,t='',size=28)=>'<button data-k="'+k+'" aria-label="'+k+'">'+(i?icon(i,size):'')+t+'</button>'
const tasks=['মাটি খুঁড়ুন','বীজ বুনুন','পানি দিন','ফসল তুলুন']
// The roads in short pieces, each with its frame, to leave out what is not in view.
const stretches=roads.flatMap(r=>{const p=line(r),out=[];for(let i=0;i<p.length-1;i+=12){const pts=p.slice(i,i+13),x=pts.map(a=>a[0]),z=pts.map(a=>a[1]);out.push({pts,width:r.width,box:[min(...x)-8,min(...z)-8,max(...x)+8,max(...z)+8]})}return out})
const shore=Array.from({length:2*LIMIT/20+1},(_,i)=>i*20-LIMIT)
const marks=[...layout.zones.map(([n,x,z],i)=>[n,x,z,['🏠','🏪','🕌','🏫','🏫','✚','🏛','🌉','🌳','🌾'][i]]),['Farm',0,0,'🌱'],...outer.zones]
const ground={}
function land(ctx,x,z,half,scale){
 const sees=(a,b,c,d)=>c>x-half&&a<x+half&&d>z-half&&b<z+half
 for(let [a,b,c,d] of [...fields,...layout.orchards])if(sees(a,b,c,d)){ctx.fillStyle='#a7a348';ctx.fillRect(a,b,c-a,d-b)}
 ctx.fillStyle='#50899c';for(let [a,b,c,d] of ponds)if(sees(a-c,b-d,a+c,b+d)){ctx.beginPath();ctx.ellipse(a,b,c,d,0,0,7);ctx.fill()}
 ctx.strokeStyle='#50899c';ctx.lineWidth=40;ctx.beginPath();for(const v of shore)if(sees(-LIMIT,v-30,LIMIT,v+30))ctx.lineTo(river(v),v);ctx.stroke()
 ctx.strokeStyle='#d6bd88';for(const {pts,width:w,box} of stretches)if(sees(...box)){ctx.lineWidth=max(w,2/scale);ctx.beginPath();for(const a of pts)ctx.lineTo(...a);ctx.stroke()}
 for(let b of layout.buildings.concat(sites))if(sees(b.x-9,b.z-9,b.x+9,b.z+9)){ctx.fillStyle=(b.type||b.kind)==='home'?'#764533':'#9e4c28';ctx.fillRect(b.x-4,b.z-3,8,6)}
}
function map(canvas,s,large,patch){
 const ctx=canvas.getContext('2d'),width=canvas.width,r=width/2,scale=large?width/(2.1*LIMIT):width/144*s.mapScale
 ctx.fillStyle='#748343';ctx.fillRect(0,0,width,width)
 const x=large?0:s.p.x,z=large?0:s.p.z
 const half=r/scale*1.01,sees=(a,b,c,d)=>c>x-half&&a<x+half&&d>z-half&&b<z+half
 if(large){ctx.save();ctx.translate(r,r);ctx.scale(scale,scale);ctx.translate(-x,-z);land(ctx,x,z,half,scale)}
 else{
  // Fields, water, roads and roofs do not change: painted now and then for a wider
  // piece of land, and in between that picture is only moved.
  const g=ground,reach=half*1.7
  if(!g.c||g.scale!==scale||Math.max(Math.abs(x-g.x),Math.abs(z-g.z))>reach-half){
   g.c??=document.createElement('canvas');g.scale=scale;g.x=x;g.z=z;const n=g.c.width=g.c.height=Math.ceil(2*reach*scale),k=g.c.getContext('2d')
   k.fillStyle='#748343';k.fillRect(0,0,n,n);k.translate(n/2,n/2);k.scale(scale,scale);k.translate(-x,-z);land(k,x,z,reach,scale)
  }
  ctx.save();const n=g.c.width/2;ctx.drawImage(g.c,r-n+(g.x-x)*scale,r-n+(g.z-z)*scale)
 }
 ctx.restore();ctx.textAlign='center';ctx.textBaseline='middle'
 for(let [j,[n,a,b,sign]] of marks.entries()){
   if(n==='Farm'){a=patch.x;b=patch.z}
   if(!sees(a-30,b-30,a+30,b+30))continue
   ctx.font='bold '+(large?26:27)+'px sans-serif';ctx.fillStyle='#fff6df'
   ctx.fillText(large?String(j+1):sign,r+(a-x)*scale,r+(b-z)*scale)
 }
 // Where the story wants him.
 const aim=s.aim?.();if(aim){const u=(aim.x-x)*scale,v=(aim.z-z)*scale,l=Math.hypot(u,v),k=!large&&l>r-20?(r-20)/l:1;ctx.beginPath();ctx.arc(r+u*k,r+v*k,large?17:19,0,7);ctx.fillStyle='#ffcf2e';ctx.fill();ctx.strokeStyle='#4a3000';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#3a2400';ctx.font='900 24px sans-serif';ctx.fillText('M',r+u*k,r+v*k+1)}
 // The police after him, red and blue; and round what place they look for him.
 const law=s.law?.();if(law){
  if(law.around){ctx.beginPath();ctx.arc(r+(law.around.x-x)*scale,r+(law.around.z-z)*scale,20*scale,0,7);ctx.fillStyle='#4f8dff55';ctx.fill()}
  for(const [a,b] of law.at){const u=(a-x)*scale,v=(b-z)*scale,l=Math.hypot(u,v),k=!large&&l>r-14?(r-14)/l:1;ctx.beginPath();ctx.arc(r+u*k,r+v*k,large?7:9,0,7);ctx.fillStyle=law.red?'#ff4040':'#3f7dff';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.stroke()}
 }
 ctx.translate(r+(s.p.x-x)*scale,r+(s.p.z-z)*scale);ctx.rotate(s.yaw);ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(15,16);ctx.lineTo(0,9);ctx.lineTo(-15,16);ctx.closePath();ctx.strokeStyle='#43341d';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#ffda30';ctx.fill();ctx.resetTransform()
}
export function hud(s,c,canvas){
 document.body.classList.add('playing')
 const root=document.createElement('div');root.id='game';document.body.append(root)
 root.innerHTML=`<div class="status glass"><div class="avatar"></div><b>RUPNAGAR</b><small>Legends of Bengal</small><strong>Lv. ${s.level}</strong><div>${icon(Heart,19)}<span><i></i><em></em></span></div><div>${icon(Zap,19)}<span><i></i><em></em></span></div></div>
 <div class="heading glass"><div></div></div>
 <div class="coins">${btn('balance',Coins,'<b></b>')}${btn('resources',Sprout,'<b></b>')}${btn('settings',Settings)}</div>
 <div class="mini"><canvas width="300" height="300"></canvas>${btn('in',Plus)}${btn('out',Minus)}</div>
 <div class="tasks"><button data-k="tasks" class="glass">${icon(Target)}<b>বর্তমান কাজ</b><span></span>${icon(ChevronUp,19)}</button><div class="glass"></div></div>
 <div class="rail">${[['bag',Backpack,'ব্যাগ'],['quest',BookOpen,'কোয়েস্ট'],['map',Atlas,'ম্যাপ'],['character',Users,'চরিত্র'],['shop',Store,'দোকান']].map(([a,b,d])=>btn(a,b,'<small>'+d+'</small>',30)).join('')}</div>
 <div class="joy"><span>▲</span><span>▸</span><span>▼</span><span>◂</span><i></i></div>
 <div class="controls">${[['run',Footprints,'',50],['jump',ArrowUpFromDot,'লাফ'],['crouch',ArrowDownToLine,'নিচু'],['sit',Armchair,'বসুন'],['camera',Camera,'ক্যামেরা'],['look',Undo2,'পেছনে'],['interact',Hand,'ধরুন'],...(review?[['wave',Hand,'সালাম'],['strafe',ArrowLeftRight,'পাশে'],['board',CarDoor]]:[['talk',MessagesSquare,'কাজ']])].map(([k,i,t,n=25])=>btn(k,i,t&&'<small>'+t+'</small>',n)).join('')}${btn('punch',Fist,'<small>মারুন</small>',40)}</div>
 <div class="bar glass">${btn('prev',ChevronLeft)}${Array.from({length:5},(_,i)=>btn('slot'+i,null)).join('')}${btn('next',ChevronRight)}</div>
 <div class="stats glass"></div><div class="feedback"></div><div class="offers"></div><div class="panel glass" hidden></div>`
 const $=q=>root.querySelector(q),panel=$('.panel'),joy=$('.joy'),keys={},pointers=new Map(),input=c.input
 if(second)root.querySelector('.avatar').style.background="url('./henley-face.jpg') 50% 40% / 182% auto"
 else root.querySelector('.avatar').style.backgroundImage="url('./hero-face.jpg')"
 if(review){root.querySelectorAll('.tasks,.rail button:not([data-k=shop],[data-k=bag],[data-k=map]),.bar,.controls button:not([data-k=punch],[data-k=run],[data-k=jump],[data-k=crouch],[data-k=interact],[data-k=camera],[data-k=sit],[data-k=wave],[data-k=strafe],[data-k=board]),.coins button:not([data-k=settings],[data-k=balance])').forEach(el=>el.style.display='none')}
 let offered='',jid=null,jx=0,jy=0,run=null,runAt=0,keep=false,steered=false,look=null,scale=1,summary='',renderT=-1,mapT=-1,close=0
 // A phone being turned may tell its new size only some time after it said that
 // it has changed: the size is looked at again and again.
 let wide=0,high=0
 const fit=()=>{if(innerWidth!==wide||innerHeight!==high)config()}
 function config(){
  wide=innerWidth;high=innerHeight
  const portrait=innerWidth<innerHeight
  scale=min(innerWidth/(portrait?610:1280),innerHeight/(portrait?1000:720))
  root.classList.toggle('portrait',portrait)
  root.classList.toggle('lefty',s.left)
  Object.assign(root.style,{width:innerWidth/scale+'px',height:innerHeight/scale+'px',transform:'scale('+scale+')'})
  root.style.setProperty('--k',scale)
  // Never smaller than a thumb, whatever the size of the screen.
  root.style.setProperty('--b',max(64,47/scale)+'px');root.style.setProperty('--j',max(200,122/scale)+'px')
  root.style.setProperty('--sz',s.size);root.style.setProperty('--alpha',s.opacity)
 }
 const bar=driveBar(root,s,input)
 config();addEventListener('resize',config)
 const knob=joy.lastElementChild
 function rest(){jid=null;jx=jy=0;knob.style.transform=joy.style.translate='';joy.classList.remove('held')}
 function reset(){rest();bar.reset();run=look=null;keep=false;pointers.clear();aim.x=aim.y=aim.vx=aim.vy=0;want=null;for(let k in keys)delete keys[k]}
 // The stick. Its centre goes where the thumb comes down, and follows a thumb
 // that slides off the edge, so turning back answers at once.
 const base={x:0,y:0,r:1,home:null}
 function grab(e,here){
  joy.style.translate='';const q=joy.getBoundingClientRect(),home={x:q.left+q.width/2,y:q.top+q.height/2}
  Object.assign(base,home,{r:q.width/2,home});jid=e.pointerId;joy.classList.add('held')
  if(here){base.x=Tclamp(e.clientX,base.r*.8,innerWidth-base.r*.8);base.y=Tclamp(e.clientY,base.r*.8,innerHeight-base.r*.8)}
  move(e)
 }
 function move(e){
  let dx=e.clientX-base.x,dy=e.clientY-base.y;const l=Math.hypot(dx,dy),far=base.r*1.3
  if(l>far){base.x+=dx*(1-far/l);base.y+=dy*(1-far/l);dx*=far/l;dy*=far/l}
  joy.style.translate=(base.x-base.home.x)/scale/s.size+'px '+(base.y-base.home.y)/scale/s.size+'px'
  let x=dx/base.r,y=-dy/base.r;const d=Math.hypot(x,y),k=1/max(1,d)
  knob.style.transform='translate('+x*k*82+'%,'+(-y*k*82)+'%)'
  // A thumb resting on the middle is not a step.
  const live=Tclamp((min(1,d)-.1)/.9,0,1)/max(d,1e-6)
  jx=x*live;jy=y*live
 }
 joy.onpointerdown=e=>{if(jid!==null)return;joy.setPointerCapture(e.pointerId);grab(e)}
 joy.onpointermove=e=>{if(jid===e.pointerId)move(e)}
 joy.onpointercancel=joy.onlostpointercapture=joy.onpointerup=e=>{if(jid===e.pointerId)rest()}
 const stick=e=>jid===null&&!s.drive&&e.pointerType!=='mouse'&&e.clientY>innerHeight*.4&&(s.left?innerWidth-e.clientX:e.clientX)<innerWidth*.38
 // Turning the view. The hand moves in jumps from one touch report to the next;
 // the view glides through them, and runs on a little when the finger leaves.
 const aim={x:0,y:0,vx:0,vy:0,t:0},on=new Set()
 function turn(dx,dy,t){
  const x=dx*.0055*s.sensitivity,y=dy*.004*s.sensitivity,dt=Tclamp((t-aim.t)/1000,.004,.05)
  aim.x+=x;aim.y+=y;aim.vx+=(x/dt-aim.vx)*.35;aim.vy+=(y/dt-aim.vy)*.35;aim.t=t
 }
 // A finger that holds a button also turns the view, so he can be steered while running.
 function drag(b){
  let id=null,x=0,y=0,free=false
  b.addEventListener('pointerdown',e=>{if(id!==null)return;id=e.pointerId;x=e.clientX;y=e.clientY;free=false;b.setPointerCapture(id);on.add(b);aim.vx=aim.vy=0})
  b.addEventListener('pointermove',e=>{
   if(id!==e.pointerId)return
   if(!free&&Math.hypot(e.clientX-x,e.clientY-y)<9)return
   if(free)turn(e.clientX-x,e.clientY-y,e.timeStamp)
   free=true;x=e.clientX;y=e.clientY
  })
  for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,e=>{if(id===e.pointerId){id=null;on.delete(b)}})
 }
 for(let id of ['run','look']){
  const b=$('[data-k='+id+']');b.dataset.hold=''
  b.addEventListener('pointerdown',e=>{if(e.button)return;b.setPointerCapture(e.pointerId);if(id==='run'){run=e.pointerId;runAt=e.timeStamp}else look=e.pointerId})
  for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,e=>{if(id==='run'){if(run===e.pointerId){run=null;keep=!keep&&n==='pointerup'&&e.timeStamp-runAt<350;steered=false}}else if(look===e.pointerId)look=null})
 }
 {
  // One button for all of it. Each press is the next blow of the row - fists, then the
  // foot, now and then a push; held down, the arms go up and stay up until it is let go.
  // Pressed just as a blow is coming he slips it and hits back.
  const b=$('[data-k=punch]'),ROW=['punch','punch','kick','punch','punch','punch','kick','shove'];b.dataset.hold='';let id=null,n=0,at=-9,timer=0,up=false
  const strike=()=>{if(s.t-at>1.1)n=0;at=s.t;if(c.threat?.())return press('guard');press(ROW[n++%ROW.length])}
  const off=()=>{clearTimeout(timer);if(up){up=false;if(want?.id==='guard')want=null}c.unguard()}
  b.addEventListener('pointerdown',e=>{if(e.button||id!==null)return;id=e.pointerId;b.setPointerCapture(id);strike();clearTimeout(timer);timer=setTimeout(()=>{if(id!==null){up=true;press('guard')}},320)})
  for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,e=>{if(id===e.pointerId){id=null;off()}})
 }
 for(const k of ['run','jump','crouch','punch'])drag($('[data-k='+k+']'))
 canvas.onpointerdown=e=>{
  if(!panel.hidden){panel.hidden=true;return}
  canvas.setPointerCapture(e.pointerId)
  if(stick(e))return grab(e,true)
  // One finger turns the view. A second one changes nothing: there is no zoom.
  if(!pointers.size)pointers.set(e.pointerId,[e.clientX,e.clientY]);aim.vx=aim.vy=0
 }
 canvas.onpointermove=e=>{
  if(jid===e.pointerId)return move(e)
  let a=pointers.get(e.pointerId);if(!a)return
  const x=e.clientX,y=e.clientY
  turn(x-a[0],y-a[1],e.timeStamp)
  a[0]=x;a[1]=y
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(jid===e.pointerId)rest();pointers.delete(e.pointerId)}
 canvas.onwheel=null
 function list(ids){return ids.map(id=>btn('do-'+id,null,actions[id])).join('')}
 function show(name,text){
  reset();if(name===null){panel.hidden=true;return}
  panel.hidden=false
  panel.innerHTML='<div class="panelhead"><b>'+name+'</b>'+btn('close',X)+'</div>'+text
 }
 function interact(){
  if(s.action)return c.act('cancel')
  if(s.carry)return c.act('drop')
  const t=c.nearby()[0]
  if(!t)return c.tell('কাছে কোনো বস্তু নেই')
  if(t.id==='shop')return click('shop')
  c.act(({plot:c.plantIDs[s.plot],pump:'wash',box:'pickup',shore:'fish'})[t.id]||t.id)
 }
 c.openShop=k=>c.life.menu(k,show)
 // A press that comes a moment too early is kept until he can do it. If he
 // still cannot, he says why.
 let want=null
 const patience={jump:.45,crouch:.4,punch:.35,kick:.35,shove:.35,guard:.3,ground:.7,wave:.4}
 function press(id){
  want=null
  if(!c.act(id))want={id,until:s.t+(patience[id]??1.2)}
 }
 function retry(){
  if(!want)return
  if(c.act(want.id))want=null
  else if(s.t>=want.until){const why=c.why?.(want.id);if(why)c.tell(why);want=null}
 }
 function click(k){
  if(s.visit)return
  if(k==='board')return c.board?.()?.go()
  if(k.startsWith('life:'))return c.openShop(k.slice(5))
  if(k.startsWith('hour-')){setHour(+k.slice(5));panel.hidden=true;return}
  if(k.startsWith('offer-'))return c.life.tasks.choose(k.slice(6))
  if(k==='interact'&&c.life.tasks.list.length)return c.life.tasks.choose()
  if(k==='shop'||k==='balance'||k==='interact'&&c.life.near())return c.openShop('list')
  if(review&&k==='bag')return c.openShop('pack')
  if(review&&!['camera','settings','save','left','exit','close','in','out','jump','crouch','map','shove','punch','kick','guard'].includes(k)){
   if(k==='sit')press('ground');else if(k==='wave')press(k);else if(k==='strafe')c.act(k)
   else if(k.startsWith('do-')){panel.hidden=true;press(k.slice(3))}
   return
  }
  const item=s.slots[s.slot],near=c.nearby()
  if(k.startsWith('do-')){panel.hidden=true;c.act(k.slice(3));return}
  if(k.startsWith('equip-')){s.slots[s.slot]=k.slice(6);panel.hidden=true;return}
  if(k.startsWith('slot')){let n=+k.slice(4);if(n===s.slot)click('use');else s.slot=n;return}
  switch(k){
   case 'camera':s.first=!s.first;c.tell(s.first?'Character View':'Third Person View');break
   case 'close':panel.hidden=true;break
   case 'in':case 'out':s.mapScale=Tclamp(s.mapScale*(k==='in'?1.5:1/1.5),.25,6);break
   case 'guard':break
   case 'punch':case 'kick':case 'shove':case 'jump':case 'crouch':press(k);break
   case 'prev':case 'next':s.slot=(s.slot+(k==='next'?1:4))%5;break
   case 'interact':interact();break
   case 'use':{
    const id=({seed:'sow',can:'waterCrop',rod:'fish',book:'read',broom:'sweep',hoe:s.plot===3?'harvest':'hoe'})[item]||item
    if(['crop','fish'].includes(item))click('bag');else c.act(id)
    break
   }
   case 'sit':show('বিশ্রাম',list(s.sleep?['wake']:s.seat?['stand',...(['bed','ground'].includes(s.seat)?['lie']:[])]:['ground',...near.filter(t=>['chair','bed','bench'].includes(t.id)).map(t=>t.id)]));break
   case 'talk':show('কথা ও অভিব্যক্তি',list(['wave','nod','shake','laugh','happy','sad','cry','fear','angry','surprise','tired','pain','yawn'])+'<p>Audio test · synthetic tones or select your own recording</p><input aria-label="Audio" type="file" accept="audio/*">'+list(['talk']));$('input').onchange=e=>{if(e.target.files[0])c.a.input(e.target.files[0])};break
   case 'tasks':$('.tasks div').hidden=!$('.tasks div').hidden;break
   case 'map':show('রূপনগর','<canvas width="900" height="900"></canvas><p>'+marks.map(([n],i)=>(i+1)+' '+n).join(' · ')+'</p>');map($('.panel canvas'),s,true,c.patch);break
   case 'character':show('চরিত্র · একজন',Object.keys({health:1,energy:1,stamina:1,hunger:1,thirst:1,hygiene:1,fatigue:1,mood:1,injury:1}).map(n=>'<label>'+n+' <meter max="100" value="'+s[n]+'"></meter> '+Math.round(s[n])+'</label>').join(''));break
   case 'resources':case 'bag':show('ব্যাগ · Slot '+(s.slot+1),items.map(n=>btn('equip-'+n,icons[n],label[n]+' × '+s.bag[n],18)).join('')+'<p>Select an item to equip it. Tap the highlighted slot to use.</p>');break
   case 'quest':show('কাজ · Preview','<p>বাজারের পাশে 🌱 চিহ্নিত জমিতে যান। হাত বোতামে মাটি খুঁড়ুন, বীজ বুনুন, পানি দিন ও ফসল তুলুন।</p><p>Next · '+tasks[s.plot]+'<br>Work steps · '+s.done+'</p><p>Story quests unavailable</p>');break
   case 'settings':show('Settings','<p>দিনের সময় '+[['সকাল',.84],['দুপুর',.05],['সন্ধ্যা',.37],['রাত',.53]].map(([n,t])=>'<button data-k="hour-'+t+'">'+n+'</button>').join('')+'</p><label>Graphics <select name="quality">'+window.terrainQuality.quality.map((n,i)=>'<option value="'+i+'" '+(window.terrainQuality.current===i?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+[['sensitivity',.3,2.4],['size',.73,1.15],['opacity',.45,1],['volume',0,1]].map(([n,l,h])=>'<label>'+n+'<input type="range" name="'+n+'" value="'+s[n]+'" min="'+l+'" max="'+h+'" step=".01"></label>').join('')+btn('left',null,s.left?'Right handed':'Left handed')+btn('save',null,'Save')+btn('exit',null,'Exit to viewer'));panel.oninput=e=>{if(e.target.name==='quality')window.terrainQuality.set(+e.target.value);if(e.target.type==='range'){s[e.target.name]=+e.target.value;config()}};break
   case 'left':s.left=!s.left;config();click('settings');break
   case 'save':c.save();panel.hidden=true;c.tell('Saved');break
   case 'exit':c.save();location.assign('./');break
  }
 }
 buttons()
 root.onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(k)click(k)}
 window.onkeydown=e=>{
  keys[e.code]=true
  if(e.repeat)return
  const k=({KeyJ:'shove',KeyP:'punch',KeyK:'kick',KeyE:'interact',KeyC:'crouch',KeyV:'camera',KeyB:'bag',KeyM:'map',KeyT:'talk',KeyF:'sit',KeyX:'strafe',KeyH:'do-greet',Space:'jump',Escape:'close',KeyQ:'use'})[e.code]
  if(e.code==='KeyL')press('guard')
  if(k)click(k);if(/^Digit[1-5]$/.test(e.code))s.slot=+e.code.at(-1)-1
 }
 window.onkeyup=e=>{keys[e.code]=false;if(e.code==='KeyL')c.unguard()}
 window.addEventListener('blur',reset)
 matchMedia('(orientation: portrait)').addEventListener('change',reset)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
 // A phone lets sound start when the finger leaves the glass, not when it lands.
 for(const n of ['pointerdown','pointerup','touchend'])window.addEventListener(n,c.a.resume)
 window.addEventListener('keydown',c.a.resume)
 function read(dt=1/60){
  input.x=jx+(+!!keys.KeyD)-(+!!keys.KeyA);input.y=jy+(+!!keys.KeyW)-(+!!keys.KeyS)
  // The shoe button alone is enough: without the stick he runs where one looks.
  // Held, he runs until it is let go. Tapped, he runs on until the next tap, or
  // until the stick that steered him is let go.
  if(keep){if(jid!==null&&(jx||jy))steered=true;else if(steered&&jid===null)keep=false}
  const shoe=run!==null||keep
  if(shoe&&!input.x&&!input.y)input.y=1
  input.analog=jid!==null;input.run=shoe||keys.ShiftLeft||keys.ShiftRight;input.slow=keys.ControlLeft
  if(s.drive&&jid!==null)rest()
  bar.read(dt)
  s.look=look!==null
  const near=1-Math.exp(-dt*32),x=aim.x*near,y=aim.y*near;aim.x-=x;aim.y-=y
  s.yaw+=x;if(y)s.pitch=Tclamp(s.pitch+y,-.54,1.11)
  if(performance.now()-aim.t>28){
   // Off the glass: what is left of the swing.
   const still=pointers.size||on.size
   if(!still){s.yaw+=aim.vx*dt*.55;s.pitch=Tclamp(s.pitch+aim.vy*dt*.55,-.54,1.11)}
   const slow=Math.exp(-dt*(still?40:9));aim.vx*=slow;aim.vy*=slow
   if(Math.hypot(aim.vx,aim.vy)<.02)aim.vx=aim.vy=0
  }
  if(keys.ArrowLeft)s.yaw-=2.16*dt;if(keys.ArrowRight)s.yaw+=2.16*dt
  retry()
 }
 const vehicleStats=new URLSearchParams(location.search).has("transport")
 let frameStart=0,frames=0
 const blows=['punch'].map(k=>$('[data-k='+k+']')),lamps=Object.fromEntries(['interact','crouch','sit','strafe','camera'].map(k=>[k,$('[data-k='+k+']')])),boardKey=$('[data-k=board]'),feedback=$('.feedback'),viewName=$('[data-k=camera] small'),chart=$('.mini canvas'),compass=$('.heading div'),aimed=$('.tasks div')
 const lamp=(k,on)=>{const b=lamps[k];if(b&&b.classList.contains('lit')!==!!on)b.classList.toggle('lit',!!on)}
 // The whole compass once; turning only slides it.
 compass.innerHTML=Array.from({length:49},(_,i)=>{const j=i-12,n=(j%24+24)%24;return '<span style="left:'+(50+j*15*.59)+'%">'+(['N','NE','E','SE','S','SW','W','NW'][n/3]||n*15)+'</span>'}).join('')
 function paint(){
  fit()
  // They stay a moment after the last chance, so they do not flicker.
  if(c.canStrike())close=s.t+.8
  const nearby=!s.custody&&s.t<close
  for(const b of blows)if(b.hidden===nearby)b.hidden=!nearby
  const now=performance.now();if(!frameStart)frameStart=now;else frames++
  if(now-frameStart>650&&!vehicleStats){
   const ms=(now-frameStart)/frames
   $('.stats').textContent='▂▅▇  '+ms.toFixed(1)+' ms | FPS '+(1000/ms).toFixed(1)
   frames=0;frameStart=now
  }
  if(s.t-renderT<.06)return
  renderT=s.t
  const near=c.nearby()[0]
  const value=s.action?actions[s.action.id]+' · '+Math.floor(100*s.action.elapsed/s.action.duration)+'% ×':s.carry?'বাক্স নামান':near?({door:near.d?.open?'দরজা বন্ধ':'দরজা খুলুন',plot:tasks[s.plot],shop:'দোকান',box:'বাক্স তুলুন',pump:'হাত ধোয়া',shore:'মাছ ধরুন'})[near.id]||actions[near.id]:''
  const offers=c.life.tasks.list,shop=offers.length>0,sign=panel.hidden?offers.map(o=>o.id+o.label).join('|'):''
  if(sign!==offered){offered=sign;const box=$('.offers');box.innerHTML=sign?offers.map((o,i)=>'<button data-k="offer-'+o.id+'">'+(!thumb&&!i?'<small>E</small>':'')+o.label+'</button>').join(''):''}
  say(feedback,s.message||(review?'':value))
  lamp('interact',review?shop:value);const grab=shop&&!nearby;if(review&&lamps.interact.hidden===grab)lamps.interact.hidden=!grab // the punch button has its place
  if(boardKey){
   const b=panel.hidden&&!s.custody?c.board?.():null;if(boardKey.hidden===!!b)boardKey.hidden=!b
   if(b){const l=b.going?'বাতিল':b.down?'তুলে চালান':'চালান';if(boardKey.door!==b.door||boardKey.word!==l){boardKey.door=b.door;boardKey.word=l;boardKey.innerHTML=icon(b.door?CarDoor:Bike)+'<small>'+l+'</small>';boardKey.ariaLabel=l}boardKey.classList.toggle('lit',b.going)}
  }
  lamp('crouch',c.crouched);lamp('sit',s.rest||s.seat||s.seek);lamp('strafe',s.strafe);say(viewName,s.first?'Character':'3rd Person')
  const heading=((s.yaw*180/PI)%360+360)%360
  compass.style.transform='translateX('+(-heading*.59).toFixed(2)+'%)'
  if(s.t-mapT>.1){mapT=s.t;map(chart,s,false,c.patch)}
  if(!review)say(aimed,'□  '+tasks[s.plot]+' · 🌱 '+Math.round(Math.hypot(c.patch.x-s.p.x,c.patch.z-s.p.z))+' m')
  const change=JSON.stringify([s.slot,s.slots,s.bag,s.money,s.plot,Math.round(s.health),Math.round(s.energy),Math.round(s.stamina)])
  if(change===summary)return;summary=change
  $('.coins b').textContent='৳ '+(s.money===Infinity?'∞':s.money);$('[data-k=resources] b').textContent=s.bag.crop
  root.querySelectorAll('.status i').forEach((e,i)=>{let n=Math.round(i?s.energy:s.health);e.style.width=n+'%';e.nextElementSibling.textContent=n+'/100'})
  $('[data-k=run]').style.setProperty('--st',s.stamina*3.6+'deg');$('[data-k=run]').classList.toggle('lit',keep)
  $('.tasks span').textContent='('+(s.plot+1)+'/4)'
  s.slots.forEach((n,i)=>{const b=$('[data-k=slot'+i+']');b.classList.toggle('selected',s.slot===i);b.innerHTML='<small>'+(i+1)+'</small>'+icon(icons[n],36)+'<em>'+s.bag[n]+'</em>'})
 }
 return {read,paint,click,reset}
}
function Tclamp(n,a,b){return Math.max(a,Math.min(b,n))}
