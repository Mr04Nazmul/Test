// The village before the game: one flight over Rupnagar, set to the spoken
// greeting, that comes down behind the player and hands him over without a cut.
import * as T from 'three'
import soundURL from './opening.mp3?url'
import './opening.css'
const {lerp,clamp}=T.MathUtils,ease=t=>t*t*(3-2*t)
// From, until, first and last view: eye, target, field of view.
const flight=[
 [0,2.37,[242,1.5,34,242,4.2,100,52],[242,3.4,56,242,4,110,50]],            // river
 [2.37,3.7,[96,5,372,110,3,415,52],[104,8.5,392,118,2,435,52]],             // paddies
 [3.7,5,[-92,17,92,-139,9,44,46],[-88,22,66,-140,8.5,44,44]],               // mosque
 [5,6.4,[-12.95,3.62,95.7,-13.95,3.32,93,34],[-13.3,3.55,94.95,-14.2,3.22,93,30]], // tea stall
 [6.4,7.33,[-300,17.5,335,-303,3,297,50],[-296,20,331,-301,3,295,50]],      // homes
 [7.33,8.27,[-49,6.6,-106.5,-16,.8,-131,52],[-45.5,9,-109.5,-13,0,-134,52]], // pond
 [8.27,9.23,[104,14,-215,105,5,-266,50],[105,9,-234,105,6,-266,50]]         // school
]
const DOWN=9.23,LANDED=12.58,END=12.9
export function opening({cam,game,dawn,stream}){
 const {s,ph,people}=game,V=T.Vector3
 const screen=document.createElement('div');screen.id='opening'
 screen.innerHTML='<p>গ্রাম জাগছে…</p><small hidden>🔊 শব্দের জন্য একবার ছুঁয়ে দিন</small><button type="button">বাদ দিন ›</button><button type="button" class="sound"></button>'
 const [text,hint,skip,sound]=screen.children
 screen.classList.add('covered')
 document.body.classList.add('opening');document.body.append(screen)
 const voice=new Audio();voice.preload='auto'
 // Sound on or off, kept for the next time. Off, the voice runs on silently.
 const KEY='rupnagar-intro-sound';let quiet=false
 try{quiet=localStorage.getItem(KEY)==='off'}catch{}
 function mark(){voice.muted=quiet;s.hush=quiet?0:.12;if(quiet)hint.hidden=true;sound.textContent=quiet?'🔇 শব্দ বন্ধ':'🔊 শব্দ চালু';sound.setAttribute('aria-pressed',String(!quiet))}
 sound.onclick=e=>{e.stopPropagation();if(over)return;quiet=!quiet;try{localStorage.setItem(KEY,quiet?'off':'on')}catch{}mark();speak()}
 // Held in memory, so it can start at any word whatever the server allows.
 fetch(soundURL).then(r=>r.ok?r.blob():Promise.reject(r.status)).then(b=>{voice.src=URL.createObjectURL(b);speak()})
  .catch(()=>{voice.src=soundURL;speak()})
 let t=0,warm=0,running=false,over=false,shot=-1,after=0
 const hidden=new Set(),frustum=new T.Frustum(),matrix=new T.Matrix4(),box=new T.Sphere(new V(),1.4)
 // Sound needs a touch in most browsers. Without one the flight goes on, and
 // the first touch or key brings the voice in at the right word.
 function speak(){
  if(over||!running||!voice.src||!voice.paused)return
  try{voice.currentTime=Math.min(t,END)}catch{}
  voice.play()?.then(()=>{hint.hidden=true;if(over)voice.pause()}).catch(()=>{if(!over&&!quiet)hint.hidden=false})
 }
 function key(e){
  if(over)return
  e.stopImmediatePropagation()
  if(e.code==='Escape')finish();else speak()
 }
 window.addEventListener('keydown',key,true)
 for(const n of ['pointerup','touchend'])screen.addEventListener(n,speak)
 skip.onclick=e=>{e.stopPropagation();finish()}
 function finish(){
  if(over)return
  over=true;running=false
  window.removeEventListener('keydown',key,true)
  if(t<END-.5)voice.pause()
  screen.classList.add('gone');setTimeout(()=>screen.remove(),500)
  setTimeout(()=>{if(voice.src.startsWith('blob:'))URL.revokeObjectURL(voice.src)},3000)
  document.body.classList.remove('opening')
 }
 function look([x,y,z,a,b,c,fov]){
  cam.position.set(x,y,z);cam.up.set(0,1,0);cam.near=.08
  // Narrow screens keep the width of the picture.
  cam.fov=cam.aspect<1.5?Math.min(80,2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(fov/2))*1.5/cam.aspect))):fov
  cam.lookAt(a,b,c);cam.updateProjectionMatrix()
 }
 const frame=(i,u)=>{const [,,a,b]=flight[i];look(a.map((v,k)=>lerp(v,b[k],u)))}
 // The game has already placed its own camera for this frame. Start high along
 // the way he looks and close in on exactly that view.
 function descend(time){
  const u=ease(clamp((time-DOWN)/(LANDED-DOWN),0,1)),v=(1-u)**1.7
  if(v<1e-4)return
  const eye=cam.position.clone(),ahead=cam.getWorldDirection(new V()),fov=cam.fov
  const flat=new V(ahead.x,0,ahead.z).normalize(),reach=eye.distanceTo(s.p)+6
  const aim=eye.clone().addScaledVector(ahead,reach).addScaledVector(flat,25*v);aim.y-=2*v
  eye.addScaledVector(flat,-75*v);eye.y+=42*v
  // At the usual start the flight follows the middle of the market road.
  if(Math.abs(s.p.x+32)<9&&Math.abs(s.p.z-97.1)<5&&Math.abs(flat.x)>.9)eye.z=lerp(eye.z,99.5,Math.min(1,v*4))
  const near=cam.near
  cam.position.copy(eye);cam.lookAt(aim);cam.near=near;cam.fov=lerp(fov,cam.aspect<1?fov:48,Math.min(1,v));cam.updateProjectionMatrix()
 }
 // Only the village and Najmul. The others return once they are out of view.
 function others(){
  for(const a of people.residents)if(a.model){
   if(!over){a.model.visible=false;hidden.add(a.model);continue}
   if(!hidden.has(a.model))continue
   box.center.copy(a.model.position).y+=.9
   if(after>4||!frustum.intersectsSphere(box)){a.model.visible=true;hidden.delete(a.model)}
  }
 }
 dawn.hold=true
 // The village itself stays low under the voice.
 mark()
 return {
  get active(){return !over||hidden.size>0||after<1.5},
  get holding(){return !over},
  get time(){return t},
  finish,
  update(dt){
   if(over){
    after+=dt;s.hush=Math.min(1,(quiet?0:.12)+after*.6);cam.updateMatrixWorld();frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    others();return
   }
   others()
   if(!running){
    // Behind the cover every place is drawn once, so nothing loads mid-flight.
    if(warm<flight.length*2){const i=warm>>1;frame(i,warm%2);warm++;return}
    frame(0,0)
    if(warm++<flight.length*2+2)return
    running=true;screen.classList.remove('covered');text.remove();speak()
   }else{
    t+=dt
    // The voice is the clock. A slow phone drops frames, never the words.
    if(!voice.paused&&!voice.ended&&Math.abs(voice.currentTime-t)>.12)t=voice.currentTime
   }
   if(t>=LANDED&&dawn.hold)dawn.release()
   if(t>=END){finish();return}
   if(t>=DOWN){descend(t);return}
   const i=flight.findIndex(f=>t<f[1]),[a,b]=flight[i]
   frame(i,(t-a)/(b-a))
   if(i!==shot){shot=i;cam.updateMatrixWorld();stream(cam)}
  }
 }
}
