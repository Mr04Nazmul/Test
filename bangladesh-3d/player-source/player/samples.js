import turn from './loops.json'
// Recorded sounds: single ones with a place in the world, and loops that swell
// and fade. Everything goes through one volume and one limiter.
// Short ones must be there when they are wanted; loops are sent for on the way.
const FIRST=['birds','koel','doel','dove','bulbul','sparrow','crow','bell','splash','swim','paddle','sip','rooster','dog','duck','frog','owl','cow1','cow2','hen1','hen2','goat1','goat2','hit1','hit2','hit3',...['grass','soil','hard','wood'].flatMap(k=>[1,2,3,4,5].map(i=>k+i)),'wade1','wade2','wade3']
export function samples(s){
 const kept={},beds={},live=new Set()
 let ctx,master,ear
 function start(context){
  ctx=context
  const limit=ctx.createDynamicsCompressor()
  limit.threshold.value=-9;limit.knee.value=6;limit.ratio.value=12;limit.attack.value=.004;limit.release.value=.2
  master=ctx.createGain();master.gain.value=0;master.connect(limit).connect(ctx.destination)
  FIRST.forEach(get)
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
 function once(name,{at,gain=1,rate=1,near=6}={}){
  const buffer=get(name)
  if(!buffer||ctx.state!=='running'||!s.volume||live.size>22)return false
  const n=ctx.createBufferSource(),g=ctx.createGain();let last=g
  n.buffer=buffer;n.playbackRate.value=rate;g.gain.value=gain;n.connect(g)
  if(at){
   const p=last=ctx.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=near;p.rolloffFactor=1
   if(p.positionX){p.positionX.value=at.x;p.positionY.value=at.y;p.positionZ.value=at.z}else p.setPosition(at.x,at.y,at.z)
   g.connect(p)
  }
  last.connect(master);live.add(n);n.onended=()=>{live.delete(n);last.disconnect()}
  n.start();return true
 }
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
  b.g.gain.setTargetAtTime(gain,ctx.currentTime,soft);b.n.playbackRate.setTargetAtTime(rate,ctx.currentTime,Math.min(.12,soft))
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
 return {start,once,bed,hear,get ready(){return ctx?.state==='running'},get out(){return master},get playing(){return Object.keys(beds)}}
}
