// What a villager does about being hit: reel, then stand up for themselves,
// or put their hands up and get away.
import {Vector3 as V,MathUtils as M} from 'three'
import {moves,mark} from './body/fight.js'
export function createBrawl(s,ph,residents,sound=()=>{},mind=null){
  // The young men and the police hit back; the old, and the women, get away.
  const brave=a=>mind.bold(a)
  const SETS=[['jab'],['jab','cross'],['jab','jab','cross'],['cross','hook'],['jab','body','hook'],['body']]
  function begin(a,move){a.strike={move,time:0,hit:false,target:()=>{const r=ph.playerRig?.();return r&&!s.fall?mark(r,moves[move].aim):null}}}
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
      const meek=mind.lady(a);if(meek){a.angry=a.guard=0;a.strike=a.combo=null}
      a.sore=Math.max(0,(a.sore||0)-dt);a.angry=Math.max(0,(a.angry||0)-dt)
      if(!a.sore)a.stun=Math.max(0,(a.stun||0)-14*dt)
      if(a.knock){
        const k=a.knock;k.time+=dt
        a.guard=meek?0:M.damp(a.guard,k.block?1:0,8,dt);a.strike=null;a.pause=0
        if(k.time>=k.span){a.knock=null;a.alarm=k.block?.08:.25;if(!a.meet)brave(a)?a.angry=a.police?4:9:a.flee=true}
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
            // Facing him with the fists up and standing firm, he catches a good
            // part on the arms. Hit in the middle of his own blow, he loses it.
            const face=dir.x*Math.sin(s.angle)+dir.z*Math.cos(s.angle)<-.5,parry=face&&!s.strike&&s.fight>0&&(s.speed||0)<1.6&&Math.random()<.5,k=parry?.25:face?1:1.2
            sound(q.move);s.struck={dir,move:parry?{...m,head:m.head*.25,trunk:m.trunk*.4,soft:true}:m};s.fight=3.2;s.jar={at:s.t,k:parry?.4:.9}
            if(!parry&&s.strike&&!s.strike.hit&&m.stun>=20)s.strike=null
            s.injury=Math.min(100,(s.injury||0)+2.2*k);s.health=Math.max(1,s.health-m.stun*.09*k)
            s.reel=(s.reel||0)+m.stun*k
            if(s.reel>=150){s.reel=0;s.down={x:dir.x*1.7,z:dir.z*1.7}}
            else if(!parry)s.stumble={x:dir.x,z:dir.z,k:.25}
          }
        }
        // One blow follows from the other; after the last he steps out of reach.
        if(q.time>=m.to-m.from||a.combo?.length&&q.hit&&q.time>m.at+.2){
          a.strike=null
          const next=a.combo?.shift()
          if(next&&range<moves[next].range+.3&&!s.fall)begin(a,next)
          else{a.combo=null;a.back=.35+.3*Math.random()}
        }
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
        a.back=Math.max(0,(a.back||0)-dt)
        if(a.back>0&&range<1.5)return {face:true,go:true,dx:-x,dz:-z,free:true,pace:1.1}
        // Waiting for his chance he goes round him, now this way, now that.
        if(a.alarm>0&&range>.8&&range<1.75){
          a.turn=(a.turn||0)-dt;if(a.turn<0){a.turn=.9+Math.random()*1.4;a.way=Math.random()<.5?-1:1}
          const pull=(range-1.2)*1.6;return {face:true,go:true,dx:(x*pull+z*a.way*.8)/range,dz:(z*pull-x*a.way*.8)/range,free:true,pace:.62}
        }
        const kicks=a.alarm<=0&&range>.92&&range<1.2&&a.leg&&turnOf(a)
        if(range>.98&&!kicks){const m=mind.go(a,p,s.p.x,s.p.z,dt,a.police?3.4:2.3,.9);if(m){m.face=!m.free||range<3;return m}return {face:true,go:true,dx:x,dz:z,free:false}}
        if(a.alarm<=0&&turnOf(a)){
          const set=kicks?['kick']:[...SETS[Math.random()*SETS.length|0]]
          // Badly shaken he only gets single blows off.
          begin(a,set.shift());a.combo=(a.stun||0)<55&&set.length?set:null
          a.leg=Math.random()<.22
          a.alarm=.9+Math.random()*1.1+(a.stun||0)*.008
        }
        return {face:true,go:false,dx:0,dz:0,free:false}
      }
      a.guard=M.damp(a.guard||0,a.sore>0&&!meek&&!a.flinch?.busy?.75:0,5,dt);if(a.guard<.01)a.guard=0
      return a.sore>0?{face:true,go:false,dx:0,dz:0,free:false}:null
    }
  }
}
