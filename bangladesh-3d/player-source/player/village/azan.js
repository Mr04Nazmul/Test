// The call to prayer: a real voice through the loudspeakers on the minarets, all
// over the land, loud below the mosque and faint and late from far away.
import {MOSQUES,PRAYERS,SERMON} from './plan.js'
import {DAY} from '../school/plan.js'
const {hypot,max,min,exp}=Math
export function azan({s,cam,world}){
 const out={world,playing:null,level:0,buffer:null};let asked='',done='',told=''
 async function fetchIt(name){
  if(asked===name)return;asked=name
  try{const r=await fetch('./sound/'+name+'.mp3');if(!r.ok)throw Error(r.status);const b=await r.arrayBuffer();out.buffer=await new Promise((ok,no)=>world.ctx.decodeAudioData(b,ok,no))}catch(e){console.warn('azan',e.message);out.failed=true}
 }
 const curve=(()=>{const c=new Float32Array(513);for(let i=0;i<513;i++){const x=i/256-1;c[i]=Math.tanh(x*2.1)/Math.tanh(2.1)}return c})()
 function start(from,brief){
  const ctx=world.ctx,node=(k,o)=>{const n=ctx['create'+k]();for(const [a,v] of Object.entries(o||{}))typeof n[a]==='object'&&n[a]?.setValueAtTime?n[a].value=v:n[a]=v;return n},chain=(...l)=>{l.reduce((a,b)=>(a.connect(b),b));return l.at(-1)}
  // What a horn makes of a voice: no depth, a hard middle, a little rough.
  const src=node('BufferSource',{buffer:out.buffer}),horn=chain(src,node('BiquadFilter',{type:'highpass',frequency:330}),node('BiquadFilter',{type:'peaking',frequency:1700,gain:5,Q:.8}),node('WaveShaper',{curve}),node('BiquadFilter',{type:'lowpass',frequency:4300}))
  const near=MOSQUES.map(m=>({m,d:hypot(m.x-s.p.x,m.z-s.p.z)})).sort((a,b)=>a.d-b.d).slice(0,2),taps=near.map(({m},i)=>{
   const [x,z,y]=m.horns[0],late=node('Delay',{delayTime:0}),air=node('BiquadFilter',{type:'lowpass',frequency:4000}),dry=node('Gain',{gain:0}),wet=node('Gain',{gain:0}),echo=node('Delay',{delayTime:.29+.07*i}),again=node('Gain',{gain:.38}),pan=node('Panner',{panningModel:'equalpower',distanceModel:'linear',rolloffFactor:0})
   if(pan.positionX){pan.positionX.value=x;pan.positionY.value=y;pan.positionZ.value=z}else pan.setPosition(x,y,z)
   // A second mosque begins a little after the first.
   const gap=node('Delay',{maxDelayTime:4});const d2=ctx.createDelay(6);d2.delayTime.value=min(5,i*2.6+min(1.6,near[i].d/340));horn.connect(d2);d2.connect(air);air.connect(dry).connect(pan);air.connect(echo);echo.connect(again).connect(echo);echo.connect(wet).connect(pan);pan.connect(world.master)
   return {m,x,z,y,air,dry,wet,pan,i}})
  src.start(0,from);if(brief)src.stop(ctx.currentTime+brief)
  out.playing={src,taps,until:brief||out.buffer.duration-from};set(true)
  src.onended=()=>{const p=out.playing;setTimeout(()=>{for(const t of p?.taps||[])t.pan.disconnect();if(out.playing===p)out.playing=null},7000)}
 }
 // By how far he is: never quite silent anywhere on the land.
 const loud=d=>.085+.9/(1+(d/38)**1.5)
 function set(now){const c=world.ctx.currentTime;out.level=0
  // On the way to another village its own mosque takes over from the one left behind.
  const near=MOSQUES.map(m=>({m,d:hypot(m.x-s.p.x,m.z-s.p.z)})).sort((a,b)=>a.d-b.d)[0],T=out.playing.taps
  if(!now&&!T.some(t=>t.m===near.m)){const t=T.reduce((a,b)=>hypot(a.x-s.p.x,a.z-s.p.z)>hypot(b.x-s.p.x,b.z-s.p.z)?a:b),[x,z,y]=near.m.horns[0];Object.assign(t,{m:near.m,x,z,y});if(t.pan.positionX){t.pan.positionX.setTargetAtTime(x,c,.4);t.pan.positionY.setTargetAtTime(y,c,.4);t.pan.positionZ.setTargetAtTime(z,c,.4)}else t.pan.setPosition(x,y,z)}
  for(const t of out.playing.taps){const d=hypot(t.x-s.p.x,t.z-s.p.z,t.y-s.p.y),g=loud(d)*(t.m===near.m?1:.55),k=(p,v)=>now?p.value=v:p.setTargetAtTime(v,c,.25);k(t.dry.gain,g*(d>120?.75:1));k(t.wet.gain,g*min(.6,.12+d/500));k(t.air.frequency,max(1500,4300-d*7));out.level=max(out.level,g)}}
 // Gives the prayer at the moment its call begins.
 out.tick=(dt,u,fri,jump)=>{
  const c=PRAYERS.find(p=>u>p.azan-25&&u<p.azan+p.call),on=c&&u>=c.azan
  if(c&&world?.ctx&&!out.failed)fetchIt(c.id==='fajr'?'azan-fajr':'azan')
  if(!c&&!out.playing&&out.buffer){out.buffer=null;asked=''}
  if(jump&&out.playing){try{out.playing.src.stop()}catch{}for(const t of out.playing.taps)t.pan.disconnect();out.playing=null;done=''}
  if(out.playing)set(false)
  else if(on&&out.buffer&&done!==c.id&&world.ctx.state==='running'){done=c.id;const f=max(0,u-c.azan);if(f<out.buffer.duration-3)start(f<3?0:f)}
  if(!on&&done&&!out.playing)done=''
  if(on&&told!==c.id){told=c.id;if(u-c.azan<20)return {...c,jumuah:fri&&c.id==='dhuhr'}}
  if(!on)told='';return null
 }
 return out
}
