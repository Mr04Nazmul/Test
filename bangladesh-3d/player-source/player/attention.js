// When somebody has a reason to take notice of him. People have their own way to
// go and their own work: who only passes by is no more than looked at. A word is
// said to him who comes up, stands there and turns to somebody, and now and then
// one who knows him greets him first; then nobody else does for a good while.
const {sin,cos,hypot,abs}=Math
export function attention(s){
 let still=0,clock=0,next=25+Math.random()*30
 return {
  tick(dt){clock+=dt;still=(s.speed||0)<.35&&!s.riding&&!s.fall&&!(s.fight>0)?still+dt:0},
  // He stands before the one at x, z and looks at him: he wants something.
  spoken(x,z,y=s.p.y,reach=1.9){const dx=x-s.p.x,dz=z-s.p.z,d=hypot(dx,dz)||.01;return still>.9&&d<reach&&abs(y-s.p.y)<1.1&&(dx*sin(s.angle)+dz*cos(s.angle))/d>.8},
  // Somebody greets him first: one in the whole village, once in some minutes.
  hello(){if(clock<next||s.fight>0||s.riding)return false;next=clock+110+Math.random()*130;return true},
  get still(){return still},
 }
}
