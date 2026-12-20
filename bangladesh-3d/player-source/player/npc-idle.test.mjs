import {test} from 'node:test';
import assert from 'node:assert/strict';
import {idleProfile, makeLook, updateLook} from './npc-idle.mjs';

const profile = idleProfile('resident-1', 1), eye = {x:0,y:1.6,z:0};
function tick(look, candidate, seconds = 1) {
  for(let i=0;i<seconds*60;i++) updateLook(look, profile, 1/60, 0, eye, candidate);
}

test('independent deterministic idle profiles have different phases and body movements', () => {
  const profiles = Array.from({length:11}, (_,i)=> idleProfile('resident-'+i, i));
  assert.equal(new Set(profiles.map(p=>p.phase)).size,11);
  assert.ok(new Set(profiles.map(p=>p.name)).size >= 5);
  assert.ok(new Set(profiles.map(p=>p.speed)).size >= 10);
  assert.deepEqual(idleProfile('resident-1',1),profile);
});
test('stands looking forward by default and ignores behind or obstructed passersby', () => {
  const l = makeLook();
  tick(l, null);
  tick(l, {key:'person',visible:true,position:{x:1,y:1.64,z:-2}});
  tick(l, {key:'person',visible:false,position:{x:1,y:1.64,z:2}});
  assert.equal(l.yaw,0);
});
test('responds smoothly to a visible conversation, clamps surprising angle, then returns forward', () => {
  const l = makeLook();
  tick(l,{key:'conversation',explicit:true,visible:true,position:{x:3,y:1.2,z:1}});
  assert.ok(l.yaw > .5 && l.yaw <= profile.limit);
  assert.ok(l.pitch > .1);
  tick(l,null,3);
  assert.equal(l.yaw,0);
  assert.equal(l.pitch,0);
});
test('ordinary passerby earns a brief glance and persistent presence does not lock the head', () => {
  const l = makeLook(), person={key:'near',visible:true,position:{x:1,y:1.6,z:2}};
  tick(l,person);
  assert.ok(l.yaw > .2);
  tick(l,person,3);
  assert.equal(l.yaw,0);
});
