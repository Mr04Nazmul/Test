// Greeting someone: walk up, face each other and shake hands. With women the
// greeting is a salam from where you stand, as is usual in the village.
import {Vector3 as V} from 'three'
const women=[2,4],GAP=.72
export function createMeeting(s,ph,residents,tell){
  const flat=(a,b)=>new V(b.x-a.x,0,b.z-a.z)
  let now=null
  const place=a=>a.body.translation()
  function nearest(){
    let best=null,reach=2.7
    for(const a of residents){
      if(!a.model||a.fall||!a.acting||a.coolImpact>1||a.duty||a.aboard||a.away||a.quarrel)continue
      const p=place(a),d=Math.hypot(p.x-s.p.x,p.z-s.p.z)
      if(d<reach&&Math.abs(p.y-a.h/2-s.p.y)<.4){best=a;reach=d}
    }
    return best
  }
  function end(){
    if(!now)return
    now.a.meet=false;now.a.pause=Math.max(now.a.pause,.8);now=s.meet=null
  }
  // `chosen`: he does it by himself. Then he can be called away from it.
  ph.greet=chosen=>{
    if(now)return false
    const a=chosen||nearest();if(chosen&&!a.acting)return false
    if(!a){s.use='salam';ph.temper?.say({id:'me',voice:'me',h:1.78,model:{position:s.p}},'আসসালামু আলাইকুম!');setTimeout(()=>ph.salute?.(),900);return true}
    const p=place(a),salam=women.includes(a.appearance)
    a.meet=true;a.wave=0
    now=s.meet={a,salam,own:!!chosen,stage:'come',time:0,go:new V(),face:s.angle}
    if(!salam&&flat(p,s.p).length()<.2){end();return false}
    tell(a.name+' · '+a.role)
    return true
  }
  ph.meetingTick=(dt,human,interrupted)=>{
    if(!now)return
    const {a}=now,p=a.model&&place(a)
    if(!p||a.fall||s.fall||s.swim||interrupted&&(now.stage==='come'||now.own)){
      a.acting?.stop();human.acting.stop();return end()
    }
    now.time+=dt
    const to=flat(s.p,p),d=to.length();to.normalize()
    now.face=Math.atan2(to.x,to.z)
    const off=x=>Math.abs(Math.atan2(Math.sin(x),Math.cos(x)))
    const squared=off(now.face-human.model.rotation.y)<.16&&off(now.face+Math.PI-a.model.rotation.y)<.16
    if(now.stage==='come'){
      const gap=now.salam?Math.max(d,1.25):GAP
      now.go.copy(to).multiplyScalar(Math.max(-.6,Math.min(1.1,(d-gap)*3.4)))
      if(Math.abs(d-gap)<.03)now.go.set(0,0,0)
      if(squared&&Math.abs(d-gap)<.05&&s.speed<.12){
        now.stage='greet';now.time=0;now.go.set(0,0,0)
        const base=(s.p.y+p.y-a.h/2)/2
        // Right hands meet in the middle, a little below the elbows.
        const meet={clasp:new V((s.p.x+p.x)/2,base+1.05,(s.p.z+p.z)/2)}
        human.living.stop();a.living?.stop()
        const id=now.salam?'salam':'handshake'
        human.acting.start(id,meet);a.acting.start(id,meet)
      }else if(now.time>5)end()
    }else{
      now.go.set(0,0,0)
      if(!human.acting.id&&!a.acting.id){ph.temper?.please(a);end()}
    }
  }
}
