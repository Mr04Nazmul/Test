// The vote, without the game: does it follow from what people think, and from
// what has been done to them? node check-vote.mjs
import {mindOf,chance,choice,wish} from './player/politics/vote.js'
const ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);if(!v)process.exitCode=1}
let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647
const man=(o={})=>({lean:0,party:null,loyalty:.5,traits:{honesty:.5},opinion:()=>.5,recall:()=>null,...o})
const crowd=(f,n=96)=>Array.from({length:n},(_,i)=>man({lean:(r()-.5)*.9,traits:{honesty:r()},...f?.(i)}))
const poll=(l,E={})=>l.reduce((t,m)=>{if(wish(m,E,r))t[choice(m,E,r)]++;return t},{tal:0,ana:0,none:0})
const many=(f,E,n=60)=>{let w=0,a=0;for(let i=0;i<n;i++){const t=poll(crowd(f),E);w+=t.tal>t.ana;a+=t.tal/(t.tal+t.ana)}return [w/n,a/n]}
const [w0,a0]=many();ok('even village: either may win ('+Math.round(w0*100)+' % / '+Math.round(a0*100)+' %)',w0>.2&&w0<.8)
const [w1]=many(()=>({lean:.35+(r()-.5)*.6}));ok('swayed to the palm: '+Math.round(w1*100)+' %',w1>.95)
const [w2]=many(()=>({lean:-.35+(r()-.5)*.6}));ok('swayed to the pineapple: '+Math.round(w2*100)+' %',w2<.05)
ok('evidence told moves the honest',mindOf(man({traits:{honesty:.9}}),{told:true,ev:3})<mindOf(man({traits:{honesty:.1}}),{told:true,ev:3})-.2)
ok('money buys the poor of heart, not the honest',chance(man({bought:true,traits:{honesty:.1}}),{})>.6&&chance(man({bought:true,traits:{honesty:.95}}),{})<.5)
ok('an insulted voter turns away',chance(man({recall:()=>({good:-1})}),{})<.2)
ok('party men stay',chance(man({party:'tal',loyalty:.9}),{})>.98&&chance(man({party:'ana',loyalty:.9}),{})<.02)
const t=poll(crowd());ok('some stay at home: '+(t.tal+t.ana+t.none)+' of 96',t.tal+t.ana+t.none<96&&t.tal+t.ana+t.none>60)
