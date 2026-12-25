// Where a line of speech can stand: whole on the picture, and not over the map
// and the buttons at its right or the plate with his name at its left. `y` is
// its lower edge.
let last=0,taken=[],edge=[0,0]
function fresh(){
 const now=performance.now();if(now-last<900)return;last=now
 const css=getComputedStyle(document.documentElement);edge=[parseFloat(css.getPropertyValue('--safe-left'))||0,parseFloat(css.getPropertyValue('--safe-right'))||0]
 taken=[...document.querySelectorAll('#game .status,#game .mini,#game .coins,#game .rail,#game .heading,#openAtlas')].map(e=>e.getBoundingClientRect()).filter(r=>r.width>4&&r.height>4)
}
export function inView(x,y,w,h){
 fresh();const half=w/2+6
 x=Math.min(innerWidth-half-edge[1],Math.max(half+edge[0],x));y=Math.max(h+6,Math.min(innerHeight-8,y))
 for(let n=0;n<4;n++){
  const r=taken.find(r=>x+half>r.left&&x-half<r.right&&y>r.top-2&&y-h<r.bottom+2);if(!r)break
  // Beside it towards the middle, or under it.
  const under=r.bottom+h+5,aside=(r.left+r.right)/2>innerWidth/2?r.left-half:r.right+half
  if(Math.abs(aside-x)<=Math.abs(under-y)*1.3&&aside>half&&aside<innerWidth-half)x=aside;else y=under
 }
 return [x,y]
}
