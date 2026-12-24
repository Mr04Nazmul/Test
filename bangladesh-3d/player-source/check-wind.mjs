// The wind and the flag without the game: calm often enough, from every side,
// the cloth whole, down in a lull and out to leeward in a blow.
import {blow,wind,hold} from './wind.js'
import {cloth} from './flag.js'
let bad=0;const ok=(v,...m)=>{console.log(v?'ok  ':'FAIL',...m);if(!v)bad++}
let calm=0,strong=0,n=0,turn=0,was=0;const sides=new Set()
for(let t=0;t<4*3600;t+=.1){blow(.1);n++;if(wind.strength<.08)calm++;else sides.add(Math.floor(((Math.atan2(wind.z,wind.x)/Math.PI/2+1)%1)*8));if(wind.strength>.5)strong++;turn=Math.max(turn,Math.abs(wind.strength-was));was=wind.strength}
ok(calm/n>.2&&calm/n<.5,'still air',(100*calm/n).toFixed(0)+' % of four hours, strong',(100*strong/n).toFixed(0)+' %');ok(sides.size===8,'it blows to every side');ok(turn<.05,'never all at once',turn.toFixed(3))
for(const [angle,k] of [[0,0],[0,.25],[2,.5],[4,.8],[5.5,1],[1,.05]]){
 hold(angle,k);const c=cloth(0,0,0);let far=0,low=0,mid=[0,0],stir=0,stretch=0,prev=null,m=0
 for(let t=0;t<14;t+=1/60){blow(1/60);c.update(1/60);if(t<6)continue;m++
  const e=c.p.slice(30*3,30*3+3);far+=Math.hypot(e[0],e[2]);let y=0;for(let j=0;j<=18;j++){const a=(j*31+30)*3;mid[0]+=c.p[a];mid[1]+=c.p[a+2];y+=c.p[a+1]/19}low+=y
  if(prev)stir+=Math.hypot(e[0]-prev[0],e[1]-prev[1],e[2]-prev[2])*60;prev=e
  for(const [u,v,len,w] of c.links)if(w===1)stretch=Math.max(stretch,Math.hypot(c.p[u*3]-c.p[v*3],c.p[u*3+1]-c.p[v*3+1],c.p[u*3+2]-c.p[v*3+2])/len)}
 const off=Math.abs(Math.atan2(Math.sin(Math.atan2(mid[1],mid[0])-angle),Math.cos(Math.atan2(mid[1],mid[0])-angle)))
 const good=c.p.every(Number.isFinite)&&stretch<1.25&&(k<.1?far/m<.9:k>=.5?far/m>1.6&&off<.45:off<.6)
 ok(good,'wind',k,'fly end',(far/m).toFixed(2),'m out,',(low/m).toFixed(2),'m high, off the wind',off.toFixed(2),'moving',(stir/m).toFixed(2),'m/s, stretch',stretch.toFixed(2))
}
process.exit(bad?1:0)
