// Pictures packed for the graphics chip of a phone (ASTC, 4 by 4 points to a block
// of 16 bytes): a quarter of the memory, and to the eye the same. Done here, beside
// the game, so that nothing stops meanwhile.
const line=new Float32Array(16),px=new Uint8Array(16*4),square=new Float32Array(256).map((_,i)=>i*i)
/** One block from `px` to 16 bytes of `out` at `at`. */
export function block(out,at,alpha){
 const n=alpha?4:3,mean=[0,0,0,0]
 for(let i=0;i<16;i++)for(let c=0;c<n;c++)mean[c]+=px[i*4+c]/16
 // The line through the colours along which they differ most.
 let a=0,b=0,c=0,d=0,e=0,f=0,g=0,h=0,k=0,l=0
 for(let i=0;i<64;i+=4){const x=px[i]-mean[0],y=px[i+1]-mean[1],z=px[i+2]-mean[2],w=alpha?px[i+3]-mean[3]:0;a+=x*x;b+=x*y;c+=x*z;d+=y*y;e+=y*z;f+=z*z;g+=x*w;h+=y*w;k+=z*w;l+=w*w}
 let X=a>=d&&a>=f&&a>=l?a:b,Y=a>=d&&a>=f&&a>=l?b:d,Z=a>=d&&a>=f&&a>=l?c:e,W=a>=d&&a>=f&&a>=l?g:h
 if(l>a&&l>d&&l>f){X=g;Y=h;Z=k;W=l}else if(f>a&&f>d){X=c;Y=e;Z=f;W=k}
 for(let i=0;i<3;i++){const x=a*X+b*Y+c*Z+g*W,y=b*X+d*Y+e*Z+h*W,z=c*X+e*Y+f*Z+k*W,w=g*X+h*Y+k*Z+l*W,m=Math.max(Math.abs(x),Math.abs(y),Math.abs(z),Math.abs(w))||1;X=x/m;Y=y/m;Z=z/m;W=w/m}
 const L=Math.hypot(X,Y,Z,W)||1;X/=L;Y/=L;Z/=L;W/=L
 let lo=1e9,hi=-1e9
 for(let i=0;i<16;i++){const t=(px[i*4]-mean[0])*X+(px[i*4+1]-mean[1])*Y+(px[i*4+2]-mean[2])*Z+(alpha?(px[i*4+3]-mean[3])*W:0);line[i]=t;if(t<lo)lo=t;if(t>hi)hi=t}
 const steps=alpha?3:7,inset=alpha?0:(hi-lo)/40;lo+=inset;hi-=inset
 const D=[X,Y,Z,W],end=t=>{const r=[0,0,0,0];for(let j=0;j<n;j++){const v=Math.round(mean[j]+D[j]*t);r[j]=v<0?0:v>255?255:v}return r}
 let p=end(lo),q=end(hi),turn=false
 // The first end must be the darker, or the chip reads the block another way.
 if(q[0]+q[1]+q[2]<p[0]+p[1]+p[2]){const r=p;p=q;q=r;turn=true}
 for(let i=0;i<16;i++)out[at+i]=0
 const mode=(alpha?0x42:0x53)|(alpha?12:8)<<13 // grid of weights, one partition, kind of ends
 out[at]=mode&255;out[at+1]=mode>>8&255;out[at+2]=mode>>16&1
 for(let j=0,bit=17;j<n;j++)for(const v of [p[j],q[j]]){out[at+(bit>>3)]|=v<<1&255;out[at+(bit>>3)+1]|=v>>7;bit+=8}
 const bits=alpha?2:3,span=hi-lo||1
 for(let i=0,bit=127;i<16;i++){let w=Math.round((line[i]-lo)/span*steps);w=w<0?0:w>steps?steps:w;if(turn)w=steps-w;for(let j=0;j<bits;j++,bit--)if(w>>j&1)out[at+(bit>>3)]|=1<<(bit&7)}
}
/** All sizes of a picture, each half of the one before. */
export function pack(rgba,w,h,{flip,srgb}){
 let alpha=false;for(let i=3;i<rgba.length;i+=4)if(rgba[i]<250){alpha=true;break}
 const levels=[{d:rgba,w,h}]
 while(w>1||h>1){
  const s=levels.at(-1),W=Math.max(1,w>>1),H=Math.max(1,h>>1),d=new Uint8ClampedArray(W*H*4)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const x0=Math.min(w-1,2*x),x1=Math.min(w-1,2*x+1),y0=Math.min(h-1,2*y),y1=Math.min(h-1,2*y+1);let r=0,g=0,b=0,a=0
   for(const i of [(y0*w+x0)*4,(y0*w+x1)*4,(y1*w+x0)*4,(y1*w+x1)*4]){const k=alpha?s.d[i+3]:255;a+=k;if(srgb){r+=square[s.d[i]]*k;g+=square[s.d[i+1]]*k;b+=square[s.d[i+2]]*k}else{r+=s.d[i]*k;g+=s.d[i+1]*k;b+=s.d[i+2]*k}}
   const o=(y*W+x)*4,k=a||1;d[o]=srgb?Math.sqrt(r/k):r/k;d[o+1]=srgb?Math.sqrt(g/k):g/k;d[o+2]=srgb?Math.sqrt(b/k):b/k;d[o+3]=a/4
  }
  levels.push({d,w:w=W,h:h=H})
 }
 // Where a picture is empty it has the colour of what is nearest, or leaves get dark rims.
 if(alpha)for(let n=levels.length-1;n--;){const s=levels[n],c=levels[n+1];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){const i=(y*s.w+x)*4;if(s.d[i+3]<8){const j=(Math.min(c.h-1,y>>1)*c.w+Math.min(c.w-1,x>>1))*4;s.d[i]=c.d[j];s.d[i+1]=c.d[j+1];s.d[i+2]=c.d[j+2]}}}
 return levels.map(({d,w,h})=>{
  const X=Math.ceil(w/4),Y=Math.ceil(h/4),data=new Uint8Array(X*Y*16)
  for(let v=0;v<Y;v++)for(let u=0;u<X;u++){
   for(let j=0;j<4;j++){const y=Math.min(h-1,v*4+j),row=(flip?h-1-y:y)*w;for(let i=0;i<4;i++){const s=(row+Math.min(w-1,u*4+i))*4,o=(j*4+i)*4;px[o]=d[s];px[o+1]=d[s+1];px[o+2]=d[s+2];px[o+3]=d[s+3]}}
   block(data,(v*X+u)*16,alpha)
  }
  return {data,width:w,height:h}
 })
}
// An iPhone short of memory for canvases gives an empty one without a word. Packed
// like that, leaves and grass are gone and bark is black: it is never let through.
export const empty=d=>{for(let i=0;i<d.length;i+=4)if(d[i+3]&&(d[i]||d[i+1]||d[i+2]))return false;return true}
// One canvas for all of them: each new one counts until somebody clears up.
let c=null,x=null
if(typeof self!=='undefined'&&typeof document==='undefined'&&self.postMessage)self.onmessage=({data:{id,bitmap,w,h,flip,srgb}})=>{
 try{
  if(!c){c=new OffscreenCanvas(w,h);x=c.getContext('2d',{willReadFrequently:true})}else{c.width=w;c.height=h}x.imageSmoothingQuality='high';x.drawImage(bitmap,0,0,w,h);bitmap.close()
  const seen=x.getImageData(0,0,w,h).data;c.width=c.height=1;if(empty(seen)){c=x=null;throw Error('empty')}
  const mips=pack(seen,w,h,{flip,srgb})
  self.postMessage({id,mips},mips.map(m=>m.data.buffer))
 }catch(e){self.postMessage({id,error:String(e)})}
}
