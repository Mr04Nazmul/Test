// The Quran read aloud in the mosque: a real voice, heard in the room and a
// little way outside, over the small loudspeaker on the pulpit.
const {hypot,max,min}=Math
export function tilawat({s,world}){
 const out={buffer:null,playing:null,level:0};let asked=false,rest=0
 async function load(){asked=true;try{const r=await fetch('./sound/tilawat.mp3');if(!r.ok)throw Error(r.status);const b=await r.arrayBuffer();out.buffer=await new Promise((ok,no)=>world.ctx.decodeAudioData(b,ok,no))}catch(e){console.warn('tilawat',e.message);out.failed=true}}
 function start(){
  const ctx=world.ctx,src=ctx.createBufferSource(),air=ctx.createBiquadFilter(),dry=ctx.createGain(),pan=ctx.createPanner();src.buffer=out.buffer;air.type='lowpass';dry.gain.value=0
  Object.assign(pan,{panningModel:'equalpower',distanceModel:'linear',rolloffFactor:0});src.connect(air);air.connect(dry);dry.connect(pan)
  // The hall answers softly.
  for(const [t,g] of [[.047,.20],[.083,.15],[.131,.10],[.197,.06]]){const d=ctx.createDelay(.5),k=ctx.createGain();d.delayTime.value=t;k.gain.value=g;air.connect(d);d.connect(k);k.connect(dry)}
  pan.connect(world.master);src.start();const p=out.playing={src,air,dry,pan};src.onended=()=>{pan.disconnect();if(out.playing===p){out.playing=null;rest=ctx.currentTime+8}}
 }
 function stop(fast){const p=out.playing;if(!p)return;out.playing=null;out.level=0;const c=world.ctx.currentTime;p.dry.gain.setTargetAtTime(0,c,fast?.03:.35);p.src.stop(c+(fast?.15:1.6));rest=c+2}
 // `p` is the one who reads, if there is one near.
 out.tick=(p,jump)=>{
  if(!world?.ctx||out.failed)return
  if(!p||jump){stop(jump);if(!p&&out.buffer&&!out.playing){out.buffer=null;asked=false}return}
  if(!asked)load();if(!out.buffer||world.ctx.state!=='running')return
  const c=world.ctx.currentTime;if(!out.playing){if(c<rest)return;start()}
  const n=out.playing,y=p.py+1.1,d=hypot(p.px-s.p.x,p.pz-s.p.z,y-s.p.y),g=out.level=1.5/(1+(d/12)**1.7)*min(1,max(0,(70-d)/20))
  n.dry.gain.setTargetAtTime(g,c,.2);n.air.frequency.setTargetAtTime(max(900,9000-d*260),c,.2)
  if(n.pan.positionX){n.pan.positionX.value=p.px;n.pan.positionY.value=y;n.pan.positionZ.value=p.pz}else n.pan.setPosition(p.px,y,p.pz)
 }
 return out
}
