// What is to be seen of a fight besides the men: over each of them how much he
// can still take, a sign when his blow is coming, and the button lit when it can be stopped.
import {Vector3 as V} from 'three'
import {vigour} from './contact.js'
export function melee(s,ph,cam){
  const at=new V(),box=document.createElement('div');box.style.cssText='position:fixed;inset:0;z-index:19;pointer-events:none;overflow:hidden';document.body.append(box)
  const bars=Array.from({length:6},()=>{
    const el=document.createElement('div');el.style.cssText='position:absolute;left:0;top:0;width:46px;height:5px;border-radius:3px;background:#0a0d10b0;display:none;will-change:transform'
    const fill=document.createElement('i');fill.style.cssText='display:block;height:100%;width:100%;border-radius:3px;background:#e8503a;transform-origin:left'
    const sign=document.createElement('b');sign.textContent='!';sign.style.cssText='position:absolute;left:15px;top:-23px;width:16px;font:900 21px/1 system-ui;text-align:center;color:#ffd23e;text-shadow:0 1px 3px #000;visibility:hidden'
    el.append(fill,sign);box.append(el);return {el,fill,sign,on:false,k:1}
  })
  const button=document.querySelector('#game [data-k=punch]')
  let lit=false,tally=null
  return dt=>{
    const list=[]
    if(!s.custody)for(const a of [...ph.residents,...ph.fray?.all()||[]]){
      if(!a.model||!(a.seen>0||a.angry>0&&s.fight>0)||list.length>=bars.length)continue
      const p=a.model.position;if(Math.hypot(p.x-s.p.x,p.z-s.p.z)<9&&!(a.fall&&a.out&&a.seen<6))list.push(a)
    }
    for(const [i,b] of bars.entries()){
      const a=list[i];let show=false
      if(a){
        const head=a.rig?.bones.Head.getWorldPosition(at)
        if(head){at.set(head.x,head.y+.30,head.z).project(cam);show=at.z<1&&Math.abs(at.x)<1&&Math.abs(at.y)<1}
      }
      if(show!==b.on){b.on=show;b.el.style.display=show?'block':'none'}
      if(!show)continue
      if(b.a!==a){b.a=a;b.k=Math.max(0,(a.vital??vigour(a))/vigour(a))}
      const k=Math.max(0,(a.vital??vigour(a))/vigour(a));b.k+=(k-b.k)*Math.min(1,dt*12)
      b.el.style.transform='translate('+((at.x+1)/2*innerWidth-23).toFixed(1)+'px,'+((1-at.y)/2*innerHeight).toFixed(1)+'px)'
      b.fill.style.transform='scaleX('+b.k.toFixed(3)+')'
      const warn=!a.fall&&(a.tell||a.strike&&!a.strike.hit)?'visible':'hidden';if(b.sign.style.visibility!==warn)b.sign.style.visibility=warn
    }
    const now=!!(s.fight>0&&ph.threat?.());if(button&&now!==lit){lit=now;button.classList.toggle('now',now)}
  }
}
