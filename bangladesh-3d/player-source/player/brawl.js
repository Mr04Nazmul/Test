// What a villager does about being hit: reel, then stand up for themselves,
// or put their hands up and get away.
import {Vector3 as V,MathUtils as M} from 'three'
import {moves,mark} from './body/fight.js'
import {vigour} from './contact.js'
import {FRAY} from './words.js'
export function createBrawl(s,ph,residents,sound=()=>{},mind=null){
  // The young men and the police hit back; the old, and the women, get away.
  const brave=a=>mind.bold(a)
  const SETS=[['jab'],['jab','cross'],['jab','jab','cross'],['cross','left'],['jab','body','left'],['body','upper'],['swing'],['swing'],['jab','cross','left','upper']],KICKS=[['kick'],['front'],['front'],['round']]
  function begin(a,move){a.strike={move,time:0,hit:false,target:()=>{const r=ph.playerRig?.();return r&&!s.fall?mark(r,moves[move].aim):null}}}
 // One after the other: the next may begin when the blow before has landed.
  let last=-9
  // Those of the village who are in it, too.
  const all=()=>{const l=ph.fray?.all();return l?.length?[...residents,...l]:residents}
  const turnOf=a=>mind.clock-last>.34&&!all().some(b=>b!==a&&(b.tell||b.strike&&!b.strike.hit))
  const away=a=>{const p=a.body.translation();return Math.hypot(p.x-s.p.x,p.z-s.p.z)}
  // Two are at him; the others stand round and wait for their turn.
  const place=(a,range)=>{let n=0;for(const b of all())if(b!==a&&b.model&&!b.fall&&b.angry>0&&!b.police===!a.police&&away(b)<range-(a.front?-.45:.1))n++;a.front=n<2;return n}
  // Men who see one of theirs beaten come to help him.
  function rally(v){
    if(v.police||s.custody)return
    let n=all().filter(b=>b.model&&!b.fall&&b.angry>0&&away(b)<14).length
    const F=ph.folk,ofHis=b=>F?F.standing(b,v):null,mine=b=>F?.standing(b,'player')==='friend'&&!/kin|friend/.test(ofHis(b))
    for(const b of [...residents,...ph.fray?.mates(15)||[]].filter(b=>b.model&&!b.far&&b!==v&&!b.fall&&!b.police&&!b.meet&&!b.away&&!b.aboard&&!b.out&&!(b.angry>0)&&!mind.lady(b)&&(!b.keeper||mind.bold(b))).sort((x,y)=>away(x)-away(y))){
      if(n>=5||away(b)>15)break
      // A friend of him who plays keeps out of it; a friend of the beaten one does not.
      if(mine(b)){F.note('stays out',F.of(b));continue}
      if(!mind.bold(b)&&(b.i*7+3)%5>2&&!/kin|friend/.test(ofHis(b)))continue
      n++;if(b.crowd)ph.fray.enlist(b.crowd).watch=0;b.riled=mind.clock+50;b.angry=12;b.alarm=.7+Math.random()*1.4;b.quarrel=null;b.acting?.stop()
      if(n<4)mind.say(b,FRAY.help[n%3],2.2)
    }
  }
  return {rally,
    up(a){
      // Back on their feet: most have had enough.
      a.strike=a.knock=a.tell=null;a.stun=0
      if(a.out){a.out=false;a.vital=45;a.angry=0;a.riled=0;a.brave=a.police?a.brave:false;a.flee=true;a.beaten=(a.beaten||0)+1;return}
      if(brave(a)&&((a.beaten||0)<2||a.police))a.angry=a.police?4:9;else a.flee=true
      a.beaten=(a.beaten||0)+1
    },
    // null leaves the villager to their own life.
    tick(a,p,range,dt){
      const meek=mind.lady(a);if(meek){a.angry=a.guard=0;a.strike=a.combo=a.tell=null}
      a.seen=Math.max(0,(a.seen||0)-dt);if(a.vital!==undefined&&!(a.angry>0)&&!a.seen)a.vital=Math.min(vigour(a),a.vital+3*dt)
      a.sore=Math.max(0,(a.sore||0)-dt);a.angry=Math.max(0,(a.angry||0)-dt)
      if(!a.sore)a.stun=Math.max(0,(a.stun||0)-14*dt)
      if(a.knock){
        const k=a.knock;k.time+=dt
        a.guard=meek?0:M.damp(a.guard,k.block?1:0,8,dt);a.strike=a.tell=null;a.pause=0
        if(k.time>=k.span){a.knock=null;if(!k.block)a.takes=Math.min(3,a.takes||0);a.alarm=k.block?.08:.25;if(!a.meet)brave(a)?a.angry=a.police?4:9:a.flee=true}
        else{const f=(1-M.smoothstep(k.time,k.span*.35,k.span))*1.15;return {face:true,go:false,push:{x:k.x*f,z:k.z*f},dx:0,dz:0,free:false}}
      }
      // Caught on the arms: at once he hits back.
      if(a.spite){a.spite=false;if(a.angry>0&&range<1.25&&!s.fall&&!s.custody&&brave(a)){a.tell={t:.10,set:Math.random()<.5?['cross']:['jab','cross']};a.leg=false}}
      if(!a.knock&&!(a.sore>1.4))a.takes=Math.max(0,(a.takes||0)-dt*.8)
      // Never inside one another.
      if(range<.64&&s.fight>0&&!s.fall){const x=(p.x-s.p.x)/range,z=(p.z-s.p.z)/range;a.pause=0;return {face:true,go:false,push:{x:x*.9,z:z*.9},dx:0,dz:0,free:false}}
      if(a.flee){a.flee=false;mind.flee(a);return null}
      if(a.fear>0||a.away)return null
      // The arm goes back, he sets his foot: one can see it coming.
      if(a.tell){
        const w=a.tell;w.t-=dt
        if(s.fall||s.custody||range>2.1||a.stun>70){a.tell=null;return {face:true,go:false,dx:0,dz:0,free:false}}
        if(w.t<=0){a.tell=null;begin(a,w.set.shift());a.combo=(a.stun||0)<55&&w.set.length?w.set:null}
        const m=moves[w.set[0]||a.strike.move],in_=range>m.range+.02;return {face:true,go:in_,dx:s.p.x-p.x,dz:s.p.z-p.z,free:true,pace:1.3}
      }
      if(a.strike){
        const q=a.strike,m=moves[q.move];q.time+=dt
        if(!q.hit&&q.time>=m.at){
          q.hit=true;last=mind.clock
          if(s.dodge||s.slip)sound('shove')
          else if(range<m.range+.26&&!s.fall&&!s.vault&&Math.abs(p.y-a.h/2-s.p.y)<.5){
            const dir=new V(s.p.x-p.x,0,s.p.z-p.z).normalize()
            // Facing him with the fists up and standing firm, he catches a good
            // part on the arms. Hit in the middle of his own blow, he loses it.
            const face=dir.x*Math.sin(s.angle)+dir.z*Math.cos(s.angle)<-.5,firm=s.shield&&dir.x*Math.sin(s.angle)+dir.z*Math.cos(s.angle)<.1&&(s.stamina??100)>4,parry=firm||face&&!s.strike&&s.fight>0&&(s.speed||0)<1.6&&Math.random()<.18,k=firm?.12:parry?.25:face?1:1.2
            if(firm)s.stamina=Math.max(0,s.stamina-m.stun*(m.heavy?.5:.32))
            sound(firm?'block':q.move);s.stop={t:parry?.03:m.heavy?.08:.045,k:.1};s.struck={dir,move:parry?{...m,head:m.head*.25,trunk:m.trunk*.4,soft:true}:m};s.fight=3.2;s.jar={at:s.t,k:parry?.4:.9}
            if(!parry&&s.strike&&!s.strike.hit&&m.stun>=20)s.strike=null
            s.injury=Math.min(100,(s.injury||0)+2.2*k);s.health=Math.max(1,s.health-m.stun*.17*k)
            s.reel=(s.reel||0)+m.stun*k
            if(s.health<=5){
              // Beaten senseless. They leave him lying there, and he comes to by and by.
              s.reel=0;s.shield=false;s.beat=6;s.down={x:dir.x*1.9,z:dir.z*1.9};s.fight=0
              for(const b of all())if(b.angry>0&&!b.police){b.angry=0;b.riled=0;b.tell=b.combo=null}
              mind.say(a,['পইড়া গেছে! চল চল!','আর লাগতে আইবি?','হইছে, ছাইড়া দে!'][Math.random()*3|0],3)
            }else if(s.reel>=(m.fells&&!parry?95:150)){s.reel=0;s.down={x:dir.x*1.7,z:dir.z*1.7}}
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
      if(a.angry&&!a.police&&range<7&&mind.clock-(a.cried||-9)>4.5){a.cried=mind.clock;mind.say(a,FRAY.rage[Math.random()*FRAY.rage.length|0],2.2)}
      // Who has been called comes from further off, too.
      if(a.angry&&!s.riding&&!s.boating&&!s.swim&&range<(a.riled>mind.clock?17:7)){
        a.wave=0;a.pause=0
        a.guard=M.damp(a.guard,1,7,dt)
        a.alarm=(a.alarm||0)-dt
        if(s.fall){a.angry=Math.min(a.angry,1.2);return {face:true,go:false,dx:0,dz:0,free:false}}
        const x=s.p.x-p.x,z=s.p.z-p.z
        a.back=Math.max(0,(a.back||0)-dt)
        const wait=place(a,range)>1&&range<5
        if(wait){
          // Round him, each with some room to the next.
          let px=0,pz=0;for(const b of all())if(b!==a&&b.model&&b.angry>0){const q=b.body.translation(),ox=p.x-q.x,oz=p.z-q.z,l=Math.hypot(ox,oz);if(l<1.9&&l>.01){px+=ox/l*(1.9-l);pz+=oz/l*(1.9-l)}}
          const pull=(range-2.3)*1.3,t=(px*-z+pz*x)/range;let dx=(x*pull-z*t*1.6)/range,dz=(z*pull+x*t*1.6)/range;const l=Math.hypot(dx,dz)
          return {face:true,go:l>.16,dx,dz,free:true,pace:Math.min(1.5,.4+l)}
        }
        if(a.back>0&&range<1.5)return {face:true,go:true,dx:-x,dz:-z,free:true,pace:1.1}
        // Waiting for his chance he goes round him, now this way, now that.
        if(a.alarm>0&&range>.8&&range<1.75){
          a.turn=(a.turn||0)-dt;if(a.turn<0){a.turn=.9+Math.random()*1.4;a.way=Math.random()<.5?-1:1}
          const pull=(range-1.2)*1.6;return {face:true,go:true,dx:(x*pull+z*a.way*.8)/range,dz:(z*pull-x*a.way*.8)/range,free:true,pace:.62}
        }
        const kicks=a.alarm<=0&&range>.92&&range<1.2&&a.leg&&turnOf(a)
        if(range>.98&&!kicks){const m=mind.go(a,p,s.p.x,s.p.z,dt,a.police?3.4:range>3?3.5:2.4,.9);if(m){m.face=!m.free||range<3;return m}return {face:true,go:true,dx:x,dz:z,free:false}}
        if(a.alarm<=0&&turnOf(a)){
          const set=[...(kicks?KICKS[Math.random()*KICKS.length|0]:SETS[Math.random()*SETS.length|0])]
          // Badly shaken he only gets single blows off.
          a.tell={t:.30+.18*Math.random()+(moves[set[0]].heavy?.08:0),set}
          a.leg=Math.random()<.22
          a.alarm=(s.crowd>2?1.3:.8)+Math.random()*1.1+(a.stun||0)*.008
        }
        return {face:true,go:false,dx:0,dz:0,free:false}
      }
      a.guard=M.damp(a.guard||0,a.sore>0&&!meek&&!a.flinch?.busy?.75:0,5,dt);if(a.guard<.01)a.guard=0
      return a.sore>0?{face:true,go:false,dx:0,dz:0,free:false}:null
    }
  }
}
