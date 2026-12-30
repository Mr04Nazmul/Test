// One position that is not a number stops the physics for good: when its tree of
// bounding boxes is next rebuilt, Rapier 0.19 (parry3d bvh_binned_build.rs:58)
// reaches outside its bins and the module is dead from then on. It happened once
// in some hundreds of rounds of play. So none gets in, and none stays in.
const parts=['x','y','z','w']
const broken=v=>typeof v==='number'?!Number.isFinite(v):!!v&&typeof v==='object'&&parts.some(k=>k in v&&!Number.isFinite(v[k]))
const guarded=new WeakSet(),told=new Set()
function tell(what){
  if(told.has(what)||told.size>20)return
  told.add(what);console.warn('Not a number, left out: '+what,new Error().stack)
}
// What the game writes: a move or a push that is no number is not made.
export function guardWrites(R){
  for(const type of [R.RigidBody,R.Collider]){
    const own=type.prototype
    if(guarded.has(own))continue
    guarded.add(own)
    for(const name of Object.getOwnPropertyNames(own)){
      if(!/^(set(Next|Trans|Rot|Lin|Ang)|apply|add)/.test(name))continue
      const plain=own[name]
      if(typeof plain!=='function')continue
      own[name]=function(a,b,c){
        if(broken(a)||broken(b)){tell(type.name+'.'+name);return}
        return plain.call(this,a,b,c)
      }
    }
  }
}
// What the solver itself makes of it: after each step a body that is nowhere goes
// back to where it last was, at rest.
export function keepSound(world){
  const last=new Map(),zero={x:0,y:0,z:0}
  let steps=0
  return {
    get size(){return last.size},
    check(){
      world.forEachActiveRigidBody(body=>{
        if(!body.isDynamic())return
        const t=body.translation(),v=body.linvel(),w=body.angvel(),known=last.get(body.handle)
        if(!Number.isFinite(t.x+t.y+t.z+v.x+v.y+v.z+w.x+w.y+w.z)){
          tell('a body in the solver')
          const q=body.rotation()
          body.setTranslation(known||{x:0,y:-90,z:0},true)
          if(broken(q)||!known)body.setRotation({x:0,y:0,z:0,w:1},true)
          body.setLinvel(zero,true);body.setAngvel(zero,true)
        }else if(known){known.x=t.x;known.y=t.y;known.z=t.z}
        else last.set(body.handle,{x:t.x,y:t.y,z:t.z})
      })
      // Handles of bodies that are gone.
      if(++steps%3600===0)for(const h of last.keys())if(!world.bodies.get(h))last.delete(h)
    }
  }
}
