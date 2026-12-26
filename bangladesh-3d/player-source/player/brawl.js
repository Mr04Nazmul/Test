// What a villager does about being hit: reel, then stand up for themselves,
// or put their hands up and get away.
import {Vector3 as V,MathUtils as M} from 'three'
import {moves,mark} from './body/fight.js'
export function createBrawl(s,ph,residents,sound=()=>{},mind=null){
  // The young men and the police hit back; the old, and the women, get away.
  const brave=a=>mind.bold(a)
  // Only one of them strikes at a time.
  const turnOf=a=>!residents.some(b=>b!==a&&b.strike)
  return {
    up(a){
      // Back on their feet: most have had enough.
      a.strike=a.knock=null;a.stun=0
      if(brave(a)&&(!a.beaten||a.police))a.angry=a.police?4:9;else a.flee=true
      a.beaten=(a.beaten||0)+1
    },
    // null leaves the villager to their own life.
    tick(a,p,range,dt){
      a.sore=Math.max(0,(a.sore||0)-dt);a.angry=Math.max(0,(a.angry||0)-dt)
      if(!a.sore)a.stun=Math.max(0,(a.stun||0)-14*dt)
      if(a.knock){
        const k=a.knock;k.time+=dt
        a.guard=M.damp(a.guard,.0,8,dt);a.strike=null;a.pause=0
        if(k.time>=k.span){a.knock=null;a.alarm=.25;if(!a.meet)brave(a)?a.angry=a.police?4:9:a.flee=true}
        else{const f=(1-M.smoothstep(k.time,k.span*.35,k.span))*1.15;return {face:true,go:false,push:{x:k.x*f,z:k.z*f},dx:0,dz:0,free:false}}
      }
      // Never inside one another.
      if(range<.64&&s.fight>0&&!s.fall){const x=(p.x-s.p.x)/range,z=(p.z-s.p.z)/range;a.pause=0;return {face:true,go:false,push:{x:x*.9,z:z*.9},dx:0,dz:0,free:false}}
      if(a.flee){a.flee=false;mind.flee(a);return null}
      if(a.fear>0||a.away)return null
      if(a.strike){
        const q=a.strike,m=moves[q.move];q.time+=dt
        if(!q.hit&&q.time>=m.at){
          q.hit=true
          if(range<m.range+.26&&!s.fall&&!s.vault&&Math.abs(p.y-a.h/2-s.p.y)<.5){
            const dir=new V(s.p.x-p.x,0,s.p.z-p.z).normalize()
            sound(q.move);s.struck={dir,move:m};s.fight=3.2
            s.injury=Math.min(100,(s.injury||0)+2.2);s.health=Math.max(1,s.health-m.stun*.09)
            s.reel=(s.reel||0)+m.stun
            if(s.reel>=150){s.reel=0;s.down={x:dir.x*1.7,z:dir.z*1.7}}
            else s.stumble={x:dir.x,z:dir.z,k:.25}
          }
        }
        if(q.time>=m.to-m.from)a.strike=null
        return {face:true,go:false,dx:0,dz:0,free:false}
      }
      // Shouting goes with it.
      if(a.angry&&!a.police&&range<7&&mind.clock-(a.cried||-9)>4.5){a.cried=mind.clock;mind.say(a,['আয় দেখি, কত সাহস তোর!','আজকে তোরে ছাড়ুম না!','আমার গায়ে হাত দিলি!'][Math.random()*3|0],2.2)}
      if(a.angry&&!s.riding&&!s.boating&&!s.swim&&range<7){
        a.wave=0;a.pause=0
        a.guard=M.damp(a.guard,1,7,dt)
        a.alarm=(a.alarm||0)-dt
        if(s.fall){a.angry=Math.min(a.angry,1.2);return {face:true,go:false,dx:0,dz:0,free:false}}
        const x=s.p.x-p.x,z=s.p.z-p.z
        if(range>.98){const m=mind.go(a,p,s.p.x,s.p.z,dt,a.police?3.4:2.3,.9);if(m){m.face=!m.free||range<3;return m}return {face:true,go:true,dx:x,dz:z,free:false}}
        if(a.alarm<=0&&turnOf(a)){
          const move=Math.random()<.6?'jab':'cross',rig=()=>ph.playerRig?.()
          a.strike={move,time:0,hit:false,target:()=>{const r=rig();return r&&!s.fall?mark(r,'face'):null}}
          a.alarm=1.05+Math.random()*.9
        }
        return {face:true,go:false,dx:0,dz:0,free:false}
      }
      a.guard=M.damp(a.guard||0,a.sore>0&&!a.flinch?.busy?.75:0,5,dt);if(a.guard<.01)a.guard=0
      return a.sore>0?{face:true,go:false,dx:0,dz:0,free:false}:null
    }
  }
}
