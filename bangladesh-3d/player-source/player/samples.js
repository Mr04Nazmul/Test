import turn from './loops.json'
import packs from './voicepack.json'
// Recorded sounds: single ones with a place in the world, and loops that swell
// and fade. Everything goes through one volume and one limiter.
// Short ones must be there when they are wanted; loops are sent for on the way.
const FIRST=['birds','koel','doel','dove','bulbul','sparrow','crow','bell','splash','swim','paddle','sip','rooster','dog','duck','frog','owl','cow1','cow2','hen1','hen2','goat1','goat2','hit1','hit2','hit3',...['grass','soil','hard','wood'].flatMap(k=>[1,2,3,4,5].map(i=>k+i)),'wade1','wade2','wade3']
// What lives and goes on around him is kept far down, a twentieth of what it
// was. What people say and every vehicle keep their full voice.
export const QUIET=.05
const VEHICLE=/^(chain|cart|bell|start-car|siren|horn-.+|(bike|sport|cng|diesel|ev)\d|smash|crack)$/
export const share=name=>VEHICLE.test(name)?1:QUIET
export function samples(s){
 const kept={},beds={},live=new Set()
 let ctx,master,ear
 function start(context){
  ctx=context
  const limit=ctx.createDynamicsCompressor()
  limit.threshold.value=-9;limit.knee.value=6;limit.ratio.value=12;limit.attack.value=.004;limit.release.value=.2
  master=ctx.createGain();master.gain.value=0;master.connect(limit).connect(ctx.destination)
  FIRST.forEach(get);setTimeout(store,1500)
 }
 // The buffer if it is here; otherwise it is sent for.
 function get(name){
  if(kept[name]===undefined&&ctx){
   kept[name]=null
   fetch('./sound/'+name+'.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
    .then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).then(b=>kept[name]=b).catch(e=>console.warn('sound',name,e))
  }
  return kept[name]
 }
 // at: {x,y,z}, heard at full strength within `near` metres. Without it: at the ear.
 function once(name,{at,gain=1,rate=1,near=6,full=false}={}){
  const buffer=get(name)
  if(!buffer||ctx.state!=='running'||!s.volume||live.size>22)return false
  const n=ctx.createBufferSource(),g=ctx.createGain();let last=g
  n.buffer=buffer;n.playbackRate.value=rate;g.gain.value=gain*(full?1:share(name));n.connect(g)
  if(at){
   const p=last=ctx.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=near;p.rolloffFactor=1
   if(p.positionX){p.positionX.value=at.x;p.positionY.value=at.y;p.positionZ.value=at.z}else p.setPosition(at.x,at.y,at.z)
   g.connect(p)
  }
  last.connect(master);live.add(n);n.onended=()=>{live.delete(n);last.disconnect()}
  n.start();return true
 }
 // Somebody speaking: he walks about meanwhile, and what is not here yet may come
 // a moment late, but not when the moment has passed. Gives what ends it.
 const words=new Map(),raw=new Map(),where=new Map(Object.entries(packs).flatMap(([f,o])=>Object.entries(o).map(([n,at])=>[n,[f,...at]])))
 const load=u=>fetch(u).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
 // All that is said, kind of voice by kind of voice, comes over once and stays on
 // the phone: on a slow line a word that has to be sent for comes too late.
 let stored=false
 async function store(){
  if(stored)return;stored=true
  const box=await globalThis.caches?.open('rupnagar-voices').catch(()=>null),names=Object.keys(packs)
  try{for(const k of await box?.keys()||[])if(!names.some(n=>k.url.includes(n)))box.delete(k)}catch{}
  for(const f of names)for(let i=0;i<4;i++)try{
   const u='./voice/'+f+'.bin';let r=await box?.match(u)
   if(!r){r=await fetch(u);if(!r.ok)throw Error(r.status);try{await box?.put(u,r.clone())}catch{}}
   raw.set(f,await r.blob());break
  }catch(e){console.warn('voices',f,e.message);await new Promise(r=>setTimeout(r,3000*(i+1)))}
 }
 function fetch_(name){
  let w=words.get(name);if(w){words.delete(name);words.set(name,w);return w}
  const [f,o,n]=where.get(name)||[],have=raw.get(f)
  w=(have?have.slice(o,o+n).arrayBuffer():load('./voice/'+name+'.mp3')).then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).then(b=>{b.open=loudness(b);return b}).catch(e=>{words.delete(name);console.warn('voice',name,e);return null})
  words.set(name,w);if(words.size>70)words.delete(words.keys().next().value);return w
 }
 // How far the mouth is open, thirty times a second.
 function loudness(b){
  const d=b.getChannelData(0),n=Math.floor(b.sampleRate/30),out=new Float32Array(Math.ceil(d.length/n));let top=.001
  for(let i=0;i<out.length;i++){let x=0,c=0;for(let j=i*n;j<Math.min(d.length,(i+1)*n);j+=4){x+=d[j]*d[j];c++}top=Math.max(top,out[i]=Math.sqrt(x/(c||1)))}
  for(let i=0;i<out.length;i++)out[i]=Math.min(1,Math.pow(out[i]/top,.7)*1.15);return out
 }
 function speak(name,{at,gain=1,rate=1,done,late=3}){
  let n,p,g,over=false;const asked=performance.now(),end=()=>{if(over)return;over=true;done?.();if(n){try{g.gain.setTargetAtTime(0,ctx.currentTime,.03);n.stop(ctx.currentTime+.12)}catch{}}}
  fetch_(name).then(b=>{
   if(over)return;if(!b||ctx.state!=='running'||!s.volume||performance.now()-asked>late*1000){end();return}
   n=ctx.createBufferSource();g=ctx.createGain();p=ctx.createPanner();n.buffer=b;n.playbackRate.value=rate;g.gain.value=gain
   p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=4;p.rolloffFactor=1.1;put(p,at())
   const from=ctx.currentTime;end.open=()=>b.open[Math.floor((ctx.currentTime-from)*rate*30)]||0
   n.connect(g).connect(p).connect(master);n.onended=()=>{p.disconnect();if(!over){over=true;done?.()}};end.p=p;n.start()
  })
  return end
 }
 const put=(p,q)=>{if(p.positionX){p.positionX.value=q.x;p.positionY.value=q.y;p.positionZ.value=q.z}else p.setPosition(q.x,q.y,q.z)}
 const follow=(end,q)=>{if(end?.p)put(end.p,q)}
 // Call with the strength wanted now. Silent loops are taken down.
 function bed(name,gain,rate=1,at,soft=.25){
  let b=beds[name]
  if(!b){
   if(gain<.004)return
   const buffer=get(name);if(!buffer)return
   const n=ctx.createBufferSource(),g=ctx.createGain()
   n.buffer=buffer;n.loop=true;n.loopStart=.075;n.loopEnd=.075+turn[name]
   const side=at&&ctx.createStereoPanner?.();g.gain.value=0;n.connect(g)
   if(side)g.connect(side).connect(master);else g.connect(master)
   n.start(0,.075+Math.random()*turn[name]*.9)
   b=beds[name]={n,g,side,quiet:0}
  }
  b.g.gain.setTargetAtTime(gain*share(name),ctx.currentTime,soft);b.n.playbackRate.setTargetAtTime(rate,ctx.currentTime,Math.min(.12,soft))
  // From the side it lies on.
  if(b.side&&at&&ear){const x=at.x-ear[12],z=at.z-ear[14];b.side.pan.setTargetAtTime(.7*(x*ear[0]+z*ear[2])/(Math.hypot(x,z)+2.5),ctx.currentTime,.1)}
  if(gain>=.004)b.quiet=0;else b.quiet||=ctx.currentTime
 }
 // The ear is the camera.
 function hear(cam){
  if(!ctx)return
  for(const [name,b] of Object.entries(beds))if(b.quiet&&ctx.currentTime-b.quiet>2){b.n.stop();b.g.disconnect();b.side?.disconnect();delete beds[name]}
  master.gain.setTargetAtTime(s.volume*2.4*(s.hush??1),ctx.currentTime,.05)
  const l=ctx.listener,e=ear=cam.matrixWorld.elements
  if(l.positionX){
   l.positionX.value=e[12];l.positionY.value=e[13];l.positionZ.value=e[14]
   l.forwardX.value=-e[8];l.forwardY.value=-e[9];l.forwardZ.value=-e[10]
   l.upX.value=e[4];l.upY.value=e[5];l.upZ.value=e[6]
  }else{l.setPosition(e[12],e[13],e[14]);l.setOrientation(-e[8],-e[9],-e[10],e[4],e[5],e[6])}
 }
 return {start,once,speak,get stored(){return raw.size},follow,fetch:n=>{ctx&&fetch_(n)},bed,hear,get ready(){return ctx?.state==='running'},get out(){return master},get playing(){return Object.keys(beds)}}
}
