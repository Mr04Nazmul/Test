import {createBrainAdapter} from './rge/brain.js'
import {createNavigation} from './rge/navigation.js'
import {steer} from './crowd.js'

// The village supplies the decisions and collision avoidance for RGE's brain API.
// Add a passing lane so a stalled pedestrian can try a parallel route.
class ResidentBrain {
  constructor({resident:a}){
    this.a=a
    this.route=[]
  }
  update({actors,p,s,near},dt){
    const a=this.a
    if(this.toward!==a.toward||a.blocked>.45){
      const start={id:0,x:a.toward?a.x:a.bx,z:(a.toward?a.z:a.bz)+a.offset}
      const end={id:3,x:a.toward?a.bx:a.x,z:(a.toward?a.bz:a.z)+a.offset}
      const angle=Math.atan2(end.z-start.z,end.x-start.x)
      const pass=(id,node)=>({id,x:node.x-.85*Math.sin(angle),z:node.z+.85*Math.cos(angle)})
      const edges=[{from:0,to:1},{from:1,to:2},{from:2,to:3}]
      if(a.blocked<=.45)edges.push({from:0,to:3})
      const graph=createNavigation({nodes:[start,pass(1,p),pass(2,end),end],edges})
      this.route=graph.findPath(0,3).slice(1)
      this.toward=a.toward
      a.blocked=0
    }
    const goal=this.route[0]
    const result=steer(a,actors,p,s,dt,goal.x-p.x,goal.z-p.z,near)
    if(!result.free&&Math.hypot(result.dx,result.dz)<.17){
      this.route.shift()
      if(!this.route.length){a.toward=!a.toward;a.stops=(a.stops||0)+1;a.pause=(a.stops+a.i)%4?.3:9+a.i%4}
    }
    return result
  }
}
export const residentBrain=resident=>createBrainAdapter(ResidentBrain,{resident})
