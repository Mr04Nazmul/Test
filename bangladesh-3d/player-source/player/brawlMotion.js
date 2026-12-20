// Rupnagar-authored timing and proportions; seconds and metres, not imported game data.
const punch = {duration:.53,windup:.18,peak:.39,follow:.57,open:.245,close:.55,cooldown:.64,stamina:12,impulse:3.65}
const push = {duration:.58,windup:.16,peak:.42,follow:.61,open:.25,close:.56,cooldown:.72,stamina:12,impulse:1.65}
export const brawlClip = isPush => isPush ? push : punch
const clamp = (n,a,b) => Math.max(a,Math.min(b,n))
const smooth = (a,b,t) => { const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u) }
export function brawlPose(clip,t){
 const pull=smooth(0,clip.windup,t)*(1-smooth(clip.windup,clip.peak,t))
 const reach=smooth(clip.windup,clip.peak,t)*(1-smooth(clip.follow,1,t))
 const twist=pull*-.25+reach*.32
 return {pull,reach,twist}
}
// Sample the intersection with the contact window, even when a render
// frame straddles the whole window. Never include the recovery in a sweep.
export function strikeSamples(clip,last,current){
 const a=Math.max(clip.open,last),b=Math.min(clip.close,current)
 if(b<=a)return []
 const n=Math.max(1,Math.ceil((b-a)/.085))
 return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
}
export function impactSpeed(clip,speed,attackerMass,targetMass,rear){
 return clamp((clip.impulse+Math.min(Math.max(0,speed),2)*.18)
  *Math.sqrt(attackerMass/Math.max(30,targetMass))*(rear?1.10:1),0,5.3)
}
