import assert from 'node:assert/strict'
import {brawlClip,brawlPose,strikeSamples,impactSpeed} from './player/brawlMotion.js'
for(const shove of [false,true]){
 const c=brawlClip(shove)
 assert.equal(brawlPose(c,0).reach,0)
 assert.equal(brawlPose(c,c.windup).pull,1)
 assert.equal(brawlPose(c,c.peak).reach,1)
 assert.equal(brawlPose(c,1).reach,0)
 assert.equal(strikeSamples(c,0,.1).length,0)
 const skipped=strikeSamples(c,.1,.8)
 assert.equal(skipped[0],c.open)
 assert.equal(skipped.at(-1),c.close)
 assert.equal(strikeSamples(c,.7,.9).length,0)
 assert.ok(impactSpeed(c,0,68,58,false)>impactSpeed(c,0,68,90,false))
 assert.ok(impactSpeed(c,0,68,68,true)>impactSpeed(c,0,68,68,false))
}
assert.ok(impactSpeed(brawlClip(false),0,68,68,false)>3)
assert.ok(impactSpeed(brawlClip(true),0,68,68,false)<3)
console.log('Punch and shove phases, stalled-render contact sampling, and mass response passed.')
