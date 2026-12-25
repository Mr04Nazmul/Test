// The whole land: the first square kilometre (layout.json, parcels.json) and all
// that lies round it (outskirts.json, made by outskirts.py). What is old comes
// first, so that numbers given to houses, shops and roads stay the same.
import layout from './layout.json' with {type:'json'}
import parcels from './parcels.json' with {type:'json'}
import alignments from './alignments.json' with {type:'json'}
import outer from './outskirts.json' with {type:'json'}
import {felled} from './teapath.js'
export const LIMIT=1000,OLD=500
export {outer}
export const roads=[...layout.roads,...outer.roads],bridges=[...layout.bridges,...outer.bridges]
export const ponds=[...layout.ponds,...outer.ponds],fields=[...layout.fields,...outer.fields]
export const sites=[...parcels.sites,...outer.sites]
export const line=r=>alignments[r.id]||r.points
export const outerTrees=outer.trees.map(([x,z,height,radius,rotation],i)=>({id:'o-tree-'+i,x,z,height,radius,rotation,asset:'tree_small_02',group:'woodland',outer:true})).filter(t=>!felled(t))
