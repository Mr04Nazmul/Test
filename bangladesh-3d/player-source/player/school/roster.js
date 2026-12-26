// The 150 students: which head, face, tone, height and bag each one has.
// The same seed always returns the same children.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const SLIDERS=['face','jaw','chin','cheek','noseWidth','noseLength','eyeSize','eyeGap','brow','lips','mouth','ears','hair']
// Six different heads for boys and six for girls.
export const HEADS={boy:['b1','b2','b3','b4','b5','b6'],girl:['g1','g2','g3','g4','g5','g6']}
const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}

// What each child carries. Books only for four in ten, else one of three bags.
const CLOTH=['#7d2630','#23406e','#2f5d3a','#c0702a','#4a4d52','#5b3a6b','#1f6b70','#8a6a3c','#b23a55','#20242c']
const COVER=['#b3322f','#2456a0','#2e7d46','#d99a21','#6b3f8c','#1e8a8f','#c9622b','#d9d2c0']
function carries(count,seed){
  const r=random(seed+7),out=[],bag={},before={}
  const draw=(k,all)=>{if(!bag[k]?.length)bag[k]=all.map(v=>[r(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);return bag[k].pop()}
  for(let i=0;i<count;i++){
    const g=i%2,type=draw('type'+g,['books','books','books','books','pack','pack','satchel','satchel','sling','sling'])
    if(type==='books'){const n=1+Math.floor(r()*3);out.push({carry:type,hand:r()<.5?'Left':'Right',books:Array.from({length:n},()=>draw('cover',COVER))});continue}
    let color=draw(type,CLOTH);if(color===before[g])color=draw(type,CLOTH);before[g]=color
    out.push({carry:type,color})
  }
  return out
}

export function roster(count=150,seed=1971){
  const r=random(seed),list=[],soft=()=>(r()+r()-1)*1.25,bag={boy:[],girl:[]},turn={}
  while(list.length<count){
    const i=list.length,kind=i%2?'girl':'boy';let best=null,far=-1
    // Deal the heads out evenly, so neighbours never share one.
    if(!bag[kind].length){const last=list.at(-2)?.head;do{bag[kind]=[...HEADS[kind]].map(h=>[r(),h]).sort((a,b)=>a[0]-b[0]).map(h=>h[1])}while(bag[kind][0]===last)}
    const head=bag[kind].shift(),mirror=(turn[head]=(turn[head]||0)+1)%2===0
    for(let n=0;n<40;n++){
      const face=Object.fromEntries(SLIDERS.map(k=>[k,+clamp(soft()*1.1,-1,1).toFixed(3)])),tone=+r().toFixed(3)
      let d=9;for(const o of list)if(o.head===head)d=Math.min(d,Math.hypot(...SLIDERS.map(k=>o.face[k]-face[k]),(o.tone-tone)*2))
      if(d>far){far=d;best={face,tone}}
    }
    list.push({id:'student-'+String(i+1).padStart(3,'0'),kind,head,mirror,height:+((kind==='boy'?1.41:1.39)+soft()*.12).toFixed(3),
      build:+(1+soft()*.06+(/1/.test(head)?.05:/2/.test(head)?-.03:0)).toFixed(3),warm:+soft().toFixed(3),hair:+r().toFixed(3),phase:+r().toFixed(3),...best})
  }
  const extra=carries(count,seed);list.forEach((a,i)=>Object.assign(a,extra[i]))
  return list
}

