import {samples,QUIET} from './samples'
// What the ground gives back under a foot.
const ground={road:'soil',grass:'grass',soil:'soil',earth:'soil',mud:'soil',sand:'soil',concrete:'hard',asphalt:'hard',brick:'hard',wood:'wood',tin:'wood'}
export function sound(s){
 const world=samples(s)
 let ctx,analyser,source,buf
 const audio=new Audio()
 let url
 // An iPhone counts this as mere ringing and mutes it with the switch at its side,
 // unless it is told that it is a thing to be listened to, like a film.
 let hush
 const aloud=()=>{
  try{if(navigator.audioSession){navigator.audioSession.type='playback';return}}catch{}
  // Older ones take the hint from a playing element, be it silent.
  if(!/iP(hone|ad|od)/.test(navigator.userAgent))return
  if(!hush){const n=8000,b=new DataView(new ArrayBuffer(44+n)),t=(o,x)=>[...x].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));t(0,'RIFF');b.setUint32(4,36+n,true);t(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,8000,true);b.setUint16(32,1,true);b.setUint16(34,8,true);t(36,'data');b.setUint32(40,n,true);for(let i=0;i<n;i++)b.setUint8(44+i,128)
   hush=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));hush.loop=true}
  if(hush.paused)hush.play().catch(()=>{})
 }
 const resume=()=>{if(!window.AudioContext)return;aloud();if(!ctx){ctx=new AudioContext();world.start(ctx)}if(ctx.state!=='running')ctx.resume().catch(()=>{})}
 // Nothing plays on in a pocket or behind another page.
 document.addEventListener('visibilitychange',()=>{if(document.hidden){ctx?.suspend();hush?.pause()}else if(ctx)resume()})
 let foot=0
 const vary=(n,k=.07)=>n*(1-k+2*k*Math.random())
 function recorded(id){
  const under=ground[id]
  if(under){
   // Never the same step twice running. Harder and a little brighter at a run.
   foot=(foot+1+Math.floor(Math.random()*4))%5
   const k=s.tread??.5
   if(s.wetGround&&under!=='hard'&&under!=='wood'&&Math.random()<.5)world.once('wade'+(1+Math.floor(Math.random()*3)),{gain:.10+.12*k,rate:vary(1.3)})
   return world.once(under+(foot+1),{gain:vary(.16+.5*k*k,.18),rate:vary(.95+.12*k,.06)})
  }
  if(id==='land')return world.once((ground[s.surface]||'soil')+'2',{gain:.9,rate:.74})
  if(id==='wade')return world.once('wade'+(1+Math.floor(Math.random()*3)),{gain:vary(.45),rate:vary(1,.1)})
  if(['jab','cross','hook','body','pound','stomp','kick','left','upper','swing','front','round'].includes(id)){const heavy=['upper','swing','front','round'].includes(id);return world.once('hit'+(1+Math.floor(Math.random()*3)),{gain:heavy?1:.8,rate:vary(heavy?.8:1)})}
  if(id==='block')return world.once('hit'+(1+Math.floor(Math.random()*3)),{gain:.34,rate:vary(1.35)})
 }
 function play(id){
  if(!ctx||!s.volume)return
  if(recorded(id))return
  let [f,d,amp]=({grass:[190,.16,.48],soil:[280,.13,.5],concrete:[510,.09,.38],wood:[345,.12,.55],jump:[230,.17,.42],land:[142,.22,.88],door:[710,.31,.22],pickup:[1200,.08,.15],rice:[2600,.22,.11],water:[802,.24,.2],breath:[900,.48,.085],cloth:[2400,.13,.04],hoe:[440,.23,.42],jab:[420,.09,.7],cross:[330,.11,.85],hook:[270,.13,.95],body:[210,.13,.9],pound:[230,.12,.9],stomp:[150,.16,1],kick:[170,.17,1]})[id]||[640,.15,.18]
  const n=ctx.createBufferSource(),g=ctx.createGain(),lp=ctx.createBiquadFilter()
  if(!buf){buf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);let a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  n.buffer=buf;lp.frequency.value=f;lp.Q.value=2
  g.gain.setValueAtTime(amp*s.volume*QUIET,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+d)
  n.connect(lp).connect(g).connect(ctx.destination);n.start(0,Math.random()*.33,d)
 }
 let out
 function input(file){
  resume()
  if(url)URL.revokeObjectURL(url)
  url=URL.createObjectURL(file);audio.src=url
 }
 function talk(){
  resume();if(!ctx)return
  analyser??=ctx.createAnalyser();analyser.fftSize=512
  if(!out){out=ctx.createGain();analyser.connect(out).connect(ctx.destination)}
  out.gain.value=s.volume
  if(url){
   source??=ctx.createMediaElementSource(audio);source.disconnect();source.connect(analyser);audio.currentTime=0;audio.play().catch(()=>{})
  }else{
   // Synthetic calibration syllables, no recorded voice.
   for(let j=0;j<8;j++){
    let o=ctx.createOscillator(),g=ctx.createGain(),start=ctx.currentTime+.36*j
    o.frequency.value=180+28*(j%3);o.type='triangle';g.gain.setValueAtTime(.002,start);g.gain.linearRampToValueAtTime(.15,start+.07);g.gain.exponentialRampToValueAtTime(.001,start+.27);o.connect(g).connect(analyser);o.start(start);o.stop(start+.3)
   }
  }
 }
 // The police car: a wail that goes up and down, as loud as it is near.
 let wail
 function siren(k){
  if(!ctx)return
  if(!wail){
   if(!k)return
   const o=ctx.createOscillator(),lfo=ctx.createOscillator(),depth=ctx.createGain(),g=ctx.createGain(),lp=ctx.createBiquadFilter()
   o.type='sawtooth';o.frequency.value=860;lfo.type='triangle';lfo.frequency.value=.42;depth.gain.value=330;lp.type='lowpass';lp.frequency.value=2100;g.gain.value=0
   lfo.connect(depth).connect(o.frequency);o.connect(lp).connect(g).connect(ctx.destination);o.start();lfo.start();wail={g,lp}
  }
  wail.g.gain.setTargetAtTime(k*.085*s.volume*2,ctx.currentTime,.12);wail.lp.frequency.setTargetAtTime(700+1900*k,ctx.currentTime,.12)
 }
 const a=new Float32Array(512)
 return {world,siren,resume,play,talk,input,get duration(){return Number.isFinite(audio.duration)?audio.duration:3},stop(){audio.pause();if(out)out.gain.value=0},level(){if(!analyser)return 0;analyser.getFloatTimeDomainData(a);let x=0;for(let n of a)x+=n*n;return Math.min(1,Math.sqrt(x/512)*11)}}
}
