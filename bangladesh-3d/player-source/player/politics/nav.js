// The way from here to there: on foot through gates and round corners where one
// can see it, along the roads for the rest.
import {byRoad} from '../school/plan.js'
const {hypot,min,max}=Math
export function paths(ph,ground){
 const P=(x,z,y)=>({x,y,z}),done=points=>({done:true,points})
 // Down the left edge of the road, everybody a little to his own side.
 const edge=(way,m)=>{const k0=.35+.5*((m.id.charCodeAt(m.id.length-1)*13+m.id.length*7)%10)/10;return way.map((p,i)=>{const q=way[min(way.length-1,i+1)],o=way[max(0,i-1)],dx=q[0]-o[0],dz=q[1]-o[1],l=hypot(dx,dz)||1,k=max(0,(p[2]||3)/2-k0);return P(p[0]+dz/l*k,p[1]-dx/l*k)})}
 const foot=(a,b,most)=>{const j=ph.ways.ask(a,b,{most});return {get done(){return j.done},get points(){return j.way?.points||null},get whole(){return !!j.way?.whole},kill(){j.dead=true}}}
 return (m,to)=>{
  const d=hypot(to.x-m.x,to.z-m.z),y=to.y??ground(to.x,to.z),from={x:m.x,y:m.y||ground(m.x,m.z),z:m.z},goal=P(to.x,to.z,y)
  if(m.lod===2&&!m.careful){if(d<25)return done([goal]);const w=byRoad([m.x,m.z],[to.x,to.z]);return done([...w?edge(w,m):[],goal])}
  if(d<46){const j=foot(from,goal,d*2+34);return {get done(){return j.done},get points(){const l=j.points;return l?.length?[...l.slice(1),...j.whole?[goal]:[]]:[goal]}}}
  const w=byRoad([m.x,m.z],[to.x,to.z]);if(!w)return done([goal])
  const e=edge(w,m),A=e[0],B=e.at(-1),a=foot(from,P(A.x,A.z,ground(A.x,A.z)),90),b=foot(P(B.x,B.z,ground(B.x,B.z)),goal,90)
  return {get done(){return a.done&&b.done},get points(){return [...a.points?.slice(1)||[],...e,...b.points?.slice(1)||[],goal]}}
 }
}
