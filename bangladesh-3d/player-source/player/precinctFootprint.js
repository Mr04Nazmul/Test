// Shared bounds for the precinct paving and vegetation placement.
export const precinctOrigin = {x:102, y:2, z:87}
export const precinctSlabs = [
 {x:0,z:4,w:15,d:10.1,h:.082,y:.015},
 {x:0,z:-4.5,w:14,d:7,h:.13,y:.06},
]
export function onPrecinctPaving(x,z,margin=.9){
 return precinctSlabs.some(s=>Math.abs(x-precinctOrigin.x-s.x)<=s.w/2+margin
  &&Math.abs(z-precinctOrigin.z-s.z)<=s.d/2+margin)
}
