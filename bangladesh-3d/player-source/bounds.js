import {bridges,LIMIT} from './land.js'
export const limit=LIMIT
export function onRoad(x,z){
 return bridges.some(({points,width})=>x>=points[0][0]-2&&x<=points.at(-1)[0]+2&&Math.abs(z-points[0][1])<width*.5)
}
