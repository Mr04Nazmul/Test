import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPoliceSystem,MIN_POLICE_CALL_SECONDS} from './police-system.mjs'
const P=(x,z=0)=>({x,z})
function fixture(){
 const off={id:'patrol',position:P(20),forward:P(-1)}
 const station={id:'desk',position:P(52),forward:P(-1)}
 const ctx={officers:[off,station],playerPosition:P(0),stationPosition:P(50),debitTaka(){return true}}
 return {off,station,ctx}
}
test('call waits at least 600 unpaused gameplay seconds and dispatch does not teleport',()=>{
 const sys=createPoliceSystem({delaySeconds:30}),{off,ctx}=fixture()
 const report=sys.callPolice({position:P(0)})
 assert.equal(report.eligibleAt,MIN_POLICE_CALL_SECONDS)
 assert.equal(sys.callPolice({position:P(0)}).reason,'pending-report-exists')
 assert.deepEqual(sys.tick(599.999,ctx),[])
 assert.deepEqual(sys.tick(7200,{...ctx,paused:true}),[])
 assert.equal(sys.snapshot().elapsedSeconds,599.999)
 assert.deepEqual(sys.tick(.001,ctx),[{type:'respond',officerId:'patrol',reportId:report.reportId,target:P(0)}])
 assert.deepEqual(off.position,P(20))
 assert.equal(sys.snapshot().reports[0].state,'responding')
 off.position=P(1)
 assert.equal(sys.tick(0,ctx)[0].type,'speak')
 assert.deepEqual(sys.drainEvents().map(e=>e.type),['police-call-logged','police-dispatched','police-asks-what-happened'])
})
test('officer must be local to explain, asks for fictional money, refusal declines with no debit',()=>{
 const sys=createPoliceSystem(),{off,ctx}=fixture()
 const {reportId}=sys.callPolice({position:P(0)})
 sys.tick(600,ctx)
 assert.equal(sys.officerDialogue({reportId,officerId:off.id,action:'explain'},ctx).reason,'officer-not-in-range')
 off.position=P(1);sys.tick(0,ctx)
 assert.equal(sys.officerDialogue({reportId,officerId:off.id,action:'explain'},ctx).state,'payment-requested')
 let withdrawals=0
 ctx.debitTaka=()=>{withdrawals++;return true}
 assert.equal(sys.officerDialogue({reportId,officerId:off.id,action:'refuse'},ctx).state,'declined')
 assert.equal(withdrawals,0)
 assert.deepEqual(sys.tick(60,ctx),[])
})
test('failed wallet debit keeps payment pending; valid debit once and case gets inspected',()=>{
 const sys=createPoliceSystem({routineFeeTaka:145}),{off,ctx}=fixture()
 let balance=140
 ctx.debitTaka=(id,amount)=>{assert.equal(id,'player');if(amount>balance)return false;balance-=amount;return true}
 const {reportId}=sys.callPolice({position:P(0)})
 off.position=P(1);sys.tick(600,ctx)
 const step=action=>sys.officerDialogue({reportId,officerId:off.id,action},ctx)
 assert.equal(step('explain').state,'payment-requested')
 assert.equal(step('pay').reason,'insufficient-taka');assert.equal(balance,140)
 balance=160
 assert.equal(step('pay').state,'working')
 assert.equal(step('pay').reason,'unexpected-dialogue');assert.equal(balance,15)
 assert.equal(sys.tick(0,ctx)[0].type,'investigate')
 assert.equal(sys.tick(4,ctx)[0].type,'investigate')
 assert.deepEqual(sys.tick(1,ctx),[])
 assert.equal(sys.snapshot().reports[0].state,'resolved')
})
test('urgent formal reports skip unofficial payment, but still wait and approach',()=>{
 const sys=createPoliceSystem(),{off,ctx}=fixture()
 const {reportId}=sys.callPolice({position:P(0),severity:'urgent'})
 off.position=P(1);assert.deepEqual(sys.tick(599,ctx),[]);sys.tick(1,ctx)
 assert.equal(sys.officerDialogue({reportId,officerId:off.id,action:'explain'},ctx).state,'working')
 assert.equal(sys.drainEvents().some(e=>e.type==='police-requests-unofficial-payment'),false)
})
test('officers outside the station require nearby facing and line of sight',()=>{
 const sys=createPoliceSystem(),{off,ctx}=fixture()
 assert.equal(sys.reportCrime({id:'a',type:'theft',position:P(1)},ctx).reason,'not-witnessed')
 assert.equal(sys.reportCrime({id:'b',type:'theft',position:P(24)},ctx).reason,'not-witnessed')
 ctx.hasLineOfSight=()=>false
 assert.equal(sys.reportCrime({id:'c',type:'theft',position:P(16)},ctx).reason,'not-witnessed')
 assert.equal(sys.reportCrime({id:'c',type:'theft',position:P(16)},ctx).reason,'duplicate-crime')
 ctx.hasLineOfSight=()=>true
 assert.equal(sys.reportCrime({id:'d',type:'theft',position:P(16)},ctx).officerId,off.id)
 assert.equal(sys.tick(0,ctx)[0].type,'pursue')
})
test('station crime is immediate, escorts through positions, no fee or snap',()=>{
 const sys=createPoliceSystem(),{station,ctx}=fixture()
 ctx.playerPosition=P(48)
 ctx.debitTaka=()=>{throw Error('arrests must never require payment')}
 const report=sys.callPolice({position:P(47)})
 const arrest=sys.reportCrime({id:'station-prop',type:'theft',position:P(48)},ctx)
 assert.equal(arrest.officerId,station.id)
 assert.equal(sys.tick(0,ctx)[0].type,'pursue')
 station.position=P(47)
 const tick=sys.tick(0,ctx)
 assert.deepEqual(tick,[{type:'escort',officerId:'desk',suspectId:'player',target:P(50)}])
 assert.deepEqual(ctx.playerPosition,P(48))
 ctx.playerPosition=P(50);station.position=P(50)
 assert.deepEqual(sys.tick(0,ctx),[])
 assert.equal(sys.snapshot().arrests[0].state,'at-station')
 assert.equal(sys.snapshot().reports.find(r=>r.id===report.reportId).state,'waiting')
})
test('witnessed crime preempts an officer assigned to a routine report',()=>{
 const sys=createPoliceSystem(),{off,ctx}=fixture()
 sys.callPolice({position:P(0)});sys.tick(600,ctx)
 ctx.playerPosition=P(16)
 assert.equal(sys.reportCrime({id:'outside',type:'theft',position:P(16)},ctx).officerId,off.id)
 assert.equal(sys.snapshot().reports[0].state,'waiting')
 assert.equal(sys.tick(0,ctx).find(e=>e.type==='respond').officerId,'desk')
})
test('scene stations can use explicit interior bounds rather than nearby circle',()=>{
 const sys=createPoliceSystem(),{ctx}=fixture()
 ctx.isInsideStation=()=>false
 ctx.hasLineOfSight=()=>false
 assert.equal(sys.reportCrime({id:'courtyard',type:'theft',position:P(50)},ctx).reason,'not-witnessed')
})
test('snapshot and movement target do not leak mutable internal state',()=>{
 const sys=createPoliceSystem(),{ctx}=fixture()
 const p=P(0);sys.callPolice({position:p});p.x=99
 sys.tick(600,ctx)[0].target.x=19
 sys.snapshot().reports[0].position.x=-100
 assert.deepEqual(sys.snapshot().reports[0].position,P(0))
})

