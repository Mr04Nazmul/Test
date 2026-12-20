import assert from 'node:assert/strict'
import {police} from './player/police.js'
import {onPrecinctPaving} from './player/precinctFootprint.js'

assert.equal(onPrecinctPaving(106.27,82),true)
assert.equal(onPrecinctPaving(102,89),true)
assert.equal(onPrecinctPaving(95,79),true)
assert.equal(onPrecinctPaving(102,100),false)
assert.equal(onPrecinctPaving(112,82),false)

const s={t:0,p:{x:60,z:60},ground:true,police:{level:2,seen:1}}
const ph={}
const c={tell(){},save(){}}
const people={residents:[],officer(){return {x:0,z:0}},dismiss(){}}
const van={send(){},paint(){},parked:false,car:{body:{translation(){return {x:0,z:0}}}}}
const p=police(s,c,ph,people,van)
assert.equal(s.police.searchLeft,120)
assert.equal(s.police.seen,undefined)
const now=Date.now
try{
 Date.now=()=>now()+600000
 p.update()
 assert.equal(s.police.searchLeft,120)
 s.t=119.5;p.update()
 assert.equal(s.police.level,2)
 assert.equal(s.police.searchLeft,.5)
 s.t=120;p.update()
 assert.equal(s.police.level,0)
 assert.equal(s.police.searchLeft,undefined)
 p.menu('policeCall',()=>{})
 assert.equal(s.police.call.due-Date.now()>=599900,true)
}finally{Date.now=now}
console.log('Precinct footprint, saved-search migration, active pursuit countdown and ordinary call clock passed.')
