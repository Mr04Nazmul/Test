// The whole land: the first square kilometre (layout.json, parcels.json) and all
// that lies round it (outskirts.json and round it outlands.json, made by the scripts of those names). What is old comes
// first, so that numbers given to houses, shops and roads stay the same.
import layout from './layout.json' with {type:'json'}
import parcels from './parcels.json' with {type:'json'}
import alignments from './alignments.json' with {type:'json'}
import nearer from './outskirts.json' with {type:'json'}
import further from './outlands.json' with {type:'json'}
import {felled} from './teapath.js'
export const LIMIT=1500,OLD=500
// Trees keep their numbers; those that stood where a road was laid later are left out.
const cut=new Set(further.cut)
export const outer={}
for(const k of ['roads','bridges','ponds','fields','sites','trees','zones','folk'])outer[k]=[...nearer[k],...further[k]]
export const roads=[...layout.roads,...outer.roads],bridges=[...layout.bridges,...outer.bridges]
// Farms with half their land bare.
export const fallow=s=>s.kind==='farm'&&Number(s.id.split('-')[1])%2===0
export const ponds=[...layout.ponds,...outer.ponds],fields=[...layout.fields,...outer.fields]
export const sites=[...parcels.sites,...outer.sites]
export const line=r=>alignments[r.id]||r.points
export const outerTrees=outer.trees.map(([x,z,height,radius,rotation],i)=>({id:'o-tree-'+i,x,z,height,radius,rotation,asset:'tree_small_02',group:'woodland',outer:true})).filter((t,i)=>!cut.has(i)&&!felled(t))
