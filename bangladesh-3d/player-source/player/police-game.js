import * as T from 'three'
import {createPoliceSystem,MIN_POLICE_CALL_SECONDS} from './police-system.mjs'

const V=T.Vector3
const stationPosition={x:102,z:87.3}
const gate={x:102,z:96}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const point=(x,z)=>({x,z})
function isInsideStation(p){return p.x>=95.25&&p.x<=108.75&&p.z>=79.15&&p.z<85.88&&(!Number.isFinite(p.y)||p.y>=1.8&&p.y<=3)}
const safeActor=s=>!s.riding&&!s.boating&&!s.pushing&&!s.swim&&!s.seat&&!s.action&&!s.sleep
const messages={
 'police-call-logged':'থানায় খবর গেছে। অন্তত ১০ মিনিটের আগে পুলিশ রওনা হবে না।',
 'police-dispatched':'পুলিশ রওনা হয়েছে। যেখানে ফোন করেছ, সেখানে অপেক্ষা কর।',
 'police-call-reassigned':'অফিসার অন্য ঘটনায় ব্যস্ত। তোমার রিপোর্ট বাতিল হয়নি।',
 'police-asks-what-happened':'পুলিশ: কী হয়েছে? আমাকে ঘটনাটা বলো।',
 'police-requests-unofficial-payment':'পুলিশ: কিছু টাকা দিলে তোমার অভিযোগটা দেখব।',
 'police-case-declined':'অফিসার অভিযোগটা না দেখেই চলে গেল।',
 'police-case-started':'অফিসার অভিযোগটা দেখছেন।',
 'police-case-resumed':'অফিসার আবার অভিযোগটা দেখছেন।',
 'police-case-investigated':'অফিসার ঘটনাস্থল দেখে অভিযোগ নথিভুক্ত করেছেন।',
 'police-call-expired':'সময় পেরিয়ে যাওয়ায় ফোনের রিপোর্টটি বন্ধ হয়েছে।',
 'police-arrest-started':'পুলিশ ঘটনাটা দেখেছে। তারা তোমার দিকে আসছে।',
 'police-suspect-detained':'পুলিশ তোমাকে থানায় নিয়ে যাচ্ছে।',
 'police-suspect-at-station':'থানায় পৌঁছে জব্দ মাল ফেরত দেওয়া হয়েছে।',
 'police-arrest-interrupted':'পুলিশের সঙ্গে যাওয়া থেমে গেছে।',
}
export function installPoliceGameplay({scene,s,c,ph,residents}){
 const rules=createPoliceSystem({delaySeconds:MIN_POLICE_CALL_SECONDS})
 const officerGoals=new Map(), pastOfficers=new Set()
 let reportId=null,reportStage=null,reportOfficer=null,reportEligibleAt=0,feeTaka=0,time=0,serial=0,taken=null
 let detained=false,underArrest=false
 const ui=document.createElement('section')
 ui.className='npc-police-actions'
 ui.setAttribute('aria-label','থানা ও পুলিশ')
 ui.style.cssText='position:fixed;left:max(12px,env(safe-area-inset-left));top:29%;z-index:48;display:grid;justify-items:start;gap:5px;max-width:min(215px,34vw);pointer-events:none'
 const uiStyle=document.createElement('style')
 uiStyle.textContent='.npc-police-actions [hidden]{display:none !important}'
 document.head.append(uiStyle);document.body.append(ui)
 const label=document.createElement('span')
 label.style.cssText='font:600 11px system-ui;color:#fff4ce;background:#132638e8;border-radius:12px;padding:5px 8px'
 label.hidden=true;label.setAttribute('aria-live','polite');ui.append(label)
 function button(caption,func){
   const b=document.createElement('button');b.textContent=caption
   b.style.cssText='pointer-events:auto;border:1px solid #b5c9cd;border-radius:12px;color:#fff;background:#122634ea;padding:8px;font:600 12px system-ui'
   b.onclick=func;ui.append(b);return b
 }
 const help=button('পুলিশে ফোন',()=>{
   if(!safeActor(s)||underArrest) return c.tell('এখন ফোন করা যাচ্ছে না')
   const result=rules.callPolice({position:s.p,incident:taken?'জব্দ মাল নিয়ে অভিযোগ':'স্থানীয় অভিযোগ',severity:'routine'})
   if(!result.ok)return c.tell('আগের রিপোর্টটি এখনও সক্রিয় আছে')
   reportId=result.reportId;reportEligibleAt=result.eligibleAt;reportStage='waiting'
   consumeEvents()
 })
 function dial(action){
   const r=rules.officerDialogue({reportId,officerId:reportOfficer,action},world())
   if(!r.ok)return c.tell(r.reason==='insufficient-taka'?'তোমার কাছে যথেষ্ট টাকা নেই':'অফিসারের কাছে এসে কথা বলো')
   consumeEvents()
 }
 const explain=button('ঘটনাটা বলুন',()=>dial('explain'))
 const pay=button('টাকা দিন',()=>dial('pay'))
 const refuse=button('টাকা দেব না',()=>dial('refuse'))
 const seize=button('জব্দ বাক্স নিয়ে যান',()=>{
   const p=boxes.find(b=>dist(s.p,b.pos)<1.8)
   if(!p||!safeActor(s)||detained||underArrest||taken)return
   p.object.visible=false;taken=p
   const result=reportCrime({type:'theft',id:'seized-box-'+(++serial),position:{...p.pos},suspectId:'player'})
   if(!result.ok)c.tell('এটা পুলিশের জব্দ মাল। চাইলে জায়গায় ফেরত রাখো।')
 })
 const putBack=button('জব্দ বাক্স ফেরত রাখুন',()=>{
   if(!taken||dist(s.p,taken.pos)>1.8||!safeActor(s)||underArrest)return
   taken.object.visible=true;taken=null;c.tell('জব্দ বাক্স ফেরত রাখা হয়েছে।')
 })
 for(const control of [explain,pay,refuse,seize,putBack])control.hidden=true
 function crate(x,z){
   const block=new T.Group()
   const wood=new T.MeshStandardMaterial({color:0x694930,roughness:.85}),stripe=new T.MeshBasicMaterial({color:0xd9a23b})
   const a=new T.Mesh(new T.BoxGeometry(.47,.34,.39),wood);a.position.y=.18;a.castShadow=a.receiveShadow=true;block.add(a)
   for(const dx of [-.13,.13]){
     const band=new T.Mesh(new T.BoxGeometry(.065,.012,.407),stripe);band.position.set(dx,.355,0);block.add(band)
   }
   const y=ph.floor(new V(x,2,z),1.2,3)?.y??2
   const pos={x,y,z};block.position.set(x,y,z);scene.add(block);return {object:block,pos}
 }
 const boxes=[crate(100.3,85.34),crate(104,101.5)]
 function getOfficers(){
   return (residents.officers?.()??[]).map(o=>{
     const p=o.position??o
     return {...o,position:p,forward:{x:Math.sin(o.yaw??0),z:Math.cos(o.yaw??0)}}
   })
 }
 function world(officers=getOfficers()){
   return {
     playerPosition:s.p,officers,stationPosition,isInsideStation,
     debitTaka(id,amount){if(id!=='player'||!Number.isFinite(s.money)||s.money<amount)return false;s.money-=amount;c.save();return true},
     hasLineOfSight(id,target){
       const p=officers.find(o=>o.id===id)?.position
       if(!p)return false
       const ty=target.y??(dist(target,s.p)<.3?s.p.y:ph.floor(new V(target.x,p.y??2,target.z),1.2,3)?.y??p.y??2)
       const a=new V(p.x,(p.y??2)+1.42,p.z),b=new V(target.x,ty+1.23,target.z),dir=b.sub(a)
       const d=dir.length()
       return d<.2||!ph.cast(a,dir.divideScalar(d),d-.12)
     },
     canArrest(id,suspectId){return suspectId==='player'&&safeActor(s)},
   }
 }
 function reportCrime(event){
   if(document.hidden)return {ok:false,reason:'game-paused'}
   const result=rules.reportCrime(event,world())
   consumeEvents()
   return result
 }
 function consumeEvents(){
   for(const e of rules.drainEvents()){
     if(e.reportId===reportId){
       if(e.officerId)reportOfficer=e.officerId
       if(e.type==='police-call-reassigned'){reportStage='waiting';reportOfficer=null}
       if(e.type==='police-dispatched')reportStage='responding'
       if(e.type==='police-asks-what-happened')reportStage='questioning'
       if(e.type==='police-requests-unofficial-payment'){reportStage='payment-requested';feeTaka=e.amountTaka}
       if(e.type==='police-case-started'||e.type==='police-case-resumed')reportStage='working'
       if(['police-case-declined','police-call-expired','police-case-investigated'].includes(e.type)){reportStage=null;reportOfficer=null}
     }
     if(e.suspectId==='player'){
       if(e.type==='police-arrest-started')underArrest=true
       if(e.type==='police-suspect-detained')detained=true
       if(e.type==='police-suspect-at-station'||e.type==='police-arrest-interrupted'){
         s.policeEscortControl=null;detained=false;underArrest=false
         if(e.type==='police-suspect-at-station'&&taken){taken.object.visible=true;taken=null}
       }
     }
     if(messages[e.type])c.tell(messages[e.type])
   }
 }
 const track=(p,target)=>{
   const inside=q=>q.x>94.55&&q.x<109.45&&q.z>78.7&&q.z<95.65
   const a=inside(p),b=inside(target)
   if(a===b)return target
   const inner=point(gate.x,gate.z-1.0),outer=point(gate.x,gate.z+1.2)
   if(a){
     if(p.z>=94.55&&Math.abs(p.x-gate.x)<1.45)return outer
     return inner
   }
   if(p.z<=97.58&&p.z>=95.12&&Math.abs(p.x-gate.x)<1.45)return inner
   return outer
 }
 function stepStationGate(a,b){
    if((dist(a,gate)<4||dist(b,gate)<4)&&Math.abs(a.x-gate.x)<8)ph.police?.openForOfficer?.()
 }
 function attention(target,officer){
   const y=target.y??(dist(target,s.p)<.3?s.p.y:ph.floor(new V(target.x,officer.position.y??2,target.z),1.2,3)?.y??officer.position.y??2)
   return {x:target.x,y:y+1.56,z:target.z}
 }
 function update(dt){
   if(document.hidden)return
   const officers=getOfficers()
   time+=dt
   const intents=rules.tick(dt,world(officers))
   const now=new Set()
   let escortGoal=null
   for(const e of intents){
     const officer=officers.find(o=>o.id===e.officerId)
     if(!officer)continue
     now.add(e.officerId)
     if(e.type==='speak'){
       residents.setOfficerGoal(e.officerId,null)
       residents.setOfficerAttention(e.officerId,attention(e.target,officer))
       officerGoals.delete(e.officerId)
       continue
     }
     const follow=e.type==='escort'&&e.suspectId==='player'
     const gap=follow?dist(officer.position,s.p):0
     const ahead=follow&&dist(officer.position,e.target)<dist(s.p,e.target)
     const target=follow&&ahead&&gap>2.7?officer.position:track(officer.position,e.target)
     stepStationGate(officer.position,target)
     const old=officerGoals.get(e.officerId)
     if(!old||dist(old,target)>.2){residents.setOfficerGoal(e.officerId,target);officerGoals.set(e.officerId,target)}
     residents.setOfficerAttention(e.officerId,e.type==='investigate'&&dist(officer.position,e.target)<2?attention(e.target,officer):null)
     if(follow){
       if(dist(s.p,e.target)>.85&&(gap<3.8||ahead))escortGoal=track(s.p,e.target)
       if(escortGoal)stepStationGate(s.p,escortGoal)
     }
   }
   for(const id of pastOfficers)if(!now.has(id)){
     residents.setOfficerGoal(id,null);residents.setOfficerAttention(id,null);officerGoals.delete(id)
   }
   pastOfficers.clear();for(const id of now)pastOfficers.add(id)
   consumeEvents()
   s.policeEscortControl=detained?(escortGoal??{x:s.p.x,z:s.p.z}):null
   const near=officers.some(o=>o.id===reportOfficer&&dist(o.position,s.p)<2.2)
   help.hidden=!!reportStage||underArrest||!safeActor(s)
   explain.hidden=!near||reportStage!=='questioning'||underArrest
   pay.hidden=refuse.hidden=!near||reportStage!=='payment-requested'||underArrest
   pay.textContent='৳'+feeTaka+' দিন'
   seize.hidden=!!taken||!safeActor(s)||underArrest||!boxes.some(x=>dist(s.p,x.pos)<1.8)
   putBack.hidden=!taken||!safeActor(s)||underArrest||dist(s.p,taken.pos)>1.8
   const remaining=Math.max(0,Math.ceil(reportEligibleAt-time))
   label.textContent=detained?'পুলিশের সঙ্গে থানায় যাচ্ছেন':reportStage==='waiting'&&remaining?
     `পুলিশ রওনা হবে অন্তত ${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')} পরে`:
     ({waiting:'অফিসার খালি হওয়ার অপেক্ষা',responding:'পুলিশ পথে',questioning:'অফিসার ঘটনার কথা জানতে চান','payment-requested':'অফিসার টাকা চেয়েছেন',working:'অভিযোগ দেখা হচ্ছে'})[reportStage]??''
   label.hidden=!label.textContent
 }
 return {update,reportCrime,snapshot:rules.snapshot}
}

