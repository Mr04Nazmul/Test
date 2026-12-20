import {custody} from './custody.js'
const wait=600000, fee=100
const searchDuration=level=>60+level*30
const button=(action,label)=>'<button data-k="police'+action+'">'+label+'</button>'
export function police(s,c,ph,people,van){
  const state=s.police??={number:0}
  const station=people.officer('station',-19,105,-16.8,105,0)
  let unit,asked=false
  const distance=a=>Math.hypot(s.p.x-a.x,s.p.z-a.z)
  function visible(a,r){
    if(!a?.model||a.fall)return false
    const eye=s.p.clone()
    eye.y+=1.4
    const ray=a.model.position.clone().sub(eye)
    ray.y+=1.4
    const d=ray.length()
    return d<=r&&!ph.cast(eye,ray.normalize(),Math.max(0,d-.36))
  }
  function close(){
    if(unit)people.dismiss(unit)
    unit=null;asked=false;state.call=null;c.save()
  }
  const jail=custody(s,c,ph,van)
  const crimes={theft:1,vehicleTheft:2,damage:1,dangerousDriving:1,pedestrian:2,assault:2,resist:3,officer:4,escape:5}
  let backup,last=s.t
  // Search expires only during active play, unlike calls and jail sentences.
  // Old saves may only have a wall-clock timestamp; give them a new budget.
  if(state.level&&!Number.isFinite(state.searchLeft))state.searchLeft=searchDuration(state.level)
  delete state.seen
  function sight(){
    state.point={x:s.p.x,z:s.p.z}
    state.searchLeft=searchDuration(state.level)
  }
  function report(type,target){
    if(s.custody||!crimes[type])return
    const old=state.level||0
    state.level=Math.min(5,Math.max(crimes[type],old?old+1:0))
    sight()
    if(!old)van.send(state.point)
    for(const a of people.residents){
      if(!a.model||a.police||a.fall||!visible(a,8+a.i%6))continue
      const dir=a.model.position.clone().sub(s.p).normalize()
      a.memory=s.t+18
      if(a.i%3===1){a.pause=2;a.wave=1.5;a.behaviour='report'}
      else if(a===target&&a.i%3===0){a.counter=s.t+.55;a.behaviour='defend'}
      else{a.fear=2+a.i%3;a.escapeX=dir.x;a.escapeZ=dir.z;a.behaviour='flee'}
    }
    c.tell(type==='officer'?'পুলিশের ওপর হামলা! অতিরিক্ত পুলিশ আসছে।':'পুলিশকে খবর দেওয়া হয়েছে।')
    c.save()
  }
  ph.report=a=>report(a.police?'officer':'pedestrian',a)
  if(state.level&&state.point&&!s.custody)van.send(state.point)
  function arrestable(){return !s.down&&!s.riding&&!s.pushing&&!s.boating&&!s.swim&&s.ground&&!s.action&&!s.seat&&!s.custody}
  function give(){
    if(!arrestable()||!state.level)return
    const a=people.residents.find(a=>a.police&&visible(a,3))
    if(a)capture(a)
    else c.tell('কাছের পুলিশের সামনে দাঁড়ান।')
  }
  function capture(a){
    for(const b of people.residents)if(b.police)b.chasing=false
    jail.arrest(a)
  }
  function update(){
    const dt=s.t-last;last=s.t
    van.paint(dt,['board','exit'].includes(s.custody))
    if(s.custody)return
    for(const a of people.residents){
      if(a.counter&&s.t>a.counter){
        a.counter=0
        if(visible(a,1.2)&&!c.combat.blocking)c.combat.fall(s.p.clone().sub(a.model.position).normalize().multiplyScalar(3))
      }
      if(a.memory&&a.memory<s.t){a.memory=0;a.behaviour=null}
    }
    if(state.level){
      const pos=van.car.body.translation()
      if(!backup&&van.parked&&distance(pos)<18){
        const q=van.at(-1.65,0,.45)
        backup=people.officer('backup',q.x,q.z,pos.x,pos.z,3)
      }
      let spotted=false
      for(const a of people.residents){
        if(!a.police||!a.model||a.fall)continue
        if(visible(a,23)){
          spotted=true; sight()
          if(visible(a,1.18)&&arrestable()){capture(a);return}
        }
        a.chasing=true;a.goal=state.point
      }
      if(!spotted)state.searchLeft=Math.max(0,state.searchLeft-Math.max(0,dt))
      if(state.searchLeft===0){
        state.level=0;delete state.searchLeft
        for(const a of people.residents)a.chasing=false
        if(backup)people.dismiss(backup)
        backup=null;c.tell('পুলিশ আপনাকে হারিয়ে ফেলেছে।');c.save()
      }
      return
    }
    const job=state.call,now=Date.now()
    if(!job||now<job.due)return
    if(job.until&&now>=job.until)return close()
    if(!unit)unit=people.officer('response',job.x+5,job.z,job.x,job.z,1+state.number%9)
    unit.patrol=!!job.until
    if(!asked&&!job.until&&visible(unit,3.3)){
      asked=true;c.policePanel()
      c.tell('পুলিশ · কী হয়েছে?')
    }
  }
  function theft(show){
    if(!s.ground||s.swim||s.boating||s.riding||s.action||s.seat){
      show('বাজার','আগে মাটিতে দাঁড়ান।');return false
    }
    if(distance(station)>9&&![station,unit].some(a=>visible(a,12)))return true
    report('theft')
    show('বাজার পুলিশ ফাঁড়ি','চুরির চেষ্টা দেখেছে। পুলিশ ধাওয়া করছে!')
    return false
  }
  function menu(k,show){
    if(state.level||s.custody)return show('পুলিশ','এখন অভিযোগ নেওয়া যাবে না।')
    const now=Date.now()
    if(k==='policeCall'&&!state.call&&s.ground&&!s.swim&&!s.riding&&!s.boating){
      state.call={x:s.p.x,z:s.p.z,due:now+wait}
      state.number++;c.save()
    }
    const job=state.call
    const say=t=>show('বাজার পুলিশ ফাঁড়ি · '+Math.round(distance(station))+' মি',t)
    if(!job)return say('<p>খোলা জায়গায় দাঁড়িয়ে কল করুন। পুলিশ এখানে আসতে অন্তত ১০ মিনিট নেবে।</p>'+button('Call','পুলিশ ডাকুন')+
      (distance(station)<4?button('Steal','ফাঁড়ির মাল চুরির চেষ্টা'):''))
    if(job.until)return say('ঘটনাস্থলে টহল চলছে।')
    if(k==='policeCancel'){close();return say('অভিযোগ বন্ধ হয়েছে।')}
    const cancel=button('Cancel','বাতিল করুন')
    if(now<job.due)return say('<p>অপেক্ষা করুন · আরও অন্তত '+Math.ceil((job.due-now)/1000)+' সেকেন্ড</p>'+cancel)
    if(!visible(unit,3.4))return say('<p>কলের জায়গা থেকে দূরত্ব '+Math.round(distance(job))+' মি। সেখানে পুলিশের কাছে যান।</p>'+cancel)
    if(k==='policeReport'){job.report=true;c.save()}
    if(!job.report)return say('<p>কী হয়েছে?</p>'+button('Report','চুরি হচ্ছে, টহল চাই')+cancel)
    if(k==='policePay'&&s.money>=fee&&s.ground&&!s.riding&&!s.boating){
      s.money-=fee;job.until=now+180000;c.save()
      return say('অভিযোগ নেওয়া হয়েছে। তিন মিনিট এখানে টহল দেব।')
    }
    return say('<p>৳১০০ না দিলে কাজ করব না। আপনার কাছে ৳'+s.money+'</p>'+
      (s.money>=fee?button('Pay','৳১০০ দিন'):'টাকা কম')+button('Cancel','দেব না'))
  }
  return {update,report,give,van,status:()=>jail.status()||(state.level?"পুলিশ · "+"★".repeat(state.level):""),theft,menu:(k,show)=>k==='policeSteal'&&distance(station)<4?theft(show):menu(k,show)}
}
